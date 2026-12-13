#!/usr/bin/env python3
"""
Mock.AI — Topic Classification Engine
======================================
Classifies questions in all exam JSON files with accurate topic metadata.

Usage:
  python3 classify_topics.py                    # Classify all papers (dry run first)
  python3 classify_topics.py --apply            # Apply changes to JSON files
  python3 classify_topics.py --file gate-2024-da.json --apply
  python3 classify_topics.py --subject da --apply
  python3 classify_topics.py --exam-type gate --apply
  python3 classify_topics.py --exam-type ssc --apply
  python3 classify_topics.py --report           # Print classification report only
  python3 classify_topics.py --uncategorized    # Show only unclassified questions

Supports:
  - GATE DA (196 official topics from GATE DA syllabus)
  - GATE General Aptitude section (all subjects, Q1-Q10)
  - GATE other subjects (section-level classification)
  - SSC CHSL Tier 1 & Tier 2 (granular topic classification)
"""

import json
import os
import sys
import argparse
import glob
import re
from typing import Optional, Dict, List, Tuple

# ─── Paths ────────────────────────────────────────────────────────────────────
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
EXAMS_DIR = os.path.join(REPO_ROOT, "web", "src", "data", "exams")
TOPICS_DIR = os.path.join(REPO_ROOT, "web", "src", "data", "topics")


# ─── Load Topic Taxonomies ────────────────────────────────────────────────────
def load_json(path: str) -> dict:
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def build_topic_index(taxonomy: dict) -> List[Dict]:
    """Flatten a taxonomy JSON into a list of {id, name, keywords, sectionId, sectionName}."""
    topics = []
    for section in taxonomy.get("sections", []):
        for t in section.get("topics", []):
            topics.append({
                "id": t["id"],
                "name": t["name"],
                "keywords": [kw.lower() for kw in t.get("keywords", [])],
                "sectionId": section["sectionId"],
                "sectionName": section["sectionName"],
            })
    return topics


def build_section_index(subjects_taxonomy: dict) -> Dict[str, List[Dict]]:
    """Build {subject_code: [section_topics]} from gate-subjects-topics.json."""
    result = {}
    for subject_code, subject_data in subjects_taxonomy.get("subjects", {}).items():
        sections = []
        for s in subject_data.get("sections", []):
            sections.append({
                "id": s["id"],
                "name": s["name"],
                "keywords": [kw.lower() for kw in s.get("keywords", [])],
            })
        result[subject_code] = sections
    return result


# ─── Classification Logic ─────────────────────────────────────────────────────
def normalize(text: str) -> str:
    """Lowercase and remove LaTeX noise for matching."""
    text = text.lower()
    # Remove LaTeX commands
    text = re.sub(r"\\[a-zA-Z]+\{[^}]*\}", " ", text)
    text = re.sub(r"\\[a-zA-Z]+", " ", text)
    text = re.sub(r"\$[^$]*\$", " ", text)
    return text


def score_topic(text: str, topic: Dict) -> float:
    """Score how well a topic matches question text. Returns 0.0–1.0."""
    if not topic["keywords"]:
        return 0.0
    norm_text = normalize(text)
    matched_keywords = []
    for kw in topic["keywords"]:
        # Exact substring match (case-insensitive)
        if kw in norm_text:
            matched_keywords.append(kw)
    if not matched_keywords:
        return 0.0
    # Score = proportion of keywords matched, weighted by average keyword length
    weight = sum(len(kw) for kw in matched_keywords) / max(1, len(topic["keywords"]))
    score = len(matched_keywords) / len(topic["keywords"])
    return min(1.0, score + weight * 0.02)


def classify_question(
    question_text: str,
    section_name: str,
    options_text: str,
    da_topics: List[Dict],
    ga_topics: List[Dict],
    ssc_topics: List[Dict],
    exam_code: str,  # 'da', 'ae', 'cs', 'chsl', etc.
    subject_sections: Optional[List[Dict]] = None,
) -> Tuple[str, str, str, str, float]:
    """
    Returns: (topicId, topicName, sectionId, sectionName, confidence)
    """
    full_text = question_text + " " + options_text

    # ── GATE DA papers ────────────────────────────────────────────────────────
    if exam_code == "da":
        # First try General Aptitude section → use GA topics
        if "general aptitude" in section_name.lower():
            best_id, best_name, best_sec_id, best_sec_name, best_score = _best_match(
                full_text, ga_topics
            )
            if best_score >= 0.1:
                return best_id, best_name, best_sec_id, best_sec_name, round(best_score, 2)
            return (
                "ga_verbal_grammar", "Basic English Grammar",
                "ga_verbal", "Verbal Aptitude", 0.5
            )
        # DA-specific 196 topics
        best_id, best_name, best_sec_id, best_sec_name, best_score = _best_match(
            full_text, da_topics
        )
        if best_score >= 0.1:
            return best_id, best_name, best_sec_id, best_sec_name, round(best_score, 2)
        # Fallback: classify by section keyword
        sec_lower = section_name.lower()
        if "probability" in sec_lower or "statistic" in sec_lower:
            return "da_prob_random_variables", "Random Variables", "prob_stat", "Probability and Statistics", 0.5
        elif "linear algebra" in sec_lower:
            return "da_la_matrices", "Matrices", "linear_algebra", "Linear Algebra", 0.5
        elif "calculus" in sec_lower or "optimization" in sec_lower:
            return "da_calc_single_variable_functions", "Functions of a Single Variable", "calculus", "Calculus and Optimization", 0.5
        elif "programming" in sec_lower or "algorithm" in sec_lower:
            return "da_prog_python", "Programming in Python", "prog_dsa", "Programming, Data Structures and Algorithms", 0.5
        elif "database" in sec_lower or "warehouse" in sec_lower:
            return "da_db_sql", "SQL", "db_warehouse", "Database Management and Warehousing", 0.5
        elif "machine learning" in sec_lower or "ml" in sec_lower:
            return "da_ml_regression", "Regression Problems", "ml", "Machine Learning", 0.5
        elif "artificial intelligence" in sec_lower or "ai" in sec_lower:
            return "da_ai_search", "Search in AI", "ai", "Artificial Intelligence", 0.5
        else:
            return "da_ml_classification", "Classification Problems", "ml", "Machine Learning", 0.3

    # ── GATE non-DA papers (General Aptitude section) ─────────────────────────
    if "general aptitude" in section_name.lower():
        best_id, best_name, best_sec_id, best_sec_name, best_score = _best_match(
            full_text, ga_topics
        )
        if best_score >= 0.1:
            return best_id, best_name, best_sec_id, best_sec_name, round(best_score, 2)
        # Heuristic fallbacks for GA
        if any(w in full_text.lower() for w in ["analogy", "is to", "::", "related"]):
            return "ga_analytical_analogy", "Analogy", "ga_analytical", "Analytical Aptitude", 0.7
        elif any(w in full_text.lower() for w in ["passage", "paragraph", "comprehension"]):
            return "ga_verbal_reading_comprehension", "Reading and Comprehension", "ga_verbal", "Verbal Aptitude", 0.75
        elif any(w in full_text.lower() for w in ["probability", "dice", "coin", "P("]):
            return "ga_quant_elementary_probability", "Elementary Probability", "ga_quantitative", "Quantitative Aptitude", 0.75
        elif any(w in full_text.lower() for w in ["mean", "median", "mode", "average", "standard deviation"]):
            return "ga_quant_elementary_statistics", "Elementary Statistics", "ga_quantitative", "Quantitative Aptitude", 0.75
        elif any(w in full_text.lower() for w in ["area", "volume", "perimeter"]):
            return "ga_quant_mensuration", "Mensuration", "ga_quantitative", "Quantitative Aptitude", 0.7
        elif any(w in full_text.lower() for w in ["fold", "mirror", "rotation", "rotate", "cut"]):
            return "ga_spatial_paper_folding", "Paper Folding", "ga_spatial", "Spatial Aptitude", 0.7
        elif any(w in full_text.lower() for w in ["grammar", "sentence", "blank", "word"]):
            return "ga_verbal_grammar", "Basic English Grammar", "ga_verbal", "Verbal Aptitude", 0.65
        return "ga_verbal_vocabulary", "Basic Vocabulary", "ga_verbal", "Verbal Aptitude", 0.4

    # ── GATE non-DA (subject-specific section) ────────────────────────────────
    if subject_sections:
        # Match by section name first
        for sec in subject_sections:
            if section_name.lower() == sec["name"].lower():
                return (
                    sec["id"], sec["name"],
                    sec["id"], sec["name"], 0.9
                )
        # Fallback: keyword match in section list
        for sec in subject_sections:
            if sec["keywords"]:
                score = score_topic(full_text, {
                    "keywords": sec["keywords"],
                    "id": sec["id"],
                    "name": sec["name"]
                })
                if score >= 0.15:
                    return sec["id"], sec["name"], sec["id"], sec["name"], round(score, 2)
        # Return first subject-specific section as fallback
        if subject_sections:
            sec = subject_sections[0]
            return sec["id"], sec["name"], sec["id"], sec["name"], 0.4
        return section_name.lower().replace(" ", "_"), section_name, section_name.lower().replace(" ", "_"), section_name, 0.3

    # ── SSC CHSL papers ───────────────────────────────────────────────────────
    if exam_code == "chsl":
        best_id, best_name, best_sec_id, best_sec_name, best_score = _best_match(
            full_text, ssc_topics
        )
        # Also filter by section to avoid cross-section misclassification
        section_filtered = [t for t in ssc_topics if _section_matches_ssc(t["sectionId"], section_name)]
        if section_filtered:
            best_filtered = _best_match(full_text, section_filtered)
            if best_filtered[4] >= best_score and best_filtered[4] >= 0.1:
                return (best_filtered[0], best_filtered[1], best_filtered[2], best_filtered[3],
                        round(best_filtered[4], 2))
        if best_score >= 0.1:
            return best_id, best_name, best_sec_id, best_sec_name, round(best_score, 2)
        # Section-level fallback
        return _ssc_section_fallback(section_name)

    # Generic fallback
    return section_name, section_name, section_name.lower().replace(" ", "_"), section_name, 0.3


def _best_match(text: str, topics: List[Dict]) -> Tuple[str, str, str, str, float]:
    best_score = 0.0
    best_topic = None
    for t in topics:
        score = score_topic(text, t)
        if score > best_score:
            best_score = score
            best_topic = t
    if best_topic:
        return (best_topic["id"], best_topic["name"],
                best_topic.get("sectionId", ""), best_topic.get("sectionName", ""),
                best_score)
    return "", "", "", "", 0.0


def _section_matches_ssc(section_id: str, section_name: str) -> bool:
    s = section_name.lower()
    sid = section_id
    if "english" in s:
        return sid.startswith("chsl_eng")
    elif "reasoning" in s or "intelligence" in s:
        return sid.startswith("chsl_reasoning")
    elif "quantitative" in s or "mathematical" in s:
        return sid.startswith("chsl_quant") or sid.startswith("chsl_math")
    elif "general awareness" in s:
        return sid.startswith("chsl_ga")
    elif "computer" in s:
        return sid.startswith("chsl_computer")
    return True  # Allow all if section not recognized


def _ssc_section_fallback(section_name: str) -> Tuple[str, str, str, str, float]:
    s = section_name.lower()
    if "english" in s:
        return "chsl_eng_grammar", "Grammar", "english", "English Language", 0.5
    elif "reasoning" in s or "intelligence" in s:
        return "chsl_reasoning_logical", "Logical Reasoning", "reasoning", "General Intelligence & Reasoning", 0.5
    elif "quantitative" in s or "mathematical" in s:
        return "chsl_quant_arithmetic", "Arithmetic", "quantitative", "Quantitative Aptitude", 0.5
    elif "general awareness" in s:
        return "chsl_ga_static_gk", "Static GK & Current Affairs", "general_awareness", "General Awareness", 0.5
    elif "computer" in s:
        return "chsl_computer_basics", "Computer Basics", "computer", "Computer Knowledge Module", 0.5
    return "chsl_eng_grammar", "Grammar", "english", "English Language", 0.3


# ─── Main Processing ──────────────────────────────────────────────────────────
def get_options_text(question: dict) -> str:
    """Extract text from all options."""
    parts = []
    for opt in question.get("options", []):
        if isinstance(opt, dict):
            txt = opt.get("text", "") or ""
        elif isinstance(opt, str):
            txt = opt
        else:
            txt = ""
        if txt and not txt.startswith("/"):  # Skip image paths
            parts.append(txt)
    return " ".join(parts)


def infer_exam_code(filename: str) -> Tuple[str, str]:
    """
    Returns (exam_code, subject_code) from filename.
    e.g. 'gate-2024-da.json' → ('da', 'da')
         'gate-2023-cs.json' → ('gate', 'cs')
         'gate-2023-cs-1.json' → ('gate', 'cs')
         'ssc-chsl-2019-02jul-s1.json' → ('chsl', '')
    """
    name = os.path.basename(filename).replace(".json", "")
    if name.startswith("gate-"):
        parts = name.split("-")
        # e.g. ['gate', '2024', 'da'] or ['gate', '2023', 'cs', '1']
        if len(parts) >= 3:
            subject = parts[2]
            return subject, subject  # da, cs, ee, etc.
    elif name.startswith("ssc-chsl"):
        return "chsl", ""
    return "unknown", ""


def process_file(
    filepath: str,
    da_topics: List[Dict],
    ga_topics: List[Dict],
    ssc_topics: List[Dict],
    subjects_index: Dict[str, List[Dict]],
    apply: bool = False,
    force_reclassify: bool = False,
) -> Dict:
    """Process one exam JSON file. Returns stats."""
    exam_code, subject_code = infer_exam_code(filepath)
    subject_sections = subjects_index.get(subject_code)

    with open(filepath, "r", encoding="utf-8") as f:
        data = json.load(f)

    questions = data.get("questions", [])
    stats = {"total": len(questions), "classified": 0, "skipped": 0, "updated": 0}

    for q in questions:
        # Skip already-classified questions unless force mode
        existing_meta = q.get("topicMetadata") or {}
        already_classified = (
            q.get("topic") and
            q.get("topic") not in ("Uncategorized", "", None) and
            existing_meta.get("classificationStatus") in ("VERIFIED", "RULE_BASED") and
            existing_meta.get("primaryTopicId")
        )
        # For GATE non-DA papers: always re-classify because they have nothing
        is_gate_non_da = exam_code not in ("da", "chsl", "unknown")
        needs_classification = (
            not already_classified or
            force_reclassify or
            is_gate_non_da or
            (q.get("topic") == "Uncategorized")
        )

        if not needs_classification:
            stats["skipped"] += 1
            continue

        q_text = q.get("questionText", "") or ""
        section_name = q.get("sectionName", "") or ""
        options_text = get_options_text(q)

        topic_id, topic_name, section_id, section_nm, confidence = classify_question(
            q_text, section_name, options_text,
            da_topics, ga_topics, ssc_topics,
            exam_code, subject_sections
        )

        q["topic"] = topic_name
        q["topicId"] = topic_id
        q["topicMetadata"] = {
            "primaryTopicId": topic_id,
            "primaryTopicName": topic_name,
            "secondaryTopicIds": [],
            "secondaryTopicNames": [],
            "classificationStatus": "RULE_BASED",
            "classificationSource": "OFFICIAL_SYLLABUS",
            "confidence": confidence,
        }
        stats["classified"] += 1
        stats["updated"] += 1

    if apply and stats["updated"] > 0:
        with open(filepath, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)

    return stats


# ─── Entry Point ──────────────────────────────────────────────────────────────
def main():
    parser = argparse.ArgumentParser(description="Mock.AI Topic Classification Engine")
    parser.add_argument("--apply", action="store_true", help="Write changes to JSON files")
    parser.add_argument("--force", action="store_true", help="Re-classify already classified questions")
    parser.add_argument("--file", help="Process a single file (name or path)")
    parser.add_argument("--subject", help="Process papers for one subject code (da, cs, ee, etc.)")
    parser.add_argument("--exam-type", help="'gate' or 'ssc'")
    parser.add_argument("--report", action="store_true", help="Show summary report only")
    parser.add_argument("--uncategorized", action="store_true", help="Show unclassified questions")
    args = parser.parse_args()

    # Load taxonomies
    da_taxonomy = load_json(os.path.join(TOPICS_DIR, "gate-da-topics.json"))
    ga_taxonomy = load_json(os.path.join(TOPICS_DIR, "gate-common-ga-topics.json"))
    ssc_taxonomy = load_json(os.path.join(TOPICS_DIR, "ssc-chsl-topics.json"))
    subjects_taxonomy = load_json(os.path.join(TOPICS_DIR, "gate-subjects-topics.json"))

    da_topics = build_topic_index(da_taxonomy)
    ga_topics = build_topic_index(ga_taxonomy)
    ssc_topics = build_topic_index(ssc_taxonomy)
    subjects_index = build_section_index(subjects_taxonomy)

    print(f"✅ Loaded: {len(da_topics)} DA topics, {len(ga_topics)} GA topics, {len(ssc_topics)} SSC topics")

    # Select files
    if args.file:
        if os.path.isabs(args.file):
            files = [args.file]
        else:
            files = [os.path.join(EXAMS_DIR, args.file)]
    elif args.subject:
        pattern = os.path.join(EXAMS_DIR, f"*-{args.subject}*.json")
        files = sorted(glob.glob(pattern))
    elif args.exam_type == "gate":
        files = sorted(glob.glob(os.path.join(EXAMS_DIR, "gate-*.json")))
    elif args.exam_type == "ssc":
        files = sorted(glob.glob(os.path.join(EXAMS_DIR, "ssc-*.json")))
    else:
        files = sorted(glob.glob(os.path.join(EXAMS_DIR, "*.json")))

    # Filter out catalog.ts
    files = [f for f in files if f.endswith(".json") and "catalog" not in f]
    print(f"📂 Processing {len(files)} files...")

    if not args.apply:
        print("⚠️  DRY RUN — use --apply to write changes")

    total_stats = {"total": 0, "classified": 0, "skipped": 0, "updated": 0}
    errors = []

    for filepath in files:
        try:
            stats = process_file(
                filepath, da_topics, ga_topics, ssc_topics, subjects_index,
                apply=args.apply, force_reclassify=args.force
            )
            fname = os.path.basename(filepath)
            if stats["updated"] > 0 or args.report:
                print(f"  {fname}: {stats['updated']} updated / {stats['total']} total (skipped {stats['skipped']})")
            for k in total_stats:
                total_stats[k] += stats[k]
        except Exception as e:
            errors.append((filepath, str(e)))
            print(f"  ❌ {os.path.basename(filepath)}: {e}")

    print("\n" + "="*60)
    print(f"📊 SUMMARY")
    print(f"   Total questions : {total_stats['total']}")
    print(f"   Updated         : {total_stats['updated']}")
    print(f"   Skipped (OK)    : {total_stats['skipped']}")
    if errors:
        print(f"   Errors          : {len(errors)}")
        for fp, err in errors:
            print(f"     - {os.path.basename(fp)}: {err}")
    if not args.apply:
        print("\n  ✅ Run with --apply to save changes")
    else:
        print("\n  ✅ All changes written to disk")

    # Report uncategorized questions
    if args.uncategorized:
        print("\n── Unclassified Questions ─────────────────────────────────")
        for filepath in files:
            with open(filepath, "r") as f:
                data = json.load(f)
            for q in data.get("questions", []):
                if not q.get("topic") or q.get("topic") == "Uncategorized":
                    print(f"  {os.path.basename(filepath)} | Q{q.get('questionNumber')}: {q.get('questionText','')[:80]}")


if __name__ == "__main__":
    main()
