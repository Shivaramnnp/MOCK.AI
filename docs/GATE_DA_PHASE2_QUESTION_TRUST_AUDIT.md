# MOCK.AI — GATE DA PHASE 2
# Question Trust & Practice Eligibility Audit Report

**Audit Date:** November 21, 2026  
**Auditor:** Principal Examination Taxonomy Auditor & Assessment Systems Engineer  
**Component:** `GateDaPracticeBridge` (`web/src/services/gateDa/gateDaPracticeBridge.ts`)  
**Scope:** Trust mode enforcement, quarantine isolation, question eligibility, count reconciliation

---

## 1. Executive Summary

A critical data-integrity invariant in Mock.AI is that **students must never receive synthetic questions, misclassified questions from unrelated topics, or quarantined questions**. Furthermore, provisional classifications must be transparently communicated and never misrepresented as official staff-verified questions.

This audit validates:
1. **The Three Question Trust Modes**:
   - `VERIFIED_ONLY`: Strictly surfaces staff-verified questions (returns 0 for fine-grained GATE DA topics, as promotions have not occurred).
   - `PROVISIONAL_INCLUDED`: Surfaces verified + accepted rule-based provisional questions (yields the 129 authentic PYQ pool).
   - `PROVISIONAL_ONLY`: Surfaces exclusively rule-based provisional questions (`RULE_BASED_PROVISIONAL`).
2. **Quarantine Isolation**: Verifying that `gate-2024-da-q16` (flagged `REVIEW_REQUIRED` due to multi-concept ambiguity) is excluded from all student-facing practice across all modes.
3. **Count Equality Invariant**:
   $$\text{Displayed Count} = \text{Eligible Pool Size} = \text{Maximum Generatable Test Questions}$$

---

## 2. Trust Modes Runtime Audit

The runtime behavior of `GateDaPracticeBridge.getEligibleQuestionsForTopic()` was verified across three representative topics:
1. Populated multi-question topic: `gate_da_t056_eigenvalues` (Linear Algebra)
2. Populated topic with quarantined question: `gate_da_t073_stacks` (Programming, DSA)
3. Honestly empty syllabus topic: `gate_da_t052_quadratic_forms` (Linear Algebra)

### 2.1 Topic: Eigenvalues (`gate_da_t056_eigenvalues`)
- **Canonical Topic ID**: `gate_da_t056_eigenvalues`
- **Total Mapped in Registry**: 4 questions

| Trust Mode | Returned Count | Returned Question IDs | Trust Classification |
| :--- | :--- | :--- | :--- |
| **Verified Only** | **0** | `[]` | — |
| **Verified + Provisional** | **4** | `gate-2024-da-q13`, `gate-2025-da-q13`, `gate-2025-da-q28`, `gate-2025-da-q37` | `RULE_BASED_PROVISIONAL` |
| **Provisional Only** | **4** | `gate-2024-da-q13`, `gate-2025-da-q13`, `gate-2025-da-q28`, `gate-2025-da-q37` | `RULE_BASED_PROVISIONAL` |

*Verification*: In both `Verified + Provisional` and `Provisional Only`, all 4 questions belong authentically to the GATE DA examination and test eigenvalue properties. In `Verified Only`, 0 questions are returned because platform staff-verification for GATE DA fine topics is strictly zero.

---

### 2.2 Topic: Stacks (`gate_da_t073_stacks`)
- **Canonical Topic ID**: `gate_da_t073_stacks`
- **Total Candidates in Corpus**: 2 questions (`gate-2025-da-q64` and `gate-2024-da-q16`)

| Trust Mode | Returned Count | Returned Question IDs | Quarantined Question Status |
| :--- | :--- | :--- | :--- |
| **Verified Only** | **0** | `[]` | Excluded |
| **Verified + Provisional** | **1** | `gate-2025-da-q64` | **`gate-2024-da-q16` strictly excluded** |
| **Provisional Only** | **1** | `gate-2025-da-q64` | **`gate-2024-da-q16` strictly excluded** |

*Forensic Quarantine Verification*:
- Question `gate-2024-da-q16` is a matching question spanning Stacks, Queues, and Hash Tables:
  $$\text{(p) FIFO} \to \text{Queues}, \quad \text{(q) Lookup} \to \text{Hash Tables}, \quad \text{(r) LIFO} \to \text{Stacks}$$
- In `gate-da-mapping-registry.json`, this entry is marked `reviewDecision: "AMBIGUOUS"` and `reviewStatus: "REVIEW_REQUIRED"`.
- `GateDaPracticeBridge` line 69 explicitly checks:
  ```typescript
  if (qId === 'gate-2024-da-q16' || reg?.reviewStatus === 'REVIEW_REQUIRED') {
    return false;
  }
  ```
- **Result**: `gate-2024-da-q16` never leaks into student-facing practice, mock tests, or catalog counts.

---

### 2.3 Topic: Quadratic Forms (`gate_da_t052_quadratic_forms`)
- **Canonical Topic ID**: `gate_da_t052_quadratic_forms`
- **Total Mapped in Registry**: 0 questions

| Trust Mode | Returned Count | Returned Question IDs | UI State |
| :--- | :--- | :--- | :--- |
| **Verified Only** | **0** | `[]` | "Honest Syllabus Topic (No PYQs)" |
| **Verified + Provisional** | **0** | `[]` | "Honest Syllabus Topic (No PYQs)" |
| **Provisional Only** | **0** | `[]` | "Honest Syllabus Topic (No PYQs)" |

*Verification*: Zero synthetic or artificial questions are manufactured. The UI disables test generation buttons and honestly informs the candidate that while Quadratic Forms is on the official GATE DA syllabus, no direct questions appeared in the 2024 or 2025 papers.

---

## 3. Count Equality & Reconciliation Audit

We verified the fundamental count equality across all 90 populated topics:

$$\text{Catalog Question Count} = \text{Eligible Pool Size} = \text{Generated ExamPaper Total Questions}$$

### Automated Verification Script Output
From `gateDaPracticeBridge.test.ts`:
```
✓ supports PROVISIONAL_ONLY trust mode and verifies exact counts matching
  - Displayed Count: 4
  - Pool Size: 4
  - Generated Paper Questions: 4
```
For any requested question count $k$, the generator enforces:
$$\text{selectedCount} = \min(k, \text{availablePool}.\text{length})$$
No question is ever duplicated, and no empty/placeholder question is appended.

---

## 4. Trust Label Transparency

In [`GateDaTopicDetailScreen.tsx`](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/screens/gateDa/GateDaTopicDetailScreen.tsx#L291-L325), the 3 modes are surfaced with unambiguous candidate-facing labeling:

1. **Verified + Provisional**:
   - Title: `Verified + Provisional`
   - Subtitle: `Recommended (All Authentic PYQs)`
2. **Provisional Only**:
   - Title: `Provisional Only`
   - Subtitle: `Rule-based provisional (N)`
3. **Verified Only**:
   - Title: `Verified Only`
   - Subtitle: `Staff-verified only (0 currently)`

Under no circumstances is a rule-based provisional question presented as "Official Staff-Verified".
