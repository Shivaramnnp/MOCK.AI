# PHASE 10E: GATE DA 196-TOPIC CANONICAL INVENTORY & SECTION TAXONOMY

**Document Reference:** `docs/PHASE_10E_GATE_DA_196_TOPIC_CANONICAL_INVENTORY.md`  
**Phase:** 10E — GATE DA Fine-Grained Topic Activation & Examination Topic Coverage  
**Role:** Principal Examination Taxonomy Architect, Question Classification Specialist, Web Product Engineer  
**Status:** Certified Authoritative Baseline  
**Date:** November 21, 2026  

---

## 1. Executive Summary

Phase 10E achieves the transition from coarse module-level topic visibility to authentic, syllabus-driven fine-grained practice in GATE Data Science & Artificial Intelligence (DA). 

This report documents the canonical 196 syllabus topics established in [`web/src/data/topics/gate-da-196.json`](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/data/topics/gate-da-196.json) and mirrored in [`web/src/data/topics/exam-taxonomies.json`](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/data/topics/exam-taxonomies.json). Every topic has a stable sequential identifier (`gate_da_t001` through `gate_da_t196`), canonical name, official section association, and keyword descriptors.

---

## 2. Canonical Section Hierarchy & Breakdown

The official GATE DA syllabus comprises eight major disciplines (seven technical sections plus General Aptitude). The 196 topics partition across these eight sections with zero overlap and zero gaps:

| Section ID | Section / Subject Name | Sequential Topic Range | Topic Count |
| :--- | :--- | :--- | :--- |
| `gate_da_sec_1` | **Probability and Statistics** | `gate_da_t001` – `gate_da_t042` | 42 |
| `gate_da_sec_2` | **Linear Algebra** | `gate_da_t043` – `gate_da_t063` | 21 |
| `gate_da_sec_3` | **Calculus and Optimization** | `gate_da_t064` – `gate_da_t071` | 8 |
| `gate_da_sec_4` | **Programming, Data Structures and Algorithms** | `gate_da_t072` – `gate_da_t088` | 17 |
| `gate_da_sec_5` | **Database Management and Warehousing** | `gate_da_t089` – `gate_da_t106` | 18 |
| `gate_da_sec_6` | **Machine Learning** | `gate_da_t107` – `gate_da_t133` | 27 |
| `gate_da_sec_7` | **Artificial Intelligence** | `gate_da_t134` – `gate_da_t146` | 13 |
| `gate_da_sec_ga` | **General Aptitude** | `gate_da_t147` – `gate_da_t196` | 50 |
| **Total** | **Authoritative GATE DA Taxonomy** | `gate_da_t001` – `gate_da_t196` | **196** |

---

## 3. Section-by-Section Detailed Inventory

### Section 1: Probability and Statistics (42 Topics)
Covers axiomatic probability, discrete and continuous distributions, moments, transformations, and statistical inference:
- `gate_da_t001_counting`: Counting (permutation and combinations)
- `gate_da_t002_permutations`: Permutations
- `gate_da_t003_combinations`: Combinations
- `gate_da_t004_probability_axioms`: Probability axioms
- `gate_da_t005_sample_space`: Sample space
- `gate_da_t006_events`: Events
- `gate_da_t007_independent_events`: Independent events
- `gate_da_t008_mutually_exclusive_events`: Mutually exclusive events
- `gate_da_t009_marginal_probability`: Marginal probability
- `gate_da_t010_conditional_probability`: Conditional probability
- `gate_da_t011_joint_probability`: Joint probability
- `gate_da_t012_bayes_theorem`: Bayes Theorem
- `gate_da_t013_conditional_expectation`: Conditional expectation
- `gate_da_t014_conditional_variance`: Conditional variance
- `gate_da_t015_mean`: Mean
- `gate_da_t016_median`: Median
- `gate_da_t017_mode`: Mode
- `gate_da_t018_standard_deviation`: Standard deviation
- `gate_da_t019_correlation`: Correlation
- `gate_da_t020_covariance`: Covariance
- `gate_da_t021_random_variables`: Random variables
- `gate_da_t022_discrete_random_variables`: Discrete random variables
- `gate_da_t023_probability_mass_functions_pmf`: Probability mass functions (PMF)
- `gate_da_t024_discrete_uniform_distribution`: Discrete uniform distribution
- `gate_da_t025_bernoulli_distribution`: Bernoulli distribution
- `gate_da_t026_binomial_distribution`: Binomial distribution
- `gate_da_t027_continuous_random_variables`: Continuous random variables
- `gate_da_t028_probability_density_functions_pdf`: Probability density functions (PDF)
- `gate_da_t029_continuous_uniform_distribution`: Continuous uniform distribution
- `gate_da_t030_exponential_distribution`: Exponential distribution
- `gate_da_t031_poisson_distribution`: Poisson distribution
- `gate_da_t032_normal_distribution`: Normal distribution
- `gate_da_t033_standard_normal_distribution`: Standard normal distribution
- `gate_da_t034_t_distribution`: t-distribution
- `gate_da_t035_chi_squared_distribution`: Chi-squared distribution
- `gate_da_t036_cumulative_distribution_function_cdf`: Cumulative distribution function (CDF)
- `gate_da_t037_conditional_pdf`: Conditional PDF
- `gate_da_t038_central_limit_theorem_clt`: Central limit theorem (CLT)
- `gate_da_t039_confidence_intervals`: Confidence intervals
- `gate_da_t040_z_test`: z-test
- `gate_da_t041_t_test`: t-test
- `gate_da_t042_chi_squared_test`: Chi-squared test

### Section 2: Linear Algebra (21 Topics)
Covers vector spaces, linear transformations, matrix algebra, spectral theory, and decompositions:
- `gate_da_t043_vector_spaces`: Vector spaces
- `gate_da_t044_subspaces`: Subspaces
- `gate_da_t045_linear_dependence_of_vectors`: Linear dependence of vectors
- `gate_da_t046_linear_independence_of_vectors`: Linear independence of vectors
- `gate_da_t047_matrices`: Matrices
- `gate_da_t048_projection_matrices`: Projection matrices
- `gate_da_t049_orthogonal_matrices`: Orthogonal matrices
- `gate_da_t050_idempotent_matrices`: Idempotent matrices
- `gate_da_t051_partition_matrices`: Partition matrices
- `gate_da_t052_quadratic_forms`: Quadratic forms
- `gate_da_t053_systems_of_linear_equations`: Systems of linear equations
- `gate_da_t054_solutions_of_linear_equations`: Solutions of linear equations
- `gate_da_t055_gaussian_elimination`: Gaussian elimination
- `gate_da_t056_eigenvalues`: Eigenvalues
- `gate_da_t057_eigenvectors`: Eigenvectors
- `gate_da_t058_determinants`: Determinants
- `gate_da_t059_rank_of_a_matrix`: Rank of a matrix
- `gate_da_t060_nullity_of_a_matrix`: Nullity of a matrix
- `gate_da_t061_projections`: Projections
- `gate_da_t062_lu_decomposition`: LU decomposition
- `gate_da_t063_singular_value_decomposition_svd`: Singular Value Decomposition (SVD)

### Section 3: Calculus and Optimization (8 Topics)
Covers real analysis, differentiability, series expansions, and single-variable unconstrained optimization:
- `gate_da_t064_functions_of_a_single_variable`: Functions of a single variable
- `gate_da_t065_limits`: Limits
- `gate_da_t066_continuity`: Continuity
- `gate_da_t067_differentiability`: Differentiability
- `gate_da_t068_taylor_series`: Taylor series
- `gate_da_t069_maxima`: Maxima
- `gate_da_t070_minima`: Minima
- `gate_da_t071_optimization_involving_a_single_variable`: Optimization involving a single variable

### Section 4: Programming, Data Structures and Algorithms (17 Topics)
Covers Python syntax, linear and non-linear data structures, searching, sorting, and basic graph algorithms:
- `gate_da_t072_programming_in_python`: Programming in Python
- `gate_da_t073_stacks`: Stacks
- `gate_da_t074_queues`: Queues
- `gate_da_t075_linked_lists`: Linked lists
- `gate_da_t076_trees`: Trees
- `gate_da_t077_hash_tables`: Hash tables
- `gate_da_t078_linear_search`: Linear search
- `gate_da_t079_binary_search`: Binary search
- `gate_da_t080_selection_sort`: Selection sort
- `gate_da_t081_bubble_sort`: Bubble sort
- `gate_da_t082_insertion_sort`: Insertion sort
- `gate_da_t083_divide_and_conquer`: Divide and conquer
- `gate_da_t084_mergesort`: Mergesort
- `gate_da_t085_quicksort`: Quicksort
- `gate_da_t086_introduction_to_graph_theory`: Introduction to graph theory
- `gate_da_t087_graph_traversals`: Graph traversals
- `gate_da_t088_shortest_path_algorithms`: Shortest path algorithms

### Section 5: Database Management and Warehousing (18 Topics)
Covers ER modeling, relational algebra, SQL, normal forms, indexing, and multidimensional data warehousing:
- `gate_da_t089_entity_relationship_er_model`: Entity-Relationship (ER) model
- `gate_da_t090_relational_model`: Relational model
- `gate_da_t091_relational_algebra`: Relational algebra
- `gate_da_t092_tuple_relational_calculus`: Tuple relational calculus
- `gate_da_t093_sql`: SQL
- `gate_da_t094_integrity_constraints`: Integrity constraints
- `gate_da_t095_normal_forms`: Normal forms
- `gate_da_t096_file_organization`: File organization
- `gate_da_t097_indexing`: Indexing
- `gate_da_t098_data_types`: Data types
- `gate_da_t099_data_normalization`: Data normalization
- `gate_da_t100_discretization`: Discretization
- `gate_da_t101_sampling`: Sampling
- `gate_da_t102_compression`: Compression
- `gate_da_t103_data_warehouse_modelling`: Data warehouse modelling
- `gate_da_t104_schemas_for_multidimensional_data_models`: Schemas for multidimensional data models
- `gate_da_t105_concept_hierarchies`: Concept hierarchies
- `gate_da_t106_measures_categorization_and_computations`: Measures — categorization and computations

### Section 6: Machine Learning (27 Topics)
Covers supervised regression and classification, validation protocols, multi-layer networks, clustering, and PCA:
- `gate_da_t107_regression_problems`: Regression problems
- `gate_da_t108_classification_problems`: Classification problems
- `gate_da_t109_simple_linear_regression`: Simple linear regression
- `gate_da_t110_multiple_linear_regression`: Multiple linear regression
- `gate_da_t111_ridge_regression`: Ridge regression
- `gate_da_t112_logistic_regression`: Logistic regression
- `gate_da_t113_k_nearest_neighbour_k_nn`: k-Nearest Neighbour (k-NN)
- `gate_da_t114_naive_bayes_classifier`: Naive Bayes classifier
- `gate_da_t115_linear_discriminant_analysis_lda`: Linear Discriminant Analysis (LDA)
- `gate_da_t116_support_vector_machine_svm`: Support Vector Machine (SVM)
- `gate_da_t117_decision_trees`: Decision trees
- `gate_da_t118_bias_variance_trade_off`: Bias-variance trade-off
- `gate_da_t119_cross_validation`: Cross-validation
- `gate_da_t120_leave_one_out_loo_cross_validation`: Leave-One-Out (LOO) cross-validation
- `gate_da_t121_k_fold_cross_validation`: k-fold cross-validation
- `gate_da_t122_multi_layer_perceptron_mlp`: Multi-layer perceptron (MLP)
- `gate_da_t123_feed_forward_neural_networks`: Feed-forward neural networks
- `gate_da_t124_clustering_algorithms`: Clustering algorithms
- `gate_da_t125_k_means_clustering`: k-means clustering
- `gate_da_t126_k_medoid_clustering`: k-medoid clustering
- `gate_da_t127_hierarchical_clustering`: Hierarchical clustering
- `gate_da_t128_top_down_hierarchical_clustering`: Top-down hierarchical clustering
- `gate_da_t129_bottom_up_hierarchical_clustering`: Bottom-up hierarchical clustering
- `gate_da_t130_single_linkage_clustering`: Single-linkage clustering
- `gate_da_t131_multiple_linkage_clustering`: Multiple-linkage clustering
- `gate_da_t132_dimensionality_reduction`: Dimensionality reduction
- `gate_da_t133_principal_component_analysis_pca`: Principal Component Analysis (PCA)

### Section 7: Artificial Intelligence (13 Topics)
Covers state space search, adversarial game trees, propositional and predicate logic, and probabilistic reasoning:
- `gate_da_t134_search_in_ai`: Search in AI
- `gate_da_t135_uninformed_search`: Uninformed search
- `gate_da_t136_informed_search`: Informed search
- `gate_da_t137_adversarial_search`: Adversarial search
- `gate_da_t138_logic_in_ai`: Logic in AI
- `gate_da_t139_propositional_logic`: Propositional logic
- `gate_da_t140_predicate_logic`: Predicate logic
- `gate_da_t141_reasoning_under_uncertainty`: Reasoning under uncertainty
- `gate_da_t142_conditional_independence_representation`: Conditional independence representation
- `gate_da_t143_exact_inference`: Exact inference
- `gate_da_t144_exact_inference_through_variable_elimination`: Exact inference through variable elimination
- `gate_da_t145_approximate_inference`: Approximate inference
- `gate_da_t146_inference_through_sampling`: Inference through sampling

### Section GA: General Aptitude (50 Topics)
Covers verbal grammar, vocabulary, reading, quantitative graphs, arithmetic, and spatial visualization:
- `gate_da_t147_basic_english_grammar`: Basic English grammar
- `gate_da_t148_tenses`: Tenses
- `gate_da_t149_articles`: Articles
- `gate_da_t150_adjectives`: Adjectives
- `gate_da_t151_prepositions`: Prepositions
- `gate_da_t152_conjunctions`: Conjunctions
- `gate_da_t153_verb_noun_agreement`: Verb-noun agreement
- `gate_da_t154_other_parts_of_speech`: Other parts of speech
- `gate_da_t155_basic_vocabulary`: Basic vocabulary
- `gate_da_t156_words_idioms_and_phrases_in_context`: Words, idioms, and phrases in context
- `gate_da_t157_reading_and_comprehension`: Reading and comprehension
- `gate_da_t158_narrative_sequencing`: Narrative sequencing
- `gate_da_t159_data_interpretation`: Data interpretation
- `gate_da_t160_bar_graphs`: Bar graphs
- `gate_da_t161_pie_charts`: Pie charts
- `gate_da_t162_other_data_graphs`: Other data graphs
- `gate_da_t163_2_dimensional_plots`: 2-dimensional plots
- `gate_da_t164_3_dimensional_plots`: 3-dimensional plots
- `gate_da_t165_maps`: Maps
- `gate_da_t166_tables`: Tables
- `gate_da_t167_numerical_computation`: Numerical computation
- `gate_da_t168_numerical_estimation`: Numerical estimation
- `gate_da_t169_ratios`: Ratios
- `gate_da_t170_percentages`: Percentages
- `gate_da_t171_powers`: Powers
- `gate_da_t172_exponents`: Exponents
- `gate_da_t173_logarithms`: Logarithms
- `gate_da_t174_permutations_and_combinations`: Permutations and combinations
- `gate_da_t175_series`: Series
- `gate_da_t176_mensuration`: Mensuration
- `gate_da_t177_geometry`: Geometry
- `gate_da_t178_elementary_statistics`: Elementary statistics
- `gate_da_t179_elementary_probability`: Elementary probability
- `gate_da_t180_logic`: Logic
- `gate_da_t181_deduction`: Deduction
- `gate_da_t182_induction`: Induction
- `gate_da_t183_analogy`: Analogy
- `gate_da_t184_numerical_relations`: Numerical relations
- `gate_da_t185_reasoning`: Reasoning
- `gate_da_t186_transformation_of_shapes`: Transformation of shapes
- `gate_da_t187_translation`: Translation
- `gate_da_t188_rotation`: Rotation
- `gate_da_t189_scaling`: Scaling
- `gate_da_t190_mirroring`: Mirroring
- `gate_da_t191_assembling`: Assembling
- `gate_da_t192_grouping`: Grouping
- `gate_da_t193_paper_folding`: Paper folding
- `gate_da_t194_cutting`: Cutting
- `gate_da_t195_patterns_in_2_dimensions`: Patterns in 2 dimensions
- `gate_da_t196_patterns_in_3_dimensions`: Patterns in 3 dimensions

---

## 4. Governance & Structural Validation

Automated regression test [`web/src/services/taxonomy/gateDaFineGrainedRegistry.test.ts`](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/services/taxonomy/gateDaFineGrainedRegistry.test.ts) confirms:
1. `topics.length === 196` strictly.
2. `ids.size === 196` strictly (zero ID collisions).
3. All topic IDs conform to pattern `gate_da_t\d{3}_[a-z0-9_]+`.
4. Exact structural alignment with `exam-taxonomies.json`.
