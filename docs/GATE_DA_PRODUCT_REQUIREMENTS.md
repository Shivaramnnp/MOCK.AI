# MOCK.AI — GATE DA PREPARATION SYSTEM: PRODUCT REQUIREMENTS

**Author:** Principal Product Architect  
**Audience:** GATE Data Science & Artificial Intelligence Aspirants, QA Engineers, Web Architects  
**Target Examination:** GATE Data Science & Artificial Intelligence (DA)  
**Date:** November 2026  

---

## 1. Product Vision & Persona

### 1.1 The Candidate Persona
The user is a serious candidate personally preparing for the official Graduate Aptitude Test in Engineering in Data Science and Artificial Intelligence (GATE DA). The candidate requires:
- Exhaustive visibility into the official 196-topic syllabus.
- High-fidelity practice with authentic questions from past official examinations (2024 & 2025).
- A structured environment to record personal notes, formulas, and external textbook / video references.
- Objective measurement of mastery under strict timed examination conditions.
- Systematic elimination of conceptual mistakes through an automated mistake notebook.

### 1.2 Core Product Proposition
Mock.AI transforms from a simple mock test player into a **comprehensive, topic-first personal preparation system** where every topic in the official syllabus is an active learning hub.

---

## 2. Core Candidate Preparation Workflow

```mermaid
flowchart TD
    A["GATE DA Dashboard (#gate_da_prep)"] --> B["Select Official Subject (1 of 8)"]
    B --> C["Select Syllabus Topic (1 of 196)"]
    C --> D["Topic Study Hub"]
    D --> D1["Curate External Resources\n(Books, Videos, Courses)"]
    D --> D2["Record Personal Notes\n(Markdown Formulas & Invariants)"]
    D --> D3["Update Study Status\n(Not Started -> Studied)"]
    D --> E["Topic Practice Session"]
    D --> F["Timed Topic Mock Test"]
    E --> G["Automatic Mistake Detection"]
    F --> G
    G --> H["Mistake Notebook\n(Misunderstood Concept & Notes)"]
    H --> I["Revision Queue & Re-Attempt"]
    I --> J["Topic Mastery (>= 85% Score)"]
```

---

## 3. Detailed Functional Requirements

### FR-1: 196-Topic Canonical Syllabus Hierarchy
- The system must display all 196 official topics categorized under the 8 official GATE DA subjects:
  1. `probability_and_statistics` (Section 1 — 42 topics)
  2. `linear_algebra` (Section 2 — 21 topics)
  3. `calculus_and_optimization` (Section 3 — 8 topics)
  4. `programming_data_structures_and_algorithms` (Section 4 — 17 topics)
  5. `database_management_and_warehousing` (Section 5 — 18 topics)
  6. `machine_learning` (Section 6 — 27 topics)
  7. `artificial_intelligence` (Section 7 — 13 topics)
  8. `general_aptitude` (Section 8 — 50 topics)
- Each topic must clearly display its official serial number (#1 to #196), canonical name, keywords, and authentic question availability.

### FR-2: Study Status Progression
- Each topic must support a 7-stage state machine:
  1. `NOT_STARTED`: Initial default.
  2. `IN_PROGRESS`: Currently watching lectures or reading chapters.
  3. `STUDIED`: Theory completed; ready for authentic practice.
  4. `PRACTICED`: Attempted practice questions.
  5. `TEST_COMPLETED`: Finished a timed topic mock test.
  6. `NEEDS_REVISION`: Accuracy $< 50\%$ or candidate manual flag.
  7. `MASTERED`: Consistent $\ge 85\%$ accuracy on authentic questions.
- Status changes must persist immediately and update overall syllabus metrics in real time.

### FR-3: External Learning Resources Manager
- Candidates must be able to curate external learning references per topic:
  - Supported types: `BOOK`, `YOUTUBE`, `COURSE`, `OFFICIAL_DOC`, `NOTES`, `OTHER`.
  - Stored fields: Title, Type, URL or citation reference, timestamp.
  - Interactive delete and direct external link opening.

### FR-4: Personal Markdown Study Notes
- Each topic must provide a persistent Markdown editor for formulas, derivations, theorems, and candidate invariants.
- Notes must auto-save with a timestamp and visual confirmation badge.

### FR-5: Authentic Topic Practice Engine
- The practice launcher must retrieve authentic questions mapped to the selected topic.
- Trust Modes supported:
  - `Verified + Provisional` (Default): Gives access to all 129 authentic questions across 90 populated topics.
  - `Verified Only`: Honestly returns 0 questions without fabricating data.
- Source Modes supported:
  - `All Authentic Questions`
  - `Mistakes Only` (filters to candidate's recorded mistakes for this topic)
  - `Bookmarks Only` (filters to bookmarked questions)
- Untimed mode checkbox to allow stress-free problem solving.

### FR-6: Timed Mock Test Engine
- Must simulate authentic GATE DA exam conditions:
  - Pacing: 3 minutes per question.
  - Official marking scheme:
    - 1-mark MCQ: +1.0 / -0.33
    - 2-mark MCQ: +2.0 / -0.66
    - MSQ & NAT: +1.0 or +2.0 / 0 negative
  - Real-time countdown timer.

### FR-7: Automated Mistake Notebook
- Every question answered incorrectly during a practice or mock session must automatically be logged in the candidate's Mistake Notebook.
- Stored attributes: Question ID, Topic ID, Subject ID, Question Preview, Misunderstood Concept, Candidate Notes, Resolution Status.
- Actions: Mark as Resolved, Reopen, Edit explanation notes, Launch re-attempt.

### FR-8: Spaced Revision Hub
- Aggregates all topics marked `NEEDS_REVISION`, all bookmarked questions, and all unresolved mistakes into a single remediation workspace.

### FR-9: Analytics & Local Data Management
- Provides subject-by-subject syllabus coverage table.
- Overall readiness percentage and practice accuracy.
- Complete data portability:
  - Export state to JSON backup file.
  - Restore state from backup JSON.
  - Factory reset progress with confirmation.
