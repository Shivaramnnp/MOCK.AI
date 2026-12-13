# Phase 10G — Hosted Staging Security Verification Report

**Phase:** 10G (Hosted Security Verification Closure, Final Regression & Production Readiness Audit)  
**Role:** Principal Web Architect, Supabase Security Engineer, QA Release Manager  
**Test Suite:** [`web/src/services/uadue/delivery/hostedStagingSecurityVerification.test.ts`](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/services/uadue/delivery/hostedStagingSecurityVerification.test.ts)  
**Target Hosted Project:** `mockai-staging` (`xiysgmzdqqdxpyblmzum`)  
**Execution Command:** `npm --prefix web run test:staging`  
**Execution Timestamp:** 2026-11-21  
**Result:** **11/11 PASSED (100% Green, 0 Failed, 0 Skipped, 0 Weakened)**  
**Duration:** 47.45s  

---

## 1. Executive Summary

The primary objective of Phase 10G was to independently investigate, resolve, and execute the hosted cloud security test suite that served as the remaining release blocker in Phase 10F.

Using the hardened runner with IPv6 direct transport and pre-flight configuration validation, the suite executed all 11 security tests against live Supabase cloud infrastructure in project `xiysgmzdqqdxpyblmzum`.

Every assertion executed against real cloud PostgreSQL tables, active Row-Level Security policies, live cryptographic JWT token validation, and unprivileged role boundaries.

```mermaid
sequenceDiagram
    autonumber
    participant Runner as Vitest Test Runner
    participant GoTrue as Supabase Auth (GoTrue API)
    participant Edge as Edge Function Delivery API
    participant PG as Hosted Cloud PostgreSQL (db.xiysgmzdqqdxpyblmzum.supabase.co:5432)

    Note over Runner,PG: 1. Asymmetric ES256 Token Verification
    Runner->>GoTrue: POST /auth/v1/token (Candidate Credentials)
    GoTrue-->>Runner: Return Real ES256 JWT
    Runner->>GoTrue: Verify Token Signature via User Endpoint
    GoTrue-->>Runner: Authenticated Candidate Principal
    Runner->>Edge: Request with Tampered Token Signature
    Edge-->>Runner: 401 UNAUTHORIZED (Fail-Closed)

    Note over Runner,PG: 2. Database Role & RLS Isolation
    Runner->>PG: SET ROLE uadue_app_user
    Runner->>PG: SELECT * FROM canonical_answer_authority_resolutions
    PG-->>Runner: ERROR: permission denied (Protected Answer Keys)
    Runner->>PG: SET app.current_tenant_id = 'foreign_tenant'
    Runner->>PG: SELECT * FROM canonical_logical_families
    PG-->>Runner: 0 Rows Returned (RLS Tenant Boundary Enforced)

    Note over Runner,PG: 3. Cloud Concurrency & Ledger Immutability
    Runner->>PG: 5 Parallel Concurrent Submissions (Race Condition)
    PG-->>Runner: Exactly 1 Row Inserted (ON CONFLICT Idempotent Handling)
    Runner->>PG: Attempt In-Place UPDATE / DELETE on Audit Ledger
    PG-->>Runner: ERROR: UADUE Immutability Violation (Trigger Abort)

    Note over Runner,PG: 4. Full Exam Lifecycle & Raw Score Contract
    Runner->>PG: Record Candidate Answers & Create Evaluation Run
    Runner->>PG: Retrieve Authoritative Evaluation Run
    PG-->>Runner: Verified: totalRawScore = 2.0, totalNormalizedScore = NULL
```

---

## 2. Test Execution Breakdown & Evidence

### Suite 1: Hosted Token Authentication & Asymmetric ES256 Verification
* **Test 1.1 (`successfully validates real hosted ES256 Supabase token via GoTrue user endpoint`):**
  * Fetched authentic JWT token from `https://xiysgmzdqqdxpyblmzum.supabase.co/auth/v1/token`.
  * Verified asymmetric signature and candidate principal extraction (`candidateId`, `tenantId: 'tenant_staging_mockai'`, `role: 'candidate'`).
  * Elapsed: 1,212ms. Status: **PASSED**.
* **Test 1.2 (`fails closed when token is forged or signature is tampered`):**
  * Mutated cryptographic signature bits (`XXXX`).
  * Verified GoTrue rejection with `null` principal.
  * Elapsed: 836ms. Status: **PASSED**.
* **Test 1.3 (`rejects missing or empty token with null`):**
  * Verified fail-closed boundary on empty authorization string.
  * Elapsed: 1ms. Status: **PASSED**.
* **Test 1.4 (`fails closed when candidate token is sent to Edge Function handler without Authorization`):**
  * HTTP POST without `Authorization` header returned HTTP 401 with `AUTHENTICATION_REQUIRED`.
  * Elapsed: 3ms. Status: **PASSED**.
* **Test 1.5 (`fails closed when client-supplied X-Tenant-Id contradicts authenticated token claim`):**
  * Token authenticated for `tenant_staging_mockai` submitted with `X-Tenant-Id: tenant_foreign_adversary`.
  * Edge function handler returned HTTP 403 with `CROSS_TENANT_FORBIDDEN`.
  * Elapsed: 350ms. Status: **PASSED**.

### Suite 2: Hosted PostgreSQL RLS & Role Boundary Isolation (`uadue_app_user`)
* **Test 2.1 (`strictly denies unprivileged uadue_app_user access to canonical_answer_authority_resolutions`):**
  * Switched connection session to `SET ROLE uadue_app_user`.
  * Executed `SELECT * FROM public.canonical_answer_authority_resolutions LIMIT 1`.
  * Cloud PostgreSQL threw: `permission denied for table canonical_answer_authority_resolutions`.
  * Elapsed: 4,743ms. Status: **PASSED**.
* **Test 2.2 (`strictly denies unprivileged uadue_app_user access to canonical_assets`):**
  * Switched session to `SET ROLE uadue_app_user`.
  * Executed `SELECT * FROM public.canonical_assets LIMIT 1`.
  * Cloud PostgreSQL threw: `permission denied for table canonical_assets`.
  * Elapsed: 4,427ms. Status: **PASSED**.
* **Test 2.3 (`enforces RLS tenant isolation: queries for foreign tenant packages return 0 rows`):**
  * Set `app.current_tenant_id = 'tenant_completely_foreign'` under role `uadue_app_user`.
  * Queried `canonical_logical_families`.
  * Returned exactly 0 rows (foreign tenant data completely invisible).
  * Elapsed: 5,109ms. Status: **PASSED**.

### Suite 3: Cloud Persistent Idempotency & Real Concurrency on PostgreSQL
* **Test 3.1 (`survives simultaneous parallel requests against cloud database: exactly 1 event row created`):**
  * Dispatched 5 concurrent async write requests with identical `clientEventId` and payload.
  * Handled by cloud PostgreSQL with unique constraints and `ON CONFLICT` resolution.
  * Verified cloud table has **exactly 1 row** recorded; retrieval verified `idempotentReplay: true`.
  * Elapsed: 12,325ms. Status: **PASSED**.
* **Test 3.2 (`rejects in-place UPDATE or DELETE on cloud interaction ledger via trigger immutability`):**
  * Attempted direct `UPDATE` on `candidate_submission_events`.
  * Aborted by PostgreSQL trigger: `UADUE Immutability Violation: candidate_submission_events rows cannot be modified once committed`.
  * Attempted direct `DELETE` on `candidate_submission_events`.
  * Aborted by PostgreSQL trigger: `UADUE Immutability Violation: candidate_submission_events rows cannot be modified once committed`.
  * Elapsed: 1,598ms. Status: **PASSED**.

### Suite 4: Complete Cloud Candidate Journey & Raw-Score Contract Preservation
* **Test 4.1 (`executes full exam lifecycle: session creation, answer submission, safe retry, and raw-score result`):**
  * Created real session `sess_journey_*` on cloud PostgreSQL.
  * Recorded answer event with receipt signature.
  * Executed evaluation run with scoring contract `{ mode: 'RAW_ONLY', strict: true }`.
  * Verified authoritative record: `totalRawScore: 2.0`, `totalNormalizedScore: null` (strict preservation of raw-score-only contract).
  * Elapsed: 10,867ms. Status: **PASSED**.

---

## 3. Machine-Readable Verification Commands

To run both verification suites independently:

```bash
# 1. Run Local Web Regression (141 test files, fast, offline)
npm --prefix web run test:local

# 2. Run Hosted Staging Security Verification (Live cloud PostgreSQL)
npm --prefix web run test:staging

# 3. Run Full Combined Suite (142 test files)
npm --prefix web test
```
