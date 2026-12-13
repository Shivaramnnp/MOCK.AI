# PHASE 10E: 130-QUESTION INDIVIDUAL CLASSIFICATION AUDIT

**Document Reference:** `docs/PHASE_10E_130_QUESTION_CLASSIFICATION_AUDIT.md`  
**Phase:** 10E — GATE DA Fine-Grained Topic Activation & Examination Topic Coverage  
**Role:** Principal Examination Taxonomy Architect, Question Classification Specialist, Web Product Engineer  
**Status:** Certified Forensic Census  
**Date:** November 21, 2026  

---

## 1. Audit Scope & Methodology

An exhaustive, question-by-question forensic audit was conducted across all **130 authentic GATE Data Science & AI questions** in the Mock.AI corpus:
- **GATE DA 2024:** 65 questions (Q1–Q10 General Aptitude; Q11–Q65 Technical Core) from [`web/src/data/exams/gate-2024-da.json`](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/data/exams/gate-2024-da.json).
- **GATE DA 2025:** 65 questions (Q1–Q10 General Aptitude; Q11–Q65 Technical Core) from [`web/src/data/exams/gate-2025-da.json`](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/data/exams/gate-2025-da.json).

### Audit Principles
1. **Unambiguous Mapping:** Questions with clear mathematical concepts are assigned directly to their specific fine-grained syllabus leaf topic.
2. **Ambiguity Preservation:** Questions that legitimately span multiple topics (e.g., matching questions spanning stacks, queues, hash tables) are tagged `AMBIGUOUS` with review status `REVIEW_REQUIRED`.
3. **Trust Integrity:** Zero automated mappings are elevated to `STAFF_VERIFIED`. All accepted candidates enter the `RULE_BASED_PROVISIONAL` pool.

---

## 2. GATE DA 2024 Census (65 Questions)

| Question ID | Q# | Existing Module | Proposed Leaf Topic ID | Conf. | Decision | Mathematical Evidence & Rationale |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `gate-2024-da-q1` | 1 | `verbal_aptitude` | `gate_da_t156_words_idioms_and_phrases_in_context` | 0.95 | ACCEPTED | Intensity gradation of words in context [sick -> infirm -> moribund]. |
| `gate-2024-da-q2` | 2 | `verbal_aptitude` | `gate_da_t195_patterns_in_2_dimensions` | 0.90 | ACCEPTED | Planar map coloring puzzle determining minimum colors for adjacent regions. |
| `gate-2024-da-q3` | 3 | `verbal_aptitude` | `gate_da_t174_permutations_and_combinations` | 0.95 | ACCEPTED | 4-digit permutations of digits {1,3,4,6,7} divisible by 3. |
| `gate-2024-da-q4` | 4 | `verbal_aptitude` | `gate_da_t175_series` | 0.95 | ACCEPTED | Infinite geometric series summation decomposed into powers of 2 and 3. |
| `gate-2024-da-q5` | 5 | `quantitative_aptitude` | `gate_da_t161_pie_charts` | 0.95 | ACCEPTED | Angular pie chart vote percentage calculation. |
| `gate-2024-da-q6` | 6 | `verbal_aptitude` | `gate_da_t157_reading_and_comprehension` | 0.95 | ACCEPTED | Reading comprehension paragraph inference on lactase persistence. |
| `gate-2024-da-q7` | 7 | `verbal_aptitude` | `gate_da_t179_elementary_probability` | 0.95 | ACCEPTED | Binomial trials with p = 0.5 and n = 3 children. |
| `gate-2024-da-q8` | 8 | `verbal_aptitude` | `gate_da_t166_tables` | 0.95 | ACCEPTED | Data interpretation from mutual fund investment tables. |
| `gate-2024-da-q9` | 9 | `verbal_aptitude` | `gate_da_t193_paper_folding` | 0.95 | ACCEPTED | Cube net folding and face orientation determination. |
| `gate-2024-da-q10` | 10 | `verbal_aptitude` | `gate_da_t176_mensuration` | 0.95 | ACCEPTED | Surface area and volume mensuration of intersecting circular cones. |
| `gate-2024-da-q11` | 11 | `probability_statistics_inference` | `gate_da_t031_poisson_distribution` | 0.95 | ACCEPTED | Theoretical moment comparison: Poisson variance vs standard normal distribution. |
| `gate-2024-da-q12` | 12 | `probability_statistics_inference` | `gate_da_t007_independent_events` | 0.95 | ACCEPTED | Independence and conditional probability on coin toss sample space. |
| `gate-2024-da-q13` | 13 | `linear_algebra_optimization` | `gate_da_t056_eigenvalues` | 0.95 | ACCEPTED | det(M - lambda I) = 0 and computation of eigenvalues/eigenvectors for 2x2 matrix. |
| `gate-2024-da-q14` | 14 | `programming_data_structures` | `gate_da_t087_graph_traversals` | 0.95 | ACCEPTED | DFS tree edges and back edges on undirected graphs determining discovery order. |
| `gate-2024-da-q15` | 15 | `linear_algebra_optimization` | `gate_da_t070_minima` | 0.95 | ACCEPTED | Second derivative test for local minima of single-variable real differentiable function. |
| `gate-2024-da-q16` | 16 | `programming_data_structures` | `gate_da_t073_stacks` | 0.85 | AMBIGUOUS | Multi-structure matching question spanning Stack, Queue, Heap, and Hash Table. |
| `gate-2024-da-q17` | 17 | `machine_learning` | `gate_da_t116_support_vector_machine_svm` | 0.95 | ACCEPTED | Geometric margin maximization and support vector identification in 2D SVM. |
| `gate-2024-da-q18` | 18 | `probability_statistics_inference` | `gate_da_t012_bayes_theorem` | 0.95 | ACCEPTED | Component identification in Bayes Theorem: Prior, Likelihood, Posterior, Evidence. |
| `gate-2024-da-q19` | 19 | `machine_learning` | `gate_da_t125_k_means_clustering` | 0.95 | ACCEPTED | Voronoi partition property of centroid-based k-means clustering. |
| `gate-2024-da-q20` | 20 | `machine_learning` | `gate_da_t114_naive_bayes_classifier` | 0.95 | ACCEPTED | Parameter estimation complexity in conditional independence naive Bayes model. |
| `gate-2024-da-q21` | 21 | `programming_data_structures` | `gate_da_t077_hash_tables` | 0.95 | ACCEPTED | Average number of probes in open addressing under uniform hashing: 1/(1-alpha). |
| `gate-2024-da-q22` | 22 | `machine_learning` | `gate_da_t115_linear_discriminant_analysis_lda` | 0.95 | ACCEPTED | Fisher's Linear Discriminant Analysis maximizing Rayleigh quotient. |
| `gate-2024-da-q23` | 23 | `artificial_intelligence` | `gate_da_t136_informed_search` | 0.95 | ACCEPTED | Admissibility preservation under max(h1, h2) for A* heuristic search. |
| `gate-2024-da-q24` | 24 | `probability_statistics_inference` | `gate_da_t142_conditional_independence_representation` | 0.95 | ACCEPTED | Directed graphical model d-separation and factorization in Bayesian networks. |
| `gate-2024-da-q25` | 25 | `programming_data_structures` | `gate_da_t137_adversarial_search` | 0.95 | ACCEPTED | Minimax decision rule with alpha-beta pruning across game trees. |
| `gate-2024-da-q26` | 26 | `database_management` | `gate_da_t091_relational_algebra` | 0.95 | ACCEPTED | Relational algebra operators: selection, projection, set union, and difference. |
| `gate-2024-da-q27` | 27 | `probability_statistics_inference` | `gate_da_t099_data_normalization` | 0.90 | ACCEPTED | Feature scaling: Min-Max normalization versus Z-score standardization. |
| `gate-2024-da-q28` | 28 | `programming_data_structures` | `gate_da_t076_trees` | 0.95 | ACCEPTED | Binary tree reconstruction uniqueness from inorder and preorder/postorder. |
| `gate-2024-da-q29` | 29 | `artificial_intelligence` | `gate_da_t139_propositional_logic` | 0.95 | ACCEPTED | Propositional logic truth table validity and connective equivalence. |
| `gate-2024-da-q30` | 30 | `programming_data_structures` | `gate_da_t085_quicksort` | 0.95 | ACCEPTED | Array partitioning step-by-step trace tracking swap operations in quicksort. |
| `gate-2024-da-q31` | 31 | `database_management` | `gate_da_t093_sql` | 0.95 | ACCEPTED | SQL natural join evaluation, tuple filtering, and count aggregation. |
| `gate-2024-da-q32` | 32 | `programming_data_structures` | `gate_da_t074_queues` | 0.95 | ACCEPTED | Deque (double-ended queue) state mutation and element tracking across FIFO/LIFO. |
| `gate-2024-da-q33` | 33 | `linear_algebra_optimization` | `gate_da_t067_differentiability` | 0.95 | ACCEPTED | Differentiation of logistic sigmoid f'(x) = f(x)(1 - f(x)) at f(x) = 0.4. |
| `gate-2024-da-q34` | 34 | `machine_learning` | `gate_da_t015_mean` | 0.95 | ACCEPTED | Incremental sample mean update calculation: (50*40 + 142) / 51 = 42.0. |
| `gate-2024-da-q35` | 35 | `linear_algebra_optimization` | `gate_da_t058_determinants` | 0.95 | ACCEPTED | Matrix determinant using spectral mapping theorem det(p(M)) = prod p(lambda_i). |
| `gate-2024-da-q36` | 36 | `machine_learning` | `gate_da_t013_conditional_expectation` | 0.95 | ACCEPTED | First-step analysis recurrence for expected waiting time in Bernoulli sequence. |
| `gate-2024-da-q37` | 37 | `machine_learning` | `gate_da_t066_continuity` | 0.95 | ACCEPTED | Boundary matching for continuity and differentiability of piecewise polynomial. |
| `gate-2024-da-q38` | 38 | `probability_statistics_inference` | `gate_da_t072_programming_in_python` | 0.95 | ACCEPTED | Python recursion over adjacency list representation of tree counting leaves. |
| `gate-2024-da-q39` | 39 | `machine_learning` | `gate_da_t018_standard_deviation` | 0.90 | ACCEPTED | Two-pass sample variance and standard deviation calculation algorithm. |
| `gate-2024-da-q40` | 40 | `programming_data_structures` | `gate_da_t079_binary_search` | 0.95 | ACCEPTED | Exact comparison recurrence F(n) = 1 + F(floor(n/2)) for binary search. |
| `gate-2024-da-q41` | 41 | `programming_data_structures` | `gate_da_t072_programming_in_python` | 0.95 | ACCEPTED | Python string comparison, dictionary mutation, and control flow semantics. |
| `gate-2024-da-q42` | 42 | `machine_learning` | `gate_da_t130_single_linkage_clustering` | 0.95 | ACCEPTED | Single-linkage clustering min-distance criterion to construct dendrogram. |
| `gate-2024-da-q43` | 43 | `machine_learning` | `gate_da_t123_feed_forward_neural_networks` | 0.95 | ACCEPTED | Equivalence of feed-forward ReLU networks under positive scalar weight scaling. |
| `gate-2024-da-q44` | 44 | `programming_data_structures` | `gate_da_t135_uninformed_search` | 0.95 | ACCEPTED | Breadth-first search queue expansion order over infinite binary state tree. |
| `gate-2024-da-q45` | 45 | `probability_statistics_inference` | `gate_da_t080_selection_sort` | 0.95 | ACCEPTED | Input sensitivity of sorting algorithms; selection sort comparisons = n(n-1)/2. |
| `gate-2024-da-q46` | 46 | `database_management` | `gate_da_t095_normal_forms` | 0.95 | ACCEPTED | Candidate key determination and testing 1NF, 2NF, 3NF, and BCNF properties. |
| `gate-2024-da-q47` | 47 | `linear_algebra_optimization` | `gate_da_t044_subspaces` | 0.95 | ACCEPTED | Subspace closure axioms under addition and scalar multiplication in R^3. |
| `gate-2024-da-q48` | 48 | `machine_learning` | `gate_da_t059_rank_of_a_matrix` | 0.95 | ACCEPTED | Rank theorems, transpose invariance, submultiplicativity, and Sylvester inequality. |
| `gate-2024-da-q49` | 49 | `linear_algebra_optimization` | `gate_da_t048_projection_matrices` | 0.95 | ACCEPTED | Orthogonal projection matrix characterization: idempotency and symmetry. |
| `gate-2024-da-q50` | 50 | `linear_algebra_optimization` | `gate_da_t069_maxima` | 0.95 | ACCEPTED | Critical points and local extrema determination for quartic polynomial. |
| `gate-2024-da-q51` | 51 | `machine_learning` | `gate_da_t087_graph_traversals` | 0.95 | ACCEPTED | Topological sorting orderings on directed acyclic graphs. |
| `gate-2024-da-q52` | 52 | `programming_data_structures` | `gate_da_t076_trees` | 0.95 | ACCEPTED | Full binary tree invariant relating leaves L and internal nodes I: L = I + 1. |
| `gate-2024-da-q53` | 53 | `machine_learning` | `gate_da_t117_decision_trees` | 0.95 | ACCEPTED | Axis-parallel orthogonal partitioning in binary decision trees. |
| `gate-2024-da-q54` | 54 | `machine_learning` | `gate_da_t140_predicate_logic` | 0.95 | ACCEPTED | First-order predicate calculus translation with universal and existential quantifiers. |
| `gate-2024-da-q55` | 55 | `database_management` | `gate_da_t097_indexing` | 0.95 | ACCEPTED | Multi-attribute clustered B+ tree indexing vs hash indexing for range queries. |
| `gate-2024-da-q56` | 56 | `probability_statistics_inference` | `gate_da_t029_continuous_uniform_distribution` | 0.95 | ACCEPTED | Sum of independent continuous uniform random variables via geometric convolution. |
| `gate-2024-da-q57` | 57 | `probability_statistics_inference` | `gate_da_t030_exponential_distribution` | 0.95 | ACCEPTED | Exponential survival function S(x) = e^(-lambda x) solved for lambda = ln(2). |
| `gate-2024-da-q58` | 58 | `probability_statistics_inference` | `gate_da_t010_conditional_probability` | 0.95 | ACCEPTED | Complementary conditional probability rule P(T \| S^c). |
| `gate-2024-da-q59` | 59 | `probability_statistics_inference` | `gate_da_t013_conditional_expectation` | 0.95 | ACCEPTED | Marginal density f_Y(y), conditional density f_{X\|Y}, and conditional expectation. |
| `gate-2024-da-q60` | 60 | `linear_algebra_optimization` | `gate_da_t065_limits` | 0.95 | ACCEPTED | Indeterminate limit evaluation using Taylor expansions near x = 0: 0.5. |
| `gate-2024-da-q61` | 61 | `linear_algebra_optimization` | `gate_da_t063_singular_value_decomposition_svd` | 0.95 | ACCEPTED | Rank-1 outer product matrix singular value sigma_1 = \|\|u\|\|^2 = 55. |
| `gate-2024-da-q62` | 62 | `machine_learning` | `gate_da_t117_decision_trees` | 0.95 | ACCEPTED | Shannon entropy and conditional entropy calculating Information Gain. |
| `gate-2024-da-q63` | 63 | `machine_learning` | `gate_da_t113_k_nearest_neighbour_k_nn` | 0.95 | ACCEPTED | Pairwise Euclidean distance computation for 3-NN majority voting. |
| `gate-2024-da-q64` | 64 | `probability_statistics_inference` | `gate_da_t143_exact_inference` | 0.95 | ACCEPTED | Exact variable elimination and marginalization on a DAG Bayesian belief network. |
| `gate-2024-da-q65` | 65 | `probability_statistics_inference` | `gate_da_t020_covariance` | 0.95 | ACCEPTED | Mutually exclusive indicator outcomes Cov(X, Y) = 0 - E[X]E[Y] = -1/16. |

---

## 3. GATE DA 2025 Census (65 Questions)

| Question ID | Q# | Existing Module | Proposed Leaf Topic ID | Conf. | Decision | Mathematical Evidence & Rationale |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `gate-2025-da-q1` | 1 | `verbal_aptitude` | `gate_da_t183_analogy` | 0.95 | ACCEPTED | Semantic word analogy: Courage : Bravery :: Yearning : Longing. |
| `gate-2025-da-q2` | 2 | `verbal_aptitude` | `gate_da_t148_tenses` | 0.95 | ACCEPTED | Past continuous tense ('were playing') interrupted by simple past event. |
| `gate-2025-da-q3` | 3 | `quantitative_aptitude` | `gate_da_t166_tables` | 0.95 | ACCEPTED | 2D table grid arithmetic mean calculation across 16 integer cells. |
| `gate-2025-da-q4` | 4 | `quantitative_aptitude` | `gate_da_t184_numerical_relations` | 0.95 | ACCEPTED | Intersecting geometric regions Venn diagram determining numerical partitions. |
| `gate-2025-da-q5` | 5 | `quantitative_aptitude` | `gate_da_t170_percentages` | 0.95 | ACCEPTED | Successive percentage change on 2D area: (1 + 0.10)(1 - 0.10) = 0.99 (-1%). |
| `gate-2025-da-q6` | 6 | `verbal_aptitude` | `gate_da_t181_deduction` | 0.95 | ACCEPTED | Formal deductive inference matching conversational statement truth values. |
| `gate-2025-da-q7` | 7 | `quantitative_aptitude` | `gate_da_t163_2_dimensional_plots` | 0.95 | ACCEPTED | 2D Cartesian function curves representing non-linear growth across age brackets. |
| `gate-2025-da-q8` | 8 | `analytical_spatial` | `gate_da_t177_geometry` | 0.95 | ACCEPTED | Regular dodecagon inscribed in circle area calculation: 3 r^2. |
| `gate-2025-da-q9` | 9 | `quantitative_aptitude` | `gate_da_t172_exponents` | 0.95 | ACCEPTED | Exponential equation reduction to quadratic equation x^2 = 2x + 3. |
| `gate-2025-da-q10` | 10 | `quantitative_aptitude` | `gate_da_t160_bar_graphs` | 0.95 | ACCEPTED | Discrete frequency bar histogram interpretation to compute empirical expectation. |
| `gate-2025-da-q11` | 11 | `probability_statistics_inference` | `gate_da_t013_conditional_expectation` | 0.95 | ACCEPTED | Law of Total Expectation / tower property: E_Y[E_X[X\|Y]] = E[X]. |
| `gate-2025-da-q12` | 12 | `linear_algebra_optimization` | `gate_da_t055_gaussian_elimination` | 0.95 | ACCEPTED | Forward Gaussian elimination arithmetic complexity: n^3/3 + O(n^2). |
| `gate-2025-da-q13` | 13 | `linear_algebra_optimization` | `gate_da_t056_eigenvalues` | 0.95 | ACCEPTED | All-ones eigenvector of row-stochastic matrix yielding p(1) = 0. |
| `gate-2025-da-q14` | 14 | `calculus` | `gate_da_t068_taylor_series` | 0.95 | ACCEPTED | Maclaurin expansion of hyperbolic sine sinh(x) = sum x^{2n+1}/(2n+1)!. |
| `gate-2025-da-q15` | 15 | `artificial_intelligence` | `gate_da_t139_propositional_logic` | 0.95 | ACCEPTED | Propositional contrapositive equivalence: (p -> q) equiv (~q -> ~p). |
| `gate-2025-da-q16` | 16 | `database_management` | `gate_da_t095_normal_forms` | 0.95 | ACCEPTED | Functional dependency preservation during schema decomposition to 3NF/BCNF. |
| `gate-2025-da-q17` | 17 | `database_management` | `gate_da_t094_integrity_constraints` | 0.95 | ACCEPTED | Primary and foreign key referential integrity constraints across schemas. |
| `gate-2025-da-q18` | 18 | `programming_data_structures` | `gate_da_t077_hash_tables` | 0.95 | ACCEPTED | Linear probing open addressing collision trace h(x, i) = (h(x) + i) mod 10. |
| `gate-2025-da-q19` | 19 | `probability_statistics_inference` | `gate_da_t036_cumulative_distribution_function_cdf` | 0.95 | ACCEPTED | Interval probability from CDF: P(a <= X <= b) = F_X(b) - F_X(a). |
| `gate-2025-da-q20` | 20 | `probability_statistics_inference` | `gate_da_t033_standard_normal_distribution` | 0.95 | ACCEPTED | Affine Gaussian transformation: finding parameters b = 5, \|a\| = 4. |
| `gate-2025-da-q21` | 21 | `probability_statistics_inference` | `gate_da_t030_exponential_distribution` | 0.95 | ACCEPTED | Memoryless property of exponential distribution: 0.25^2 = 0.0625. |
| `gate-2025-da-q22` | 22 | `machine_learning` | `gate_da_t108_classification_problems` | 0.95 | ACCEPTED | Linear classification hyperplane condition for training set separability. |
| `gate-2025-da-q23` | 23 | `programming_data_structures` | `gate_da_t072_programming_in_python` | 0.95 | ACCEPTED | Python list slicing syntax, mutation, and memory aliasing semantics. |
| `gate-2025-da-q24` | 24 | `calculus` | `gate_da_t067_differentiability` | 0.95 | ACCEPTED | Calculus quotient and chain rules for composite algebraic functions. |
| `gate-2025-da-q25` | 25 | `linear_algebra_optimization` | `gate_da_t049_orthogonal_matrices` | 0.95 | ACCEPTED | Spectral theorem: orthogonal diagonalization of real symmetric matrices. |
| `gate-2025-da-q26` | 26 | `artificial_intelligence` | `gate_da_t142_conditional_independence_representation` | 0.95 | ACCEPTED | Local Markov property and d-separation criteria in directed graphical models. |
| `gate-2025-da-q27` | 27 | `programming_data_structures` | `gate_da_t079_binary_search` | 0.95 | ACCEPTED | Random access requirement for O(log n) binary search: array vs linked list. |
| `gate-2025-da-q28` | 28 | `linear_algebra_optimization` | `gate_da_t056_eigenvalues` | 0.95 | ACCEPTED | Eigenspace analysis of rank-1 perturbation of identity matrix: 1 + \|\|x\|\|^2. |
| `gate-2025-da-q29` | 29 | `programming_data_structures` | `gate_da_t082_insertion_sort` | 0.95 | ACCEPTED | Tracing insertion sort comparison loop counting shifts to bound integer x. |
| `gate-2025-da-q30` | 30 | `machine_learning` | `gate_da_t131_multiple_linkage_clustering` | 0.95 | ACCEPTED | Complete-linkage (max distance) vs single-linkage (min distance) metrics. |
| `gate-2025-da-q31` | 31 | `probability_statistics_inference` | `gate_da_t012_bayes_theorem` | 0.95 | ACCEPTED | Bayes Theorem and law of total probability for posterior box draw. |
| `gate-2025-da-q32` | 32 | `calculus` | `gate_da_t065_limits` | 0.95 | ACCEPTED | Rationalization of infinity minus infinity limit: limit = 0.5. |
| `gate-2025-da-q33` | 33 | `database_management` | `gate_da_t093_sql` | 0.95 | ACCEPTED | SQL GROUP BY aggregation, tuple grouping, and HAVING clause filtering. |
| `gate-2025-da-q34` | 34 | `machine_learning` | `gate_da_t109_simple_linear_regression` | 0.95 | ACCEPTED | Normal equation for unconstrained zero-intercept simple linear regression. |
| `gate-2025-da-q35` | 35 | `machine_learning` | `gate_da_t114_naive_bayes_classifier` | 0.95 | ACCEPTED | Naive Bayes posterior calculation under conditional feature independence. |
| `gate-2025-da-q36` | 36 | `probability_statistics_inference` | `gate_da_t035_chi_squared_distribution` | 0.95 | ACCEPTED | Chi-squared distribution (1 df) as the square of standard normal variable. |
| `gate-2025-da-q37` | 37 | `linear_algebra_optimization` | `gate_da_t056_eigenvalues` | 0.95 | ACCEPTED | Annihilating polynomial p(lambda) = lambda^3 - lambda = 0 restricting spectrum to {-1, 0, 1}. |
| `gate-2025-da-q38` | 38 | `linear_algebra_optimization` | `gate_da_t046_linear_independence_of_vectors` | 0.95 | ACCEPTED | Basis independence in R^n and non-singularity/invertibility of matrix. |
| `gate-2025-da-q39` | 39 | `probability_statistics_inference` | `gate_da_t036_cumulative_distribution_function_cdf` | 0.95 | ACCEPTED | Relation between CDF and PDF and jump discontinuities for point masses. |
| `gate-2025-da-q40` | 40 | `probability_statistics_inference` | `gate_da_t025_bernoulli_distribution` | 0.95 | ACCEPTED | Bernoulli probability mass function and Maximum Likelihood Estimation. |
| `gate-2025-da-q41` | 41 | `probability_statistics_inference` | `gate_da_t029_continuous_uniform_distribution` | 0.95 | ACCEPTED | Expectation of transformed continuous uniform variable via piecewise integral. |
| `gate-2025-da-q42` | 42 | `machine_learning` | `gate_da_t123_feed_forward_neural_networks` | 0.95 | ACCEPTED | Forward pass activation computation and backpropagation weight gradients. |
| `gate-2025-da-q43` | 43 | `artificial_intelligence` | `gate_da_t137_adversarial_search` | 0.95 | ACCEPTED | Minimax value determination on zero-sum adversarial game tree with pruning. |
| `gate-2025-da-q44` | 44 | `artificial_intelligence` | `gate_da_t136_informed_search` | 0.95 | ACCEPTED | A* priority queue expansion tracking f(n) = g(n) + h(n) on weighted graph. |
| `gate-2025-da-q45` | 45 | `probability_statistics_inference` | `gate_da_t038_central_limit_theorem_clt` | 0.95 | ACCEPTED | Normal approximation of sum of 100 i.i.d. discrete uniform variables via CLT. |
| `gate-2025-da-q46` | 46 | `database_management` | `gate_da_t104_schemas_for_multidimensional_data_models` | 0.95 | ACCEPTED | Data warehouse star schema, fact and dimension tables, OLAP rollups. |
| `gate-2025-da-q47` | 47 | `programming_data_structures` | `gate_da_t072_programming_in_python` | 0.95 | ACCEPTED | Python set data structure operations (union, intersection, difference). |
| `gate-2025-da-q48` | 48 | `machine_learning` | `gate_da_t123_feed_forward_neural_networks` | 0.95 | ACCEPTED | ReLU properties: non-saturating gradient, non-differentiability at 0, dying ReLU. |
| `gate-2025-da-q49` | 49 | `calculus` | `gate_da_t069_maxima` | 0.95 | ACCEPTED | First and second derivative test solving for local extrema of cubic polynomial. |
| `gate-2025-da-q50` | 50 | `linear_algebra_optimization` | `gate_da_t049_orthogonal_matrices` | 0.95 | ACCEPTED | Orthonormal basis projection theorem and orthogonal complement properties. |
| `gate-2025-da-q51` | 51 | `calculus` | `gate_da_t071_optimization_involving_a_single_variable` | 0.95 | ACCEPTED | Convexity by positive semi-definite second derivative: global minimum of stationary points. |
| `gate-2025-da-q52` | 52 | `linear_algebra_optimization` | `gate_da_t049_orthogonal_matrices` | 0.95 | ACCEPTED | Real orthogonal matrix isometry: norm preservation, det in {+1, -1}, \|lambda\| = 1. |
| `gate-2025-da-q53` | 53 | `machine_learning` | `gate_da_t116_support_vector_machine_svm` | 0.95 | ACCEPTED | Primal SVM quadratic programming optimization to find maximum margin hyperplane. |
| `gate-2025-da-q54` | 54 | `probability_statistics_inference` | `gate_da_t026_binomial_distribution` | 0.95 | ACCEPTED | Bernoulli sequence, sample mean variance Var(X_bar) = p(1-p)/n. |
| `gate-2025-da-q55` | 55 | `machine_learning` | `gate_da_t115_linear_discriminant_analysis_lda` | 0.95 | ACCEPTED | Fisher projection vector w = Sigma^-1 (mu_1 - mu_2) maximizing separation. |
| `gate-2025-da-q56` | 56 | `database_management` | `gate_da_t093_sql` | 0.95 | ACCEPTED | SQL correlated subquery evaluation, IN/EXISTS predicate testing, and joins. |
| `gate-2025-da-q57` | 57 | `database_management` | `gate_da_t095_normal_forms` | 0.95 | ACCEPTED | Attribute closure of cyclic dependencies; candidate key and BCNF testing. |
| `gate-2025-da-q58` | 58 | `programming_data_structures` | `gate_da_t087_graph_traversals` | 0.95 | ACCEPTED | BFS queue level-order traversal calculating shortest path tree distances. |
| `gate-2025-da-q59` | 59 | `calculus` | `gate_da_t067_differentiability` | 0.95 | ACCEPTED | Difference quotient limit \|(f(x)-f(y))/(x-y)\| <= \|x-y\| proving constant function. |
| `gate-2025-da-q60` | 60 | `linear_algebra_optimization` | `gate_da_t133_principal_component_analysis_pca` | 0.95 | ACCEPTED | First principal component as eigenvector of maximum eigenvalue of sample covariance. |
| `gate-2025-da-q61` | 61 | `probability_statistics_inference` | `gate_da_t003_combinations` | 0.95 | ACCEPTED | Sampling without replacement probability calculation via Hypergeometric distribution. |
| `gate-2025-da-q62` | 62 | `database_management` | `gate_da_t090_relational_model` | 0.95 | ACCEPTED | Referential integrity validation and relational algebra natural join cardinality. |
| `gate-2025-da-q63` | 63 | `programming_data_structures` | `gate_da_t072_programming_in_python` | 0.95 | ACCEPTED | Python recursion stack trace: f(a, b) = b + sum_{k=1}^a k = b + a(a+1)/2. |
| `gate-2025-da-q64` | 64 | `programming_data_structures` | `gate_da_t073_stacks` | 0.95 | ACCEPTED | LIFO stack push/pop operation sequence tracing final stack state. |
| `gate-2025-da-q65` | 65 | `programming_data_structures` | `gate_da_t086_introduction_to_graph_theory` | 0.95 | ACCEPTED | Dynamic programming path counting on DAG satisfying Fibonacci recurrence. |

---

## 4. Audit Summary & Forensic Metrics

- **Total Questions Inspected:** 130 (100% of corpus)
- **Unambiguous Classifications (`ACCEPTED_PROVISIONAL`):** 129
- **Ambiguous Multi-Topic Classifications (`REVIEW_REQUIRED`):** 1 (`gate-2024-da-q16`)
- **Total Unique Populated Topics:** 90
- **Total Honest Empty Topics (0 Questions):** 106
- **Staff-Verified Questions Fabricated:** Strictly 0
