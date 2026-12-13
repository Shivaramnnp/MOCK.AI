# GATE DA Phase 3 — 196-Topic Coverage & Gap Analysis Report

**Taxonomy Scope:** Complete Official GATE DA Syllabus (196 Topics across 8 Subjects)  
**Corpus Integrated:** GATE 2024 DA (65Q) + GATE 2025 DA (65Q) + GATE 2026 DA (65Q) = 195 Authentic Questions  

---

## 1. Executive Topic Coverage Progression

| Metric | Phase 2 Baseline (2024 + 2025) | Phase 3 Ingested (2024 + 2025 + 2026) | Absolute Net Growth | Relative Expansion |
| :--- | :--- | :--- | :--- | :--- |
| **Total Official Syllabus Topics** | 196 | 196 | 0 | Unchanged |
| **Populated Topics (Count > 0)** | 90 | **105** | **+15 Topics** | **+16.7% Growth** |
| **Honestly Empty Topics (Count = 0)** | 106 | **91** | **-15 Gaps Closed** | **-14.2% Reduction** |
| **Total Authentic Questions** | 130 | **195** | **+65 Questions** | **+50.0% Growth** |
| **Eligible Practice Questions** | 129 | **194** | **+65 Questions** | **+50.4% Growth** |
| **Quarantined Questions** | 1 | **1** | 0 | Strict Isolation |
| **Staff-Verified Questions** | 0 | **0** | 0 | Strict Zero-Fabrication |
| **Platform Topic Coverage %** | 45.92% | **53.57%** | **+7.65% Net** | — |

---

## 2. Subject-Wise Coverage Analysis

| Section ID | Subject Name | Total Topics | Populated Topics | Empty Topics | Coverage % | Total Authentic Questions |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `gate_da_sec_1` | Probability and Statistics | 42 | 22 | 20 | 52.38% | 35 |
| `gate_da_sec_2` | Linear Algebra | 21 | 12 | 9 | 57.14% | 18 |
| `gate_da_sec_3` | Calculus and Optimization | 8 | 5 | 3 | 62.50% | 14 |
| `gate_da_sec_4` | Programming, Data Structures & Algorithms | 17 | 11 | 6 | 64.71% | 27 |
| `gate_da_sec_5` | Database Management and Warehousing | 18 | 12 | 6 | 66.67% | 20 |
| `gate_da_sec_6` | Machine Learning | 27 | 17 | 10 | 62.96% | 27 |
| `gate_da_sec_7` | Artificial Intelligence | 13 | 7 | 6 | 53.85% | 16 |
| `gate_da_sec_8` | General Aptitude | 50 | 19 | 31 | 38.00% | 38 |
| **Total** | **8 Official Subjects** | **196** | **105** | **91** | **53.57%** | **195** |

---

## 3. The 15 Newly Activated Topics

The ingestion of official GATE 2026 DA questions successfully activated 15 syllabus topics that previously had zero authentic questions:

1. `gate_da_t002_permutations` (Permutations) — Activated by `gate-2026-da-q33` (Bijections of 4-element set).
2. `gate_da_t022_discrete_random_variables` (Discrete random variables) — Activated by `gate-2026-da-q19` & `gate-2026-da-q20`.
3. `gate_da_t047_matrices` (Matrices) — Activated by `gate-2026-da-q21` (2x2 rotation matrix).
4. `gate_da_t105_concept_hierarchies` (Concept hierarchies) — Activated by `gate-2026-da-q43` (Data cuboids lattice).
5. `gate_da_t111_ridge_regression` (Ridge regression) — Activated by `gate-2026-da-q37` & `gate-2026-da-q55`.
6. `gate_da_t119_cross_validation` (Cross-validation) — Activated by `gate-2026-da-q12` (Train/validation partition).
7. `gate_da_t122_multi_layer_perceptron_mlp` (Multi-layer perceptron (MLP)) — Activated by `gate-2026-da-q56` (4-layer MLP parameter count).
8. `gate_da_t151_prepositions` (Prepositions) — Activated by `gate-2026-da-q6` (Parted at, door of, rented for).
9. `gate_da_t167_numerical_computation` (Numerical computation) — Activated by `gate-2026-da-q2` (3-digit product factorisation).
10. `gate_da_t173_logarithms` (Logarithms) — Activated by `gate-2026-da-q4` (Log identity).
11. `gate_da_t177_geometry` (Geometry) — Activated by `gate-2026-da-q10` (Inscribed circle geometry).
12. `gate_da_t178_elementary_statistics` (Elementary statistics) — Activated by `gate-2026-da-q7` (Mean, median, mode).
13. `gate_da_t181_deduction` (Deduction) — Activated by `gate-2026-da-q8` (Chess tournament logical elimination).
14. `gate_da_t185_numerical_reasoning` (Numerical reasoning) — Activated by `gate-2026-da-q9` (Whole number arithmetic).
15. `gate_da_t191_assembling_shapes` (Assembling shapes) — Activated by `gate-2026-da-q3` (Puzzle pieces assembly).

---

## 4. Honest Remaining Empty Topics (91 Topics)

Mock.AI refuses to manufacture synthetic questions to artificially boost coverage numbers. The remaining 91 topics are honestly documented and preserved in the platform. When a student navigates to any of these 91 topics:
1. The topic card explicitly displays `0 Authentic Questions`.
2. The UI renders the honest empty state badge `Syllabus Topic · No Authentic PYQs Available`.
3. Practice generation is strictly disabled (fail-closed).
4. Full syllabus reference, topic notes, and external study resources remain accessible for learning.
