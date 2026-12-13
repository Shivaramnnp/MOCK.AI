# MOCK.AI — Phase 10A: Topic Availability & Count Transparency
## Forensic Accounting of Syllabus Topic Coverage, Availability Statuses & Honest Empty States

**Author:** Principal Data Quality Engineer, Examination Domain Specialist  
**Date:** November 20, 2026  
**Scope:** `web/src/screens/TopicPracticeScreen.tsx`, `web/src/services/practice/topicPracticeService.ts`  
**Status:** FULL TRANSPARENCY CERTIFIED

---

## 1. Executive Principle: Radical Availability Transparency

A major defect in legacy practice applications is silently hiding syllabus topics that lack practice questions or artificially padding question counts by misclassifying unrelated questions.

Mock.AI enforces **Radical Availability Transparency**:
1. **Never Hide Official Syllabus Topics:** Every topic in the authoritative examination syllabus is displayed in the student navigation tree, regardless of whether it currently has 100 questions or 0 questions.
2. **Truthful 4-Bucket Trust Counts:** Every topic card displays distinct verified and provisional counts, never conflating automated classifications with human-verified items.
3. **Honest Empty States:** Topics with 0 eligible questions clearly explain why they are unavailable for practice and guide students on alternative actions.

---

## 2. Subject Availability Status Engine

Every subject in an examination syllabus is classified into one of five deterministic availability statuses via `getSubjectAvailabilityStatus`:

```typescript
export type SubjectAvailabilityStatus =
  | 'Available for practice'
  | 'Partially available'
  | 'Classification in progress'
  | 'Awaiting staff review'
  | 'No questions currently available';

export function getSubjectAvailabilityStatus(subj: SubjectCatalogItem): SubjectAvailabilityStatus {
  if (subj.totalQuestions >= 20) return 'Available for practice';
  if (subj.totalQuestions > 0) return 'Partially available';
  if (subj.provisionalQuestions > 0) return 'Classification in progress';
  if (subj.pendingReviewQuestions > 0 || subj.unclassifiedQuestions > 0) return 'Awaiting staff review';
  return 'No questions currently available';
}
```

### Visual & Behavioral Status Map

| Status Label | Criteria | Visual Badge Color | Student Practice Action |
|---|---|---|---|
| **Available for practice** | Verified $Q \ge 20$ | Emerald Green (`bg-emerald-500/10 text-emerald-600`) | Full practice tests (preset counts 5, 10, 20) readily generated. |
| **Partially available** | Verified $1 \le Q < 20$ | Teal (`bg-teal-500/10 text-teal-600`) | Focused practice available up to the pool limit. |
| **Classification in progress** | Verified $= 0$, Prov $> 0$ | Amber (`bg-amber-500/10 text-amber-600`) | Accessible when student opts into "Include Provisional" mode. |
| **Awaiting staff review** | Verified $= 0$, Prov $= 0$, Review $> 0$ | Sky Blue (`bg-blue-500/10 text-blue-600`) | Questions exist in queue; awaiting human staff approval. |
| **No questions currently available** | All counts $= 0$ | Slate Muted (`bg-surface-elev3 text-surface-muted`) | Topic preserved in syllabus tree with clear empty state. |

---

## 3. Topic-Level 4-Bucket Accounting

In `web/src/services/practice/topicPracticeService.ts`, each `TopicCatalogItem` tracks exact question counts:

```typescript
export interface TopicCatalogItem {
  id: string;
  name: string;
  description?: string;
  subtopics?: Array<{ id: string; name: string }>;
  verifiedQuestionCount: number;    // STAFF_VERIFIED / OFFICIAL only
  provisionalQuestionCount: number; // RULE_BASED_PROVISIONAL
  pendingReviewCount: number;       // PENDING_REVIEW / REVIEW_REQUIRED
  unclassifiedCount: number;        // UNCLASSIFIED
  rejectedCount: number;            // REJECTED
  pyqCount: number;                 // Previous Year Questions
  practiceCount: number;            // Approved Mock Questions
}
```

### Example: Topic Card Visual Anatomy

```
┌────────────────────────────────────────────────────────┐
│ [ ] Topic: Bayes' Theorem                   [ 12 Qs ]  │
│                                                        │
│ Conditional probability, prior distributions,          │
│ and posterior updates.                                 │
│                                                        │
│ Subtopics: [Prior Distribution] [Posterior Odds]       │
└────────────────────────────────────────────────────────┘
```
When `includeProvisional` is false:
- Badge shows: `12 Qs` (representing 12 strictly verified questions).
- If verified is 0 and provisional is 15: badge shows `0 Qs (15 prov.)`.

---

## 4. Honest Zero-Question Empty State Architecture

When a topic has **0 eligible questions** for the active trust mode:
1. **Interactive Checkbox Disabled:** The card background shifts to muted with a dashed border (`border-dashed border-surface-border`), preventing accidental clicks.
2. **Clear Question Badge:** Displays `0 Qs` in muted gray, guaranteeing zero ambiguity.
3. **Exploratory Guidance:** If provisional questions exist, the student is informed:
   > *"0 verified questions currently available. 15 automated provisional questions are available if you enable 'Include Provisional' mode."*
4. **Submission Guardrail:** If a student selects a subject where only 0-question topics exist, the **"Start Practice Test"** button is disabled, accompanied by an explicit message:
   > *"No verified questions match your current topic and filter selection. Try adjusting the difficulty, source filter, or opt into provisional practice."*

---

## 5. Acceptance Test Verification

- `web/src/screens/Phase10ATopicEcosystem.test.tsx` (Test Suite 3):
  - `preserves all 196 GATE DA topics in the practice catalog even if question count is 0`: **PASS** (196 topics preserved in catalog).
  - `preserves all Tier 1 subjects and topics in SSC CHSL Tier 1 catalog`: **PASS**.
- `web/src/screens/TopicPracticeScreen.test.tsx`:
  - `displays validation error if student attempts to start test with 0 topics selected`: **PASS**.
  - `warns, blocks submission, and supports explicit adjustment when requested preset exceeds eligible pool`: **PASS**.
