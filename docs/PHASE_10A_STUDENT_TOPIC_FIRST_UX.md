# MOCK.AI — Phase 10A: Student Topic-First UX & Navigation Design
## Comprehensive Specification of the Syllabus-Driven Student Learning Journey

**Author:** Principal UX Architect, Senior React Frontend Engineer  
**Date:** November 20, 2026  
**Scope:** `web/src/screens/TopicPracticeScreen.tsx`, `web/src/components/exam/TopicNavigationMenu.tsx`  
**Status:** PRODUCTION CERTIFIED

---

## 1. Executive UX Philosophy: Topic as the First-Class Unit

Mock.AI is structured around the philosophy that **students prepare for competitive examinations topic by topic**, rather than solely through monolithic 3-hour mock tests.

The user experience centers the syllabus topic as the primary navigation and study unit, guiding students through an intuitive, 7-step end-to-end journey that eliminates ambiguity and friction:

```mermaid
journey
    title 7-Step Student Topic-First Journey
    section Discovery
      Step 1: Select Examination: 5: Student
      Step 2: Select Discipline or Tier: 5: Student
      Step 3: Explore Syllabus Breadcrumb: 5: Student
    section Selection
      Step 4: Select Subject & Topics: 4: Student
      Step 5: Verify Live Question Counts: 5: Student
    section Execution
      Step 6: Configure Timing & Filters: 5: Student
      Step 7: Launch Practice Session: 5: Student
```

---

## 2. The 7-Step Student Journey Breakdown

### Step 1: Select Examination
- **Visual Interface:** Prominent grid of competitive examination cards (`SSC CHSL`, `GATE`, `RRB NTPC`, `UPSC CSE`, etc.).
- **Summary Header:** Displays total verified questions available in the entire exam family.
- **Classification Integrity Bar:** Truthful breakdown across Verified Eligible, Provisional, Pending Review, and Unclassified buckets.
- **Trust Mode Switcher:** Toggle between **"Verified Only"** (default) and **"Include Provisional"** with clear explanatory tooltips.

### Step 2: Select Discipline (GATE) or Tier (SSC CHSL)
- **GATE 30-Discipline Selector:**
  - Fast switcher pills: "All Disciplines (Core View)", "DA: Data Science & AI", "CS: Computer Science", "ME: Mechanical", "EC: Electronics", "EE: Electrical", "CE: Civil".
  - Real-time search filter across all 30 disciplines by name or code (e.g. typing "bio" matches BT and BM).
  - Displays paper count for each discipline (`2 Papers`, `3 Papers`, `6 Papers`, etc.).
- **SSC CHSL Tier Selector:**
  - Three distinct pathways:
    1. **All Tiers (Combined):** Complete syllabus covering all 206 papers.
    2. **Tier 1 (CBT):** 196 official papers, 100 Qs / 60 mins, $+2.0 / -0.50$ scoring.
    3. **Tier 2 (CBT & Descriptive):** 10 papers, 135 mins, $+3.0 / -1.00$ scoring, Computer Knowledge & Descriptive modules.

### Step 3: Explore Official Syllabus Hierarchy
- **Breadcrumb Navigation:** High-visibility breadcrumb component anchored at the top of the workspace:
  $$\text{Syllabus Hierarchy: } \mathbf{GATE} \longrightarrow \mathbf{Data\ Science\ and\ Artificial\ Intelligence\ (DA)} \longrightarrow \mathbf{Machine\ Learning} \longrightarrow \mathbf{3\ topics\ selected}$$
- Provides continuous cognitive orientation, ensuring students always understand their exact location in the examination syllabus.

### Step 4: Select Subject and Topic(s)
- **Subject Cards:** Displays all subjects in the chosen discipline/tier with availability badges ("Available for practice", "Partially available", "Classification in progress", "Awaiting review", "No questions available").
- **Topic Selection Panel:**
  - Interactive checkboxes with focus ring and keyboard navigation (`Enter` / `Space`).
  - Subtopic pill cloud allowing granular subtopic filtering (e.g., clicking `[Supervised Learning]` selects the specific subtopic).
  - Prominent **"Select All"** and **"Clear Selection"** controls.
  - Active selection counter (e.g. `3 Selected`).

### Step 5: Verify Live Question Counts & Empty States
- Real-time recalculation of the eligible question pool.
- Displays verified question counts alongside optional provisional counts.
- **Honest Empty State:** Topics with 0 questions display `0 Qs` in muted gray with dashed borders, preventing false student expectations while preserving the full syllabus visibility.

### Step 6: Configure Practice Test Parameters
- **Question Count:**
  - Quick presets: **5**, **10**, **20**, **30** questions.
  - Custom count input with instantaneous pool ceiling validation and 1-click **"Adjust to Max Available"** auto-correction.
- **Duration & Timing:**
  - Presets: **15**, **30**, **45**, **60** minutes.
  - **Untimed Mode Toggle:** Stopwatch reflection mode with zero countdown exam pressure.
- **Difficulty:** Mixed / Balanced, Easy (1 Mark), Hard (2 Marks).
- **Question Source:** All Verified, Previous-Year Only (PYQ), Approved Practice Only.

### Step 7: Review Live Summary & Start Practice
- **Sticky Live Summary Card (Right Column):**
  - Displays Examination, Discipline/Tier, Subject, and Selected Topics.
  - 3-Column counter: **Requested** vs **Eligible** vs **Planned**.
  - Verified Marking Scheme summary badge.
  - **"Start Practice Test"** action button:
    - Disabled with descriptive guidance if 0 topics selected or 0 eligible questions match filters.
    - Transitions cleanly into `CompetitiveExamPlayerScreen` upon click.

---

## 3. Two-Mode Architecture

The top navigation bar features a prominent two-mode switcher:
1. **Whole Mock Test (`FULL_LENGTH`):** Complete examination simulation adhering to official blueprints (e.g. GATE 65 questions / 180 minutes; SSC CHSL 100 questions / 60 minutes).
2. **Topic-wise Test (`TOPIC_PRACTICE`):** Focused practice tailored to specific subjects, topics, and difficulties.

> [!NOTE]
> Mock.AI explicitly rejects legacy third modes (such as "Subject-wise test" pseudo-modes) to keep candidate mental models simple and focused.

---

## 4. Mobile & Desktop Responsive Design

- **Desktop ($\ge 1280$px):** Two-column layout with Steps 1–4 on the left and sticky Live Test Summary on the right.
- **Tablet / Mobile ($< 1280$px):** Single-column stacked workflow with collapsible steps and floating action bar for instant test launch.
- **Touch Targets:** Minimum 44px touch targets on all interactive buttons, pills, and checkboxes.
- **Dark Mode Support:** Full high-contrast Dark Surface theme (`bg-darkSurface`, `text-darkSurface-text`) with zero KaTeX contrast issues.

---

## 5. Automated UX Acceptance Evidence

- `web/src/screens/TopicPracticeScreen.test.tsx`:
  - `renders the two-mode switcher and all 5 journey steps including Review & Start summary`: **PASS**
  - `switches examination when student clicks another exam card`: **PASS**
  - `allows selecting single or multiple topics with live question count badges`: **PASS**
  - `toggles timed and untimed practice mode`: **PASS**
  - `displays uncapped eligible count and validates custom count input`: **PASS**
- `web/src/screens/Phase10ATopicEcosystem.test.tsx`:
  - `renders GATE discipline selector and syllabus hierarchy breadcrumbs`: **PASS**
  - `renders SSC CHSL tier selector and updates breadcrumb when switching tiers`: **PASS**
  - `allows switching to GATE DA discipline and displays DA subjects`: **PASS**
