# MOCK.AI — GATE DA PREPARATION SYSTEM: QUESTION TRUST & PRACTICE DESIGN

**Author:** Principal Examination Taxonomy Architect & Data Integrity Lead  
**Scope:** Trust Categories, Question Eligibility, Practice Generation, Marking Scheme  
**Date:** November 2026  

---

## 1. Ground-Truth Trust Hierarchy

MOCK.AI implements a strict three-tier classification trust model to prevent synthetic data leakage, ambiguous assignments, or unearned audit claims:

```mermaid
graph TD
    Corpus["Authentic GATE DA Corpus\n(130 Questions: 65 in 2024, 65 in 2025)"]
    
    Corpus --> Populated["129 Eligible Questions\nAcross 90 Populated Topics"]
    Corpus --> Quarantined["1 Quarantined Question\ngate-2024-da-q16 (REVIEW_REQUIRED)"]

    Populated --> Mode1["Verified + Provisional Mode (DEFAULT)\nEligible Pool = 129 Questions"]
    Populated --> Mode2["Verified Only Mode\nEligible Pool = 0 Questions (Honest Reporting)"]

    Quarantined -.-> StrictlyExcluded["Strictly Quarantined\nNever Released to Student Pools"]
```

---

## 2. Invariant Audit & Non-Promotion Policy

### 2.1 The Non-Promotion Invariant
In earlier phases, staff-verified questions were established platform-wide at exactly **7 questions** (concentrated in historical benchmark papers). During the Phase 10E fine-grained syllabus classification, 129 questions from GATE DA 2024 and 2025 were mapped to the 196 topics under the status **`ACCEPTED_PROVISIONAL`**.

> [!IMPORTANT]
> **Audit Rule:** No provisional mapping may be artificially promoted to `STAFF_VERIFIED` without independent double-blind human subject matter expert review. The system honestly presents these 129 questions as accepted provisional classifications. When `Verified Only` mode is selected, the platform reports **0 questions**, demonstrating absolute data honesty rather than artificially inflated numbers.

### 2.2 Quarantined Question Isolation
Question `gate-2024-da-q16` is a matching problem spanning multiple data structures (Stack, Queue, Heap, Hash Table) to their respective algorithmic applications.
- **Classification Status:** `REVIEW_REQUIRED` (Ambiguous).
- **Enforcement:** Both `TopicPracticeService.getMatchingQuestionPool` and `GateDaPracticeBridge.getEligibleQuestionsForTopic` filter out this question by ID and status:
  ```ts
  if (qId === 'gate-2024-da-q16' || reg?.reviewStatus === 'REVIEW_REQUIRED') {
    return false;
  }
  ```
- **Result:** Candidate question pools never leak ambiguous or multi-topic questions that lack a single canonical home.

---

## 3. Practice Modes & Filtering Capabilities

### 3.1 Trust Modes
1. **Verified + Provisional (Default):**
   - Accesses the full 129 authentic GATE DA questions across the 90 populated syllabus topics.
   - Each question card renders a clear trust badge: `Provisional (Accepted)`.
2. **Verified Only:**
   - Restricts practice exclusively to double-blind staff-verified questions.
   - For GATE DA topics, returns 0 questions with an honest empty state, explaining that questions are currently classified under accepted provisional expert audit.

### 3.2 Source Filtering Modes
1. **All Authentic PYQs (`sourceMode = 'ALL'`):**
   - Samples from all eligible questions mapped to the topic.
2. **Mistakes Only (`sourceMode = 'MISTAKES'`):**
   - Intersects topic questions with candidate entries in `GateDaPreparationStore.getMistakes({ topicId, resolved: false })`.
   - Allows targeted re-practice of questions previously answered incorrectly.
   - If 0 unresolved mistakes exist, UI informs the candidate and disables the launch button.
3. **Bookmarks Only (`sourceMode = 'BOOKMARKS'`):**
   - Intersects topic questions with candidate entries in `GateDaPreparationStore.getBookmarkedQuestions()`.
   - Allows candidates to focus on challenging questions flagged for spaced revision.

---

## 4. Question Count & Pool Reconciliation Proof

To eliminate student confusion, the system enforces mathematical reconciliation across all three layers of the practice lifecycle:

$$\text{Count Displayed in Subject View} \equiv \text{Eligible Pool Size in Bridge} \equiv \text{Generated ExamPaper Length}$$

### Empirical Proof: Topic #56 Eigenvalues (`gate_da_t056_eigenvalues`)
1. **Subject View Display:** Shows **4 PYQs** (2 from 2024, 2 from 2025).
2. **Eligible Pool Query:**
   ```ts
   GateDaPracticeBridge.getEligibleQuestionsForTopic('gate_da_t056_eigenvalues', {
     trustMode: 'PROVISIONAL_INCLUDED'
   }).length === 4
   ```
3. **Generated Practice Paper:**
   ```ts
   const paper = GateDaPracticeBridge.createTopicPracticePaper({
     topicId: 'gate_da_t056_eigenvalues',
     trustMode: 'PROVISIONAL_INCLUDED'
   });
   paper.questions.length === 4
   ```
4. **Reconciliation Status:** $4 \equiv 4 \equiv 4$ (Exact 100% Alignment).

### Empirical Proof: Honestly Empty Topic #30 Quadratic Forms (`gate_da_t030_quadratic_forms`)
1. **Subject View Display:** Shows **0 PYQs (Empty)**.
2. **Eligible Pool Query:** Returns 0 questions.
3. **Practice Launcher:** Disabled with friendly educational message.
4. **Reconciliation Status:** $0 \equiv 0 \equiv 0$ (Zero Synthetic Questions Injected).

---

## 5. Official Marking Scheme Implementation

The generated practice and mock test papers strictly implement official GATE Data Science & AI marking schemes:

| Question Type | Correct Marks | Negative Marks | Unanswered Marks |
| :--- | :---: | :---: | :---: |
| **1-Mark MCQ** | $+1.00$ | $-0.33$ | $0.00$ |
| **2-Mark MCQ** | $+2.00$ | $-0.66$ | $0.00$ |
| **1-Mark MSQ** | $+1.00$ | $0.00$ | $0.00$ |
| **2-Mark MSQ** | $+2.00$ | $0.00$ | $0.00$ |
| **1-Mark NAT** | $+1.00$ | $0.00$ | $0.00$ |
| **2-Mark NAT** | $+2.00$ | $0.00$ | $0.00$ |

Negative marking is accurately deducted from the total score during automatic session evaluation in `CompetitiveExamPlayerScreen` and `GateDaPracticeBridge.processCompletedSession`.
