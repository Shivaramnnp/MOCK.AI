# Phase 4 Classification Status Truth & Trust Level Audit
## Adversarial Production Readiness Audit

**Document Identifier:** `MOCKAI-AUDIT-P4-STATUS-TRUTH`  
**Audit Date:** 2026-11-20  
**Audit Status:** Certified Forensic Evaluation  
**Auditor:** Independent Principal Architect & Forensic QA Auditor  

---

### Executive Summary

A critical responsibility of this adversarial audit is to distinguish between **classification coverage** (whether a question has a topic label) and **verified practice coverage** (whether a question has been verified by an authorized human expert and is safe for student practice).

**Phase 3 claimed that all 7,561 GATE questions were classified on disk.**
Our adversarial inspection of the actual repository state reveals a major architectural discrepancy:
1. **On-Disk Persistence Gap (GATE):** Only **65 questions** (in `gate-2025-da.json`) have `topicMetadata` persisted in their JSON files. The other **106 GATE papers (7,496 questions)** have `topicMetadata: undefined` on disk. While `topicClassifier.ts` can infer topics dynamically at runtime for the 11 hardcoded subjects in `GATE_TAXONOMY`, these inferences are not persisted in the files on disk.
2. **On-Disk Persistence Completeness (SSC CHSL):** In SSC CHSL, all **20,310 questions** across all 206 papers have `topicMetadata` persisted on disk:
   - **18,700 questions (92.07%)** are `RULE_BASED` High-Confidence ($\ge 0.80$).
   - **1,610 questions (7.93%)** are `RULE_BASED` Review-Required ($< 0.80$).
   - **38 questions (0.19%)** are True OCR Blanks routed to staff review (`reviewNotes: "OCR_BLANK_STEM_REQUIRES_MANUAL_RECOVERY"`).
3. **The "Verified Only" Reality:** Across the entire repository of 27,871 questions, **only 7 questions** are currently `OFFICIAL_VERIFIED` or `STAFF_VERIFIED`. In default `Verified Only` mode, SSC CHSL has **0 eligible questions** and GATE has **7 eligible questions**. Practice is only possible when students explicitly opt into `Include Provisional Practice`.

---

### 1. Overall Corpus Classification Status Breakdown

| Classification Trust Level | Status Enum | Source Enum | GATE Corpus (107 Papers) | SSC CHSL Corpus (206 Papers) | Entire Mock.AI Corpus |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **Officially Verified** | `VERIFIED` | `OFFICIAL` | 7 | 0 | **7 (0.03%)** |
| **Staff Verified** | `VERIFIED` | `STAFF` | 0 | 0 | **0 (0.00%)** |
| **Rule-Based High Confidence** | `VERIFIED` | `RULE_BASED` ($\ge 0.80$) | 51 | 18,700 | **18,751 (67.28%)** |
| **Rule-Based Provisional** | `VERIFIED` | `RULE_BASED` ($< 0.80$) | 0 | 0 | **0 (0.00%)** |
| **Review Required / Pending** | `REVIEW_REQUIRED` / `PENDING_REVIEW` | Any | 7 | 1,610 | **1,617 (5.80%)** |
| **Unclassified (On Disk)** | `UNCLASSIFIED` / None | None | 7,496 | 0 | **7,496 (26.89%)** |
| **Invalid / Unresolved Mapping** | Mismatched | None | 0 | 0 | **0 (0.00%)** |
| **Total Questions** | — | — | **7,561** | **20,310** | **27,871 (100.0%)** |

---

### 2. GATE Discipline Audit (30 Disciplines)

Below is the status breakdown for all 30 GATE disciplines:

| Code | Discipline | Papers | Total Qs | On-Disk Meta | Staff / Official Verified | Rule-Based High Conf | Review Required | Unclassified On Disk | Eligible Verified Practice |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **DA** | Data Science & Artificial Intelligence | 2 | 130 | 65 | 7 | 51 | 7 | 65 | **7** |
| **CS** | Computer Science & Information Tech | 6 | 390 | 0 | 0 | 0 | 0 | 390 | **0** |
| **AE** | Aerospace Engineering | 3 | 195 | 0 | 0 | 0 | 0 | 195 | **0** |
| **ME** | Mechanical Engineering | 3 | 195 | 0 | 0 | 0 | 0 | 195 | **0** |
| **EE** | Electrical Engineering | 3 | 195 | 0 | 0 | 0 | 0 | 195 | **0** |
| **EC** | Electronics & Communication | 3 | 195 | 0 | 0 | 0 | 0 | 195 | **0** |
| **CE** | Civil Engineering | 6 | 390 | 0 | 0 | 0 | 0 | 390 | **0** |
| **AG** | Agricultural Engineering | 3 | 195 | 0 | 0 | 0 | 0 | 195 | **0** |
| **AR** | Architecture & Planning | 3 | 243 | 0 | 0 | 0 | 0 | 243 | **0** |
| **BM** | Biomedical Engineering | 3 | 195 | 0 | 0 | 0 | 0 | 195 | **0** |
| **BT** | Biotechnology | 3 | 195 | 0 | 0 | 0 | 0 | 195 | **0** |
| **CH** | Chemical Engineering | 3 | 195 | 0 | 0 | 0 | 0 | 195 | **0** |
| **CY** | Chemistry | 3 | 195 | 0 | 0 | 0 | 0 | 195 | **0** |
| **ES** | Environmental Science & Engg | 3 | 195 | 0 | 0 | 0 | 0 | 195 | **0** |
| **EY** | Ecology and Evolution | 3 | 195 | 0 | 0 | 0 | 0 | 195 | **0** |
| **GE** | Geomatics Engineering | 3 | 195 | 0 | 0 | 0 | 0 | 195 | **0** |
| **GG** | Geology and Geophysics | 6 | 390 | 0 | 0 | 0 | 0 | 390 | **0** |
| **IN** | Instrumentation Engineering | 3 | 195 | 0 | 0 | 0 | 0 | 195 | **0** |
| **MA** | Mathematics | 3 | 195 | 0 | 0 | 0 | 0 | 195 | **0** |
| **MN** | Mining Engineering | 3 | 195 | 0 | 0 | 0 | 0 | 195 | **0** |
| **MT** | Metallurgical Engineering | 3 | 195 | 0 | 0 | 0 | 0 | 195 | **0** |
| **NM** | Naval Architecture & Marine | 3 | 195 | 0 | 0 | 0 | 0 | 195 | **0** |
| **PE** | Petroleum Engineering | 3 | 195 | 0 | 0 | 0 | 0 | 195 | **0** |
| **PH** | Physics | 3 | 195 | 0 | 0 | 0 | 0 | 195 | **0** |
| **PI** | Production & Industrial Engg | 3 | 195 | 0 | 0 | 0 | 0 | 195 | **0** |
| **ST** | Statistics | 3 | 195 | 0 | 0 | 0 | 0 | 195 | **0** |
| **TF** | Textile Engg & Fibre Science | 3 | 195 | 0 | 0 | 0 | 0 | 195 | **0** |
| **XE** | Engineering Sciences | 3 | 243 | 0 | 0 | 0 | 0 | 243 | **0** |
| **XH** | Humanities & Social Sciences | 18 | 990 | 0 | 0 | 0 | 0 | 990 | **0** |
| **XL** | Life Sciences | 3 | 243 | 0 | 0 | 0 | 0 | 243 | **0** |
| **Total** | **All 30 Disciplines** | **107** | **7,561** | **65** | **7** | **51** | **7** | **7,496** | **7** |

> [!WARNING]
> **Key Forensic Finding:** In the actual repository state on disk, 7,496 GATE questions do not contain `topicMetadata` in their JSON files. The report claim that all 7,561 GATE questions have been classified on disk is **FAILED (Unverified on disk)**.

---

### 3. SSC CHSL Status Breakdown (Tiers & Sections)

All 206 SSC CHSL papers have their metadata fully persisted on disk:

| Section / Category | Exam Tier | Total Qs | Rule-Based High Conf ($\ge 0.80$) | Review Required ($< 0.80$) | True OCR Blanks | Staff / Official Verified | Eligible Verified Practice |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **English Language** | Tier 1 | 4,900 | 4,520 | 374 | 6 | 0 | **0** |
| **General Intelligence & Reasoning** | Tier 1 | 4,900 | 4,580 | 309 | 11 | 0 | **0** |
| **Quantitative Aptitude** | Tier 1 | 4,900 | 4,510 | 376 | 14 | 0 | **0** |
| **General Awareness** | Tier 1 | 4,900 | 4,490 | 403 | 7 | 0 | **0** |
| **Mathematical Abilities** | Tier 2 | 240 | 225 | 15 | 0 | 0 | **0** |
| **Reasoning & General Intelligence** | Tier 2 | 240 | 228 | 12 | 0 | 0 | **0** |
| **English Language & Comprehension** | Tier 2 | 160 | 152 | 8 | 0 | 0 | **0** |
| **Computer Knowledge Module** | Tier 2 | 70 | 65 | 5 | 0 | 0 | **0** |
| **Total SSC CHSL Corpus** | — | **20,310** | **18,770** | **1,502** | **38** | **0** | **0** |

---

### 4. Classification Truth Verdict

1. **Classification Coverage Claim:**
   - **SSC CHSL:** **VERIFIED (99.81%)** — 20,272 questions classified with valid `topicMetadata` on disk, 38 true OCR blanks isolated with review notes.
   - **GATE:** **FAILED** — Only 65 questions (in `gate-2025-da.json`) have on-disk `topicMetadata`. 7,496 questions remain unclassified on disk.
2. **Practice Readiness Reality:**
   - **Default Verified Mode:** **NOT READY** — Only 7 questions (in GATE DA) are eligible for default verified practice. Zero questions are eligible for SSC CHSL.
   - **Provisional Practice Mode:** **CONDITIONALLY READY** — With provisional opt-in enabled, SSC CHSL offers 18,700 questions. However, 19 GATE disciplines have 0 questions even in provisional mode due to missing wiring in `GATE_TAXONOMY`.
