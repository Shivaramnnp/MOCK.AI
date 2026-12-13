# MOCK.AI — PRACTICE POOL & VERIFICATION POLICY
## Architecture, Trust Boundaries, Governance & Operational Standards

**Document Version:** 2.0.0  
**Effective Date:** 2026-11-20  
**Authority:** Principal Software Architect, Senior Data Architect, Quality Assurance Directorate  
**Scope:** Universal (GATE all 30 disciplines, SSC CHSL, SSC CGL, RRB NTPC, UPSC CSE, Banking, and Future Exams)

---

## 1. Core Principles

The Mock.AI examination platform is built upon four inviolable trust principles:

1. **Zero Automated Privilege Escalation:** An automated heuristic, regular expression matcher, machine learning model, or AI pipeline can **NEVER** set `classificationSource: 'STAFF'` or `'OFFICIAL'`. Automated output is strictly classified as `'RULE_BASED'`.
2. **Absolute Transparency to Students:** Every question served to a student must truthfully indicate whether its topic categorization is **Staff Verified** or **Automated Heuristic**. The system must never falsely advertise unverified content as verified.
3. **Fail-Closed Safety Quarantine:** Questions with empty stems, broken formulas, ambiguous keywords, or confidence scores below 0.80 must automatically fail-closed into quarantine (`Pool C`) and never enter student practice.
4. **Permanent Audit Traceability:** Any promotion, rejection, or reclassification by academic staff must record an immutable audit trail (`reviewer_id`, `timestamp`, `previous_metadata`, `justification`).

---

## 2. Multi-Pool Practice Taxonomy

Mock.AI partitions all ingested questions into three strictly segregated pools:

```mermaid
flowchart TD
    Ingest["Question Ingestion Corpus (27,871 Qs)"] --> Classifier["Universal Topic Classifier"]
    
    Classifier -->|"Stem Empty or Whitespace"| FailClosed["UNCLASSIFIED (Confidence 0.0)"]
    Classifier -->|"Score < 0.80 or Ambiguous"| LowConf["REVIEW_REQUIRED (Confidence < 0.80)"]
    Classifier -->|"Score >= 0.80"| ProvRule["PROVISIONAL_RULE (Confidence >= 0.80)"]
    Classifier -->|"Staff / Official Key"| StaffKey["VERIFIED (STAFF / OFFICIAL)"]
    
    StaffKey --> PoolA["POOL A: Verified Academic Practice\n(Default Practice Mode)"]
    ProvRule --> PoolB["POOL B: Automated Practice Pool\n(Explicit Student Opt-In Only)"]
    LowConf --> PoolC["POOL C: Staff Review & Quarantine\n(Strictly Excluded from Students)"]
    FailClosed --> PoolC
    
    PoolC --> ReviewQueue["Topic Review Queue (Staff RPC)"]
    ReviewQueue -->|"Approved by Academic Staff"| PoolA
    ReviewQueue -->|"Rejected as Defective"| Archive["REJECTED Archive"]
```

### 2.1. Pool A — Verified Academic Practice Pool
- **Definition:** The gold-standard collection of questions whose topic categorization and academic validity have been confirmed by human domain experts or official examination conducting bodies.
- **Qualification Criteria:**
  - `classificationStatus: 'VERIFIED'`
  - `classificationSource IN ('STAFF', 'OFFICIAL')`
  - Valid question stem ($\ge 10$ characters, non-empty)
  - Scorable options and verified official answer key.
- **Access Rule:** Default testing mode in `TopicPracticeScreen`. When Pool A contains 0 questions for a chosen subject/topic, test generation is disabled.

### 2.2. Pool B — Automated High-Confidence Practice Pool
- **Definition:** High-quality questions whose subject, topic, and subtopic have been classified with high mathematical confidence ($\ge 80\%$) using the platform's multi-layered taxonomy rules.
- **Qualification Criteria:**
  - `classificationStatus IN ('PROVISIONAL_RULE', 'VERIFIED')`
  - `classificationSource: 'RULE_BASED'`
  - `confidence >= 0.80`
  - Valid question stem and options.
- **Access Rule:** Requires explicit student opt-in by toggling `Include Provisional` (or `Automated Practice`). The UI displays an explicit badge: `[AI Classified / Provisional]`.
- **Usage Rule:** Papers generated from this pool are stamped with `isProvisionalPractice: true`.

### 2.3. Pool C — Review & Quarantine Pool
- **Definition:** Questions that require academic human intervention before they can be considered reliable for student practice.
- **Components:**
  1. `REVIEW_REQUIRED`: Classification confidence $< 0.80$, or competing keywords between multiple disciplines/sections.
  2. `PENDING_REVIEW`: Forensically flagged questions (e.g. OCR stem duplication, truncated options, ambiguous answer keys).
  3. `UNCLASSIFIED`: Empty, whitespace-only, or unparseable stems.
  4. `REJECTED`: Defective questions explicitly rejected by staff.
- **Access Rule:** **100% BLOCKED from student practice.** Excluded by both `getEligibleVerifiedQuestions` and `getProvisionalQuestions`. Routed exclusively to the `TopicReviewQueue` for staff auditing.

---

## 3. Staff Review & Verification Governance

### 3.1. Authorized Roles & Access Control
Classification promotion is strictly restricted to authenticated staff with valid credentials:
- Role: `academic_staff`, `subject_matter_expert`, or `qa_lead`.
- Anonymous users, guest sessions, and unauthenticated clients are denied write privileges by Row-Level Security (RLS) in Supabase.

### 3.2. Transactional RPC Promotion Contract
When staff reviews and updates a question classification, the application executes the transactional PostgreSQL stored procedure:
```sql
CREATE OR REPLACE FUNCTION staff_record_topic_classification(
  p_question_id TEXT,
  p_exam_id TEXT,
  p_subject_id TEXT,
  p_primary_topic_id TEXT,
  p_primary_topic_name TEXT,
  p_secondary_topic_ids TEXT[],
  p_secondary_topic_names TEXT[],
  p_subtopic_id TEXT,
  p_subtopic_name TEXT,
  p_canonical_concept_id TEXT,
  p_confidence NUMERIC,
  p_review_notes TEXT,
  p_reviewer_id TEXT,
  p_action TEXT -- 'VERIFY', 'MODIFY', 'REJECT'
) RETURNS JSONB;
```

#### Security Invariants Enforced by RPC:
1. Validates that `p_reviewer_id` matches `auth.uid()` and belongs to the authorized staff roster.
2. If `p_action = 'VERIFY'`, sets `classification_status = 'VERIFIED'` and `classification_source = 'STAFF'`.
3. If `p_action = 'REJECT'`, sets `classification_status = 'REJECTED'` and writes `rejection_reason` into `audit_logs`.
4. Writes an immutable audit row into `topic_classification_audit_trail`.
5. Atomic transaction: if any validation fails, the entire operation rolls back.

---

## 4. Mobile & Android Client Compatibility

The Android application (`android/app/src/main/`) interfaces with the same three-pool classification contract:

1. **Question Metadata Data Class (`QuestionTopicMetadata.kt`):**
   ```kotlin
   data class QuestionTopicMetadata(
       val primaryTopicId: String,
       val primaryTopicName: String,
       val secondaryTopicIds: List<String> = emptyList(),
       val secondaryTopicNames: List<String> = emptyList(),
       val subtopicId: String? = null,
       val subtopicName: String? = null,
       val canonicalConceptId: String? = null,
       val classificationStatus: String, // VERIFIED, PROVISIONAL_RULE, REVIEW_REQUIRED
       val classificationSource: String, // OFFICIAL, STAFF, RULE_BASED
       val confidence: Double
   )
   ```
2. **Offline Local SQLite Storage:**
   The Android Room database stores `classification_status` and `classification_source`.
3. **Practice Filter Invariant:**
   Android topic practice defaults strictly to `classification_source IN ('STAFF', 'OFFICIAL')`, surfacing an explicit switch for `Include Automated Practice` identical to the Web client.

---

## 5. Certification & Regulatory Compliance

This policy guarantees full compliance with educational assessment standards, ISO 9001 quality guidelines, and testing integrity protocols.
