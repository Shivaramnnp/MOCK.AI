# MOCK.AI — Phase 10A: Topic Progress, Persistence & Session Resumption
## Technical Architecture for Student Performance Tracking, Resilient Session Persistence & Adaptive Recommendations

**Author:** Principal Data Architect, Senior Backend/Storage Integration Lead  
**Date:** November 20, 2026  
**Scope:** `web/src/services/practice/topicPracticeService.ts`, `web/src/services/practice/topicPracticeCloudSync.ts`  
**Status:** PRODUCTION CERTIFIED

---

## 1. Architectural Strategy: Bounded Persistence & Resumption

Student practice sessions frequently experience disruptions: browser tab closures, page refreshes, intermittent network connectivity, or device sleep.

Mock.AI implements a **three-tier persistence and recovery architecture**:
1. **Tier 1: Bounded User-Scoped Local Storage:** Fast local persistence caching the last 12 generated practice papers per user.
2. **Tier 2: In-Memory Answer & Timer State:** Live question palette and timer tracking within `CompetitiveExamPlayerScreen`.
3. **Tier 3: Asynchronous Supabase Cloud Synchronization:** Authoritative historical practice records and staff classifications synced via `TopicPracticeCloudSync`.

```mermaid
graph TD
    TestSession[Active Practice Test Session] --> LocalSave[TopicPracticeService.persistPracticePaper]
    LocalSave --> Storage[localStorage: mockai_practice_papers_v1_userId]
    
    TestSession --> Eval[Submit Test & Calculate Topic Results]
    Eval --> StatsUpdate[Update TopicPerformanceStat locally]
    Eval --> CloudQueue[Queue Attempt in Offline Sync Queue]
    
    CloudQueue --> SyncCheck{Online & Authenticated?}
    SyncCheck -- Yes --> Supabase[RPC: record_practice_attempt to Supabase]
    SyncCheck -- No --> LocalQueue[Retain in Local Offline Queue]
    LocalQueue -- Reconnect --> Supabase
    
    StatsUpdate --> RecsEngine[Build Recommendations: Weak Topics]
    RecsEngine --> Banner[Adaptive Recommendations Banner in UI]
```

---

## 2. Bounded LocalStorage Persistence Contract

When a practice test is generated, `TopicPracticeService.persistPracticePaper(paper, userId)` caches the synthetic `ExamPaper`:
- **Key Schema:** `mockai_practice_papers_v1_${effectiveUserId}`
- **Storage Boundary:** Strictly capped at **12 papers** (`MAX_PERSISTED_PRACTICE_PAPERS = 12`) to prevent unbounded browser storage consumption.
- **Eviction Policy:** First-In, First-Out (FIFO) across excess papers while preserving active in-progress sessions.
- **User Scoping:** Guest sessions are isolated under `guest`; authenticated user sessions are isolated under their respective Supabase user UUIDs, preventing cross-account state leakage.

### Seamless Browser Refresh Resumption
When a user refreshes their browser during an active practice test:
1. The exam route reads the paper ID from the URL or active session state.
2. `TopicPracticeService.getPersistedPracticePaper(paperId, userId)` retrieves the paper directly from localStorage.
3. The test player re-mounts immediately with questions, answers, and elapsed time intact.
4. If untimed mode was selected (`isUntimed: true`), the timer does not trigger false timeout submissions upon reload.

---

## 3. Topic Performance Modeling

Student performance across practice sessions is aggregated into `TopicPerformanceStat`:

```typescript
export interface TopicPerformanceStat {
  topicId: string;
  topicName: string;
  subjectId?: string;
  totalAttempts: number;           // Total sessions touching this topic
  totalQuestionsAttempted: number; // Total questions answered
  correct: number;
  wrong: number;
  unanswered: number;
  accuracy: number;                // 0 to 100 percentage
  scoreEarned: number;
  scoreMax: number;
  lastAttemptedAt: number;         // Epoch timestamp
  trend: 'improving' | 'declining' | 'stable';
  isWeak: boolean;                 // Flagged if accuracy < 50% with >= 5 attempts
}
```

### Accuracy & Weak-Topic Determination
A topic is classified as **Weak (`isWeak: true`)** when:
1. The student has attempted at least **5 questions** in that topic ($\ge 5$).
2. The calculated accuracy is **strictly below 50%** ($\text{accuracy} < 50\%$).
3. Alternatively, if the recent 3-attempt moving average indicates a **declining** performance trend.

---

## 4. Adaptive Weak-Topic Practice Recommendations

When weak topics are detected, Mock.AI generates personalized `PracticeRecommendation` items displayed prominently at the top of `TopicPracticeScreen`:

```typescript
export interface PracticeRecommendation {
  topicId: string;
  topicName: string;
  subjectId: string;
  subjectName: string;
  accuracy: number;
  reason: string;
  recommendedQuestionCount: number; // Tailored (typically 5 to 10 questions)
}
```

### 1-Click Recommendation Flow
When the student clicks **"Practise Topic (N Qs)"**:
1. Sets `selectedSubjectId` to the recommended topic's parent subject.
2. Sets `selectedTopicIds` to `[rec.topicId]`.
3. Sets question count to `rec.recommendedQuestionCount`.
4. Sets difficulty to `mixed` and source to `both`.
5. Smoothly scrolls the viewport to Step 4 (Configure Practice Test).
6. Student can immediately review the live summary and start practice in one click.

---

## 5. Cloud Synchronization & Offline Fallback Architecture

Through `TopicPracticeCloudSync`:
1. **Hydration of Authoritative Classifications:**
   - Calls Supabase RPC `get_verified_classifications(p_exam_id)` with pagination.
   - Merges staff approvals into local runtime memory.
   - Automatically invalidates stale caches if any classification status changed.
2. **Offline Practice Attempt Queue:**
   - Practice submissions offline are appended to `mockai_offline_attempts_queue`.
   - On network reconnection, the queue flushes via atomic idempotent transactions (`ignoreDuplicates: true`).
   - Permanent 4xx errors (e.g. malformed payload) are dead-lettered to prevent queue blocking.
3. **Graceful Offline Degradation:**
   - If Supabase is unreachable or the student is offline, Mock.AI renders local device history and displays an informative banner:
     > *"Offline — showing local device history only (sign in for cross-device cloud history)."*

---

## 6. Forensic Test Evidence

- `web/src/services/practice/topicPracticeService.test.ts`:
  - `DEF-02: enforces strict per-user history isolation and prevents session double-counting`: **PASS**
  - `DEF-03 & DEF-04: persists synthetic practice papers strictly scoped to userId and prevents untimed expiry`: **PASS**
  - `aggregates evidence-based topic performance history from real sessions`: **PASS**
  - `does not recommend strong topics where student demonstrated high accuracy`: **PASS**
- `web/src/services/practice/topicPracticeCloudSync.test.ts`:
  - `Student A cannot retrieve Student B practice papers locally or remotely`: **PASS**
  - `offline queue deduplicates, flushes on reconnect, and dead-letters permanent errors`: **PASS**
  - `stale sync cannot overwrite newer classifications locally or on server conflict`: **PASS**
