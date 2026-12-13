# MOCK.AI — GATE DA PHASE 2
# Mock Test & Assessment Engine Validation Report

**Audit Date:** November 21, 2026  
**Auditor:** Principal Assessment Systems Engineer & QA Architect  
**Components:** `GateDaPracticeBridge`, `examService.ts`, `CompetitiveExamPlayerScreen.tsx`, `ExamSessionService`  
**Scope:** Pacing, GATE scoring rules, numerical tolerance, session resilience, paper title clarity

---

## 1. Executive Summary

The assessment engine powers the simulated exam experience for candidates. For GATE Data Science & AI, the assessment engine must enforce the official GATE marking rules:
1. Differential negative marking based on mark weight ($1/3$ deduction for 1-mark MCQs, $2/3$ deduction for 2-mark MCQs).
2. Zero negative marks for Multiple Select Questions (MSQ) and Numerical Answer Type (NAT) questions.
3. Strict full-credit evaluation for MSQ (zero partial marks, in accordance with GATE authority standards).
4. Continuous session snapshot saving to prevent loss of answers or elapsed time during browser refresh or interruption.
5. Explicit paper titles to clearly differentiate topic-level tests from full 65-question GATE simulations.

---

## 2. Official GATE Marking Scheme Implementation

In [`web/src/services/examService.ts`](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/services/examService.ts#L505-L640), question-level outcomes are evaluated against the question's explicit `marks` and `negativeMarks` attributes:

| Question Type | Mark Weight | Correct Mark | Negative Penalty | GATE Authority Standard | Mock.AI Implementation | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **MCQ (1 Mark)** | 1.0 | **+1.00** | **-0.33** | $1/3$ Mark Deduction | `totalScore -= 0.33` | **Verified** |
| **MCQ (2 Marks)** | 2.0 | **+2.00** | **-0.66** | $2/3$ Mark Deduction | `totalScore -= 0.66` | **Verified** |
| **MSQ (1 Mark)** | 1.0 | **+1.00** | **0.00** | No Negative Marking | `totalScore -= 0.00` | **Verified** |
| **MSQ (2 Marks)** | 2.0 | **+2.00** | **0.00** | No Negative Marking | `totalScore -= 0.00` | **Verified** |
| **NAT (1 Mark)** | 1.0 | **+1.00** | **0.00** | No Negative Marking | `totalScore -= 0.00` | **Verified** |
| **NAT (2 Marks)** | 2.0 | **+2.00** | **0.00** | No Negative Marking | `totalScore -= 0.00` | **Verified** |
| **Marks to All (MTA)** | 1.0 or 2.0 | **+Full Marks** | **0.00** | Awarded to All | `recordOutcome(true, true)` | **Verified** |

### Question Corpus Verification
An audit across all 130 questions in `gate-2024-da.json` and `gate-2025-da.json` confirmed that every single question contains the exact matching configuration:
- 2024: 22 1-mark MCQs (-0.33), 15 2-mark MCQs (-0.66), 12 MSQs (0.00 neg), 16 NATs (0.00 neg).
- 2025: 18 1-mark MCQs (-0.33), 17 2-mark MCQs (-0.66), 18 MSQs (0.00 neg), 12 NATs (0.00 neg).

---

## 3. Partial Scoring & Multiple Select Questions (MSQ)

GATE regulations do NOT permit partial credit on Multiple Select Questions: all correct options must be selected, and zero incorrect options can be selected.

In `examService.ts` lines 580-605:
```typescript
if (q.questionType === 'MSQ') {
  const userMsq = session.userMsqAnswers?.[index] || [];
  if (userMsq.length > 0) {
    const sortedUserLetters = [...userMsq].sort().map(...);
    let isCorrect = false;
    if (q.correctAnswerSets && q.correctAnswerSets.length > 0) {
      isCorrect = q.correctAnswerSets.some((set) => {
        const sortedSet = [...set].sort();
        return (
          sortedSet.length === sortedUserLetters.length &&
          sortedSet.every((val, i) => val === sortedUserLetters[i])
        );
      });
    }
    recordOutcome(isCorrect, true);
  }
}
```
If an MSQ has correct answers `{A, B, C}`:
- Candidate selects `{A, B, C}`: Evaluated `isCorrect = true`, awarded full marks (+1.0 or +2.0).
- Candidate selects `{A, B}`: Evaluated `isCorrect = false`, awarded 0 marks (0 negative marks).
- Candidate selects `{A, B, D}`: Evaluated `isCorrect = false`, awarded 0 marks (0 negative marks).

---

## 4. Numerical Tolerance for NAT Questions

For Numerical Answer Type (NAT) questions:
In `examService.ts` lines 616-626:
```typescript
if (!isNaN(numVal)) {
  const tolerance = 1e-4;
  if (q.answerRanges && q.answerRanges.length > 0) {
    isCorrect = q.answerRanges.some(
      (r) => numVal >= r.min - tolerance && numVal <= r.max + tolerance
    );
  } else if (q.answerRange) {
    isCorrect =
      numVal >= q.answerRange.min - tolerance && numVal <= q.answerRange.max + tolerance;
  }
}
```
Candidates typing floating-point values (e.g. `0.25` or `0.250` or within $[0.24, 0.26]$) are evaluated within mathematical tolerance without rounding penalties. If incorrect, negative mark is strictly `0.0`.

---

## 5. Pacing & Interrupted Test Refresh Recovery

### 5.1 Official GATE Pacing
In `GateDaPracticeBridge`:
$$\text{durationMinutes} = \max(5, \text{selectedQuestions}.\text{length} \times 3)$$
Official GATE examination allocates 180 minutes for 65 questions ($\approx 2.77$ minutes per question). The mock test engine allocates 3 minutes per question, giving candidates realistic pacing practice.

### 5.2 Refresh Survival & Session Restoration
In [`CompetitiveExamPlayerScreen.tsx`](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/screens/CompetitiveExamPlayerScreen.tsx):
1. Every answer selection (`MCQ`, `MSQ`, `NAT`) triggers `ExamSessionService.saveSessionLocal(getCurrentSessionSnapshot())`.
2. Every timer update and question palette transition persists the snapshot into LocalStorage under key:
   ```
   mockai_exam_session_<sessionId>
   ```
3. If the browser is refreshed, closed, or interrupted, the player component restores the candidate's answers, current question index, question review flags, and elapsed timer seconds seamlessly.

---

## 6. Clear Distinction: Topic Practice vs. Full Examination

To ensure no topic practice test is mistaken for a full GATE examination simulation:

| Property | Topic Practice Session | Topic Timed Mock Test | Full Official Simulation |
| :--- | :--- | :--- | :--- |
| **Title Format** | `GATE DA Practice: <Topic Name>` | `GATE DA Timed Mock Test: <Topic Name>` | `GATE 2024: Data Science & AI (DA)` |
| **Subtitle Format** | `<Topic Name> • N Questions` | `Timed Mock Test • N Questions • Official Pattern` | `Official Examination Paper • 65 Questions • 100 Marks` |
| **Shift Field** | `Untimed Practice` or `Timed Practice` | `Timed Mock Test` | `Forenoon Session` / `Afternoon Session` |
| **Question Scope** | Single fine-grained syllabus topic | Single fine-grained syllabus topic | Complete 65-question syllabus (GA + Core) |
| **Marking Scheme** | Formative practice feedback | Official GATE negative marking | Official GATE negative marking |
| **Mistake Logging** | Auto-logs incorrect answers | Auto-logs incorrect answers | Standard result scorecard |
