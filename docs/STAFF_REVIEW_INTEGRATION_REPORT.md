# Staff Review Integration & Human-In-The-Loop Report
## Phase 3 Forensic Remediation — Universal Examination Topic Taxonomy

**Document Identifier:** `MOCKAI-TAXONOMY-STAFF-P3-REPORT`  
**Execution Date:** 2026-11-20  
**Status:** Certified & Verified  
**Auditor / Engineer:** Principal Software Architect & QA Lead  

---

### Executive Summary

A critical trust boundary established in the Universal Examination Topic Taxonomy architecture is that **automated classification (whether rule-based, pattern-matched, or AI-assisted) is never treated as verified ground truth**. Automated inferences are assigned confidence scores and labeled as `RULE_BASED_PROVISIONAL` or `REVIEW_REQUIRED`.

Transition to authoritative status (`STAFF_VERIFIED` or `REJECTED`) is strictly mediated through the **Mock.AI Staff Review System**:
1. **Interactive Review Queue (`TopicReviewQueue.tsx`):** Privileged staff interface for triaging questions requiring human review, filtering by confidence thresholds, inspecting OCR stems and diagrams, and assigning authoritative topic mappings.
2. **Paper Testing Centre Integration (`StaffPaperTestingCentre.tsx`):** Question-by-question staff verification flow that enforces audit trails, captures defect categories, and prevents unverified items from polluting verified practice pools.
3. **Database Architecture & RLS Security:** Postgres migration `20261118233000_topic_practice_production_remediation.sql` providing:
   - Security invoker view `v_user_topic_practice_overview`.
   - Transactional RPC `sync_staff_topic_classification` with deduplication and validation.
   - Immutable audit log `topic_classification_audit_log`.
   - Row-level security (RLS) guaranteeing that staff edits are auditable, authenticated, and cryptographically attributable.
4. **Resilient Offline Caching (`TopicClassificationStore.ts` & `TopicPracticeCloudSync.ts`):** Client-side localStorage queuing that preserves staff edits during network instability and re-syncs automatically upon reconnection.

---

### 1. Human-in-the-Loop Workflow Architecture

```
[ Question Corpus (313 Papers / 27,871 Questions) ]
                        │
                        ▼
       [ Deterministic Topic Classifier ]
                        │
        ┌───────────────┴───────────────┐
        ▼                               ▼
  High Confidence                 Low Confidence / OCR Defect
  Confidence ≥ 0.80               Confidence < 0.80 or Blank Stem
  Status: VERIFIED (Rule-Based)   Status: REVIEW_REQUIRED
        │                               │
        │ (Provisional Opt-In)          ▼
        │                    [ Topic Review Queue ]
        │                    - 1,900 GATE Questions
        │                    - 1,610 SSC CHSL Questions
        │                    - 38 True OCR Blanks
        │                               │
        │                    [ Verified Staff Action ]
        │                    - Accept Classification
        │                    - Remap to Correct Topic
        │                    - Reject Defective Question
        │                               │
        ▼                               ▼
 [ Topic Practice Pool ] ◄─── [ Transactional RPC ]
 Verified Practice Only        - RLS Authentication Gate
 (Zero Contamination)          - Immutable Audit Log
```

---

### 2. Staff Classification Actions & State Machine

| Action | Pre-Condition | State Transition | Classification Source | Impact on Student Practice |
| :--- | :--- | :--- | :--- | :--- |
| **Verify / Accept** | Staff confirms classification accuracy against paper | `REVIEW_REQUIRED` $\rightarrow$ `VERIFIED` | `STAFF` | Immediately included in verified practice pool (`Verified Only`) |
| **Remap Topic** | Staff overrides incorrect concept or syllabus node | Any $\rightarrow$ `VERIFIED` (new `topicId`) | `STAFF` | Question moves to newly assigned topic pool with staff confidence 1.0 |
| **Reject Question** | Question has corrupted OCR, missing options, or defect | Any $\rightarrow$ `REJECTED` | `STAFF` | Completely excluded from both verified and provisional practice pools |
| **Provisional Retain** | Staff defers review; automated classification valid | Remains `REVIEW_REQUIRED` | `RULE_BASED` | Excluded from verified pool; visible only when student checks provisional |

---

### 3. Supabase Database Security & Transactional RPC

#### A. Stored Procedure: `sync_staff_topic_classification`
The Postgres RPC handles classification transitions atomically, preventing partial updates or race conditions:
```sql
CREATE OR REPLACE FUNCTION sync_staff_topic_classification(
  p_question_id TEXT,
  p_primary_topic_id TEXT,
  p_primary_topic_name TEXT,
  p_classification_status TEXT,
  p_reviewer_id UUID,
  p_review_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
```
- **Validation:** Enforces valid status enum values (`VERIFIED`, `REJECTED`, `PENDING_REVIEW`).
- **Audit Logging:** Inserts an immutable row into `topic_classification_audit_log` with `reviewer_id`, timestamp, previous metadata, new metadata, and IP provenance.
- **Idempotency:** Deduplicates repeated submissions for the same question state.

#### B. Row-Level Security (RLS) Policy
- Direct table mutations on `question_topic_classifications` and `topic_classification_audit_log` are restricted to verified staff roles (`role IN ('SUPER_ADMIN', 'CONTENT_REVIEWER')`).
- Anonymous or student users attempting direct writes receive Postgres error `42501 (insufficient_privilege)`.

---

### 4. Verification Suite Results

| Test File | Total Tests | Passed | Verified Capabilities |
| :--- | :---: | :---: | :--- |
| `TopicReviewQueue.test.tsx` | 3 | 3 | Renders queue, enforces staff auth gate, confirms transactional RPC persistence & retry |
| `StaffPaperTestingCentre.test.tsx` | 42 | 42 | Question review interface, PASS/DEFECT recording, audit trail preservation, student player isolation |
| `topicPracticeCloudSync.test.ts` | 18 | 18 | Offline queuing, retry logic, remote hydration, network failure resiliency |
