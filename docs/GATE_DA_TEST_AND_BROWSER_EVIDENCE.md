# MOCK.AI — GATE DA PREPARATION SYSTEM: TEST & BROWSER EVIDENCE

**Author:** QA Director & Independent Verification Lead  
**Scope:** Automated Test Execution, UI Integration, Real-Browser Verification  
**Date:** November 2026  

---

## 1. Automated Test Suite Execution Summary

The GATE DA Personal Preparation System is validated across three levels of automated testing: Store Unit Tests, Practice Bridge Integration Tests, and React/JSDOM UI Integration Tests.

```
========================================================================================
Test File                                              Tests    Duration    Status
========================================================================================
src/services/gateDa/gateDaPreparationStore.test.ts       11       8ms       PASS
src/services/gateDa/gateDaPracticeBridge.test.ts          6       7ms       PASS
src/screens/gateDa/GateDaPreparation.test.tsx             6     186ms       PASS
----------------------------------------------------------------------------------------
TOTAL GATE DA TEST SUITES                                23    ~201ms       100% PASS
========================================================================================
```

### 1.1 Test Suite Breakdown
1. **`gateDaPreparationStore.test.ts` (11 Tests):**
   - Invariant: Correctly initializes 196 canonical topics across 8 official subjects.
   - Invariant: Correctly maps all 8 official sections (`gate_da_sec_1` to `sec_8`).
   - Tracks 7-stage study status state progression (`NOT_STARTED` to `MASTERED`).
   - Manages external learning resources (CRUD operations on YouTube, books, courses).
   - Manages personal Markdown study notes with timestamps.
   - Records practice attempts, computing accuracy and duration.
   - Records mock test results, triggering automated status promotions.
   - Manages Mistake Notebook entries, tracking unresolved count and resolution toggles.
   - Toggles question bookmarks for spaced revision.
   - Intelligent next-topic recommender prioritizing weak topics.
   - State export and import portability.
2. **`gateDaPracticeBridge.test.ts` (6 Tests):**
   - Invariant: Retrieves authentic questions for populated topics and strictly excludes quarantined question `gate-2024-da-q16`.
   - Invariant: Honestly returns 0 questions for empty topics without injecting synthetic questions.
   - Invariant: Honestly returns 0 questions when `VERIFIED_ONLY` trust mode is requested.
   - Assembles valid `ExamPaper` with official GATE marking scheme (+1 / -0.33).
   - Generates timed mock test with 3 minutes per question pacing.
   - Processes completed session: computes negative deductions and auto-logs mistakes.
3. **`GateDaPreparation.test.tsx` (6 Tests):**
   - Renders Dashboard with hero banner, 6 metrics cards, and 8 subject cards.
   - Navigates to Subject View, filtering by keyword and question population.
   - Navigates to Topic Detail Hub, changes study status, and saves Markdown notes.
   - Launches Topic Practice, verifying paper generation callback.
   - Launches Timed Mock Test, verifying countdown duration.
   - Navigates to Mistake Notebook and marks errors as resolved.

---

## 2. Real-Browser Verification Journeys (1 to 7)

An independent browser agent was deployed against the active web server at `http://127.0.0.1:3000/#gate_da_prep` to execute 7 full candidate journeys.

---

### Journey 1: Dashboard Overview & Metrics

- **Target Route:** `http://127.0.0.1:3000/#gate_da_prep`
- **Visual Inspection:**
  - Hero header renders: *"GATE Data Science & Artificial Intelligence (DA)"* with sub-badge *"Official Syllabus • 196 Topics • 2024 & 2025 Authentic Papers"*.
  - Metrics row verified:
    - Syllabus Topics: **196** (90 with authentic PYQs).
    - Overall Progress: **0%** (0 active).
    - Practiced / Tested: **0** (0 Mastered).
    - Practice Accuracy: **0%** (Across all sessions).
    - Mistake Notebook: **0** unresolved (0 total logged).
    - Revision Queue: **0** (0 weak topics).
  - All 8 official subject cards rendered with section pills and topic counts:
    - Section 1: Probability and Statistics (42 Topics)
    - Section 2: Linear Algebra (21 Topics)
    - Section 3: Calculus and Optimization (8 Topics)
    - Section 4: Programming, Data Structures and Algorithms (17 Topics)
    - Section 5: Database Management and Warehousing (18 Topics)
    - Section 6: Machine Learning (27 Topics)
    - Section 7: Artificial Intelligence (13 Topics)
    - Section 8: General Aptitude (50 Topics)
- **Screenshot Evidence:**
  [journey1_dashboard.png](file:///Users/shivarampatel/.gemini/antigravity/brain/1fb741dd-85d1-419b-8273-589bcbfcbbe2/browser_evidence/gate_da_prep/journey1_dashboard.png)

---

### Journey 2: Subject Explorer & Topic Filtering

- **Target View:** Section 2 — Linear Algebra (`subjectId = 'linear_algebra'`)
- **Visual Inspection:**
  - Header verified: Section 2, 21 official topics, 9 populated with authentic questions, 12 honest syllabus topics without PYQs.
  - Search filter verified: typing `"eigen"` dynamically filters the list to exactly 2 topics:
    - **Topic #56: Eigenvalues** (4 Authentic PYQs, GATE 2024 & 2025).
    - **Topic #57: Eigenvectors** (1 Authentic PYQ).
  - Question Availability filter verified: switching to *"With Authentic PYQs (9)"* displays only the 9 populated topics.
- **Screenshot Evidence:**
  [journey2_subject_view.png](file:///Users/shivarampatel/.gemini/antigravity/brain/1fb741dd-85d1-419b-8273-589bcbfcbbe2/browser_evidence/gate_da_prep/journey2_subject_view.png)

---

### Journey 3: Topic Detail & Study Hub

- **Target View:** Topic #56 Eigenvalues (`gate_da_t056_eigenvalues`)
- **Visual Inspection:**
  - Header shows: *"Topic #56 • Linear Algebra • Section 2 — Linear Algebra"*.
  - Official keywords rendered: `eigenvalues`, `eigenvalue`, `characteristic polynomial`, `det(A - lambda I) = 0`.
  - Authentic Question Corpus badge: **4 Questions (GATE 2024 / 2025 Authentic)**.
  - Study Status state machine tested: clicked `"Studied"`; badge updated instantly.
  - Personal Notes tested: typed Markdown equations (`Trace(A) = sum(eigenvalues)`, `Det(A) = prod(eigenvalues)`), clicked `"Save Notes"`, received green confirmation *"✓ Saved successfully"*.
  - External Resources tested: added `"Gilbert Strang MIT 18.06 Lecture 21"` with MIT OCW URL; resource card appeared with video icon and clickable external link.
- **Screenshot Evidence:**
  [journey3_topic_hub.png](file:///Users/shivarampatel/.gemini/antigravity/brain/1fb741dd-85d1-419b-8273-589bcbfcbbe2/browser_evidence/gate_da_prep/journey3_topic_hub.png)

---

### Journey 4: Topic Practice Session & Authentic Questions

- **Target View:** Topic Practice Player (`paperId = 'practice_gate_da_gate_da_t056_eigenvalues_*'`)
- **Visual Inspection:**
  - Practice tab rendered with trust mode selector: `"Verified + Provisional"` active by default.
  - Clicked *"Start Topic Practice (4 Questions) →"*.
  - Exam Player loaded with authentic GATE DA question:
    - *Statement:* `"Consider the matrix M = [2 3; -1 1]. Which ONE of the following statements is TRUE?"*
    - Options: A (real and non-negative), B (complex conjugate pairs), C, D.
    - Official marking scheme: `+1 / -0.33`.
    - Section header: `Linear Algebra • Eigenvalues • MCQ (Single Choice)`.
- **Screenshot Evidence:**
  [journey4_practice_player.png](file:///Users/shivarampatel/.gemini/antigravity/brain/1fb741dd-85d1-419b-8273-589bcbfcbbe2/browser_evidence/gate_da_prep/journey4_practice_player.png)

---

### Journey 5: Timed Mock Test & Official Scoring

- **Target View:** Timed Mock Test Player & Scorecard
- **Visual Inspection:**
  - Clicked *"Launch Timed Mock Test (12 mins) ⏱️"*.
  - Verified active timer countdown starting at 12:00 (3 min/question pace).
  - Selected Option A on Question 1, clicked *"Save & Next"*, then *"Submit Examination"*.
  - Exam results scorecard verified:
    - **Paper Title:** `GATE DA Timed Mock Test: Eigenvalues`
    - **Net Score (After Negative Deductions):** `-0.33 / 5 Marks`
    - **Marking Disclaimer:** *"Calculated at +1 marks per correct answer and -0.33 marks per incorrect answer."*
    - **Telemetry:** Correct: 0 (+0), Incorrect: 1 (-0.33), Unattempted: 3, Accuracy: 0%.
    - **Topic Performance Table:** Identifies `Eigenvalues: Focus Needed` (0% accuracy, score -0.33).
- **Screenshot Evidence:**
  [journey5_mock_results.png](file:///Users/shivarampatel/.gemini/antigravity/brain/1fb741dd-85d1-419b-8273-589bcbfcbbe2/browser_evidence/gate_da_prep/journey5_mock_results.png)

---

### Journey 6: Mistake Notebook & Concept Remediation

- **Target View:** Mistake Notebook (`#gate_da_prep` $\to$ Mistakes)
- **Visual Inspection:**
  - Dashboard badge updated to: *"Mistake Notebook → 1 unresolved (1 total logged)"*.
  - Mistake Notebook displays the failed question: `gate-2024-da-q13`.
  - Question preview rendered: `Consider the matrix M = [2 3; -1 1]...`
  - Inline editing verified:
    - Documented Misunderstood Concept: *"Discriminant check: b^2 - 4ac < 0 implies complex conjugate pairs."*
    - Documented Notes: *"Forgot that real matrices can have complex eigenvalues when discriminant is negative."*
    - Clicked *"Save Changes"*.
  - Resolution toggle verified: clicked *"Mark as Resolved"*; entry updated to green background with badge *"✓ Resolved"*, unresolved counter decremented to 0.
- **Screenshot Evidence:**
  [journey6_mistake_notebook.png](file:///Users/shivarampatel/.gemini/antigravity/brain/1fb741dd-85d1-419b-8273-589bcbfcbbe2/browser_evidence/gate_da_prep/journey6_mistake_notebook.png)

---

### Journey 7: Revision Hub & Analytics

- **Target View:** Revision Hub & Analytics View
- **Visual Inspection:**
  - Revision Hub displays Topic #56 Eigenvalues under *"Topics Flagged for Revision"* (auto-flagged due to $< 50\%$ test score).
  - Action button: `"Revise Now →"`.
  - Analytics View displays:
    - Overall Syllabus Coverage: 1% (1 topic active).
    - Practice Accuracy: 0%.
    - Subject-by-Subject Breakdown table listing all 8 official sections with topics count, populated count, studied count, and completion progress bars.
    - Data Management controls: `"Export Backup (JSON)"` and `"Restore Backup"`.
- **Screenshot Evidence:**
  [journey7_revision_analytics.png](file:///Users/shivarampatel/.gemini/antigravity/brain/1fb741dd-85d1-419b-8273-589bcbfcbbe2/browser_evidence/gate_da_prep/journey7_revision_analytics.png)

---

## 3. Evidence Index Table

| Journey | Focus Area | Route / View | Evidence File |
| :---: | :--- | :--- | :--- |
| **J1** | Dashboard Overview & Metrics | `#gate_da_prep` | [journey1_dashboard.png](file:///Users/shivarampatel/.gemini/antigravity/brain/1fb741dd-85d1-419b-8273-589bcbfcbbe2/browser_evidence/gate_da_prep/journey1_dashboard.png) |
| **J2** | Subject Explorer & Filtering | `#gate_da_prep` (Linear Algebra) | [journey2_subject_view.png](file:///Users/shivarampatel/.gemini/antigravity/brain/1fb741dd-85d1-419b-8273-589bcbfcbbe2/browser_evidence/gate_da_prep/journey2_subject_view.png) |
| **J3** | Topic Hub (Status, Notes, Resources) | `#gate_da_prep` (Topic #56) | [journey3_topic_hub.png](file:///Users/shivarampatel/.gemini/antigravity/brain/1fb741dd-85d1-419b-8273-589bcbfcbbe2/browser_evidence/gate_da_prep/journey3_topic_hub.png) |
| **J4** | Topic Practice & Authentic Questions | `#exam_player` (Practice) | [journey4_practice_player.png](file:///Users/shivarampatel/.gemini/antigravity/brain/1fb741dd-85d1-419b-8273-589bcbfcbbe2/browser_evidence/gate_da_prep/journey4_practice_player.png) |
| **J5** | Timed Mock Test & Scoring | `#exam_results` (Mock) | [journey5_mock_results.png](file:///Users/shivarampatel/.gemini/antigravity/brain/1fb741dd-85d1-419b-8273-589bcbfcbbe2/browser_evidence/gate_da_prep/journey5_mock_results.png) |
| **J6** | Mistake Notebook & Resolution | `#gate_da_prep` (Mistakes) | [journey6_mistake_notebook.png](file:///Users/shivarampatel/.gemini/antigravity/brain/1fb741dd-85d1-419b-8273-589bcbfcbbe2/browser_evidence/gate_da_prep/journey6_mistake_notebook.png) |
| **J7** | Revision Hub & Analytics | `#gate_da_prep` (Analytics) | [journey7_revision_analytics.png](file:///Users/shivarampatel/.gemini/antigravity/brain/1fb741dd-85d1-419b-8273-589bcbfcbbe2/browser_evidence/gate_da_prep/journey7_revision_analytics.png) |
