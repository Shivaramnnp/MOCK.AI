# Phase 10B — Topic Practice Engine Certification Report

**Audit Date:** November 20, 2026  
**Auditor:** Principal Web Architect & QA Director  
**Scope:** Test Generation, Sampling Mechanics, Deduplication, Untimed Session Handling & Scoring Schemes  
**Status:** **APPROVED & CERTIFIED**

---

## 1. Executive Summary

Phase 10B certified the core practice test generation engine implemented in [topicPracticeService.ts](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/services/practice/topicPracticeService.ts).

The practice engine is responsible for sampling questions from verified/provisional pools, packaging them into valid `ExamPaper` instances, managing test duration (timed vs untimed), calculating real-time progress without leaking answer keys, and evaluating active candidate attempts using exam-specific scoring algorithms.

The engine meets all production criteria:
1. **Deduplication:** Zero duplicate questions within any generated practice test.
2. **Boundary Enforcement:** Requested question count strictly bounded between 1 and $\min(\text{eligible pool}, 200)$.
3. **Untimed Integrity:** Untimed tests set `duration: 0` and `isUntimed: true`, completely bypassing timer expiration logic.
4. **Scoring Scheme Fidelity:** Accurate negative marking for GATE (+1/-0.33, +2/-0.66, 0 for NAT/MSQ), SSC CHSL Tier 1 (+2/-0.5), and SSC CHSL Tier 2 (+3/-1).
5. **MTA (Marks to All) Compliance:** Automatically awards full credit when questions are flagged `isMta: true`.

---

## 2. Test Generation & Sampling Specification

When a candidate requests a practice test, `TopicPracticeService.generatePracticeTest(config)` executes the following pipeline:

```
[PracticeTestConfig]
       │
       ▼
1. Pool Resolution (calls getMatchingQuestionPool with strict hierarchical filtering)
       │
       ▼
2. Empty Pool Fail-Closed Guard (Throws descriptive error if pool.length === 0)
       │
       ▼
3. Count Bounds Validation (Rejects count <= 0 or count > pool.length)
       │
       ▼
4. Uniform Sampling without Replacement (Fisher-Yates or deterministic slice)
       │
       ▼
5. Section Partitioning & Question Numbering (1..N sequence assignment)
       │
       ▼
6. Duration & Marking Resolution (Sets durationMinutes, marks, negativeMarks per exam)
       │
       ▼
7. Synthetic Paper Assembly (id: 'practice_' + timestamp + random, registered in EXAM_PAPERS_MAP)
```

---

## 3. Evaluation & Marking Fidelity Acceptance Table

| Exam Identifier | Question Type | Correct Award | Incorrect Penalty | Unattempted | MTA Handling |
|---|:---:|:---:|:---:|:---:|:---:|
| `gate` (1-Mark) | MCQ | `+1.00` | `-0.33` | `0.00` | Full `+1.00` |
| `gate` (2-Mark) | MCQ | `+2.00` | `-0.66` | `0.00` | Full `+2.00` |
| `gate` | MSQ | `+1.00` or `+2.00` | `0.00` (No negative) | `0.00` | Full Marks |
| `gate` | NAT | `+1.00` or `+2.00` | `0.00` (No negative) | `0.00` | Full Marks |
| `ssc-chsl-tier1` | MCQ | `+2.00` | `-0.50` | `0.00` | Full `+2.00` |
| `ssc-chsl-tier2` | MCQ | `+3.00` | `-1.00` | `0.00` | Full `+3.00` |

### Active Exam Invariant:
During an active exam session, candidate progress and answered/unanswered counts are calculated strictly via `calculateTopicProgress` in `topicClassifier.ts`. Answer keys and question correctness are NEVER evaluated or leaked until the candidate explicitly submits the paper.

---

## 4. Verification Evidence

The test suite [topicPracticeService.test.ts](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/services/practice/topicPracticeService.test.ts) proves:
- Generates a strictly verified `ExamPaper` for timed topic practice test excluding provisional items.
- Generates an untimed practice test with duration 0 and untimed flag.
- Throws descriptive error if no questions are available for selected topic/filter.
- Calculates `topicResults` and `difficultyResults` with verified negative marking.
- Validates every row of the requested vs eligible acceptance matrix accurately.
- Rejects invalid or over-pool counts directly in `generatePracticeTest`.
- Gate C: Permits exact 200 questions when eligible pool is 200.

**Audit Certification:** The topic practice engine is certified production ready.
