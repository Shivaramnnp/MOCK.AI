# GATE DA Phase 3 — Question Bank Baseline Audit

**Executive Summary:**  
Prior to the execution of Phase 3, Mock.AI supported a baseline corpus of 130 authentic GATE Data Science and Artificial Intelligence (DA) questions spanning two examination editions (GATE 2024 DA and GATE 2025 DA). All questions were forensic-level authentic questions extracted from official organizing institute question papers.

---

## 1. Baseline Question Inventory by Edition

| Examination Edition | Organizing Institute | Official Session | Total Questions | Maximum Marks | Verification Authority |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **GATE 2024 DA** | IISc Bangalore | Forenoon (Single Session) | 65 | 100.0 | Official Final Answer Key |
| **GATE 2025 DA** | IIT Roorkee | Single Session | 65 | 100.0 | Official Final Answer Key |
| **Baseline Total** | — | — | **130** | **200.0** | — |

---

## 2. Baseline Classification & Trust Distribution

The 130 authentic questions in the pre-Phase 3 baseline were categorized across the platform trust categories as follows:

| Trust Category | Count | Status Description | Practice Accessibility |
| :--- | :--- | :--- | :--- |
| **Staff-Verified (Fine Topics)** | **0** | Fine-grained leaf topics strictly require manual subject-matter staff sign-off. | 0 (Strict Fail-Closed) |
| **Accepted Provisional** | **129** | Algorithmically matched to canonical 196 topics with syllabus audit confidence $\ge 0.85$. | 129 (Surfaced via Provisional Mode) |
| **Pending Review / Quarantined** | **1** | Multi-structure spanning question `gate-2024-da-q16` quarantined for expert disambiguation. | 0 (Strict Fail-Closed Quarantine) |
| **Unclassified** | **0** | All authentic questions mapped to structured syllabus metadata. | 0 |
| **Synthetic / Mock Questions** | **0** | Strict Zero-Synthetic Invariant enforced. | 0 |
| **Total Inspected** | **130** | — | **129 Eligible** |

---

## 3. Topic Coverage Baseline across 196 Official Syllabus Topics

The official GATE DA syllabus specifies 196 fine-grained topics across 8 subjects. In the baseline:

- **Total Official Topics:** 196
- **Populated Topics (Count > 0):** 90 topics (45.92%)
- **Honestly Empty Topics (Count = 0):** 106 topics (54.08%)
- **Quarantined Topics:** 0 (Only the specific question `gate-2024-da-q16` quarantined, leaving Stacks with 1 question from 2025).

### Subject-Wise Baseline Distribution

| Subject Code | Official Subject Name | Total Syllabus Topics | Baseline Populated Topics | Baseline Empty Topics | Baseline Question Count |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `sec_1` | Probability and Statistics | 42 | 19 | 23 | 23 |
| `sec_2` | Linear Algebra | 21 | 10 | 11 | 14 |
| `sec_3` | Calculus and Optimization | 8 | 5 | 3 | 11 |
| `sec_4` | Programming, Data Structures and Algorithms | 17 | 10 | 7 | 20 |
| `sec_5` | Database Management and Warehousing | 18 | 9 | 9 | 12 |
| `sec_6` | Machine Learning | 27 | 14 | 13 | 18 |
| `sec_7` | Artificial Intelligence | 13 | 7 | 6 | 11 |
| `sec_8` | General Aptitude | 50 | 16 | 34 | 20 |
| **Total** | **8 Official Subjects** | **196** | **90** | **106** | **129 Eligible + 1 Quarantined = 130** |

---

## 4. Key Limitations & Objectives for Phase 3 Expansion

1. **Severe Topic Coverage Gaps:** 106 out of 196 topics (54.08%) had zero questions, leaving critical areas (such as Permutations, Combinations, Concept Hierarchies, Cross-Validation, Multilayer Perceptrons, Ridge Regression) unrepresented.
2. **Missing GATE 2026 DA Paper:** The February 2026 examination conducted by IIT Guwahati had concluded, and its official Master Question Paper and Final Answer Key were published but not yet ingested into Mock.AI.
3. **Data Integrity Mandate:** Ingesting GATE 2026 DA must preserve the strict invariants:
   - Zero synthetic questions.
   - Zero fabricated staff-verification.
   - Fail-closed isolation for empty topics and quarantined questions.
   - Exact count reconciliation between UI badges and practice test generation pools.
