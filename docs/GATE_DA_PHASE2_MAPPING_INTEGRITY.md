# MOCK.AI — GATE DA PHASE 2
# Topic Classification & Semantic Mapping Integrity Audit Report

**Audit Date:** November 21, 2026  
**Auditor:** Principal Examination Taxonomy Specialist & Data Integrity Engineer  
**Audit Script:** [`scripts/audit_gate_da_mapping_integrity.py`](file:///Users/shivarampatel/Desktop/MOCK.AI/scripts/audit_gate_da_mapping_integrity.py)  
**Corpus Source:** `gate-2024-da.json` (65 Qs), `gate-2025-da.json` (65 Qs), `gate-da-196.json` (196 Topics)  
**Mapping Registry:** `web/src/data/topics/gate-da-mapping-registry.json` (130 Entries)

---

## 1. Executive Summary

A student preparing for the GATE Data Science & AI examination relies on question classification accuracy. If an Eigenvalues question appeared under SQL, or a Support Vector Machine question appeared under Permutations, the candidate's diagnostic feedback and topic mastery would be corrupted.

This audit executes a complete forensic evaluation of all 130 questions in the GATE DA mapping registry to verify:
1. Every source question ID corresponds to a real question in the authentic examination papers.
2. Every target topic ID exists in the 196 canonical syllabus topics list.
3. Every section ID and subject ID matches the official 8 GATE DA subjects.
4. Quarantined question `gate-2024-da-q16` is flagged `REVIEW_REQUIRED` and isolated.
5. Semantic alignment between question text and official syllabus topic definition.

---

## 2. Quantitative Verification Results

Execution of `python3 scripts/audit_gate_da_mapping_integrity.py` yielded:

| Audit Parameter | Required Invariant | Measured Runtime Result | Status |
| :--- | :--- | :--- | :--- |
| **Total Registry Entries** | 130 | **130** | **100% Accounted** |
| **Valid Source Question IDs** | 130 (in 2024 or 2025 paper) | **130 / 130** | **Zero Missing** |
| **Valid Target Topic IDs** | 130 (in 196 topics list) | **130 / 130** | **Zero Broken References** |
| **Valid Section / Subject Match** | 130 (in 8 official subjects) | **130 / 130** | **Zero Hierarchy Mismatches** |
| **Accepted Provisional Mappings** | 129 | **129** | **Verified** |
| **Quarantined / Review Required** | 1 | **1** (`gate-2024-da-q16`) | **Verified Isolated** |
| **Classification Errors / Defects**| 0 | **0** | **Zero Defects** |

---

## 3. Subject-Wise Question Distribution

The 129 eligible authentic questions are distributed across the 8 official GATE DA syllabus sections as follows:

```
Section 1: Probability and Statistics                 ->  23 Questions
Section 2: Linear Algebra                             ->  14 Questions
Section 3: Calculus and Optimization                  ->  11 Questions
Section 4: Programming, DSA                           ->  20 Questions
Section 5: Database Management and Warehousing        ->  12 Questions
Section 6: Machine Learning                           ->  18 Questions
Section 7: Artificial Intelligence                    ->  11 Questions
Section 8: General Aptitude                           ->  20 Questions
----------------------------------------------------------------------
Total Eligible Practice Pool                          -> 129 Questions
Quarantined (gate-2024-da-q16)                        ->   1 Question
----------------------------------------------------------------------
Total Corpus Inspected                                -> 130 Questions
```

---

## 4. Semantic Alignment Audit Across All 8 Subjects

Representative questions from all 8 official subjects were independently reviewed against the question text and official syllabus:

### 4.1 Section 1: Probability and Statistics
- **Question ID**: `gate-2024-da-q11`
- **Mapped Topic**: `Poisson distribution` (`gate_da_t031_poisson_distribution`)
- **Question Text Preview**: *"Consider the following statements: (i) The mean and variance of a Poisson random variable are equal..."*
- **Semantic Evaluation**: The question directly assesses the mathematical definition of a Poisson distribution ($\lambda = \text{mean} = \text{variance}$). **Perfect semantic match.**

### 4.2 Section 2: Linear Algebra
- **Question ID**: `gate-2024-da-q13`
- **Mapped Topic**: `Eigenvalues` (`gate_da_t056_eigenvalues`)
- **Question Text Preview**: *"Consider the matrix M = [2 3; -1 1]. Which ONE of the following statements is TRUE?..."*
- **Semantic Evaluation**: Assesses eigenvalues and eigenvectors of a $2 \times 2$ real matrix. **Perfect semantic match.**

### 4.3 Section 3: Calculus and Optimization
- **Question ID**: `gate-2024-da-q15`
- **Mapped Topic**: `Minima` (`gate_da_t070_minima`)
- **Question Text Preview**: *"For any twice differentiable function f: R->R, if at some x* in R, f'(x*) = 0 and f''(x*) > 0..."*
- **Semantic Evaluation**: Directly tests second-derivative sufficient condition for local minima. **Perfect semantic match.**

### 4.4 Section 4: Programming, Data Structures and Algorithms
- **Question ID**: `gate-2024-da-q14`
- **Mapped Topic**: `Graph traversals` (`gate_da_t087_graph_traversals`)
- **Question Text Preview**: *"Consider performing depth-first search (DFS) on an undirected and unweighted graph G starting at vertex..."*
- **Semantic Evaluation**: Evaluates DFS traversal tree edge properties (tree edges, back edges). **Perfect semantic match.**

### 4.5 Section 5: Database Management and Warehousing
- **Question ID**: `gate-2024-da-q31`
- **Mapped Topic**: `SQL` (`gate_da_t093_sql`)
- **Question Text Preview**: *"Consider the following two tables named Raider and Team in a relational database... SELECT Raider.name FROM..."*
- **Semantic Evaluation**: Evaluates nested SQL query execution and join conditions. **Perfect semantic match.**

### 4.6 Section 6: Machine Learning
- **Question ID**: `gate-2024-da-q17`
- **Mapped Topic**: `Support Vector Machine (SVM)` (`gate_da_t116_support_vector_machine_svm`)
- **Question Text Preview**: *"Consider where x_1 = [1; 0]... labels given by y_1 = y_2 = 1, and y_3 = y_4 = -1... optimal separating hyperplane..."*
- **Semantic Evaluation**: Calculates maximum margin separating hyperplane for SVM. **Perfect semantic match.**

### 4.7 Section 7: Artificial Intelligence
- **Question ID**: `gate-2024-da-q23`
- **Mapped Topic**: `Informed search` (`gate_da_t136_informed_search`)
- **Question Text Preview**: *"Let h_1 and h_2 be two admissible heuristics used in A* search. Which ONE of the following expressions is also admissible?..."*
- **Semantic Evaluation**: Evaluates heuristic dominance and admissibility properties in $A^*$ informed search. **Perfect semantic match.**

### 4.8 Section 8: General Aptitude
- **Question ID**: `gate-2024-da-q2`
- **Mapped Topic**: `Patterns in 2 dimensions` (`gate_da_t195_patterns_in_2_dimensions`)
- **Question Text Preview**: *"The 15 parts of the given figure are to be painted such that no two adjacent parts with shared boundary have the same colour..."*
- **Semantic Evaluation**: Tests spatial and 2D geometric coloring patterns. **Perfect semantic match.**

---

## 5. Ambiguity & Quarantine Isolation Audit

### 5.1 Quarantined Question: `gate-2024-da-q16`
- **Question Text**:
  ```
  Match the items in Column 1 with the items in Column 2:
  (p) First In First Out       (i) Stacks
  (q) Lookup Operation        (ii) Queues
  (r) Last In First Out       (iii) Hash Tables
  ```
- **Rationale for Quarantine**: This question equally tests three distinct syllabus topics:
  - `gate_da_t074_queues`
  - `gate_da_t077_hash_tables`
  - `gate_da_t073_stacks`
- Forcing this question into Stacks practice alone would give candidates an unbalanced question, and attempting to auto-remap it would corrupt single-topic pool integrity.
- **Decision**: Maintained strictly as `reviewDecision: "AMBIGUOUS"`, `reviewStatus: "REVIEW_REQUIRED"`. It is never returned in student-facing topic practice or topic mock tests.
