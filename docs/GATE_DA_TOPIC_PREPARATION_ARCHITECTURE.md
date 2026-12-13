# MOCK.AI — GATE DA PREPARATION SYSTEM: TOPIC PREPARATION ARCHITECTURE

**Author:** Principal Software Architect & Senior React/TypeScript Engineer  
**Scope:** Frontend Architecture, Service Design, Component Hierarchy  
**Date:** November 2026  

---

## 1. System Overview

The GATE DA Preparation System is designed as a modular, reactive architecture within the MOCK.AI Web application. It decouples pedagogical state management (study status, external resources, personal notes, mistake tracking) from assessment execution (test player, scoring, timer, telemetry).

```mermaid
graph TD
    subgraph UI Layer ["Presentation Layer (screens/gateDa)"]
        Container["GateDaPrepContainer\n(Sub-view Routing & State Sync)"]
        Dashboard["GateDaPrepDashboard\n(Metrics, Hero, 8 Subjects)"]
        SubjectView["GateDaSubjectView\n(Syllabus List, Search, Filters)"]
        TopicDetail["GateDaTopicDetailScreen\n(Status, Resources, Notes, Test Launchers)"]
        Mistakes["GateDaMistakeNotebook\n(Error Logs, Explanations, Resolution)"]
        Revision["GateDaRevisionHub\n(Weak Topics, Bookmarks Queue)"]
        Analytics["GateDaAnalyticsView\n(Readiness, Subject Breakdown, Backup)"]

        Container --> Dashboard
        Container --> SubjectView
        Container --> TopicDetail
        Container --> Mistakes
        Container --> Revision
        Container --> Analytics
    end

    subgraph Service Layer ["Service & Integration Layer"]
        Bridge["GateDaPracticeBridge\n(Paper Generation & Result Processing)"]
        Store["GateDaPreparationStore\n(Reactive Singleton Store)"]
        PracticeService["TopicPracticeService\n(Question Filtering & Pool Assembly)"]
    end

    subgraph Storage Layer ["Persistence & Data Sources"]
        LocalStorage[("Browser LocalStorage\nmockai_gate_da_prep_v1_*")]
        Registry[("gate-da-mapping-registry.json\n(130 Mappings)")]
        Syllabus[("gate-da-196.json\n(196 Topics)")]
        Papers[("gate-2024-da.json\ngate-2025-da.json")]
    end

    Container <--> Store
    TopicDetail --> Bridge
    Bridge --> PracticeService
    Bridge --> Store
    Store <--> LocalStorage
    Store <--- Registry
    Store <--- Syllabus
    PracticeService <--- Papers
```

---

## 2. Component Design & Sub-View Coordination

### 2.1 `GateDaPrepContainer.tsx`
The top-level coordinator manages sub-view routing within `#gate_da_prep`:
- Route states: `'overview'`, `'subject'`, `'topic'`, `'mistakes'`, `'revision'`, `'analytics'`.
- Subscribes to `GateDaPreparationStore` via observer pattern (`store.subscribe()`). Any state update across tabs or components triggers instant, reactive re-render without full page reload.
- Provides `onStartTest: (paper: ExamPaper) => void` callback to smoothly transition to the authoritative `CompetitiveExamPlayerScreen`.

### 2.2 `GateDaPrepDashboard.tsx`
The candidate command center:
- **Hero Metrics Bar:** 6 key indicators (Total Syllabus Topics, Populated PYQ Count, Overall Completion %, Practice Accuracy %, Unresolved Mistakes, Bookmarks).
- **Resume Preparation Card:** Detects `lastStudiedTopicId` or intelligently recommends the next unstarted populated topic.
- **8 Official Subject Cards:** Responsive grid with progress bars and section badges.

### 2.3 `GateDaSubjectView.tsx`
Subject-level syllabus browser:
- Header with official section designation and topic accounting (Total, Populated, Empty).
- Multi-dimensional filtering:
  - Text search across topic names and official keywords.
  - Population filter: `All Topics`, `With Authentic PYQs`, `Syllabus Topics without PYQs`.
  - Status filter: `All`, `Not Started`, `In Progress`, `Studied`, `Practiced`, `Tested`, `Needs Revision`, `Mastered`.
- Topic cards showing official serial number, study badge, question count, and quick practice action.

### 2.4 `GateDaTopicDetailScreen.tsx`
The primary learning and practice hub for each topic:
- Interactive 7-stage study status selector.
- Three functional tabs:
  1. `Practice & Mock Test`: Practice launcher with trust mode gating, source filters (All, Mistakes, Bookmarks), and timed mock test launcher.
  2. `Personal Notes`: Markdown notes editor with timestamped auto-save.
  3. `External Resources`: Curated library of YouTube lectures, textbooks, courses, and documentation.

### 2.5 `GateDaMistakeNotebook.tsx`
Dedicated error elimination workspace:
- Filters between Unresolved, Resolved, and All mistakes.
- Inline editor for candidate explanation notes and misunderstood concepts.
- One-click resolution toggle and re-attempt trigger.

### 2.6 `GateDaRevisionHub.tsx`
Spaced repetition and weak topic aggregator:
- Surfaces all topics marked `NEEDS_REVISION`.
- Collects all candidate-bookmarked questions.
- Displays unresolved mistakes backlog.

### 2.7 `GateDaAnalyticsView.tsx`
Quantitative preparation audit:
- Subject-by-subject syllabus coverage table.
- JSON backup export and restore mechanisms.
- Factory reset functionality.

---

## 3. Communication and Event Flow

1. **Test Launch Flow:**
   $$\text{Candidate clicks 'Start Practice'} \longrightarrow \text{Bridge queries pool} \longrightarrow \text{Paper assembled} \longrightarrow \text{Parent launches Exam Player}$$
2. **Session Completion Flow:**
   $$\text{Exam Player submits} \longrightarrow \text{Bridge inspects responses} \longrightarrow \begin{cases} \text{Incorrect answers} \to \text{Mistake Notebook} \\ \text{Score} \to \text{Topic Practice/Mock Stats} \\ \text{Accuracy} \to \text{Auto-update Study Status} \end{cases}$$
3. **Data Portability Flow:**
   $$\text{Store State} \longleftrightarrow \text{JSON Serializer} \longleftrightarrow \text{Local Disk Backup / Restore}$$
