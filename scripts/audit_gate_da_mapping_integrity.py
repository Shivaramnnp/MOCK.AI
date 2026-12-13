#!/usr/bin/env python3
"""
Audit script for GATE DA 129 provisional mappings and question corpus integrity.
Validates:
1. Source QIDs exist in gate-2024-da.json (65) or gate-2025-da.json (65).
2. Target topic IDs exist in web/src/data/topics/gate-da-196.json.
3. Section ID and subject ID match the official 8 GATE DA subjects.
4. Quarantined question gate-2024-da-q16 is flagged REVIEW_REQUIRED and isolated.
5. Exact counts and distributions.
"""

import json
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

GATE_2024_PATH = BASE_DIR / "web/src/data/exams/gate-2024-da.json"
GATE_2025_PATH = BASE_DIR / "web/src/data/exams/gate-2025-da.json"
TOPICS_196_PATH = BASE_DIR / "web/src/data/topics/gate-da-196.json"
REGISTRY_PATH = BASE_DIR / "web/src/data/topics/gate-da-mapping-registry.json"

OFFICIAL_8_SUBJECTS = {
    "probability_and_statistics": "gate_da_sec_1",
    "linear_algebra": "gate_da_sec_2",
    "calculus_and_optimization": "gate_da_sec_3",
    "programming_data_structures_and_algorithms": "gate_da_sec_4",
    "database_management_and_warehousing": "gate_da_sec_5",
    "machine_learning": "gate_da_sec_6",
    "artificial_intelligence": "gate_da_sec_7",
    "general_aptitude": "gate_da_sec_8",
}

SECTION_TO_SUBJECT = {
    "gate_da_sec_1": "probability_and_statistics",
    "gate_da_sec_2": "linear_algebra",
    "gate_da_sec_3": "calculus_and_optimization",
    "gate_da_sec_4": "programming_data_structures_and_algorithms",
    "gate_da_sec_5": "database_management_and_warehousing",
    "gate_da_sec_6": "machine_learning",
    "gate_da_sec_7": "artificial_intelligence",
    "gate_da_sec_8": "general_aptitude",
}

def main():
    print("=== GATE DA MAPPING INTEGRITY & QUESTION CORPUS AUDIT ===")

    # Load 2024 paper
    with open(GATE_2024_PATH) as f:
        paper_2024 = json.load(f)
    # Load 2025 paper
    with open(GATE_2025_PATH) as f:
        paper_2025 = json.load(f)
    # Load 196 topics
    with open(TOPICS_196_PATH) as f:
        topics_data = json.load(f)
    # Load registry
    with open(REGISTRY_PATH) as f:
        registry_data = json.load(f)

    q24_map = {q["id"].lower(): q for q in paper_2024["questions"]}
    q25_map = {q["id"].lower(): q for q in paper_2025["questions"]}
    all_q_map = {**q24_map, **q25_map}

    print(f"GATE 2024 DA questions count: {len(q24_map)}")
    print(f"GATE 2025 DA questions count: {len(q25_map)}")
    print(f"Total authentic questions in corpus: {len(all_q_map)}")

    topics_196 = topics_data.get("topics", [])
    topics_196_by_id = {t["id"]: t for t in topics_196}
    print(f"Official syllabus fine topics count: {len(topics_196)}")

    mappings = registry_data.get("mappings", [])
    print(f"Total registry entries: {len(mappings)}")

    # Track audit metrics
    audited_count = len(mappings)
    valid_source_qid_count = 0
    valid_target_topic_count = 0
    valid_subject_section_count = 0
    quarantined_count = 0
    accepted_provisional_count = 0
    subject_distribution = {s: 0 for s in OFFICIAL_8_SUBJECTS}
    errors = []

    for m in mappings:
        qid = m.get("questionId", "").lower()
        topic_id = m.get("proposedLeafTopicId", "")
        review_status = m.get("reviewStatus", "")
        decision = m.get("reviewDecision", "")

        # 1. Check Source QID
        if qid in all_q_map:
            valid_source_qid_count += 1
        else:
            errors.append(f"Invalid Source QID in registry: {qid}")

        # 2. Check Target Topic
        if topic_id in topics_196_by_id:
            valid_target_topic_count += 1
            target_topic = topics_196_by_id[topic_id]
            sec_id = target_topic.get("sectionId", "")
            expected_subject = SECTION_TO_SUBJECT.get(sec_id)
            if expected_subject:
                valid_subject_section_count += 1
                if review_status != "REVIEW_REQUIRED":
                    subject_distribution[expected_subject] += 1
            else:
                errors.append(f"Unknown sectionId {sec_id} for topic {topic_id}")
        else:
            errors.append(f"Target topic {topic_id} not found in 196 topics list for QID {qid}")

        # 3. Check Quarantine Status
        if qid == "gate-2024-da-q16":
            if review_status == "REVIEW_REQUIRED":
                quarantined_count += 1
            else:
                errors.append(f"gate-2024-da-q16 must be REVIEW_REQUIRED but found: {review_status}")
        elif review_status == "ACCEPTED_PROVISIONAL":
            accepted_provisional_count += 1
        elif review_status == "REVIEW_REQUIRED":
            quarantined_count += 1

    print("\n--- RESULTS ---")
    print(f"Audited mappings: {audited_count}")
    print(f"Valid source QIDs: {valid_source_qid_count} / {audited_count}")
    print(f"Valid target topics (exists in 196): {valid_target_topic_count} / {audited_count}")
    print(f"Valid subject/section match: {valid_subject_section_count} / {audited_count}")
    print(f"Accepted Provisional mappings: {accepted_provisional_count}")
    print(f"Quarantined / Review Required: {quarantined_count}")
    print(f"Errors found: {len(errors)}")

    if errors:
        for e in errors[:10]:
            print("  ERROR:", e)

    print("\n--- SUBJECT-WISE ELIGIBLE QUESTION DISTRIBUTION ---")
    for subj, cnt in subject_distribution.items():
        print(f"  {subj}: {cnt} questions")

    # Representative questions audit
    print("\n--- REPRESENTATIVE SEMANTIC AUDIT (ALL 8 SUBJECTS) ---")
    sample_qids = [
        ("gate_da_sec_1", "gate-2024-da-q2", "Probability and Statistics"),
        ("gate_da_sec_2", "gate-2024-da-q3", "Linear Algebra"),
        ("gate_da_sec_3", "gate-2024-da-q4", "Calculus and Optimization"),
        ("gate_da_sec_4", "gate-2024-da-q14", "Programming, DSA"),
        ("gate_da_sec_5", "gate-2024-da-q17", "DBMS and Warehousing"),
        ("gate_da_sec_6", "gate-2024-da-q11", "Machine Learning"),
        ("gate_da_sec_7", "gate-2024-da-q23", "Artificial Intelligence"),
        ("gate_da_sec_8", "gate-2024-da-q56", "General Aptitude"),
    ]

    for sec, qid, subj_name in sample_qids:
        reg_entry = next((m for m in mappings if m["questionId"].lower() == qid), None)
        q_obj = all_q_map.get(qid)
        if reg_entry and q_obj:
            t_obj = topics_196_by_id.get(reg_entry["proposedLeafTopicId"])
            print(f"\nSubject: {subj_name} ({sec})")
            print(f"  Question ID: {qid}")
            print(f"  Mapped Topic: {t_obj['name'] if t_obj else 'N/A'} ({reg_entry['proposedLeafTopicId']})")
            print(f"  Question Preview: {q_obj['questionText'][:100]}...")
            print(f"  Classification Trust: {reg_entry['reviewStatus']}")
            print(f"  Reasoning: {reg_entry.get('rationale', 'Provisional mapping')}")

if __name__ == "__main__":
    main()
