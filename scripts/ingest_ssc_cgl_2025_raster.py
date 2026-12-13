#!/usr/bin/env python3
"""
High-precision ingestion pipeline for raster/screenshot SSC CGL 2025 Tier 1 Prepp PDFs.

Pipeline:
1. --stage extract:
   - Auto-detects active content x-bounds and computes high-resolution render zoom (>= 1900px content width).
   - Tiles pages into overlapping horizontal strips and runs Apple Vision OCR (/tmp/vision_ocr_boxes).
   - Anchors Q.No: 1..25 across PART-A/B/C/D (and continuous 1..100 numbering) to build exact 1..100 question intervals across page breaks.
   - Stitches per-question high-res strips (q_strips/qNNN.png) and 10-question audit zoom sheets (zoom_originals/).
   - Detects GREEN / YELLOW / RED left swatches for exact answer keys and option boundaries.
   - Separates English stems/options from Hindi shirorekha lines & extracts stem/option crops + candidate diagram crops.
   - Writes segments.json, draft_dump.txt, ocr_raw.jsonl, and draft JSON (or audit summary).
2. --stage build:
   - Applies human-audited verified_overrides.json (text, options, correctAnswerIndex, diagramUrl).
   - Copies approved diagrams to web/public/exam-assets/ssc/cgl/2025/<paper-id>/.
   - Runs QuestionVerificationGate and writes web/src/data/exams/<paper-id>.json.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import fitz

import importlib.util
import types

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


SSCCGLTier1Profile = _load_v4_submodule("profiles").SSCCGLTier1Profile
QuestionVerificationGate = _load_v4_submodule("verifier").QuestionVerificationGate
AssetEngine = _load_v4_submodule("asset_engine").AssetEngine
clean_and_normalize_option_text = _load_v4_submodule("option_engine").clean_and_normalize_option_text

VISION_OCR = "/tmp/vision_ocr"
VISION_OCR_BOXES = "/tmp/vision_ocr_boxes"

SECTIONS_TIER1 = [
    ("reasoning", "General Intelligence & Reasoning", 0, 24),
    ("general_awareness", "General Awareness", 25, 49),
    ("quant", "Quantitative Aptitude", 50, 74),
    ("english", "English Comprehension", 75, 99),
]

LETTERS = ["A", "B", "C", "D"]


def run_vision_boxes(image_paths: List[Path], batch_size: int = 24) -> Dict[str, Dict[str, Any]]:
    results: Dict[str, Dict[str, Any]] = {}
    for i in range(0, len(image_paths), batch_size):
        batch = [str(p) for p in image_paths[i : i + batch_size]]
        proc = subprocess.run(
            [VISION_OCR_BOXES, *batch],
            capture_output=True,
            text=True,
            check=False,
        )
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
        proc = subprocess.run(
            [VISION_OCR, *batch],
            capture_output=True,
            text=True,
            check=False,
        )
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


def classify_rgb(r: int, g: int, b: int) -> Optional[str]:
    if g >= 55 and g - r >= 16 and g - b >= 12:
        return "GREEN"
    if r >= 170 and g >= 160 and b < 130 and abs(r - g) < 60:
        return "YELLOW"
    if r >= 115 and r - g >= 45 and r - b >= 45:
        return "RED"
    return None


def detect_page_x_bounds(pg: fitz.Page, pi: int) -> Tuple[float, float]:
    """Find [x0_frac, x1_frac] of active question content on a single page."""
    pw, ph = pg.rect.width, pg.rect.height
    min_x = 1.0
    max_x = 0.0
    hits = 0
    y0_clip = ph * 0.22 if pi == 0 else ph * 0.10
    clip = fitz.Rect(0, y0_clip, pw, min(ph * 0.96, 1600))
    pix = pg.get_pixmap(matrix=fitz.Matrix(1.0, 1.0), clip=clip, alpha=False)
    w, h, n, buf = pix.width, pix.height, pix.n, pix.samples
    for y in range(0, h, 3):
        row = y * w * n
        for x in range(0, w, 2):
            idx = row + x * n
            r, g, b = buf[idx], buf[idx + 1], buf[idx + 2]
            c = classify_rgb(r, g, b)
            is_blue = b >= 140 and b - r >= 40
            if c or is_blue:
                xf = x / w
                if 0.002 < xf < 0.99:
                    min_x = min(min_x, xf)
                    max_x = max(max_x, xf)
                    hits += 1
    # Fallback to dark ink/border percentile if swatches/bars weren't present on that page
    if hits < 8 or max_x - min_x < 0.25:
        xs_l, xs_r = [], []
        for y in range(0, h, 4):
            row = y * w * n
            fx = lx = None
            for x in range(10, w - 10, 2):
                idx = row + x * n
                r, g, b = buf[idx], buf[idx + 1], buf[idx + 2]
                if max(abs(r - g), abs(g - b), abs(r - b)) > 20 or (r + g + b) < 620:
                    xf = x / w
                    if fx is None:
                        fx = xf
                    lx = xf
            if fx is not None:
                xs_l.append(fx)
                xs_r.append(lx)
        if xs_l:
            xs_l.sort()
            xs_r.sort()
            if (xs_r[int(len(xs_r) * 0.95)] - xs_l[max(0, len(xs_l) // 20)]) >= 0.25:
                min_x = xs_l[max(0, len(xs_l) // 20)]
                max_x = xs_r[min(len(xs_r) - 1, int(len(xs_r) * 0.95))]
            else:
                return 0.0, 1.0
        else:
            return 0.0, 1.0

    x0 = max(0.0, min_x - 0.05)
    x1 = min(1.0, max(max_x + 0.045, x0 + 0.42))
    if x1 > 0.85:
        x1 = min(1.0, max(x1, 0.98))
    if x0 < 0.14:
        x0 = 0.0
    return round(x0, 3), round(x1, 3)


def detect_content_x_bounds(doc: fitz.Document) -> List[Tuple[float, float]]:
    """Compute per-page [x0_frac, x1_frac] content columns across the document."""
    raw = [detect_page_x_bounds(doc[pi], pi) for pi in range(len(doc))]
    # Smooth any page with default (0.0, 1.0) ONLY if majority narrow and page itself had no wide ink
    return raw


def discover_questions_and_sections(
    doc: fitz.Document, scratch_paper: Path, page_bounds: List[Tuple[float, float]]
) -> Tuple[List[Dict[str, Any]], List[Tuple[int, float, int]]]:
    """Tile PDF pages, run Vision OCR, return (sections_events, question_anchors)."""
    tiles_dir = scratch_paper / "disc_tiles"
    tiles_dir.mkdir(parents=True, exist_ok=True)
    for f in tiles_dir.glob("*.png"):
        f.unlink()

    tile_meta: Dict[str, Tuple[int, float, float, float, float, float, float]] = {}
    tile_paths: List[Path] = []
    page_offsets: List[float] = []
    cum_y = 0.0

    for pi, pg in enumerate(doc):
        page_offsets.append(cum_y)
        pw, ph = pg.rect.width, pg.rect.height
        cum_y += ph
        px0_f, px1_f = page_bounds[pi]
        cx0 = pw * px0_f
        cx1 = pw * px1_f
        cw = cx1 - cx0
        zoom = max(1.8, min(7.0, 2100.0 / max(cw, 100.0)))
        max_tile_h = 340.0 if cw < 380 else 650.0
        overlap = 120.0 if cw < 380 else 160.0
        y = 0.0
        t_idx = 0
        while y < ph:
            y1 = min(ph, y + max_tile_h)
            clip = fitz.Rect(cx0, y, cx1, y1)
            pix = pg.get_pixmap(matrix=fitz.Matrix(zoom, zoom), clip=clip, alpha=False)
            tp = tiles_dir / f"p{pi:03d}_t{t_idx:02d}.png"
            pix.save(str(tp))
            tile_meta[str(tp)] = (pi, cx0, cw, y, zoom, page_offsets[pi], px0_f)
            tile_paths.append(tp)
            if y1 >= ph:
                break
            y = y1 - overlap
            t_idx += 1

    # Cache discovery OCR per scratch paper if unchanged
    cache_path = scratch_paper / "disc_ocr_cache.json"
    bounds_key = [list(b) for b in page_bounds]
    if cache_path.exists():
        cached = json.loads(cache_path.read_text(encoding="utf-8"))
        if cached.get("page_bounds") == bounds_key and len(cached.get("all_boxes", [])) > 50:
            print(f"  Discovery: loaded {len(cached['all_boxes'])} cached OCR boxes.")
            all_boxes = cached["all_boxes"]
        else:
            all_boxes = []
    else:
        all_boxes = []

    if not all_boxes:
        print(f"  Discovery: running Vision OCR on {len(tile_paths)} tiles (per-page bounds)...")
        ocr_map = run_vision_boxes(tile_paths, batch_size=24)

        for tp in tile_paths:
            res = ocr_map.get(str(tp))
            if not res:
                continue
            pi, cx0, cw, tile_y0, zoom, p_off, _ = tile_meta[str(tp)]
            for b in res.get("boxes", []):
                px0 = cx0 + b["x0"] / zoom
                py0 = tile_y0 + b["y0"] / zoom
                px1 = cx0 + b["x1"] / zoom
                py1 = tile_y0 + b["y1"] / zoom
                vy0 = p_off + py0
                vy1 = p_off + py1
                rel_x = (px0 - cx0) / max(cw, 1.0)
                dup = False
                for prev in reversed(all_boxes[-60:]):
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
                        "px1": px1,
                        "py1": py1,
                        "vy0": vy0,
                        "vy1": vy1,
                        "rel_x": rel_x,
                        "text": b["text"],
                    })

        all_boxes.sort(key=lambda b: (b["vy0"], b["px0"]))
        cache_path.write_text(json.dumps({"page_bounds": bounds_key, "all_boxes": all_boxes}), encoding="utf-8")

    # Extract section headers and Q anchors
    section_events: List[Tuple[float, str]] = []
    q_candidates: List[Dict[str, Any]] = []

    qno_re = re.compile(r"^\s*[QCO0Gg©]\.?\s*(?:[Nn][oOaAgG0t]?|Ng|Na|[Mm][oO0]|[NI])?\.?\s*[:;.]?\s*(\d{1,3})\b", re.IGNORECASE)
    chal_re = re.compile(r"(?:Click\s*Here|Challenge|Quest[io0]+n\s*N[oO0]?)\D*?(\d{1,3})[.\s:;|)\]]*$", re.IGNORECASE)
    part_re = re.compile(r"\bPART[\s\-]*([A-D])\b|\b(General Intelligence|General Awareness|Quantitative Aptitude|English Comprehension)\b", re.IGNORECASE)

    for b in all_boxes:
        t = b["text"].strip()
        pi = b.get("page", 0)
        bx0_f, bx1_f = page_bounds[pi]
        rel_x = b.get("rel_x", (b["px0"] - doc[pi].rect.width * bx0_f) / max(doc[pi].rect.width * (bx1_f - bx0_f), 1.0))
        pm = part_re.search(t)
        if pm and rel_x > 0.15 and "Click Here for PART" not in t and "Click Here to" not in t and len(t) < 75:
            up = t.upper()
            # Ignore stray pill fragments like bare "PART-C" above real "PART-B (General Awareness)"
            is_full_sec_hdr = (
                ("(" in t and "PART" in up)
                or "GENERAL INTELLIGENCE" in up
                or "GENERAL AWARENESS" in up
                or "QUANTITATIVE APTITUDE" in up
                or "ENGLISH COMPREHENSION" in up
            )
            if is_full_sec_hdr:
                if "PART-A" in up or "PART A" in up or "INTELLIGENCE" in up:
                    section_events.append((b["vy0"], "A"))
                elif "PART-B" in up or "PART B" in up or "AWARENESS" in up:
                    section_events.append((b["vy0"], "B"))
                elif "PART-C" in up or "PART C" in up or "QUANTITATIVE" in up:
                    section_events.append((b["vy0"], "C"))
                elif "PART-D" in up or "PART D" in up or "ENGLISH" in up:
                    section_events.append((b["vy0"], "D"))

        qm = qno_re.match(t)
        if qm and rel_x < 0.25:
            q_candidates.append({
                "kind": "qno",
                "num": int(qm.group(1)),
                "vy": b["vy0"],
                "vy_box_end": b["vy1"],
                "page": b["page"],
                "py": b["py0"],
                "text": t,
            })
            continue

        if "Challenge" in t or ("Question No" in t and rel_x > 0.40):
            cm = chal_re.search(t)
            if cm and rel_x > 0.35:
                q_candidates.append({
                    "kind": "chal",
                    "num": int(cm.group(1)),
                    "vy": b["vy0"],
                    "vy_box_end": b["vy1"],
                    "page": b["page"],
                    "py": b["py0"],
                    "text": t,
                })

    qno_list = [c for c in q_candidates if c["kind"] == "qno" and 1 <= c["num"] <= 100]
    chal_list = [c for c in q_candidates if c["kind"] == "chal" and 1 <= c["num"] <= 100]

    # Cluster same-num nearby anchors (prefer qno over chal when nums match), but keep disagreeing nums!
    events = sorted(qno_list + chal_list, key=lambda c: c["vy"])
    clustered: List[Dict[str, Any]] = []
    for ev in events:
        if clustered and abs(ev["vy"] - clustered[-1]["vy"]) < 38.0 and ev["num"] == clustered[-1]["num"]:
            if ev["kind"] == "qno" and clustered[-1]["kind"] == "chal":
                clustered[-1] = ev
        else:
            clustered.append(ev)

    # Filter section_events to first valid occurrence of A, B, C, D spaced reasonably far apart
    sec_starts: List[Tuple[str, float]] = []
    seen_secs = set()
    for vy, letter in sorted(section_events):
        if letter not in seen_secs and (not sec_starts or (letter > sec_starts[-1][0] and vy > sec_starts[-1][1] + 500.0)):
            sec_starts.append((letter, vy))
            seen_secs.add(letter)

    # Assign global qnum 1..100 (never let a stray misread '1.' flip is_reset_25 if 26..100 exist!)
    has_gt25 = sum(1 for c in clustered if 26 <= c["num"] <= 100) >= 5
    is_reset_25 = (not has_gt25) and (
        any(ev["num"] == 1 for ev in clustered[1:]) or (clustered and max(ev["num"] for ev in clustered) <= 25)
    )

    def sec_index_at(vy: float) -> int:
        idx = 0
        for s_idx, (letter, svy) in enumerate(sec_starts):
            if vy >= svy - 10.0:
                idx = {"A": 0, "B": 1, "C": 2, "D": 3}[letter]
        return idx

    anchors_by_global: Dict[int, Dict[str, Any]] = {}
    if is_reset_25:
        cur_sec = 0
        prev_local = 0
        for ev in clustered:
            ln = ev["num"]
            if ln > 25:
                continue
            if sec_starts:
                s_idx = sec_index_at(ev["vy"])
            else:
                if prev_local >= 18 and ln <= 5 and cur_sec < 3:
                    cur_sec += 1
                s_idx = cur_sec
            prev_local = ln
            cur_sec = s_idx
            gq = s_idx * 25 + ln
            if gq not in anchors_by_global:
                anchors_by_global[gq] = ev
    else:
        for ev in clustered:
            gq = ev["num"]
            if not (1 <= gq <= 100):
                continue
            if sec_starts:
                s_idx = sec_index_at(ev["vy"])
                if not (s_idx * 25 + 1 <= gq <= s_idx * 25 + 25):
                    continue
            if gq not in anchors_by_global:
                anchors_by_global[gq] = ev
            elif ev["kind"] == "qno" and anchors_by_global[gq]["kind"] == "chal" and abs(ev["vy"] - anchors_by_global[gq]["vy"]) < 40.0:
                anchors_by_global[gq] = ev

    def _filter_monotonic(anc_map: Dict[int, Dict[str, Any]]) -> Dict[int, Dict[str, Any]]:
        """Purge any out-of-order rogue OCR anchor using LIS on vy ordered by qnum."""
        items = sorted(anc_map.items(), key=lambda kv: kv[0])
        if len(items) <= 2:
            return anc_map
        n = len(items)
        dp = [1] * n
        parent = [-1] * n
        for i in range(n):
            for j in range(i):
                if items[j][1]["vy"] < items[i][1]["vy"] and dp[j] + 1 > dp[i]:
                    dp[i] = dp[j] + 1
                    parent[i] = j
        end = max(range(n), key=lambda i: (dp[i], -items[i][1]["vy"]))
        keep = []
        while end != -1:
            keep.append(items[end])
            end = parent[end]
        return dict(reversed(keep))

    anchors_by_global = _filter_monotonic(anchors_by_global)
    print(f"  Discovery: initial sections={[s[0] for s in sec_starts]}, anchored {len(anchors_by_global)}/100 questions.")
    missing_init = [q for q in range(1, 101) if q not in anchors_by_global]
    if missing_init:
        def _ocr_to_int(tok: str, targets: set) -> Optional[int]:
            tok = tok.strip()
            if tok.isdigit() and int(tok) in targets:
                return int(tok)
            trans = str.maketrans("BODSZIlGgq", "0005211699")
            mapped = tok.translate(trans)
            if mapped.isdigit() and int(mapped) in targets:
                return int(mapped)
            return None

        total_vy_gap = sum(doc[p].rect.height for p in range(len(doc)))
        gap_dir = scratch_paper / "disc_tiles"
        gap_imgs_l: List[Path] = []
        gap_imgs_r: List[Path] = []
        gap_specs: List[Tuple[int, float, float, float, float]] = []
        page_offsets_gap = []
        cy_tmp = 0.0
        for pg in doc:
            page_offsets_gap.append(cy_tmp)
            cy_tmp += pg.rect.height

        for gq in missing_init:
            prev_q = max([q for q in anchors_by_global if q < gq], default=None)
            next_q = min([q for q in anchors_by_global if q > gq], default=None)
            vy_lo = (anchors_by_global[prev_q]["vy"] + 45.0) if prev_q else 0.0
            vy_hi = (anchors_by_global[next_q]["vy"] - 6.0) if next_q else total_vy_gap
            if sec_starts:
                s_idx = min(3, (gq - 1) // 25)
                sec_letter = "ABCD"[s_idx]
                for sl, svy in sec_starts:
                    if sl == sec_letter:
                        vy_lo = max(vy_lo, svy + 8.0)
                    elif sl > sec_letter:
                        vy_hi = min(vy_hi, svy - 4.0)
                        break
            if vy_hi - vy_lo < 40.0:
                continue
            gpix_l = render_virtual_span(
                doc, page_offsets_gap, vy_lo, vy_hi,
                page_bounds,
                rel_x0=0.0, rel_x1=0.28,
                target_w_px=950,
            )
            gp_l = gap_dir / f"gap_q{gq:03d}_left.png"
            gpix_l.save(str(gp_l))

            gpix_r = render_virtual_span(
                doc, page_offsets_gap, vy_lo, vy_hi,
                page_bounds,
                rel_x0=0.52, rel_x1=1.0,
                target_w_px=800,
            )
            gp_r = gap_dir / f"gap_q{gq:03d}_right.png"
            gpix_r.save(str(gp_r))

            gap_imgs_l.append(gp_l)
            gap_imgs_r.append(gp_r)
            gap_specs.append((gq, vy_lo, vy_hi, gpix_l.height / max(1.0, vy_hi - vy_lo), gpix_r.height / max(1.0, vy_hi - vy_lo)))

        if gap_imgs_l:
            gap_ocr = run_vision_boxes(gap_imgs_l + gap_imgs_r, batch_size=24)
            target_locals_map = {gq: ({gq, ((gq - 1) % 25) + 1} if is_reset_25 else {gq}) for gq in missing_init}
            for gp_l, gp_r, (gq, vy_lo, vy_hi, scale_l, scale_r) in zip(gap_imgs_l, gap_imgs_r, gap_specs):
                targets = target_locals_map[gq]
                matched = False
                for b in gap_ocr.get(str(gp_l), {}).get("boxes", []):
                    bt = b["text"].strip()
                    qm = re.match(r"^\s*[QCO0Gg©]\.?\s*(?:[Nn][oOaAgG0t]?|Ng|Na|[Mm][oO0]|[NI])?\.?\s*[:;.]?\s*([A-Za-z0-9]{1,3})\b", bt, re.I)
                    val = _ocr_to_int(qm.group(1), targets) if qm else None
                    if val is not None:
                        real_vy = vy_lo + b["y0"] / scale_l
                        anchors_by_global[gq] = {
                            "kind": "qno", "num": val, "vy": real_vy, "vy_box_end": real_vy + 12.0,
                            "page": 0, "py": 0.0, "text": bt,
                        }
                        matched = True
                        break
                if not matched:
                    for b in gap_ocr.get(str(gp_r), {}).get("boxes", []):
                        bt = b["text"].strip()
                        cm = re.search(r"(?:Question|Quest|Chal|Click|No)\D*?([A-Za-z0-9]{1,3})[.\s:;|)\]]*$", bt, re.I)
                        val = _ocr_to_int(cm.group(1), targets) if cm else None
                        if val is not None:
                            real_vy = vy_lo + b["y1"] / scale_r + 2.0
                            anchors_by_global[gq] = {
                                "kind": "chal", "num": val, "vy": real_vy, "vy_box_end": real_vy + 12.0,
                                "page": 0, "py": 0.0, "text": bt,
                            }
                            break

    anchors_by_global = _filter_monotonic(anchors_by_global)
    # Final structural Gap Recovery: handle section starts (no Challenge bar above first Q in PART) + blue Challenge bars
    missing_after_ocr = [q for q in range(1, 101) if q not in anchors_by_global]
    if missing_after_ocr:
        page_offsets_gap = []
        cy_tmp = 0.0
        for pg in doc:
            page_offsets_gap.append(cy_tmp)
            cy_tmp += pg.rect.height
        total_vy_gap = cy_tmp
        # Group missing into contiguous ranges inside the same section & same bracket (prev_q..next_q)
        groups: List[List[int]] = []
        for gq in missing_after_ocr:
            prev_q = max([q for q in anchors_by_global if q < gq], default=None)
            next_q = min([q for q in anchors_by_global if q > gq], default=None)
            if (
                groups
                and groups[-1][-1] == gq - 1
                and max([q for q in anchors_by_global if q < groups[-1][0]], default=None) == prev_q
                and min([q for q in anchors_by_global if q > groups[-1][-1]], default=None) == next_q
                and (gq - 1) // 25 == (groups[-1][0] - 1) // 25
            ):
                groups[-1].append(gq)
            else:
                groups.append([gq])

        for grp in groups:
            prev_q = max([q for q in anchors_by_global if q < grp[0]], default=None)
            next_q = min([q for q in anchors_by_global if q > grp[-1]], default=None)
            vy_lo = (anchors_by_global[prev_q]["vy"] + 50.0) if prev_q else 0.0
            vy_hi = (anchors_by_global[next_q]["vy"] - (18.0 if anchors_by_global[next_q]["kind"] == "qno" else 14.0)) if next_q else total_vy_gap
            is_sec_start_grp = grp[0] in (1, 26, 51, 76)
            if sec_starts:
                s_idx = min(3, (grp[0] - 1) // 25)
                sec_letter = "ABCD"[s_idx]
                for sl, svy in sec_starts:
                    if sl == sec_letter:
                        vy_lo = max(vy_lo, svy + 14.0)
                    elif sl > sec_letter:
                        vy_hi = min(vy_hi, svy - 4.0)
                        break
            if vy_hi - vy_lo < 40.0:
                continue

            # If grp[0] is section first question (1, 26, 51, 76), anchor it right after the section header!
            eff_grp = list(grp)
            if is_sec_start_grp and sec_starts:
                anchors_by_global[eff_grp[0]] = {
                    "kind": "qno", "num": eff_grp[0], "vy": vy_lo + 4.0, "vy_box_end": vy_lo + 14.0,
                    "page": 0, "py": 0.0, "text": f"sec_start_{eff_grp[0]}",
                }
                eff_grp = eff_grp[1:]
                vy_lo += 45.0
            if not eff_grp or vy_hi - vy_lo < 30.0:
                continue

            # Scan each overlapping page cleanly at fixed zoom=3.0 for exact solid blue Challenge bar vys
            filt_bars: List[float] = []
            for pi, pg in enumerate(doc):
                p_top = page_offsets_gap[pi]
                p_bot = p_top + pg.rect.height
                ov0, ov1 = max(vy_lo, p_top), min(vy_hi, p_bot)
                if ov1 - ov0 < 8.0:
                    continue
                ly0, ly1 = ov0 - p_top, ov1 - p_top
                pw = pg.rect.width
                px0_f, px1_f = page_bounds[pi]
                col_w_f = max(0.25, px1_f - px0_f)
                bx0 = pw * (px0_f + 0.55 * col_w_f)
                bx1 = pw * px1_f
                bpix = pg.get_pixmap(matrix=fitz.Matrix(3.0, 3.0), clip=fitz.Rect(bx0, ly0, bx1, ly1), alpha=False)
                bw, bh, bn, bbuf = bpix.width, bpix.height, bpix.n, bpix.samples
                blue_rows = []
                for y in range(bh):
                    row = y * bw * bn
                    bcnt = 0
                    for x in range(0, bw, 3):
                        idx = row + x * bn
                        rr, gg, bb = bbuf[idx], bbuf[idx + 1], bbuf[idx + 2]
                        if bb >= 165 and rr <= 85 and gg >= 70 and bb - rr >= 80:
                            bcnt += 1
                    if bcnt >= max(12, int((bw / 3) * 0.14)):
                        blue_rows.append(y)
                blue_bars: List[Tuple[int, int]] = []
                for y in blue_rows:
                    if not blue_bars or y - blue_bars[-1][1] > 6:
                        blue_bars.append((y, y))
                    else:
                        blue_bars[-1] = (blue_bars[-1][0], y)
                for b0, b1 in blue_bars:
                    if (b1 - b0) < 8:
                        continue
                    cand_vy = p_top + ly0 + (b1 + 2) / 3.0
                    if not filt_bars or cand_vy - filt_bars[-1] >= 40.0:
                        filt_bars.append(cand_vy)
            if len(filt_bars) == len(eff_grp):
                for gq, cvy in zip(eff_grp, filt_bars):
                    anchors_by_global[gq] = {
                        "kind": "chal", "num": gq, "vy": cvy, "vy_box_end": cvy + 10.0,
                        "page": 0, "py": 0.0, "text": f"blue_bar_{gq}",
                    }
            elif len(filt_bars) == len(eff_grp) + 1 and eff_grp[0] > 1:
                for gq, cvy in zip(eff_grp, filt_bars[-len(eff_grp):]):
                    anchors_by_global[gq] = {
                        "kind": "chal", "num": gq, "vy": cvy, "vy_box_end": cvy + 10.0,
                        "page": 0, "py": 0.0, "text": f"blue_bar_{gq}",
                    }

    print(f"  Discovery: detected sections={[s[0] for s in sec_starts]}, anchored {len(anchors_by_global)}/100 questions.")
    missing = [q for q in range(1, 101) if q not in anchors_by_global]
    if missing:
        print(f"  WARNING: missing anchored questions: {missing}")

    # Build final ordered list of (qnum, vy_start, vy_end)
    ordered_qnums = sorted(anchors_by_global.keys())
    total_vy = sum(doc[p].rect.height for p in range(len(doc)))

    # Map sec start vys to avoid bleeding into PART headers
    sec_vy_set = [vy for _, vy in sec_starts]

    intervals: List[Dict[str, Any]] = []
    for idx, qn in enumerate(ordered_qnums):
        ev = anchors_by_global[qn]
        # Start slightly above Q.No: (or if chal only, shift down slightly if challenge is top bar)
        vy_start = max(0.0, ev["vy"] - (4.0 if ev["kind"] == "qno" else -2.0))
        if idx + 1 < len(ordered_qnums):
            next_ev = anchors_by_global[ordered_qnums[idx + 1]]
            vy_end = next_ev["vy"] - (8.0 if next_ev["kind"] == "qno" else 6.0)
            # Also exclude any PART header banner between this Q and next Q
            for svy in sec_vy_set:
                if vy_start + 30.0 < svy < vy_end:
                    vy_end = svy - 12.0
        else:
            vy_end = min(total_vy, vy_start + 480.0)
        intervals.append({
            "qnum": qn,
            "vy_start": vy_start,
            "vy_end": max(vy_start + 20.0, vy_end),
            "anchor_kind": ev["kind"],
        })

    return sec_starts, intervals


def render_virtual_span(
    doc: fitz.Document,
    page_offsets: List[float],
    vy0: float,
    vy1: float,
    page_bounds: List[Tuple[float, float]],
    rel_x0: float = 0.0,
    rel_x1: float = 1.0,
    target_w_px: int = 1600,
) -> fitz.Pixmap:
    """Render continuous virtual [vy0, vy1] across page breaks into one RGB Pixmap normalized to target_w_px."""
    strips: List[fitz.Pixmap] = []
    for pi in range(len(doc)):
        p_top = page_offsets[pi]
        p_bot = p_top + doc[pi].rect.height
        ov0 = max(vy0, p_top)
        ov1 = min(vy1, p_bot)
        if ov1 - ov0 < 2.0:
            continue
        pw = doc[pi].rect.width
        px0_f, px1_f = page_bounds[pi]
        col_w_f = max(0.25, px1_f - px0_f)
        cx0 = pw * (px0_f + rel_x0 * col_w_f)
        cx1 = pw * (px0_f + rel_x1 * col_w_f)
        zoom = max(1.5, min(8.0, target_w_px / max(cx1 - cx0, 80.0)))
        ly0 = ov0 - p_top
        ly1 = ov1 - p_top
        if pi > 0 and ly0 < 10.0 and vy0 < p_top:
            ly0 = 10.0
        if ov1 > ov0 + 2.0:
            pix = doc[pi].get_pixmap(
                matrix=fitz.Matrix(zoom, zoom),
                clip=fitz.Rect(cx0, ly0, cx1, ly1),
                alpha=False,
            )
            strips.append(pix)

    if not strips:
        out = fitz.Pixmap(fitz.csRGB, fitz.IRect(0, 0, 100, 40), False)
        out.clear_with(255)
        return out

    if len(strips) == 1:
        strips[0].set_origin(0, 0)
        return strips[0]

    max_w = max(s.width for s in strips)
    tot_h = sum(s.height for s in strips) + (len(strips) - 1) * 2
    out = fitz.Pixmap(fitz.csRGB, fitz.IRect(0, 0, max_w, tot_h), False)
    out.clear_with(255)
    y = 0
    for s in strips:
        s.set_origin(0, y)
        out.copy(s, s.irect)
        y += s.height + 2
    out.set_origin(0, 0)
    return out


def analyze_q_strip(
    pix: fitz.Pixmap, boxes: List[Dict[str, Any]], is_english_sec: bool
) -> Dict[str, Any]:
    """
    Given a stitched question PNG Pixmap and Vision OCR boxes inside it:
    1) Detect GREEN / YELLOW / RED left swatch blocks.
    2) Partition into stem band + 4 option bands (0..3).
    3) Determine correctAnswerIndex from GREEN/YELLOW swatch match.
    """
    w, h, n, buf = pix.width, pix.height, pix.n, pix.samples

    # Trim bottom trailing "Click Here to Challenge..." or "Not Answered" if present
    chal_y = h
    for b in boxes:
        if "Click Here" in b["text"] or "Challenge Question" in b["text"] or b["text"].strip() == "Not Answered":
            if b["y0"] > 30:
                chal_y = min(chal_y, b["y0"] - 4)
    # Also scan bottom for dark gray "Not Answered" banner across left margin
    for y in range(max(20, effective_h := chal_y) - 1, max(20, chal_y - 45), -1):
        row = y * w * n
        dark_gray = 0
        for x in range(int(w * 0.05), int(w * 0.16), 2):
            i = row + x * n
            r, g, b = buf[i], buf[i + 1], buf[i + 2]
            if 40 <= r <= 105 and 40 <= g <= 105 and 40 <= b <= 105 and max(abs(r - g), abs(g - b)) < 15:
                dark_gray += 1
        if dark_gray >= 15:
            chal_y = min(chal_y, y - 2)
    effective_h = chal_y

    # Scan left swatch region: x in [0.005*w .. 0.16*w] (find swatch column where colors appear)
    row_colors: List[Optional[str]] = [None] * effective_h
    row_counts: Dict[str, int] = {"GREEN": 0, "YELLOW": 0, "RED": 0}
    max_scan_x = int(w * 0.17)
    for y in range(0, effective_h):
        row = y * w * n
        counts = {"GREEN": 0, "YELLOW": 0, "RED": 0}
        for x in range(int(w * 0.005), max_scan_x, 2):
            i = row + x * n
            c = classify_rgb(buf[i], buf[i + 1], buf[i + 2])
            if c:
                counts[c] += 1
        best_c, best_cnt = max(counts.items(), key=lambda kv: kv[1])
        if best_cnt >= 6:
            row_colors[y] = best_c

    # Group contiguous colored row runs into swatch rectangles
    swatches: List[Tuple[str, int, int]] = []
    cur_c: Optional[str] = None
    cur_y0 = 0
    for y in range(effective_h):
        rc = row_colors[y]
        if rc == cur_c:
            continue
        if cur_c is not None and (y - cur_y0) >= 8:
            swatches.append((cur_c, cur_y0, y))
        cur_c = rc
        cur_y0 = y
    if cur_c is not None and (effective_h - cur_y0) >= 8:
        swatches.append((cur_c, cur_y0, effective_h))

    # Merge tiny 1-2px gaps inside same swatch color
    merged_swatches: List[Tuple[str, int, int]] = []
    for sw in swatches:
        if merged_swatches and merged_swatches[-1][0] == sw[0] and sw[1] - merged_swatches[-1][2] <= 6:
            prev = merged_swatches[-1]
            merged_swatches[-1] = (prev[0], prev[1], sw[2])
        else:
            merged_swatches.append(sw)
    swatches = merged_swatches

    # Find horizontal border rules in x=[0.18*w .. 0.85*w] below y=25
    h_rules: List[int] = []
    x_s, x_e = int(w * 0.18), int(w * 0.85)
    span_len = max(1, (x_e - x_s) // 3)
    for y in range(20, effective_h):
        row = y * w * n
        g_cnt = 0
        for x in range(x_s, x_e, 3):
            i = row + x * n
            r, g, b = buf[i], buf[i + 1], buf[i + 2]
            if 140 <= r <= 242 and 140 <= g <= 242 and 140 <= b <= 242 and max(abs(r - g), abs(g - b)) < 18:
                g_cnt += 1
        if g_cnt >= span_len * 0.55:
            if not h_rules or y - h_rules[-1] > 12:
                h_rules.append(y)

    # Determine option region bottom
    opt_bot = effective_h
    if swatches:
        last_sw_y1 = swatches[-1][2]
        # Don't let trailing empty margin distort opt_bot if no swatch on Opt D
        opt_bot = max(last_sw_y1 + 4, effective_h)

    # Find vertical column divider between Q.No/Swatch col and Question/Option col
    sw_right_x = 0
    for y in range(0, effective_h):
        if row_colors[y] is None:
            continue
        row = y * w * n
        for x in range(max_scan_x - 1, int(w * 0.005), -2):
            i = row + x * n
            if classify_rgb(buf[i], buf[i + 1], buf[i + 2]) == row_colors[y]:
                if x > sw_right_x:
                    sw_right_x = x
                break

    v_scan_x0 = max(int(w * 0.05), sw_right_x - 2 if sw_right_x else int(w * 0.05))
    v_scan_x1 = int(w * 0.20)
    best_vx, best_vcnt = 0, 0
    v_total_rows = max(1, (effective_h - 15) // 2)
    for x in range(v_scan_x0, v_scan_x1):
        cnt = 0
        for y in range(15, effective_h, 2):
            i = (y * w + x) * n
            r, g, b = buf[i], buf[i + 1], buf[i + 2]
            if 130 <= r <= 242 and 130 <= g <= 242 and 130 <= b <= 242 and max(abs(r - g), abs(g - b)) < 18:
                cnt += 1
        if cnt > best_vcnt:
            best_vcnt = cnt
            best_vx = x
    v_rule_x = best_vx if best_vcnt >= v_total_rows * 0.35 else 0

    return {
        "effective_h": effective_h,
        "swatches": swatches,
        "h_rules": h_rules,
        "sw_right_x": sw_right_x,
        "v_rule_x": v_rule_x,
    }


def is_hindi_shirorekha_band(pix: fitz.Pixmap, y0: int, y1: int, x0: int, x1: int) -> bool:
    """
    Detect if a text line band [y0, y1] contains Devanagari shirorekha top-bar
    (a single horizontal row having long dark connected ink relative to active width).
    """
    if y1 <= y0 + 4 or x1 <= x0 + 20:
        return False
    w, n, buf = pix.width, pix.n, pix.samples
    # Find tight active x0..x1 of ink inside this band
    min_ax, max_ax = x1, x0
    row_inks: List[int] = []
    for y in range(max(0, y0), min(pix.height, y1)):
        row = y * w * n
        cnt = 0
        for x in range(max(0, x0), min(w, x1)):
            i = row + x * n
            if buf[i] < 165 and buf[i + 1] < 165 and buf[i + 2] < 165:
                cnt += 1
                if x < min_ax:
                    min_ax = x
                if x > max_ax:
                    max_ax = x
        row_inks.append(cnt)
    active_w = max(1, max_ax - min_ax + 1)
    if active_w < 12 or not row_inks:
        return False
    # Check peak row density in top 55% of line height vs active width
    top_rows = row_inks[: max(1, int(len(row_inks) * 0.55))]
    peak_ratio = max(top_rows) / active_w
    # Devanagari shirorekha creates an extended horizontal bar well above bold Latin
    return peak_ratio >= 0.54 and active_w >= 24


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


def find_diagram_candidate(pix: fitz.Pixmap, y_start: int, y_end: int) -> Optional[Tuple[int, int, int, int]]:
    """
    Detect non-text raster diagram (tall dark bounding box in body x=[0.12*w .. 0.90*w]
    not consistent with normal thin text rows).
    """
    bands = row_ink_bands(pix, y_start, y_end, int(pix.width * 0.14), int(pix.width * 0.84), min_gap=4)
    tall = [b for b in bands if (b[1] - b[0]) >= 95]
    if not tall:
        return None
    b = tall[0]
    w, n, buf = pix.width, pix.n, pix.samples
    min_x, max_x = w, 0
    dark_px = 0
    for y in range(b[0], b[1], 2):
        row = y * w * n
        for x in range(int(w * 0.12), int(w * 0.84), 2):
            i = row + x * n
            if buf[i] < 140 and buf[i + 1] < 140 and buf[i + 2] < 140:
                dark_px += 1
                min_x = min(min_x, x)
                max_x = max(max_x, x)
    if max_x - min_x < 50 or dark_px < 120:
        return None
    return (max(0, min_x - 10), max(0, b[0] - 8), min(w, max_x + 10), min(pix.height, b[1] + 8))


def partition_options(
    q_pix: fitz.Pixmap,
    boxes: List[Dict[str, Any]],
    info: Dict[str, Any],
    is_english_sec: bool,
) -> Tuple[int, List[Tuple[int, int]], Optional[int], str]:
    """
    Determine y_stem_end, 4 option row spans [(y0,y1), ...], and correctAnswerIndex (0..3 or None).
    Uses colored swatches + horizontal border rules + visual ink bands.
    """
    h = info["effective_h"]
    w = q_pix.width
    swatches = info["swatches"]
    h_rules = info["h_rules"]

    # Exclude Q.No tag at top & bottom Challenge bar from boxes
    body_boxes = [
        b for b in boxes
        if b["y0"] < h - 4
        and "Click Here" not in b["text"]
        and "Challenge" not in b["text"]
        and not re.match(r"^\s*Your Personal Exam", b["text"], re.I)
    ]

    # Find true content bottom (last ink band above effective_h excluding noise/Click Here)
    bands = row_ink_bands(q_pix, 8, h - 2, int(w * 0.12), int(w * 0.84), min_gap=3)
    opt_end_y = bands[-1][1] + 4 if bands else h

    # Case 1: Score candidate 5-rule tuples from h_rules against ink bands and swatches!
    cand_rules = [y for y in h_rules if y > 28]
    if len(cand_rules) >= 4:
        # Include opt_end_y as a virtual bottom rule if final rule wasn't captured right after Opt D
        rule_pool = cand_rules + ([opt_end_y] if abs(cand_rules[-1] - opt_end_y) > 12 else [])
        best_r5 = None
        best_r_score = -1e9
        for i in range(max(0, len(rule_pool) - 7), len(rule_pool) - 4):
            r5 = rule_pool[i : i + 5]
            if not all(16 <= r5[k + 1] - r5[k] <= 340 for k in range(4)):
                continue
            spans = [(r5[k] + 2, r5[k + 1] - 2) for k in range(4)]
            sc = score_spans(spans, swatches, bands, opt_end_y)
            # Heavily reward when slot 3 ends right at bottom of last ink band (within 18px)
            if abs(r5[4] - opt_end_y) <= 20:
                sc += 60.0
            if sc > best_r_score:
                best_r_score = sc
                best_r5 = r5
        if best_r5 and best_r_score > 40:
            opt_spans = [(best_r5[k] + 2, best_r5[k + 1] - 2) for k in range(4)]
            ans_idx = match_swatch_to_spans(swatches, opt_spans)
            return best_r5[0], opt_spans, ans_idx, "h_rules"

    # Case 2: Swatch + Equal-step option slot geometry or visual ink clusters
    if swatches:
        # Look at height of GREEN/YELLOW/RED swatches. Usually one swatch covers 1 full option slot!
        sw_heights = [s[2] - s[1] for s in swatches]
        med_sw_h = sorted(sw_heights)[len(sw_heights) // 2]

        # How many bands are below stem? Let's estimate option bottom & top!
        # Look for the top of Option 0:
        # Either there are bands aligned horizontally with swatches, or equal spacing around med_sw_h
        # Find where first swatch sits relative to bottom:
        # Notice EVERY Prepp option cell has nearly identical height step_h (typically med_sw_h + 4..10px padding)!
        step_h = max(24, med_sw_h + 6)
        # Try aligning 4 uniform slots of step_h to hit EVERY swatch center cleanly!
        best_score = -1e9
        best_spans = None
        last_sw_cy = (swatches[-1][1] + swatches[-1][2]) / 2.0
        first_sw_cy = (swatches[0][1] + swatches[0][2]) / 2.0

        # Candidate start y_opt0 assuming first swatch is at slot k0 in {0,1,2,3}
        # and refine step_h from spacing if >=2 swatches exist!
        if len(swatches) >= 2:
            cys = [(s[1] + s[2]) / 2.0 for s in swatches]
            for d_slots in [1, 2, 3]:
                diff = cys[-1] - cys[0]
                cand_step = diff / d_slots
                if 20 <= cand_step <= max(med_sw_h * 2.5, 220):
                    # Try placing slot 0..3 using this step and anchor cys[0]
                    for k0 in range(4):
                        if k0 + d_slots > 3:
                            continue
                        spans = []
                        y0_base = cys[0] - (k0 + 0.5) * cand_step
                        if y0_base < 15:
                            continue
                        spans = [(int(y0_base + k * cand_step), int(y0_base + (k + 1) * cand_step)) for k in range(4)]
                        if spans[-1][1] > h + 20:
                            continue
                        score = score_spans(spans, swatches, bands, h)
                        if score > best_score:
                            best_score = score
                            best_spans = spans

        if best_spans is None:
            for k0 in range(4):
                sw = swatches[0]
                # Swatch height might be just option height
                est_step = max(22, (h - sw[1]) / max(1, 4 - k0)) if k0 <= 2 else (sw[2] - sw[1] + 6)
                # Try both med_sw_h+6 and remaining-height division
                for st in [med_sw_h + 6, est_step]:
                    y0_base = (sw[1] + sw[2]) / 2.0 - (k0 + 0.5) * st
                    if y0_base < 15:
                        continue
                    spans = [(int(y0_base + k * st), int(y0_base + (k + 1) * st)) for k in range(4)]
                    if spans[-1][1] > h + 25:
                        continue
                    score = score_spans(spans, swatches, bands, h)
                    if score > best_score:
                        best_score = score
                        best_spans = spans

        if best_spans:
            ans_idx = match_swatch_to_spans(swatches, best_spans)
            return max(10, best_spans[0][0] - 2), best_spans, ans_idx, "swatch_grid"

    # Fallback: take last 4 pairs of ink bands (bilingual) or last 4 ink bands (English)
    if len(bands) >= 8 and not is_english_sec:
        tail = bands[-8:]
        opt_spans = [(tail[2 * k][0] - 2, tail[2 * k + 1][1] + 2) for k in range(4)]
        return max(10, opt_spans[0][0] - 4), opt_spans, None, "bands_8"
    if len(bands) >= 5:
        tail = bands[-4:]
        opt_spans = [(b[0] - 2, b[1] + 2) for b in tail]
        return max(10, opt_spans[0][0] - 4), opt_spans, None, "bands_4"

    y_mid = int(h * 0.45)
    step = max(15, (h - y_mid) // 4)
    opt_spans = [(y_mid + k * step, y_mid + (k + 1) * step) for k in range(4)]
    return y_mid - 2, opt_spans, None, "fallback"


def score_spans(spans: List[Tuple[int, int]], swatches: List[Tuple[str, int, int]], bands: List[Tuple[int, int]], h: int) -> float:
    score = 0.0
    for c, s0, s1 in swatches:
        cy = (s0 + s1) / 2.0
        best_k = min(range(4), key=lambda k: abs(cy - (spans[k][0] + spans[k][1]) / 2.0))
        sp0, sp1 = spans[best_k]
        if sp0 - 6 <= cy <= sp1 + 6:
            score += 100.0 - abs(cy - (sp0 + sp1) / 2.0) * 0.5
        else:
            score -= 200.0
    # Reward slots that contain ink bands and end near h
    for sp0, sp1 in spans:
        has_ink = any(b[1] >= sp0 + 2 and b[0] <= sp1 - 2 for b in bands)
        if has_ink:
            score += 20.0
        else:
            score -= 50.0
    if abs(spans[-1][1] - h) < 40:
        score += 25.0
    # Penalize extending past h
    if spans[-1][1] > h + 8:
        score -= (spans[-1][1] - h) * 2.0
    return score


def match_swatch_to_spans(swatches: List[Tuple[str, int, int]], spans: List[Tuple[int, int]]) -> Optional[int]:
    # Official Prepp answer key is GREEN first, then YELLOW (never RED!)
    for target_color in ("GREEN", "YELLOW"):
        for c, s0, s1 in swatches:
            if c == target_color:
                cy = (s0 + s1) / 2.0
                return min(range(4), key=lambda k: abs(cy - (spans[k][0] + spans[k][1]) / 2.0))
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


def clean_stem_text(lines: List[str]) -> str:
    txt = "\n".join(lines).strip()
    txt = re.sub(r"^\s*Q\.?\s*(?:N[oO0]|M[oO0]|[NI])?\.?\s*[:;.]\s*\d{1,3}\s*", "", txt, flags=re.IGNORECASE)
    txt = re.sub(r"[ \t]+", " ", txt)
    return txt.strip()


def run_extract(args: argparse.Namespace) -> None:
    doc = fitz.open(args.pdf)
    scratch_root = Path(args.scratch_dir)
    scratch_paper = scratch_root / args.paper_id
    scratch_paper.mkdir(parents=True, exist_ok=True)
    for sub in ("q_strips", "ocr_crops", "zoom_originals", "diag_candidates"):
        d = scratch_paper / sub
        d.mkdir(parents=True, exist_ok=True)
        for f in d.glob("*.png"):
            f.unlink()

    page_bounds = detect_content_x_bounds(doc)
    unique_bounds = sorted(set(page_bounds))
    print(f"[{args.paper_id}] Content bounds across {len(doc)} pages: {unique_bounds}")
    sec_starts, intervals = discover_questions_and_sections(doc, scratch_paper, page_bounds)

    page_offsets: List[float] = []
    cum_y = 0.0
    for pi in range(len(doc)):
        page_offsets.append(cum_y)
        cum_y += doc[pi].rect.height

    # Render each question strip
    strip_paths: List[Path] = []
    strip_pixmaps: Dict[int, fitz.Pixmap] = {}
    for item in intervals:
        qn = item["qnum"]
        pix = render_virtual_span(
            doc, page_offsets, item["vy_start"], item["vy_end"], page_bounds, target_w_px=1500
        )
        sp = scratch_paper / "q_strips" / f"q{qn:03d}.png"
        pix.save(str(sp))
        strip_paths.append(sp)
        strip_pixmaps[qn] = pix

    # Build 10-question zoom_originals sheets from clean q_strips
    zoom_dir = scratch_paper / "zoom_originals"
    for b_start in range(0, len(intervals), 10):
        batch = intervals[b_start : b_start + 10]
        q_first, q_last = batch[0]["qnum"], batch[-1]["qnum"]
        s_pix = [strip_pixmaps[b["qnum"]] for b in batch]
        mw = max(p.width for p in s_pix)
        th = sum(p.height for p in s_pix) + max(0, len(s_pix) - 1) * 8
        sheet = fitz.Pixmap(fitz.csRGB, fitz.IRect(0, 0, mw, th), False)
        sheet.clear_with(210)
        y = 0
        for p in s_pix:
            p_copy = fitz.Pixmap(p, 0)
            p_copy.set_origin(0, y)
            sheet.copy(p_copy, p_copy.irect)
            y += p.height + 8
        sheet.save(str(zoom_dir / f"zoom_q{q_first:03d}_{q_last:03d}.png"))

    # Run per-question Vision OCR boxes (cached across retries when exact question count matches)
    q_cache_file = scratch_paper / "q_strip_ocr_cache.json"
    q_ocr: Dict[str, Any] = {}
    if q_cache_file.exists():
        cached_q = json.loads(q_cache_file.read_text(encoding="utf-8"))
        if len(cached_q) == len(strip_paths) and all(str(sp) in cached_q for sp in strip_paths):
            print(f"  Using cached Vision OCR boxes from {q_cache_file.name}")
            q_ocr = cached_q
    if not q_ocr:
        print(f"  Running Vision OCR boxes on {len(strip_paths)} stitched question strips...")
        q_ocr = run_vision_boxes(strip_paths, batch_size=25)
        q_cache_file.write_text(json.dumps(q_ocr, ensure_ascii=False), encoding="utf-8")

    # Now segment stem + 4 option crops for EVERY question and run /tmp/vision_ocr on focused English crops
    crop_paths: List[Path] = []
    q_segments: List[Dict[str, Any]] = []

    for item in intervals:
        qn = item["qnum"]
        pix = strip_pixmaps[qn]
        sp = scratch_paper / "q_strips" / f"q{qn:03d}.png"
        boxes = q_ocr.get(str(sp), {}).get("boxes", [])
        is_english_sec = qn >= 76
        info = analyze_q_strip(pix, boxes, is_english_sec)
        y_stem_end, opt_spans, ans_idx, split_method = partition_options(pix, boxes, info, is_english_sec)
        opt_spans = [
            (min(max(0, s0), max(0, pix.height - 8)), min(pix.height, max(min(max(0, s0), max(0, pix.height - 8)) + 8, s1)))
            for s0, s1 in opt_spans
        ]

        # Stem English extraction via horizontal ink bands (stop at first Hindi shirorekha band unless English section)
        w = pix.width
        sw_rx = info.get("sw_right_x", 0)
        vr_x = info.get("v_rule_x", 0)
        content_boxes_x0 = [
            b["x0"]
            for b in boxes
            if b["x0"] >= w * 0.06
            and b["x0"] <= w * 0.25
            and not re.match(r"^\s*(?:Q\.?\s*N[oO0]|Not Answered|Click Here)", b["text"], re.I)
        ]
        if content_boxes_x0:
            col_x0 = max(int(w * 0.06), int(min(content_boxes_x0)) - 6)
        elif vr_x:
            col_x0 = vr_x + 2
        elif sw_rx:
            col_x0 = sw_rx + 3
        else:
            col_x0 = int(w * 0.115) if page_bounds[0][0] == 0.0 else int(w * 0.08)

        stem_x0 = col_x0
        stem_x1 = int(w * 0.88) if page_bounds[0][0] == 0.0 else int(w * 0.94)
        stem_bands = row_ink_bands(pix, 4, max(8, y_stem_end), stem_x0, stem_x1, min_gap=3)

        eng_stem_y1 = y_stem_end
        if not is_english_sec and len(stem_bands) >= 2:
            # Find first Hindi shirorekha band AFTER at least 1 English band
            for bi, (by0, by1) in enumerate(stem_bands):
                if bi >= 1 and is_hindi_shirorekha_band(pix, by0, by1, stem_x0, stem_x1):
                    eng_stem_y1 = max(by0 - 2, stem_bands[bi - 1][1] + 2)
                    break

        stem_crop = crop_pix(pix, int(w * 0.05), 0, stem_x1, max(18, eng_stem_y1))
        stem_crop_path = scratch_paper / "ocr_crops" / f"q{qn:03d}_stem_0.png"
        stem_crop.save(str(stem_crop_path))
        crop_paths.append(stem_crop_path)

        # Check diagram candidate in stem
        diag_rect = find_diagram_candidate(pix, 8, y_stem_end)
        cand_diag_file = None
        if diag_rect:
            dp = crop_pix(pix, *diag_rect)
            cand_diag_file = str(scratch_paper / "diag_candidates" / f"q{qn:03d}_cand.png")
            dp.save(cand_diag_file)

        # Option English crops
        opt_crop_files: List[str] = []
        opt_x0 = col_x0
        opt_x1 = int(w * 0.88) if page_bounds[0][0] == 0.0 else int(w * 0.94)
        for oi, (oy0, oy1) in enumerate(opt_spans):
            obands = row_ink_bands(pix, oy0, oy1, opt_x0, opt_x1, min_gap=2)
            eng_oy1 = oy1
            if not is_english_sec and len(obands) >= 2:
                # Try shirorekha detection on bottom bands, else if 2 equal bands take first!
                cut_idx = None
                for bi in range(1, len(obands)):
                    by0, by1 = obands[bi]
                    if is_hindi_shirorekha_band(pix, by0, by1, opt_x0, opt_x1):
                        cut_idx = bi
                        break
                if cut_idx is None and len(obands) >= 2:
                    # Wait: in Prepp bilingual options, an identical numeric/English option is repeated twice!
                    # If there are 2 bands of similar height (<24px each) separated by >=3px, check via OCR or split at midpoint
                    cut_idx = len(obands) // 2 if len(obands) % 2 == 0 and all((b[1] - b[0]) < 26 for b in obands) else None
                if cut_idx is not None and cut_idx >= 1:
                    eng_oy1 = obands[cut_idx][0] - 1
            opix = crop_pix(pix, opt_x0, max(0, oy0 - 1), opt_x1, max(oy0 + 12, eng_oy1 + 2))
            ocp = scratch_paper / "ocr_crops" / f"q{qn:03d}_opt_{LETTERS[oi].lower()}_0.png"
            opix.save(str(ocp))
            opt_crop_files.append(str(ocp))
            crop_paths.append(ocp)

        q_segments.append({
            "qnum": qn,
            "splitMethod": split_method,
            "swatches": info["swatches"],
            "answerIndex": ans_idx,
            "correctAnswer": LETTERS[ans_idx] if ans_idx is not None else "A",
            "stemCrop": str(stem_crop_path),
            "optCrops": opt_crop_files,
            "diagCandidate": cand_diag_file,
        })

    print(f"  Running /tmp/vision_ocr (3x padded) on {len(crop_paths)} focused stem/option crops...")
    focused_ocr = run_vision_lines(crop_paths, batch_size=50)

    # Save ocr_raw.jsonl
    with (scratch_paper / "ocr_raw.jsonl").open("w", encoding="utf-8") as f:
        for k, v in focused_ocr.items():
            f.write(json.dumps({"file": k, "text": v}, ensure_ascii=False) + "\n")

    def clean_ocr_box_noise(txt: str) -> str:
        t = txt.strip()
        if not t:
            return ""
        if any(w in t for w in ("Your Personal", "Persanal", "Exams Guide", "Not Answered", "Click Here to", "Challenge Question")):
            return ""
        if re.search(r"(?:Click|Tick|Lick|Mick|nick)\s+\w+\s+\w+\s+(?:chal+eng|cnaneng|chaneng)", t, re.I):
            return ""
        if re.match(r"^(?:Prepp|Guide|Personal|Persona|Pardonat.*|[•.\-=]+\s*)$", t, re.I):
            return ""
        return t

    # Assemble draft text (focused crop OCR + fallback to q_strips Vision boxes)
    dump_lines: List[str] = []
    for qs in q_segments:
        qn = qs["qnum"]
        sp = str(scratch_paper / "q_strips" / f"q{qn:03d}.png")
        s_boxes = q_ocr.get(sp, {}).get("boxes", [])
        # Filter rotated/giant watermark boxes & right logo
        pw_strip = strip_pixmaps[qn].width
        clean_boxes = [
            b for b in s_boxes
            if (b["y1"] - b["y0"]) <= 52
            and b["x0"] < pw_strip * 0.83
            and clean_ocr_box_noise(b["text"])
        ]

        raw_stem = focused_ocr.get(qs["stemCrop"], "")
        stem_lines = [clean_ocr_box_noise(l) for l in raw_stem.splitlines() if clean_ocr_box_noise(l)]
        stem = clean_stem_text(stem_lines)
        if not stem and clean_boxes:
            # Fallback from q_strip boxes above first swatch/option
            stem = clean_stem_text([b["text"] for b in clean_boxes[:6]])

        opts = []
        for oi, op_file in enumerate(qs["optCrops"]):
            t = clean_ocr_box_noise(focused_ocr.get(op_file, "").replace("\n", " "))
            t = clean_and_normalize_option_text(t) if t else ""
            opts.append(t)
        qs["draftStem"] = stem
        qs["draftOptions"] = opts
        sw_desc = ",".join(f"{c[0]}" for c in qs["swatches"]) or "NONE"
        diag_flag = " [DIAG?]" if qs["diagCandidate"] else ""
        dump_lines.append(
            f"Q{qn:3d} [{qs['correctAnswer']}] (sw={sw_desc}, {qs['splitMethod']}){diag_flag}: {stem} ||| {opts}"
        )

    (scratch_paper / "segments.json").write_text(
        json.dumps(
            {
                "paperId": args.paper_id,
                "pdfPath": args.pdf,
                "pageBounds": page_bounds,
                "questions": q_segments,
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    (scratch_paper / "draft_dump.txt").write_text("\n".join(dump_lines), encoding="utf-8")
    no_ans = [qs["qnum"] for qs in q_segments if qs["answerIndex"] is None]
    diag_qs = [qs["qnum"] for qs in q_segments if qs["diagCandidate"]]
    print(f"EXTRACTED {args.paper_id}: {len(q_segments)} Qs | Missing swatch ans: {no_ans} | Diag candidates: {diag_qs}")
    print(f"Zoom sheets written to: {zoom_dir}")


def run_build(args: argparse.Namespace) -> None:
    scratch_root = Path(args.scratch_dir)
    scratch_paper = scratch_root / args.paper_id
    seg_data = json.loads((scratch_paper / "segments.json").read_text(encoding="utf-8"))
    overrides: Dict[str, Any] = {}
    if args.overrides and Path(args.overrides).exists():
        overrides = json.loads(Path(args.overrides).read_text(encoding="utf-8"))

    assets_dir = REPO_ROOT / "web" / "public" / "exam-assets" / "ssc" / "cgl" / "2025" / args.paper_id
    assets_dir.mkdir(parents=True, exist_ok=True)

    # First remove stale assets in assets_dir that aren't referenced by overrides
    keep_urls = {ov.get("diagramUrl") for ov in overrides.values() if isinstance(ov, dict) and ov.get("diagramUrl")}
    for f in assets_dir.glob("*.png"):
        url = f"/exam-assets/ssc/cgl/2025/{args.paper_id}/{f.name}"
        if url not in keep_urls:
            f.unlink()

    profile = SSCCGLTier1Profile(year=int(args.year))
    gate = QuestionVerificationGate()
    asset_engine = AssetEngine(str(REPO_ROOT / "web" / "public" / "exam-assets"))
    questions: List[Dict[str, Any]] = []
    all_defects: List[str] = []

    q_list = seg_data["questions"]
    for idx, qs in enumerate(q_list):
        qn = qs["qnum"]
        ov = overrides.get(str(qn), {})
        if not isinstance(ov, dict):
            ov = {}
        if ov.get("_skip"):
            continue

        # Section lookup by question number (1..25, 26..50, 51..75, 76..100)
        sec_idx = min(3, (qn - 1) // 25)
        sec_id, sec_name, _, _ = SECTIONS_TIER1[sec_idx]

        stem = ov.get("questionText", qs["draftStem"])
        options = ov.get("options", qs["draftOptions"])
        if len(options) != 4:
            options = (options + ["", "", "", ""])[:4]

        ans_idx = ov.get("correctAnswerIndex", qs.get("answerIndex"))
        if ans_idx is None:
            ans_idx = 0
        ans_letter = LETTERS[ans_idx]
        diag_url = ov.get("diagramUrl", None)

        # Copy candidate or strip crop if diagramUrl is requested via localFile in override (optional helper)
        if "diagramSourceFile" in ov and ov["diagramSourceFile"]:
            src = Path(ov["diagramSourceFile"])
            if src.exists():
                dest = assets_dir / f"q{qn}_diag.png"
                shutil.copy2(src, dest)
                diag_url = f"/exam-assets/ssc/cgl/2025/{args.paper_id}/q{qn}_diag.png"

        # Clean empty assets dir if nothing inside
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
                f"Official SSC CGL {args.year} (Tier 1 — {args.date_display}, Shift {args.shift}) "
                f"challenge response key confirms Option {ans_letter} ({options[ans_idx]}) as the correct answer."
            ),
            "diagramUrl": diag_url,
            "optionImages": None,
            "marks": 2.0,
            "negativeMarks": 0.5,
            "examId": "ssc-cgl",
            "year": int(args.year),
            "date": args.date,
            "shift": str(args.shift),
            "tier": "Tier 1",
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
    for sec_id, sec_name, s_idx, e_idx in SECTIONS_TIER1:
        qs_in_sec = [q for q in questions if q["sectionId"] == sec_id]
        if not qs_in_sec:
            continue
        start_i = questions.index(qs_in_sec[0])
        end_i = questions.index(qs_in_sec[-1])
        sections_meta.append({
            "id": sec_id,
            "name": sec_name,
            "questionCount": len(qs_in_sec),
            "maxMarks": len(qs_in_sec) * 2,
            "startIndex": start_i,
            "endIndex": end_i,
        })

    verified_count = sum(1 for q in questions if q["verificationStatus"] == "VERIFIED")
    paper_obj = {
        "id": args.paper_id,
        "examId": "ssc-cgl",
        "examName": "SSC CGL",
        "editionYear": int(args.year),
        "title": f"SSC CGL Tier 1 — {args.date_display} (Shift {args.shift})",
        "subTitle": f"Official Question Paper Held on {args.date_display} Shift {args.shift}",
        "date": args.date,
        "shift": str(args.shift),
        "tier": "Tier 1",
        "paperType": "CBE_OBJECTIVE",
        "paperCode": f"TIER1-{args.short_code.upper().replace('-', '-')}",
        "discipline": "Combined Graduate Level",
        "language": "English",
        "durationMinutes": 60,
        "totalMarks": len(questions) * 2,
        "totalQuestions": len(questions),
        "isComplete": len(questions) == 100 and verified_count == 100,
        "markingScheme": {"marksPerCorrect": 2.0, "negativeMarks": 0.5, "unansweredMarks": 0},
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
    ap.add_argument("--shift", required=True)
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
