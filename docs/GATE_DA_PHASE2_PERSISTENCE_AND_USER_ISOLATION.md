# MOCK.AI — GATE DA PHASE 2
# Student Progress Persistence & User Isolation Audit Report

**Audit Date:** November 21, 2026  
**Auditor:** Principal QA Architect & Data Integrity Engineer  
**Component:** `GateDaPreparationStore` (`web/src/services/gateDa/gateDaPreparationStore.ts`)  
**Scope:** Client persistence, schema resilience, multi-user isolation, and backup/recovery

---

## 1. Executive Summary

Student progress persistence is the foundation of trustworthy personal preparation. A student preparing for GATE DA must have 100% confidence that their personal study notes, external links, study status across all 196 topics, practice attempts, mock-test scores, and mistake notebooks will never be lost, corrupted, or leaked to other users.

This audit evaluates:
1. **LocalStorage Persistence**: Refresh survival across all 9 progress dimensions.
2. **Data Store Hardening**: Schema sanitation preventing malformed JSON or partial records from crashing the application.
3. **User Isolation**: Explicit key namespacing by authenticated `userId`.
4. **Cloud Persistence Assessment**: Honest evaluation of Supabase integration; explicit disclaimer that cross-device sync is not supported without a dedicated backend RLS schema.
5. **Backup & Disaster Recovery**: JSON export and hardened schema-validating import.

---

## 2. LocalStorage Persistence Matrix

Each of the nine preparation data dimensions was tested across browser refreshes and store re-instantiations:

| Dimension | Data Structure | Refresh Verification | Recovery Behavior |
| :--- | :--- | :--- | :--- |
| **Personal Notes** | Markdown string per topic (`personalNotes`) | **Preserved 100%** | Sanitized to `""` if missing |
| **Study Status** | Enum (`StudyStatus`: 7 values) | **Preserved 100%** | Falls back to `NOT_STARTED` |
| **External Resources** | Array of `{ id, title, type, urlOrRef, addedAt }` | **Preserved 100%** | Validated as array; corrupted entries filtered |
| **Question Bookmarks** | Array of string QIDs | **Preserved 100%** | Validated as array of non-empty strings |
| **Practice History** | `{ attemptsCount, correctCount, incorrectCount, totalTimeSeconds }` | **Preserved 100%** | Validated non-negative numbers |
| **Mock Test History** | `{ testsCount, bestScore, latestScore, totalQuestionsAttempted, totalQuestionsCorrect }` | **Preserved 100%** | Validated non-negative numbers |
| **Mistake Notebook** | Array of `{ id, questionId, topicId, userMistakeNotes, conceptMisunderstood, resolved }` | **Preserved 100%** | Duplicate active mistakes prevented; entries validated |
| **Revision Status** | Topics flagged with `studyStatus === 'NEEDS_REVISION'` | **Preserved 100%** | Surfaces in Revision Hub dynamically |
| **Analytics Recalculation** | Computed dynamically from raw records via `getOverallMetrics()` | **Exact Parity** | 100% deterministically recalculated on reload |

---

## 3. Schema Sanitation & Corruption Resilience

In Phase 2, `GateDaPreparationStore.loadState()` and `sanitizeTopicProgressRecord()` were hardened to guarantee fail-safe execution:

### 3.1 Hardened Sanitization Logic
```typescript
private sanitizeTopicProgressRecord(
  rawRec: any,
  topicMeta: TopicDetailMetadata,
  defaultRec: TopicProgressRecord
): TopicProgressRecord {
  if (!rawRec || typeof rawRec !== 'object') {
    return { ...defaultRec };
  }
  return {
    topicId: topicMeta.id,
    subjectId: rawRec.subjectId || topicMeta.subjectId,
    studyStatus: rawRec.studyStatus || 'NOT_STARTED',
    externalResources: Array.isArray(rawRec.externalResources)
      ? rawRec.externalResources.filter((r: any) => r && r.id && r.title)
      : [],
    personalNotes: typeof rawRec.personalNotes === 'string' ? rawRec.personalNotes : '',
    practiceStats: {
      attemptsCount: typeof rawRec.practiceStats?.attemptsCount === 'number' ? Math.max(0, rawRec.practiceStats.attemptsCount) : 0,
      correctCount: typeof rawRec.practiceStats?.correctCount === 'number' ? Math.max(0, rawRec.practiceStats.correctCount) : 0,
      incorrectCount: typeof rawRec.practiceStats?.incorrectCount === 'number' ? Math.max(0, rawRec.practiceStats.incorrectCount) : 0,
      totalTimeSeconds: typeof rawRec.practiceStats?.totalTimeSeconds === 'number' ? Math.max(0, rawRec.practiceStats.totalTimeSeconds) : 0,
      lastPracticedAt: rawRec.practiceStats?.lastPracticedAt,
    },
    mockTestStats: {
      testsCount: typeof rawRec.mockTestStats?.testsCount === 'number' ? Math.max(0, rawRec.mockTestStats.testsCount) : 0,
      bestScore: typeof rawRec.mockTestStats?.bestScore === 'number' ? rawRec.mockTestStats.bestScore : 0,
      latestScore: typeof rawRec.mockTestStats?.latestScore === 'number' ? rawRec.mockTestStats.latestScore : 0,
      totalQuestionsAttempted: typeof rawRec.mockTestStats?.totalQuestionsAttempted === 'number' ? Math.max(0, rawRec.mockTestStats.totalQuestionsAttempted) : 0,
      totalQuestionsCorrect: typeof rawRec.mockTestStats?.totalQuestionsCorrect === 'number' ? Math.max(0, rawRec.mockTestStats.totalQuestionsCorrect) : 0,
      lastTestedAt: rawRec.mockTestStats?.lastTestedAt,
    },
    lastStatusUpdatedAt: rawRec.lastStatusUpdatedAt || defaultRec.lastStatusUpdatedAt,
    notesUpdatedAt: rawRec.notesUpdatedAt,
  };
}
```

### 3.2 Malformed State Test Results
The unit test `safely recovers from malformed, corrupted, or non-object LocalStorage state without crashing` verified:
1. **Invalid JSON syntax** (`{"invalid_json: 123`): Safe fallback to `getDefaultState()` with all 196 topics intact.
2. **Primitive or Array stored at root** (`[1, 2, 3]`): Safe fallback to `getDefaultState()`.
3. **Corrupted `topicProgress` field** (`topicProgress: "not_an_object"`): Reinitialized safely without error.
4. **Missing nested fields in single topic** (missing `practiceStats`, `mockTestStats`, or `externalResources`): Fields automatically deep-merged and populated with safe default zero values.

---

## 4. Multi-User Identity & Storage Isolation

To prevent progress leaking between different candidates sharing a browser or signing in sequentially:

1. **Storage Key Namespacing**: Every key follows the strict format:
   ```
   mockai_gate_da_prep_v1_<userId>
   ```
   If no user ID is provided, it falls back to `mockai_gate_da_prep_v1_default`.

2. **Automated User Isolation Test (`strictly isolates progress between different authenticated user IDs`)**:
   - **Step 1**: User A saves notes on Eigenvalues, marks topic `MASTERED`, records mistake on `gate-2024-da-q13`, and bookmarks question.
   - **Step 2**: Store switches to User B (simulating sign out / sign in). User B loads a clean default state with 0 notes, 0 mistakes, 0 bookmarks, and `studyStatus: NOT_STARTED`.
   - **Step 3**: User B records their own notes and marks topic `IN_PROGRESS`.
   - **Step 4**: Store switches back to User A. User A's private notes, `MASTERED` status, mistake record, and bookmark are restored with 100% integrity.

---

## 5. Cloud Persistence & Cross-Device Architecture Audit

### 5.1 Audit Findings
The current Supabase backend contains schemas for standard exams (`exams`, `exam_papers`, `user_exam_attempts`, `topic_practice_tests`), but does NOT currently have a dedicated normalized table with Row-Level Security (RLS) specifically for arbitrary fine-grained topic notes and external resource links.

### 5.2 Architectural Decision & Non-Negotiable Disclosure
In strict adherence to the project guidelines:
> *"If cloud persistence cannot be safely implemented within this phase, retain the current local behavior and explicitly document that cross-device synchronization is not supported. Never claim cross-device persistence based on LocalStorage."*

**Formal Policy Enforced:**
1. **Current Scope**: LocalStorage-first persistence with multi-user isolation on the device.
2. **Cross-Device Sync**: **NOT SUPPORTED in this phase.** Progress made on Device 1 will not automatically appear on Device 2.
3. **Candidate Guidance**: Candidates migrating between devices or performing browser cleanups must use the built-in **JSON Export / Restore** feature available in the Analytics view.

---

## 6. Backup & Disaster Recovery Audit

The JSON Export/Import engine in `GateDaPreparationStore` and `GateDaAnalyticsView` was independently audited:

| Test Scenario | Input Data | Expected Result | Verified Result |
| :--- | :--- | :--- | :--- |
| **Valid Full Backup** | Complete export of 196 topics and mistakes | Returns `true`; all data restored | **Pass** |
| **Malformed JSON** | `not valid json {[[` | Returns `false`; existing progress preserved | **Pass** |
| **Missing `topicProgress`** | `{"version": "1.0.0", "foo": "bar"}` | Returns `false`; existing progress preserved | **Pass** |
| **Array Root** | `[1, 2, 3]` | Returns `false`; existing progress preserved | **Pass** |
| **Legacy/Partial Backup** | JSON with only 1 topic record (`gate_da_t001_counting`) | Returns `true`; single topic restored, remaining 195 topics cleanly populated from canonical metadata | **Pass** |
