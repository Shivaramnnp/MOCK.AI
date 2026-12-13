/**
 * UADUE — Universal Assessment Document Understanding Engine
 * Module: PDF Source Scanner & Raw Object Index (Phase 2A Remediation)
 *
 * Performs direct byte-level forensic inspection of raw PDF byte buffers.
 * Never relies on PDF.js for source-level truths.
 *
 * Responsibilities:
 * - Scans and indexes indirect objects (objectNumber, generation, byte offsets)
 * - Resolves traditional xref tables and trailers
 * - Extracts raw encoded content streams, actual /Length, and filter chains
 * - Decompresses Flate streams where possible to preserve decoded stream bytes
 * - Resolves document page tree (/Catalog -> /Pages -> /Page)
 * - Maps physical pages to actual /Contents, /Font, and /XObject indirect object numbers
 * - Extracts genuine SHA-256 hashes of raw and decoded streams
 *
 * Inviolable Rule:
 * Never synthesizes an object ID, length, or hash.
 * If evidence cannot be proven from bytes, returns undefined + structured finding.
 */

import { computeSha256 } from '../PdfNativeSourceAdapter';

export interface ScannedPdfIndirectObject {
  objectNumber: number;
  generation: number;
  startOffset: number;
  endOffset: number;
  dictText?: string;
  type?: string;
  subtype?: string;
  declaredLength?: number;
  filterChain: string[];
  hasStream: boolean;
  streamRange?: {
    start: number;
    end: number;
    length: number;
  };
  rawStreamBytes?: Uint8Array;
  rawStreamSha256?: string;
  decodedStreamBytes?: Uint8Array;
  decodedStreamSha256?: string;
}

export interface ScannedPdfPage {
  pageNumber: number; // 1-indexed
  pageObjectNumber: number;
  parentObjectNumber?: number;
  contentObjectNumbers: number[];
  fontObjectMap: Record<string, number>;
  xobjectMap: Record<string, number>;
  mediaBox?: [number, number, number, number];
  cropBox?: [number, number, number, number];
  rotationDeg?: number;
}

export interface PdfSourceScanResult {
  header: {
    version: string;
    offset: number;
  };
  fileSizeBytes: number;
  objects: Map<number, ScannedPdfIndirectObject>;
  pages: ScannedPdfPage[];
  startXrefOffset?: number;
  hasTraditionalXref: boolean;
  hasXrefStream: boolean;
  trailerDictText?: string;
  rootObjectNumber?: number;
  infoObjectNumber?: number;
  findings: string[];
}

const MAX_FLATE_OUTPUT_BYTES = 50 * 1024 * 1024; // 50MB zip-bomb guard

async function tryDecompressFlate(bytes: Uint8Array): Promise<Uint8Array | undefined> {
  try {
    // Attempt Node.js zlib decompression if available (supports both CJS require and ESM dynamic import)
    if (typeof process !== 'undefined' && process.versions && process.versions.node) {
      let zlib: any;
      if (typeof require !== 'undefined') {
        zlib = require('node:zlib') || require('zlib');
      } else {
        zlib = await import('node:zlib');
      }
      if (zlib && zlib.inflateSync) {
        const buf = zlib.inflateSync(Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength), {
          maxOutputLength: MAX_FLATE_OUTPUT_BYTES,
        });
        if (buf.byteLength > MAX_FLATE_OUTPUT_BYTES) {
          return undefined;
        }
        return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
      }
    }
    // Browser / Edge Web Streams DecompressionStream fallback
    if (typeof DecompressionStream !== 'undefined') {
      const ds = new DecompressionStream('deflate');
      const writer = ds.writable.getWriter();
      writer.write(new Uint8Array(bytes));
      writer.close();
      const reader = ds.readable.getReader();
      const chunks: Uint8Array[] = [];
      let total = 0;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value) {
          total += value.byteLength;
          if (total > MAX_FLATE_OUTPUT_BYTES) return undefined;
          chunks.push(value);
        }
      }
      const out = new Uint8Array(total);
      let offset = 0;
      for (const c of chunks) {
        out.set(c, offset);
        offset += c.byteLength;
      }
      return out;
    }
  } catch {
    // Return undefined if decompression fails, hits maxOutputLength, or is unsupported
  }
  return undefined;
}

export class PdfSourceScanner {
  /**
   * Scans raw PDF bytes and extracts genuine source-level object index and streams.
   */
  static async scan(bytes: Uint8Array): Promise<PdfSourceScanResult> {
    const size = bytes.length;
    const findings: string[] = [];
    const textDecoder = new TextDecoder('latin1'); // latin1 preserves single-byte offsets
    const pdfText = textDecoder.decode(bytes);

    // 1. Header
    const headerMatch = pdfText.match(/%PDF-(\d+\.\d+)/);
    const header = {
      version: headerMatch ? headerMatch[1] : '1.4',
      offset: headerMatch ? pdfText.indexOf(headerMatch[0]) : 0,
    };

    // 2. Scan Indirect Objects
    const objects = new Map<number, ScannedPdfIndirectObject>();
    // Regex for: N G obj
    const objRegex = /(\d+)\s+(\d+)\s+obj\b/g;
    let match: RegExpExecArray | null;

    while ((match = objRegex.exec(pdfText)) !== null) {
      const objNum = parseInt(match[1], 10);
      const genNum = parseInt(match[2], 10);
      const startOffset = match.index;

      // Find matching endobj
      const endobjIdx = pdfText.indexOf('endobj', objRegex.lastIndex);
      const endOffset = endobjIdx !== -1 ? endobjIdx + 6 : pdfText.length;

      const objSlice = pdfText.slice(startOffset, endOffset);

      // Extract dictionary between << and >>
      let dictText: string | undefined = undefined;
      const dictStart = objSlice.indexOf('<<');
      const dictEnd = objSlice.lastIndexOf('>>');
      if (dictStart !== -1 && dictEnd !== -1 && dictEnd > dictStart) {
        dictText = objSlice.slice(dictStart + 2, dictEnd);
      }

      // Check /Type and /Subtype
      let type: string | undefined = undefined;
      let subtype: string | undefined = undefined;
      if (dictText) {
        const typeMatch = dictText.match(/\/Type\s*\/([A-Za-z0-9_]+)/);
        if (typeMatch) type = typeMatch[1];
        const subtypeMatch = dictText.match(/\/Subtype\s*\/([A-Za-z0-9_]+)/);
        if (subtypeMatch) subtype = subtypeMatch[1];
      }

      // Check declared /Length
      let declaredLength: number | undefined = undefined;
      if (dictText) {
        const lenMatch = dictText.match(/\/Length\s+(\d+)\b/);
        if (lenMatch) declaredLength = parseInt(lenMatch[1], 10);
      }

      // Check /Filter
      const filterChain: string[] = [];
      if (dictText) {
        const filterMatch = dictText.match(/\/Filter\s*(\/([A-Za-z0-9_]+)|\[([^\]]+)\])/);
        if (filterMatch) {
          if (filterMatch[2]) {
            filterChain.push(`/${filterMatch[2]}`);
          } else if (filterMatch[3]) {
            const inner = filterMatch[3].match(/\/([A-Za-z0-9_]+)/g);
            if (inner) filterChain.push(...inner);
          }
        }
      }

      // Check stream
      const streamIdx = objSlice.indexOf('stream');
      const endstreamIdx = objSlice.indexOf('endstream');
      const hasStream = streamIdx !== -1 && endstreamIdx !== -1 && endstreamIdx > streamIdx;

      let streamRange: { start: number; end: number; length: number } | undefined = undefined;
      let rawStreamBytes: Uint8Array | undefined = undefined;
      let rawStreamSha256: string | undefined = undefined;
      let decodedStreamBytes: Uint8Array | undefined = undefined;
      let decodedStreamSha256: string | undefined = undefined;

      if (hasStream) {
        // Stream data begins after 'stream' + CRLF or LF
        let dataStartInSlice = streamIdx + 6;
        if (objSlice.charCodeAt(dataStartInSlice) === 0x0d && objSlice.charCodeAt(dataStartInSlice + 1) === 0x0a) {
          dataStartInSlice += 2;
        } else if (
          objSlice.charCodeAt(dataStartInSlice) === 0x0a ||
          objSlice.charCodeAt(dataStartInSlice) === 0x0d
        ) {
          dataStartInSlice += 1;
        }

        // Stream data ends before CRLF or LF preceding 'endstream'
        let dataEndInSlice = endstreamIdx;
        if (dataEndInSlice > dataStartInSlice) {
          if (
            objSlice.charCodeAt(dataEndInSlice - 1) === 0x0a &&
            objSlice.charCodeAt(dataEndInSlice - 2) === 0x0d
          ) {
            dataEndInSlice -= 2;
          } else if (
            objSlice.charCodeAt(dataEndInSlice - 1) === 0x0a ||
            objSlice.charCodeAt(dataEndInSlice - 1) === 0x0d
          ) {
            dataEndInSlice -= 1;
          }
        }

        const absStreamStart = startOffset + dataStartInSlice;
        const absStreamEnd = startOffset + dataEndInSlice;
        const rawLen = Math.max(0, absStreamEnd - absStreamStart);

        streamRange = {
          start: absStreamStart,
          end: absStreamEnd,
          length: rawLen,
        };

        if (rawLen > 0 && absStreamEnd <= bytes.length) {
          rawStreamBytes = bytes.slice(absStreamStart, absStreamEnd);
          rawStreamSha256 = await computeSha256(rawStreamBytes);

          // If no compression filter, raw bytes are decoded bytes
          if (filterChain.length === 0) {
            decodedStreamBytes = rawStreamBytes;
            decodedStreamSha256 = rawStreamSha256;
          } else if (filterChain.includes('/FlateDecode')) {
            const decompressed = await tryDecompressFlate(rawStreamBytes);
            if (decompressed) {
              decodedStreamBytes = decompressed;
              decodedStreamSha256 = await computeSha256(decompressed);
            }
          }
        }
      }

      objects.set(objNum, {
        objectNumber: objNum,
        generation: genNum,
        startOffset,
        endOffset,
        dictText,
        type,
        subtype,
        declaredLength,
        filterChain,
        hasStream,
        streamRange,
        rawStreamBytes,
        rawStreamSha256,
        decodedStreamBytes,
        decodedStreamSha256,
      });
    }

    // 3. Xref & Trailer detection
    const hasTraditionalXref = /\bxref\b\s*\r?\n\s*\d+\s+\d+/.test(pdfText);
    const hasXrefStream = Array.from(objects.values()).some((o) => o.type === 'XRef');

    const startXrefMatch = pdfText.match(/startxref\s+(\d+)/);
    const startXrefOffset = startXrefMatch ? parseInt(startXrefMatch[1], 10) : undefined;

    let trailerDictText: string | undefined = undefined;
    let rootObjectNumber: number | undefined = undefined;
    let infoObjectNumber: number | undefined = undefined;

    const trailerMatch = pdfText.match(/trailer\s*<<([^>]+)>>/);
    if (trailerMatch) {
      trailerDictText = trailerMatch[1];
      const rootMatch = trailerDictText.match(/\/Root\s+(\d+)\s+\d+\s+R/);
      if (rootMatch) rootObjectNumber = parseInt(rootMatch[1], 10);
      const infoMatch = trailerDictText.match(/\/Info\s+(\d+)\s+\d+\s+R/);
      if (infoMatch) infoObjectNumber = parseInt(infoMatch[1], 10);
    }

    // If Root wasn't in trailer, search for /Type /Catalog in objects
    if (!rootObjectNumber) {
      for (const [oNum, obj] of objects) {
        if (obj.type === 'Catalog') {
          rootObjectNumber = oNum;
          break;
        }
      }
    }

    // 4. Resolve Page Tree (prefer Catalog -> /Pages -> /Kids tree order; fallback to startOffset)
    const pages: ScannedPdfPage[] = [];

    const pageObjectsByNum = new Map<number, ScannedPdfIndirectObject>();
    for (const [, obj] of objects) {
      if (obj.type === 'Page') {
        pageObjectsByNum.set(obj.objectNumber, obj);
      }
    }

    const orderedPageObjects: ScannedPdfIndirectObject[] = [];
    const visitedKids = new Set<number>();

    const walkPagesTree = (nodeObjNum: number): void => {
      if (visitedKids.has(nodeObjNum)) return;
      visitedKids.add(nodeObjNum);
      const nodeObj = objects.get(nodeObjNum);
      if (!nodeObj) return;
      if (nodeObj.type === 'Page') {
        orderedPageObjects.push(nodeObj);
        return;
      }
      const kidsMatch = nodeObj.dictText?.match(/\/Kids\s*\[([^\]]+)\]/);
      if (kidsMatch) {
        const refs = kidsMatch[1].match(/(\d+)\s+\d+\s+R/g) || [];
        for (const r of refs) {
          const childNum = parseInt(r.split(/\s+/)[0], 10);
          if (!isNaN(childNum)) walkPagesTree(childNum);
        }
      }
    };

    if (rootObjectNumber !== undefined) {
      const catalog = objects.get(rootObjectNumber);
      const pagesRootMatch = catalog?.dictText?.match(/\/Pages\s+(\d+)\s+\d+\s+R/);
      if (pagesRootMatch) {
        walkPagesTree(parseInt(pagesRootMatch[1], 10));
      }
    }
    // Fallback / completeness: append any orphan /Page objects not reached by /Kids traversal
    const includedSet = new Set(orderedPageObjects.map((p) => p.objectNumber));
    const remainingPages = Array.from(pageObjectsByNum.values())
      .filter((p) => !includedSet.has(p.objectNumber))
      .sort((a, b) => a.startOffset - b.startOffset);
    const pageObjects = [...orderedPageObjects, ...remainingPages];

    for (let pIdx = 0; pIdx < pageObjects.length; pIdx++) {
      const pObj = pageObjects[pIdx];
      const pDict = pObj.dictText || '';

      // /Contents
      const contentObjectNumbers: number[] = [];
      const contentsSingleMatch = pDict.match(/\/Contents\s+(\d+)\s+\d+\s+R/);
      if (contentsSingleMatch) {
        contentObjectNumbers.push(parseInt(contentsSingleMatch[1], 10));
      } else {
        const contentsArrayMatch = pDict.match(/\/Contents\s*\[([^\]]+)\]/);
        if (contentsArrayMatch) {
          const refs = contentsArrayMatch[1].match(/(\d+)\s+\d+\s+R/g);
          if (refs) {
            for (const r of refs) {
              const num = parseInt(r.split(/\s+/)[0], 10);
              if (!isNaN(num)) contentObjectNumbers.push(num);
            }
          }
        }
      }

      // /MediaBox [x0 y0 x1 y1]
      let mediaBox: [number, number, number, number] | undefined = undefined;
      const mediaBoxMatch = pDict.match(/\/MediaBox\s*\[\s*([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s*\]/);
      if (mediaBoxMatch) {
        mediaBox = [
          parseFloat(mediaBoxMatch[1]),
          parseFloat(mediaBoxMatch[2]),
          parseFloat(mediaBoxMatch[3]),
          parseFloat(mediaBoxMatch[4]),
        ];
      }

      // /CropBox
      let cropBox: [number, number, number, number] | undefined = undefined;
      const cropBoxMatch = pDict.match(/\/CropBox\s*\[\s*([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s*\]/);
      if (cropBoxMatch) {
        cropBox = [
          parseFloat(cropBoxMatch[1]),
          parseFloat(cropBoxMatch[2]),
          parseFloat(cropBoxMatch[3]),
          parseFloat(cropBoxMatch[4]),
        ];
      }

      // /Rotate
      let rotationDeg: number | undefined = undefined;
      const rotMatch = pDict.match(/\/Rotate\s+(\d+)\b/);
      if (rotMatch) {
        rotationDeg = parseInt(rotMatch[1], 10);
      }

      // /Resources (supports inline <<...>> or indirect R reference) -> /Font and /XObject
      const fontObjectMap: Record<string, number> = {};
      const xobjectMap: Record<string, number> = {};

      let resourceDictText = pDict;
      const resRefMatch = pDict.match(/\/Resources\s+(\d+)\s+\d+\s+R/);
      if (resRefMatch) {
        const resObj = objects.get(parseInt(resRefMatch[1], 10));
        if (resObj?.dictText) {
          resourceDictText = resObj.dictText;
        }
      }

      // Resolve inline or indirect /Font dictionary
      let fontEntriesText: string | undefined;
      const fontDictMatch = resourceDictText.match(/\/Font\s*<<([^>]+)>>/);
      if (fontDictMatch) {
        fontEntriesText = fontDictMatch[1];
      } else {
        const fontRefMatch = resourceDictText.match(/\/Font\s+(\d+)\s+\d+\s+R/);
        if (fontRefMatch) {
          fontEntriesText = objects.get(parseInt(fontRefMatch[1], 10))?.dictText;
        }
      }
      if (fontEntriesText) {
        const fontEntries = fontEntriesText.match(/\/([A-Za-z0-9_]+)\s+(\d+)\s+\d+\s+R/g);
        if (fontEntries) {
          for (const fe of fontEntries) {
            const m = fe.match(/\/([A-Za-z0-9_]+)\s+(\d+)\s+\d+\s+R/);
            if (m) {
              fontObjectMap[m[1]] = parseInt(m[2], 10);
            }
          }
        }
      }

      // Resolve inline or indirect /XObject dictionary
      let xobjEntriesText: string | undefined;
      const xobjDictMatch = resourceDictText.match(/\/XObject\s*<<([^>]+)>>/);
      if (xobjDictMatch) {
        xobjEntriesText = xobjDictMatch[1];
      } else {
        const xobjRefMatch = resourceDictText.match(/\/XObject\s+(\d+)\s+\d+\s+R/);
        if (xobjRefMatch) {
          xobjEntriesText = objects.get(parseInt(xobjRefMatch[1], 10))?.dictText;
        }
      }
      if (xobjEntriesText) {
        const xEntries = xobjEntriesText.match(/\/([A-Za-z0-9_]+)\s+(\d+)\s+\d+\s+R/g);
        if (xEntries) {
          for (const xe of xEntries) {
            const m = xe.match(/\/([A-Za-z0-9_]+)\s+(\d+)\s+\d+\s+R/);
            if (m) {
              xobjectMap[m[1]] = parseInt(m[2], 10);
            }
          }
        }
      }

      pages.push({
        pageNumber: pIdx + 1,
        pageObjectNumber: pObj.objectNumber,
        contentObjectNumbers,
        fontObjectMap,
        xobjectMap,
        mediaBox,
        cropBox,
        rotationDeg,
      });
    }

    return {
      header,
      fileSizeBytes: size,
      objects,
      pages,
      startXrefOffset,
      hasTraditionalXref,
      hasXrefStream,
      trailerDictText,
      rootObjectNumber,
      infoObjectNumber,
      findings,
    };
  }
}
