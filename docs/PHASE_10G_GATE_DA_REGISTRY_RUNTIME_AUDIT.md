# Phase 10G — GATE DA Runtime Mapping Registry Audit

**Phase:** 10G (Hosted Security Verification Closure, Final Regression & Production Readiness Audit)  
**Role:** Principal Web Architect, Supabase Security Engineer, QA Release Manager  
**Corpus Source:** `web/src/data/exams/gate-2024-da.json` (65 Qs) & `web/src/data/exams/gate-2025-da.json` (65 Qs)  
**Taxonomy Reference:** `web/src/data/topics/gate-da-196.json` (196 Official Topics)  
**Registry File:** `web/src/data/topics/gate-da-mapping-registry.json`  
**Execution Timestamp:** 2026-11-21  
**Status:** **AUDITED & CERTIFIED**

---

## 1. Executive Summary

An independent census and integrity audit was executed against the GATE Data Science & Artificial Intelligence (DA) question classification corpus and runtime mapping registry.

The entire 130-question corpus across both official GATE DA papers (2024 and 2025) has been accounted for with zero unclassified questions, zero invalid topic IDs, zero newly promoted staff-verified questions, and strict quarantine of the ambiguous question `gate-2024-da-q16`.

```mermaid
pie title GATE DA 130-Question Classification Breakdown
    "Accepted Provisional (90 Topics)" : 129
    "Quarantined / Review Required (Q16)" : 1
    "Staff-Verified Promoted" : 0
```

---

## 2. Corpus Reconciliation Census

| Metric | Ground Truth Value | Runtime Verification Result | Variance | Status |
|:---|:---:|:---:|:---:|:---:|
| **Total Authentic Questions** | 130 | 130 | 0 | **VERIFIED** |
| **GATE 2024 DA Questions** | 65 | 65 | 0 | **VERIFIED** |
| **GATE 2025 DA Questions** | 65 | 65 | 0 | **VERIFIED** |
| **Accepted Provisional Mappings** | 129 | 129 | 0 | **VERIFIED** |
| **Quarantined Ambiguous Mappings** | 1 | 1 | 0 | **VERIFIED** |
| **Newly Staff-Verified Questions** | 0 | 0 | 0 | **VERIFIED** |
| **Platform-Wide Staff Verified** | 7 | 7 | 0 | **VERIFIED** |
| **Total Official Syllabus Topics** | 196 | 196 | 0 | **VERIFIED** |
| **Populated Topics (1–4 Qs)** | 90 | 90 | 0 | **VERIFIED** |
| **Honestly Empty Topics (0 Qs)** | 106 | 106 | 0 | **VERIFIED** |
| **Invalid Target Topic IDs** | 0 | 0 | 0 | **VERIFIED** |

---

## 3. Deep-Dive Audit of Ambiguous Question Quarantine

### Question Under Review: `gate-2024-da-q16`
* **Paper:** GATE 2024 DA, Question #16 (2 Marks MCQ)
* **Question Content:**
  > *"Match the Data Structures in Group I with their most appropriate application in Group II:*
  > *Group I: P. Stack, Q. Queue, R. Heap, S. Hash Table*
  > *Group II: 1. Priority Queue, 2. Recursion, 3. Breadth First Search, 4. Symbol Table Lookup"*
* **Taxonomy Collision:**
  This question spans four distinct canonical syllabus topics:
  - `gate_da_t073_stacks` (Topic 73: Stacks)
  - `gate_da_t074_queues` (Topic 74: Queues)
  - `gate_da_t077_hash_tables` (Topic 77: Hash Tables)
  - `gate_da_t082_heaps` (Topic 82: Priority Queues & Heaps)
* **Quarantine Enforcement:**
  * Assigned Status: `REVIEW_REQUIRED` (Trust Level: `PENDING_REVIEW`).
  * Review Decision: `AMBIGUOUS`.
  * **Runtime Practice Isolation:** In `TopicPracticeService.getMatchingQuestionPool('gate-da', ['gate_da_t073_stacks'], { includeProvisional: true })`:
    * Total eligible questions returned: **1** (`gate-2025-da-q64` only).
    * `gate-2024-da-q16` is strictly excluded from candidate selection.
    * In topic badge calculation, `pendingReviewCount` is tracked separately from `provisionalQuestionCount` (Badge: **`1 Q`**, not 2).

---

## 4. Subject Section Distribution (8 Official Sections)

The 129 provisional questions and 1 review question partition across the 8 official sections as follows:

1. **Section 1 — Probability and Statistics:** 19 questions mapped across 12 populated topics (Topics 1–25).
2. **Section 2 — Linear Algebra:** 19 questions mapped across 14 populated topics (Topics 26–57).
3. **Section 3 — Calculus and Optimization:** 12 questions mapped across 9 populated topics (Topics 58–71).
4. **Section 4 — Programming, Data Structures and Algorithms:** 19 questions mapped (18 provisional + 1 quarantined) across 15 populated topics (Topics 72–104).
5. **Section 5 — Database Management and Warehousing:** 14 questions mapped across 11 populated topics (Topics 105–124).
6. **Section 6 — Machine Learning:** 17 questions mapped across 13 populated topics (Topics 125–138).
7. **Section 7 — Artificial Intelligence:** 10 questions mapped across 8 populated topics (Topics 139–146).
8. **Section 8 — General Aptitude:** 20 questions mapped across 8 populated topics (Topics 147–196).

Total: 129 provisional + 1 quarantined = **130 authentic questions**.
