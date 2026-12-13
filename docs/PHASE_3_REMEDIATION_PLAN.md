# MOCK.AI — PHASE 3 REMEDIATION PLAN
## Evidence-Based Question Classification & Universal Taxonomy Remediation

**Author:** Principal Software Architect, Senior Data Architect, Examination Domain Specialist & Quality Assurance Engineer  
**Date:** 2026-11-20  
**Status:** Approved for Execution  
**Target Repository:** Mock.AI Monorepo (`web/`, `scripts/`, `docs/`, `supabase/`)

---

## 1. Verified Repository Baselines

Before designing or executing any remediation, an independent verification confirmed the exact baseline state of the repository:

| Metric | Reported Baseline | Confirmed Repository State | Discrepancy / Note |
|---|---:|---:|---|
| **Total Examination Papers** | 313 | **313** | Confirmed (107 GATE, 206 SSC CHSL) |
| **Total Questions** | 27,871 | **27,871** | Confirmed |
| **GATE Papers** | 107 | **107** | Confirmed across 30 disciplines |
| **GATE Total Questions** | 7,561 | **7,561** | Confirmed |
| **GATE Questions Without Topics** | 7,496 | **7,496** | Confirmed (99.14% unclassified in JSON) |
| **GATE DA Reference Topics** | 196 | **196** | Strictly preserved in `gate-da-196.json` (S.No 1–196) |
| **GATE GA Questions** | 1,070 | **1,070** | Confirmed (1,060 without topic metadata) |
| **SSC CHSL Papers** | 206 | **206** | Confirmed (196 Tier 1, 8 Tier 2 Obj, 2 Tier 2 Desc) |
| **SSC CHSL Total Questions** | 20,310 | **20,310** | Confirmed |
| **SSC CHSL Classified Questions** | 14,738 | **14,738** | Confirmed (72.56%) |
| **SSC CHSL Uncategorized Questions** | 5,570 | **5,572** | Confirmed (27.44% unclassified) |
| **SSC CHSL Empty Stems** | 606 | **606** | Confirmed (568 diagram stems, 38 pure blanks) |
| **Master Canonical Concepts** | 219 | **219** | Confirmed in `master-canonical-concepts.json` |

---

## 2. Core Architectural Principles & Invariants

1. **Three-Tier Separation:**
   - **Canonical Concepts:** Fundamental academic ideas (`master-canonical-concepts.json`).
   - **Exam Syllabus Projections:** Where the concept lives in an examination's syllabus (`exam-taxonomies.json`, `topicTaxonomy.ts`).
   - **Question Metadata:** The relationship between a specific question and its concepts/topics with confidence and provenance (`topicMetadata`).
2. **Immutable Provenance:**
   - Automated classifications are tagged as `RULE_BASED_PROVISIONAL` or `REVIEW_REQUIRED`.
   - Never label automated inference as `STAFF_VERIFIED` or `OFFICIAL_VERIFIED`.
   - Never overwrite raw student questions or answer options.
3. **No Silenced Data:**
   - Non-classifiable questions must remain explicitly `UNCLASSIFIED` or `REVIEW_REQUIRED` rather than dumped into a generic topic.
   - Real diagram questions must have their image references inspected.
   - The 38 OCR blank stems must be routed to a recovery queue, never hallucinated.

---

## 3. Detailed Remediation Roadmap

```
                               PHASE 3 EXECUTION TIMELINE
┌───────────────────────┐   ┌───────────────────────┐   ┌───────────────────────┐
│ Phase B: GATE Pass    │──>│ Phase C: SSC CHSL     │──>│ Phase D: Concepts     │
│ • GA Q1–Q10 (1,060 Qs)│   │ • Art & Culture GK    │   │ • GATE CS Core        │
│ • DA 196 S.No 1–196   │   │ • Quant OCR Typos     │   │ • Core Engineering    │
│ • 29 Discipline Syll. │   │ • 568 Diagram Stems   │   │ • Civil Services GS-1 │
└───────────────────────┘   └───────────────────────┘   └───────────────────────┘
                                        │
                                        ▼
                            ┌───────────────────────┐   ┌───────────────────────┐
                            │ Phase E: Integration  │──>│ Phase F: Verification │
                            │ • Student Practice UI │   │ • 246+ Vitest Suites  │
                            │ • Staff Review Queue  │   │ • Ground Truth Eval   │
                            │ • Android/Web Compat  │   │ • Publish 7 Reports   │
                            └───────────────────────┘   └───────────────────────┘
```

### Phase B — GATE Classification Implementation
1. **General Aptitude Separation:**
   - Questions 1–10 across all 107 papers (1,070 questions) share the common GATE GA syllabus (Verbal Aptitude, Quantitative Aptitude, Analytical Aptitude, Spatial Aptitude).
   - Classify using the 50 authoritative GATE GA topics (`gate_da_t147` to `gate_da_t196` / `gate-common-ga-topics.json`).
2. **GATE DA 196 Topic Mapping:**
   - For `gate-2024-da.json` (65 questions) and `gate-2025-da.json` (65 questions), map against the official 196-topic taxonomy preserving `sno: 1..196` and canonical links.
3. **29 GATE Engineering & Science Disciplines:**
   - For AE, AG, AR, BM, BT, CE, CH, CS, CY, EC, EE, ES, EY, GE, GG, IN, MA, ME, MN, MT, NM, PE, PH, PI, ST, TF, XE, XH, XL:
   - Identify section boundaries (SectionId, SectionName, question numbers Q11–Q65).
   - Ingest discipline syllabus sections and subjects from `gate-subjects-topics.json` and `exam-taxonomies.json`.
   - Map questions with high-confidence domain keywords and formula patterns to official syllabus topics.
   - Maintain `classificationStatus: 'RULE_BASED_PROVISIONAL'` with evidence logs.

### Phase C — SSC CHSL Remediation
1. **General Awareness Remediation (2,692 questions):**
   - Ingest specialized dictionaries: Indian Art & Culture (Classical Dances, Musical Instruments, Folk Traditions), Static GK (National Parks, Biosphere Reserves, Rivers, Census 2011), Ancient/Medieval Dynasties, Government Schemes.
2. **Quantitative Aptitude OCR Typo Correction (1,599 questions):**
   - Implement searchable text normalization for OCR concatenation bugs (`workin` $\rightarrow$ `work in`, `trainrunning` $\rightarrow$ `train running`) without mutating raw `questionText`.
   - Add regex detectors for pure algebraic equations ($x + 1/x = k$) and trigonometric height/distance formulas.
3. **Diagram-Based Questions (568 questions):**
   - Check image references in `web/public/exam-assets/`.
   - If stem is empty but `diagramUrl` exists in Reasoning section, classify as `Spatial & Visual Reasoning` with subtopic `Embedded Figures` or `Pattern Completion`.
4. **OCR Blank Questions (38 questions):**
   - Keep explicitly as `CORRUPTED_STEM_REQUIRES_MANUAL_REVIEW`, routing to `TopicReviewQueue`.

### Phase D — Master Canonical Concept Expansion
1. Expand `master-canonical-concepts.json`:
   - Add core GATE CS concepts: Operating Systems (CPU Scheduling, Virtual Memory, Deadlocks), Computer Networks (OSI, TCP/IP, Congestion Control), Theory of Computation (Regular Languages, DFA/NFA, Turing Machines), Compiler Design (LL/LR Parsing, Code Generation), Computer Architecture (Pipelining, Cache Coherence).
   - Add core Engineering concepts for EC, EE, ME, CE.
   - Add UPSC GS-1 concepts (Polity, History, Climatology, Macroeconomics).
2. Validate zero duplicate IDs, strict parent-child hierarchies, and valid aliases.

### Phase E — Practice & Staff Review Integration
1. Update `TopicPracticeScreen.tsx`:
   - Ensure all 30 GATE disciplines render in the practice selector.
   - Display clear question availability badges (`Available for practice`, `Partially available`, `Classification in progress`).
2. Verify `TopicReviewQueue.tsx`:
   - Ensure all `REVIEW_REQUIRED` questions flow into the staff workbench.
   - Enforce authenticated staff promotion to `STAFF_VERIFIED`.

### Phase F — Independent Final Verification
1. Recalculate corpus classification metrics.
2. Execute ground-truth benchmark across the 25-question representative matrix.
3. Run all Vitest suites and TypeScript checks.
4. Publish the six subsequent Phase 3 deliverables.
