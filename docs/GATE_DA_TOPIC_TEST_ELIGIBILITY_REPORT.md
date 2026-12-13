# MOCK.AI — GATE DA Topic-Wise Test Question Eligibility Verification & Invariant Report

**Author:** Antigravity  
**Role:** Principal Assessment Systems Architect, Senior React/TypeScript Engineer, Data Integrity Lead  
**Scope:** GATE DA Topic-Wise Practice & Timed Mock Tests (Web Platform Only)  
**Execution Date:** November 21, 2026  
**Reference Invariant:** `Displayed Eligible Count = Actual Eligible Pool = Maximum Generatable Questions`  

---

## 1. Executive Summary

Students preparing for the **GATE Data Science & Artificial Intelligence (DA)** examination require reliable, deterministic access to authentic practice questions mapped to fine-grained syllabus topics without artificial barriers.

In previous phases, GATE DA authentic questions (from official 2024, 2025, and 2026 papers) were accurately ingested and mapped to the official 196-topic taxonomy under `ACCEPTED_PROVISIONAL` classification (as manual staff review had not yet taken place). However, test builders in both the dedicated GATE DA topic hub and the universal topic practice screen defaulted to strict `Verified Only` mode or hardcoded provisional inclusion without exposing consistent mode controls. This led to situations where:
1. Populated topics with valid authentic provisional questions displayed 0 questions in Verified Only mode, causing confusion.
2. Timed mock test configurations lacked a trust mode selector, ignoring the student's explicit choice.
3. The universal practice screen defaulted to `includeProvisional = false` for all exams, locking GATE DA students out of test generation unless manually toggled.
4. Trust transparency banners and per-question trust level badges were not visible to students.

**Remediation Objective:**  
Update the GATE DA topic-wise test builder so students can generate practice and mock tests using eligible Verified and Accepted Provisional questions. A question does **NOT** need to be promoted to `STAFF_VERIFIED` to be eligible for topic-wise practice or mock tests.

**Execution Status:**  
- **All 10 required test scenarios passed (10/10).**
- **41/41 unit and integration tests passed in `src/services/gateDa/`.**
- **266/266 taxonomy tests and 54/54 practice service tests passed.**
- **TypeScript strict typechecks passed with 0 errors (`tsconfig.app.json` and `tsconfig.test.json`).**
- **Production build compiled cleanly in 9.98s.**
- **Browser acceptance verified across all 5 user journeys with forensic screenshot evidence.**

---

## 2. Files Changed & Implementation Forensic Audit

### 2.1 Summary of File Modifications

| File | Change Description | Invariant Enforced |
|---|---|---|
| `web/src/services/practice/topicPracticeService.ts` | Added `provisionalOnly?: boolean` to `PracticeTestConfig` and `getMatchingQuestionPool`. In `getMatchingQuestionPool`, extracts strictly from `getProvisionalQuestions(examId)` when `provisionalOnly` is true. | Non-breaking extensibility for exact provisional filtering. |
| `web/src/services/gateDa/gateDaPracticeBridge.ts` | Added `trustMode` to `MockTestLaunchConfig`. In `getEligibleQuestionsForTopic`, queried `TopicPracticeService.getMatchingQuestionPool` dynamically with `includeProvisional` and `provisionalOnly`. Filtered for valid trust status, clamped counts with `Math.min(count, pool.length)`, attached `isProvisionalPractice: containsProvisional` and `subTitle` provisional tag. | Elimination of hardcoded empty arrays; strict exclusion of quarantined items (`gate-2024-da-q16`). |
| `web/src/screens/gateDa/GateDaTopicDetailScreen.tsx` | Dynamically calculated real-time counts for all 3 trust modes (`combinedPoolCount`, `provisionalPoolCount`, `verifiedPoolCount`). Displayed canonical 3-mode selector buttons with live question counts. Added prominent provisional trust notice banner. Updated Mock Test card with matching counts and time allowance. Disabled Mock Test and Practice buttons when `eligibleQuestions.length === 0` (fail-closed). | Synchronized UI counts with generate-able test capacity. |
| `web/src/screens/TopicPracticeScreen.tsx` | Defaulted `includeProvisional = true` when `effectiveExamId === 'gate-da'`, while retaining strict default for other exams. Added provisional trust notice banner. Synchronized count validation. | Eliminates 0-count lockout for GATE DA students on universal screen. |
| `web/src/screens/CompetitiveExamPlayerScreen.tsx` | Added top provisional banner (`"This test includes accepted provisional questions. Their topic classification has not necessarily received staff verification."`). Added `Verified` vs `Provisional` badges to question subheaders. | Complete trust transparency during active test taking. |
| `web/src/screens/CompetitiveExamResultsScreen.tsx` | Added top provisional banner. Added `Verified` vs `Provisional` badges to each question item in the review list. | Complete trust transparency during test review. |
| `web/src/services/gateDa/gateDaEligibilityModes.test.ts` | Created dedicated test suite validating all 10 required scenarios. | Continuous automated regression prevention. |

---

## 3. Eligibility Logic: Before vs. After

### 3.1 Eligibility Matrix

| Question Classification | Verified Only Mode | Verified + Provisional Mode (Default) | Provisional Only Mode | Quarantined / Review Required |
|---|:---:|:---:|:---:|:---:|
| `STAFF_VERIFIED` | **Eligible** | **Eligible** | Excluded | Excluded |
| `ACCEPTED_PROVISIONAL` (`RULE_BASED_PROVISIONAL`) | Excluded | **Eligible** | **Eligible** | Excluded |
| `REVIEW_REQUIRED` (e.g. `gate-2024-da-q16`) | Excluded | Excluded | Excluded | Excluded |
| Quarantined Questions | Excluded | Excluded | Excluded | Excluded |
| Unclassified / Untagged Questions | Excluded | Excluded | Excluded | Excluded |

### 3.2 Logic Comparison

#### A. Question Pool Query
- **Before:**  
  `GateDaPracticeBridge.getEligibleQuestionsForTopic` had:
  ```typescript
  if (trustMode === 'VERIFIED_ONLY') {
    return []; // Hardcoded short-circuit
  }
  ```
  Mock test builder in `GateDaPracticeBridge.createTopicMockTestPaper` ignored the user's selected mode and hardcoded `trustMode: 'PROVISIONAL_INCLUDED'`.
- **After:**  
  Queries `TopicPracticeService.getMatchingQuestionPool('gate-da', [topicId], { includeProvisional, provisionalOnly, source: 'both' })`. Evaluates authentic trust level via `getClassificationTrustLevel(q.topicMetadata)`:
  - If `VERIFIED_ONLY`: filters for `trust === 'STAFF_VERIFIED'`.
  - If `PROVISIONAL_ONLY`: filters for `trust === 'RULE_BASED_PROVISIONAL'`.
  - If `PROVISIONAL_INCLUDED`: filters for `trust === 'STAFF_VERIFIED' || trust === 'RULE_BASED_PROVISIONAL'`.
  - Strictly rejects `REVIEW_REQUIRED` (`gate-2024-da-q16`), `REJECTED`, and `UNCLASSIFIED`.

#### B. Displayed vs. Generatable Question Count
- **Before:**  
  The Mock Test card displayed `{topicMeta.questionCount * 3}` minutes and had launch button disabled only on `!topicMeta.isPopulated`. If the user switched to `VERIFIED_ONLY` (0 eligible questions), the Mock Test button remained clickable and would generate a test using provisional questions.
- **After:**  
  Mock test launch parameters forward `trustMode`. Both Practice and Mock Test buttons disable on `eligibleQuestions.length === 0`.
  $$\text{Displayed Eligible Count} = \text{Actual Eligible Pool} = \text{Maximum Generatable Questions}$$
  If a student requests $K$ questions and pool has $M$:
  $$\text{Generated Count} = \min(K, M)$$

#### C. Trust Transparency Notice
- **Before:**  
  No notice regarding provisional classifications existed in the test taking or results screens.
- **After:**  
  Mock.AI displays the exact required notice:
  > *"This test includes accepted provisional questions. Their topic classification has not necessarily received staff verification."*
  This notice is displayed in:
  1. `GateDaTopicDetailScreen` test configuration panel.
  2. `TopicPracticeScreen` test configuration panel.
  3. `CompetitiveExamPlayerScreen` top examination banner.
  4. `CompetitiveExamResultsScreen` results overview banner.
  Every question is also badged with an explicit `Verified` (emerald) or `Provisional` (amber) tag.

---

## 4. Question Counts Across All Three Modes

| Mode | Authentic Corpus Total | Mapped Eligible Questions | Excluded (Quarantined) | Populated Topics ($\ge 1$ Q) | Empty Topics (0 Qs) | Generatable Topics |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| **Verified Only** | 195 | **0** | 195 (0 verified) | 0 / 196 | 196 / 196 | **0 / 196** (Fail-closed) |
| **Verified + Provisional (Default)** | 195 | **194** | 1 (`gate-2024-da-q16`) | 105 / 196 | 91 / 196 | **105 / 196** (Activated) |
| **Provisional Only** | 195 | **194** | 1 (`gate-2024-da-q16`) | 105 / 196 | 91 / 196 | **105 / 196** (Activated) |

---

## 5. Topics Activated for Test Generation

With the default `Verified + Provisional` mode active, all **105 populated topics** across all 8 official GATE DA subjects can immediately generate topic practice tests and timed mock tests.

### Subject Breakdown of Generatable Topics

| S.No. | Official Subject | Total Syllabus Topics | Populated Topics (Generatable) | Honestly Empty Topics | Eligible Authentic Questions |
|:---:|---|:---:|:---:|:---:|:---:|
| 1 | Probability and Statistics | 29 | 15 | 14 | 24 |
| 2 | Linear Algebra | 27 | 15 | 12 | 26 |
| 3 | Calculus and Optimization | 18 | 9 | 9 | 14 |
| 4 | Programming, Data Structures & Algorithms | 22 | 14 | 8 | 27 |
| 5 | Database Management and Warehousing | 18 | 10 | 8 | 19 |
| 6 | Machine Learning | 24 | 16 | 8 | 32 |
| 7 | Artificial Intelligence | 18 | 10 | 8 | 22 |
| 8 | General Aptitude | 40 | 16 | 24 | 30 |
| **Total** | **Official 8 Subjects** | **196** | **105** | **91** | **194** |

*Note:* `gate-2024-da-q16` in Section 4 (Stacks topic `gate_da_t073_stacks`) is quarantined under `REVIEW_REQUIRED` and excluded across all modes, ensuring that only the 194 unambiguous accepted questions are served to students.

---

## 6. Targeted & Regression Test Results

### 6.1 Targeted Test Suite (`gateDaEligibilityModes.test.ts`)

| Scenario | Assertion Description | Result | Execution Time |
|:---:|---|:---:|:---:|
| **1** | Verified Only mode returns strictly staff-verified questions (0 for unpromoted GATE DA topics; fail-closed on test generation) | **PASSED** | 3ms |
| **2** | Verified + Provisional (Default) includes both verified and accepted provisional questions | **PASSED** | 2ms |
| **3** | Provisional Only mode returns strictly accepted-provisional questions | **PASSED** | 1ms |
| **4** | `REVIEW_REQUIRED` questions (`gate-2024-da-q16`) never appear in any mode | **PASSED** | 1ms |
| **5** | Honestly empty topics correctly prevent test generation with fail-closed errors | **PASSED** | 1ms |
| **6** | Topics containing only provisional questions generate practice and mock tests in default mode | **PASSED** | 1ms |
| **7** | Requested question counts cannot exceed the eligible pool (capped to available) | **PASSED** | 2ms |
| **8** | Trust labels ('Verified' / 'Provisional') and required trust notice are correctly configured | **PASSED** | 1ms |
| **9** | Existing GATE DA preparation store progress remains intact across tests | **PASSED** | 2ms |
| **10** | Non-GATE-DA workflows (e.g. SSC CHSL & GATE Core View) maintain strict separation and default behavior | **PASSED** | 99ms |

### 6.2 Regression Test Matrix

| Test Suite File | Focus Area | Test Files | Tests | Result |
|---|---|:---:|:---:|:---:|
| `src/services/gateDa/gateDaEligibilityModes.test.ts` | 10 Required Eligibility Scenarios | 1 | 10 | **PASSED** (0 failed) |
| `src/services/gateDa/gateDaPracticeBridge.test.ts` | Practice & Mock Test Bridge Unit Tests | 1 | 9 | **PASSED** (0 failed) |
| `src/services/gateDa/gateDaPreparationStore.test.ts` | Preparation Store State & Mistake Notebook | 1 | 14 | **PASSED** (0 failed) |
| `src/services/gateDa/gateDa2026PracticeIntegration.test.ts` | 2026 Question IDs Integration | 1 | 8 | **PASSED** (0 failed) |
| `src/screens/gateDa/GateDaPreparation.test.tsx` | GATE DA Preparation UI Journey Tests | 1 | 8 | **PASSED** (0 failed) |
| `src/services/taxonomy/gateDaFineGrainedRegistry.test.ts` | 196 Taxonomy & Mapping Registry | 1 | 13 | **PASSED** (0 failed) |
| `src/services/practice/topicCountReconciliation.test.ts` | Topic Count Reconciliation | 1 | 7 | **PASSED** (0 failed) |
| `src/services/practice/topicPracticeService.test.ts` | Practice Service Core & Markings | 1 | 22 | **PASSED** (0 failed) |
| `src/screens/TopicPracticeScreen.test.tsx` | Universal Topic Practice UI | 1 | 14 | **PASSED** (0 failed) |

**TypeScript Typecheck:**
- `npm --prefix web run typecheck` (`tsconfig.app.json`): **0 errors**
- `npm --prefix web run typecheck:test` (`tsconfig.test.json`): **0 errors**

**Production Build:**
- `npm --prefix web run build`: **Built successfully in 9.98s**

---

## 7. Browser Acceptance Evidence

| Journey | Verification Scenario | Evidence Artifact |
|:---:|---|---|
| **Journey 1** | Verified + Provisional Default Mode: Shows eligible questions, active provisional trust notice, and enabled buttons. | [journey1_verified_plus_provisional_default.png](file:///Users/shivarampatel/.gemini/antigravity/brain/1fb741dd-85d1-419b-8273-589bcbfcbbe2/browser_evidence/gate_da_eligibility/journey1_verified_plus_provisional_default.png) |
| **Journey 2** | Verified Only Fail-Closed: Switching to Verified Only shows 0 eligible questions, explanatory note, and disabled test generation buttons. | [journey2_verified_only_fail_closed.png](file:///Users/shivarampatel/.gemini/antigravity/brain/1fb741dd-85d1-419b-8273-589bcbfcbbe2/browser_evidence/gate_da_eligibility/journey2_verified_only_fail_closed.png) |
| **Journey 3** | Practice Player Trust Transparency: Displays top provisional notice banner and "Provisional" badge alongside topic name. | [journey3_practice_player_trust_badge.png](file:///Users/shivarampatel/.gemini/antigravity/brain/1fb741dd-85d1-419b-8273-589bcbfcbbe2/browser_evidence/gate_da_eligibility/journey3_practice_player_trust_badge.png) |
| **Journey 4** | Results Screen Trust Transparency: Displays top provisional notice banner and "Provisional" badges in question review list. | [journey4_results_trust_transparency.png](file:///Users/shivarampatel/.gemini/antigravity/brain/1fb741dd-85d1-419b-8273-589bcbfcbbe2/browser_evidence/gate_da_eligibility/journey4_results_trust_transparency.png) |
| **Journey 5** | Honestly Empty Topic Isolation: Topic with 0 PYQs shows "0 PYQs (Empty)" and disables test generation without synthetic questions. | [journey5_empty_topic_isolation.png](file:///Users/shivarampatel/.gemini/antigravity/brain/1fb741dd-85d1-419b-8273-589bcbfcbbe2/browser_evidence/gate_da_eligibility/journey5_empty_topic_isolation.png) |

---

## 8. Remaining Limitations

1. **Staff Manual Verification Pending:**  
   Currently, all 194 accepted fine-grained topic mappings remain under `RULE_BASED_PROVISIONAL` / `ACCEPTED_PROVISIONAL` status. Staff verification count is honestly reported as 0 until manual staff verification workflows are completed via the Staff Moderation Dashboard.
2. **Syllabus Topic Distribution:**  
   91 of the 196 official GATE DA topics have not appeared in the 2024, 2025, or 2026 examination papers. These topics remain honestly empty in accordance with Mock.AI's zero-synthetic-question policy.
3. **Quarantined Ambiguous Question:**  
   `gate-2024-da-q16` involves ambiguous multi-concept classification (both Linked Lists and Stacks) and remains quarantined under `REVIEW_REQUIRED`, excluded from all student test sessions.

---

## 9. Conclusion

The GATE DA Topic-Wise Test Question Eligibility fix is fully implemented, verified, and hardened. Students can now seamlessly select any populated syllabus topic and immediately generate authentic practice tests and timed mock tests under the default `Verified + Provisional` mode, with complete trust transparency and fail-closed protections.
