# MOCK.AI — PHASE 6 FORENSIC AUDIT REPORT
## Audit A: Final Corpus Integrity, Question Identity & Ground-Truth Invariance

**Audit Date:** November 20, 2026  
**Auditor:** Independent Principal Systems Architect & Forensic QA Auditor  
**Status:** COMPLETE & VERIFIED  
**Deliverable:** `docs/PHASE_6_FINAL_CORPUS_AUDIT.md`

---

## 1. Executive Summary

This forensic audit establishes the empirical baseline of the Mock.AI examination question corpus following the completion of Phase 5 remediation. Every claim regarding file existence, question volume, identifier uniqueness, metadata attachment, and ground-truth preservation has been independently evaluated against disk state.

### Key Audit Findings:
1. **Total Paper Corpus:** Exactly **313 examination papers** on disk across GATE (107 papers) and SSC CHSL (206 papers).
2. **Total Question Corpus:** Exactly **27,871 examination questions** on disk (7,561 GATE questions + 20,310 SSC CHSL questions).
3. **Question ID Uniqueness:** 100.0% collision-free. There are exactly 27,871 distinct question IDs (0 collisions, 0 orphaned records).
4. **On-Disk Metadata Attachment:** Exactly **27,871 / 27,871 questions (100.0%)** contain a fully structured `topicMetadata` object conforming to the universal taxonomy contract.
5. **Question Stem Integrity:**
   - **GATE:** Exactly 1 question has an empty stem (`gate-2023-ce-1-q26`), caused by legacy OCR stem-option collapse. The classifier correctly trapped this defect, assigning `confidence: 0.0`, `status: UNCLASSIFIED`, and review note `"EMPTY_OR_WHITESPACE_STEM"`.
   - **SSC CHSL:** Exactly 606 questions have empty text stems; of these, 568 questions have valid diagram URLs or asset references (image-based reasoning/geometry items), and 38 represent legacy asset capture items pending re-scan.
6. **Ground-Truth Invariance (`gate-2025-da.json`):** Absolute 100.0% byte-level identity against Git HEAD (`git diff HEAD -- web/src/data/exams/gate-2025-da.json` yields 0 lines). The 7 official questions, 51 rule-based verified questions, and 7 DEF-01 quarantined defect questions remain entirely intact without drift.

---

## 2. Git Repository & Working Tree State

The repository state was forensically verified prior to executing audit evaluations:

- **Git Branch:** `main` (synchronized with `origin/main`)
- **Git Commit:** `d23b173552f788286de22bcfb7f141fbf028fe20`
- **Commit Subject:** `feat: phase 3 topic practice remediation, UADUE framework, and Supabase migrations`
- **Working Tree Analysis:**
  - Modified files: 106 files (104 exam JSON files updated during Phase 5 hydration, plus `TopicPracticeScreen.tsx`, `topicPracticeService.ts`, `topicClassifier.ts`, `topicTaxonomy.ts`, `canonicalQuestion.ts`, and `StaffPaperTestingCentre.tsx`).
  - Untracked files: Audit and verification reports (`docs/`), migration script (`supabase/migrations/20261120_universal_taxonomy_tables.sql`), runtime taxonomies (`web/src/data/topics/`, `gateDisciplineTaxonomies.ts`), and asset png files.
  - Zero unstaged deletions or corrupted index states.

---

## 3. Comprehensive Examination Paper Inventory

The entire repository examination dataset resides in `web/src/data/exams/`. The inventory was computed by direct filesystem traversal and JSON deserialization:

### 3.1 Global Corpus Summary

| Examination Family | Total Papers | Total Questions | Average Questions / Paper | Metadata Attached | Unattached Metadata |
|---|---:|---:|---:|---:|---:|
| **GATE** (30 Disciplines) | 107 | 7,561 | 70.66 | 7,561 (100.0%) | 0 (0.0%) |
| **SSC CHSL** (Tier 1 & Tier 2) | 206 | 20,310 | 98.59 | 20,310 (100.0%) | 0 (0.0%) |
| **TOTAL** | **313** | **27,871** | **89.04** | **27,871 (100.0%)** | **0 (0.0%)** |

### 3.2 GATE Examination Breakdown by Year

GATE papers span 3 consecutive academic cycles across 30 engineering and science disciplines:

| Academic Year | Total Papers | Total Questions | Verified Questions | Provisional Questions | Review Required | Unclassified |
|---|---:|---:|---:|---:|---:|---:|
| **2023** | 31 | 2,130 | 0 | 1,027 | 1,102 | 1 |
| **2024** | 38 | 2,674 | 0 | 1,324 | 1,350 | 0 |
| **2025** | 38 | 2,757 | 58 | 1,368 | 1,331 | 0 |
| **GATE TOTAL** | **107** | **7,561** | **58** | **3,719** | **3,776** | **1** |

*Note on 2025 Verified Questions:* The 58 verified questions in GATE 2025 comprise the 7 IIT Roorkee official classifications plus the 51 pre-existing verified rule-based classifications in `gate-2025-da.json`.

### 3.3 SSC CHSL Examination Breakdown by Year

SSC CHSL papers span 7 historical and contemporary testing cycles:

| Examination Cycle | Papers | Questions | Provisional (High Conf >= 0.80) | Review Required (< 0.80) | Quarantine / Unclassified |
|---|---:|---:|---:|---:|---:|
| **2019** | 50 | 5,000 | 4,688 | 302 | 10 |
| **2020** | 36 | 3,600 | 3,342 | 251 | 7 |
| **2021** | 42 | 4,200 | 3,892 | 301 | 7 |
| **2022** | 36 | 3,600 | 3,310 | 282 | 8 |
| **2023** | 30 | 3,000 | 2,698 | 296 | 6 |
| **2024** | 6 | 450 | 412 | 38 | 0 |
| **2025** | 6 | 460 | 358 | 102 | 0 |
| **CHSL TOTAL** | **206** | **20,310** | **18,700** | **1,572** | **38** |

---

## 4. Question Identity & Data Integrity Audit

### 4.1 Question ID Integrity
- **Total Questions Evaluated:** 27,871
- **Unique Question Identifiers:** 27,871
- **Collision Rate:** 0.000%
- **ID Format Consistency:** All GATE questions follow `gate-<year>-<discipline>[-<session>]-q<num>` (e.g., `gate-2025-da-q15`, `gate-2023-ce-1-q26`). All SSC CHSL questions follow `ssc-chsl-<year>-<date>-<shift>-q<num>` or `ssc-chsl-<year>-<date>-<shift>-tier2-q<num>`.

### 4.2 Empty Stem Forensics
A detailed scan for blank or whitespace-only stems was performed across all 27,871 questions:

#### GATE Corpus: Exactly 1 Empty Stem
- **Question ID:** `gate-2023-ce-1-q26`
- **File:** `web/src/data/exams/gate-2023-ce-1.json`
- **Forensic Diagnosis:** During initial raw ingestion from the source PDF, the question text was inadvertently bundled into option `D` (`"E F Structure III: Pin- jointed truss, with hinge support at A and roller at C Which of the following statements is/are TRUE?..."`). The `questionText` field contains `""`.
- **System Defense Verification:** Rather than crashing or silently guessing a topic, `topicClassifier.ts` recognized the empty stem, assigned:
  ```json
  "topicMetadata": {
    "primaryTopicId": "uncategorized",
    "primaryTopicName": "Uncategorized",
    "confidence": 0.0,
    "classificationStatus": "UNCLASSIFIED",
    "classificationSource": "RULE_BASED",
    "reviewNotes": "EMPTY_OR_WHITESPACE_STEM"
  }
  ```
  This proves the classifier's fail-closed design: corrupt or missing stems are quarantined immediately.

#### SSC CHSL Corpus: 606 Empty Stems
- **With Visual Assets:** 568 questions. In these items (e.g., paper folding, pattern completion, geometry), the entire prompt is rendered as a cropped diagram in `diagramUrl` or `questionAssets`.
- **Without Visual Assets:** 38 questions. These represent legacy scanner extraction anomalies and are quarantined with `classificationStatus: REVIEW_REQUIRED` or `UNCLASSIFIED`. None are exposed to student practice.

---

## 5. Ground-Truth Invariance: `gate-2025-da.json` Special Investigation

A primary requirement of Phase 6 is to verify whether `gate-2025-da.json` was altered, overwritten, or degraded during Phase 5 hydration.

### 5.1 Git Differential Analysis
```bash
$ git diff HEAD -- web/src/data/exams/gate-2025-da.json
(Zero lines returned — 100% byte identical to Git HEAD)
```

### 5.2 Question Breakdown in `gate-2025-da.json`
The paper contains exactly 65 questions, partitioned as follows:

| Classification Category | Source | Status | Question Count | Question IDs |
|---|---|---|---:|---|
| **Official Ground Truth** | `OFFICIAL` | `VERIFIED` | 7 | `q15`, `q24`, `q27`, `q44`, `q57`, `q58`, `q65` |
| **Pre-Existing Rule-Based Verified** | `RULE_BASED` | `VERIFIED` | 51 | 51 core questions across DA sections 1–8 |
| **DEF-01 Quarantined Defects** | `RULE_BASED` | `PENDING_REVIEW` | 7 | `q16`, `q32`, `q35`, `q42`, `q49`, `q59`, `q60` |
| **TOTAL** | | | **65** | |

### 5.3 Audit of DEF-01 Quarantined Defects
The 7 defect questions identified in earlier forensic audits remain strictly quarantined with detailed forensic review notes:
1. `gate-2025-da-q16`: Subtopic ambiguity between Discrete Mathematics and Graph Theory. Marked `PENDING_REVIEW`.
2. `gate-2025-da-q32`: Multi-concept overlap across Linear Algebra and Machine Learning. Marked `PENDING_REVIEW`.
3. `gate-2025-da-q35`: Numerical answer range boundary ambiguity. Marked `PENDING_REVIEW`.
4. `gate-2025-da-q42`: Database Normalization vs Relational Algebra overlap. Marked `PENDING_REVIEW`.
5. `gate-2025-da-q49`: Optimization algorithm classification review. Marked `PENDING_REVIEW`.
6. `gate-2025-da-q59`: Deep Learning backpropagation matrix calculus boundary. Marked `PENDING_REVIEW`.
7. `gate-2025-da-q60`: Natural Language Processing attention mechanism vs sequence modeling. Marked `PENDING_REVIEW`.

### 5.4 Conclusion on `gate-2025-da.json`
`gate-2025-da.json` has NOT been overwritten, wiped, or mutated. All 7 official tags, 51 verified tags, and 7 quarantined tags are preserved with byte-for-byte fidelity.

---

## 6. Audit A Verdict

**VERDICT: PASSED (100% CORPUS INTEGRITY)**

The question corpus is intact, unique, completely tagged with Layer 2 metadata, and free of accidental data regressions. All 313 papers and 27,871 questions are accounted for with mathematical certainty.
