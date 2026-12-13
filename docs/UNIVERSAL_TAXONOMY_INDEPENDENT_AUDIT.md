# MOCK.AI — UNIVERSAL EXAMINATION TOPIC TAXONOMY
## Formal Independent Forensic Audit Report

**Auditor:** Principal Software Architect, Senior Data Architect, Examination Domain Specialist & Quality Assurance Engineer  
**Audit Date:** 2026-11-20  
**Target Monorepo:** Mock.AI Production Environment (`web/`, `scripts/`, `supabase/`, `docs/`)  
**Scope:** Universal Topic Taxonomy Architecture, Implementation Completeness, Real Paper Classifications, Trust Boundaries, and Practice Delivery  
**Overall Verdict:** `PARTIALLY VERIFIED` (Architecture & Core Services: `VERIFIED`; GATE DA: `VERIFIED`; GATE 29 Disciplines Ingestion: `FAILED`; SSC CHSL Coverage: `PARTIALLY VERIFIED`; Production Database Safety: `VERIFIED`)

---

## 1. Executive Summary & Forensic Baseline

An independent forensic audit was executed against the Mock.AI universal examination topic taxonomy. The objective was to ascertain whether the taxonomy is architecturally universal, complete across all 30 GATE disciplines and SSC CHSL, safe for student practice, free of misleading placeholders, and accurately wired to the 313 examination papers stored in the monorepo.

### 1.1 Empirical Corpus Baseline
| Metric | Monorepo Actual | Audit Finding |
|---|---|---|
| **Total Examination Papers** | **313 papers** | Confirmed via filesystem glob and catalog verification |
| **Total Questions in Monorepo** | **27,871 questions** | Confirmed (107 GATE papers: 7,561 Qs; 206 SSC papers: 20,310 Qs) |
| **Classified Questions** | **14,803 questions (53.11%)** | Stored with non-null, non-uncategorized topic |
| **Unclassified / Null Questions** | **13,068 questions (46.89%)** | **7,496 GATE Qs** (topic is null) + **5,572 SSC Qs** (Uncategorized) |
| **Authoritative GATE DA Topics** | **196 topics (S.No 1–196)** | Strictly verified in `web/src/data/topics/gate-da-196.json` |
| **Master Canonical Concepts** | **219 concepts** | Verified in `master-canonical-concepts.json` |
| **Registered Exam Taxonomies** | **8 exam systems** | Verified in `exam-taxonomies.json` & `topicTaxonomy.ts` |
| **Vitest Taxonomy Test Suites** | **10 suites (246/246 passing)** | Zero test failures |
| **Practice Test Suites** | **2 suites (38/38 passing)** | Zero test failures |
| **TypeScript Typecheck** | **0 errors (Clean exit)** | `tsc -p web/tsconfig.json --noEmit` verified |

---

## 2. Phase 1 — Implementation Audit

### 2.1 File Artifacts & Implementation Matrix
| File Path | Status | Finding / Evidence |
|---|---|---|
| `web/src/data/topics/gate-da-196.json` | `VERIFIED` | 196 topics strictly preserved with 1-based sequential `sno: 1..196`, section names, stable IDs, aliases, and canonical concept IDs. Zero dropped topics, zero synthetic merges. |
| `web/src/data/topics/master-canonical-concepts.json` | `PARTIALLY VERIFIED` | 219 canonical concepts across Math, DSA, ML, AI, Aptitude, English, and Reasoning. Defect: 196 concepts originate from GATE DA and 23 from SSC CHSL; GATE engineering disciplines (CS core, EC, EE, ME, CE) and Civil Services/Banking have zero canonical nodes. |
| `web/src/data/topics/exam-taxonomies.json` | `PARTIALLY VERIFIED` | Contains complete subject/section projections for `gate-da`, `ssc-chsl`, `ssc-cgl`, `ssc-mts`. Defect: `rrb-ntpc`, `upsc-cse`, `banking-po`, and `cgpdtm` have declared subjects but empty `topics: []` placeholder arrays. |
| `web/src/services/taxonomy/topicTaxonomy.ts` | `VERIFIED` | Dynamic taxonomy loader implemented with longest-prefix match fallback. Extended `TopicDefinition` with `sno`, `canonicalConceptId`, `aliases`. Fixed Kalidasa/Meghdoot ancient literature pattern tie-breaking. |
| `web/src/services/taxonomy/topicClassifier.ts` | `VERIFIED` | Removed hardcoded `'ssc-chsl'` default in favor of prefix-based inference (`gate-`, `ssc-chsl-`, `ssc-cgl-`, `rrb-ntpc-`, `upsc-cse-`, `banking-`). |
| `web/src/services/taxonomy/universalPaperClassifier.ts` | `VERIFIED` | Universal multi-stage classification pipeline: exam resolution, pattern matching, keyword scoring, novel concept proposal (`ProposedTopicCandidate`), and strict trust level assignment (`RULE_BASED_PROVISIONAL` vs `STAFF_VERIFIED`). |
| `web/src/services/practice/topicPracticeService.ts` | `VERIFIED` | Strict trust boundary enforced. Default practice pools only draw from `STAFF_VERIFIED` questions; provisional questions require explicit student toggle. |
| `web/src/services/practice/topicPracticeCloudSync.ts` | `VERIFIED` | Optimistic locking with `expectedUpdatedAt`, offline queue, and audit log tracking. |
| `web/src/components/staff/TopicReviewQueue.tsx` | `VERIFIED` | Real-time review queue with batch actions, confidence scores, pattern inspection, and staff override logging. Zero anonymous writes. |
| `web/src/screens/TopicPracticeScreen.tsx` | `VERIFIED` | Removed hardcoded `'data_science_ai'` and `'machine_learning'` fallback. Dynamically falls back to `availableSubjects[0]`. |
| `supabase/migrations/20261120_universal_taxonomy_tables.sql` | `VERIFIED` | Idempotent DDL for `canonical_concepts` and `exam_syllabus_nodes` with full RLS and `is_verified_staff(auth.uid())` authorization. No destructive operations. |
| Android Taxonomy Integration | `NOT APPLICABLE` | The repository contains only the React web application and ingestion pipelines; no native Android mobile application codebase exists in the workspace. |

---

## 3. Phase 2 & 3 — Real Data Coverage Reality Check

### 3.1 GATE Forensic Reality Check (107 Papers, 7,561 Questions)
- **Status:** `FAILED` (Classification Ingestion), `VERIFIED` (DA Taxonomy Definition)
- **Smoking Gun:** Out of 107 GATE papers in `web/src/data/exams/`, **106 papers have `topic: null` on 100% of their questions** (7,496 questions unclassified).
- `gate-2024-da.json` (65 questions) has `topic: null` on all 65 questions.
- Only **1 paper** (`gate-2025-da.json`, 65 questions) has populated `topicMetadata`.
- **Student Impact:** In `TopicPracticeScreen.tsx`, subjects with 0 available questions are filtered out. Consequently, **29 out of 30 GATE disciplines do NOT even appear in the topic practice dropdown**!

### 3.2 SSC CHSL Forensic Reality Check (206 Papers, 20,310 Questions)
- **Status:** `PARTIALLY VERIFIED`
- **Classified:** 14,738 questions (72.56%)
- **Uncategorized:** 5,570 questions (27.44%)
- **Root Cause Analysis of 5,570 Uncategorized Questions:**
  1. **General Awareness (2,692 Qs unclassified, 53.9% fail rate):** Vast open-domain questions in Art & Culture, Classical Dance, Musical Instruments, Folk Traditions, Government Schemes, and Ancient History lacked regex patterns.
  2. **Quantitative Aptitude (1,599 Qs unclassified, 32.8% fail rate):** OCR concatenation bugs (e.g., `workin` instead of `work in`), complex algebraic expressions without standard text keywords, and multi-concept geometry questions.
  3. **General Intelligence & Reasoning (1,140 Qs unclassified, 22.6% fail rate):** 568 questions contain visual image stems where the text is inside the PNG diagram, leaving the question text empty.
  4. **Tier 2 Mathematical Abilities (71 Qs unclassified, 39.4% fail rate):** Higher-difficulty calculus and probability questions not matched by Tier 1 arithmetic patterns.
  5. **Empty Question Stems (606 Qs):** 568 have valid diagram URLs (purely visual reasoning); 38 are true OCR blank stems requiring manual text recovery.

---

## 4. Phase 4 — Canonical Concepts & Architecture Quality

### 4.1 Master Canonical Concepts (`master-canonical-concepts.json`)
- **Total Concepts:** 219
- **Domain Breakdown:**
  - Probability & Statistics: 42 concepts (`stat_*`)
  - Linear Algebra: 21 concepts (`linalg_*`)
  - Calculus & Optimization: 8 concepts (`calc_*`)
  - Programming & DSA: 17 concepts (`cs_*`)
  - DBMS & Warehousing: 18 concepts (`db_*`)
  - Machine Learning: 27 concepts (`ml_*`)
  - Artificial Intelligence: 13 concepts (`ai_*`)
  - General Aptitude & Reasoning: 50 concepts (`ga_*`)
  - English Language: 8 concepts (`eng_*`)
  - General Intelligence: 8 concepts (`reasoning_*`)
  - Quantitative Aptitude: 7 concepts (`quant_*`)
- **Architectural Strengths:**
  - Strict 2-tier design: Universal canonical concepts cleanly decoupled from exam-specific syllabi.
  - Multi-directional mapping: Allows cross-exam questions (e.g., Bayes' Theorem appearing in GATE DA, GATE CS, and Banking PO) to share a single canonical concept ID while adhering to exam-specific display names.
- **Architectural Gaps:**
  - 0 concepts defined for GATE Electrical (EE), Mechanical (ME), Civil (CE), Electronics (EC), or core Computer Science (Operating Systems, Computer Networks, Theory of Computation, Compiler Design).
  - 0 concepts defined for Civil Services (UPSC CSE GS-1: Indian Polity, Modern History, Physical Geography, Indian Economy) or Banking Awareness.

---

## 5. Phase 5 — Real-World Classification Accuracy

### 5.1 Real Question Forensic Sample Matrix
A forensic probe of 25 real questions across 8 examination papers yielded the following results:
- **GATE 2024 DA (5 questions):** Ingested as `topic: null`. Universal classifier resolved 5/5 to exact official topics (e.g., Q1 -> `Verbal Aptitude / Analogies`, Q11 -> `Probability & Statistics / Mean & Variance`, Q25 -> `Artificial Intelligence / Adversarial Search`, Q45 -> `DSA / Sorting Algorithms`).
- **GATE 2025 DA (5 questions):** Pre-classified with `topicMetadata`. 5/5 matched official syllabus sections with confidence > 0.85.
- **GATE 2023 CS / EC / ME (7 questions):** Ingested as `topic: null`. Section names correctly identify subjects, but question-level topics are missing from JSON.
- **SSC CHSL Tier 1 & Tier 2 (8 questions):** 5/8 classified correctly; 3/8 unclassified due to OCR typos (`workin`), diagram-only stems, or unindexed cultural figures.

---

## 6. Phase 6 — End-to-End Delivery & Trust Boundaries

### 6.1 Trust Boundary Invariants
| Boundary | Verification Check | Result |
|---|---|---|
| **Default Practice Isolation** | Do unverified or provisional questions enter the default practice test pool? | `PASS` (`topicPracticeService.ts` strictly checks `q.topicMetadata?.classificationStatus === 'STAFF_VERIFIED'`). |
| **Opt-in Provisional Practice** | Can students explicitly opt into provisional questions? | `PASS` (`includeProvisional: true` parameter supported). |
| **Staff Override Immutability** | Can anonymous users or non-staff modify topic classifications? | `PASS` (Supabase RLS requires `is_verified_staff(auth.uid())`; LocalStorage cache logs staff UUID). |
| **Audit Trail Integrity** | Are all classification overrides recorded with timestamps and staff IDs? | `PASS` (Logged to `audit_logs` table in Supabase and `topicClassificationStore`). |

---

## 7. Status Classification & Production Readiness

| Subsystem | Audit Status | Quality Gate Notes |
|---|---|---|
| **Universal Taxonomy Engine** | `VERIFIED` | Multi-stage resolution, fallback mechanisms, zero hardcoded exam locks. |
| **GATE DA 196 Topic System** | `VERIFIED` | 100% faithful to official 196-topic syllabus with 8 strict sections. |
| **GATE 29 Other Disciplines** | `FAILED` | Syllabi declared in JSON, but 7,496 questions in 106 papers have `topic: null`. |
| **SSC CHSL Classification** | `PARTIALLY VERIFIED` | 72.56% classified; 5,570 questions need remediation. |
| **Canonical Concepts System** | `PARTIALLY VERIFIED` | 219 concepts active; needs expansion for core engineering and civil services. |
| **Staff Review Workbench** | `VERIFIED` | Real-time queue, diff viewer, audit logging, zero anonymous writes. |
| **Practice Session Delivery** | `VERIFIED` | Trust levels strictly enforced; no unverified questions served by default. |
| **Database Migrations** | `VERIFIED` | Safe, idempotent DDL ready for deployment; zero destructive statements. |

---

## 8. Prioritized Remediation Roadmap

1. **Priority 1 (GATE Question Hydration):** Execute batch classification script across all 107 GATE papers to populate `topic` and `topicMetadata` for General Aptitude (Q1–Q10) and discipline questions.
2. **Priority 2 (SSC CHSL Uncategorized Remediation):**
   - Clean OCR typographical errors (`workin` -> `work in`).
   - Add expanded regex patterns for Indian Art & Culture, Musical Instruments, and Static GK.
   - Run vision OCR/caption extractor over 568 diagram-contained stems.
3. **Priority 3 (Canonical Concepts Expansion):** Add canonical concept definitions for GATE CS core (OS, Networks, TOC, Compilers, Architecture), GATE EC, EE, ME, CE, and UPSC CSE GS-1.
4. **Priority 4 (Staff Queue Hydration):** Populate the 5,570 uncategorized questions into `TopicReviewQueue` for human-in-the-loop review.
