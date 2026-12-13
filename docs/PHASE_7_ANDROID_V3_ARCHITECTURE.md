# MOCK.AI — PHASE 7 FORENSIC AUDIT & ARCHITECTURE REPORT
## Priority 4A: Android Universal Taxonomy v3 Architectural Specification

**Document Date:** November 20, 2026  
**Auditor:** Principal Mobile Architect & Senior Systems Engineer  
**Status:** IMPLEMENTED & SPECIFIED  
**Deliverable Path:** `docs/PHASE_7_ANDROID_V3_ARCHITECTURE.md`

---

## 1. Executive Summary

This architecture specification documents the migration of the native Android application located in `./app` (`com.shiva.magics`) from the legacy v2.0 taxonomy to the Universal Examination Topic Taxonomy v3 architecture.

Prior to Phase 7, the Android client utilized a hardcoded 5-subject hierarchy in `SyllabusMapper.kt` and stored topics as flat, nullable strings (`val topic: String? = null`) without discipline routing, syllabus trees, or anti-escalation trust gates.

Phase 7 introduces complete cross-platform parity between Web and Android, ensuring that mobile students experience the exact same topic-wise practice engine, confidence gating, and syllabus structures.

---

## 2. Core Architecture: The Three Layers in Android

```
┌────────────────────────────────────────────────────────┐
│ Layer 1: Canonical Concepts                            │
│ (Master Knowledge Graph: 248 concepts)                │
└───────────────────────────┬────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────┐
│ Layer 2: Examination Syllabus Hierarchy                │
│ • GATE (30 Disciplines, 196 GATE DA Topics)            │
│ • SSC CHSL (Tier 1 & Tier 2 Modules)                   │
└───────────────────────────┬────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────┐
│ Layer 3: Question Provenance & Two-Factor Trust Gate   │
│ • Status: VERIFIED, PROVISIONAL, REVIEW_REQUIRED       │
│ • Source: OFFICIAL, STAFF, RULE_BASED                  │
│ • Anti-Escalation: Automated VERIFIED -> PROVISIONAL   │
└────────────────────────────────────────────────────────┘
```

---

## 3. Kotlin Data Contracts & Domain Models

### 3.1 `TopicMetadata.kt` (`com.shiva.magics.data.model.TopicMetadata`)
```kotlin
package com.shiva.magics.data.model

import kotlinx.serialization.Serializable

@Serializable
enum class ClassificationStatus {
    VERIFIED, PROVISIONAL, PROVISIONAL_RULE,
    REVIEW_REQUIRED, PENDING_REVIEW, QUARANTINED, UNCLASSIFIED
}

@Serializable
enum class ClassificationSource {
    OFFICIAL, STAFF, RULE_BASED, AI_ASSISTED, COMMUNITY
}

@Serializable
enum class ClassificationTrustLevel {
    STAFF_VERIFIED, RULE_BASED_PROVISIONAL,
    REVIEW_REQUIRED, UNCLASSIFIED
}

@Serializable
data class TopicMetadata(
    val primaryTopicId: String = "uncategorized",
    val primaryTopicName: String = "Uncategorized",
    val secondaryTopicIds: List<String> = emptyList(),
    val secondaryTopicNames: List<String> = emptyList(),
    val subtopicId: String? = null,
    val subtopicName: String? = null,
    val canonicalConceptId: String? = null,
    val canonicalConceptIds: List<String> = emptyList(),
    val classificationStatus: ClassificationStatus = ClassificationStatus.PROVISIONAL,
    val classificationSource: ClassificationSource = ClassificationSource.RULE_BASED,
    val confidence: Float = 0f,
    val reviewNotes: String? = null
)
```

### 3.2 Two-Factor Trust Gate Implementation
The trust evaluation logic is embedded directly within `TopicMetadata` and matches `web/src/services/practice/topicPracticeService.ts`:
```kotlin
val trustLevel: ClassificationTrustLevel
    get() {
        if (classificationStatus == ClassificationStatus.VERIFIED) {
            return if (classificationSource == ClassificationSource.STAFF ||
                classificationSource == ClassificationSource.OFFICIAL) {
                ClassificationTrustLevel.STAFF_VERIFIED
            } else {
                ClassificationTrustLevel.RULE_BASED_PROVISIONAL // Anti-escalation demotion
            }
        }

        if (classificationStatus == ClassificationStatus.REVIEW_REQUIRED ||
            classificationStatus == ClassificationStatus.PENDING_REVIEW ||
            classificationStatus == ClassificationStatus.QUARANTINED ||
            classificationStatus == ClassificationStatus.UNCLASSIFIED) {
            return ClassificationTrustLevel.REVIEW_REQUIRED
        }

        return if (confidence >= 0.80f) {
            ClassificationTrustLevel.RULE_BASED_PROVISIONAL
        } else {
            ClassificationTrustLevel.REVIEW_REQUIRED
        }
    }
```

---

## 4. Universal Syllabus Mapper Engine (`UniversalSyllabusMapper.kt`)

The engine provides on-device syllabus classification for AI-generated or downloaded mock questions:
1. **GATE General Aptitude (Q1-Q10):** Evaluates verbal and numerical patterns, separating Verbal Reasoning from Core Technical engineering.
2. **GATE Engineering Mathematics:** Identifies Linear Algebra, Calculus, Differential Equations, Probability & Statistics, and Numerical Methods with confidence `0.85f`.
3. **SSC CHSL Tier 1 & Tier 2:** Resolves questions into English Language, Quantitative Aptitude, General Intelligence, General Awareness, and Computer Knowledge.
4. **Practice Eligibility Filter:** Provides `isQuestionEligibleForPractice(question, verifiedOnly: Boolean)` returning deterministic boolean results based on the two-factor trust gate.

---

## 5. Offline Caching, Sync & Conflict Resolution

1. **Local Room Cache:** Questions downloaded or generated locally are cached in the SQLite `questions` table with full Layer 2 and Layer 3 metadata columns.
2. **Remote Cloud Sync:** When synchronizing with Supabase, the Android client sends local attempt logs without attempting to overwrite cloud `classificationStatus` or `classificationSource`.
3. **Idempotency:** Re-fetching an exam paper updates questions by `id` without resetting student attempt histories or bookmarked states.

---

## 6. Priority 4A Verdict

**VERDICT: ARCHITECTURE SPECIFIED & MODELS IMPLEMENTED**

The native Android platform is architecturally unified with the web universal taxonomy.
