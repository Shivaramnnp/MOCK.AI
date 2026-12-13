# MOCK.AI — GATE DA PHASE 2
# Preparation Analytics & Topic Lifecycle Validation Report

**Audit Date:** November 21, 2026  
**Auditor:** Principal Data Architect & Senior QA Engineer  
**Component:** `GateDaAnalyticsView.tsx`, `GateDaPreparationStore.ts`  
**Scope:** Mathematical formulas, accuracy calculation, completion tracking, topic lifecycle state machine

---

## 1. Executive Summary

Preparation analytics must provide honest, transparent diagnostic feedback. Misleading accuracy metrics or artificial progress inflation give candidates a false sense of security before an examination.

This audit validates:
1. **Accuracy Calculation**: Unattempted questions are strictly excluded from accuracy denominator.
2. **Completion Metrics**: Only authentic student activity contributes to syllabus completion.
3. **Canonical Totals**: Accurate representation of 196 topics, 90 populated topics, 106 honestly empty topics, 129 eligible questions, and 1 quarantined question.
4. **Topic Status Lifecycle**: Verification of all 7 study statuses and their state transitions.

---

## 2. Mathematical Formulas & Accuracy Auditing

### 2.1 Accuracy Formula
In [`GateDaPreparationStore.ts`](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/services/gateDa/gateDaPreparationStore.ts#L507-L514):

$$\text{Total Evaluated Attempts} = \sum_{\text{topics}} (\text{practiceStats.attemptsCount} + \text{mockTestStats.totalQuestionsAttempted})$$

$$\text{Total Correct Answers} = \sum_{\text{topics}} (\text{practiceStats.correctCount} + \text{mockTestStats.totalQuestionsCorrect})$$

$$\text{Accuracy \%} = \begin{cases} 
\text{round}\left(\frac{\text{Total Correct Answers}}{\text{Total Evaluated Attempts}} \times 100\right) & \text{if Total Evaluated Attempts} > 0 \\ 
0 & \text{otherwise}
\end{cases}$$

#### Key Invariants Verified:
1. **Unattempted Questions Excluded**: Skipped or unattempted questions in mock tests never increment `totalQuestionsAttempted` or `attemptsCount`, preventing artificial accuracy penalties.
2. **Conservation of Attempts**: For practice sessions, $\text{attemptsCount} = \text{correctCount} + \text{incorrectCount}$ strictly holds.

---

### 2.2 Syllabus Completion Formula
Completion percentage tracks the proportion of the official GATE DA syllabus covered by the student:

$$\text{Active Topics} = \text{Studied} + \text{Practiced} + \text{Tested} + \text{Mastered}$$

$$\text{Completion \%} = \text{round}\left(\frac{\text{Active Topics}}{196} \times 100\right)$$

#### Key Invariants Verified:
1. Topics in `NOT_STARTED` or `IN_PROGRESS` are not counted as completed.
2. Topics flagged `NEEDS_REVISION` require reinforcement and are excluded from completed mastery until re-tested.
3. Empty topics (106 topics without PYQs) require manual study and notes to count toward completion; they are not artificially marked complete.

---

## 3. Canonical Baseline Metrics Audit

The global preparation metrics retrieved via `store.getOverallMetrics()` were independently audited:

| Metric | Official Count | Source of Truth | UI Presentation |
| :--- | :--- | :--- | :--- |
| **Total Syllabus Topics** | **196** | `gate-da-196.json` | 196 Topics |
| **Populated Topics (with PYQs)** | **90** | Registry mapping with authentic PYQs | 90 Populated |
| **Honestly Empty Topics** | **106** | Official syllabus topics without 2024/2025 PYQs | 106 Syllabus Only |
| **Total Authentic Questions** | **130** | `gate-2024-da.json` (65) + `gate-2025-da.json` (65) | 130 Authentic PYQs |
| **Eligible Practice Questions** | **129** | Accepted provisional mappings | 129 Eligible |
| **Quarantined Questions** | **1** | `gate-2024-da-q16` (`REVIEW_REQUIRED`) | 1 Quarantined |
| **Official Subjects** | **8** | Official GATE DA Information Brochure | 8 Subjects |

---

## 4. Subject-Wise Progress Aggregation

The preparation store groups topics across the 8 official sections:

| Section ID | Subject Name | Total Topics | Populated | Empty |
| :--- | :--- | :--- | :--- | :--- |
| `gate_da_sec_1` | **Probability and Statistics** | 35 | 16 | 19 |
| `gate_da_sec_2` | **Linear Algebra** | 22 | 10 | 12 |
| `gate_da_sec_3` | **Calculus and Optimization** | 18 | 9 | 9 |
| `gate_da_sec_4` | **Programming, Data Structures & Algorithms** | 15 | 11 | 4 |
| `gate_da_sec_5` | **Database Management & Warehousing** | 18 | 8 | 10 |
| `gate_da_sec_6` | **Machine Learning** | 24 | 14 | 10 |
| `gate_da_sec_7` | **Artificial Intelligence** | 22 | 8 | 14 |
| `gate_da_sec_8` | **General Aptitude** | 42 | 14 | 28 |
| **Total** | — | **196** | **90** | **106** |

---

## 5. Topic Status Lifecycle State Machine

The topic study lifecycle supports 7 mutually exclusive states:

```
                  ┌─────────────────┐
                  │   NOT_STARTED   │ (Initial State)
                  └────────┬────────┘
                           │ Candidate starts reviewing
                           ▼
                  ┌─────────────────┐
                  │   IN_PROGRESS   │ (Theory / Lectures)
                  └────────┬────────┘
                           │ Candidate completes notes
                           ▼
                  ┌─────────────────┐
                  │     STUDIED     │ (Ready for PYQs)
                  └────────┬────────┘
                           │ Candidate attempts practice
                           ▼
                  ┌─────────────────┐
                  │    PRACTICED    │ (Attempted practice session)
                  └────────┬────────┘
                           │ Candidate completes timed mock test
                           ▼
          ┌─────────────────────────────────┐
          │         TEST_COMPLETED          │
          └───┬─────────────────────────┬───┘
              │ (Score ≥ 85%)           │ (Score < 50%)
              ▼                         ▼
      ┌───────────────┐         ┌─────────────────┐
      │   MASTERED    │         │ NEEDS_REVISION  │
      └───────────────┘         └─────────────────┘
```

### Lifecycle Rules Verified:
1. **Passive Viewing Invariance**: Opening a topic detail screen or inspecting its syllabus does NOT change its status. It remains `NOT_STARTED` until the candidate deliberately updates it.
2. **Practice Promotion**: If a topic is in `NOT_STARTED`, `IN_PROGRESS`, or `STUDIED`, completing a practice session automatically promotes it to `PRACTICED`.
3. **Mock Test Promotion**:
   - $\text{Accuracy} \ge 85\%$ and $\text{score} \ge 0 \implies \text{MASTERED}$.
   - $\text{Accuracy} < 50\% \implies \text{NEEDS_REVISION}$.
   - $50\% \le \text{Accuracy} < 85\% \implies \text{TEST_COMPLETED}$.
4. **Manual Override**: The candidate retains full agency to manually set any of the 7 statuses at any time from the Topic Detail selector.
