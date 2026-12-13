# Phase 10G — Baseline and Change Audit Report

**Phase:** 10G (Hosted Security Verification Closure, Final Regression & Production Readiness Audit)  
**Role:** Principal Web Architect, Supabase Security Engineer, QA Release Manager  
**Baseline:** Phase 10F Final State  
**Execution Timestamp:** 2026-11-21  
**Status:** Certified

---

## 1. Baseline Repository State & Governance Invariants

Prior to executing any modifications, an independent forensic inspection of the repository was recorded.

* **Git Branch:** `main`
* **Git HEAD Commit:** `d23b173552f788286de22bcfb7f141fbf028fe20`
* **Android Directory (`./app`):** Strictly untouched and uninspected. `find app/ -type f -mmin -180` verified 0 modified files during Phases 10F and 10G.
* **Source Examination Papers (Golden Invariants):**
  * `web/src/data/exams/gate-2024-da.json`:
    * SHA-256: `f499ce35f6d9538f059297ef21767dda5803c750ca72e0715c24afd0d9930c7a`
    * `git diff HEAD`: 0 lines changed (byte-for-byte identical)
  * `web/src/data/exams/gate-2025-da.json`:
    * SHA-256: `546e538ffd35294357dae02c4f74d3c9a593f1245c151e1e559c491dc3393e99`
    * `git diff HEAD`: 0 lines changed (byte-for-byte identical)
* **Synthetic Questions Created:** Strictly 0.
* **Provisional Mappings Promoted:** Strictly 0 (Platform-wide staff-verified question count remains invariant at 7).
* **Git Commits / Pushes:** Strictly 0 commits, 0 pushes.

---

## 2. Phase 10F Baseline Reports Audit

All 10 required Phase 10F deliverables were verified to exist in `docs/`:

1. [PHASE_10F_MAPPING_REGISTRY_RUNTIME_INTEGRATION.md](file:///Users/shivarampatel/Desktop/MOCK.AI/docs/PHASE_10F_MAPPING_REGISTRY_RUNTIME_INTEGRATION.md)
2. [PHASE_10F_129_MAPPING_INTEGRITY_AUDIT.md](file:///Users/shivarampatel/Desktop/MOCK.AI/docs/PHASE_10F_129_MAPPING_INTEGRITY_AUDIT.md)
3. [PHASE_10F_GATE_DA_196_TOPIC_RUNTIME_COVERAGE.md](file:///Users/shivarampatel/Desktop/MOCK.AI/docs/PHASE_10F_GATE_DA_196_TOPIC_RUNTIME_COVERAGE.md)
4. [PHASE_10F_TOPIC_COUNT_AND_GENERATION_RECONCILIATION.md](file:///Users/shivarampatel/Desktop/MOCK.AI/docs/PHASE_10F_TOPIC_COUNT_AND_GENERATION_RECONCILIATION.md)
5. [PHASE_10F_CORE_VIEW_BACKWARD_COMPATIBILITY.md](file:///Users/shivarampatel/Desktop/MOCK.AI/docs/PHASE_10F_CORE_VIEW_BACKWARD_COMPATIBILITY.md)
6. [PHASE_10F_HOSTED_STAGING_SECURITY_TEST_INVESTIGATION.md](file:///Users/shivarampatel/Desktop/MOCK.AI/docs/PHASE_10F_HOSTED_STAGING_SECURITY_TEST_INVESTIGATION.md)
7. [PHASE_10F_FULL_WEB_REGRESSION_RESULTS.md](file:///Users/shivarampatel/Desktop/MOCK.AI/docs/PHASE_10F_FULL_WEB_REGRESSION_RESULTS.md)
8. [PHASE_10F_GIT_AND_DATA_INVARIANT_AUDIT.md](file:///Users/shivarampatel/Desktop/MOCK.AI/docs/PHASE_10F_GIT_AND_DATA_INVARIANT_AUDIT.md)
9. [PHASE_10F_FINAL_RELEASE_DECISION.md](file:///Users/shivarampatel/Desktop/MOCK.AI/docs/PHASE_10F_FINAL_RELEASE_DECISION.md)
10. [PHASE_10F_BROWSER_STUDENT_JOURNEY_EVIDENCE.md](file:///Users/shivarampatel/Desktop/MOCK.AI/docs/PHASE_10F_BROWSER_STUDENT_JOURNEY_EVIDENCE.md)

---

## 3. Targeted Changes Introduced in Phase 10G

To resolve the hosted staging security blocker, establish clean script segregation, and eliminate timeout vulnerability under cloud network latency, the following minimal, strictly scoped modifications were applied:

### A. Dedicated Test Script Segregation (`web/package.json`)
Added dedicated npm scripts to provide transparent, machine-readable separation between local regression and cloud staging security verification:
* `"test:local": "vitest run --exclude '**/hostedStagingSecurityVerification.test.ts'"`
* `"test:staging": "vitest run src/services/uadue/delivery/hostedStagingSecurityVerification.test.ts"`
* `"test": "vitest run"` remains available for full-suite runs.

### B. Hosted Staging Security Runner Hardening (`hostedStagingSecurityVerification.test.ts`)
* Added pre-execution credential guard: If `STAGING_DB_PASSWORD` or `STAGING_ANON_KEY` is missing, the test immediately fails closed with `BLOCKED — REQUIRED STAGING CONFIGURATION MISSING`, preventing silent passes or ambiguous empty-password errors.
* Added support for `SUPABASE_STAGING_DB_HOST` and `SUPABASE_STAGING_DB_PORT` from environment configuration or `.env.staging.secrets`, while maintaining backward-compatible default `db.${STAGING_PROJECT_REF}.supabase.co` on port `5432`.
* Added `{ timeout: 30000 }` to parallel concurrency test (Test 9) and full exam lifecycle test (Test 11) to eliminate latency flakiness against cloud endpoints.
* **Preserved all 11 security assertions intact** with zero deletions, zero mocking, and zero assertion weakening.
