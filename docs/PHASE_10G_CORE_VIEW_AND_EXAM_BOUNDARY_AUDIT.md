# Phase 10G — Core View and Examination Boundary Audit Report

**Phase:** 10G (Hosted Security Verification Closure, Final Regression & Production Readiness Audit)  
**Role:** Principal Web Architect, Supabase Security Engineer, QA Release Manager  
**Scope:** GATE DA Core View Backward Compatibility & Multi-Exam Tier Boundary Isolation  
**Execution Timestamp:** 2026-11-21  
**Status:** **AUDITED & CERTIFIED**

---

## 1. Executive Summary

Phase 10G conducted a thorough architectural and runtime audit of the Core View backward compatibility layer and cross-examination boundary enforcement.

The audit conclusively reconciled earlier documentation descriptions of "seven modules" with the actual 6-module implementation, confirmed that legacy broad-topic practice remains 100% operational across all 130 authentic GATE DA questions, and verified that strict discipline and tier isolation boundaries remain impregnable across GATE and SSC CHSL.

```mermaid
flowchart TD
    subgraph GATE["GATE Examination"]
        DA["Data Science & AI (DA)"] --> FG["Fine-Grained 196-Topic Selector"]
        DA --> CV["Core View (6 Modules)"]
        CV --> M1["1. Probability & Statistical Inference"]
        CV --> M2["2. Linear Algebra & Optimization"]
        CV --> M3["3. Programming & Data Structures"]
        CV --> M4["4. Database Management & Warehousing"]
        CV --> M5["5. Machine Learning"]
        CV --> M6["6. Artificial Intelligence"]
    end
    subgraph SSC["SSC CHSL Examination"]
        T1["Tier 1 (CBT)"] --> S1["English Language"]
        T1 --> S2["General Intelligence & Reasoning"]
        T1 --> S3["Quantitative Aptitude"]
        T1 --> S4["General Awareness"]
        T2["Tier 2 (Descriptive / Skill)"] --> S5["Computer Knowledge (Quarantined from Tier 1)"]
    end
```

---

## 2. Forensic Reconciliation: Six Core Modules vs. Seven Syllabus Sections

### A. The Inconsistency in Earlier Reports
Earlier phase reports (e.g. Phase 10D and Phase 8) occasionally referred to "seven runtime modules" when describing the GATE DA Core View.

### B. Canonical Ground Truth
An inspection of the official GATE DA examination syllabus and the codebase reveals:
1. The **official GATE DA syllabus** organizes technical content into **7 technical sections** (plus Section 8 General Aptitude):
   * Section 1: Probability and Statistics
   * Section 2: Linear Algebra
   * Section 3: Calculus and Optimization
   * Section 4: Programming, Data Structures and Algorithms
   * Section 5: Database Management and Warehousing
   * Section 6: Machine Learning
   * Section 7: Artificial Intelligence
2. In the **codebase implementation** (`web/src/services/taxonomy/topicTaxonomy.ts`, lines 2059–2316), Section 2 (Linear Algebra) and Section 3 (Calculus & Optimization) were architecturally unified into a single comprehensive mathematical module:
   * **`linear_algebra_optimization`** ("Linear Algebra & Optimization")
3. Consequently, the actual runtime Core View presents exactly **6 modules**:
   1. `probability_statistics_inference` ("Probability & Statistical Inference")
   2. `linear_algebra_optimization` ("Linear Algebra & Optimization")
   3. `programming_data_structures` ("Programming & Data Structures")
   4. `database_management` ("Database Management & Warehousing")
   5. `machine_learning` ("Machine Learning")
   6. `artificial_intelligence` ("Artificial Intelligence")

Selecting any of these 6 modules dynamically aggregates all 130 authentic questions from both 2024 and 2025 papers without data loss or classification error.

---

## 3. Examination & Tier Boundary Isolation Audit

### A. SSC CHSL Tier 1 Isolation
* **Route:** `http://127.0.0.1:3000/#topic_practice` $\rightarrow$ Exam: `SSC CHSL` $\rightarrow$ Tier: `Tier 1 (CBT)`
* **Eligible Subjects Available:** Exactly 4:
  1. `English Language`
  2. `General Intelligence & Reasoning`
  3. `Quantitative Aptitude`
  4. `General Awareness`
* **Tier 2 Subject Quarantine:** `Computer Knowledge` is strictly quarantined to Tier 2 and is completely absent from Tier 1 subject selectors.
* **Marking Scheme Boundary:** Verified at `+2.0 correct | -0.50 negative`.

### B. GATE Boundary Enforcement
* **Marking Scheme:**
  * 1-mark MCQ: -0.33 negative marking
  * 2-mark MCQ: -0.66 negative marking
  * MSQ & NAT: 0 negative marking
* **Discipline Isolation:** Selecting `Data Science and Artificial Intelligence (DA)` strictly filters questions to `examId === 'gate-da'`, completely barring questions from other GATE disciplines (e.g. CS, EC, ME, EE).
