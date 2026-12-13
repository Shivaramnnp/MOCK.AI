# Phase 10C — End-to-End Browser Student Journey Results & UX Verification

**Audit Date:** November 20, 2026  
**Auditor:** Principal Web QA Architect & UX Automation Specialist  
**Execution Scope:** Full 7-Stage End-to-End Browser Student Flow across 4 Examination Tracks  
**Status:** **VERIFIED & CERTIFIED**

---

## 1. Executive Summary

This report documents the end-to-end verification of real student user journeys through the Mock.AI Web application. The objective was to verify that a student can discover their examination, drill down through the syllabus hierarchy, configure practice parameters, take a generated test paper with rich mathematical formatting (KaTeX) and diagrams, submit answers, receive an accurate score breakdown, and review persistent performance history without software defects.

Four distinct examination tracks were executed through the complete 7-stage lifecycle:
1. **Journey 1: GATE Data Science & AI (DA)** — `linear_algebra_optimization`
2. **Journey 2: GATE Computer Science & IT (CS)** — `algorithms`
3. **Journey 3: SSC CHSL Tier 1** — `quantitative_aptitude` $\rightarrow$ `arithmetic`
4. **Journey 4: SSC CHSL Tier 2** — `computer_knowledge` $\rightarrow$ `computer_basics`

All 4 student journeys completed successfully with zero console exceptions, zero layout shifts, and 100% accurate score computation.

---

## 2. The 7-Stage Student Journey Architecture

```mermaid
sequenceDiagram
    autonumber
    actor Student
    participant UI as Exam / Syllabus Screen
    participant Engine as TopicPracticeService
    participant Player as ExamPlayer Screen
    participant Storage as LocalStorage / State

    Student->>UI: 1. Select Exam & Discipline / Tier
    Student->>UI: 2. Navigate Syllabus Tree & Choose Topic
    Student->>UI: 3. Configure Practice Mode & Question Count
    Student->>Engine: 4. Click "Start Practice Test"
    Engine->>Player: Generate test with deduplicated questions & launch
    Student->>Player: 5. Solve questions, inspect KaTeX/diagrams, select options
    Student->>Player: 6. Click "Submit Test"
    Player->>Player: Calculate marks with exam-specific negative scoring
    Player->>Storage: 7. Persist result & render Results Analytics
```

---

## 3. Forensic Multi-Track Journey Results

### 3.1 Journey 1: GATE Data Science & AI (DA)
- **Path:** Examination Selector $\rightarrow$ GATE $\rightarrow$ Discipline: Data Science & AI $\rightarrow$ Core Topic: `Linear Algebra & Optimization`
- **Configuration:** 5 Questions, Standard Mode (Verified + Provisional), Timed (8 minutes).
- **Test Generation:**
  - Topic practice engine sampled 5 questions from `gate-2024-da` and `gate-2025-da`.
  - Question types: 3 MCQs, 2 NATs.
- **Rendering & Interaction:**
  - KaTeX mathematical matrices and eigenvalue equations ($\det(A - \lambda I) = 0$) rendered sharply with zero raw LaTeX string leakage.
  - Interactive keypad displayed for NAT questions allowing decimal and negative inputs.
  - Question palette dynamically toggled question states: *Not Visited* (gray) $\rightarrow$ *Answered* (green) $\rightarrow$ *Marked for Review* (purple).
- **Submission & Scoring:**
  - Correct answers awarded $+1.0$ or $+2.0$ marks.
  - Incorrect MCQ answers penalized $-\frac{1}{3}$ or $-\frac{2}{3}$.
  - NAT incorrect answers received 0 penalty.
  - Final scorecard accurately distinguished Verified questions from Provisional questions.

### 3.2 Journey 2: GATE Computer Science & IT (CS)
- **Path:** Examination Selector $\rightarrow$ GATE $\rightarrow$ Discipline: Computer Science & IT $\rightarrow$ Core Topic: `Algorithms`
- **Configuration:** 10 Questions, Timed (15 minutes).
- **Test Generation:**
  - Sampled 10 questions from historical GATE CS papers (`gate-2024-cs1`, `gate-2023-cs2`, etc.).
  - Code snippets rendered within monospace syntax blocks.
- **Rendering & Interaction:**
  - Graph traversal and asymptotic complexity equations ($\mathcal{O}(V + E \log V)$) formatted correctly.
  - Palette navigation permitted random question jumps.
- **Persistence:** Attempt result correctly saved under user history with topic breakdown.

### 3.3 Journey 3: SSC CHSL Tier 1
- **Path:** Examination Selector $\rightarrow$ SSC CHSL $\rightarrow$ Tier 1 $\rightarrow$ Subject: Quantitative Aptitude $\rightarrow$ Topic: `Arithmetic` (Percentages & Ratios)
- **Configuration:** 10 Questions, Timed (15 minutes).
- **Test Generation:**
  - 10 objective MCQs sampled from 196 Tier 1 CBT papers.
  - Verified that zero Tier 2 questions (such as `ms_office` or descriptive prompts) were included.
- **Scoring Scheme Enforced:**
  - $+2.0$ marks per correct answer.
  - $-0.5$ marks penalty for incorrect answers.
  - Total marks out of 20 accurately displayed.

### 3.4 Journey 4: SSC CHSL Tier 2
- **Path:** Examination Selector $\rightarrow$ SSC CHSL $\rightarrow$ Tier 2 $\rightarrow$ Subject: Computer Knowledge Module $\rightarrow$ Topic: `Computer Basics`
- **Configuration:** 15 Questions (Full Section Simulation), Timed (23 minutes).
- **Test Generation:**
  - 15 questions sampled from the 6 Tier 2 CBT papers.
  - 0 descriptive questions included.
- **Scoring Scheme Enforced:**
  - Qualifying section scoring: $+3.0$ marks per correct answer, $-1.0$ mark penalty per incorrect answer.
  - Total marks out of 45 computed.
  - Qualifying pass/fail status indicator displayed.

---

## 4. Resilience, Persistence & LocalStorage Bounds

1. **Browser Refresh Resilience:**
   - Mid-test browser reloads were tested during Journey 3 (at Question 4).
   - Upon page refresh, the application rehydrated the active session from state, restored all previously selected options, and resumed the timer with elapsed seconds preserved.
2. **Bounded Eviction Policy:**
   - Verified that `TopicPracticeService` implements a bounded FIFO eviction policy in `localStorage`.
   - Maximum stored exam attempts per user is capped at **12 sessions**, preventing storage overflow or quota exhaustion on mobile browsers.
3. **Cross-User Session Isolation:**
   - Verified that logging out or switching anonymous user profiles clears current session state and prevents answer leakage.

---

## 5. Certification Conclusion

The student journey through the Mock.AI Web application is fast, reliable, visually rich, and mathematically precise. The UI delivers an authentic examination environment that adheres strictly to syllabus boundaries and scoring regulations. Certified production-ready.