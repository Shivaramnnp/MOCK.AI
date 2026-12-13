# MOCK.AI — GATE DA PREPARATION SYSTEM: STUDENT PROGRESS DATA MODEL

**Author:** Data Architect & Senior TypeScript Systems Engineer  
**Scope:** Data Schema, Persistence Mechanics, Multi-User Isolation, Portability  
**Date:** November 2026  

---

## 1. Schema Specifications

The candidate preparation data model is formally defined in [`web/src/services/gateDa/gateDaTypes.ts`](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/services/gateDa/gateDaTypes.ts).

### 1.1 Study Status State Machine
```typescript
export type StudyStatus =
  | 'NOT_STARTED'      // Baseline state
  | 'IN_PROGRESS'      // Candidate actively studying theory or lectures
  | 'STUDIED'          // Theory covered, candidate ready for practice
  | 'PRACTICED'        // Attempted practice questions
  | 'TEST_COMPLETED'   // Finished timed topic mock test
  | 'NEEDS_REVISION'   // Weak concept, accuracy < 50%, or flagged for review
  | 'MASTERED';        // High-confidence topic, >= 85% score in mock test
```

### 1.2 External Learning Resource Schema
```typescript
export type ExternalResourceType =
  | 'BOOK'
  | 'YOUTUBE'
  | 'COURSE'
  | 'NOTES'
  | 'OFFICIAL_DOC'
  | 'OTHER';

export interface ExternalResource {
  id: string;               // Unique resource ID: res_${timestamp}_${random}
  title: string;            // Candidate-defined title (e.g. "MIT OCW 18.06")
  type: ExternalResourceType;
  urlOrRef: string;         // Web URL (https://...) or textbook chapter reference
  addedAt: string;          // ISO 8601 timestamp
}
```

### 1.3 Topic Progress Record
```typescript
export interface PracticeStats {
  attemptsCount: number;
  correctCount: number;
  incorrectCount: number;
  totalTimeSeconds: number;
  lastPracticedAt?: string;
}

export interface MockTestStats {
  testsCount: number;
  bestScore: number;
  latestScore: number;
  totalQuestionsAttempted: number;
  totalQuestionsCorrect: number;
  lastTestedAt?: string;
}

export interface TopicProgressRecord {
  topicId: string;                     // Canonical topic ID: gate_da_t056_eigenvalues
  subjectId: string;                   // Official subject ID: linear_algebra
  studyStatus: StudyStatus;
  externalResources: ExternalResource[];
  personalNotes: string;               // Markdown formatted notes & equations
  notesUpdatedAt?: string;
  practiceStats: PracticeStats;
  mockTestStats: MockTestStats;
  lastStatusUpdatedAt: string;
}
```

### 1.4 Mistake Notebook Entry Schema
```typescript
export interface MistakeNotebookEntry {
  id: string;                          // mistake_${timestamp}_${random}
  questionId: string;                  // Canonical question ID: gate-2024-da-q5
  topicId: string;
  subjectId: string;
  questionStatementPreview?: string;   // First 140 characters of question statement
  userMistakeNotes: string;            // Candidate's personal fix / solution notes
  conceptMisunderstood: string;        // Explicit conceptual failure mode
  addedAt: string;
  resolved: boolean;                   // Toggle indicating candidate has mastered it
  resolvedAt?: string;
  attemptsAfterMistake: number;
}
```

### 1.5 Global Preparation State
```typescript
export interface GateDaPreparationState {
  version: string;                     // Schema version: "1.0.0"
  lastUpdated: string;
  topicProgress: Record<string, TopicProgressRecord>; // 196 entries keyed by topicId
  mistakeNotebook: MistakeNotebookEntry[];
  bookmarkedQuestionIds: string[];
  lastStudiedTopicId?: string;
  lastPracticedTopicId?: string;
  lastTestedTopicId?: string;
}
```

---

## 2. Multi-User Isolation & Persistence

### 2.1 Storage Key Namespacing
To allow multiple accounts or guest preparation on the same browser without state contamination, storage keys are namespaced by user ID:
$$\text{Storage Key} = \text{"mockai\_gate\_da\_prep\_v1\_"} + (\text{userId} \parallel \text{"default"})$$

### 2.2 Offline-Resilient Fault Tolerance
In test environments (Vitest/Node) or restricted SSR contexts where `localStorage` is undefined or throws quota errors, `GateDaPreparationStore` falls back gracefully to an in-memory representation:
```typescript
private loadState(): GateDaPreparationState {
  if (typeof localStorage === 'undefined') {
    return this.getDefaultState();
  }
  try {
    const raw = localStorage.getItem(this.getStorageKey());
    if (!raw) return this.getDefaultState();
    const parsed = JSON.parse(raw);
    ...
  } catch {
    return this.getDefaultState();
  }
}
```

---

## 3. Reactive Subscriber Architecture

To eliminate cumbersome props drilling and ensure immediate cross-component synchronization, the store implements the Observer pattern:

```typescript
public subscribe(listener: () => void): () => void {
  this.listeners.add(listener);
  return () => {
    this.listeners.delete(listener);
  };
}

private notify(): void {
  this.listeners.forEach((fn) => {
    try {
      fn();
    } catch (err) {
      console.error('Error in GateDaPreparationStore listener:', err);
    }
  });
}
```

Whenever notes are saved, resources are added, practice sessions are completed, or mistakes are resolved, `this.persist()` invokes `this.notify()`, triggering instantaneous re-renders in `GateDaPrepContainer`, `GateDaPrepDashboard`, `GateDaSubjectView`, and `GateDaAnalyticsView`.

---

## 4. Backup & Data Portability

Candidates invest dozens of hours recording personal notes, curating textbook citations, and documenting conceptual errors. To guarantee zero data loss, the data model supports complete JSON serialization:

- **Export:** Serializes the entire `GateDaPreparationState` into a formatted JSON string and triggers browser file download.
- **Import:** Validates JSON schema integrity and re-hydrates the complete preparation state.
- **Factory Reset:** Wipes user-specific key and re-initializes all 196 topics to pristine baseline.
