# Mock.AI — Universal Examination Topic Taxonomy Architecture

**Specification Version:** 1.0.0  
**Status:** IMPLEMENTED & VERIFIED  
**Author:** Principal Software Architect & Senior Data Architect  
**Scope:** Universal across GATE (all 30 disciplines), SSC (CHSL, CGL, MTS), RRB NTPC, UPSC CSE, Banking (IBPS, SBI), CGPDTM/CGEPT, and future examinations.

---

## 1. Architectural Philosophy & Principles

Mock.AI is an examination preparation and analytics engine designed to handle national competitive examinations with extreme pedagogical and technical fidelity. Competitive examinations in India differ substantially in their official syllabus design:
- **GATE** papers are discipline-specific (e.g. Data Science & AI, Computer Science, Electrical Engineering) with a uniform 15-mark General Aptitude section (10 questions) and a 85-mark technical discipline section (55 questions).
- **SSC** examinations (CHSL, CGL, MTS) test multi-subject general aptitude across English, Reasoning, Quantitative Aptitude, and General Awareness in Tier 1, with specialized modules (Computer Knowledge, Mathematical Abilities) in Tier 2.
- **UPSC CSE** partitions into Prelims General Studies Paper I and CSAT Paper II.
- **Banking** examinations evaluate speed and reasoning across Quantitative, Reasoning, English, Banking Awareness, and Computer Aptitude.

### Core Architecture Invariant
> **The platform must never force all examinations into a single rigid subject tree, nor should it duplicate canonical human knowledge across every exam.**

Instead, Mock.AI uses a two-tier architecture:
1. **Tier 1: Canonical Concept Repository** (`web/src/data/topics/master-canonical-concepts.json`). Represents domain concepts independently of exam names (e.g. `concept_bayes_theorem`, `concept_binary_search`, `concept_reading_comprehension`, `concept_indian_constitution`).
2. **Tier 2: Examination Syllabus Projections** (`web/src/data/topics/exam-taxonomies.json`). Represents exam-specific syllabus hierarchies, naming, section ordering, and numbering (e.g. Topic 12 in GATE DA is Bayes' Theorem; in GATE CS it is under Discrete Mathematics & Probability; in SSC CHSL it does not appear).

---

## 2. Universal Data Model

The conceptual hierarchy supports:
$$\text{Exam} \longrightarrow \text{Syllabus Version} \longrightarrow \text{Section} \longrightarrow \text{Subject} \longrightarrow \text{Topic} \longrightarrow \text{Subtopic} \longrightarrow \text{Concept}$$

### Node Types
- `SECTION`: Exam administrative segment (e.g., "Section 1 — Probability and Statistics", "Tier 1 — General Awareness").
- `SUBJECT`: Pedagogical domain within a section (e.g., "Mathematics", "English Language").
- `TOPIC`: Canonical or syllabus topic entity (e.g., "Bayes' Theorem", "Error Detection").
- `SUBTOPIC`: Granular sub-skill (e.g., "Spot the Error", "Functional Dependencies").
- `CONCEPT`: Atomic cross-exam concept link.

### Node Attributes
| Attribute | Type | Description |
|---|---|---|
| `id` | `TEXT` | Permanent, semantic slug ID (e.g. `gate_da_t012_bayes_theorem`). Never an array index. |
| `name` | `TEXT` | Official display name verbatim from the syllabus notice. |
| `canonicalConceptId` | `TEXT` | Foreign key referencing `master-canonical-concepts.json`. |
| `sno` | `INT` | Reference syllabus index where officially provided (e.g. 1..196 for GATE DA). |
| `sectionId` | `TEXT` | Parent section ID. |
| `subSection` | `TEXT` | Sub-section group (e.g., "A. Supervised Learning"). |
| `keywords` | `TEXT[]` | Curated token patterns and technical phrases for deterministic matching. |
| `aliases` | `TEXT[]` | Synonyms, colloquial variants, and alternate spellings. |

---

## 3. Classification Trust Boundaries

To guarantee that AI-generated or unverified classifications never enter student practice pools without authorization, Mock.AI enforces strict trust boundaries:

| Status | Source | Practice Pool Eligibility |
|---|---|---|
| `STAFF_VERIFIED` | `STAFF` or `OFFICIAL` | **Default Pool** (Eligible for all students, full-length & topic practice) |
| `RULE_BASED_PROVISIONAL` | `RULE_BASED` | **Provisional Pool** (Explicit student opt-in only) |
| `AI_PROVISIONAL` | `AI_ASSISTED` | **Quarantined** (Never in practice pools; staff review queue only) |
| `PENDING_REVIEW` / `REVIEW_REQUIRED` | `RULE_BASED` / `AI_ASSISTED` | **Staff Review Queue** (Flagged for human verification) |
| `REJECTED` | `STAFF` | **Excluded** (Excluded from all practice pools permanently) |

---

## 4. Database Schema & Migration Guarantees

The universal taxonomy infrastructure is backed by:
- `public.canonical_concepts`: Master concept repository.
- `public.exam_syllabus_nodes`: Exam-specific syllabus projections.
- `public.question_topic_classifications`: Per-question classification records.
- `public.question_classification_audit_log`: Immutable append-only staff review history.

### Safety Invariants
1. **Zero Destructive Operations:** No tables or columns are dropped; student test attempts and historical records are strictly preserved.
2. **Backward Compatibility:** All existing question JSON files continue to serve `question.topic` as a human-readable display string for mobile and web presentation, while adding `question.topicId` and `question.topicMetadata`.
3. **Row-Level Security (RLS):** Read access is granted to all authenticated and anonymous users; write operations are restricted to verified staff members via PostgreSQL `is_verified_staff(auth.uid())` checks.
