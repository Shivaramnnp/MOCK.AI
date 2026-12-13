# MOCK.AI — PHASE 8: IMPLEMENTATION AND VERIFICATION PLAN
## Independent Release Verification & Android Migration Certification

- **Date:** November 20, 2026
- **Status:** APPROVED & EXECUTED
- **Lead Auditors:** Principal Software Architect, Senior Android Engineer, Data Integrity Auditor, QA Automation Lead, Production Release Certification Engineer
- **Target Repository:** `/Users/shivarampatel/Desktop/MOCK.AI`
- **Branch:** `main` (commit `d23b173552f788286de22bcfb7f141fbf028fe20`)

---

## 1. Executive Mandate & Role

Following the completion of Phase 7, Phase 8 serves as the definitive, evidence-based release verification audit of the Mock.AI competitive examination platform across both the Web platform and the native Android client. 

This phase is not a documentation exercise or an automated pass-through. Every metric, test assertion, migration step, and classification quality claim from previous phases is subject to independent, adversarial verification against actual source code, on-disk datasets, database schemas, and runtime execution harnesses.

---

## 2. Non-Negotiable Operational Rules & Scope Boundaries

During Phase 8 execution, the following boundaries were strictly enforced:

1. **Zero Data Destruction / Zero Modification of Question Content:**
   - Raw examination papers and source question texts are immutable. No question text, options, explanations, or source IDs were deleted, modified, or overwritten.
2. **Absolute Preservation of Golden Baseline:**
   - `web/src/data/papers/gate/gate-2025-da.json` must remain byte-for-byte identical to `HEAD`. `git diff HEAD` must strictly yield 0 lines.
3. **No Automatic Status Escalation:**
   - Rule-based provisional questions (`RULE_BASED_PROVISIONAL`) must not be automatically promoted to verified status (`STAFF_VERIFIED`). Official verification requires authenticated human expert review.
4. **Zero Weakening of Trust Gates:**
   - No filters, confidence thresholds, quarantine triggers, or access controls may be bypassed or weakened to artificially inflate practice pool counts.
5. **No Production Database Resets / Zero Data Loss in Room:**
   - Room migrations must be strictly additive. No tables may be dropped. All historical student test attempts, bookmarks, offline test history, and question notes must be 100% preserved.
6. **Zero Fabrication of Test Results:**
   - If an external dependency or toolchain component prevents test execution, it must be documented honestly as `BLOCKED`. Fabricating passes or suppressing errors is strictly forbidden.
7. **No Unauthorized Git Mutations / No Premature Deployment:**
   - No `git commit`, `git push`, production deployment, or store release may occur during this audit phase.

---

## 3. Comprehensive Verification Workstreams

The audit encompasses eight exhaustive workstreams, leading to a master release certification:

```mermaid
flowchart TD
    A[Phase 8 Audit Plan] --> B[Workstream A: Android Build & Toolchain Diagnostic]
    A --> C[Workstream B: Room Database Migration 25 to 26]
    A --> D[Workstream C: Cross-Platform Behavioral Parity]
    A --> E[Workstream D: Stratified GATE Accuracy Audit]
    A --> F[Workstream E: Canonical Collision Regression]
    A --> G[Workstream F: Practice Pool & Trust Gates]
    A --> H[Workstream G: Security & Supabase RLS Audit]
    A --> I[Workstream H: Web Platform Regression]
    
    B --> J[Deliverable 10: Final Production Release Certification]
    C --> J
    D --> J
    E --> J
    F --> J
    G --> J
    H --> J
    I --> J
```

### Workstream A: Android Build Environment & Toolchain Diagnostic
- Conduct forensic inspection of the macOS host environment for Java Runtime Environments (`JAVA_HOME`, `/usr/libexec/java_home`, `/Library/Java/JavaVirtualMachines`, Homebrew, system paths).
- Execute Gradle build/test targets (`./gradlew testDebugUnitTest`) and capture exact exit codes and error logs.
- Audit native Kotlin source files for syntax and architectural completeness.
- Document exact remediation steps to unblock local compilation.

### Workstream B: Android Room Migration Forensic Certification (Version 25 -> 26)
- Construct an isolated SQLite fixture simulating a production Android client on schema v25 with existing test attempts, question notes, and bookmarks.
- Execute the exact 14 `ALTER TABLE questions ADD COLUMN ...` statements and 3 index creations specified in `MIGRATION_25_26`.
- Verify schema integrity, column defaults, index creation, foreign key integrity (`ON DELETE CASCADE`), and 100% data preservation.

### Workstream C: Cross-Platform Parity & Trust Boundary Audit
- Audit algorithmic parity between Web TypeScript (`topicPracticeService.ts`) and Android Kotlin (`TopicMetadata.kt`, `UniversalSyllabusMapper.kt`).
- Execute 8 adversarial test scenarios evaluating trust status mapping, provisional inclusion, quarantine exclusion, and empty/corrupt stem handling.

### Workstream D: Independent Stratified GATE Accuracy Evaluation
- Extract an unweighted stratified sample of $N=300$ GATE questions (10 questions $\times$ 30 disciplines).
- Adversarially evaluate section precision, classification fidelity, eligible practice pool precision, and quarantine specificity.
- Calculate Wilson score 95% confidence intervals to evaluate real-world student practice safety.

### Workstream E: Canonical Collision Regression Audit
- Re-evaluate all 16 canonical cross-domain collisions identified in Phase 6 and remediated in Phase 7.
- Verify negative assertions across non-CS disciplines (ME, CE, EE, BT, etc.) and positive assertions in genuine CS papers.

### Workstream F: Practice Pool Accounting & Trust Gate Verification
- Reconcile on-disk classification status (Dimension A) with runtime practice eligibility (Dimension B).
- Validate exact corpus balances across 27,871 questions (22,477 practice eligible, 5,394 quarantined).

### Workstream G: Security, Authorization & Data Integrity Audit
- Audit Supabase Row-Level Security (RLS) policies, database triggers, and RPC verification functions (`verify_question_classification`).
- Certify client tamper resistance and staff audit logging.

### Workstream H: Web Platform Full Regression
- Execute TypeScript typecheck (`npm run typecheck`) and Vitest test suite across all 17 test suites and 357 unit/integration tests.
- Verify zero regression in web application routing, rendering, and mock test generation.

---

## 4. Deliverables Index

The findings of each workstream are documented in the following formal audit reports:

| Deliverable ID | Document Path | Focus Area |
|---|---|---|
| Deliverable 1 | [`docs/PHASE_8_IMPLEMENTATION_AND_VERIFICATION_PLAN.md`](file:///Users/shivarampatel/Desktop/MOCK.AI/docs/PHASE_8_IMPLEMENTATION_AND_VERIFICATION_PLAN.md) | Audit Plan & Methodology |
| Deliverable 2 | [`docs/PHASE_8_ANDROID_BUILD_DIAGNOSTIC.md`](file:///Users/shivarampatel/Desktop/MOCK.AI/docs/PHASE_8_ANDROID_BUILD_DIAGNOSTIC.md) | Host Environment & Build Diagnostic |
| Deliverable 3 | [`docs/PHASE_8_ANDROID_ROOM_MIGRATION_CERTIFICATION.md`](file:///Users/shivarampatel/Desktop/MOCK.AI/docs/PHASE_8_ANDROID_ROOM_MIGRATION_CERTIFICATION.md) | Room Database Migration 25 -> 26 |
| Deliverable 4 | [`docs/PHASE_8_CROSS_PLATFORM_PARITY_CERTIFICATION.md`](file:///Users/shivarampatel/Desktop/MOCK.AI/docs/PHASE_8_CROSS_PLATFORM_PARITY_CERTIFICATION.md) | Web & Android Parity Matrix |
| Deliverable 5 | [`docs/PHASE_8_GATE_CLASSIFICATION_ACCURACY_AUDIT.md`](file:///Users/shivarampatel/Desktop/MOCK.AI/docs/PHASE_8_GATE_CLASSIFICATION_ACCURACY_AUDIT.md) | Stratified GATE Accuracy Audit ($N=300$) |
| Deliverable 6 | [`docs/PHASE_8_CANONICAL_COLLISION_REGRESSION_AUDIT.md`](file:///Users/shivarampatel/Desktop/MOCK.AI/docs/PHASE_8_CANONICAL_COLLISION_REGRESSION_AUDIT.md) | Cross-Domain Collision Verification |
| Deliverable 7 | [`docs/PHASE_8_PRACTICE_POOL_AND_TRUST_CERTIFICATION.md`](file:///Users/shivarampatel/Desktop/MOCK.AI/docs/PHASE_8_PRACTICE_POOL_AND_TRUST_CERTIFICATION.md) | Corpus Accounting & Trust Gates |
| Deliverable 8 | [`docs/PHASE_8_SECURITY_AND_DATA_INTEGRITY_AUDIT.md`](file:///Users/shivarampatel/Desktop/MOCK.AI/docs/PHASE_8_SECURITY_AND_DATA_INTEGRITY_AUDIT.md) | Supabase RLS & Tamper Resistance |
| Deliverable 9 | [`docs/PHASE_8_WEB_REGRESSION_REPORT.md`](file:///Users/shivarampatel/Desktop/MOCK.AI/docs/PHASE_8_WEB_REGRESSION_REPORT.md) | TypeScript & Vitest Test Execution |
| Deliverable 10 | [`docs/PHASE_8_FINAL_RELEASE_CERTIFICATION.md`](file:///Users/shivarampatel/Desktop/MOCK.AI/docs/PHASE_8_FINAL_RELEASE_CERTIFICATION.md) | Master Release Verdict & Go-Live Gates |

---

## 5. Audit Baseline Metrics (Ground Truth)

The independent forensic audit commenced with the following verified physical corpus state:
- **Total Examination Papers:** 313 (107 GATE + 206 SSC CHSL).
- **Total Questions:** 27,871 unique questions.
- **GATE Questions:** 7,561 questions across 30 engineering and science disciplines.
- **SSC CHSL Questions:** 20,310 questions across Tier 1 shifts (2023 & 2024).
- **Git HEAD Invariant:** `web/src/data/papers/gate/gate-2025-da.json` diff vs HEAD = 0 lines.
