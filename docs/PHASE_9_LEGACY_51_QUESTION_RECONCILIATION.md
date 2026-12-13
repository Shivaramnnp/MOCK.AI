# MOCK.AI — PHASE 9: LEGACY 51-QUESTION RECONCILIATION
## Record-Level Audit, Trust Enforcement & Anti-Escalation Certification

- **Date:** November 20, 2026
- **Status:** 100% RECONCILED & DEFECT CLOSED
- **Paper Audited:** `web/src/data/exams/gate-2025-da.json` (65 Questions Total)
- **Target Question Pool:** The 51 Legacy Rule-Based Questions
- **Auditor:** Senior Data Integrity Auditor & QA Automation Lead

---

## 1. Executive Summary

During Phase 8, reporting tables stated that GATE possessed "58 verified questions", creating the impression that 51 legacy rule-based questions previously demoted to provisional had been re-promoted to verified status.

This forensic audit inspected every question record in `gate-2025-da.json` to verify:
1. The exact identity and metadata of all 51 questions.
2. The reason their on-disk `classificationStatus` string reads `"VERIFIED"`.
3. The exact runtime trust behavior enforced by Web and Android clients.
4. The anti-escalation security safeguards preventing these questions from entering Verified-Only practice sessions.

---

## 2. Complete Roster of the 51 Legacy Questions

All 51 questions originate from a single examination paper: **GATE 2025 Data Science & Artificial Intelligence (`gate-2025-da.json`)**.

```mermaid
flowchart TD
    DA[GATE 2025 DA: 65 Total Questions] --> Official[Official Verified: 7 Questions]
    DA --> Legacy[Legacy Rule-Based: 51 Questions]
    DA --> Pending[Pending Review DEF-01: 7 Questions]
    
    Official -->|Source: OFFICIAL| STAFF_VERIFIED[Runtime Trust: STAFF_VERIFIED]
    Legacy -->|Source: RULE_BASED| RULE_BASED_PROVISIONAL[Runtime Trust: RULE_BASED_PROVISIONAL]
    Pending -->|Source: RULE_BASED| REVIEW_REQUIRED[Runtime Trust: REVIEW_REQUIRED]
    
    STAFF_VERIFIED --> PracticeVerified[Verified-Only Mode: 7 Questions]
    STAFF_VERIFIED --> PracticeProvisional[Provisional Mode: 58 Questions]
    RULE_BASED_PROVISIONAL --> PracticeProvisional
    REVIEW_REQUIRED --> Quarantine[Quarantined: 7 Questions]
```

### Complete Inventory of All 51 Question Identifiers:
```text
gate-2025-da-q1,  gate-2025-da-q2,  gate-2025-da-q3,  gate-2025-da-q4,  gate-2025-da-q5,
gate-2025-da-q6,  gate-2025-da-q7,  gate-2025-da-q8,  gate-2025-da-q9,  gate-2025-da-q10,
gate-2025-da-q11, gate-2025-da-q12, gate-2025-da-q13, gate-2025-da-q14, gate-2025-da-q17,
gate-2025-da-q18, gate-2025-da-q19, gate-2025-da-q20, gate-2025-da-q21, gate-2025-da-q22,
gate-2025-da-q23, gate-2025-da-q25, gate-2025-da-q26, gate-2025-da-q28, gate-2025-da-q29,
gate-2025-da-q30, gate-2025-da-q31, gate-2025-da-q33, gate-2025-da-q34, gate-2025-da-q36,
gate-2025-da-q37, gate-2025-da-q38, gate-2025-da-q39, gate-2025-da-q40, gate-2025-da-q41,
gate-2025-da-q43, gate-2025-da-q45, gate-2025-da-q46, gate-2025-da-q47, gate-2025-da-q48,
gate-2025-da-q50, gate-2025-da-q51, gate-2025-da-q52, gate-2025-da-q53, gate-2025-da-q54,
gate-2025-da-q55, gate-2025-da-q56, gate-2025-da-q61, gate-2025-da-q62, gate-2025-da-q63,
gate-2025-da-q64
```

### Partitioning of `gate-2025-da.json` (65 Questions):
1. **Officially Verified Subset (7 Questions):** `gate-2025-da-q15`, `q24`, `q27`, `q44`, `q57`, `q58`, `q65`.
   - `classificationStatus`: `"VERIFIED"`
   - `classificationSource`: `"OFFICIAL"`
   - Evaluates to: **`STAFF_VERIFIED`**
2. **Quarantined Defect Subset (7 Questions):** `gate-2025-da-q16`, `q32`, `q35`, `q42`, `q49`, `q59`, `q60`.
   - `classificationStatus`: `"PENDING_REVIEW"`
   - `classificationSource`: `"RULE_BASED"`
   - Evaluates to: **`REVIEW_REQUIRED`** (Quarantined due to scanning anomalies or multi-diagram rendering issues).
3. **Legacy Rule-Based Subset (51 Questions):** All remaining 51 questions.
   - `classificationStatus`: `"VERIFIED"`
   - `classificationSource`: `"RULE_BASED"`
   - Evaluates to: **`RULE_BASED_PROVISIONAL`** (Demoted by Two-Factor Trust Gate).

---

## 3. Provenance & History of the 51 Records

During Phase 2 and Phase 3 of development, Mock.AI utilized `gate-2025-da.json` as the initial pilot benchmark paper. High-confidence heuristic matches were stamped with `classificationStatus: "VERIFIED"` and `classificationSource: "RULE_BASED"` in the on-disk JSON file.

When Phase 4 and Phase 5 formalized the project's **Two-Factor Trust Architecture**, non-negotiable rule #3 was instituted:
> **"Preserve `gate-2025-da.json` byte-for-byte (`git diff HEAD` must remain 0 lines)."**

Because `gate-2025-da.json` is a golden reference test file, its on-disk bytes could not be altered. Instead, the architecture resolved trust at the runtime evaluation boundary:
- To qualify as `STAFF_VERIFIED`, a question must possess both `status === 'VERIFIED'` AND `source IN ('STAFF', 'OFFICIAL')`.
- Any record where `source === 'RULE_BASED'` is automatically demoted to `RULE_BASED_PROVISIONAL`.

---

## 4. Anti-Escalation Code Implementation & Test Proof

Both Web and Android clients enforce this rule natively:

### Web TypeScript Implementation (`topicPracticeService.ts`)
```typescript
if (status === 'VERIFIED' || status === 'PROVISIONAL_RULE') {
  if (status === 'VERIFIED' && (meta.classificationSource === 'STAFF' || meta.classificationSource === 'OFFICIAL')) {
    return 'STAFF_VERIFIED';
  }
  return 'RULE_BASED_PROVISIONAL'; // Anti-escalation demotion
}
```

### Android Kotlin Implementation (`TopicMetadata.kt`)
```kotlin
if (classificationStatus == ClassificationStatus.VERIFIED) {
    return if (classificationSource == ClassificationSource.STAFF ||
        classificationSource == ClassificationSource.OFFICIAL
    ) {
        ClassificationTrustLevel.STAFF_VERIFIED
    } else {
        ClassificationTrustLevel.RULE_BASED_PROVISIONAL // Anti-escalation demotion
    }
}
```

### Dedicated Regression Tests
1. **Web:** [`topicPracticeService.test.ts`](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/services/practice/topicPracticeService.test.ts#L22-L50)
   - Confirms that `TopicPracticeService.getEligibleVerifiedQuestions('gate')` returns strictly the 7 official questions and zero legacy rule-based questions.
2. **Android:** [`UniversalTaxonomyV3ParityTest.kt`](file:///Users/shivarampatel/Desktop/MOCK.AI/app/src/test/java/com/shiva/magics/UniversalTaxonomyV3ParityTest.kt#L36-L50)
   - `testTwoFactorTrustGate_RuleBasedVerifiedAntiEscalation()`:
     ```kotlin
     val meta = TopicMetadata(
         primaryTopicId = "linear_algebra",
         classificationStatus = ClassificationStatus.VERIFIED,
         classificationSource = ClassificationSource.RULE_BASED,
         confidence = 1.0f
     )
     assertEquals(ClassificationTrustLevel.RULE_BASED_PROVISIONAL, meta.trustLevel)
     assertFalse(meta.isEligibleForVerifiedOnly)
     assertTrue(meta.isEligibleForProvisional)
     ```

---

## 5. Certification Conclusion

Workstream A establishes with absolute certainty:
- All 51 legacy questions are individually tracked and accounted for.
- None of the 51 questions have been promoted to verified status.
- In Verified-Only practice sessions, **exactly 7 questions exist and 0 legacy questions are exposed**.
- In Provisional practice mode, the 51 questions are correctly badged as `PROVISIONAL` with confidence tooltips.

**Verdict:** **PASSED & ZERO UNAUTHORIZED TRUST PROMOTION CERTIFIED.**
