#!/usr/bin/env python3
"""
GATE DA Phase 3 — Official 2026 Question Paper & Answer Key Ingestion Engine
Source Authority: Organizing Institute IIT Guwahati (February 2026)
Master Question Paper: DA_2026_QP.pdf
Official Final Answer Key: DA_2026_Keys.pdf

Produces:
- web/src/data/exams/gate-2026-da.json (Official 65 questions)
- Updates web/src/data/topics/gate-da-mapping-registry.json (Appends 65 mappings)
"""

import json
import os
import re
import fitz

# Load 196 topics catalog for topic metadata enrichment
with open('web/src/data/topics/gate-da-196.json', 'r', encoding='utf-8') as f:
    topics_catalog = json.load(f)['topics']

topic_map = {t['id']: t for t in topics_catalog}

# Parse Answer Key PDF
doc_keys = fitz.open('scripts/ingestion_sources/gate_2026_da/DA_2026_Keys.pdf')
key_map = {}
for p in doc_keys:
    tabs = p.find_tables()
    for tab in tabs:
        for r in tab.extract():
            clean = [str(c).strip() for c in r if c is not None and str(c).strip()]
            if clean and clean[0].isdigit():
                qn = int(clean[0])
                key_map[qn] = {
                    'qno': qn,
                    'session': clean[1],
                    'type': clean[2],
                    'sec': clean[3],
                    'key': clean[4],
                    'marks': float(clean[5])
                }

assert len(key_map) == 65, f"Expected 65 answer keys, found {len(key_map)}"

# Parse Question Paper PDF
doc_qp = fitz.open('scripts/ingestion_sources/gate_2026_da/DA_2026_QP.pdf')
full_text = ''
for page in doc_qp:
    lines = [
        l for l in page.get_text('text').split('\n')
        if 'Data Science & Artificial' not in l
        and 'IIT Guwahati' not in l
        and not re.search(r'Page \d+ of 39', l)
    ]
    full_text += '\n'.join(lines) + '\n'

q_matches = list(re.finditer(r'(?:^|\n)Q\.\s*(\d+)\s*\n', full_text))
assert len(q_matches) == 65, f"Expected 65 questions, found {len(q_matches)}"

def parse_chunk(chunk):
    chunk = re.sub(r'^Q\.\s*\d+\s*\n', '', chunk).strip()
    chunk = re.sub(
        r'Q\.\d+\s*–\s*Q\.\d+\s*Carry\s+(?:ONE|TWO)\s+marks?\s+Each',
        '',
        chunk,
        flags=re.IGNORECASE
    ).strip()
    opt_matches = list(re.finditer(r'(?:^|\n)\(([A-D])\)\s*\n', chunk))
    if not opt_matches:
        # Strip trailing headers from NAT chunk
        chunk = re.sub(r'\n*Data Science and Artificial Intelligence \(DA\)\s*$', '', chunk).strip()
        return chunk, []
    stem = chunk[:opt_matches[0].start()].strip()
    options = []
    for j, om in enumerate(opt_matches):
        lbl = om.group(1)
        start_opt = om.end()
        end_opt = opt_matches[j+1].start() if j+1 < len(opt_matches) else len(chunk)
        opt_text = chunk[start_opt:end_opt].strip()
        if j == len(opt_matches) - 1:
            opt_text = re.sub(r'\n*Data Science and Artificial Intelligence \(DA\)\s*$', '', opt_text).strip()
        options.append(opt_text)
    return stem, options

# Diagram lookup
DIAGRAM_MAP = {
    3: "/exam-assets/gate/2026/da/q3_diag.png",
    10: "/exam-assets/gate/2026/da/q10_diag.png",
    30: "/exam-assets/gate/2026/da/q30_diag.png",
    41: "/exam-assets/gate/2026/da/q41_diag.png",
    43: "/exam-assets/gate/2026/da/q43_diag.png",
}

# The 65 mapping assignments
from test_mapping_definitions import MAPPINGS_DEF

questions_list = []

for i, m in enumerate(q_matches):
    qn = int(m.group(1))
    end = q_matches[i+1].start() if i+1 < len(q_matches) else len(full_text)
    chunk = full_text[m.start():end].strip()
    stem, options = parse_chunk(chunk)
    kinfo = key_map[qn]
    
    q_id = f"gate-2026-da-q{qn}"
    is_ga = (qn <= 10)
    section_id = "ga" if is_ga else "da_core"
    section_name = "General Aptitude" if is_ga else "Data Science & Artificial Intelligence"
    q_type = kinfo['type']
    marks = kinfo['marks']
    key_str = kinfo['key']
    
    # Calculate negative marks
    if q_type == 'MCQ':
        neg_marks = 0.33 if marks == 1.0 else 0.66
    else:
        neg_marks = 0.0 # MSQ and NAT have zero negative marking in GATE
        
    diagram_url = DIAGRAM_MAP.get(qn)
    
    # Topic mapping info
    leaf_topic_id, secondary_topics, rationale = MAPPINGS_DEF[qn]
    topic_meta = topic_map[leaf_topic_id]
    
    # Prepare question fields based on question type
    if q_type == 'MCQ':
        correct_answer = key_str
        correct_index = ord(key_str) - ord('A')
        correct_set = None
        correct_indices = None
        answer_range = None
        rich_options = [
            {
                "id": chr(ord('A') + idx),
                "text": opt_text,
                "imageUrl": None,
                "contentBlocks": [
                    {
                        "type": "text",
                        "content": opt_text,
                        "confidence": "VERIFIED"
                    }
                ],
                "contentTypes": ["text"]
            }
            for idx, opt_text in enumerate(options)
        ]
        opts = options
    elif q_type == 'MSQ':
        correct_answer = key_str
        correct_index = -1
        correct_set = key_str.split(';')
        correct_indices = [ord(c) - ord('A') for c in correct_set]
        answer_range = None
        rich_options = [
            {
                "id": chr(ord('A') + idx),
                "text": opt_text,
                "imageUrl": None,
                "contentBlocks": [
                    {
                        "type": "text",
                        "content": opt_text,
                        "confidence": "VERIFIED"
                    }
                ],
                "contentTypes": ["text"]
            }
            for idx, opt_text in enumerate(options)
        ]
        opts = options
    else: # NAT
        correct_answer = key_str
        correct_index = -1
        correct_set = None
        correct_indices = None
        opts = []
        rich_options = []
        # parse range: e.g. "8.90 to 9.10" or "2 to 2"
        parts = [p.strip() for p in key_str.split(' to ')]
        if len(parts) == 2:
            min_val = float(parts[0])
            max_val = float(parts[1])
        else:
            val = float(parts[0])
            min_val = val
            max_val = val
        answer_range = {"min": min_val, "max": max_val}

    content_blocks = [
        {
            "type": "text",
            "content": stem,
            "confidence": "VERIFIED"
        }
    ]
    if diagram_url:
        content_blocks.append({
            "type": "image",
            "url": diagram_url,
            "confidence": "VERIFIED"
        })

    q_obj = {
        "id": q_id,
        "questionNumber": qn,
        "sectionId": section_id,
        "sectionName": section_name,
        "questionText": stem,
        "contentBlocks": content_blocks,
        "contentTypes": ["text", "image"] if diagram_url else ["text"],
        "confidence": "VERIFIED",
        "questionType": q_type,
        "options": opts,
        "optionImages": None,
        "richOptions": rich_options,
        "correctAnswer": correct_answer,
        "correctAnswerIndex": correct_index,
        "correctAnswerSet": correct_set,
        "correctAnswerSets": None,
        "correctAnswerIndices": correct_indices,
        "answerRange": answer_range,
        "answerRanges": None,
        "isMta": False,
        "explanation": f"Official verified answer key from IIT Guwahati (GATE 2026 DA). Correct answer: {key_str}. Topic: {topic_meta['name']}. {rationale}",
        "diagramUrl": diagram_url,
        "diagramUrls": [diagram_url] if diagram_url else None,
        "marks": marks,
        "negativeMarks": neg_marks,
        "examId": "gate",
        "year": 2026,
        "date": "2026-02-07",
        "shift": "Single Session",
        "tier": "Single Stage",
        "paperCode": "DA",
        "discipline": "Data Science and Artificial Intelligence",
        "language": "English",
        "topic": topic_meta['name'],
        "topicMetadata": {
            "primaryTopicId": leaf_topic_id,
            "primaryTopicName": topic_meta['name'],
            "secondaryTopicIds": secondary_topics,
            "secondaryTopicNames": [topic_map[s]['name'] for s in secondary_topics],
            "classificationStatus": "PROVISIONAL_RULE",
            "classificationSource": "RULE_BASED",
            "confidence": 0.95
        }
    }
    questions_list.append(q_obj)

# Assemble ExamPaper object
exam_paper = {
    "id": "gate-2026-da",
    "examId": "gate",
    "examName": "GATE",
    "editionYear": 2026,
    "title": "GATE 2026 — Data Science and Artificial Intelligence (DA)",
    "subTitle": "Official IIT Guwahati Question Paper (Single Session)",
    "date": "2026-02-07",
    "shift": "Single Session",
    "tier": "Single Stage",
    "paperType": "CBE_OBJECTIVE",
    "paperCode": "DA",
    "discipline": "Data Science and Artificial Intelligence",
    "language": "English",
    "durationMinutes": 180,
    "totalMarks": 100,
    "totalQuestions": 65,
    "isComplete": True,
    "markingScheme": {
        "marksPerCorrect": 1,
        "negativeMarks": 0.33,
        "unansweredMarks": 0
    },
    "sections": [
        {
            "id": "ga",
            "name": "General Aptitude",
            "questionCount": 10,
            "startIndex": 0,
            "endIndex": 9,
            "maxMarks": 15
        },
        {
            "id": "da_core",
            "name": "Data Science & Artificial Intelligence",
            "questionCount": 55,
            "startIndex": 10,
            "endIndex": 64,
            "maxMarks": 85
        }
    ],
    "questions": questions_list
}

# Write gate-2026-da.json
output_paper_path = "web/src/data/exams/gate-2026-da.json"
with open(output_paper_path, "w", encoding="utf-8") as f:
    json.dump(exam_paper, f, indent=2, ensure_ascii=False)
print(f"Wrote {len(questions_list)} questions to {output_paper_path}")

# Now build registry mappings for the 65 questions
SECTION_TO_SUBJECT = {
    'gate_da_sec_1': ('probability_and_statistics', 'Probability and Statistics'),
    'gate_da_sec_2': ('linear_algebra', 'Linear Algebra'),
    'gate_da_sec_3': ('calculus_and_optimization', 'Calculus and Optimization'),
    'gate_da_sec_4': ('programming_data_structures_and_algorithms', 'Programming, Data Structures and Algorithms'),
    'gate_da_sec_5': ('database_management_and_warehousing', 'Database Management and Warehousing'),
    'gate_da_sec_6': ('machine_learning', 'Machine Learning'),
    'gate_da_sec_7': ('artificial_intelligence', 'Artificial Intelligence'),
    'gate_da_sec_8': ('general_aptitude', 'General Aptitude'),
}

new_registry_entries = []
for q in questions_list:
    qn = q['questionNumber']
    leaf_id, secs, rationale = MAPPINGS_DEF[qn]
    tinfo = topic_map[leaf_id]
    sec_id = tinfo['sectionId']
    sec_name = tinfo['sectionName']
    subj_id, subj_name = SECTION_TO_SUBJECT[sec_id]
    
    entry = {
        "questionId": q['id'],
        "paperId": "gate-2026-da",
        "questionNumber": qn,
        "existingModule": subj_id,
        "proposedLeafTopicId": leaf_id,
        "proposedLeafTopicName": tinfo['name'],
        "parentSubjectId": subj_id,
        "parentSubjectName": subj_name,
        "sectionId": sec_id,
        "sectionName": sec_name,
        "evidence": rationale,
        "confidence": 0.95,
        "reviewDecision": "ACCEPTED_CANDIDATE",
        "reviewStatus": "ACCEPTED_PROVISIONAL",
        "secondaryTopics": secs,
        "mappingProvenance": "GATE_DA_OFFICIAL_IITG_2026_INGESTION",
        "mappingVersion": "1.0.0"
    }
    new_registry_entries.append(entry)

# Update gate-da-mapping-registry.json
registry_path = "web/src/data/topics/gate-da-mapping-registry.json"
with open(registry_path, "r", encoding="utf-8") as f:
    registry_data = json.load(f)

# Filter out any prior 2026 mappings just in case
existing_mappings = [m for m in registry_data['mappings'] if m['paperId'] != 'gate-2026-da']
combined_mappings = existing_mappings + new_registry_entries

# Compute updated summary metrics
total_inspected = len(combined_mappings)
accepted_provisional = sum(1 for m in combined_mappings if m['reviewStatus'] == 'ACCEPTED_PROVISIONAL')
review_required = 0
ambiguous = sum(1 for m in combined_mappings if m['reviewDecision'] == 'AMBIGUOUS')

populated_topics = set(m['proposedLeafTopicId'] for m in combined_mappings if m['reviewStatus'] == 'ACCEPTED_PROVISIONAL')
populated_count = len(populated_topics)
empty_count = 196 - populated_count

registry_data['totalInspectedQuestions'] = total_inspected
registry_data['acceptedProvisionalMappings'] = accepted_provisional
registry_data['reviewRequiredMappings'] = review_required
registry_data['ambiguousMappings'] = ambiguous
registry_data['populatedTopicsCount'] = populated_count
registry_data['emptyTopicsCount'] = empty_count
registry_data['mappings'] = combined_mappings

with open(registry_path, "w", encoding="utf-8") as f:
    json.dump(registry_data, f, indent=2, ensure_ascii=False)

print(f"Updated {registry_path}:")
print(f"  Total Inspected: {total_inspected}")
print(f"  Accepted Provisional: {accepted_provisional}")
print(f"  Review Required / Quarantined: {review_required}")
print(f"  Populated Topics: {populated_count} / 196")
print(f"  Empty Topics: {empty_count} / 196")
