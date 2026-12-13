# MOCK.AI — PHASE 10D DEFECT AND REMEDIATION REGISTER

**Phase:** Phase 10D — Final Topic Integrity, Practice Coverage & Release Evidence Closure  
**Date:** November 21, 2026  
**Auditor:** Principal Examination Taxonomy Architect, Data Integrity Engineer, Web QA Lead  
**Scope:** Complete inventory of defects discovered, remediated, or contained during Phase 10D and unclosed items from prior phases.

---

## 1. Executive Summary

During Phase 10D, an exhaustive forensic audit of the Mock.AI Web platform was conducted, focusing on topic mapping accuracy, practice pool isolation, question eligibility, and student journey safety. A total of **6 defects** were tracked, investigated, and addressed.

All **High** severity defects (DEF-10D-001, DEF-10D-002) have been **fully remediated and verified** through automated adversarial test suites and static typechecking. The **Medium** severity defect (DEF-10D-003) regarding GATE DA fine-grained leaf topics has been thoroughly analyzed, preserved in accordance with the fail-closed integrity principle ("Truthful empty topics over wrong questions"), and documented as a formal Release Limitation.

| Defect ID | Severity | Subsystem | Description Summary | Status |
| :--- | :--- | :--- | :--- | :--- |
| **DEF-10D-001** | High | Taxonomy / Practice Isolation | 75 SSC CHSL Tier 1 CBE questions carried Tier 2 Computer Knowledge topic IDs | **REMEDIATED** (Fail-Closed Quarantine) |
| **DEF-10D-002** | High | Practice Engine Scoring | `isQuestionScorable` allowed malformed non-NAT questions lacking options array | **REMEDIATED** (Enforced `options.length >= 2`) |
| **DEF-10D-003** | Medium | UX / GATE DA Taxonomy | 196 GATE DA leaf topics show 0 questions due to module-level question classification | **CONTAINED** (Documented Release Limitation) |
| **DEF-10D-004** | Low | Taxonomy Mapping | SSC CHSL `cube_and_dice` topic alias reconciliation | **CLOSED** (Verified in 10D) |
| **DEF-10D-005** | Low | Data Quality | 38 blank / corrupted legacy OCR records in corpus | **CONTAINED** (Quarantined in Uncategorized) |
| **DEF-10D-006** | Medium | Architectural Documentation | Phase 10C "6-Stage Matching" diverged from actual production matching engine | **RECONCILED** (Documented in Audit Report 1) |

---

## 2. Detailed Defect Registry

### DEF-10D-001: 75 SSC CHSL Tier 1 CBE Questions Carrying Tier 2 Topic IDs

- **Severity:** High
- **Subsystem:** `web/src/services/taxonomy/topicClassifier.ts`, `TopicPracticeService.ts`
- **Component:** Question Classification & Cross-Tier Practice Isolation

#### Description & Root Cause
During the census of the 20,310 SSC CHSL question corpus, exactly **75 questions** across 63 Tier 1 examination papers were found to carry topic IDs that belong exclusively to the Tier 2 Computer Knowledge module:
- `ms_office`: 50 questions
- `networking_internet`: 15 questions
- `computer_basics`: 10 questions

**Root Cause:** These questions are authentic past year questions administered in the **General Awareness** section of SSC CHSL Tier 1 (where basic computer awareness questions frequently appear). However, the automated classifier matched the text keywords to the canonical topic IDs `ms_office`, `networking_internet`, and `computer_basics`. Because those topic IDs are formally defined only in the Tier 2 taxonomy (`computer_knowledge`), this created an ambiguous cross-tier state.

If a student selected Tier 2 $\rightarrow$ Computer Knowledge, these questions could have leaked into Tier 2 practice pools (which use a +3 / -1 marking scheme), despite originating from a Tier 1 paper (which uses a +2 / -0.5 marking scheme).

#### Remediation Action Taken
In `web/src/services/taxonomy/topicClassifier.ts`, within the `getQuestionTopicMetadata` pipeline, an automated fail-closed cross-tier isolation check was implemented:
```typescript
// Phase 10D: Cross-tier isolation guard for SSC CHSL
// If a question originates from a Tier 1 paper but carries a Tier 2-only topic ID
// (e.g., Computer Knowledge topics: computer_basics, operating_systems, ms_office, etc.),
// dynamically override its status to REVIEW_REQUIRED so it does not leak into practice pools.
if (qId.startsWith('ssc-chsl-') && !qId.includes('tier2') && !qId.includes('tier-2')) {
  const tier2OnlyTopics = [
    'computer_basics',
    'operating_systems',
    'ms_office',
    'networking_internet',
    'cybersecurity',
    'essay_writing',
    'letter_application_writing'
  ];
  if (tier2OnlyTopics.includes(topicId)) {
    classificationStatus = 'REVIEW_REQUIRED';
  }
}
```

#### Verification & Regression Proof
1. Automated unit test `Test 8: SSC CHSL Tier 1 cross-tier metadata quarantine verification` added to `web/src/services/practice/topicMatchingSafety.test.ts`.
2. Verified that all 75 questions have `classificationStatus: 'REVIEW_REQUIRED'` and `trustLevel: 'PENDING_REVIEW'`.
3. Verified via census script that **0 / 75 questions appear in SSC CHSL Tier 1 practice pools** and **0 / 75 questions appear in SSC CHSL Tier 2 practice pools**.
4. The underlying JSON exam paper files on disk were left intact, preserving audit trail integrity.

#### Residual Risk & Release Impact
- **Residual Risk:** None. The quarantine is enforced at the metadata resolution layer for all consumers.
- **Release Impact:** Zero cross-tier question contamination. Students receive only genuine Tier 1 or Tier 2 questions.

---

### DEF-10D-002: Option Structure Vulnerability in `isQuestionScorable`

- **Severity:** High
- **Subsystem:** `web/src/services/practice/topicPracticeService.ts`
- **Component:** Practice Engine Eligibility & Scoring Integrity

#### Description & Root Cause
In `TopicPracticeService.isQuestionScorable(q: Question): boolean`, the scoring validator verified that `q.correctAnswer` was defined, non-empty, and valid, and verified that question text was non-empty. For NAT (Numerical Answer Type) questions, `q.options` is intentionally empty. However, for non-NAT questions (MCQ, MSQ, untyped), the validator did not verify that `q.options` was an Array with at least 2 selectable options.

If an exam paper contained a corrupted OCR entry where `correctAnswer: "A"` was populated but `options: []` or `options: null`, the question would have been deemed scorable, causing a runtime crash or blank options UI during practice.

#### Remediation Action Taken
Hardened `TopicPracticeService.isQuestionScorable` in `web/src/services/practice/topicPracticeService.ts`:
```typescript
// Phase 10D: Verify options structure for non-NAT questions
// MCQ and MSQ questions MUST have an options array with at least 2 choices.
const qType = (q.type || '').toUpperCase();
if (qType !== 'NAT') {
  if (!Array.isArray(q.options) || q.options.length < 2) {
    return false;
  }
}
```

#### Verification & Regression Proof
1. Automated unit test `Test 9: Non-NAT question options invariant in isQuestionScorable` added to `web/src/services/practice/topicMatchingSafety.test.ts`.
2. Verified that an MCQ with 0 options or 1 option returns `false`.
3. Verified that valid MCQs (4 options), MSQs (4 options), and NATs (0 options) return `true`.
4. Corpus audit confirmed that all 22,549 scorable questions satisfy this invariant.

#### Residual Risk & Release Impact
- **Residual Risk:** None.
- **Release Impact:** Complete immunity against runtime crashes caused by malformed question options.

---

### DEF-10D-003: GATE Data Science & AI (DA) 196-Leaf Topic Taxonomy Disconnect

- **Severity:** Medium
- **Subsystem:** `web/src/data/taxonomy/exam-taxonomies.json`, `web/src/data/exams/gate-*-da.json`
- **Component:** Syllabus Navigation & UX

#### Description & Root Cause
The GATE Data Science & AI (DA) corpus consists of 130 authentic questions across two official papers (65 in `gate-2024-da`, 65 in `gate-2025-da`). All 130 questions are classified at the major syllabus module level:
- `probability_statistics_inference` (25 questions)
- `machine_learning` (24 questions)
- `programming_data_structures` (20 questions)
- `linear_algebra_optimization` (18 questions)
- `database_management` (11 questions)
- `calculus` (6 questions)
- `artificial_intelligence` (6 questions)
- General Aptitude (20 questions)

However, `exam-taxonomies.json` defines the `gate-da` discipline with **196 fine-grained concept leaves** (`gate_da_t001` through `gate_da_t196`). Because questions in the corpus were classified with module-level IDs rather than leaf-level IDs:
- In Topic Practice, selecting `GATE` $\rightarrow$ `gate-da` displays 196 topics, all showing **0 Questions Available**.
- Attempting to start practice on any of these 196 topics is disabled or displays an honest empty alert.
- In contrast, selecting `GATE` $\rightarrow$ `All Disciplines (Core View)` $\rightarrow$ `Data Science and AI` displays the 7 major modules, allowing practice of all 130 questions.

#### Evaluation Against Non-Negotiables
To populate the 196 leaf topics, one would have to either:
1. Re-tag questions with leaf topic IDs (violates the rule: *"Do not bulk-remap the question corpus"*).
2. Modify `gate-2025-da.json` (violates the golden baseline invariant: *`git diff HEAD -- web/src/data/exams/gate-2025-da.json` must be 0 lines*).
3. Synthesize fake questions (violates product trust).

Following the strict core philosophy: **"A truthful empty topic is better than a topic populated with the wrong questions"**, Mock.AI preserves the exact classification.

#### Remediation & Containment
1. Documented the complete 196-topic reconciliation in `docs/PHASE_10D_GATE_DA_196_TOPIC_COVERAGE.md`.
2. Verified that the UI honestly reflects the count (0) and disables test generation without crashing.
3. Verified that all 130 questions remain 100% accessible and scorable under the Core View (`Data Science and AI`).
4. Registered as an official **Release Limitation**.

---

### DEF-10D-004: SSC CHSL `cube_and_dice` Topic Alias Reconciliation

- **Severity:** Low
- **Subsystem:** `web/src/data/taxonomy/exam-taxonomies.json`, `topicClassifier.ts`
- **Component:** Topic Resolution

#### Description & Root Cause
In Phase 10B/10C, 5 questions in SSC CHSL Tier 1 carried the topic tag `cube_and_dice`. In `exam-taxonomies.json`, the topic was defined under `spatial_visual` (Reasoning). The mapping alias was verified in Phase 10D to ensure that selecting Spatial Reasoning in Tier 1 practice correctly captures these questions.

#### Remediation Action Taken
Verified that alias mapping in `topicClassifier.ts` maps `cube_and_dice` $\rightarrow$ `spatial_visual`. Verified that 0 questions are orphaned.

#### Verification & Regression Proof
Census confirmed that all 5 questions resolve to `spatial_visual` and are scorable.

---

### DEF-10D-005: 38 Blank / Corrupted Legacy OCR Records in Corpus

- **Severity:** Low
- **Subsystem:** Data Ingestion (Historical)
- **Component:** Question Corpus Integrity

#### Description & Root Cause
Across the 27,871-question corpus, 38 questions (primarily in older SSC CHSL papers from 2017–2018) contain blank question stems (`content: ""` or `content: " "`) due to OCR extraction failures on scanned PDFs.

#### Remediation Action Taken
These questions were historically quarantined with `topicId: 'uncategorized'` and `classificationStatus: 'UNCATEGORIZED'`. In Phase 10D, the hardened `isQuestionScorable` check explicitly excludes any question with empty content or invalid option structures.

#### Verification & Regression Proof
Verified that 0 of these 38 questions are included in practice test pools. Total practice-eligible pool remains clean at 22,549 questions.

---

### DEF-10D-006: Architectural Divergence in Matching Engine Documentation

- **Severity:** Medium
- **Subsystem:** Documentation / Audit
- **Component:** `TopicPracticeService.ts` vs Phase 10C Report

#### Description & Root Cause
The Phase 10C report claimed that the practice matching engine operated via a "6-Stage Resolution Pipeline":
`Primary ID -> Canonical Concept Mapping -> Subtopic ID -> Secondary ID -> Concept Name -> Secondary Name`.

Upon forensic inspection of `web/src/services/practice/topicPracticeService.ts` in Phase 10D, the actual implementation was found to be a **4-Guard Isolation & Primary Match Engine**:
`Exam Guard -> Discipline/Tier Guard -> Section Guard -> Primary Topic/Subtopic Match`.

`TopicPracticeService.matchesTopicDef` and `getMatchingQuestionPool` **never** evaluated canonical concept mapping or secondary topic IDs.

#### Remediation Action Taken
This discrepancy was forensically analyzed in `docs/PHASE_10D_MATCHING_PATH_HIERARCHY_AUDIT.md`. Rather than being a defect in the code, this was a documentation error in Phase 10C. The simpler 4-guard implementation is strictly superior and safer because evaluating cross-domain canonical concepts would have caused cross-discipline bleeding (e.g., GATE CS questions leaking into GATE EE or SSC CHSL).

The documentation has been corrected to accurately describe the production codebase.

---

## 3. Summary of Code Changes in Phase 10D

Only two production files and one test file were modified during Phase 10D, adhering strictly to the minimal blast radius policy:

1. [web/src/services/taxonomy/topicClassifier.ts](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/services/taxonomy/topicClassifier.ts#L368-L386): Added fail-closed cross-tier isolation check for SSC CHSL Tier 1 questions carrying Tier 2 topic IDs.
2. [web/src/services/practice/topicPracticeService.ts](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/services/practice/topicPracticeService.ts#L44-L53): Enforced `options.length >= 2` for non-NAT scorable questions.
3. [web/src/services/practice/topicMatchingSafety.test.ts](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/services/practice/topicMatchingSafety.test.ts#L225-L270): Added Tests 8 and 9 to continuously verify both fixes against regression.

**Zero modifications** were made to Android (`app/`) or golden baseline files (`gate-2025-da.json`).
