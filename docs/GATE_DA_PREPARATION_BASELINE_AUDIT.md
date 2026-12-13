# MOCK.AI — GATE DA PREPARATION SYSTEM: BASELINE AUDIT

**Author:** Principal Product Architect & Examination Data Integrity Lead  
**Scope:** GATE Data Science & Artificial Intelligence (DA) Personal Preparation Platform  
**Baseline Phase:** Phase 10G Verification Closure  
**Platform Scope:** Web Application Exclusively  
**Android Status:** Strictly Postponed (`./app` unmodified)  
**Date:** November 2026  

---

## 1. Executive Summary

This audit establishes the ground-truth technical and pedagogical baseline of MOCK.AI prior to the activation of the dedicated **GATE Data Science & Artificial Intelligence (DA) Personal Preparation System**.

MOCK.AI's mission has transitioned from a generalized multi-exam catalog to an in-depth, candidate-centric personal preparation platform for GATE DA. The candidate preparation workflow requires a closed-loop pedagogical lifecycle:
$$\text{Study Theory} \longrightarrow \text{Curate Resources \& Notes} \longrightarrow \text{Topic Practice} \longrightarrow \text{Timed Mock Testing} \longrightarrow \text{Mistake Analysis} \longrightarrow \text{Targeted Revision}$$

This document audits the repository state, syllabus taxonomy, question corpus, classification registry, and architectural invariants that form the foundation of this platform.

---

## 2. Invariant Verification & Integrity Census

### 2.1 Authentic Examination Paper Hashes
The raw examination papers contain authentic GATE questions from the 2024 and 2025 examination cycles. No statements, options, numerical answers, or formulas have been modified:

| Paper ID | Year | Questions | SHA-256 Checksum |
| :--- | :---: | :---: | :--- |
| `gate-2024-da` | 2024 | 65 | `f499ce35f6d9538f059297ef21767dda5803c750ca72e0715c24afd0d9930c7a` |
| `gate-2025-da` | 2025 | 65 | `546e538ffd35294357dae02c4f74d3c9a593f1245c151e1e559c491dc3393e99` |
| **Total Authentic Corpus** | — | **130** | **Invariant Preserved (Zero Modifications)** |

### 2.2 Canonical Syllabus Taxonomy Census
The official syllabus taxonomy is defined in [`web/src/data/topics/gate-da-196.json`](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/data/topics/gate-da-196.json) and mapped to 8 official subjects in [`web/src/data/topics/exam-taxonomies.json`](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/data/topics/exam-taxonomies.json):

| Section ID | Subject ID | Official Subject Name | Official Topics Count |
| :--- | :--- | :--- | :---: |
| `gate_da_sec_1` | `probability_and_statistics` | Probability and Statistics | 42 |
| `gate_da_sec_2` | `linear_algebra` | Linear Algebra | 21 |
| `gate_da_sec_3` | `calculus_and_optimization` | Calculus and Optimization | 8 |
| `gate_da_sec_4` | `programming_data_structures_and_algorithms` | Programming, Data Structures and Algorithms | 17 |
| `gate_da_sec_5` | `database_management_and_warehousing` | Database Management and Warehousing | 18 |
| `gate_da_sec_6` | `machine_learning` | Machine Learning | 27 |
| `gate_da_sec_7` | `artificial_intelligence` | Artificial Intelligence | 13 |
| `gate_da_sec_8` | `general_aptitude` | General Aptitude | 50 |
| **Total** | **8 Official Subjects** | **Complete Official GATE DA Syllabus** | **196 Topics** |

### 2.3 Mapping Registry Census & Trust Accounting
The fine-grained mapping registry in [`web/src/data/topics/gate-da-mapping-registry.json`](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/data/topics/gate-da-mapping-registry.json) details the classification of all 130 authentic questions:

- **Total Inspected Questions:** 130 (65 from 2024, 65 from 2025).
- **Accepted Provisional Mappings:** 129 questions.
- **Populated Topics:** 90 fine-grained topics (each having $\ge 1$ authentic question).
- **Honestly Empty Topics:** 106 fine-grained topics (0 questions, honestly reported without synthetic filler).
- **Quarantined Questions:** Exactly 1 question (`gate-2024-da-q16`, `Stacks`, spanning multiple data structures $\rightarrow$ `REVIEW_REQUIRED`).
- **Staff-Verified Promotions:** Strictly 0 new promotions (staff-verified count remains 7 platform-wide, preserving audit integrity).

---

## 3. Prior Technical Gaps Identified

Prior to this implementation phase, the platform suffered from the following limitations:

1. **No Candidate Learning Progress State:** The platform treated topic practice as ephemeral test generation. Once a practice session finished, the user had no record of whether they had studied the topic, what score they achieved, or whether the concept needed revision.
2. **Missing External Study Integration:** Candidates prepare using textbooks (e.g. Gilbert Strang for Linear Algebra, Sheldon Ross for Probability) and video lectures (e.g. MIT OCW 18.06, NPTEL). There was no facility to associate curated learning resources with specific topics.
3. **No Personal Formula / Study Notes:** Candidates could not record key formulas, derivations, or invariants per topic in Markdown format.
4. **No Automated Mistake Notebook:** When candidates answered questions incorrectly, there was no persistent log of the question, the concept misunderstood, or user notes for re-attempt.
5. **No Structured Revision Pipeline:** Weak topics (accuracy $< 50\%$) were not organized into a spaced revision queue.
6. **No Dedicated Preparation Hub:** The navigation required digging through multiple generic menus rather than presenting an authoritative GATE DA command center.

---

## 4. Operational Invariants Enforced

During this transformation, the following engineering boundaries are strictly maintained:

1. **GATE DA Exclusively:** Only GATE DA preparation flows and components are enhanced; SSC, UPSC, and other GATE disciplines remain completely unaffected.
2. **Web-Only Execution:** Android (`./app`) is strictly untouched. No Gradle builds, no Android SDK tasks, no emulators.
3. **Phase 10H Invariant:** Phase 10H was not executed; no deployment or public traffic changes are introduced.
4. **Zero Synthetic Questions:** Only authentic questions from the official GATE 2024 and 2025 DA papers are used.
5. **Zero Fake Promotions:** Provisional mappings remain accurately marked as provisional.
6. **Quarantine Invariant:** `gate-2024-da-q16` remains strictly quarantined from all candidate question pools.
7. **Clean Non-Committal Policy:** No Git commits, no Git pushes, no working directory resets.
