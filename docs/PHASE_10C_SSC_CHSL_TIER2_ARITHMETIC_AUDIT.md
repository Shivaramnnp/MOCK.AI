# Phase 10C — SSC CHSL Tier 2 Arithmetic Discrepancy & Paper Census Audit

**Audit Date:** November 20, 2026  
**Auditor:** Senior Data Quality Auditor & Principal Web Architect  
**Scope:** Exhaustive Census and Arithmetic Proof of SSC CHSL Tier 2 Papers, Question Types, and Scorable Pools  
**Status:** **AUDITED, RECONCILED & MATHEMATICALLY PROVED**

---

## 1. Executive Summary & Problem Statement

Phase 10B reported conflicting metrics regarding SSC CHSL Tier 2 practice availability. Some documentation cited 810 questions, other sections cited 816 questions, and questions remained regarding how 10 paper files mapped to actual practice pools.

To resolve this ambiguity conclusively, Phase 10C performed a line-by-line forensic census of all 10 Tier 2 paper files on disk.

### Decisive Findings:
1. **Total Paper Records:** Exactly **10 paper files** exist on disk for SSC CHSL Tier 2.
2. **Total Question Count:** Exactly **816 questions** exist across these 10 files.
3. **Paper Composition:**
   - **6 CBT Objective Papers** with exactly 135 questions each: $6 \times 135 = \mathbf{810}$ questions.
   - **3 Descriptive Writing Papers** with exactly 2 questions each: $3 \times 2 = \mathbf{6}$ questions.
   - **1 Historical Empty Placeholder Paper** with **0 questions**.
   - Arithmetic Check: $810 + 6 + 0 = \mathbf{816}$ questions.
4. **Scorable Practice Pool:** Out of 810 CBT questions, exactly **754 questions** meet the strict scorable provisional standard for student practice. The remaining 56 CBT questions are quarantined (54 in review, 2 unclassified).
5. **Descriptive Isolation:** All 6 descriptive questions have been completely quarantined from objective practice by the Phase 10C `isQuestionScorable` guard.

---

## 2. Comprehensive Census Table of All 10 Tier 2 Papers

| # | Paper File Name | Mode | Status / Purpose | Total Questions | Scorable (Provisional) | Review Required | Unclassified / Uncategorized |
|:---:|---|:---:|---|:---:|:---:|:---:|:---:|
| 1 | `ssc-chsl-2022-02nov-s1-tier2.json` | CBT | Live Mock / Past Paper | 135 | 128 | 7 | 0 |
| 2 | `ssc-chsl-2022-26jun-s1-tier2.json` | CBT | Live Mock / Past Paper | 135 | 125 | 10 | 0 |
| 3 | `ssc-chsl-2023-02nov-s1-tier2.json` | CBT | Live Mock / Past Paper | 135 | 126 | 9 | 0 |
| 4 | `ssc-chsl-2023-10jan-s1-tier2.json` | CBT | Live Mock / Past Paper | 135 | 124 | 10 | 1 (`q27`) |
| 5 | `ssc-chsl-2024-18nov-s1-tier2.json` | CBT | Live Mock / Past Paper | 135 | 126 | 8 | 1 (`q3`) |
| 6 | `ssc-chsl-2025-10apr-s1-tier2.json` | CBT | Live Mock / Past Paper | 135 | 125 | 10 | 0 |
| 7 | `ssc-chsl-2019-14feb-tier2-descriptive.json` | Pen-Paper | Descriptive Writing (Essay + Letter) | 2 | 0 | 0 | 0 (Excluded) |
| 8 | `ssc-chsl-2020-09jan-tier2-descriptive.json` | Pen-Paper | Descriptive Writing (Essay + Letter) | 2 | 0 | 0 | 0 (Excluded) |
| 9 | `ssc-chsl-2021-18sep-tier2-descriptive.json` | Pen-Paper | Descriptive Writing (Essay + Letter) | 2 | 0 | 0 | 0 (Excluded) |
| 10 | `ssc-chsl-2020-01jan-s1-tier2.json` | N/A | Historical Empty Placeholder | 0 | 0 | 0 | 0 |
| **—** | **Totals Across All 10 Papers** | **Mixed** | **Complete Tier 2 Census** | **816** | **754** | **54** | **2** |

---

## 3. Mathematical Reconciliation Proof

The relationship between the various reported metrics is proved by the following exact equation:

$$\begin{aligned}
\text{Total Tier 2 Questions} &= \text{CBT Questions} + \text{Descriptive Questions} + \text{Placeholder Questions} \\
&= (6 \times 135) + (3 \times 2) + 0 \\
&= 810 + 6 + 0 \\
&= \mathbf{816}
\end{aligned}$$

For the 810 CBT questions:
$$\begin{aligned}
\text{Total CBT Questions} &= \text{Scorable Provisional} + \text{Review Required} + \text{Unclassified} \\
&= 754 + 54 + 2 \\
&= \mathbf{810}
\end{aligned}$$

For the practice pool:
$$\begin{aligned}
\text{Eligible Tier 2 Practice Questions} &= \text{CBT Scorable Provisional} \\
&= \mathbf{754}
\end{aligned}$$

### Why Previous Reports Showed Discrepancies:
- **Phase 7 & 8:** Counted $6 \times 135 = 810$ questions because only CBT papers were considered when calculating online test simulations.
- **Phase 9:** Counted the raw JSON file question array lengths on disk, arriving at $810 + 6 = 816$ questions.
- **Phase 10B:** Stated both 810 and 816 without providing the explicit bridge between CBT, descriptive, and placeholder papers.
- **Phase 10C Resolution:** The table above provides the complete, unambiguous reconciliation. 816 is the raw question count on disk; 810 is the CBT question count; 754 is the scorable provisional question count eligible for student topic practice.

---

## 4. Verification of the 135-Question CBT Structure

Each of the 6 CBT papers adheres strictly to the official SSC CHSL Tier 2 exam blueprint introduced in the 2022 notification:
- **Section I (Module 1): Mathematical Abilities** — 30 questions (90 marks)
- **Section I (Module 2): Reasoning and General Intelligence** — 30 questions (90 marks)
- **Section II (Module 1): English Language and Comprehension** — 40 questions (120 marks)
- **Section II (Module 2): General Awareness** — 20 questions (60 marks)
- **Section III (Module 1): Computer Knowledge Module** — 15 questions (45 marks)
- **Total:** $30 + 30 + 40 + 20 + 15 = \mathbf{135}$ questions (360 + 45 = 405 marks).

Every one of the 6 CBT papers contains exactly these sections with exactly these question counts.

---

## 5. Descriptive Writing Handling

Prior to 2022, SSC CHSL Tier 2 was a conventional offline pen-and-paper examination consisting of:
- Question 1: Essay writing (200–250 words)
- Question 2: Letter or application writing (150–200 words)

Three historical papers representing this format are preserved in the repository:
- `ssc-chsl-2019-14feb-tier2-descriptive.json`
- `ssc-chsl-2020-09jan-tier2-descriptive.json`
- `ssc-chsl-2021-18sep-tier2-descriptive.json`

### Defensive Scorable Guard:
Because descriptive prompts cannot be automatically scored by the objective MCQ engine (and in `ssc-chsl-2021-18sep` were incorrectly tagged with objective topics), Phase 10C implemented:
```typescript
if (q.questionType === 'DESCRIPTIVE') {
  return false;
}
```
in `TopicPracticeService.isQuestionScorable`. This guarantees that:
- These 6 questions are completely ignored when generating topic practice tests.
- Students will never be presented with an essay or letter prompt expecting an A/B/C/D multiple-choice answer.

---

## 6. Audit Sign-off

The SSC CHSL Tier 2 arithmetic discrepancy is 100% resolved. All 10 papers, 816 total questions, 810 CBT questions, 6 descriptive questions, and 754 scorable provisional questions have been forensically verified and proven in code and regression tests.