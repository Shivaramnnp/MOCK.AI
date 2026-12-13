# GATE DA (Data Science & Artificial Intelligence) Official Taxonomy Verification

**Authority:** GATE 2024–2026 Organizing Institutes (IISc Bangalore & IITs)  
**Total Topics:** Exactly 196 Official Topics  
**Verification Status:** 100% Complete & Automatable via Vitest (`universalTaxonomyValidation.test.ts`)

---

## 1. Official Section & S.No Inventory

| Section # | Official Section Title | S.No Range | Topic Count | Key Syllabus Highlights |
|---|---|---|---|---|
| **Section 1** | Probability and Statistics | 1 – 42 | 42 | Counting, Permutations, Combinations, Axioms, Sample Space, Events, Independence, Mutually Exclusive, Marginal/Conditional/Joint Probability, Bayes' Theorem, Conditional Expectation/Variance, Mean/Median/Mode, Standard Deviation, Correlation, Covariance, RVs (Discrete & Continuous), PMF/PDF/CDF, Distributions (Discrete Uniform, Bernoulli, Binomial, Continuous Uniform, Exponential, Poisson, Normal, Standard Normal, t, Chi-squared), CLT, Confidence Intervals, z-test, t-test, Chi-squared test. |
| **Section 2** | Linear Algebra | 43 – 63 | 21 | Vector Spaces, Subspaces, Linear Dependence/Independence, Matrices, Projection/Orthogonal/Idempotent/Partition Matrices, Quadratic Forms, Linear Equations Systems/Solutions, Gaussian Elimination, Eigenvalues/Eigenvectors, Determinants, Rank, Nullity, Projections, LU Decomposition, SVD. |
| **Section 3** | Calculus and Optimization | 64 – 71 | 8 | Functions of a Single Variable, Limits, Continuity, Differentiability, Taylor Series, Maxima, Minima, Single Variable Optimization. |
| **Section 4** | Programming, Data Structures & Algorithms | 72 – 88 | 17 | Programming in Python, Stacks, Queues, Linked Lists, Trees, Hash Tables, Linear/Binary Search, Selection/Bubble/Insertion Sort, Divide and Conquer, Mergesort, Quicksort, Graph Theory, Traversals, Shortest Path. |
| **Section 5** | Database Management and Warehousing | 89 – 106 | 18 | ER Model, Relational Model/Algebra/Calculus, SQL, Integrity Constraints, Normal Forms, File Organization, Indexing, Data Types, Data Normalization, Discretization, Sampling, Compression, Data Warehouse Modelling, Multidimensional Schemas, Concept Hierarchies, Measures. |
| **Section 6** | Machine Learning | 107 – 133 | 27 | **A. Supervised Learning (107–123):** Regression, Classification, Simple/Multiple Linear, Ridge, Logistic, k-NN, Naive Bayes, LDA, SVM, Decision Trees, Bias-Variance, Cross-validation (LOO, k-fold), MLP, Feed-forward NN.<br>**B. Unsupervised Learning (124–133):** Clustering Algorithms, k-means, k-medoid, Hierarchical (Top-down, Bottom-up, Single/Multiple Linkage), Dimensionality Reduction, PCA. |
| **Section 7** | Artificial Intelligence | 134 – 146 | 13 | Search in AI (Uninformed, Informed, Adversarial), Logic in AI (Propositional, Predicate), Reasoning Under Uncertainty, Conditional Independence, Inference (Exact, Variable Elimination, Approximate, Sampling). |
| **Section 8** | General Aptitude (Common to GATE) | 147 – 196 | 50 | **A. Verbal (147–158):** Grammar, Tenses, Articles, Adjectives, Prepositions, Conjunctions, Verb-noun agreement, Parts of speech, Vocabulary, Idioms/Phrases, Reading Comprehension, Narrative Sequencing.<br>**B. Quantitative (159–179):** Data Interpretation, Bar/Pie/Data Graphs, 2D/3D plots, Maps, Tables, Numerical Computation, Estimation, Ratios, Percentages, Powers, Exponents, Logarithms, Permutations/Combinations, Series, Mensuration, Geometry, Statistics, Probability.<br>**C. Analytical (180–185):** Logic, Deduction, Induction, Analogy, Numerical Relations, Numerical Reasoning.<br>**D. Spatial (186–196):** Shape Transformation, Translation, Rotation, Scaling, Mirroring, Assembling, Grouping, Paper Folding, Paper Cutting, 2D/3D Patterns. |
| **Total** | **All 8 Sections** | **1 – 196** | **196** | **All 196 topics strictly preserved without omissions or renaming.** |

---

## 2. Integrity Verification Guarantees

1. **Sequential Stability:** The canonical schema (`web/src/data/topics/gate-da-196.json`) indexes topics strictly from `sno: 1` through `sno: 196`.
2. **Stable Identifiers:** Topic IDs follow semantic slugs: `gate_da_t001_counting` ... `gate_da_t196_patterns_in_3_dimensions`.
3. **Canonical Concept Mapping:** Every topic maps to a shared cross-examination concept ID (e.g. `concept_bayes_theorem`).
4. **Automated Vitest Regression:** Validated via `web/src/services/taxonomy/universalTaxonomyValidation.test.ts`.
