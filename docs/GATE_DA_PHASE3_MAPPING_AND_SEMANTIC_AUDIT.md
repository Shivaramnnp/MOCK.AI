# GATE DA Phase 3 — Topic Mapping & Semantic Audit

**Registry Baseline:** `web/src/data/topics/gate-da-mapping-registry.json`  
**Syllabus Hierarchy:** `web/src/data/topics/gate-da-196.json` (196 Official Topics)  
**Total Mappings:** 195 Total (130 Baseline + 65 Newly Ingested 2026 Questions)  

---

## 1. Mapping Governance & Taxonomy Policy

Every question in the GATE DA corpus is mapped to the fine-grained syllabus hierarchy under the following strict rules:
1. **Canonical ID Matching:** Mappings must resolve exclusively to one of the 196 official leaf topic IDs defined in `gate-da-196.json`.
2. **Provenance Tracking:** All 65 newly mapped questions carry `mappingProvenance: "GATE_DA_OFFICIAL_IITG_2026_INGESTION"`.
3. **Trust Classification Guardrail:** All 65 newly ingested questions are marked with `reviewStatus: "ACCEPTED_PROVISIONAL"` and `reviewDecision: "ACCEPTED_CANDIDATE"`.
4. **Staff Verification Prohibition:** Zero questions are promoted to `STAFF_VERIFIED` automatically. Fine-grained staff verification remains strictly 0.
5. **Quarantine Invariance:** The ambiguous question `gate-2024-da-q16` (spanning Stacks, Queues, Heaps, and Hash Tables) remains strictly quarantined under `reviewStatus: "REVIEW_REQUIRED"` and `reviewDecision: "AMBIGUOUS"`.

---

## 2. Ingested 2026 Questions Semantic Classification Matrix

| Question ID | Canonical Leaf Topic ID | Canonical Topic Name | Parent Subject | Rationale / Semantic Evidence |
| :--- | :--- | :--- | :--- | :--- |
| `gate-2026-da-q1` | `gate_da_t156_words_idioms_and_phrases_in_context` | Words, idioms and phrases in context | General Aptitude | Verbal analogy testing antonyms (verbosity:brevity vs insolence:respect). |
| `gate-2026-da-q2` | `gate_da_t167_numerical_computation` | Numerical computation | General Aptitude | 3-digit number digit product factorisation 70 = 2×5×7, sum = 14. |
| `gate-2026-da-q3` | `gate_da_t191_assembling_shapes` | Assembling shapes | General Aptitude | Spatial assembly of 4 puzzle pieces without overlap into target shape P. |
| `gate-2026-da-q4` | `gate_da_t173_logarithms` | Logarithms | General Aptitude | Algebraic log identity n^(log10 m) = m^(log10 n). |
| `gate-2026-da-q5` | `gate_da_t157_reading_and_comprehension` | Reading and comprehension | General Aptitude | Logical inference from conditional text passage regarding movie financing. |
| `gate-2026-da-q6` | `gate_da_t151_prepositions` | Prepositions | General Aptitude | Grammatical sequence of English prepositions (at; of; for). |
| `gate-2026-da-q7` | `gate_da_t178_elementary_statistics` | Elementary statistics | General Aptitude | 5-integer sample with mean=12, median=18, unique mode=20. |
| `gate-2026-da-q8` | `gate_da_t181_deduction` | Deduction | General Aptitude | Deductive reasoning puzzle from chess elimination constraints. |
| `gate-2026-da-q9` | `gate_da_t185_numerical_reasoning` | Numerical reasoning | General Aptitude | Distinct single-digit whole numbers in product arithmetic equation. |
| `gate-2026-da-q10` | `gate_da_t177_geometry` | Geometry | General Aptitude | Area of circular segment formed by inscribed triangle with 45° angle. |
| `gate-2026-da-q11` | `gate_da_t133_principal_component_analysis_pca` | Principal Component Analysis (PCA) | Machine Learning | Orthogonality of principal component direction vectors (theta = 90°). |
| `gate-2026-da-q12` | `gate_da_t119_cross_validation` | Cross-validation | Machine Learning | Train/validation sample partition for 10-class classifier. |
| `gate-2026-da-q13` | `gate_da_t135_uninformed_search` | Uninformed search | Artificial Intelligence | Identification of informed heuristic search (A*) vs uninformed BFS/DFS/DLS. |
| `gate-2026-da-q14` | `gate_da_t140_predicate_logic` | Predicate logic | Artificial Intelligence | Truth value and natural language translation of quantified FOL sentences. |
| `gate-2026-da-q15` | `gate_da_t085_quicksort` | Quicksort | Programming/DSA | Quicksort average case recurrence with first element as pivot. |
| `gate-2026-da-q16` | `gate_da_t072_programming_in_python` | Programming in Python | Programming/DSA | Mutable default list argument persistence in Python function definition. |
| `gate-2026-da-q17` | `gate_da_t095_normal_forms` | Normal forms | Database Management | Candidate keys and normal form derivation from functional dependency set. |
| `gate-2026-da-q18` | `gate_da_t104_schemas_for_multidimensional_data_models` | Schemas for multidimensional data models | Database Management | 3D data cube aggregation roll-up across Store dimension. |
| `gate-2026-da-q19` | `gate_da_t022_discrete_random_variables` | Discrete random variables | Probability and Statistics | Probability distribution of minimum element in randomly chosen subset of {1..2026}. |
| `gate-2026-da-q20` | `gate_da_t022_discrete_random_variables` | Discrete random variables | Probability and Statistics | Discrete non-negative integer variable with tail probability P(X >= k) = (1/2)^k. |
| `gate-2026-da-q21` | `gate_da_t047_matrices` | Matrices | Linear Algebra | 2x2 planar rotation matrix powers and geometric transformations. |
| `gate-2026-da-q22` | `gate_da_t071_optimization_involving_a_single_variable` | Optimization involving a single variable | Calculus and Optimization | Convex sets and geometric bounding regions in R^3. |
| `gate-2026-da-q23` | `gate_da_t108_classification_problems` | Classification problems | Machine Learning | Matching ML tasks (clustering, classification, sampling, feature extraction) to algorithms. |
| `gate-2026-da-q24` | `gate_da_t139_propositional_logic` | Propositional logic | Artificial Intelligence | Propositional entailment definition: X entails Y iff whenever X is true, Y is true. |
| `gate-2026-da-q25` | `gate_da_t076_trees` | Trees | Programming/DSA | Unique binary tree reconstruction from Pre-order and In-order sequences. |
| `gate-2026-da-q26` | `gate_da_t091_relational_algebra` | Relational algebra | Database Management | Relational algebra equivalences between natural join, projection, and cross product. |
| `gate-2026-da-q27` | `gate_da_t069_maxima` | Maxima | Calculus and Optimization | Local and global extrema of cubic function on half-open interval (-1, 3]. |
| `gate-2026-da-q28` | `gate_da_t033_standard_normal_distribution` | Standard normal distribution | Probability and Statistics | Symmetry and complement identities of standard normal CDF Phi(z). |
| `gate-2026-da-q29` | `gate_da_t109_simple_linear_regression` | Simple linear regression | Machine Learning | Optimization step for linear objective fw(x) = wx. |
| `gate-2026-da-q30` | `gate_da_t137_adversarial_search` | Adversarial search | Artificial Intelligence | Minimax evaluation of two-player turn-taking zero-sum game tree. |
| `gate-2026-da-q31` | `gate_da_t079_binary_search` | Binary search | Programming/DSA | Maximum number of comparisons in binary search on 1000 sorted elements. |
| `gate-2026-da-q32` | `gate_da_t097_indexing` | Indexing | Database Management | B+ Tree order, height, and block pointer allocation for database table. |
| `gate-2026-da-q33` | `gate_da_t002_permutations` | Permutations | Probability and Statistics | Counting bijections from set {1,2,3,4} to itself. |
| `gate-2026-da-q34` | `gate_da_t030_exponential_distribution` | Exponential distribution | Probability and Statistics | Memoryless conditional probability computation for continuous exponential variable. |
| `gate-2026-da-q35` | `gate_da_t068_taylor_series` | Taylor series | Calculus and Optimization | Sum of double infinite geometric series sum_i sum_j 2^(-i) 3^(-j). |
| `gate-2026-da-q36` | `gate_da_t125_k_means_clustering` | k-means clustering | Machine Learning | Centroid distance updates and Voronoi partition in 3D Euclidean space. |
| `gate-2026-da-q37` | `gate_da_t111_ridge_regression` | Ridge regression | Machine Learning | L2 regularization characteristics, shrinkage of weight vector, non-sparse solutions. |
| `gate-2026-da-q38` | `gate_da_t139_propositional_logic` | Propositional logic | Artificial Intelligence | Propositional deduction and resolution with three Boolean variables. |
| `gate-2026-da-q39` | `gate_da_t072_programming_in_python` | Programming in Python | Programming/DSA | Recursive function mystery(n) trace and stack evaluation. |
| `gate-2026-da-q40` | `gate_da_t087_graph_traversals` | Graph traversals | Programming/DSA | Directed graph cycle detection, topological sort, and reachability. |
| `gate-2026-da-q41` | `gate_da_t097_indexing` | Indexing | Database Management | B+ Tree leaf split and key promotion upon inserting new key into leaf node. |
| `gate-2026-da-q42` | `gate_da_t091_relational_algebra` | Relational algebra | Database Management | Evaluation of multi-relation relational algebra join expression with selection. |
| `gate-2026-da-q43` | `gate_da_t105_concept_hierarchies` | Concept hierarchies | Database Management | Data cube concept hierarchies lattice (Country-State-City, Year-Quarter-Month). |
| `gate-2026-da-q44` | `gate_da_t020_covariance` | Covariance | Probability and Statistics | Covariance and correlation between two independent Bernoulli random variables. |
| `gate-2026-da-q45` | `gate_da_t038_central_limit_theorem_clt` | Central Limit Theorem (CLT) | Probability and Statistics | Asymptotic Poisson distribution CDF limit as n -> infinity equals 0.5 via CLT. |
| `gate-2026-da-q46` | `gate_da_t056_eigenvalues` | Eigenvalues | Linear Algebra | Eigenvalues of 3x3 block matrix with planar Givens rotation block. |
| `gate-2026-da-q47` | `gate_da_t114_naive_bayes_classifier` | Naive Bayes classifier | Machine Learning | Text classification / author attribution using multinomial word likelihoods. |
| `gate-2026-da-q48` | `gate_da_t140_predicate_logic` | Predicate logic | Artificial Intelligence | Semantic validity of predicate logic quantifier distribution. |
| `gate-2026-da-q49` | `gate_da_t085_quicksort` | Quicksort | Programming/DSA | Inversions and sorting pass complexity in ascending order sorting. |
| `gate-2026-da-q50` | `gate_da_t072_programming_in_python` | Programming in Python | Programming/DSA | Nested function lexical scoping, closures, and reference binding in Python. |
| `gate-2026-da-q51` | `gate_da_t093_sql` | SQL | Database Management | SQL aggregation with GROUP BY and correlated subqueries. |
| `gate-2026-da-q52` | `gate_da_t048_projection_matrices` | Projection matrices | Linear Algebra | Centering matrix M = I - (1/n)1 1^T: symmetry, idempotence, trace = n-1. |
| `gate-2026-da-q53` | `gate_da_t035_chi_squared_distribution` | Chi-squared distribution | Probability and Statistics | Sum of squared standard normal variables and sample variance distribution. |
| `gate-2026-da-q54` | `gate_da_t036_cumulative_distribution_function_cdf` | Cumulative distribution function (CDF) | Probability and Statistics | Structural properties of discrete random variable CDF (step jumps, right-continuous). |
| `gate-2026-da-q55` | `gate_da_t111_ridge_regression` | Ridge regression | Machine Learning | Optimization of Ridge regression objective with MAE loss and L2 penalty. |
| `gate-2026-da-q56` | `gate_da_t122_multi_layer_perceptron_mlp` | Multi-layer perceptron (MLP) | Machine Learning | Total parameter count (weights + biases) in 4-layer fully connected MLP. |
| `gate-2026-da-q57` | `gate_da_t012_bayes_theorem` | Bayes' Theorem | Probability and Statistics | Diagnostic test posterior probability calculation via Bayes Theorem. |
| `gate-2026-da-q58` | `gate_da_t072_programming_in_python` | Programming in Python | Programming/DSA | Bubble sort adjacent swap count in Python recursive implementation. |
| `gate-2026-da-q59` | `gate_da_t092_tuple_relational_calculus` | Tuple relational calculus | Database Management | Existential quantifier evaluation in tuple relational calculus query. |
| `gate-2026-da-q60` | `gate_da_t093_sql` | SQL | Database Management | Correlated SQL subquery ranking bank accounts by balance. |
| `gate-2026-da-q61` | `gate_da_t089_entity_relationship_er_model` | Entity-Relationship (ER) model | Database Management | Relational decomposition of ER diagram with multivalued attributes. |
| `gate-2026-da-q62` | `gate_da_t020_covariance` | Covariance | Probability and Statistics | Pairwise squared difference identity and sample variance computation. |
| `gate-2026-da-q63` | `gate_da_t020_covariance` | Covariance | Probability and Statistics | Covariance between symmetric uniform variable and conditional uniform variable. |
| `gate-2026-da-q64` | `gate_da_t007_independent_events` | Independent events | Probability and Statistics | Independence of row-sum and column-sum in Bernoulli random matrix. |
| `gate-2026-da-q65` | `gate_da_t048_projection_matrices` | Projection matrices | Linear Algebra | Maximum quadratic form / Rayleigh quotient of centering projection matrix equals 1. |
