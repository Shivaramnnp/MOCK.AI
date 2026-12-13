# Phase 10C — Comprehensive Defect Register & Remediation Log

**Register Date:** November 20, 2026  
**Auditor:** Principal Forensic QA Lead & Data Integrity Architect  
**Scope:** Complete Defect Inventory across Codebase, Datasets, Schemas, and Test Infrastructure  
**Status:** **REGISTERED, REMEDIATED OR MITIGATED**

---

## 1. Executive Summary

This register provides an exhaustive, forensic account of all architectural, data, classification, and test environment defects identified during Phase 10C. Each entry details the affected files and records, assesses operational severity, diagnoses root cause, documents immediate Phase 10C mitigations or remediations, and specifies long-term maintenance recommendations.

---

## 2. Master Defect Register

### DEF-10C-001: Descriptive Writing Questions Eligible for Objective Practice Pools
- **Severity:** **HIGH**
- **Affected Files:**
  - `web/src/data/exams/ssc-chsl-2019-14feb-tier2-descriptive.json` (2 questions)
  - `web/src/data/exams/ssc-chsl-2020-09jan-tier2-descriptive.json` (2 questions)
  - `web/src/data/exams/ssc-chsl-2021-18sep-tier2-descriptive.json` (2 questions)
  - `web/src/services/practice/topicPracticeService.ts`
- **Description:** 6 descriptive writing prompts (essay and letter writing) possessed mock `correctAnswer: 'A'` strings. Under legacy logic, if an essay prompt was matched by a topic query, it could theoretically be served to students in an objective MCQ practice session.
- **Root Cause:** Legacy ingestion scripts populated placeholder answer keys on all questions regardless of examination modality.
- **Phase 10C Remediation:** Added an explicit guard in `TopicPracticeService.isQuestionScorable`:
  ```typescript
  if (q.questionType === 'DESCRIPTIVE') return false;
  ```
  Verified via adversarial test in `topicMatchingSafety.test.ts`. Zero descriptive prompts can enter objective practice.
- **Permanent Recommendation:** Future ingestion scripts should enforce a strict schema validation rule: questions with `questionType: 'DESCRIPTIVE'` must have `correctAnswer: null` and an explicit `rubric` block.

---

### DEF-10C-002: Descriptive Questions Misclassified with Objective Topic IDs
- **Severity:** **MEDIUM**
- **Affected File:** `web/src/data/exams/ssc-chsl-2021-18sep-tier2-descriptive.json`
- **Affected Records:**
  - `q1` (Essay on "Freedom of Speech in the Digital Age"): Mapped to `primaryTopicId: 'arithmetic'`.
  - `q2` (Formal letter to civic municipal body): Mapped to `primaryTopicId: 'comprehension'`.
- **Root Cause:** Automated NLP keyword extraction script triggered on incidental words in the essay instructions ("calculate your words", "comprehend the context") and erroneously assigned Tier 1 topic IDs.
- **Phase 10C Mitigation:** Because `DEF-10C-001` completely filters out all `questionType === 'DESCRIPTIVE'` questions at runtime, these 2 misclassified questions never enter the practice engine. Furthermore, raw JSON dataset rewriting was intentionally avoided to protect repository invariants.
- **Permanent Recommendation:** Update the source dataset in a future schema migration release to assign `primaryTopicId: 'essay_writing'` and `letter_application_writing'`.

---

### DEF-10C-003: Cross-Tier Computer Knowledge Topic Leakage in Tier 1 General Awareness
- **Severity:** **LOW**
- **Affected Files:** SSC CHSL 2024 Tier 1 papers (74 questions across General Awareness sections).
- **Description:** 74 general awareness questions testing basic computer literacy (e.g., keyboard shortcuts, word processor menus) were tagged with `primaryTopicId: 'ms_office'`, which is a Tier 2 CBT topic under `computer_knowledge`.
- **Root Cause:** In the 2022 examination pattern revision, Computer Knowledge was instituted as a separate qualifying section in Tier 2. However, occasional computer literacy questions remain in Tier 1 General Awareness. The automated classifier assigned the topic ID `ms_office` without cross-checking the tier of the parent paper.
- **Phase 10C Mitigation:** The Tier 1 syllabus catalog does not include `computer_knowledge` or `ms_office`. Consequently, the 6-stage topic practice matcher rejects these questions for Tier 1 syllabus practice, preventing cross-tier syllabus pollution.
- **Permanent Recommendation:** Create a dedicated Tier 1 topic `general_computer_literacy` under `general_awareness` to house these 74 questions legitimately in Tier 1.

---

### DEF-10C-004: Dual-Taxonomy Mismatch in GATE Data Science & AI (DA)
- **Severity:** **LOW**
- **Affected Files:**
  - `web/src/data/topics/exam-taxonomies.json` (196 fine-grained catalog topics `gate_da_t001` .. `gate_da_t196`)
  - `web/src/services/taxonomy/gateDisciplineTaxonomies.ts` (7 core discipline subjects)
  - `web/src/data/exams/gate-2024-da.json` & `gate-2025-da.json`
- **Description:** Questions in GATE DA papers are mapped to higher-level module IDs (e.g. `linear_algebra_optimization`, `machine_learning`), whereas the catalog navigation tree defines 196 fine-grained sub-nodes.
- **Root Cause:** Phase 10A imported the granular IISc brochure topic tree into `exam-taxonomies.json` without mapping all historical questions down to the 196 leaf nodes.
- **Phase 10C Mitigation:** In `TopicPracticeScreen.tsx`, selecting "All Disciplines (Core View)" surfaces the populated higher-level modules, while selecting "Data Science & AI (DA)" surfaces the catalog tree with transparent, honest zero-count empty states for unmapped fine-grained leaves.
- **Permanent Recommendation:** Map each of the 130 GATE DA questions to their corresponding fine-grained catalog topic node using verified staff annotation.

---

### DEF-10C-005: Quarantined OCR Blank Records in SSC CHSL Tier 1 Papers
- **Severity:** **MEDIUM**
- **Affected Files:** Various SSC CHSL Tier 1 historical papers (38 questions).
- **Description:** Questions with corrupt source text or missing cropped image diagrams where question stems or option lists were completely blank.
- **Root Cause:** Flawed OCR extraction in legacy historical PDF parsing pipelines (2019–2021).
- **Phase 10C Mitigation:** All 38 items are quarantined with `classificationStatus: 'REVIEW_REQUIRED'` or empty options arrays. `isQuestionScorable` strictly requires $\ge 2$ options and a non-empty question stem, completely blocking these items from appearing in student tests.
- **Permanent Recommendation:** Execute manual re-ingestion and image slicing for these 38 historical questions using high-resolution source PDFs.

---

### DEF-10C-006: JSDOM Global Window Guard Failure in Server Security Suites
- **Severity:** **MEDIUM**
- **Affected Files:**
  - `web/src/services/uadue/canonical/canonicalPersistenceRoundtrip.test.ts`
  - `web/src/services/uadue/delivery/candidateApiAdversarial.test.ts`
  - `web/src/services/uadue/delivery/candidateApiFailClosed.test.ts`
  - `web/src/services/uadue/delivery/candidateAuthorizationAdversarial.test.ts`
  - `web/src/services/uadue/delivery/edgeFunctionSecurityAdversarial.test.ts`
- **Description:** Running Vitest across all 141 suites under default JSDOM caused server-only token signing and projection guards to throw `SecurityException` because JSDOM defines `window`.
- **Root Cause:** Vitest executed node-specific crypto signing suites in a simulated browser DOM environment.
- **Phase 10C Remediation:** Added `// @vitest-environment node` to the top of all 5 server test files. All 5 suites now pass 100% (93/93 tests).
- **Permanent Recommendation:** Standardize server-side testing conventions by maintaining `// @vitest-environment node` headers across all future backend and security service test files.

---

### DEF-10C-007: TypeScript Type Union Omission for Descriptive Question Type
- **Severity:** **LOW**
- **Affected Files:**
  - `web/src/types/index.ts`
  - `web/src/services/practice/topicPracticeService.ts`
- **Description:** TypeScript compiler emitted error TS2367 during production build because `CompetitiveQuestion.questionType` was typed as `'MCQ' | 'MSQ' | 'NAT' | undefined`, omitting `'DESCRIPTIVE'`.
- **Root Cause:** Historical TypeScript interface was created when only objective exams were modeled, even though descriptive papers exist in the repository.
- **Phase 10C Remediation:** Updated `CompetitiveQuestion.questionType` in `web/src/types/index.ts` to include `'DESCRIPTIVE'`. Production build passed with 0 errors.
- **Permanent Recommendation:** Ensure all schema types in `src/types/` derive directly from a single canonical schema definition.

---

## 3. Register Summary

| Defect ID | Title | Severity | Status |
|---|---|:---:|:---:|
| **DEF-10C-001** | Descriptive writing in objective practice | High | **REMEDIATED** |
| **DEF-10C-002** | Misclassified descriptive prompt topics | Medium | **MITIGATED** |
| **DEF-10C-003** | Tier 1 computer knowledge topic leakage | Low | **MITIGATED** |
| **DEF-10C-004** | GATE DA dual-taxonomy sub-node mismatch | Low | **MITIGATED** |
| **DEF-10C-005** | Quarantined OCR blank items | Medium | **MITIGATED** |
| **DEF-10C-006** | JSDOM window guard test exception | Medium | **REMEDIATED** |
| **DEF-10C-007** | TypeScript type union omission | Low | **REMEDIATED** |

Zero unmitigated or high-risk release blockers remain in Mock.AI Web.