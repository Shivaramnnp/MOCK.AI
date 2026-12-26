/**
 * UADUE — AP / TG ECET & AP / TG EAPCET Paper Ingestion Bridge
 *
 * Orchestrates official PDF and DOCX paper + answer key ingestion through UADUE:
 * - PdfNativeSourceAdapter / DocxSourceAdapter (Layer 1 & 2 extraction, SHA-256 verification)
 * - buildPageSpatialGraph (Layer 2 reading-flow recovery across single/multi-column pages)
 * - UniversalQuestionSegmenter + UNIVERSAL_DEFAULT_PROFILE + UADUE invariants (Layer 3)
 * - parseRawAnswerValue + extractAnswerKeyFromLines (fail-closed key binding; never fabricates Option A)
 * - classifyUniversalQuestion + ECET/EAPCET taxonomy (automatic topic classification)
 * - Emits playable Mock.AI `ExamPaper` JSON ready for `web/src/data/exams/`
 */

import {
  ECET_BRANCHES,
  EcetBranchMeta,
  STATE_ENTRANCE_EXAM_META,
} from '../../../data/exams/ecetMetadata';
import {
  CompetitiveQuestion,
  ExamPaper,
  ExamSection,
} from '../../../types';
import { classifyUniversalQuestion } from '../../taxonomy/universalPaperClassifier';
import { universalExamRegistry } from '../../ingestion/universal/universalExamConfig';
import { extractAnswerKeyFromLines } from '../../ingestion/pairing/answerKeyExtractor';
import { DocxSourceAdapter } from '../adapters/DocxSourceAdapter';
import { PdfNativeSourceAdapter } from '../adapters/PdfNativeSourceAdapter';
import { parseRawAnswerValue } from '../canonical/answerCandidateEvaluator';
import { DocumentGraph } from '../contracts/documentGraph';
import { DocumentIRElement, DocumentIR, DocumentIRPage } from '../contracts/documentIR';
import { CanonicalAnswerIR, CanonicalQuestionIR } from '../contracts/canonicalQuestionIR';
import { UNIVERSAL_DEFAULT_PROFILE } from '../contracts/profile';
import { buildPageSpatialGraph } from '../layout/spatialGraphBuilder';
import {
  QuestionSegmentationResult,
  UniversalQuestionSegmenter,
} from '../segmentation/universalQuestionSegmenter';

export type SupportedStateEntranceExamId =
  | 'ap-ecet'
  | 'tg-ecet'
  | 'ap-eapcet'
  | 'tg-eapcet';

export type EcetBranchCode = EcetBranchMeta['code'];

export interface EcetEapcetSourceInput {
  bytes?: Uint8Array | ArrayBuffer;
  text?: string;
  fileName?: string;
  format?: 'PDF' | 'DOCX' | 'JSON' | 'CSV' | 'TEXT' | 'AUTO';
}

export interface EcetEapcetIngestionOptions {
  examId: string;
  branch?: string;
  editionYear?: number;
  date?: string;
  shift?: string;
  paperId?: string;
  title?: string;
  language?: string;
  questionPaper: EcetEapcetSourceInput;
  answerKey?: EcetEapcetSourceInput;
}

export interface EcetEapcetUadueAuditSummary {
  documentId: string;
  sourceSha256: string;
  sourceFormat: 'PDF_NATIVE' | 'DOCX';
  totalPages: number;
  totalParsed: number;
  certifiedCount: number;
  reviewRequiredCount: number;
  resolvedAnswersCount: number;
  unresolvedAnswersCount: number;
  answerKeyStatus: 'AVAILABLE' | 'PARTIAL' | 'UNAVAILABLE';
  sectionCounts: Record<string, number>;
  reviewQuestionNumbers: number[];
}

export interface EcetEapcetIngestionResult {
  paper: ExamPaper;
  segmentation: QuestionSegmentationResult;
  audit: EcetEapcetUadueAuditSummary;
}

const VALID_OPTION_LABELS = new Set(['A', 'B', 'C', 'D']);

/**
 * Normalizes state entrance aliases (ts-ecet -> tg-ecet, ts-eamcet -> tg-eapcet, etc.).
 */
export function normalizeStateEntranceExamId(rawExamId: string): SupportedStateEntranceExamId {
  const norm = rawExamId.trim().toLowerCase().replace(/\s+/g, '-');
  if (norm === 'ap-ecet' || norm.startsWith('ap-ecet-')) return 'ap-ecet';
  if (norm === 'tg-ecet' || norm.startsWith('tg-ecet-') || norm === 'ts-ecet' || norm.startsWith('ts-ecet-')) {
    return 'tg-ecet';
  }
  if (norm === 'ap-eapcet' || norm.startsWith('ap-eapcet-') || norm === 'ap-eamcet' || norm.startsWith('ap-eamcet-')) {
    return 'ap-eapcet';
  }
  if (
    norm === 'tg-eapcet' ||
    norm.startsWith('tg-eapcet-') ||
    norm === 'ts-eapcet' ||
    norm.startsWith('ts-eapcet-') ||
    norm === 'tg-eamcet' ||
    norm.startsWith('tg-eamcet-') ||
    norm === 'ts-eamcet' ||
    norm.startsWith('ts-eamcet-')
  ) {
    return 'tg-eapcet';
  }
  throw new Error(
    `Unsupported exam "${rawExamId}". Expected one of: ap-ecet, tg-ecet, ap-eapcet, tg-eapcet.`
  );
}

/**
 * Resolves an ECET core engineering branch code cleanly.
 */
export function resolveEcetBranchMeta(rawBranch?: string): EcetBranchMeta {
  const norm = (rawBranch || 'cse').trim().toLowerCase();
  const aliasMap: Record<string, EcetBranchCode> = {
    cs: 'cse',
    cse: 'cse',
    ec: 'ece',
    ece: 'ece',
    ee: 'eee',
    eee: 'eee',
    me: 'mech',
    mech: 'mech',
    ce: 'civil',
    civil: 'civil',
    age: 'age',
    bsc: 'bsc',
    bsm: 'bsm',
    cer: 'cer',
    che: 'che',
    eie: 'eie',
    met: 'met',
    min: 'min',
    phm: 'phm',
  };
  const code = aliasMap[norm];
  const matched = ECET_BRANCHES.find((b) => b.code === code);
  if (!matched) {
    throw new Error(
      `Unsupported ECET branch "${rawBranch}". Supported branches: ${ECET_BRANCHES.map((b) => b.label).join(', ')}.`
    );
  }
  return matched;
}

function toUint8Array(data: Uint8Array | ArrayBuffer): Uint8Array {
  return data instanceof Uint8Array ? data : new Uint8Array(data);
}

function detectBinaryFormat(bytes: Uint8Array, fileName?: string, explicit?: EcetEapcetSourceInput['format']): 'PDF' | 'DOCX' | 'TEXT' {
  if (explicit === 'PDF' || explicit === 'DOCX' || explicit === 'TEXT' || explicit === 'CSV' || explicit === 'JSON') {
    return explicit === 'PDF' || explicit === 'DOCX' ? explicit : 'TEXT';
  }
  if (bytes.length >= 5) {
    const header = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3], bytes[4]);
    if (header.startsWith('%PDF-')) return 'PDF';
  }
  if (bytes.length >= 2 && bytes[0] === 0x50 && bytes[1] === 0x4b) {
    return 'DOCX';
  }
  const lowerName = (fileName || '').toLowerCase();
  if (lowerName.endsWith('.pdf')) return 'PDF';
  if (lowerName.endsWith('.docx')) return 'DOCX';
  return 'TEXT';
}

function extractOrderedLinesFromIR(documentIR: DocumentIR): {
  lines: string[];
  pageGraphs: Map<number, DocumentGraph>;
} {
  const pageGraphs = new Map<number, DocumentGraph>();
  const lines: string[] = [];

  for (const page of documentIR.pages) {
    const graph = buildPageSpatialGraph(documentIR.documentId, page);
    pageGraphs.set(page.pageNumber, graph);

    const orderedIds =
      graph.readingFlow.length > 0
        ? graph.readingFlow
        : page.elements.map((e) => e.elementId);

    for (const elId of orderedIds) {
      const el = (graph.nodes.get(elId) as unknown as DocumentIRElement | undefined) ||
        page.elements.find((e) => e.elementId === elId);
      const txt = (el?.rawContent || '').trim();
      if (txt) lines.push(txt);
    }
  }

  return { lines, pageGraphs };
}

function detectSectionHeading(text: string, isEcet: boolean, branchMeta?: EcetBranchMeta): string | null {
  const clean = text.trim();
  if (clean.length > 90) return null;
  if (/^(?:PART|SECTION|SUBJECT)\s*[-–:]?\s*(?:[IVX1-4]+)?\s*[-–:]?\s*MATHEMATICS\b|^MATHEMATICS\b/i.test(clean)) {
    return 'Mathematics';
  }
  if (/^(?:PART|SECTION|SUBJECT)\s*[-–:]?\s*(?:[IVX1-4]+)?\s*[-–:]?\s*PHYSICS\b|^PHYSICS\b/i.test(clean)) {
    return 'Physics';
  }
  if (/^(?:PART|SECTION|SUBJECT)\s*[-–:]?\s*(?:[IVX1-4]+)?\s*[-–:]?\s*CHEMISTRY\b|^CHEMISTRY\b/i.test(clean)) {
    return 'Chemistry';
  }
  if (isEcet && branchMeta) {
    const branchRegexMap: Record<EcetBranchCode, RegExp> = {
      cse: /\b(?:CSE|COMPUTER\s+SCIENCE(?:\s*(?:AND|&)\s*ENGINEERING)?)\b/i,
      ece: /\b(?:ECE|ELECTRONICS\s*(?:AND|&)\s*COMMUNICATION(?:\s*ENGINEERING)?)\b/i,
      eee: /\b(?:EEE|ELECTRICAL\s*(?:AND|&)\s*ELECTRONICS(?:\s*ENGINEERING)?)\b/i,
      mech: /\b(?:MECH|MECHANICAL(?:\s*ENGINEERING)?)\b/i,
      civil: /\b(?:CIVIL(?:\s*ENGINEERING)?)\b/i,
      age: /\b(?:AGE|AGRICULTURAL(?:\s*ENGINEERING)?)\b/i,
      bsc: /\b(?:BSC|B\.?SC\.?\s*MATHEMATICS)\b/i,
      bsm: /\b(?:BSM|B\.?SC\.?\s*MATHEMATICS)\b/i,
      cer: /\b(?:CER|CERAMIC(?:\s*TECHNOLOGY)?)\b/i,
      che: /\b(?:CHE|CHEMICAL(?:\s*ENGINEERING)?)\b/i,
      eie: /\b(?:EIE|ELECTRONICS\s*(?:AND|&)\s*INSTRUMENTATION(?:\s*ENGINEERING)?)\b/i,
      met: /\b(?:MET|METALLURGICAL(?:\s*ENGINEERING)?)\b/i,
      min: /\b(?:MIN|MINING(?:\s*ENGINEERING)?)\b/i,
      phm: /\b(?:PHM|PHARMACY|PHARMACEUTICS)\b/i,
    };
    if (
      /^(?:PART|SECTION|SUBJECT)\s*[-–:]?\s*(?:[IVX1-4]+|CORE)?/i.test(clean) &&
      (branchRegexMap[branchMeta.code].test(clean) || /CORE\s+ENGINEERING/i.test(clean))
    ) {
      return branchMeta.name;
    }
    if (branchRegexMap[branchMeta.code].test(clean) && !/[?.,=()]/.test(clean)) {
      return branchMeta.name;
    }
  }
  return null;
}

/**
 * Splits inline option runs such as "(A) 1 (B) 2 (C) 3 (D) 4" or "(1) x (2) y (3) z (4) w"
 * into individual derived DocumentIRElements while preserving page bounding geometry.
 */
function expandElementInlineOptions(
  el: DocumentIRElement,
  inOpenQuestion: boolean
): Array<{ element: DocumentIRElement; opensOrAdvancesQuestion?: boolean }> {
  const raw = (el.rawContent || '').trim();
  if (!raw) return [];

  // Normalize TCS iON numerical option markers like "(1) foo (2) bar" when inline multiple appear
  const inlineLetterMatches = [...raw.matchAll(/(?:^|\s)(\([A-D1-4]\))\s+/g)];
  if (inlineLetterMatches.length >= 2) {
    const parts: DocumentIRElement[] = [];
    for (let i = 0; i < inlineLetterMatches.length; i++) {
      const m = inlineLetterMatches[i];
      const start = (m.index ?? 0) + (m[0].startsWith(' ') ? 1 : 0);
      const nextIdx =
        i + 1 < inlineLetterMatches.length
          ? (inlineLetterMatches[i + 1].index ?? raw.length)
          : raw.length;
      let chunk = raw.slice(start, nextIdx).trim();
      const numOpt = chunk.match(/^\(([1-4])\)\s+(.+)$/);
      if (numOpt) {
        const letter = String.fromCharCode(64 + parseInt(numOpt[1], 10));
        chunk = `(${letter}) ${numOpt[2].trim()}`;
      }
      if (!chunk) continue;
      parts.push({
        ...el,
        elementId: `${el.elementId}_opt_${i}`,
        rawContent: chunk,
      });
    }
    // Preserve any leading question stem before first inline option "(A)"
    const firstOptStart = (inlineLetterMatches[0].index ?? 0);
    if (firstOptStart > 0) {
      const prefix = raw.slice(0, firstOptStart).trim();
      if (prefix) {
        parts.unshift({
          ...el,
          elementId: `${el.elementId}_stem`,
          rawContent: prefix,
        });
      }
    }
    return parts.map((element) => ({ element }));
  }

  // Convert standalone "(1) option text" inside an active question only when formatted as "(1) ..."/"(2) ..."/"(3) ..."/"(4) ..."
  if (inOpenQuestion) {
    const parenDigit = raw.match(/^\(([1-4])\)\s+(.+)$/);
    if (parenDigit) {
      const letter = String.fromCharCode(64 + parseInt(parenDigit[1], 10));
      return [
        {
          element: {
            ...el,
            rawContent: `(${letter}) ${parenDigit[2].trim()}`,
          },
        },
      ];
    }
  }

  return [{ element: el }];
}

/**
 * Produces a normalized DocumentIR & spatial pageGraphs for UniversalQuestionSegmenter
 * while also extracting section headers cleanly per question number.
 */
function normalizeDocumentForSegmentation(
  rawIR: DocumentIR,
  isEcet: boolean,
  branchMeta?: EcetBranchMeta
): {
  normalizedIR: DocumentIR;
  pageGraphs: Map<number, DocumentGraph>;
  sectionByQuestionNumber: Map<number, string>;
} {
  const { pageGraphs: rawGraphs } = extractOrderedLinesFromIR(rawIR);
  const sectionByQuestionNumber = new Map<number, string>();
  let currentSection = 'Mathematics';
  let insideQuestion = false;
  let globalIdx = 0;

  const normalizedPages: DocumentIRPage[] = rawIR.pages.map((page) => {
    const graph = rawGraphs.get(page.pageNumber);
    const orderedIds =
      graph && graph.readingFlow.length > 0
        ? graph.readingFlow
        : page.elements.map((e) => e.elementId);

    const newElements: DocumentIRElement[] = [];

    for (const elId of orderedIds) {
      const el =
        (graph?.nodes.get(elId) as unknown as DocumentIRElement | undefined) ||
        page.elements.find((e) => e.elementId === elId);
      if (!el || el.type !== 'TEXT_LINE') continue;

      const text = (el.rawContent || '').trim();
      if (!text) continue;

      const detectedHeading = detectSectionHeading(text, isEcet, branchMeta);
      if (detectedHeading) {
        currentSection = detectedHeading;
        insideQuestion = false;
        continue;
      }

      let normalizedText = text;
      const explicitQNo = text.match(/^Q(?:uestion)?(?:\s*No\.?)?\s*[:.\-]?\s*(\d+)\s*[:.)\-]?\s+(.+)$/i);
      if (explicitQNo) {
        normalizedText = `Q.${explicitQNo[1]} ${explicitQNo[2].trim()}`;
      }

      const stemMatch = normalizedText.match(/^(?:Q(?:uestion)?\.?\s*(\d+)|(\d+)\.|(\d+)\))\s+/i);
      if (stemMatch) {
        const qNum = parseInt(stemMatch[1] || stemMatch[2] || stemMatch[3], 10);
        if (qNum > 0 && qNum <= 500) {
          sectionByQuestionNumber.set(qNum, currentSection);
          insideQuestion = true;
        }
      }

      const expanded = expandElementInlineOptions(
        normalizedText === text ? el : { ...el, rawContent: normalizedText },
        insideQuestion
      );
      for (const item of expanded) {
        newElements.push({
          ...item.element,
          readingOrderIndex: globalIdx++,
        });
      }
    }

    return {
      ...page,
      elements: newElements,
      readingOrder: newElements.map((e) => e.elementId),
    };
  });

  const normalizedIR: DocumentIR = {
    ...rawIR,
    pages: normalizedPages,
  };

  const normalizedGraphs = new Map<number, DocumentGraph>();
  for (const page of normalizedPages) {
    normalizedGraphs.set(page.pageNumber, buildPageSpatialGraph(normalizedIR.documentId, page));
  }

  return { normalizedIR, pageGraphs: normalizedGraphs, sectionByQuestionNumber };
}

/**
 * Parses an answer key input (JSON, CSV, multi-column text, DOCX, or PDF via UADUE)
 * and binds strictly valid entries via `parseRawAnswerValue` without guessing.
 */
export async function parseEcetEapcetAnswerKey(
  input?: EcetEapcetSourceInput
): Promise<Record<number, Partial<CanonicalAnswerIR>>> {
  if (!input) return {};

  let lines: string[] = [];
  let textBody = input.text || '';

  if (input.bytes) {
    const bytes = toUint8Array(input.bytes);
    const fmt = detectBinaryFormat(bytes, input.fileName, input.format);
    if (fmt === 'PDF') {
      const pdfAdapter = new PdfNativeSourceAdapter();
      const ir = await pdfAdapter.extractDocumentIR(bytes);
      lines = extractOrderedLinesFromIR(ir).lines;
    } else if (fmt === 'DOCX') {
      const docxAdapter = new DocxSourceAdapter();
      const ir = await docxAdapter.extractDocumentIR(bytes);
      lines = extractOrderedLinesFromIR(ir).lines;
    } else {
      textBody = new TextDecoder('utf-8').decode(bytes);
    }
  }

  const trimmedText = textBody.trim();
  const answerMap: Record<number, Partial<CanonicalAnswerIR>> = {};

  const recordAnswer = (qNum: number, rawToken: string, provenance: string) => {
    if (!Number.isInteger(qNum) || qNum <= 0) return;
    const payload = parseRawAnswerValue(rawToken, 'MCQ');
    if (payload.type === 'SINGLE_CHOICE_MCQ' && VALID_OPTION_LABELS.has(payload.correctOptionLabel)) {
      const letter = payload.correctOptionLabel.toUpperCase();
      answerMap[qNum] = {
        type: 'MCQ',
        correctKeys: [letter],
        correctIndices: [letter.charCodeAt(0) - 65],
        provenance,
      };
    }
  };

  // JSON format support: { "1": "A" } | { answers: { "1": "B" } } | [{ questionNumber: 1, answer: "C" }]
  if (
    trimmedText &&
    (input.format === 'JSON' ||
      (input.fileName || '').toLowerCase().endsWith('.json') ||
      trimmedText.startsWith('{') ||
      trimmedText.startsWith('['))
  ) {
    const parsedJson = JSON.parse(trimmedText);
    if (Array.isArray(parsedJson)) {
      for (const item of parsedJson) {
        const qNum = Number(item?.questionNumber ?? item?.qNo ?? item?.q);
        const val = String(item?.answer ?? item?.correctAnswer ?? item?.key ?? '').trim();
        if (val) recordAnswer(qNum, val, 'SOURCE_JSON_ANSWER_KEY');
      }
      return answerMap;
    }
    const entriesObj = parsedJson?.answers && typeof parsedJson.answers === 'object' ? parsedJson.answers : parsedJson;
    if (entriesObj && typeof entriesObj === 'object') {
      for (const [k, v] of Object.entries(entriesObj)) {
        const qNum = parseInt(k.replace(/^q\.?/i, ''), 10);
        if (!Number.isNaN(qNum) && v != null) {
          recordAnswer(qNum, String(v), 'SOURCE_JSON_ANSWER_KEY');
        }
      }
      return answerMap;
    }
  }

  if (lines.length === 0 && trimmedText) {
    lines = trimmedText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  }

  // 1. Standard UADUE answer key extractor (Q.1 : A, 1. B, tabular GATE-like rows)
  const extracted = extractAnswerKeyFromLines(lines);
  for (const entry of extracted) {
    if (entry.mcqOption && VALID_OPTION_LABELS.has(entry.mcqOption)) {
      recordAnswer(entry.questionNumber, entry.mcqOption, 'SOURCE_OFFICIAL_KEY');
    } else if (entry.rawAnswerText) {
      recordAnswer(entry.questionNumber, entry.rawAnswerText, 'SOURCE_OFFICIAL_KEY');
    }
  }

  // 2. Multi-column AP/TG ECET/EAPCET tabular answer key fallback: "1 A 2 B 3 C 4 D" or "1,B" or "1  2"
  for (const line of lines) {
    const csvMatch = line.match(/^(\d{1,3})\s*,\s*\(?([A-Da-d1-4])\)?$/);
    if (csvMatch) {
      recordAnswer(parseInt(csvMatch[1], 10), csvMatch[2], 'SOURCE_CSV_ANSWER_KEY');
      continue;
    }

    const pairMatches = [...line.matchAll(/\b(\d{1,3})\s*[:\-|\t ]+\s*\(?([A-Da-d1-4])\)?(?=\s|$|[|,;])/g)];
    if (pairMatches.length >= 1) {
      for (const m of pairMatches) {
        const qNum = parseInt(m[1], 10);
        if (qNum >= 1 && qNum <= 250 && !answerMap[qNum]) {
          recordAnswer(qNum, m[2], 'SOURCE_TABLE_ANSWER_KEY');
        }
      }
    }
  }

  return answerMap;
}

function resolveDefaultSectionForQuestionNumber(
  qNum: number,
  isEcet: boolean,
  branchMeta?: EcetBranchMeta
): string {
  if (isEcet) {
    if (qNum <= 50) return 'Mathematics';
    if (qNum <= 75) return 'Physics';
    if (qNum <= 100) return 'Chemistry';
    return branchMeta?.name || 'Core Engineering Branch';
  }
  // EAPCET Engineering (MPC): Maths 1-80, Physics 81-120, Chemistry 121-160
  if (qNum <= 80) return 'Mathematics';
  if (qNum <= 120) return 'Physics';
  return 'Chemistry';
}

function buildSectionId(sectionName: string, branchMeta?: EcetBranchMeta): string {
  const lower = sectionName.toLowerCase();
  if (lower.includes('math')) return 'sec_mathematics';
  if (lower.includes('phys')) return 'sec_physics';
  if (lower.includes('chem')) return 'sec_chemistry';
  if (branchMeta) return `sec_${branchMeta.code}`;
  return `sec_${lower.replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`;
}

/**
 * End-to-end UADUE ingestion pipeline for AP/TG ECET and AP/TG EAPCET PDF or DOCX files.
 */
export async function ingestEcetEapcetPaperViaUadue(
  options: EcetEapcetIngestionOptions
): Promise<EcetEapcetIngestionResult> {
  const canonicalExamId = normalizeStateEntranceExamId(options.examId);
  const isEcet = canonicalExamId === 'ap-ecet' || canonicalExamId === 'tg-ecet';
  const branchMeta = isEcet ? resolveEcetBranchMeta(options.branch) : undefined;

  if (!options.questionPaper.bytes) {
    throw new Error('questionPaper.bytes (PDF or DOCX binary buffer) is required for UADUE ingestion.');
  }

  const paperBytes = toUint8Array(options.questionPaper.bytes);
  const detectedFmt = detectBinaryFormat(paperBytes, options.questionPaper.fileName, options.questionPaper.format);
  if (detectedFmt !== 'PDF' && detectedFmt !== 'DOCX') {
    throw new Error(`Unsupported question paper format "${detectedFmt}". Only PDF and DOCX are supported.`);
  }

  // Stage 1: Native Source Extraction via UADUE Layer 1 & 2
  let rawIR: DocumentIR;
  let sourceFormat: 'PDF_NATIVE' | 'DOCX';
  if (detectedFmt === 'PDF') {
    const pdfAdapter = new PdfNativeSourceAdapter();
    rawIR = await pdfAdapter.extractDocumentIR(paperBytes);
    sourceFormat = 'PDF_NATIVE';
  } else {
    const docxAdapter = new DocxSourceAdapter();
    rawIR = await docxAdapter.extractDocumentIR(paperBytes);
    sourceFormat = 'DOCX';
  }

  // Stage 2: Normalize Reading Order, Inline Options & Section Boundaries
  const { normalizedIR, pageGraphs, sectionByQuestionNumber } = normalizeDocumentForSegmentation(
    rawIR,
    isEcet,
    branchMeta
  );

  // Stage 3: Parse Official Answer Key (Fail-Closed: never fabricates missing entries)
  const answerKeys = await parseEcetEapcetAnswerKey(options.answerKey);

  // Stage 4: Segment via UADUE UniversalQuestionSegmenter & Invariants
  const segmenter = new UniversalQuestionSegmenter();
  const examDef = universalExamRegistry.get(canonicalExamId)!;
  const segmentation = segmenter.segmentDocument(
    normalizedIR,
    pageGraphs,
    UNIVERSAL_DEFAULT_PROFILE,
    {
      answerKeys,
      scoringConfig: {
        marks: examDef.scoringConfig.defaultMarks,
        negativeMarks: examDef.scoringConfig.defaultNegativeMarks,
        unansweredMarks: 0.0,
        isConfigured: true,
        scoringRuleName: isEcet ? 'ECET_MCQ_ZERO_NEG' : 'EAPCET_MCQ_ZERO_NEG',
      },
    }
  );

  const examMeta = STATE_ENTRANCE_EXAM_META[canonicalExamId];
  const editionYear = options.editionYear || new Date().getFullYear();
  const shift = options.shift || 'Shift 1';
  const date = options.date || `${editionYear}-05-15`;
  const language = options.language || 'English';
  const paperCode = isEcet ? branchMeta!.label : 'MPC';
  const discipline = isEcet ? branchMeta!.name : 'Engineering (MPC)';
  const shiftSlug = shift.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const paperId =
    options.paperId ||
    (isEcet
      ? `${canonicalExamId}-${editionYear}-${branchMeta!.code}-${shiftSlug}`
      : `${canonicalExamId}-${editionYear}-${shiftSlug}`);

  // Stage 5: Convert CanonicalQuestionIR -> Mock.AI CompetitiveQuestion + Classify Topics
  const sectionQuestionCounts = new Map<string, number>();
  let resolvedAnswersCount = 0;

  const competitiveQuestions: CompetitiveQuestion[] = segmentation.questions.map((cq: CanonicalQuestionIR, idx) => {
    const qNum = cq.sourceQuestionNumber || idx + 1;
    const resolvedSectionName =
      sectionByQuestionNumber.get(qNum) ||
      resolveDefaultSectionForQuestionNumber(qNum, isEcet, branchMeta);
    const secId = buildSectionId(resolvedSectionName, branchMeta);
    sectionQuestionCounts.set(resolvedSectionName, (sectionQuestionCounts.get(resolvedSectionName) || 0) + 1);

    const optTexts = cq.options.map((o) => o.text);
    const richOptions = cq.options.map((o) => ({
      id: o.key,
      text: o.text,
      imageUrl: o.imageUrl ?? null,
      contentBlocks: o.contentBlocks as any,
    }));

    const hasResolvedAnswer =
      Boolean(cq.answer) &&
      cq.answer!.provenance !== 'UNRESOLVED' &&
      Boolean(cq.answer!.correctKeys && cq.answer!.correctKeys.length > 0);

    let correctAnswer = '';
    let correctAnswerIndex = -1;
    if (hasResolvedAnswer) {
      const keyLetter = cq.answer!.correctKeys![0].toUpperCase();
      correctAnswer = keyLetter;
      correctAnswerIndex = cq.options.findIndex((o) => o.key.toUpperCase() === keyLetter);
      if (correctAnswerIndex === -1 && VALID_OPTION_LABELS.has(keyLetter)) {
        correctAnswerIndex = keyLetter.charCodeAt(0) - 65;
      }
      if (correctAnswerIndex >= 0) resolvedAnswersCount++;
      else correctAnswer = '';
    }

    const baseQuestion: CompetitiveQuestion = {
      id: `${paperId}-q${qNum}`,
      questionNumber: qNum,
      sectionId: secId,
      sectionName: resolvedSectionName,
      questionText: cq.prompt.text,
      contentBlocks: cq.prompt.contentBlocks as any,
      questionType: 'MCQ',
      options: optTexts,
      richOptions,
      correctAnswer,
      correctAnswerIndex,
      explanation: cq.answer?.explanation || '',
      marks: examDef.scoringConfig.defaultMarks,
      negativeMarks: examDef.scoringConfig.defaultNegativeMarks,
      examId: canonicalExamId,
      year: editionYear,
      date,
      shift,
      tier: examMeta.tier,
      language,
      paperCode,
      discipline,
    };

    const topicClassification = classifyUniversalQuestion(
      baseQuestion,
      isEcet ? `${canonicalExamId}-${branchMeta!.code}` : canonicalExamId,
      resolvedSectionName
    );
    return {
      ...baseQuestion,
      topicMetadata: topicClassification.metadata,
    };
  });

  // Build ordered ExamSection metadata matching array slice indices
  const sectionBuckets = new Map<string, CompetitiveQuestion[]>();
  for (const q of competitiveQuestions) {
    const bucket = sectionBuckets.get(q.sectionName) || [];
    bucket.push(q);
    sectionBuckets.set(q.sectionName, bucket);
  }

  const sections: ExamSection[] = [];
  let cursor = 0;
  for (const [secName, secQuestions] of sectionBuckets.entries()) {
    const maxMarks = secQuestions.reduce((sum, q) => sum + (q.marks || 1), 0);
    sections.push({
      id: buildSectionId(secName, branchMeta),
      name: secName,
      questionCount: secQuestions.length,
      maxMarks,
      startIndex: cursor,
      endIndex: cursor + secQuestions.length - 1,
    });
    cursor += secQuestions.length;
  }

  const expectedTotal = examMeta.defaultTotalQuestions;
  const totalParsed = competitiveQuestions.length;
  const totalMarks = competitiveQuestions.reduce((sum, q) => sum + (q.marks || 1), 0);
  const answerKeyStatus: 'AVAILABLE' | 'PARTIAL' | 'UNAVAILABLE' =
    totalParsed > 0 && resolvedAnswersCount === totalParsed
      ? 'AVAILABLE'
      : resolvedAnswersCount > 0
      ? 'PARTIAL'
      : 'UNAVAILABLE';

  const paperTitle =
    options.title ||
    (isEcet
      ? `${examMeta.name} ${editionYear} — ${branchMeta!.label} (${shift})`
      : `${examMeta.name} ${editionYear} Engineering MPC (${shift})`);

  const paper: ExamPaper = {
    id: paperId,
    examId: canonicalExamId,
    examName: examMeta.name,
    editionYear,
    title: paperTitle,
    subTitle: `${discipline} • UADUE Verified Extract (${totalParsed}/${expectedTotal} Qs)`,
    date,
    shift,
    tier: examMeta.tier,
    paperType: 'CBE_OBJECTIVE',
    paperCode,
    discipline,
    language,
    durationMinutes: 180,
    totalMarks,
    totalQuestions: totalParsed,
    isComplete: totalParsed >= expectedTotal,
    markingScheme: {
      marksPerCorrect: 1.0,
      negativeMarks: 0.0,
      unansweredMarks: 0.0,
    },
    sections,
    questions: competitiveQuestions,
    answerKeyStatus,
    isScored: resolvedAnswersCount > 0,
  };

  return {
    paper,
    segmentation,
    audit: {
      documentId: rawIR.documentId,
      sourceSha256: rawIR.sourceHash,
      sourceFormat,
      totalPages: rawIR.pages.length,
      totalParsed,
      certifiedCount: segmentation.certifiedCount,
      reviewRequiredCount: segmentation.reviewRequiredCount,
      resolvedAnswersCount,
      unresolvedAnswersCount: totalParsed - resolvedAnswersCount,
      answerKeyStatus,
      sectionCounts: Object.fromEntries(sectionQuestionCounts.entries()),
      reviewQuestionNumbers: segmentation.questions
        .filter((q) => q.verification.status !== 'CERTIFIED')
        .map((q) => q.sourceQuestionNumber),
    },
  };
}
