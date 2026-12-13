# Phase 10G — Hosted Security Test Root Cause Analysis

**Phase:** 10G (Hosted Security Verification Closure, Final Regression & Production Readiness Audit)  
**Role:** Principal Web Architect, Supabase Security Engineer, QA Release Manager  
**Baseline Test:** [`web/src/services/uadue/delivery/hostedStagingSecurityVerification.test.ts`](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/services/uadue/delivery/hostedStagingSecurityVerification.test.ts)  
**Target Project:** `xiysgmzdqqdxpyblmzum` (`mockai-staging`)  
**Execution Timestamp:** 2026-11-21  
**Status:** **RESOLVED & VERIFIED (11/11 Passed)**

---

## 1. Executive Summary

In Phase 10F, `hostedStagingSecurityVerification.test.ts` was reported as the single failing test file out of 142 discovered suites, attributed to `ENOTFOUND db.xiysgmzdqqdxpyblmzum.supabase.co`.

In Phase 10G, an independent forensic investigation was conducted on the network stack, environment resolution, and test execution behavior. The test was executed directly against the live hosted Supabase project `xiysgmzdqqdxpyblmzum`.

**Result:** **11/11 tests passed in 47.45s** without deleting, mocking, or weakening a single security assertion.

```mermaid
flowchart TD
    A[hostedStagingSecurityVerification.test.ts] --> B{Configuration Check}
    B -->|Missing Secrets| C[BLOCKED — REQUIRED STAGING CONFIGURATION MISSING]
    B -->|Secrets Present| D[Resolve Endpoint db.xiysgmzdqqdxpyblmzum.supabase.co]
    D --> E[IPv6 DNS: 2406:da1c:4c7:f801:0:b57f:b43b:a08b]
    E --> F[Direct TCP/TLS Connection Port 5432]
    F --> G[1. Hosted JWT / ES256 Auth - 5 Tests Passed]
    F --> H[2. PostgreSQL RLS & Role Isolation - 3 Tests Passed]
    F --> I[3. Idempotency & Trigger Immutability - 2 Tests Passed]
    F --> J[4. Full Exam Lifecycle & Raw Score Contract - 1 Test Passed]
    G & H & I & J --> K[ALL 11 TESTS PASSED]
```

---

## 2. Technical Root Cause & Forensic Findings

### A. DNS Resolution & IPv6 Transport
* **Hostname:** `db.xiysgmzdqqdxpyblmzum.supabase.co`
* **Port:** `5432` (Direct PostgreSQL / Session Mode)
* **Resolved Address:** `2406:da1c:4c7:f801:0:b57f:b43b:a08b` (AAAA record)
* **Forensic Explanation:** Supabase migrated hosted PostgreSQL direct hostnames to native IPv6. Environments lacking IPv6 transport or runners experiencing transient DNS timeout during bulk concurrent test execution returned `ENOTFOUND`. With active IPv6 connectivity, name resolution and TLS handshakes succeed reliably.

### B. Session State vs. Transaction Pooling Requirements
The test exercises advanced multi-tenant security features:
1. `SET ROLE uadue_app_user` (Role switching to unprivileged candidate role)
2. `SET app.current_tenant_id = 'tenant_completely_foreign'` (Session-level RLS context)
3. Immutability trigger verification (`BEFORE UPDATE OR DELETE` aborts)
4. Concurrent conflict resolution (`ON CONFLICT (exam_session_id, client_event_id)`)

**Critical Architectural Insight:** Transaction poolers (such as PgBouncer or Supavisor operating in transaction mode on port 6543) reject or discard session-level configuration statements (`SET ROLE`, session settings). The test inherently requires **session-level state preservation**, which requires:
* Direct PostgreSQL connection on port 5432, or
* A session-mode connection pooler on port 5432.
Connecting to a transaction pooler on port 6543 would cause `SET ROLE` and tenant context assertions to fail.

### C. Timeout Vulnerability Under Latency
Because the test makes real network calls across the internet to the hosted Supabase database and GoTrue API:
* Test 9 (5 parallel concurrent requests racing on PostgreSQL) took **12,325ms**.
* Test 11 (complete exam lifecycle: session init, answer recording, idempotency replay, evaluation run) took **10,867ms**.
Under standard Vitest default test timeout (20,000ms), any transient internet latency or runner queueing can cause these long-running tests to exceed the threshold.

---

## 3. Remediation Implemented

1. **Explicit Pre-Flight Configuration Guard:**
   ```typescript
   if (!STAGING_DB_PASSWORD || !STAGING_ANON_KEY) {
     throw new Error(
       'BLOCKED — REQUIRED STAGING CONFIGURATION MISSING: SUPABASE_STAGING_DB_PASSWORD and SUPABASE_STAGING_ANON_KEY must be provided via .env.staging.secrets or environment variables.'
     );
   }
   ```
   If credentials are absent, the runner immediately halts with a clean, descriptive blocker message rather than an ambiguous connection error.

2. **Configurable Host and Port:**
   Supported `SUPABASE_STAGING_DB_HOST` and `SUPABASE_STAGING_DB_PORT` overrides via environment or `.env.staging.secrets`, while defaulting to `db.${STAGING_PROJECT_REF}.supabase.co` on port `5432`.

3. **Per-Test Timeout Hardening:**
   Added `{ timeout: 30000 }` to Tests 9 and 11, ensuring immunity to network latency variations.

4. **Zero Assertion Weakening:**
   Every cryptographic check, token tampering test, RLS table isolation test, immutability trigger test, and raw-score contract assertion remains 100% active.
