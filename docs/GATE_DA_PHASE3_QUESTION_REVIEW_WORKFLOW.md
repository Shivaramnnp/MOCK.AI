# GATE DA Phase 3 — Question Review Workflow & Trust Governance

**Audit Role:** QA Release Manager & Examination Integrity Engineer  
**Scope:** GATE DA Question Ingestion Review Policy  

---

## 1. Trust Hierarchy & Classification States

Mock.AI enforces a strict 4-tier question classification lifecycle:

```
[Official Examination Paper (PDF)]
               │
               ▼
       [Automated Ingestion]
               │
               ▼
       [Deterministic Semantic Classifier]
        ├── Unambiguous Concept Alignment (Confidence >= 0.85) ──► ACCEPTED_PROVISIONAL (Rule-Based)
        └── Multi-Structure / Ambiguous Content ────────────────► REVIEW_REQUIRED (Quarantined)
                                                                            │
                                                                            ▼
                                                                [Staff Review Portal]
                                                                ├── Human Sign-Off ───────► STAFF_VERIFIED
                                                                └── Revision / Rejection ──► REJECTED
```

### Definitions:
1. **`ACCEPTED_PROVISIONAL`:** High-confidence rule-based semantic mapping. Accessible to students when they opt into provisional practice. Never presented as staff-verified.
2. **`REVIEW_REQUIRED`:** Quarantined from all practice test generation. Placed in the staff review queue.
3. **`STAFF_VERIFIED`:** Authorized solely through human staff review. In GATE DA, fine-grained leaf topics remain strictly at 0 staff-verified questions until subject-matter expert audit.
4. **`REJECTED`:** Flagged as unsuitable, corrupted, or MTA. Completely excluded from runtime catalogs.

---

## 2. Quarantined Item Forensic Dossier (`gate-2024-da-q16`)

- **Question ID:** `gate-2024-da-q16`
- **Paper:** GATE 2024 DA (IISc Bangalore)
- **Question Number:** 16
- **Existing Core Module:** `programming_data_structures`
- **Candidate Leaf Topics:**
  - `gate_da_t073_stacks` (Primary proposal)
  - `gate_da_t074_queues` (Secondary candidate)
  - `gate_da_t077_hash_tables` (Secondary candidate)
- **Content:** Matching 4 different data structures (Stack, Queue, Heap, Hash Table) to their canonical algorithmic applications.
- **Why Quarantined:** The question fundamentally spans 4 distinct syllabus topics rather than a single leaf concept. Assigning it exclusively to Stacks distorts single-topic practice sessions.
- **Quarantine Enforcement:**
  - `TopicPracticeService.getMatchingQuestionPool()` filters it out unconditionally.
  - `GateDaPracticeBridge.getEligibleQuestionsForTopic()` explicitly checks `qId === 'gate-2024-da-q16'` and excludes it.
  - Test suites (`gateDaFineGrainedRegistry.test.ts`, `topicMatchingSafety.test.ts`, `topicCountReconciliation.test.ts`) assert its non-eligibility.

---

## 3. Human Staff Verification Sign-Off Procedures

When subject-matter experts review candidate questions:
1. They must verify question wording against the original organizing institute master paper.
2. They must confirm mathematical correctness and step-by-step solution derivation.
3. They must assign unambiguous leaf topic ID.
4. Only upon explicit manual confirmation through `StaffPaperTestingCentre` or staff API can a question transition to `STAFF_VERIFIED`.
5. **No script, test, or automated agent is permitted to perform mass promotion.**
