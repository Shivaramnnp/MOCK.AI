# MOCK.AI — PHASE 7 IMPLEMENTATION PLAN
## Release Readiness, Classification Accuracy & Android Universal Taxonomy v3 Migration

**Document Version:** 1.0.0  
**Date:** November 20, 2026  
**Author:** Principal Software Architect, Senior Data Architect & Quality Assurance Lead  
**Status:** APPROVED FOR EXECUTION  
**Deliverable Path:** `docs/PHASE_7_IMPLEMENTATION_PLAN.md`

---

## 1. Executive Summary & Mandate

Phase 6 concluded with a conditional production certification: the web platform (`mock-ai-web`) and Supabase database are production-ready, but critical gaps remain:
1. Classification accounting figures in previous reports require formal mathematical reconciliation across mutually exclusive dimensions.
2. GATE topic classification precision has residual error cases across engineering mathematics, verbal aptitude confidence thresholds, and cross-cutting engineering terms.
3. Automated Layer 1 canonical concept classifiers exhibited keyword collisions across disciplines (e.g. CFL bulbs in Architecture matching Context-Free Languages in CS).
4. The native Android application in `./app` currently operates on the legacy v2.0 taxonomy and requires migration to the Universal Taxonomy v3 architecture with zero data loss for existing users.

Phase 7 systematically closes these gaps across 8 sequential execution stages without requiring architectural redesign or breaking existing user data.

---

## 2. Mandatory Baseline Metrics

All Phase 7 actions are anchored to the forensically audited disk baseline:

| Metric | Ground Truth Value | Verification Method |
|---|---:|---|
| Total Examination Papers | **313** | Filesystem scan of `web/src/data/exams/` |
| Total Question Corpus | **27,871** | Deserialized JSON question items |
| GATE Examination Papers | **107** | 30 disciplines across 2023, 2024, 2025 |
| GATE Question Corpus | **7,561** | Deserialized GATE question items |
| SSC CHSL Examination Papers | **206** | Tier 1 & Tier 2 across 2019–2025 |
| SSC CHSL Question Corpus | **20,310** | Deserialized CHSL question items |
| Question ID Uniqueness | **100.0%** | Exactly 27,871 unique IDs (0 duplicates) |
| Metadata Attachment | **100.0%** | 27,871 / 27,871 have `topicMetadata` |
| `gate-2025-da.json` Diff vs HEAD | **0 lines** | `git diff HEAD -- web/src/data/exams/gate-2025-da.json` |

---

## 3. Seven Core Priorities & Remediation Strategies

### Priority 1: Classification Accounting Reconciliation
- **Objective:** Reconcile reporting terminology with exact on-disk states.
- **Root Cause of Confusion:** Prior reports blended file-level `classificationStatus` with runtime `trustLevel` and combined practice pools.
- **Strategy:** Establish two orthogonal reporting dimensions:
  1. *Dimension A: File-Level Mutually Exclusive Status* (`VERIFIED` vs `PROVISIONAL_RULE` vs `REVIEW_REQUIRED` vs `PENDING_REVIEW` vs `UNCLASSIFIED`).
  2. *Dimension B: Runtime Student Practice Trust & Eligibility* (`STAFF_VERIFIED` vs `RULE_BASED_PROVISIONAL` vs `QUARANTINED`).
- **Deliverable:** `docs/PHASE_7_CLASSIFICATION_ACCOUNTING_RECONCILIATION.md`.

### Priority 2: Improve GATE Classification Accuracy
- **Objective:** Eliminate recurring classification errors identified in the Phase 6 stratified evaluation (292 / 300 correct, 8 errors).
- **Strategy:**
  1. Fix Engineering Mathematics routing: Map matrix/determinant/eigenvalue items to `linear_algebra` and calculus/limits/derivatives to `calculus` with confidence >= 0.85 rather than generic `<disc>_engineering_mathematics` at 0.50.
  2. Calibrate General Aptitude Verbal scoring: Set analogy, grammar, and sentence completion in Q1–Q10 to confidence >= 0.80 so standard English questions enter the practice pool.
  3. Validate against a 30-discipline regression suite, measuring precision, recall, and F1 before and after.
- **Deliverable:** `docs/PHASE_7_GATE_ACCURACY_REMEDIATION.md`.

### Priority 3: Canonical Concept Collision Remediation
- **Objective:** Eliminate cross-domain false positives in Layer 1 canonical concept matching.
- **Strategy:**
  1. Implement *Discipline Negative Gating* in `scripts/gate_mapping_registry.py` and `topicClassifier.ts` so CS-specific concepts (e.g. `concept_context_free_languages`, `concept_intermediate_code`, `concept_cpu_scheduling`) only match CS, DA, EC, EE, and IN papers.
  2. Strengthen keyword patterns: replace bare `\bcfl\b` with context assertions (`context-free`, `pushdown`, `chomsky`); replace bare `\btriple\b` with `three-address code` or `intermediate representation`; replace bare `\bpcp\b` with Post Correspondence Problem context to avoid geophysics PcP seismic waves.
  3. Cleanse the 16 identified cross-discipline anomaly records in the JSON corpus.
- **Deliverable:** `docs/PHASE_7_CANONICAL_COLLISION_REMEDIATION.md`.

### Priority 4: Android Universal Taxonomy v3 Migration
- **Objective:** Upgrade the Android application in `./app` from legacy v2.0 (`SyllabusMapper.kt`) to Universal Taxonomy v3.
- **Strategy:**
  1. Define Kotlin data contracts: `TopicMetadata`, `ClassificationStatus`, `ClassificationSource`, `ClassificationTrustLevel`.
  2. Implement Room Database Migration `MIGRATION_25_26` in `AppDatabase.kt` bumping DB version from 25 to 26, adding columns to `QuestionEntity` without dropping tables or wiping user progress.
  3. Update `Question.kt` model and implement `UniversalSyllabusMapper.kt`.
  4. Ensure offline persistence and sync idempotency.
- **Deliverables:** `docs/PHASE_7_ANDROID_V3_ARCHITECTURE.md` and `docs/PHASE_7_ANDROID_ROOM_MIGRATION.md`.

### Priority 5: SSC CHSL Release Validation
- **Objective:** Validate the 20,310 question SSC CHSL corpus across Tier 1 (4 sections) and Tier 2 (5 modules).
- **Strategy:** Confirm zero verified leak, verify that 18,700 provisional questions display provisional badges, and establish a staff review prioritization plan for high-traffic topics.
- **Deliverable:** `docs/PHASE_7_SSC_CHSL_RELEASE_VALIDATION.md`.

### Priority 6: Cross-Platform Parity
- **Objective:** Guarantee identical topic IDs, syllabus hierarchies, and practice eligibility rules across Web and Android.
- **Deliverable:** `docs/PHASE_7_CROSS_PLATFORM_PARITY.md`.

### Priority 7: Security & Regression Protection
- **Objective:** Verify TypeScript type safety, RLS policies, Vitest test suites, and audit logs.
- **Deliverables:** `docs/PHASE_7_REGRESSION_TEST_REPORT.md` and `docs/PHASE_7_FINAL_RELEASE_READINESS.md`.

---

## 4. Stage-by-Stage Execution Sequence

```
[Stage A: Baseline & Accounting Reconciliation]
       │
       ▼
[Stage B: GATE Accuracy Analysis & Targeted Corrections]
       │
       ▼
[Stage C: Canonical Concept Collision Remediation]
       │
       ▼
[Stage D: Android v3 Data Models & Architecture]
       │
       ▼
[Stage E: Android Room Database Migration (25 -> 26)]
       │
       ▼
[Stage F: SSC CHSL Practice & Tier Validation]
       │
       ▼
[Stage G: Cross-Platform Parity Verification]
       │
       ▼
[Stage H: Full Test Execution & Release Readiness Verdict]
```

---

## 5. Strict Constraints & Non-Negotiable Guards

- **NO Bulk Overwrites:** Targeted, surgical updates only.
- **NO Answer Key Alterations:** Question answers, options, and explanations must not be touched.
- **NO Automated Escalation:** Automated rule classifications must never be marked `STAFF` or `OFFICIAL`.
- **NO Database Resets:** Android Room migration must preserve 100% of existing historical tests, attempts, and bookmarks.
- **NO Remote Pushes:** All work remains strictly local.

Plan approved. Proceeding immediately to Stage A.
