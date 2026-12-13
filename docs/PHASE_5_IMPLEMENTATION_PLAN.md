# MOCK.AI — Phase 5 Implementation Plan
## GATE Runtime Integration, Safe Question Hydration & Student Practice Activation

**Document ID:** `docs/PHASE_5_IMPLEMENTATION_PLAN.md`  
**Author:** Principal Software Architect, Examination Domain Specialist & Quality Assurance Engineer  
**Date:** November 20, 2026  
**Status:** APPROVED FOR STAGE-BY-STAGE EXECUTION  

---

## 1. Executive Mission & Baseline Confirmation

Mock.AI is transitioning from Phase 4 Conditional Readiness to full student practice operation across all 30 GATE disciplines and SSC CHSL. The Phase 4 Adversarial Audit uncovered four critical blockers that this Phase 5 implementation will resolve:

1. **GATE Runtime Taxonomy Gap:** Only 11 of 30 GATE disciplines are defined in `GATE_TAXONOMY` in `web/src/services/taxonomy/topicTaxonomy.ts`. The remaining 19 disciplines (`AG`, `AR`, `BM`, `BT`, `CH`, `CY`, `ES`, `EY`, `GE`, `GG`, `IN`, `MA`, `MN`, `MT`, `NM`, `PE`, `PH`, `PI`, `ST`, `TF`, `XE`, `XH`, `XL`) are missing from the student examination interface.
2. **GATE Question Hydration Gap:** 7,496 out of 7,561 GATE questions have `topicMetadata: undefined` on disk. Only `gate-2025-da.json` (65 questions) has metadata on disk.
3. **SSC CHSL Practice Pool Segregation:** SSC CHSL has 18,700 high-confidence provisional questions on disk with 99.13% evaluated accuracy, but zero staff-verified questions. The default practice mode currently returns 0 questions. A clear, honest separation between **Pool A (Verified)** and **Pool B (Automated High Confidence)** is required.
4. **Canonical Concepts Utilization Gap:** The ontology was expanded from 219 to 248 concepts (+29 concepts), but zero questions currently reference these 29 new concept IDs.

### Confirmed Repository Baseline (Pre-Phase 5)

| Metric | Confirmed Value | Verification Method |
|---|---:|---|
| **Total Examination Papers** | 313 | `glob('web/src/data/exams/*.json')` |
| **Total Questions** | 27,871 | Sum of `paper.questions.length` |
| **GATE Papers** | 107 | `gate-*.json` |
| **GATE Questions** | 7,561 | Sum of questions across 107 GATE papers |
| **GATE Questions with Metadata on Disk** | 65 | `gate-2025-da.json` only |
| **GATE Questions Unclassified on Disk** | 7,496 | Questions with `topicMetadata: undefined` |
| **GATE Official Disciplines** | 30 | AE through XL |
| **GATE Disciplines in Runtime Taxonomy** | 11 | `GATE_TAXONOMY` in `topicTaxonomy.ts` |
| **SSC CHSL Papers** | 206 | `ssc-chsl-*.json` |
| **SSC CHSL Questions** | 20,310 | Sum of questions across 206 CHSL papers |
| **SSC CHSL High-Confidence Provisional** | 18,700 | `confidence >= 0.80`, `source: RULE_BASED` |
| **SSC CHSL Review Required** | 1,572 | `status: REVIEW_REQUIRED` (includes 38 OCR blanks) |
| **Master Canonical Concepts** | 248 | `master-canonical-concepts.json` |

---

## 2. Architecture & Design Principles

### The Three-Layer Taxonomy Invariant
```mermaid
flowchart TD
    subgraph Layer1["Layer 1: Master Canonical Concepts"]
        MCC["master-canonical-concepts.json (248 Concepts)\nExam-agnostic: concept_relational_calculus, concept_virtual_memory, etc."]
    end

    subgraph Layer2["Layer 2: Examination Syllabus Hierarchies"]
        Taxonomy["topicTaxonomy.ts & gate-subjects-topics.json\n30 GATE Disciplines + SSC CHSL Tiers 1 & 2\nDiscipline -> Section -> Subject -> Topic -> Subtopic"]
    end

    subgraph Layer3["Layer 3: Question Classification Metadata"]
        Q["CompetitiveQuestion.topicMetadata\nexamId, paperId, disciplineCode, sectionId, subjectId, primaryTopicId, subtopicId, canonicalConceptId, confidence, classificationSource, classificationStatus, provenance"]
    end

    MCC --> Layer2
    Layer2 --> Layer3
```

1. **Never conflate automated classification with staff verification:**
   - Automated script outputs will strictly receive `classificationSource: 'RULE_BASED'` and `classificationStatus: 'PROVISIONAL_RULE'` or `'REVIEW_REQUIRED'`.
   - Never write `classificationSource: 'STAFF'` or `'OFFICIAL'` via automated scripts.
   - Preserve existing verified records (`gate-2025-da.json` 7 verified questions).
2. **Preserve Content Invariance:**
   - Zero stem mutations, zero option modifications, zero answer key changes, zero explanation edits, zero diagram link breaks.
3. **General Aptitude Independence:**
   - Q1–Q10 in all GATE papers are General Aptitude (Verbal, Quantitative, Analytical, Spatial). They must map to `general_aptitude` topics and never be classified under technical engineering subjects.
4. **Discipline Isolation:**
   - Technical questions (Q11–Q65) must strictly resolve against the specific discipline's official syllabus (e.g., Aerospace Engineering questions evaluate against AE sections; Mechanical Engineering against ME sections). No cross-discipline fallback.

---

## 3. Seven Implementation Stages

```mermaid
flowchart LR
    StageA["Stage A:\nBaseline & Plan"] --> StageB["Stage B:\n30-Discipline GATE\nRuntime Registry"]
    StageB --> StageC["Stage C:\nControlled Pilot\n(DA, CS, Pilot Qs)"]
    StageC --> StageD["Stage D:\nSafe Full GATE\nHydration"]
    StageD --> StageE["Stage E:\nCanonical Concept\nReferences"]
    StageE --> StageF["Stage F:\nSSC CHSL Safe\nPool Separation"]
    StageF --> StageG["Stage G:\nDatabase & Platform\nIntegration"]
    StageG --> StageH["Stage H:\nFinal Verification\n& 9 Reports"]
```

### Stage B: Complete 30-Discipline GATE Runtime Taxonomy
- **Files Affected:** `web/src/services/taxonomy/topicTaxonomy.ts`, `web/src/data/topics/gate-subjects-topics.json`.
- **Implementation:**
  1. Define all 30 GATE disciplines as first-class subjects in `GATE_TAXONOMY` (or resolve through discipline-aware runtime lookup `getExamTaxonomy('gate', disciplineCode)`).
  2. Map all 30 discipline codes (`AE`, `AG`, `AR`, `BM`, `BT`, `CE`, `CH`, `CS`, `CY`, `DA`, `EC`, `EE`, `ES`, `EY`, `GE`, `GG`, `IN`, `MA`, `ME`, `MN`, `MT`, `NM`, `PE`, `PH`, `PI`, `ST`, `TF`, `XE`, `XH`, `XL`) to their authoritative syllabus sections and topics from `gate-subjects-topics.json`.
  3. Ensure `general_aptitude` and `engineering_mathematics` remain properly positioned.
  4. Ensure `GATE_DA_TAXONOMY` preserves all 196 reference topics intact.
  5. Add automated Vitest unit tests iterating over all 30 disciplines.

### Stage C: Controlled Classification Pilot
- **Files Affected:** `scripts/execute_gate_hydration.py`, `scripts/mapping_registry.py`.
- **Pilot Dataset:**
  - `gate-2024-da.json` (65 questions)
  - `gate-2025-da.json` (65 questions — regression test: preserve 7 verified)
  - `gate-2025-cs-1.json` (65 questions — CS discipline)
  - 1 paper from each of the other 28 disciplines (28 x 65 questions).
- **Execution:** Dry-run and report generation; validation against ground truth sample before full run.

### Stage D: Safe GATE Question Hydration
- **Files Affected:** All 107 `web/src/data/exams/gate-*.json` files.
- **Rules:**
  - Idempotent execution with `--dry-run`, `--apply`, `--paper`, `--discipline`.
  - Check for existing verified metadata: if `classificationSource in ('OFFICIAL', 'STAFF')`, preserve verbatim.
  - Set `classificationSource: 'RULE_BASED'`. Set status to `PROVISIONAL_RULE` (if confidence $\ge 0.80$) or `REVIEW_REQUIRED` (if $< 0.80$).
  - Never set `STAFF_VERIFIED`.

### Stage E: Canonical Concept References Integration
- **Files Affected:** Classification script and question metadata.
- **Implementation:**
  - Map genuine CS/IT, Engineering, and General Studies questions to the 29 new canonical concepts (`concept_virtual_memory`, `concept_relational_calculus`, `concept_turing_machine`, etc.).
  - Generate comprehensive usage report distinguishing used concepts with question counts and valid unused concepts.

### Stage F: SSC CHSL Safe Practice Activation
- **Files Affected:** `web/src/screens/TopicPracticeScreen.tsx`, `web/src/services/practice/topicPracticeService.ts`.
- **Implementation:**
  - Establish three clear practice pool modes:
    - **Mode 1: Verified Only** (Default for high-stakes certification — 0 for CHSL until staff verification).
    - **Mode 2: Include High-Confidence Automated Practice** (Clearly labeled "AI / Rule-Classified Practice (99.1% evaluated accuracy)" — unlocks 18,700 questions).
    - **Mode 3: Review Required** (Excluded from student practice; available in Staff Review Queue).
  - Update availability badges:
    - `Available for verified practice`
    - `Available for automated practice`
    - `Awaiting staff review`
    - `No questions currently available`

### Stage G: Database & Platform Integration
- **Files Affected:** `supabase/migrations/`, `web/src/services/practice/topicPracticeCloudSync.ts`.
- **Implementation:**
  - Verify sync contracts between on-disk metadata and `public.question_topic_classifications`.
  - Verify RLS and RPC `staff_record_topic_classification` security definer invariants.
  - Document the exact TypeScript/Kotlin Android integration contract.

### Stage H: Independent Final Verification & 9 Reports
- **Implementation:**
  - Run `npm --prefix web run typecheck` and full Vitest suite.
  - Recalculate all corpus numbers.
  - Generate all 9 required deliverable reports in `docs/`.

---

## 4. Deliverables Matrix

| # | Deliverable Document | Target Stage | Key Content |
|---|---|---|---|
| 1 | `docs/PHASE_5_IMPLEMENTATION_PLAN.md` | Stage A | Baseline, architecture, stage-by-stage roadmap, risk controls. |
| 2 | `docs/GATE_RUNTIME_TAXONOMY_INTEGRATION.md` | Stage B | 30-discipline registry, schema, runtime resolution, tests. |
| 3 | `docs/GATE_CLASSIFICATION_PILOT_REPORT.md` | Stage C | Pilot execution on DA, CS, and 28 papers; accuracy eval. |
| 4 | `docs/GATE_QUESTION_HYDRATION_REPORT.md` | Stage D | Full 107-paper hydration results, confidence breakdown, 0 data loss. |
| 5 | `docs/CANONICAL_CONCEPT_USAGE_REPORT.md` | Stage E | 248 concepts audit; question counts for the 29 new concepts; honest unused list. |
| 6 | `docs/SSC_CHSL_PRACTICE_ACTIVATION_REPORT.md` | Stage F | Practice pool separation, student UI copy, eligible question counts. |
| 7 | `docs/PRACTICE_POOL_AND_VERIFICATION_POLICY.md` | Stage F | Governance policy for Verified vs Automated vs Review pools. |
| 8 | `docs/PHASE_5_DATA_INTEGRITY_REPORT.md` | Stage H | Verification of stems, options, keys, diagrams, mathematical KaTeX strings. |
| 9 | `docs/PHASE_5_FINAL_VERIFICATION.md` | Stage H | Final certification sign-off across all 10 success criteria. |
