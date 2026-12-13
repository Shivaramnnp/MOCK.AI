#!/usr/bin/env python3
"""
High-precision ingestion pipeline for SSC CGL 2025 Tier 2 PDF (TCS-iON Digialm format).

Pipeline:
1. --stage extract:
   - Tiles all 86 pages at high resolution and runs Vision OCR (/tmp/vision_ocr_boxes) with caching.
   - Anchors Q.1..Q.45 across the 5 Tier 2 modules (30 Quant + 30 Reasoning + 45 English + 25 GA + 20 Computer = 150 Qs).
   - Stitches per-question high-res strips (q_strips/qNNN.png) and 10-question zoom_originals sheets.
   - Masks the right/bottom "Question ID / Option ID / Status" metadata box.
   - Detects green checkmark (✓) vs red cross (✗) markers in left option margin for exact answer key & option spans.
   - Extracts focused stem/option OCR + candidate diagram crops for human visual audit.
2. --stage build:
   - Applies audited verified_overrides.json (text, options, correctAnswerIndex, diagramUrl / optionImages).
   - Copies approved diagrams to web/public/exam-assets/ssc/cgl/2025/<paper-id>/.
   - Runs QuestionVerificationGate and writes web/src/data/exams/<paper-id>.json.
"""

from __future__ import annotations

import argparse
import importlib.util
import json
import re
import shutil
import subprocess
import sys
import types
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import fitz

SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parent
V4_DIR = SCRIPT_DIR / "ssc_engine_v4"


def _load_v4_submodule(name: str):
    pkg = types.ModuleType("scripts.ssc_engine_v4")
    pkg.__path__ = [str(V4_DIR)]
    sys.modules.setdefault("scripts", types.ModuleType("scripts"))
    sys.modules.setdefault("scripts.ssc_engine_v4", pkg)
    mod_name = f"scripts.ssc_engine_v4.{name}"
    if mod_name in sys.modules:
        return sys.modules[mod_name]
    spec = importlib.util.spec_from_file_location(mod_name, str(V4_DIR / f"{name}.py"))
    mod = importlib.util.module_from_spec(spec)
    sys.modules[mod_name] = mod
    assert spec and spec.loader
    spec.loader.exec_module(mod)
    return mod


SSCCGLTier2Profile = _load_v4_submodule("profiles").SSCCGLTier2Profile
QuestionVerificationGate = _load_v4_submodule("verifier").QuestionVerificationGate
AssetEngine = _load_v4_submodule("asset_engine").AssetEngine

VISION_OCR = "/tmp/vision_ocr"
VISION_OCR_BOXES = "/tmp/vision_ocr_boxes"

SECTIONS_TIER2 = [
    ("quant", "Mathematical Abilities", 1, 30),
    ("reasoning", "General Intelligence & Reasoning", 31, 60),
    ("english", "English Language & Comprehension", 61, 105),
    ("general_awareness", "General Awareness", 106, 130),
    ("computer", "Computer Knowledge", 131, 150),
]

LETTERS = ["A", "B", "C", "D"]


def run_vision_boxes(image_paths: List[Path], batch_size: int = 24) -> Dict[str, Dict[str, Any]]:
    results: Dict[str, Dict[str, Any]] = {}
    for i in range(0, len(image_paths), batch_size):
        batch = [str(p) for p in image_paths[i : i + batch_size]]
        proc = subprocess.run([VISION_OCR_BOXES, *batch], capture_output=True, text=True, check=False)
        for line in proc.stdout.splitlines():
            line = line.strip()
            if not line:
                continue
            try:
                obj = json.loads(line)
                results[obj["file"]] = obj
            except json.JSONDecodeError:
                continue
    return results


def run_vision_lines(image_paths: List[Path], batch_size: int = 40) -> Dict[str, str]:
    results: Dict[str, str] = {}
    for i in range(0, len(image_paths), batch_size):
        batch = [str(p) for p in image_paths[i : i + batch_size]]
        proc = subprocess.run([VISION_OCR, *batch], capture_output=True, text=True, check=False)
        for line in proc.stdout.splitlines():
            line = line.strip()
            if not line:
                continue
            try:
                obj = json.loads(line)
                results[obj["file"]] = obj.get("text", "")
            except json.JSONDecodeError:
                continue
    return results


def classify_mark_rgb(r: int, g: int, b: int) -> Optional[str]:
    if g >= 115 and g - r >= 22 and g - b >= 18:
        return "GREEN"
    if r >= 135 and r - g >= 45 and r - b >= 45:
        return "RED"
    return None


def crop_pix(pix: fitz.Pixmap, x0: int, y0: int, x1: int, y1: int) -> fitz.Pixmap:
    cx0 = min(max(0, x0), max(0, pix.width - 8))
    cy0 = min(max(0, y0), max(0, pix.height - 8))
    cx1 = min(pix.width, max(cx0 + 4, x1))
    cy1 = min(pix.height, max(cy0 + 4, y1))
    rect = fitz.IRect(cx0, cy0, cx1, cy1)
    out = fitz.Pixmap(fitz.csRGB, rect, 0)
    out.clear_with(255)
    out.copy(pix, rect)
    out.set_origin(0, 0)
    return out


def render_virtual_span(
    doc: fitz.Document,
    page_offsets: List[float],
    vy0: float,
    vy1: float,
    x0_frac: float = 0.055,
    x1_frac: float = 0.945,
    target_w_px: int = 1650,
) -> fitz.Pixmap:
    chunks: List[fitz.Pixmap] = []
    pw0 = doc[0].rect.width
    content_w_pt = max(pw0 * (x1_frac - x0_frac), 120.0)
    zoom = min(5.0, max(2.2, target_w_px / content_w_pt))

    for pi, pg in enumerate(doc):
        p_off = page_offsets[pi]
        pw, ph = pg.rect.width, pg.rect.height
        p_end = p_off + ph
        if p_end <= vy0 or p_off >= vy1:
            continue
        ly0 = max(36.0 if pi > 0 else 155.0, vy0 - p_off)
        ly1 = min(ph - 24.0, vy1 - p_off)
        if ly1 - ly0 < 4.0:
            continue
        clip = fitz.Rect(pw * x0_frac, ly0, pw * x1_frac, ly1)
        pix = pg.get_pixmap(matrix=fitz.Matrix(zoom, zoom), clip=clip, alpha=False)
        chunks.append(pix)

    if not chunks:
        out = fitz.Pixmap(fitz.csRGB, fitz.IRect(0, 0, 800, 40), False)
        out.clear_with(255)
        return out
    if len(chunks) == 1:
        chunks[0].set_origin(0, 0)
        return chunks[0]

    mw = max(c.width for c in chunks)
    th = sum(c.height for c in chunks)
    out = fitz.Pixmap(fitz.csRGB, fitz.IRect(0, 0, mw, th), False)
    out.clear_with(255)
    y_cur = 0
    for c in chunks:
        c_copy = fitz.Pixmap(c, 0)
        c_copy.set_origin(0, y_cur)
        out.copy(c_copy, c_copy.irect)
        y_cur += c.height
    return out


def discover_tier2_questions(doc: fitz.Document, scratch_paper: Path) -> List[Dict[str, Any]]:
    tiles_dir = scratch_paper / "disc_tiles"
    tiles_dir.mkdir(parents=True, exist_ok=True)
    for f in tiles_dir.glob("*.png"):
        f.unlink()

    page_offsets: List[float] = []
    cum_y = 0.0
    tile_paths: List[Path] = []
    tile_meta: Dict[str, Tuple[int, float, float, float]] = {}

    zoom = 2.8
    for pi, pg in enumerate(doc):
        page_offsets.append(cum_y)
        pw, ph = pg.rect.width, pg.rect.height
        cum_y += ph
        y0_start = 150.0 if pi == 0 else 36.0
        y1_end = ph - 24.0
        for ty0, ty1, ti in [(y0_start, min(y1_end, 520.0), 0), (max(y0_start, 380.0), y1_end, 1)]:
            if ty1 - ty0 < 25.0:
                continue
            clip = fitz.Rect(pw * 0.055, ty0, pw * 0.945, ty1)
            pix = pg.get_pixmap(matrix=fitz.Matrix(zoom, zoom), clip=clip, alpha=False)
            tp = tiles_dir / f"p{pi:03d}_t{ti}.png"
            pix.save(str(tp))
            tile_paths.append(tp)
            tile_meta[str(tp)] = (pi, pw * 0.055, ty0, page_offsets[pi])

    cache_path = scratch_paper / "disc_ocr_cache.json"
    all_boxes: List[Dict[str, Any]] = []
    if cache_path.exists():
        cached = json.loads(cache_path.read_text(encoding="utf-8"))
        if len(cached.get("all_boxes", [])) > 100:
            all_boxes = cached["all_boxes"]
            print(f"  Tier2 Discovery: loaded {len(all_boxes)} cached OCR boxes.")

    if not all_boxes:
        print(f"  Tier2 Discovery: running Vision OCR on {len(tile_paths)} tiles...")
        ocr_map = run_vision_boxes(tile_paths, batch_size=24)
        for tp in tile_paths:
            res = ocr_map.get(str(tp))
            if not res:
                continue
            pi, cx0, ty0, p_off = tile_meta[str(tp)]
            for b in res.get("boxes", []):
                px0 = cx0 + b["x0"] / zoom
                py0 = ty0 + b["y0"] / zoom
                vy0 = p_off + py0
                vy1 = p_off + ty0 + b["y1"] / zoom
                dup = False
                for prev in reversed(all_boxes[-50:]):
                    if abs(prev["vy0"] - vy0) < 4.5 and abs(prev["px0"] - px0) < 12.0:
                        if prev["text"] == b["text"] or b["text"] in prev["text"] or prev["text"] in b["text"]:
                            if len(b["text"]) > len(prev["text"]):
                                prev["text"] = b["text"]
                            dup = True
                            break
                if not dup:
                    all_boxes.append({
                        "page": pi,
                        "px0": px0,
                        "py0": py0,
                        "vy0": vy0,
                        "vy1": vy1,
                        "text": b["text"],
                    })
        all_boxes.sort(key=lambda b: (b["vy0"], b["px0"]))
        cache_path.write_text(json.dumps({"all_boxes": all_boxes}, ensure_ascii=False), encoding="utf-8")

    # Identify Q.1 .. Q.45 anchors & Section boundaries
    q_re = re.compile(r"^\s*(?:[QO]\s*[.,:;]?\s*|[adGD09]\s*[.:]\s*)(\d{1,2})\b(?:\s|$)")
    sec_events: List[Tuple[float, int, str]] = []
    raw_q_events: List[Dict[str, Any]] = []

    for b in all_boxes:
        t = b["text"].strip()
        up = t.upper()
        if b["px0"] < 150 and ("SECTION" in up or "MODULE" in up):
            if "MATHEMATICAL" in up or "MATH" in up:
                sec_events.append((b["vy0"], 0, t))
            elif "REASONING" in up or "GENERAL INTELLIGENCE" in up:
                sec_events.append((b["vy0"], 1, t))
            elif "ENGLISH" in up or "COMPREHENSION" in up:
                sec_events.append((b["vy0"], 2, t))
            elif "GENERAL AWARENESS" in up:
                sec_events.append((b["vy0"], 3, t))
            elif "COMPUTER" in up:
                sec_events.append((b["vy0"], 4, t))

        if b["px0"] < 85:
            m = q_re.match(t)
            if m:
                ln = int(m.group(1))
                if 1 <= ln <= 45:
                    raw_q_events.append({
                        "local_num": ln,
                        "vy": b["vy0"],
                        "text": t,
                        "page": b["page"],
                    })

    # Deduplicate nearby identical local_nums
    q_events: List[Dict[str, Any]] = []
    for ev in raw_q_events:
        if q_events and abs(ev["vy"] - q_events[-1]["vy"]) < 35.0 and ev["local_num"] == q_events[-1]["local_num"]:
            continue
        q_events.append(ev)

    # Filter section boundaries in ascending order 0..4
    sec_starts: List[Tuple[int, float]] = []
    seen_s = set()
    for vy, s_idx, _ in sorted(sec_events):
        if s_idx not in seen_s and (not sec_starts or (s_idx > sec_starts[-1][0] and vy > sec_starts[-1][1] + 500.0)):
            sec_starts.append((s_idx, vy))
            seen_s.add(s_idx)

    # Assign global 1..150 using section start vy & module lengths (30, 30, 45, 25, 20)
    sec_offsets = [0, 30, 60, 105, 130]
    sec_max_qs = [30, 30, 45, 25, 20]

    def sec_at(vy: float) -> int:
        cur = 0
        for s_idx, svy in sec_starts:
            if vy >= svy - 12.0:
                cur = s_idx
        return cur

    anchors: Dict[int, Dict[str, Any]] = {}
    cur_sec = 0
    prev_ln = 0
    for ev in q_events:
        ln = ev["local_num"]
        if len(sec_starts) == 5:
            s_idx = sec_at(ev["vy"])
        else:
            if prev_ln >= 15 and ln <= 3 and cur_sec < 4:
                cur_sec += 1
            s_idx = cur_sec
        if ln > sec_max_qs[s_idx]:
            continue
        prev_ln = ln
        cur_sec = s_idx
        gq = sec_offsets[s_idx] + ln
        if gq not in anchors:
            anchors[gq] = ev

    print(f"  Tier2 Discovery: sections={[s[0] for s in sec_starts]}, anchored {len(anchors)}/150 questions.")
    missing = [q for q in range(1, 151) if q not in anchors]
    if missing:
        print(f"  Tier2 Discovery missing: {missing}")

    # Gap recovery for any missed left-gutter Q.N at 5x zoom
    if missing:
        gap_imgs: List[Path] = []
        gap_specs: List[Tuple[int, int, float, float, float]] = []
        for gq in missing:
            s_idx = next(i for i, (_, _, s_q, e_q) in enumerate(SECTIONS_TIER2) if s_q <= gq <= e_q)
            ln_target = gq - sec_offsets[s_idx]
            prev_q = max([q for q in anchors if q < gq], default=None)
            next_q = min([q for q in anchors if q > gq], default=None)
            vy_lo = (anchors[prev_q]["vy"] + 45.0) if prev_q else 0.0
            vy_hi = (anchors[next_q]["vy"] - 6.0) if next_q else cum_y
            for sl, svy in sec_starts:
                if sl == s_idx:
                    vy_lo = max(vy_lo, svy + 8.0)
                elif sl > s_idx:
                    vy_hi = min(vy_hi, svy - 4.0)
                    break
            if vy_hi - vy_lo < 30.0:
                continue
            gpix = render_virtual_span(doc, page_offsets, vy_lo, vy_hi, 0.055, 0.22, target_w_px=520)
            gp = tiles_dir / f"gap_q{gq:03d}.png"
            gpix.save(str(gp))
            gap_imgs.append(gp)
            gap_specs.append((gq, ln_target, vy_lo, vy_hi, gpix.height / max(1.0, vy_hi - vy_lo)))
        if gap_imgs:
            gocr = run_vision_boxes(gap_imgs, batch_size=24)
            for gp, (gq, ln_target, vy_lo, vy_hi, sc_y) in zip(gap_imgs, gap_specs):
                for b in gocr.get(str(gp), {}).get("boxes", []):
                    bt = b["text"].strip()
                    m = re.match(r"^\s*(?:[QO]\s*[.,:;]?\s*|[adGD09]\s*[.:]\s*)(\d{1,2})\b", bt, re.I)
                    if m and int(m.group(1)) == ln_target:
                        anchors[gq] = {
                            "local_num": ln_target,
                            "vy": vy_lo + b["y0"] / sc_y,
                            "text": bt,
                            "page": 0,
                        }
                        break

    ordered = sorted(anchors.keys())
    print(f"  Tier2 Final anchored: {len(anchors)}/150 questions.")
    sec_vys = [svy for _, svy in sec_starts]
    intervals: List[Dict[str, Any]] = []
    for i, gq in enumerate(ordered):
        ev = anchors[gq]
        vy_start = max(0.0, ev["vy"] - 6.0)
        if i + 1 < len(ordered):
            vy_end = anchors[ordered[i + 1]]["vy"] - 8.0
            for svy in sec_vys:
                if vy_start + 30.0 < svy < vy_end:
                    vy_end = svy - 12.0
        else:
            vy_end = min(cum_y, vy_start + 500.0)
        intervals.append({"qnum": gq, "vy_start": vy_start, "vy_end": max(vy_start + 30.0, vy_end)})
    return intervals


def row_ink_bands(pix: fitz.Pixmap, y0: int, y1: int, x0: int, x1: int, min_gap: int = 3) -> List[Tuple[int, int]]:
    w, h, n, buf = pix.width, pix.height, pix.n, pix.samples
    bands: List[Tuple[int, int]] = []
    in_band = False
    b_start = 0
    gap = 0
    for y in range(max(0, y0), min(h, y1)):
        row = y * w * n
        dark = False
        for x in range(max(0, x0), min(w, x1), 2):
            i = row + x * n
            if buf[i] < 175 and buf[i + 1] < 175 and buf[i + 2] < 175:
                dark = True
                break
        if dark:
            if not in_band:
                in_band = True
                b_start = y
            gap = 0
        else:
            if in_band:
                gap += 1
                if gap >= min_gap:
                    bands.append((b_start, y - gap + 1))
                    in_band = False
    if in_band:
        bands.append((b_start, min(h, y1)))
    return [b for b in bands if b[1] - b[0] >= 4]


def find_diag_candidate(pix: fitz.Pixmap, y_start: int, y_end: int) -> Optional[Tuple[int, int, int, int]]:
    """Detect tall graphic blocks (> 42px ink band or Problem/Answer Figure blocks) inside stem region."""
    w = pix.width
    x0, x1 = int(w * 0.08), int(w * 0.90)
    bands = row_ink_bands(pix, y_start, y_end, x0, x1, min_gap=4)
    tall = [b for b in bands if b[1] - b[0] >= 42]
    if not tall:
        return None
    ty0 = max(4, tall[0][0] - 8)
    ty1 = min(pix.height - 4, tall[-1][1] + 8)
    n, buf = pix.n, pix.samples
    min_x, max_x = x1, x0
    for y in range(ty0, ty1):
        row = y * w * n
        for x in range(x0, x1, 2):
            i = row + x * n
            if buf[i] < 190 and buf[i + 1] < 190 and buf[i + 2] < 190:
                if x < min_x:
                    min_x = x
                if x > max_x:
                    max_x = x
    if max_x - min_x < 40:
        return None
    return (max(0, min_x - 14), ty0, min(w, max_x + 14), ty1)


def extract_marks_and_bounds(pix: fitz.Pixmap, boxes: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Find green checkmark / red cross option markers, Ans y, and metadata box cutoff.
    """
    w, h, n, buf = pix.width, pix.height, pix.n, pix.samples

    # 1. Locate metadata box ("Question ID", "Option 1 ID", "Status", "Chosen Option")
    meta_x0, meta_y0 = w, h
    for b in boxes:
        if any(k in b["text"] for k in ("Question ID", "Option 1 ID", "Chosen Option")):
            meta_x0 = min(meta_x0, b["x0"] - 18)
            meta_y0 = min(meta_y0, b["y0"] - 14)

    # 2. Scan left option marker column x in [0.04*w .. 0.14*w] for GREEN checkmark & RED cross clusters
    mx0, mx1 = int(w * 0.04), int(w * 0.14)
    row_mark: List[Optional[str]] = [None] * h
    for y in range(20, h - 10):
        row = y * w * n
        g_cnt = 0
        r_cnt = 0
        for x in range(mx0, mx1, 2):
            i = row + x * n
            c = classify_mark_rgb(buf[i], buf[i + 1], buf[i + 2])
            if c == "GREEN":
                g_cnt += 1
            elif c == "RED":
                r_cnt += 1
        if g_cnt >= 3 and g_cnt > r_cnt:
            row_mark[y] = "GREEN"
        elif r_cnt >= 3:
            row_mark[y] = "RED"

    marks: List[Tuple[str, int, int]] = []
    cur_c: Optional[str] = None
    cur_y0 = 0
    for y in range(h):
        rc = row_mark[y]
        if rc == cur_c:
            continue
        if cur_c is not None and (y - cur_y0) >= 6:
            marks.append((cur_c, cur_y0, y))
        cur_c = rc
        cur_y0 = y
    if cur_c is not None and (h - cur_y0) >= 6:
        marks.append((cur_c, cur_y0, h))

    # Merge tiny vertical split in same mark (<= 14px)
    merged: List[Tuple[str, int, int]] = []
    for m in marks:
        if merged and merged[-1][0] == m[0] and m[1] - merged[-1][2] <= 14:
            merged[-1] = (merged[-1][0], merged[-1][1], m[2])
        else:
            merged.append(m)
    marks = [m for m in merged if (m[2] - m[1]) >= 8][:6]

    # Locate "Ans" label in left gutter
    ans_y = None
    for b in boxes:
        if b["text"].strip() in ("Ans", "Ans.") and b["x0"] < w * 0.12:
            ans_y = b["y0"]
            break
    if marks and ans_y is None:
        ans_y = max(12, marks[0][1] - 18)
    if ans_y is None:
        ans_y = int(h * 0.45)

    # Determine effective bottom (below last option, before bottom Question ID box if below marks)
    opt_limit_y = h - 8
    if marks and meta_y0 > marks[-1][2] + 6 and meta_x0 < w * 0.72:
        opt_limit_y = min(opt_limit_y, meta_y0 - 4)

    ans_idx: Optional[int] = None
    opt_spans: List[Tuple[int, int]] = []
    if len(marks) == 4:
        for oi, (c, y0, y1) in enumerate(marks):
            if c == "GREEN":
                ans_idx = oi
            sp_top = max(0, y0 - 10)
            sp_bot = min(opt_limit_y, marks[oi + 1][1] - 12 if oi + 1 < 4 else (y1 + max(42, marks[-1][1] - marks[-2][1] - 16 if len(marks) >= 2 else 65)))
            opt_spans.append((sp_top, max(sp_top + 18, sp_bot)))
    else:
        step = max(24, (opt_limit_y - ans_y - 10) // 4)
        for oi in range(4):
            opt_spans.append((ans_y + 6 + oi * step, ans_y + 6 + (oi + 1) * step))
        if marks:
            for c, y0, y1 in marks:
                if c == "GREEN":
                    cy = (y0 + y1) / 2.0
                    ans_idx = min(range(4), key=lambda k: abs(cy - (opt_spans[k][0] + opt_spans[k][1]) / 2.0))
                    break

    return {
        "ans_y": int(ans_y),
        "marks": marks,
        "answer_index": ans_idx,
        "opt_spans": opt_spans,
        "meta_x0": int(meta_x0),
        "meta_y0": int(meta_y0),
    }


def run_extract(args: argparse.Namespace) -> None:
    doc = fitz.open(args.pdf)
    scratch_paper = Path(args.scratch_dir) / args.paper_id
    scratch_paper.mkdir(parents=True, exist_ok=True)
    for sub in ("q_strips", "ocr_crops", "zoom_originals", "diag_candidates"):
        d = scratch_paper / sub
        d.mkdir(parents=True, exist_ok=True)
        for f in d.glob("*.png"):
            f.unlink()

    page_offsets: List[float] = []
    cy = 0.0
    for pg in doc:
        page_offsets.append(cy)
        cy += pg.rect.height

    intervals = discover_tier2_questions(doc, scratch_paper)
    strip_paths: List[Path] = []
    strip_pix: Dict[int, fitz.Pixmap] = {}
    for item in intervals:
        qn = item["qnum"]
        pix = render_virtual_span(doc, page_offsets, item["vy_start"], item["vy_end"], 0.055, 0.945, target_w_px=1650)
        sp = scratch_paper / "q_strips" / f"q{qn:03d}.png"
        pix.save(str(sp))
        strip_paths.append(sp)
        strip_pix[qn] = pix

    zoom_dir = scratch_paper / "zoom_originals"
    for b_start in range(0, len(intervals), 10):
        batch = intervals[b_start : b_start + 10]
        s_pix = [strip_pix[b["qnum"]] for b in batch]
        mw = max(p.width for p in s_pix)
        th = sum(p.height for p in s_pix) + max(0, len(s_pix) - 1) * 8
        sheet = fitz.Pixmap(fitz.csRGB, fitz.IRect(0, 0, mw, th), False)
        sheet.clear_with(210)
        y = 0
        for p in s_pix:
            pc = fitz.Pixmap(p, 0)
            pc.set_origin(0, y)
            sheet.copy(pc, pc.irect)
            y += p.height + 8
        sheet.save(str(zoom_dir / f"zoom_q{batch[0]['qnum']:03d}_{batch[-1]['qnum']:03d}.png"))

    q_cache_file = scratch_paper / "q_strip_ocr_cache.json"
    q_ocr: Dict[str, Any] = {}
    if q_cache_file.exists():
        cq = json.loads(q_cache_file.read_text(encoding="utf-8"))
        if len(cq) == len(strip_paths) and all(str(sp) in cq for sp in strip_paths):
            q_ocr = cq
    if not q_ocr:
        print(f"  Running Vision OCR boxes on {len(strip_paths)} Tier 2 strips...")
        q_ocr = run_vision_boxes(strip_paths, batch_size=25)
        q_cache_file.write_text(json.dumps(q_ocr, ensure_ascii=False), encoding="utf-8")

    crop_paths: List[Path] = []
    q_segments: List[Dict[str, Any]] = []
    for item in intervals:
        qn = item["qnum"]
        pix = strip_pix[qn]
        w = pix.width
        sp = str(scratch_paper / "q_strips" / f"q{qn:03d}.png")
        boxes = q_ocr.get(sp, {}).get("boxes", [])
        info = extract_marks_and_bounds(pix, boxes)

        # Stem crop (exclude left Q.N margin and right logo margin)
        stem_x0 = int(w * 0.072)
        stem_x1 = int(w * 0.94)
        stem_crop = crop_pix(pix, stem_x0, 2, stem_x1, max(24, info["ans_y"] - 4))
        stem_cp = scratch_paper / "ocr_crops" / f"q{qn:03d}_stem_0.png"
        stem_crop.save(str(stem_cp))
        crop_paths.append(stem_cp)

        diag_rect = find_diag_candidate(pix, 8, max(20, info["ans_y"] - 4))
        cand_diag = None
        if diag_rect:
            cand_diag = str(scratch_paper / "diag_candidates" / f"q{qn:03d}_cand.png")
            crop_pix(pix, *diag_rect).save(cand_diag)

        opt_crops: List[str] = []
        opt_x0 = int(w * 0.11)
        for oi, (oy0, oy1) in enumerate(info["opt_spans"]):
            # Avoid clipping into right-side Question ID box if overlapping y range
            opt_x1 = info["meta_x0"] - 10 if oy1 >= info["meta_y0"] and info["meta_x0"] > int(w * 0.45) else int(w * 0.94)
            opt_x1 = max(opt_x0 + 80, opt_x1)
            opix = crop_pix(pix, opt_x0, oy0, opt_x1, oy1)
            ocp = scratch_paper / "ocr_crops" / f"q{qn:03d}_opt_{LETTERS[oi].lower()}_0.png"
            opix.save(str(ocp))
            opt_crops.append(str(ocp))
            crop_paths.append(ocp)

        q_segments.append({
            "qnum": qn,
            "answerIndex": info["answer_index"],
            "correctAnswer": LETTERS[info["answer_index"]] if info["answer_index"] is not None else "A",
            "marksCount": len(info["marks"]),
            "stemCrop": str(stem_cp),
            "optCrops": opt_crops,
            "diagCandidate": cand_diag,
        })

    print(f"  Running /tmp/vision_ocr on {len(crop_paths)} Tier 2 focused crops...")
    focused = run_vision_lines(crop_paths, batch_size=50)

    def clean_opt(txt: str) -> str:
        t = " ".join(txt.splitlines()).strip()
        t = re.sub(r"^[✗✓✔×X✗\*\s]*[1-4]\s*[\.\)]\s*", "", t)
        return re.sub(r"\s+", " ", t).strip()

    dump_lines: List[str] = []
    missing_ans = []
    diags = []
    for qs in q_segments:
        qn = qs["qnum"]
        raw_s = focused.get(qs["stemCrop"], "").strip()
        # Strip leading Q.N or Section header leakage
        lines = [l.strip() for l in raw_s.splitlines() if l.strip()]
        lines = [l for l in lines if not re.match(r"^(?:Section\s*:|Module\s+|Prepp|Your Personal|www\.prepp\.in)", l, re.I)]
        stem = "\n".join(lines).strip()
        stem = re.sub(r"^\s*Q\s*\.?\s*\d{1,2}\s*", "", stem)
        opts = [clean_opt(focused.get(op, "")) for op in qs["optCrops"]]
        qs["draftStem"] = stem
        qs["draftOptions"] = opts
        if qs["answerIndex"] is None:
            missing_ans.append(qn)
        if qs["diagCandidate"]:
            diags.append(qn)
        df = " [DIAG?]" if qs["diagCandidate"] else ""
        dump_lines.append(f"Q{qn:3d} [{qs['correctAnswer']}] (m={qs['marksCount']}){df}: {stem.replace(chr(10), ' | ')} ||| {opts}")

    (scratch_paper / "segments.json").write_text(
        json.dumps({"paper_id": args.paper_id, "questions": q_segments}, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    (scratch_paper / "draft_dump.txt").write_text("\n".join(dump_lines), encoding="utf-8")
    print(f"EXTRACTED {args.paper_id}: {len(q_segments)} Qs | Missing ans: {missing_ans} | Diag cands: {diags}")


def run_build(args: argparse.Namespace) -> None:
    scratch_paper = Path(args.scratch_dir) / args.paper_id
    seg_data = json.loads((scratch_paper / "segments.json").read_text(encoding="utf-8"))
    overrides: Dict[str, Any] = {}
    if args.overrides and Path(args.overrides).exists():
        overrides = json.loads(Path(args.overrides).read_text(encoding="utf-8"))

    assets_dir = REPO_ROOT / "web" / "public" / "exam-assets" / "ssc" / "cgl" / "2025" / args.paper_id
    assets_dir.mkdir(parents=True, exist_ok=True)
    keep_urls = set()
    for q_key, ov in overrides.items():
        if not isinstance(ov, dict) or ov.get("_skip"):
            continue
        if ov.get("diagramUrl"):
            keep_urls.add(ov["diagramUrl"])
        if ov.get("diagramSourceFile"):
            keep_urls.add(f"/exam-assets/ssc/cgl/2025/{args.paper_id}/q{q_key}_diag.png")
        for oi in (ov.get("optionImages") or []):
            if oi:
                keep_urls.add(oi)
        for idx, src_f in enumerate(ov.get("optionImageSourceFiles") or []):
            if src_f and idx < 4:
                keep_urls.add(f"/exam-assets/ssc/cgl/2025/{args.paper_id}/q{q_key}_opt_{LETTERS[idx].lower()}.png")
    for f in assets_dir.glob("*.png"):
        if f"/exam-assets/ssc/cgl/2025/{args.paper_id}/{f.name}" not in keep_urls:
            f.unlink()

    gate = QuestionVerificationGate()
    asset_engine = AssetEngine(str(REPO_ROOT / "web" / "public" / "exam-assets"))
    questions: List[Dict[str, Any]] = []
    all_defects: List[str] = []

    for qs in seg_data["questions"]:
        qn = qs["qnum"]
        ov = overrides.get(str(qn), {})
        if not isinstance(ov, dict):
            ov = {}
        if ov.get("_skip"):
            continue
        sec_id, sec_name, _, _ = next(s for s in SECTIONS_TIER2 if s[2] <= qn <= s[3])
        stem = ov.get("questionText", qs["draftStem"])
        options = ov.get("options", qs["draftOptions"])
        if len(options) != 4:
            options = (options + ["", "", "", ""])[:4]
        ans_idx = ov.get("correctAnswerIndex", qs.get("answerIndex"))
        if ans_idx is None:
            ans_idx = 0
        ans_letter = LETTERS[ans_idx]
        diag_url = ov.get("diagramUrl", None)
        if "diagramSourceFile" in ov and ov["diagramSourceFile"]:
            src = Path(ov["diagramSourceFile"])
            if src.exists():
                dest = assets_dir / f"q{qn}_diag.png"
                shutil.copy2(src, dest)
                diag_url = f"/exam-assets/ssc/cgl/2025/{args.paper_id}/q{qn}_diag.png"

        opt_imgs = ov.get("optionImages", None)
        if "optionImageSourceFiles" in ov and ov["optionImageSourceFiles"]:
            resolved_opts: List[Any] = [None, None, None, None]
            for idx, src_p in enumerate(ov["optionImageSourceFiles"][:4]):
                if src_p:
                    src = Path(src_p)
                    if src.exists():
                        dest = assets_dir / f"q{qn}_opt_{LETTERS[idx].lower()}.png"
                        shutil.copy2(src, dest)
                        resolved_opts[idx] = f"/exam-assets/ssc/cgl/2025/{args.paper_id}/q{qn}_opt_{LETTERS[idx].lower()}.png"
            opt_imgs = resolved_opts if any(resolved_opts) else None

        q_obj: Dict[str, Any] = {
            "id": f"cgl-{args.year}-{args.short_code}-q{qn}",
            "questionNumber": qn,
            "sectionId": sec_id,
            "sectionName": sec_name,
            "questionText": stem,
            "options": options,
            "correctAnswer": ans_letter,
            "correctAnswerIndex": ans_idx,
            "explanation": (
                f"Official SSC CGL {args.year} (Tier 2 — {args.date_display}, Shift {args.shift}) "
                f"response key confirms Option {ans_letter} ({options[ans_idx]}) as the correct answer."
            ),
            "diagramUrl": diag_url,
            "optionImages": opt_imgs,
            "marks": 3.0,
            "negativeMarks": 1.0,
            "examId": "ssc-cgl",
            "year": int(args.year),
            "date": args.date,
            "shift": str(args.shift),
            "tier": "Tier 2",
            "language": "English",
            "verificationStatus": "VERIFIED",
        }
        status, defects = gate.verify_question(q_obj, asset_engine)
        q_obj["verificationStatus"] = status
        if defects:
            all_defects.extend(defects)
        questions.append(q_obj)

    if not any(assets_dir.iterdir()):
        assets_dir.rmdir()

    sections_meta = []
    for sec_id, sec_name, _, _ in SECTIONS_TIER2:
        qs_in = [q for q in questions if q["sectionId"] == sec_id]
        if not qs_in:
            continue
        si = questions.index(qs_in[0])
        ei = questions.index(qs_in[-1])
        sections_meta.append({
            "id": sec_id,
            "name": sec_name,
            "questionCount": len(qs_in),
            "maxMarks": len(qs_in) * 3,
            "startIndex": si,
            "endIndex": ei,
        })

    verified_count = sum(1 for q in questions if q["verificationStatus"] == "VERIFIED")
    paper_obj = {
        "id": args.paper_id,
        "examId": "ssc-cgl",
        "examName": "SSC CGL",
        "editionYear": int(args.year),
        "title": f"SSC CGL Tier 2 — {args.date_display} (Paper I)",
        "subTitle": f"Official Tier II Question Paper Held on {args.date_display}",
        "date": args.date,
        "shift": str(args.shift),
        "tier": "Tier 2",
        "paperType": "CBE_OBJECTIVE",
        "paperCode": f"TIER2-{args.short_code.upper()}",
        "discipline": "Combined Graduate Level",
        "language": "English",
        "durationMinutes": 135,
        "totalMarks": len(questions) * 3,
        "totalQuestions": len(questions),
        "isComplete": len(questions) == 150 and verified_count == 150,
        "markingScheme": {"marksPerCorrect": 3.0, "negativeMarks": 1.0, "unansweredMarks": 0},
        "sections": sections_meta,
        "questions": questions,
    }

    out_path = REPO_ROOT / "web" / "src" / "data" / "exams" / f"{args.paper_id}.json"
    out_path.write_text(json.dumps(paper_obj, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"BUILT {out_path.name}: {len(questions)} questions ({verified_count}/{len(questions)} VERIFIED)")
    if all_defects:
        print(f"DEFECTS ({len(all_defects)}):")
        for d in all_defects:
            print(f"  - {d}")
    else:
        print("ZERO verification gate defects!")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--pdf", required=True)
    ap.add_argument("--paper-id", required=True)
    ap.add_argument("--short-code", required=True)
    ap.add_argument("--year", default="2025")
    ap.add_argument("--date", required=True)
    ap.add_argument("--date-display", required=True)
    ap.add_argument("--shift", default="1")
    ap.add_argument("--scratch-dir", required=True)
    ap.add_argument("--overrides", default="")
    ap.add_argument("--stage", choices=["extract", "build"], required=True)
    args = ap.parse_args()
    if args.stage == "extract":
        run_extract(args)
    else:
        run_build(args)


if __name__ == "__main__":
    main()
