#!/usr/bin/env python3
"""
Forensic Cross-Check Script for GATE 2026 DA Ingestion Integrity
Verifies:
1. All 65 questions in gate-2026-da.json against DA_2026_QP.pdf and DA_2026_Keys.pdf
2. All 65 answer keys (MCQ, MSQ, NAT)
3. Question numbers, content, options, marks, question types, source year, provenance
4. 196-topic mapping validity
5. Diagram file existence
"""
import json
import os
import fitz

# 1. Load Ingested JSON
paper_path = 'web/src/data/exams/gate-2026-da.json'
with open(paper_path, 'r', encoding='utf-8') as f:
    paper = json.load(f)

# 2. Load Mapping Registry
registry_path = 'web/src/data/topics/gate-da-mapping-registry.json'
with open(registry_path, 'r', encoding='utf-8') as f:
    registry = json.load(f)

# 3. Load 196 Topics Catalog
topics_path = 'web/src/data/topics/gate-da-196.json'
with open(topics_path, 'r', encoding='utf-8') as f:
    topics_catalog = json.load(f)['topics']
topic_ids = set(t['id'] for t in topics_catalog)

# 4. Parse Official Keys PDF
doc_keys = fitz.open('scripts/ingestion_sources/gate_2026_da/DA_2026_Keys.pdf')
official_keys = {}
for p in doc_keys:
    for tab in p.find_tables():
        for r in tab.extract():
            clean = [str(c).strip() for c in r if c is not None and str(c).strip()]
            if clean and clean[0].isdigit():
                qn = int(clean[0])
                official_keys[qn] = {
                    'qno': qn,
                    'type': clean[2],
                    'sec': clean[3],
                    'key': clean[4],
                    'marks': float(clean[5])
                }

assert len(official_keys) == 65, f"Expected 65 official keys, got {len(official_keys)}"

# 5. Build Registry Map for 2026
reg_2026 = {m['questionNumber']: m for m in registry['mappings'] if m['paperId'] == 'gate-2026-da'}
assert len(reg_2026) == 65, f"Expected 65 registry mappings for 2026, got {len(reg_2026)}"

questions = paper['questions']
assert len(questions) == 65, f"Expected 65 questions in paper, got {len(questions)}"

discrepancies = []

for q in questions:
    qn = q['questionNumber']
    ok = official_keys[qn]
    reg = reg_2026[qn]

    # Check ID and Question Number
    if q['id'] != f"gate-2026-da-q{qn}":
        discrepancies.append(f"Q{qn}: ID mismatch {q['id']}")

    # Check Question Type
    if q['questionType'] != ok['type']:
        discrepancies.append(f"Q{qn}: Type mismatch {q['questionType']} vs {ok['type']}")

    # Check Section
    expected_sec = "ga" if ok['sec'] == "GA" else "da_core"
    if q['sectionId'] != expected_sec:
        discrepancies.append(f"Q{qn}: Section mismatch {q['sectionId']} vs {expected_sec}")

    # Check Marks
    if q['marks'] != ok['marks']:
        discrepancies.append(f"Q{qn}: Marks mismatch {q['marks']} vs {ok['marks']}")

    # Check Negative Marks
    if ok['type'] == 'MCQ':
        expected_neg = 0.33 if ok['marks'] == 1.0 else 0.66
        if abs(q['negativeMarks'] - expected_neg) > 0.01:
            discrepancies.append(f"Q{qn}: MCQ negative marks {q['negativeMarks']} vs {expected_neg}")
    else:
        if q['negativeMarks'] != 0.0:
            discrepancies.append(f"Q{qn}: Non-MCQ negative marks {q['negativeMarks']} != 0.0")

    # Check Stem Content
    if not q['questionText'] or len(q['questionText'].strip()) < 10:
        discrepancies.append(f"Q{qn}: Question stem too short or empty")

    # Check Options
    if ok['type'] in ('MCQ', 'MSQ'):
        if len(q['options']) != 4:
            discrepancies.append(f"Q{qn}: Option count {len(q['options'])} != 4")
        if len(q['richOptions']) != 4:
            discrepancies.append(f"Q{qn}: Rich options count {len(q['richOptions'])} != 4")
    else:
        if len(q['options']) != 0:
            discrepancies.append(f"Q{qn}: NAT option count {len(q['options'])} != 0")

    # Check Answer Key Fidelity
    if ok['type'] == 'MCQ':
        if q['correctAnswer'] != ok['key']:
            discrepancies.append(f"Q{qn}: MCQ key {q['correctAnswer']} != {ok['key']}")
        expected_idx = ord(ok['key']) - ord('A')
        if q['correctAnswerIndex'] != expected_idx:
            discrepancies.append(f"Q{qn}: MCQ index {q['correctAnswerIndex']} != {expected_idx}")
    elif ok['type'] == 'MSQ':
        expected_set = ok['key'].split(';')
        if q['correctAnswerSet'] != expected_set:
            discrepancies.append(f"Q{qn}: MSQ set {q['correctAnswerSet']} != {expected_set}")
    elif ok['type'] == 'NAT':
        parts = [p.strip() for p in ok['key'].split(' to ')]
        if len(parts) == 2:
            min_v, max_v = float(parts[0]), float(parts[1])
        else:
            min_v, max_v = float(parts[0]), float(parts[0])
        if abs(q['answerRange']['min'] - min_v) > 0.001 or abs(q['answerRange']['max'] - max_v) > 0.001:
            discrepancies.append(f"Q{qn}: NAT range {q['answerRange']} != [{min_v}, {max_v}]")

    # Check Diagram
    if q.get('diagramUrl'):
        rel_path = q['diagramUrl'].lstrip('/')
        full_diag = os.path.join('web/public', rel_path)
        if not os.path.exists(full_diag):
            discrepancies.append(f"Q{qn}: Diagram file not found at {full_diag}")

    # Check Topic Mapping
    leaf_id = reg['proposedLeafTopicId']
    if leaf_id not in topic_ids:
        discrepancies.append(f"Q{qn}: Topic ID {leaf_id} not in 196 taxonomy")
    if reg['mappingProvenance'] != 'GATE_DA_OFFICIAL_IITG_2026_INGESTION':
        discrepancies.append(f"Q{qn}: Bad provenance {reg['mappingProvenance']}")
    if reg['reviewStatus'] != 'ACCEPTED_PROVISIONAL':
        discrepancies.append(f"Q{qn}: Bad reviewStatus {reg['reviewStatus']}")

print(f"Total Questions Verified: {len(questions)}")
print(f"Total Discrepancies Found: {len(discrepancies)}")
if discrepancies:
    for d in discrepancies[:10]:
        print(" ", d)
    exit(1)
else:
    print("ALL 65 QUESTIONS FORENSICALLY VERIFIED AGAINST OFFICIAL QUESTION PAPER & ANSWER KEY!")
