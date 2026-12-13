#!/usr/bin/env python3
"""
SSC CGL 2025 Single-Paper High-Precision Ingestion & Visual Audit Pipeline.

Uses Mock.AI's ssc_engine_v4 (AssetEngine, MathEngine, clean_and_normalize_option_text,
OptionDuplicateDetector, QuestionVerificationGate, SSCCGLTier1Profile) together with
exact PyMuPDF vector-box geometry and Apple Vision OCR + side-by-side visual contact sheets
to ingest one paper at a time with 100% verified source fidelity.

Stages:
  1. extract : Segments all questions using PDF vector boxes + Q.No anchors, separates
               English stems/options from Hindi strips, extracts official GREEN/YELLOW
               answer keys, exports crisp upscaled OCR crops and watermark-free visual
               diagrams/tables/option figures, and emits segments.json + crop list.
  2. build   : Combines OCR output JSON + verified overrides JSON, normalizes math/options
               with ssc_engine_v4, runs QuestionVerificationGate across every question,
               writes the canonical paper JSON under web/src/data/exams/<paper_id>.json,
               and renders 5 high-res side-by-side audit contact sheets in scratch dir.
"""

import argparse
import glob
import importlib.util
import json
import math
import os
import re
import sys
import types
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import fitz  # PyMuPDF

REPO_ROOT = Path(__file__).resolve().parent.parent
PUBLIC_ROOT = REPO_ROOT / "web" / "public"
EXAMS_DATA_DIR = REPO_ROOT / "web" / "src" / "data" / "exams"


def load_ssc_v4_modules() -> Dict[str, Any]:
    """Load ssc_engine_v4 modules directly without failing if optional PIL is absent."""
    v4_dir = REPO_ROOT / "scripts" / "ssc_engine_v4"
    pkg_name = "scripts.ssc_engine_v4"
    if "scripts" not in sys.modules:
        scripts_pkg = types.ModuleType("scripts")
        scripts_pkg.__path__ = [str(REPO_ROOT / "scripts")]
        sys.modules["scripts"] = scripts_pkg
    if pkg_name not in sys.modules:
        v4_pkg = types.ModuleType(pkg_name)
        v4_pkg.__path__ = [str(v4_dir)]
        sys.modules[pkg_name] = v4_pkg

    loaded = {}
    for mod_name in ("profiles", "geometry", "option_engine", "math_engine", "asset_engine", "verifier"):
        full_name = f"{pkg_name}.{mod_name}"
        spec = importlib.util.spec_from_file_location(full_name, str(v4_dir / f"{mod_name}.py"))
        mod = importlib.util.module_from_spec(spec)
        sys.modules[full_name] = mod
        spec.loader.exec_module(mod)
        loaded[mod_name] = mod
    return loaded


V4 = load_ssc_v4_modules()
AssetEngine = V4["asset_engine"].AssetEngine
MathEngine = V4["math_engine"].MathEngine
clean_and_normalize_option_text = V4["option_engine"].clean_and_normalize_option_text
QuestionVerificationGate = V4["verifier"].QuestionVerificationGate
SSCCGLTier1Profile = V4["profiles"].SSCCGLTier1Profile

# Official Prepp banner/watermark dimensions to strip deterministically
AD_DIMENSIONS = {(1490, 581), (1200, 120), (1490, 580)}

# Exact RGB colors used in SSC CGL/CHSL official challenge PDFs
RGB_GREEN = (0.0, 0.502, 0.0)     # Correct option selected
RGB_YELLOW = (1.0, 1.0, 0.0)      # Correct option NOT answered
RGB_RED = (1.0, 0.0, 0.0)         # Wrong option selected
RGB_WHITE = (1.0, 1.0, 1.0)       # Wrong option not selected

SECTION_CANONICAL_MAP = [
    ("general intelligence", ("reasoning", "General Intelligence & Reasoning")),
    ("reasoning", ("reasoning", "General Intelligence & Reasoning")),
    ("general awareness", ("general_awareness", "General Awareness")),
    ("quantitative", ("quant", "Quantitative Aptitude")),
    ("mathematical abilities", ("quant", "Quantitative Aptitude")),
    ("english", ("english", "English Comprehension")),
]

VISUAL_SIGNAL_KEYWORDS = (
    "mirror image", "mirror is placed", "paper is folded", "punched", "unfolded",
    "embedded in", "embedded figure", "hidden in", "complete the pattern",
    "figure series", "pattern series", "which figure", "figure given in",
    "select the figure", "replace the question mark", "folded to form a cube",
    "opposite side of", "faces of a dice", "pie chart", "pie-chart",
    "bar chart", "bar graph", "histogram", "venn diagram", "given figure",
    "given table", "following table", "table below", "chart below",
)


def rgb_close(rgb: Optional[Tuple[float, ...]], target: Tuple[float, float, float], tol: float = 0.04) -> bool:
    if not rgb or len(rgb) < 3:
        return False
    return all(abs(rgb[i] - target[i]) <= tol for i in range(3))


def map_section_banner(line: str) -> Optional[Tuple[str, str]]:
    low = line.lower()
    if "part-" not in low and "section" not in low:
        return None
    for needle, mapped in SECTION_CANONICAL_MAP:
        if needle in low:
            return mapped
    return None


def _extract_col_qnos(page: fitz.Page, x_min: float, x_max: float) -> Tuple[List[Tuple[int, float, float]], Optional[Tuple[int, float, float]]]:
    """
    Find [(q_num, y_top, x_left), ...] for question markers inside [x_min, x_max),
    ignoring 'Click Here to Challenge Question No.: N' banners and handling lowercase
    'q.no:', vertical character stacking ('Q\\n.\\nN\\no:\\n1\\n8'), and dangling page-tail 'Q.No:'.
    """
    words = [w for w in page.get_text("words") if x_min <= w[0] < x_max]
    groups: List[Dict[str, Any]] = []
    for w in sorted(words, key=lambda item: (round(item[1], 1), item[0])):
        if groups and abs(w[1] - groups[-1]["y"]) <= 3.2:
            groups[-1]["words"].append(w)
        else:
            groups.append({"y": w[1], "words": [w]})

    anchors: List[Tuple[int, float, float]] = []
    left_tokens: List[Tuple[float, float, str]] = []
    seen_q = set()

    for g in groups:
        ws = sorted(g["words"], key=lambda item: item[0])
        joined = " ".join(w[4] for w in ws)
        if "challenge" in joined.lower() or "click here" in joined.lower():
            continue
        compact = re.sub(r"\s+", "", joined)
        m = re.search(r"Q\.?No\.?:?(\d{1,3})", compact, re.IGNORECASE)
        if m:
            q_num = int(m.group(1))
            q_x = min(w[0] for w in ws)
            q_y = min(w[1] for w in ws)
            if 1 <= q_num <= 200 and q_num not in seen_q:
                seen_q.add(q_num)
                anchors.append((q_num, q_y, q_x))
        else:
            # Collect isolated narrow left-column tokens for vertical Q.No stitching (e.g. 21sep-s2)
            col_ws = [w for w in ws if (w[0] - x_min) < 120.0]
            if col_ws:
                c_txt = re.sub(r"\s+", "", " ".join(w[4] for w in sorted(col_ws, key=lambda item: item[0])))
                if len(c_txt) <= 8:
                    left_tokens.append((min(w[1] for w in col_ws), min(w[0] for w in col_ws), c_txt))

    # Stitch vertical left-column sequences like ['Q', '.', 'N', 'o:', '1', '8'] within dy <= 18pt
    dangling_tail_y: Optional[Tuple[int, float, float]] = None
    if left_tokens:
        left_tokens.sort(key=lambda t: t[0])
        clusters: List[List[Tuple[float, float, str]]] = []
        for tok in left_tokens:
            if clusters and (tok[0] - clusters[-1][-1][0]) <= 18.0 and abs(tok[1] - clusters[-1][0][1]) <= 20.0:
                clusters[-1].append(tok)
            else:
                clusters.append([tok])
        for cl in clusters:
            combined = "".join(t[2] for t in cl)
            m = re.search(r"Q\.?No\.?:?(\d{1,3})", combined, re.IGNORECASE)
            if m:
                q_num = int(m.group(1))
                if 1 <= q_num <= 200 and q_num not in seen_q:
                    seen_q.add(q_num)
                    anchors.append((q_num, cl[0][0], cl[0][1]))
            elif re.fullmatch(r"Q\.?No\.?:?", combined, re.IGNORECASE) and cl[-1][0] > page.rect.height * 0.7:
                dangling_tail_y = (0, cl[0][0], cl[0][1])
            elif cl[0][0] < 60.0 and re.fullmatch(r"\d{1,3}", combined):
                # Standalone question number split across previous page bottom (e.g. '1' at top of p2)
                anchors.append((-int(combined), cl[0][0], cl[0][1]))

    anchors.sort(key=lambda x: x[1])
    return anchors, dangling_tail_y


def parse_qno_anchors_on_page(page: fitz.Page) -> List[Tuple[int, float]]:
    """Backward-compatible single-column anchor parser."""
    anchors, _ = _extract_col_qnos(page, 0.0, 180.0)
    return [(q, y) for q, y, _ in anchors if q > 0]


def detect_two_column_page(page: fitz.Page) -> bool:
    """Detect balanced two-column landscape pages (e.g. 24-09-2025 Shift-1)."""
    pw = page.rect.width
    if pw < 700.0:
        return False
    left_cnt = 0
    right_cnt = 0
    for d in page.get_drawings():
        r = d.get("rect")
        f = d.get("fill")
        if not r or not f or not isinstance(f, (list, tuple)) or len(f) < 3:
            continue
        rgb = tuple(round(float(c), 3) for c in f[:3])
        if rgb_close(rgb, RGB_WHITE) and 180.0 < r.width < pw * 0.50 and r.height > 8.0:
            if r.x1 < pw * 0.52:
                left_cnt += 1
            elif r.x0 > pw * 0.48:
                right_cnt += 1
    return left_cnt >= 3 and right_cnt >= 3


def extract_row_boxes(page: fitz.Page) -> List[Dict[str, Any]]:
    """
    Extract horizontal content row rectangles on a page (supports single-column,
    two-column, and compact Chrome-print table layouts) and attach GREEN/YELLOW/RED swatches.
    """
    pw = page.rect.width
    is_two_col = detect_two_column_page(page)
    mid_x = pw * 0.50 if is_two_col else pw + 100.0
    min_box_w = min(300.0, pw * 0.35) if is_two_col else 300.0

    whites_by_col: Dict[int, List[fitz.Rect]] = {0: [], 1: []}
    swatches_by_col: Dict[int, List[Tuple[fitz.Rect, str]]] = {0: [], 1: []}
    has_compact_containers = False

    for d in page.get_drawings():
        r = d.get("rect")
        fill = d.get("fill")
        if not r or fill is None or not isinstance(fill, (list, tuple)) or len(fill) < 3:
            continue
        rgb = tuple(round(float(c), 3) for c in fill[:3])
        col_idx = 0 if (not is_two_col or r.x0 < pw * 0.48) else 1

        if abs(rgb[0] - 0.831) < 0.03 and abs(rgb[1] - 0.792) < 0.03 and r.width > min_box_w and r.height > 40.0:
            has_compact_containers = True
        if rgb_close(rgb, RGB_WHITE) and r.width > min_box_w and r.height > 8.0:
            whites_by_col[col_idx].append(fitz.Rect(r))
        elif 12.0 < r.width < 95.0 and r.height > 8.0:
            if not is_two_col and r.x0 >= 150.0:
                continue
            if rgb_close(rgb, RGB_GREEN):
                swatches_by_col[col_idx].append((fitz.Rect(r), "GREEN"))
            elif rgb_close(rgb, RGB_YELLOW):
                swatches_by_col[col_idx].append((fitz.Rect(r), "YELLOW"))
            elif rgb_close(rgb, RGB_RED):
                swatches_by_col[col_idx].append((fitz.Rect(r), "RED"))

    merge_gap = 0.25 if has_compact_containers else 1.8
    prio = {"GREEN": 4, "YELLOW": 3, "RED": 2, "WHITE": 1}
    all_merged: List[Dict[str, Any]] = []

    for col_idx in (0, 1):
        whites = whites_by_col[col_idx]
        if not whites:
            continue
        whites.sort(key=lambda x: (x.y0, x.y1))
        merged: List[Dict[str, Any]] = []
        for w in whites:
            if (
                merged
                and (w.y0 - merged[-1]["rect"].y1) <= merge_gap
                and (not has_compact_containers or abs(w.x0 - merged[-1]["rect"].x0) <= 5.0)
            ):
                merged[-1]["rect"] |= w
            else:
                merged.append({"rect": fitz.Rect(w), "color": "WHITE", "col": col_idx})

        # On compact Chrome-print tables, spanning "Click Here to Challenge" / "Not Answered" bars sit ~24-53pt left of inner cell column
        if has_compact_containers and merged:
            max_cell_x0 = max(b["rect"].x0 for b in merged)
            if max_cell_x0 - min(b["rect"].x0 for b in merged) >= 18.0:
                merged = [b for b in merged if b["rect"].x0 >= max_cell_x0 - 10.0]

        for s_rect, s_color in swatches_by_col[col_idx]:
            best_idx = -1
            best_ov = 0.0
            for idx, box in enumerate(merged):
                br = box["rect"]
                if s_rect.x0 > br.x0 + 5.0 or (br.x0 - s_rect.x1) > 20.0:
                    continue
                ov_y = min(s_rect.y1, br.y1) - max(s_rect.y0, br.y0)
                if ov_y >= 1.0 and ov_y > best_ov:
                    best_ov = ov_y
                    best_idx = idx
            if best_idx >= 0 and prio[s_color] > prio[merged[best_idx]["color"]]:
                merged[best_idx]["color"] = s_color

        all_merged.extend(merged)

    return all_merged


def get_page_content_images(doc: fitz.Document, page: fitz.Page, ad_xrefs: set) -> List[Dict[str, Any]]:
    imgs: List[Dict[str, Any]] = []
    seen_rects: List[fitz.Rect] = []
    for info in page.get_image_info(xrefs=True):
        xref = info.get("xref", 0)
        w = int(info.get("width", 0))
        h = int(info.get("height", 0))
        if not xref or xref in ad_xrefs or (w, h) in AD_DIMENSIONS or w <= 0 or h <= 2:
            continue
        r = fitz.Rect(info["bbox"])
        if r.width < 0.8 or r.height < 2.0:
            continue
        dup = False
        for sr in seen_rects:
            if abs(r.x0 - sr.x0) <= 1.2 and abs(r.y0 - sr.y0) <= 1.2 and abs(r.x1 - sr.x1) <= 1.2 and abs(r.y1 - sr.y1) <= 1.2:
                dup = True
                break
        if dup:
            continue
        seen_rects.append(r)
        imgs.append({
            "xref": xref,
            "w": w,
            "h": h,
            "rect": r,
            "page": page.number,
        })
    imgs.sort(key=lambda it: (it["rect"].y0, it["rect"].x0))
    return imgs


def collect_ad_xrefs(doc: fitz.Document) -> set:
    ads = set()
    for p in doc:
        for im in p.get_images(full=True):
            if (im[2], im[3]) in AD_DIMENSIONS:
                ads.add(im[0])
    return ads


def build_upscaled_ocr_png(doc: fitz.Document, xref: int, dest_path: Path) -> Tuple[int, int]:
    """Export clean white-padded 1x RGB PNG so CoreGraphics Vision OCR scales smoothly without nearest-neighbor blocks."""
    pix = fitz.Pixmap(doc, xref)
    if pix.alpha:
        bg = fitz.Pixmap(fitz.csRGB, pix.irect, False)
        bg.clear_with(255)
        bg.copy(pix, pix.irect)
        pix = bg
    elif pix.colorspace and pix.colorspace.n > 3:
        pix = fitz.Pixmap(fitz.csRGB, pix)
    elif pix.colorspace and pix.colorspace.n == 1:
        pix = fitz.Pixmap(fitz.csRGB, pix)

    w, h = pix.width, pix.height
    scale = 2.5 if h < 16 else (1.8 if h < 26 else 1.0)
    sw = max(1, int(round(w * scale)))
    sh = max(1, int(round(h * scale)))
    pad = 18
    out_w = sw + 2 * pad
    out_h = sh + 2 * pad
    tmp_doc = fitz.open()
    tp = tmp_doc.new_page(width=out_w, height=out_h)
    tp.insert_image(fitz.Rect(pad, pad, pad + sw, pad + sh), pixmap=pix)
    rendered = tp.get_pixmap(alpha=False)
    rendered.save(str(dest_path))
    tmp_doc.close()
    return w, h


def export_raw_xobject_png(doc: fitz.Document, xref: int, dest_path: Path) -> bytes:
    """Export watermark-free PNG bytes directly from PDF XObject."""
    pix = fitz.Pixmap(doc, xref)
    if pix.alpha:
        bg = fitz.Pixmap(fitz.csRGB, pix.irect, False)
        bg.clear_with(255)
        bg.copy(pix, pix.irect)
        pix = bg
    elif pix.colorspace and pix.colorspace.n > 3:
        pix = fitz.Pixmap(fitz.csRGB, pix)
    img_bytes = pix.tobytes("png")
    dest_path.parent.mkdir(parents=True, exist_ok=True)
    dest_path.write_bytes(img_bytes)
    return img_bytes


def crop_table_below_prompt(doc: fitz.Document, xref: int, split_ratio: float = 0.20) -> Optional[bytes]:
    """
    When an image has a top English instruction line above a horizontal separator/whitespace
    followed by a table or figure, detect the first horizontal white gap using pixel darkness
    rows in fitz.Pixmap and return the lower figure PNG bytes if cleanly separable.
    """
    pix = fitz.Pixmap(doc, xref)
    if pix.alpha:
        bg = fitz.Pixmap(fitz.csRGB, pix.irect, False)
        bg.clear_with(255)
        bg.copy(pix, pix.irect)
        pix = bg
    elif pix.colorspace and pix.colorspace.n > 3:
        pix = fitz.Pixmap(fitz.csRGB, pix)
    gray = fitz.Pixmap(fitz.csGRAY, pix)
    samples = gray.samples
    w, h = gray.width, gray.height
    if h < 120:
        return None

    # Compute dark pixel count per row
    row_dark = []
    for y in range(h):
        off = y * w
        row = samples[off:off + w]
        row_dark.append(sum(1 for px in row if px < 220))

    # Find horizontal white band (>= 12px high) separating top prompt from lower table/diagram
    in_text = False
    gap_start = -1
    for y in range(int(h * 0.05), int(h * 0.65)):
        if row_dark[y] >= 3:
            in_text = True
            gap_start = -1
        elif in_text and row_dark[y] == 0:
            if gap_start < 0:
                gap_start = y
            if (y - gap_start) >= 12:
                # Check if substantial content remains below the gap
                below = sum(1 for r in row_dark[y + 1:] if r >= 3)
                if below >= 30:
                    crop_y = max(0, y - 4)
                    cropped_rect = fitz.IRect(0, crop_y, w, h)
                    sub = fitz.Pixmap(pix, pix.width, pix.height)
                    tmp_doc = fitz.open()
                    tp = tmp_doc.new_page(width=w, height=h - crop_y)
                    tp.insert_image(fitz.Rect(0, -crop_y, w, h - crop_y), pixmap=pix)
                    out_pix = tp.get_pixmap(alpha=False)
                    data = out_pix.tobytes("png")
                    tmp_doc.close()
                    return data
    return None


def looks_like_diagram_or_table(doc: fitz.Document, xref: int, w: int, h: int, is_english_only: bool) -> str:
    """
    Classify XObject image kind using continuous horizontal/vertical rule geometry:
      - 'rc_long': Tall prose passage block with no interior continuous table rules
      - 'table_or_diagram': Table or geometric figure needing preserved asset
      - 'text': Pure text block
    """
    if h < 105:
        return "text"

    pix = fitz.Pixmap(doc, xref)
    gray = fitz.Pixmap(fitz.csGRAY, pix)
    samples = gray.samples
    gw, gh = gray.width, gray.height

    # Detect continuous horizontal border/diagram lines (dark pixels < 185, longest run >= 0.25 * gw)
    solid_horiz = 0
    min_h_run = max(100, int(gw * 0.25))
    for y in range(gh):
        off = y * gw
        run = 0
        max_run = 0
        for px in samples[off:off + gw]:
            if px < 185:
                run += 1
                if run > max_run:
                    max_run = run
            else:
                run = 0
        if max_run >= min_h_run:
            solid_horiz += 1

    # Detect continuous interior vertical border lines (uninterrupted vertical run >= 0.35 * gh)
    vert_lines = 0
    min_v_run = max(55, int(gh * 0.35))
    for x in range(10, max(11, gw - 10), 2):
        vrun = 0
        max_vrun = 0
        for y in range(gh):
            if samples[y * gw + x] < 225:
                vrun += 1
                if vrun > max_vrun:
                    max_vrun = vrun
            else:
                vrun = 0
        if max_vrun >= min_v_run:
            vert_lines += 1

    if h >= 300 and vert_lines < 2 and solid_horiz < 2:
        return "rc_long"
    if solid_horiz >= 2 or vert_lines >= 2:
        return "table_or_diagram"
    if h >= 140 and solid_horiz >= 1:
        return "table_or_diagram"
    return "text"


def segment_pdf(pdf_path: Path, allow_partial: bool = False) -> Tuple[List[Dict[str, Any]], Dict[int, str]]:
    """
    Segment the entire challenge PDF into 1..N questions, each with exact English stem xrefs,
    4 option cells (English xrefs + GREEN/YELLOW/RED/WHITE key status), page rects, and sections.
    """
    doc = fitz.open(str(pdf_path))
    ad_xrefs = collect_ad_xrefs(doc)

    # 1. Collect section banner events by (page, col_idx, y) so multi-section tall/2-col pages assign exact sections
    sec_events: List[Tuple[int, int, float, Tuple[str, str]]] = []
    page_sections_summary: Dict[int, str] = {}
    cur_sec = ("reasoning", "General Intelligence & Reasoning")
    for pno in range(len(doc)):
        page = doc[pno]
        is_two_col = detect_two_column_page(page)
        pw = page.rect.width
        blocks = page.get_text("blocks")
        col_blocks: List[Tuple[int, float, str]] = []
        for blk in blocks:
            bx0, by0, _, _, btxt = blk[:5]
            col_idx = 0 if (not is_two_col or bx0 < pw * 0.48) else 1
            for line in btxt.splitlines():
                mapped = map_section_banner(line.strip())
                if mapped:
                    col_blocks.append((col_idx, by0, mapped))
        col_blocks.sort(key=lambda t: (t[0], t[1]))
        for col_idx, by0, mapped in col_blocks:
            cur_sec = mapped
            sec_events.append((pno, col_idx, by0, mapped))
        page_sections_summary[pno] = cur_sec[1]

    def resolve_section(pno: int, col_idx: int, y: float) -> Tuple[str, str]:
        sec = ("reasoning", "General Intelligence & Reasoning")
        for sp, sc, sy, sm in sec_events:
            if (sp, sc, sy) <= (pno, col_idx, y + 6.0):
                sec = sm
            else:
                break
        return sec

    # 2. Extract global reading-order stream of Q.No anchors (across 1 or 2 columns + cross-page splits)
    raw_anchors: List[Dict[str, Any]] = []
    pending_tail: Optional[Tuple[int, int, float, float]] = None
    for pno in range(len(doc)):
        page = doc[pno]
        is_two_col = detect_two_column_page(page)
        pw = page.rect.width
        col_ranges = [(0, 0.0, pw * 0.50), (1, pw * 0.48, pw + 1.0)] if is_two_col else [(0, 0.0, pw + 1.0)]
        for col_idx, cx0, cx1 in col_ranges:
            col_anchors, tail = _extract_col_qnos(page, cx0, cx1)
            for q_num, qy, qx in col_anchors:
                if q_num < 0:
                    # Negative denotes standalone page-top digits split from previous page tail
                    real_q = -q_num
                    if pending_tail is not None:
                        tp, tc, ty, tx = pending_tail
                        raw_anchors.append({"q_num": real_q, "page": tp, "col": tc, "y": ty, "x": tx})
                        pending_tail = None
                    else:
                        raw_anchors.append({"q_num": real_q, "page": pno, "col": col_idx, "y": qy, "x": qx})
                    continue
                pending_tail = None
                raw_anchors.append({"q_num": q_num, "page": pno, "col": col_idx, "y": qy, "x": qx})
            if tail is not None:
                pending_tail = (pno, col_idx, tail[1], tail[2])

    # Monotonic clipped-digit repair (e.g. '4' between Q47 and Q49 -> Q48)
    for i in range(1, len(raw_anchors) - 1):
        prev_q = raw_anchors[i - 1]["q_num"]
        cur_q = raw_anchors[i]["q_num"]
        nxt_q = raw_anchors[i + 1]["q_num"]
        if nxt_q - prev_q == 2 and cur_q != prev_q + 1 and str(prev_q + 1).startswith(str(cur_q)):
            raw_anchors[i]["q_num"] = prev_q + 1

    anchors_by_page: Dict[int, List[Dict[str, Any]]] = {}
    for a in raw_anchors:
        anchors_by_page.setdefault(a["page"], []).append(a)

    # 3. Extract row boxes, attach images with x+y overlap, and align q_anchors to containing stem box
    raw_items: List[Dict[str, Any]] = []
    for pno in range(len(doc)):
        page = doc[pno]
        p_anchors = anchors_by_page.get(pno, [])
        boxes = extract_row_boxes(page)
        imgs = get_page_content_images(doc, page, ad_xrefs)

        for im in imgs:
            best_b = None
            best_ov = -999.0
            for idx, b in enumerate(boxes):
                br = b["rect"]
                ov_x = min(im["rect"].x1, br.x1 + 4.0) - max(im["rect"].x0, br.x0 - 4.0)
                if ov_x <= 0.5:
                    continue
                ov = min(im["rect"].y1, br.y1 + 2.0) - max(im["rect"].y0, br.y0 - 4.5)
                if ov > 0 and ov > best_ov:
                    best_ov = ov
                    best_b = idx
            if best_b is not None:
                boxes[best_b].setdefault("imgs", []).append(im)

        # Match each anchor to its containing box top so anchors always sort strictly BEFORE their own stem box
        for a in p_anchors:
            col_idx = a["col"]
            qy = a["y"]
            sort_y = qy - 8.0
            for b in boxes:
                if b["col"] != col_idx or not b.get("imgs"):
                    continue
                br = b["rect"]
                if br.y0 - 6.0 <= qy <= br.y1 + 2.0:
                    sort_y = min(sort_y, br.y0 - 0.5)
                    break
            sec_id, sec_name = resolve_section(pno, col_idx, qy)
            raw_items.append({
                "type": "q_anchor",
                "q_num": a["q_num"],
                "page": pno,
                "col": col_idx,
                "y": qy,
                "sort_y": sort_y,
                "section_id": sec_id,
                "section_name": sec_name,
            })

        # Compute column-scoped cover header cutoff (strictly above that column's own PART- banner)
        banner_cut_by_col: Dict[int, float] = {}
        for sp, sc, sy, _ in sec_events:
            if sp == pno:
                banner_cut_by_col[sc] = max(banner_cut_by_col.get(sc, 0.0), sy)

        for b in boxes:
            col_idx = b["col"]
            if col_idx in banner_cut_by_col and b["rect"].y0 < banner_cut_by_col[col_idx]:
                continue
            if not b.get("imgs"):
                continue
            sec_id, sec_name = resolve_section(pno, col_idx, b["rect"].y0)
            raw_items.append({
                "type": "row_box",
                "page": pno,
                "col": col_idx,
                "y": b["rect"].y0,
                "sort_y": b["rect"].y0,
                "rect": b["rect"],
                "color": b["color"],
                "imgs": sorted(b.get("imgs", []), key=lambda it: it["rect"].y0),
                "section_id": sec_id,
                "section_name": sec_name,
            })

    raw_items.sort(key=lambda it: (it["page"], it["col"], round(it["sort_y"], 2), 0 if it["type"] == "q_anchor" else 1))

    # 3. Group boxes under their owning question anchor
    questions: List[Dict[str, Any]] = []
    cur_q: Optional[Dict[str, Any]] = None
    for it in raw_items:
        if it["type"] == "q_anchor":
            if cur_q is not None:
                questions.append(cur_q)
            cur_q = {
                "q_num": it["q_num"],
                "section_id": it["section_id"],
                "section_name": it["section_name"],
                "start_page": it["page"],
                "boxes": [],
            }
        elif it["type"] == "row_box" and cur_q is not None:
            cur_q["boxes"].append(it)
    if cur_q is not None:
        questions.append(cur_q)

    # 4. Separate each question's boxes into Stem + 4 Option boxes & pick English xrefs
    prio = {"GREEN": 4, "YELLOW": 3, "RED": 2, "WHITE": 1}
    structured: List[Dict[str, Any]] = []
    for q in questions:
        boxes = q["boxes"]
        is_bilingual = q["section_id"] != "english"

        if len(boxes) > 5:
            collapsed: List[Dict[str, Any]] = []
            idx = 0
            while idx < len(boxes):
                b = boxes[idx]
                if (
                    idx + 1 < len(boxes)
                    and (b["page"], b["col"]) < (boxes[idx + 1]["page"], boxes[idx + 1]["col"])
                    and boxes[idx + 1]["rect"].y0 < 40.0
                    and len(b["imgs"]) == 1
                    and len(boxes[idx + 1]["imgs"]) == 1
                ):
                    nxt = boxes[idx + 1]
                    merged_color = b["color"] if prio[b["color"]] >= prio[nxt["color"]] else nxt["color"]
                    collapsed.append({
                        **b,
                        "color": merged_color,
                        "imgs": [b["imgs"][0], nxt["imgs"][0]],
                    })
                    idx += 2
                else:
                    collapsed.append(b)
                    idx += 1
            boxes = collapsed

        # In partial PDFs where the next question's anchor was omitted (e.g. 14sep-s3 Q3 -> Q7 tail),
        # keep only the complete 5 boxes if boxes[:5] is a valid [WHITE, 4 opts with 1 GREEN/YELLOW].
        if allow_partial and len(boxes) > 5:
            first5 = boxes[:5]
            key_cnt = sum(1 for ob in first5[1:] if ob["color"] in ("GREEN", "YELLOW"))
            if key_cnt == 1 and first5[0]["color"] == "WHITE":
                boxes = first5

        if len(boxes) != 5:
            if allow_partial:
                print(f"SKIPPING incomplete Q{q['q_num']}: got {len(boxes)} boxes instead of 5", file=sys.stderr)
                continue
            raise ValueError(f"Q{q['q_num']}: Expected 5 logical boxes [stem, A, B, C, D], got {len(boxes)}")

        stem_boxes = boxes[:1]
        opt_boxes = boxes[1:]

        stem_imgs: List[Dict[str, Any]] = []
        if len(stem_boxes) >= 2 and stem_boxes[0]["page"] < stem_boxes[-1]["page"]:
            stem_imgs = list(stem_boxes[0]["imgs"])
        else:
            for sb in stem_boxes:
                stem_imgs.extend(sb["imgs"])

        if is_bilingual and len(stem_imgs) >= 2:
            if len(stem_imgs) == 2:
                english_stem_imgs = [stem_imgs[0]]
            else:
                english_stem_imgs = stem_imgs[: max(1, len(stem_imgs) // 2)]
        else:
            english_stem_imgs = stem_imgs

        options_data: List[Dict[str, Any]] = []
        correct_idx: Optional[int] = None
        for idx, ob in enumerate(opt_boxes):
            o_imgs = ob["imgs"]
            if is_bilingual and len(o_imgs) >= 2:
                eng_o_imgs = [o_imgs[0]] if len(o_imgs) == 2 else o_imgs[: max(1, len(o_imgs) // 2)]
            else:
                eng_o_imgs = list(o_imgs)
            if ob["color"] in ("GREEN", "YELLOW"):
                if correct_idx is not None:
                    raise ValueError(f"Q{q['q_num']}: Multiple GREEN/YELLOW options ({correct_idx}, {idx})")
                correct_idx = idx
            options_data.append({
                "index": idx,
                "label": chr(65 + idx),
                "color": ob["color"],
                "page": ob["page"],
                "rect": [round(v, 1) for v in ob["rect"]],
                "xrefs": [{"xref": it["xref"], "w": it["w"], "h": it["h"]} for it in eng_o_imgs],
            })

        if correct_idx is None:
            if allow_partial:
                print(f"SKIPPING key-less Q{q['q_num']}: No GREEN or YELLOW option found", file=sys.stderr)
                continue
            raise ValueError(f"Q{q['q_num']}: No GREEN or YELLOW option found!")

        structured.append({
            "questionNumber": q["q_num"],
            "sectionId": q["section_id"],
            "sectionName": q["section_name"],
            "isBilingual": is_bilingual,
            "startPage": q["start_page"],
            "stemBoxPage": stem_boxes[0]["page"],
            "stemRect": [round(v, 1) for v in stem_boxes[0]["rect"]],
            "stemXrefs": [{"xref": it["xref"], "w": it["w"], "h": it["h"]} for it in english_stem_imgs],
            "options": options_data,
            "correctAnswerIndex": correct_idx,
            "correctAnswer": chr(65 + correct_idx),
        })

    doc.close()
    return structured, page_sections_summary


def run_extract(args: argparse.Namespace) -> None:
    pdf_path = Path(args.pdf).resolve()
    paper_id = args.paper_id
    scratch_dir = Path(args.scratch_dir).resolve() / paper_id
    crops_dir = scratch_dir / "ocr_crops"
    crops_dir.mkdir(parents=True, exist_ok=True)

    asset_engine = AssetEngine(str(PUBLIC_ROOT / "exam-assets"))
    asset_dir = PUBLIC_ROOT / "exam-assets" / "ssc" / "cgl" / str(args.year) / paper_id
    asset_web_prefix = f"/exam-assets/ssc/cgl/{args.year}/{paper_id}"

    structured, _ = segment_pdf(pdf_path, allow_partial=getattr(args, "allow_partial", False))
    doc = fitz.open(str(pdf_path))

    ocr_files: List[str] = []
    for q in structured:
        qn = q["questionNumber"]
        # Handle stem xrefs
        stem_crop_paths = []
        diag_url: Optional[str] = None
        for idx, sref in enumerate(q["stemXrefs"]):
            xref, w, h = sref["xref"], sref["w"], sref["h"]
            kind = looks_like_diagram_or_table(doc, xref, w, h, not q["isBilingual"])
            crop_name = f"q{qn:03d}_stem_{idx}.png"
            crop_path = crops_dir / crop_name
            build_upscaled_ocr_png(doc, xref, crop_path)
            stem_crop_paths.append(crop_name)
            ocr_files.append(str(crop_path))

            if kind == "table_or_diagram" and diag_url is None:
                # Extract clean table/figure asset (crop below top instruction prompt if separable)
                cropped_diag = crop_table_below_prompt(doc, xref)
                raw_diag = cropped_diag if cropped_diag is not None else export_raw_xobject_png(doc, xref, asset_dir / f"q{qn}_diag.png")
                dest = asset_dir / f"q{qn}_diag.png"
                web_url = f"{asset_web_prefix}/q{qn}_diag.png"
                diag_url = asset_engine.get_or_save_asset(raw_diag, "png", str(dest), web_url)
                sref["kind"] = kind
            else:
                sref["kind"] = kind

        q["stemCropFiles"] = stem_crop_paths
        q["diagramUrl"] = diag_url

        # Handle option xrefs
        for opt in q["options"]:
            opt_crops = []
            for oidx, oref in enumerate(opt["xrefs"]):
                crop_name = f"q{qn:03d}_opt_{opt['label'].lower()}_{oidx}.png"
                crop_path = crops_dir / crop_name
                build_upscaled_ocr_png(doc, oref["xref"], crop_path)
                opt_crops.append(crop_name)
                ocr_files.append(str(crop_path))
                # If option image is tall/compact (possible visual figure option), also inspect later during build
                oref["maybeGraphic"] = oref["h"] >= 38 and (oref["w"] / max(oref["h"], 1)) < 4.5
            opt["cropFiles"] = opt_crops

    doc.close()

    seg_file = scratch_dir / "segments.json"
    seg_file.write_text(json.dumps({
        "paperId": paper_id,
        "pdfPath": str(pdf_path),
        "totalQuestions": len(structured),
        "questions": structured,
    }, indent=2), encoding="utf-8")

    crop_list_file = scratch_dir / "ocr_file_list.txt"
    crop_list_file.write_text("\n".join(ocr_files) + "\n", encoding="utf-8")

    print(f"EXTRACTED {len(structured)} questions -> {seg_file}")
    print(f"Prepared {len(ocr_files)} OCR crop PNGs in {crops_dir}")
    print(f"Sample Vision OCR batch command:\n  xargs /tmp/vision_ocr < {crop_list_file} > {scratch_dir / 'ocr_raw.jsonl'}")


def clean_bilingual_ocr_text(text: str) -> str:
    """Clean Devanagari Hindi residue and normalize whitespace from Vision OCR lines."""
    if not text:
        return ""
    lines = []
    for raw_line in text.splitlines():
        line = raw_line.strip()
        if not line:
            continue
        # Strip Devanagari script tails (when English & Hindi share a single narrow PNG strip like Q53)
        if re.search(r"[\u0900-\u097F]", line):
            # Keep leading English/math prefix before Devanagari characters begin
            prefix = re.split(r"[\u0900-\u097F]+", line, maxsplit=1)[0].strip()
            # Drop leftover punctuation/fragments if mostly Devanagari
            if prefix and len(prefix) > 1 and not re.fullmatch(r"[\d\.\)\(:,\-\s]+", prefix):
                line = prefix
            else:
                continue
        # Strip leading option index prefix if captured inside XObject (rare)
        lines.append(line)
    joined = "\n".join(lines).strip()
    # Collapse spurious single spaces before punctuation
    joined = re.sub(r"\s+([,?;:])", r"\1", joined)
    return joined


def format_passage_stem(ocr_text: str) -> str:
    """Cleanly format Reading Comprehension / multi-part passage text."""
    lines = [ln.strip() for ln in ocr_text.splitlines() if ln.strip()]
    if not lines:
        return ""
    if lines[0].lower().startswith("read the following passage"):
        header = f"<b>{lines[0]}</b>"
        body_lines = lines[1:]
        q_line = ""
        if len(body_lines) >= 2 and body_lines[-1].endswith("?"):
            q_line = body_lines[-1]
            para_lines = body_lines[:-1]
        else:
            para_lines = body_lines

        # Join wrapped lines cleanly (preserve hyphenated compounds without inserting spaces)
        joined_para = ""
        for ln in para_lines:
            if not joined_para:
                joined_para = ln
            elif joined_para.endswith("-"):
                joined_para = f"{joined_para}{ln}"
            else:
                joined_para = f"{joined_para} {ln}"
        joined_para = re.sub(r"\s*—\s*", "—", joined_para)
        joined_para = re.sub(r"([a-zA-Z])-\s+ending", r"\1—ending", joined_para)
        joined_para = re.sub(r"milestones-wisdom", "milestones—wisdom", joined_para)

        if q_line:
            return f"{header}\n\n{joined_para}\n\n<b>Question:</b> {q_line}"
        return f"{header}\n\n{joined_para}"
    return "\n".join(lines)


def strip_option_prefix(opt_text: str) -> str:
    s = opt_text.strip()
    # Only strip if clearly an artifact prefix like "A) " or "1) " when not numeric equation
    return s


def render_audit_contact_sheets(
    pdf_path: Path,
    structured: List[Dict[str, Any]],
    built_questions: List[Dict[str, Any]],
    out_dir: Path,
    batch_size: int = 20,
) -> List[Path]:
    """Render side-by-side Original PDF vs Extracted JSON visual verification PNGs."""
    doc = fitz.open(str(pdf_path))
    q_by_num = {q["questionNumber"]: q for q in built_questions}
    seg_by_num = {s["questionNumber"]: s for s in structured}
    sheets: List[Path] = []

    sorted_nums = sorted(q_by_num.keys())
    for start in range(0, len(sorted_nums), batch_size):
        chunk_nums = sorted_nums[start:start + batch_size]
        sheet_doc = fitz.open()
        page_w = 1600
        row_h = 220
        margin = 16
        page_h = margin * 2 + row_h * len(chunk_nums)
        sp = sheet_doc.new_page(width=page_w, height=page_h)
        sp.draw_rect(fitz.Rect(0, 0, page_w, page_h), color=(0.9, 0.9, 0.9), fill=(1, 1, 1))

        for i, qn in enumerate(chunk_nums):
            q = q_by_num[qn]
            seg = seg_by_num[qn]
            y0 = margin + i * row_h
            y1 = y0 + row_h - 8
            sp.draw_rect(fitz.Rect(10, y0, page_w - 10, y1), color=(0.75, 0.78, 0.82), fill=(0.99, 0.99, 1.0), width=0.8)

            # Left half (760px): Original PDF crop across page(s) from stem top to option 4 bottom
            pno = seg["stemBoxPage"]
            last_opt_page = seg["options"][-1]["page"]
            left_box = fitz.Rect(18, y0 + 6, 770, y1 - 6)

            if last_opt_page == pno and seg["options"][-1]["rect"][3] > seg["stemRect"][1] + 2.0:
                src_page = doc[pno]
                sy0 = max(5.0, seg["stemRect"][1] - 4.0)
                sy1 = min(src_page.rect.height - 5.0, seg["options"][-1]["rect"][3] + 4.0)
                if sy1 <= sy0 + 2.0:
                    sy1 = min(src_page.rect.height - 5.0, sy0 + 40.0)
                clip_rect = fitz.Rect(8.0, sy0, src_page.rect.width - 8.0, sy1)
                crop_pix = src_page.get_pixmap(clip=clip_rect, dpi=150, alpha=False)
                scale = min(left_box.width / max(crop_pix.width, 1), left_box.height / max(crop_pix.height, 1))
                dw, dh = max(1.0, crop_pix.width * scale), max(1.0, crop_pix.height * scale)
                sp.insert_image(fitz.Rect(left_box.x0, left_box.y0, left_box.x0 + dw, left_box.y0 + dh), pixmap=crop_pix)
            else:
                # Cross-page OR 2-column wrap split: stitch stem region + last-option region vertically inside left_box
                src1, src2 = doc[pno], doc[last_opt_page]
                sy1_top = max(5.0, min(src1.rect.height - 15.0, seg["stemRect"][1] - 4.0))
                if last_opt_page == pno:
                    # Wrapped from left column bottom to right column top on same page
                    mid_x = src1.rect.width * 0.5
                    clip1 = fitz.Rect(8.0, sy1_top, mid_x, src1.rect.height - 5.0)
                    sy2_top = max(5.0, min(seg["options"][0]["rect"][1] - 4.0, 24.0))
                    sy2_bot = min(src2.rect.height - 5.0, max(sy2_top + 10.0, seg["options"][-1]["rect"][3] + 4.0))
                    clip2 = fitz.Rect(mid_x - 8.0, sy2_top, src2.rect.width - 8.0, sy2_bot)
                else:
                    clip1 = fitz.Rect(8.0, sy1_top, src1.rect.width - 8.0, src1.rect.height - 5.0)
                    same_next = [o for o in seg["options"] if o["page"] == last_opt_page]
                    min_next_y = min((o["rect"][1] for o in same_next), default=24.0)
                    sy2_top = max(5.0, min(24.0, min_next_y - 4.0))
                    sy2_bot = min(src2.rect.height - 5.0, max(sy2_top + 10.0, (same_next[-1]["rect"][3] + 4.0) if same_next else 250.0))
                    clip2 = fitz.Rect(8.0, sy2_top, src2.rect.width - 8.0, sy2_bot)
                pix1 = src1.get_pixmap(clip=clip1, dpi=140, alpha=False)
                pix2 = src2.get_pixmap(clip=clip2, dpi=140, alpha=False)

                gap = 4.0
                avail_h = left_box.height - gap
                total_nat_h = pix1.height + pix2.height
                scale = min(left_box.width / max(pix1.width, pix2.width, 1), avail_h / max(total_nat_h, 1))
                h1 = max(1.0, pix1.height * scale)
                w1 = max(1.0, pix1.width * scale)
                h2 = max(1.0, pix2.height * scale)
                w2 = max(1.0, pix2.width * scale)
                sp.insert_image(fitz.Rect(left_box.x0, left_box.y0, left_box.x0 + w1, left_box.y0 + h1), pixmap=pix1)
                sp.insert_image(fitz.Rect(left_box.x0, left_box.y0 + h1 + gap, left_box.x0 + w2, left_box.y0 + h1 + gap + h2), pixmap=pix2)

            # Divider line
            sp.draw_line(fitz.Point(785, y0 + 4), fitz.Point(785, y1 - 4), color=(0.7, 0.75, 0.8), width=1.0)

            # Right half (790px): Extracted Question Text, Options, Official Key badge, Diagram indicator, Topic
            opts_html = "".join(
                f"<div style='margin:1px 0;color:{'#047857' if idx == q['correctAnswerIndex'] else '#1e293b'};"
                f"font-weight:{'bold' if idx == q['correctAnswerIndex'] else 'normal'};'>"
                f"<b>{'*' if idx == q['correctAnswerIndex'] else ''}{chr(65+idx)}.</b> "
                f"{(opt or '[IMAGE OPTION]').replace('<', '&lt;').replace('>', '&gt;')}"
                f"{' [IMG]' if (q.get('optionImages') or [None]*4)[idx] else ''}</div>"
                for idx, opt in enumerate(q["options"])
            )
            stem_preview = q["questionText"]
            if len(stem_preview) > 420:
                stem_preview = stem_preview[:420] + " ...[truncated]"
            # Preserve <u>, <b>, <mark> visually in audit preview while escaping raw <
            stem_preview = (
                stem_preview.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
            )
            for tag in ("u", "b", "strong", "em", "i", "mark"):
                stem_preview = stem_preview.replace(f"&lt;{tag}&gt;", f"<{tag}>").replace(f"&lt;/{tag}&gt;", f"</{tag}>")

            diag_badge = f" | DIAG: {os.path.basename(q['diagramUrl'])}" if q.get("diagramUrl") else ""
            html = f"""
            <div style="font-family: Helvetica, Arial, sans-serif; font-size: 11px; line-height: 1.3; color: #0f172a;">
              <div style="font-weight: bold; color: #1d4ed8; margin-bottom: 3px;">
                Q{qn} [{q['sectionName']}] | Key: {q['correctAnswer']} | Status: {q.get('verificationStatus')}{diag_badge}
              </div>
              <div style="margin-bottom: 5px; background: #f8fafc; padding: 3px 5px; border: 1px solid #e2e8f0;">
                {stem_preview.replace(chr(10), '<br/>')}
              </div>
              {opts_html}
            </div>
            """
            sp.insert_htmlbox(fitz.Rect(796, y0 + 6, page_w - 18, y1 - 6), html)

        sheet_path = out_dir / f"audit_q{chunk_nums[0]:03d}_{chunk_nums[-1]:03d}.png"
        sheet_pix = sheet_doc[0].get_pixmap(alpha=False)
        sheet_pix.save(str(sheet_path))
        sheet_doc.close()
        sheets.append(sheet_path)

    doc.close()
    return sheets


def run_build(args: argparse.Namespace) -> None:
    paper_id = args.paper_id
    scratch_dir = Path(args.scratch_dir).resolve() / paper_id
    seg_file = scratch_dir / "segments.json"
    seg_payload = json.loads(seg_file.read_text(encoding="utf-8"))
    structured = seg_payload["questions"]
    pdf_path = Path(seg_payload["pdfPath"])

    # Load Vision OCR results (supports JSON array per file OR JSONL per line)
    ocr_map: Dict[str, str] = {}
    ocr_path = Path(args.ocr_json) if args.ocr_json else (scratch_dir / "ocr_raw.json")
    raw_content = ocr_path.read_text(encoding="utf-8").strip()
    if raw_content.startswith("["):
        for item in json.loads(raw_content):
            fname = os.path.basename(item.get("file", ""))
            ocr_map[fname] = item.get("text", "")
    else:
        for line in raw_content.splitlines():
            if not line.strip():
                continue
            item = json.loads(line)
            fname = os.path.basename(item.get("file", ""))
            ocr_map[fname] = item.get("text", "")

    # Optional verified overrides (keyed by str(questionNumber))
    overrides: Dict[str, Any] = {}
    if args.overrides and Path(args.overrides).exists():
        overrides = json.loads(Path(args.overrides).read_text(encoding="utf-8"))

    profile = SSCCGLTier1Profile(year=args.year)
    asset_engine = AssetEngine(str(PUBLIC_ROOT / "exam-assets"))
    asset_dir = PUBLIC_ROOT / "exam-assets" / "ssc" / "cgl" / str(args.year) / paper_id
    asset_web_prefix = f"/exam-assets/ssc/cgl/{args.year}/{paper_id}"

    # Extract page-level document for optional visual-option fallback if OCR blank
    doc = fitz.open(str(pdf_path))

    built_questions: List[Dict[str, Any]] = []
    defects_report: List[str] = []

    for seg in structured:
        qn = seg["questionNumber"]
        ov = overrides.get(str(qn), {})

        # 1. Assemble stem text
        raw_stem_parts = [clean_bilingual_ocr_text(ocr_map.get(cf, "")) for cf in seg["stemCropFiles"]]
        raw_stem = "\n".join(p for p in raw_stem_parts if p).strip()
        if seg.get("stemXrefs") and seg["stemXrefs"][0].get("kind") == "rc_long":
            stem_text = format_passage_stem(raw_stem)
        elif seg.get("stemXrefs") and seg["stemXrefs"][0].get("kind") == "table_or_diagram":
            # Keep all instruction prompt lines above the table/figure header (stop once a line ends with ':' or table begins)
            prompt_lines: List[str] = []
            for ln in [l.strip() for l in raw_stem.splitlines() if l.strip()]:
                if prompt_lines and re.match(r"^(?:Category|S\.?\s*No|Sl\.?\s*No|Name|Year|Item|Company|Subject)\b", ln, re.I):
                    break
                prompt_lines.append(ln)
                if ln.endswith(":"):
                    break
            stem_text = " ".join(prompt_lines) if prompt_lines else ""
        else:
            # Reflow hard line wraps while preserving numbered/lettered sub-lists (e.g. 1., 2., I., II., a., b.)
            lines = [ln.strip() for ln in raw_stem.splitlines() if ln.strip()]
            merged_lines: List[str] = []
            for ln in lines:
                if not merged_lines:
                    merged_lines.append(ln)
                elif re.match(r"^(?:\d+[\.\)]|[a-dA-D][\.\)]|[IVX]+[\.\)]|Statement|Conclusion|Note:)", ln):
                    merged_lines.append(ln)
                elif merged_lines[-1].endswith(":"):
                    merged_lines.append(ln)
                else:
                    merged_lines[-1] = f"{merged_lines[-1]} {ln}"
            stem_text = "\n".join(merged_lines)

        is_address_q = bool(
            re.search(r"addresses?\s+are\s+identical|identical\s+to\s+the\s+address|similar\s+address", stem_text, re.I)
        )
        if not is_address_q:
            stem_text = MathEngine.normalize_math_text(stem_text)
        stem_text = stem_text.replace("₴", "₹")
        if "questionText" in ov:
            stem_text = ov["questionText"]

        # 2. Assemble 4 options
        options_text: List[str] = []
        option_images: List[Optional[str]] = [None, None, None, None]
        for idx, opt in enumerate(seg["options"]):
            raw_opt_parts = [clean_bilingual_ocr_text(ocr_map.get(cf, "")) for cf in opt["cropFiles"]]
            raw_opt = " ".join(p.replace("\n", " ") for p in raw_opt_parts if p).strip()
            norm_opt = raw_opt if is_address_q else MathEngine.normalize_math_text(raw_opt)
            raw_opt = clean_and_normalize_option_text(norm_opt).replace("₴", "₹")
            # Only save an authentic visual figure option (not tiny single-digit text glyphs!) when OCR is empty
            if not raw_opt and opt["xrefs"] and any(xr.get("maybeGraphic") for xr in opt["xrefs"]):
                xref = opt["xrefs"][0]["xref"]
                dest = asset_dir / f"q{qn}_opt_{chr(97 + idx)}.png"
                web_url = f"{asset_web_prefix}/q{qn}_opt_{chr(97 + idx)}.png"
                raw_bytes = export_raw_xobject_png(doc, xref, dest)
                option_images[idx] = asset_engine.get_or_save_asset(raw_bytes, "png", str(dest), web_url)
            options_text.append(raw_opt)

        if "options" in ov:
            options_text = list(ov["options"])
        if "optionImages" in ov:
            option_images = list(ov["optionImages"])

        diag_url = ov.get("diagramUrl", seg.get("diagramUrl"))
        has_opt_imgs = any(u is not None for u in option_images)

        correct_idx = ov.get("correctAnswerIndex", seg["correctAnswerIndex"])
        correct_ans = ov.get("correctAnswer", chr(65 + correct_idx))
        opt_label_val = options_text[correct_idx] if options_text[correct_idx] else f"Option {correct_ans} Figure"
        explanation = ov.get(
            "explanation",
            f"Official SSC CGL {args.year} ({args.tier} — {args.date_display}, {args.shift}) "
            f"challenge response key confirms Option {correct_ans} ({opt_label_val}) as the correct answer."
        )

        short_id = f"cgl-{args.year}-{args.short_code}-q{qn}"
        q_obj: Dict[str, Any] = {
            "id": short_id,
            "questionNumber": qn,
            "sectionId": seg["sectionId"],
            "sectionName": seg["sectionName"],
            "questionText": stem_text,
            "options": options_text,
            "correctAnswer": correct_ans,
            "correctAnswerIndex": correct_idx,
            "explanation": explanation,
            "diagramUrl": diag_url,
            "optionImages": option_images if has_opt_imgs else None,
            "marks": profile.scoring.marks_correct,
            "negativeMarks": profile.scoring.marks_negative,
            "examId": "ssc-cgl",
            "year": args.year,
            "date": args.date,
            "shift": args.shift,
            "tier": args.tier,
            "language": "English",
        }
        if diag_url:
            q_obj["diagramUrls"] = [diag_url]
        if "questionAssets" in ov:
            q_obj["questionAssets"] = ov["questionAssets"]

        status, q_defects = QuestionVerificationGate.verify_question(q_obj, asset_engine)
        q_obj["verificationStatus"] = status
        if status != "VERIFIED" or q_defects:
            defects_report.extend(q_defects)

        built_questions.append(q_obj)

    doc.close()

    # Build contiguous section descriptors
    sections: List[Dict[str, Any]] = []
    idx_cursor = 0
    while idx_cursor < len(built_questions):
        sec_id = built_questions[idx_cursor]["sectionId"]
        sec_name = built_questions[idx_cursor]["sectionName"]
        start_idx = idx_cursor
        while idx_cursor < len(built_questions) and built_questions[idx_cursor]["sectionId"] == sec_id:
            idx_cursor += 1
        end_idx = idx_cursor - 1
        count = end_idx - start_idx + 1
        sections.append({
            "id": sec_id,
            "name": sec_name,
            "questionCount": count,
            "maxMarks": int(count * profile.scoring.marks_correct) if float(count * profile.scoring.marks_correct).is_integer() else count * profile.scoring.marks_correct,
            "startIndex": start_idx,
            "endIndex": end_idx,
        })

    paper_obj = {
        "id": paper_id,
        "examId": "ssc-cgl",
        "examName": "SSC CGL",
        "editionYear": args.year,
        "title": f"SSC CGL {args.tier} — {args.date_display} ({args.shift})",
        "subTitle": f"Official Question Paper Held on {args.date_display} {args.shift}",
        "date": args.date,
        "shift": args.shift,
        "tier": args.tier,
        "paperType": "CBE_OBJECTIVE",
        "paperCode": f"TIER1-{args.short_code.upper()}",
        "discipline": "Combined Graduate Level",
        "language": "English",
        "durationMinutes": profile.scoring.duration_minutes,
        "totalMarks": int(round(len(built_questions) * profile.scoring.marks_correct))
        if float(len(built_questions) * profile.scoring.marks_correct).is_integer()
        else len(built_questions) * profile.scoring.marks_correct,
        "totalQuestions": len(built_questions),
        "isComplete": len(built_questions) == profile.expected_questions and len(defects_report) == 0,
        "markingScheme": {
            "marksPerCorrect": profile.scoring.marks_correct,
            "negativeMarks": profile.scoring.marks_negative,
            "unansweredMarks": 0,
        },
        "sections": sections,
        "questions": built_questions,
    }

    out_json = EXAMS_DATA_DIR / f"{paper_id}.json"
    out_json.write_text(json.dumps(paper_obj, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    # Render 5 side-by-side contact sheets
    sheets = render_audit_contact_sheets(pdf_path, structured, built_questions, scratch_dir)

    verified_count = sum(1 for q in built_questions if q["verificationStatus"] == "VERIFIED")
    print(f"BUILT {paper_id}.json: {len(built_questions)} questions ({verified_count}/{len(built_questions)} VERIFIED)")
    if defects_report:
        print(f"DEFECTS ({len(defects_report)}):")
        for d in defects_report:
            print("  -", d)
    else:
        print("ZERO verification gate defects!")
    print("Contact sheets generated:")
    for s in sheets:
        print(" ", s)


def main() -> None:
    parser = argparse.ArgumentParser(description="Ingest an official SSC CGL 2025 PDF paper cleanly.")
    parser.add_argument("--pdf", required=True, help="Path to SSC CGL 2025 PDF")
    parser.add_argument("--paper-id", required=True, help="Canonical paper ID e.g. ssc-cgl-2025-12sep-s1")
    parser.add_argument("--short-code", required=True, help="Question ID short code e.g. 12sep-s1")
    parser.add_argument("--year", type=int, default=2025)
    parser.add_argument("--tier", default="Tier 1")
    parser.add_argument("--date", required=True, help="YYYY-MM-DD e.g. 2025-09-12")
    parser.add_argument("--date-display", required=True, help="e.g. 12 Sep 2025")
    parser.add_argument("--shift", required=True, help="e.g. Shift 1")
    parser.add_argument("--scratch-dir", required=True, help="Scratch directory for OCR crops & audit sheets")
    parser.add_argument("--stage", choices=["extract", "build"], required=True)
    parser.add_argument("--ocr-json", default="", help="Path to Apple Vision OCR JSON/JSONL file")
    parser.add_argument("--overrides", default="", help="Optional verified overrides JSON file")
    parser.add_argument("--allow-partial", action="store_true", help="Allow incomplete source PDFs cleanly flagged isComplete=false")
    args = parser.parse_args()

    if args.stage == "extract":
        run_extract(args)
    else:
        run_build(args)


if __name__ == "__main__":
    main()
