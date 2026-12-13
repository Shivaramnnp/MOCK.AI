"""
Script to generate the authoritative GATE DA Fine-Grained Question-to-Topic Mapping Registry.
Phase 10E: Connects all 130 authentic GATE DA questions (2024 & 2025) to the 196 official syllabus topics.
"""
import json
import os

def build_mapping_registry():
    # Load canonical 196 topics
    with open('web/src/data/topics/gate-da-196.json') as f:
        topics_196 = json.load(f)['topics']
    
    topic_map = {t['id']: t for t in topics_196}
    
    # Section ID to subject mapping in exam-taxonomies.json
    section_to_subject = {
        'gate_da_sec_1': ('probability_and_statistics', 'Probability and Statistics'),
        'gate_da_sec_2': ('linear_algebra', 'Linear Algebra'),
        'gate_da_sec_3': ('calculus_and_optimization', 'Calculus and Optimization'),
        'gate_da_sec_4': ('programming_data_structures_and_algorithms', 'Programming, Data Structures and Algorithms'),
        'gate_da_sec_5': ('database_management_and_warehousing', 'Database Management and Warehousing'),
        'gate_da_sec_6': ('machine_learning', 'Machine Learning'),
        'gate_da_sec_7': ('artificial_intelligence', 'Artificial Intelligence'),
        'gate_da_sec_ga': ('general_aptitude', 'General Aptitude'),
        '': ('general_aptitude', 'General Aptitude')
    }

    # Authoritative 130-question mapping definitions
    # Each entry:
    # (qid, paper, qnum, existing_module, leaf_topic_id, confidence, review_decision, secondary_topics, evidence)
    mappings_raw = [
        # === 2024 GATE DA Questions (1 to 65) ===
        ("gate-2024-da-q1", "gate-2024-da", 1, "verbal_aptitude", "gate_da_t156_words_idioms_and_phrases_in_context", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t155_basic_vocabulary"],
         "Semantic vocabulary nuance and intensity gradation of words in context [sick -> infirm -> moribund]."),
        ("gate-2024-da-q2", "gate-2024-da", 2, "verbal_aptitude", "gate_da_t195_patterns_in_2_dimensions", 0.90, "ACCEPTED_CANDIDATE", ["gate_da_t184_numerical_relations"],
         "Spatial planar map coloring puzzle determining minimum colors for adjacent bounded regions."),
        ("gate-2024-da-q3", "gate-2024-da", 3, "verbal_aptitude", "gate_da_t174_permutations_and_combinations", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t001_counting"],
         "Combinatorics problem counting 4-digit permutations of digits {1,3,4,6,7} divisible by 3."),
        ("gate-2024-da-q4", "gate-2024-da", 4, "verbal_aptitude", "gate_da_t175_series", 0.95, "ACCEPTED_CANDIDATE", [],
         "Infinite geometric series summation decomposed into powers of 2 and powers of 3."),
        ("gate-2024-da-q5", "gate-2024-da", 5, "quantitative_aptitude", "gate_da_t161_pie_charts", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t159_data_interpretation"],
         "Data interpretation from a categorical angular pie chart calculating vote percentages."),
        ("gate-2024-da-q6", "gate-2024-da", 6, "verbal_aptitude", "gate_da_t157_reading_and_comprehension", 0.95, "ACCEPTED_CANDIDATE", [],
         "Verbal reasoning and reading comprehension paragraph inference regarding lactase persistence."),
        ("gate-2024-da-q7", "gate-2024-da", 7, "verbal_aptitude", "gate_da_t179_elementary_probability", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t026_binomial_distribution"],
         "Elementary probability of independent binomial trials with p = 0.5 and n = 3 children."),
        ("gate-2024-da-q8", "gate-2024-da", 8, "verbal_aptitude", "gate_da_t166_tables", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t159_data_interpretation", "gate_da_t169_ratios"],
         "Data interpretation from financial investment tables comparing relative mutual fund yields."),
        ("gate-2024-da-q9", "gate-2024-da", 9, "verbal_aptitude", "gate_da_t193_paper_folding", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t188_rotation"],
         "Spatial visual reasoning requiring net folding and face orientation determination on a cube."),
        ("gate-2024-da-q10", "gate-2024-da", 10, "verbal_aptitude", "gate_da_t176_mensuration", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t196_patterns_in_3_dimensions"],
         "3D geometric visualization and surface/volume mensuration of intersecting right circular cones."),
        ("gate-2024-da-q11", "gate-2024-da", 11, "probability_statistics_inference", "gate_da_t031_poisson_distribution", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t033_standard_normal_distribution", "gate_da_t015_mean"],
         "Theoretical moment properties comparing Poisson distribution variance to standard normal distribution."),
        ("gate-2024-da-q12", "gate-2024-da", 12, "probability_statistics_inference", "gate_da_t007_independent_events", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t010_conditional_probability", "gate_da_t006_events"],
         "Independence and conditional probability evaluation between compound events on coin toss sample space."),
        ("gate-2024-da-q13", "gate-2024-da", 13, "linear_algebra_optimization", "gate_da_t056_eigenvalues", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t057_eigenvectors"],
         "Characteristic equation det(M - lambda I) = 0 and computation of eigenvalues and eigenvectors for 2x2 matrix."),
        ("gate-2024-da-q14", "gate-2024-da", 14, "programming_data_structures", "gate_da_t087_graph_traversals", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t086_introduction_to_graph_theory"],
         "Properties of DFS tree edges and back edges on undirected graphs determining vertex discovery order."),
        ("gate-2024-da-q15", "gate-2024-da", 15, "linear_algebra_optimization", "gate_da_t070_minima", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t067_differentiability", "gate_da_t071_optimization_involving_a_single_variable"],
         "Second derivative test for local minima of single-variable real-valued differentiable functions."),
        ("gate-2024-da-q16", "gate-2024-da", 16, "programming_data_structures", "gate_da_t073_stacks", 0.85, "AMBIGUOUS", ["gate_da_t074_queues", "gate_da_t077_hash_tables"],
         "Spans multiple fundamental data structures (Stack, Queue, Heap, Hash Table) matching each to its algorithmic application."),
        ("gate-2024-da-q17", "gate-2024-da", 17, "machine_learning", "gate_da_t116_support_vector_machine_svm", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t108_classification_problems"],
         "Geometric margin maximization and support vector determination for linearly separable 2D classification."),
        ("gate-2024-da-q18", "gate-2024-da", 18, "probability_statistics_inference", "gate_da_t012_bayes_theorem", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t010_conditional_probability", "gate_da_t009_marginal_probability"],
         "Component definitions in Bayes Theorem: Prior, Likelihood, Posterior, and Marginal Evidence."),
        ("gate-2024-da-q19", "gate-2024-da", 19, "machine_learning", "gate_da_t125_k_means_clustering", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t124_clustering_algorithms"],
         "Convex Voronoi partition property of centroid-based k-means clustering under Euclidean metric."),
        ("gate-2024-da-q20", "gate-2024-da", 20, "machine_learning", "gate_da_t114_naive_bayes_classifier", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t012_bayes_theorem"],
         "Parameter estimation complexity of conditional independence model in naive Bayes classification: 2K + 1 parameters."),
        ("gate-2024-da-q21", "gate-2024-da", 21, "programming_data_structures", "gate_da_t077_hash_tables", 0.95, "ACCEPTED_CANDIDATE", [],
         "Average number of probes in open addressing hash tables under uniform hashing assumption: 1/(1-alpha)."),
        ("gate-2024-da-q22", "gate-2024-da", 22, "machine_learning", "gate_da_t115_linear_discriminant_analysis_lda", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t132_dimensionality_reduction"],
         "Fisher's Linear Discriminant Analysis objective maximizing Rayleigh quotient of between-class and within-class scatter."),
        ("gate-2024-da-q23", "gate-2024-da", 23, "artificial_intelligence", "gate_da_t136_informed_search", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t134_search_in_ai"],
         "Admissibility preservation under max(h1, h2) and convex combination for A* heuristic search algorithms."),
        ("gate-2024-da-q24", "gate-2024-da", 24, "probability_statistics_inference", "gate_da_t142_conditional_independence_representation", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t011_joint_probability", "gate_da_t141_reasoning_under_uncertainty"],
         "Directed graphical model d-separation and factorization of joint probability distributions into Bayesian networks."),
        ("gate-2024-da-q25", "gate-2024-da", 25, "programming_data_structures", "gate_da_t137_adversarial_search", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t076_trees"],
         "Minimax decision rule with alpha-beta pruning optimization across game search trees."),
        ("gate-2024-da-q26", "gate-2024-da", 26, "database_management", "gate_da_t091_relational_algebra", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t090_relational_model"],
         "Relational algebra operators: selection (sigma), projection (pi), set union (cup), and difference."),
        ("gate-2024-da-q27", "gate-2024-da", 27, "probability_statistics_inference", "gate_da_t099_data_normalization", 0.90, "ACCEPTED_CANDIDATE", ["gate_da_t018_standard_deviation", "gate_da_t015_mean"],
         "Feature scaling and data transformation techniques comparing Min-Max scaling to standard score (Z-score) standardization."),
        ("gate-2024-da-q28", "gate-2024-da", 28, "programming_data_structures", "gate_da_t076_trees", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t087_graph_traversals"],
         "Binary tree reconstruction uniqueness from combinations of inorder with preorder or postorder traversals."),
        ("gate-2024-da-q29", "gate-2024-da", 29, "artificial_intelligence", "gate_da_t139_propositional_logic", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t138_logic_in_ai"],
         "Propositional logic truth table validity and tautological equivalence of logical connectives."),
        ("gate-2024-da-q30", "gate-2024-da", 30, "programming_data_structures", "gate_da_t085_quicksort", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t083_divide_and_conquer"],
         "Lomuto / Hoare partition scheme step-by-step trace on quicksort array tracking swap operations."),
        ("gate-2024-da-q31", "gate-2024-da", 31, "database_management", "gate_da_t093_sql", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t090_relational_model"],
         "SQL natural join query evaluation, tuple filtering, and count aggregation on relational tables."),
        ("gate-2024-da-q32", "gate-2024-da", 32, "programming_data_structures", "gate_da_t074_queues", 0.95, "ACCEPTED_CANDIDATE", [],
         "Deque (double-ended queue) state mutation and element tracking across consecutive FIFO/LIFO operations."),
        ("gate-2024-da-q33", "gate-2024-da", 33, "linear_algebra_optimization", "gate_da_t067_differentiability", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t064_functions_of_a_single_variable", "gate_da_t112_logistic_regression"],
         "Differentiation of the standard logistic sigmoid function f'(x) = f(x)(1 - f(x)) evaluated at f(x) = 0.4."),
        ("gate-2024-da-q34", "gate-2024-da", 34, "machine_learning", "gate_da_t015_mean", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t178_elementary_statistics"],
         "Incremental sample mean update calculation: (50*40 + 142) / 51 = 42.0."),
        ("gate-2024-da-q35", "gate-2024-da", 35, "linear_algebra_optimization", "gate_da_t058_determinants", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t056_eigenvalues", "gate_da_t047_matrices"],
         "Computation of matrix determinant using spectral mapping theorem det(p(M)) = prod p(lambda_i)."),
        ("gate-2024-da-q36", "gate-2024-da", 36, "machine_learning", "gate_da_t013_conditional_expectation", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t021_random_variables", "gate_da_t007_independent_events"],
         "First-step analysis / recurrence relations on Markov chains for expected waiting time in Bernoulli trials."),
        ("gate-2024-da-q37", "gate-2024-da", 37, "machine_learning", "gate_da_t066_continuity", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t067_differentiability"],
         "Boundary matching for continuity and first-derivative differentiability to solve for polynomial coefficients."),
        ("gate-2024-da-q38", "gate-2024-da", 38, "probability_statistics_inference", "gate_da_t072_programming_in_python", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t076_trees"],
         "Python recursion over adjacency list representation of a tree counting leaf nodes."),
        ("gate-2024-da-q39", "gate-2024-da", 39, "machine_learning", "gate_da_t018_standard_deviation", 0.90, "ACCEPTED_CANDIDATE", ["gate_da_t072_programming_in_python"],
         "Algorithmic calculation of two-pass sample variance and standard deviation from array elements."),
        ("gate-2024-da-q40", "gate-2024-da", 40, "programming_data_structures", "gate_da_t079_binary_search", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t083_divide_and_conquer"],
         "Exact worst-case comparison recurrence relation F(n) = 1 + F(floor(n/2)) = floor(log2 n) + 1 for binary search."),
        ("gate-2024-da-q41", "gate-2024-da", 41, "programming_data_structures", "gate_da_t072_programming_in_python", 0.95, "ACCEPTED_CANDIDATE", [],
         "Python string comparison semantics, dictionary key-value assignment, and control flow execution."),
        ("gate-2024-da-q42", "gate-2024-da", 42, "machine_learning", "gate_da_t130_single_linkage_clustering", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t127_hierarchical_clustering"],
         "Single-linkage agglomerative clustering distance matrix update using min-distance criterion to construct dendrogram."),
        ("gate-2024-da-q43", "gate-2024-da", 43, "machine_learning", "gate_da_t123_feed_forward_neural_networks", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t122_multi_layer_perceptron_mlp"],
         "Functional equivalence of feed-forward architectures with piecewise-linear ReLU activation functions under weight scaling."),
        ("gate-2024-da-q44", "gate-2024-da", 44, "programming_data_structures", "gate_da_t135_uninformed_search", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t087_graph_traversals"],
         "Uninformed breadth-first search state expansion order and queue traversal over an infinite binary state tree."),
        ("gate-2024-da-q45", "gate-2024-da", 45, "probability_statistics_inference", "gate_da_t080_selection_sort", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t081_bubble_sort", "gate_da_t082_insertion_sort"],
         "Comparison sensitivity to input permutation across O(n^2) elementary sorting algorithms; selection sort always executes n(n-1)/2 comparisons."),
        ("gate-2024-da-q46", "gate-2024-da", 46, "database_management", "gate_da_t095_normal_forms", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t094_integrity_constraints"],
         "Candidate key determination via attribute closure and testing of 1NF, 2NF, 3NF, and BCNF conditions."),
        ("gate-2024-da-q47", "gate-2024-da", 47, "linear_algebra_optimization", "gate_da_t044_subspaces", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t043_vector_spaces"],
         "Vector subspace closure axioms under vector addition and scalar multiplication in Euclidean 3-space."),
        ("gate-2024-da-q48", "gate-2024-da", 48, "machine_learning", "gate_da_t059_rank_of_a_matrix", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t047_matrices"],
         "Fundamental rank theorems, transpose invariant, submultiplicativity of matrix rank, and Sylvester rank inequality."),
        ("gate-2024-da-q49", "gate-2024-da", 49, "linear_algebra_optimization", "gate_da_t048_projection_matrices", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t050_idempotent_matrices", "gate_da_t061_projections"],
         "Characterization of orthogonal projection matrices by idempotency (M^2 = M) and symmetry (M^T = M)."),
        ("gate-2024-da-q50", "gate-2024-da", 50, "linear_algebra_optimization", "gate_da_t069_maxima", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t070_minima", "gate_da_t067_differentiability"],
         "First and second derivative analysis to identify critical points, local extrema, and inflection points of a quartic polynomial."),
        ("gate-2024-da-q51", "gate-2024-da", 51, "machine_learning", "gate_da_t087_graph_traversals", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t086_introduction_to_graph_theory"],
         "Topological sorting orderings on DAGs where for every directed edge (u, v), vertex u precedes vertex v."),
        ("gate-2024-da-q52", "gate-2024-da", 52, "programming_data_structures", "gate_da_t076_trees", 0.95, "ACCEPTED_CANDIDATE", [],
         "Structural invariant relations in proper full binary trees relating leaves L to internal nodes I and total vertices N: L = I + 1."),
        ("gate-2024-da-q53", "gate-2024-da", 53, "machine_learning", "gate_da_t117_decision_trees", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t108_classification_problems"],
         "Representation capacity of orthogonal axis-parallel hyperplanes in recursive binary decision tree partitioning."),
        ("gate-2024-da-q54", "gate-2024-da", 54, "machine_learning", "gate_da_t140_predicate_logic", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t138_logic_in_ai"],
         "First-order predicate calculus translation using universal and existential quantifiers and logical connectives."),
        ("gate-2024-da-q55", "gate-2024-da", 55, "database_management", "gate_da_t097_indexing", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t096_file_organization"],
         "Evaluation of multi-attribute clustered B+ tree indexing vs hash indexing for range queries and equality lookups."),
        ("gate-2024-da-q56", "gate-2024-da", 56, "probability_statistics_inference", "gate_da_t029_continuous_uniform_distribution", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t027_continuous_random_variables", "gate_da_t011_joint_probability"],
         "Convolution / geometric area computation of the sum of independent continuous uniform random variables over product domain."),
        ("gate-2024-da-q57", "gate-2024-da", 57, "probability_statistics_inference", "gate_da_t030_exponential_distribution", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t028_probability_density_functions_pdf"],
         "Survival function of exponential distribution S(x) = e^(-lambda x) solved for rate parameter lambda = ln(2)."),
        ("gate-2024-da-q58", "gate-2024-da", 58, "probability_statistics_inference", "gate_da_t010_conditional_probability", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t006_events", "gate_da_t008_mutually_exclusive_events"],
         "Complementary conditional probability rule P(T | S^c) = (P(T) - P(T cap S)) / (1 - P(S))."),
        ("gate-2024-da-q59", "gate-2024-da", 59, "probability_statistics_inference", "gate_da_t013_conditional_expectation", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t037_conditional_pdf", "gate_da_t011_joint_probability"],
         "Derivation of marginal density f_Y(y), conditional density f_{X|Y}(x|y), and integration of x f_{X|Y}(x|y) dx."),
        ("gate-2024-da-q60", "gate-2024-da", 60, "linear_algebra_optimization", "gate_da_t065_limits", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t068_taylor_series"],
         "Limit evaluation using Taylor expansions of ln(1+u) and cos(x) or L'Hopital rule near x = 0: 1 - 1/2 = 0.5."),
        ("gate-2024-da-q61", "gate-2024-da", 61, "linear_algebra_optimization", "gate_da_t063_singular_value_decomposition_svd", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t056_eigenvalues", "gate_da_t059_rank_of_a_matrix"],
         "Rank-1 outer product matrix properties: single non-zero singular value sigma_1 = ||u||^2 = 55."),
        ("gate-2024-da-q62", "gate-2024-da", 62, "machine_learning", "gate_da_t117_decision_trees", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t108_classification_problems"],
         "Shannon entropy computation H(S) and conditional entropy H(S|A) to compute Information Gain IG(S, Venue)."),
        ("gate-2024-da-q63", "gate-2024-da", 63, "machine_learning", "gate_da_t113_k_nearest_neighbour_k_nn", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t108_classification_problems"],
         "k-Nearest Neighbor algorithm execution: calculating pairwise Euclidean distances to identify 3 nearest neighbors and majority vote."),
        ("gate-2024-da-q64", "gate-2024-da", 64, "probability_statistics_inference", "gate_da_t143_exact_inference", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t142_conditional_independence_representation", "gate_da_t012_bayes_theorem"],
         "Exact inference by variable elimination and marginalization on a DAG Bayesian belief network."),
        ("gate-2024-da-q65", "gate-2024-da", 65, "probability_statistics_inference", "gate_da_t020_covariance", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t019_correlation", "gate_da_t015_mean"],
         "Joint expectation E[XY] = 0 for mutually exclusive indicator outcomes, Cov(X, Y) = 0 - E[X]E[Y] = -1/16."),

        # === 2025 GATE DA Questions (1 to 65) ===
        ("gate-2025-da-q1", "gate-2025-da", 1, "verbal_aptitude", "gate_da_t183_analogy", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t155_basic_vocabulary"],
         "Semantic word pair analogy identifying synonymous relationship (Courage : Bravery :: Yearning : Longing)."),
        ("gate-2025-da-q2", "gate-2025-da", 2, "verbal_aptitude", "gate_da_t148_tenses", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t147_basic_english_grammar"],
         "Past continuous tense usage ('were playing') expressing an ongoing past action interrupted by simple past event."),
        ("gate-2025-da-q3", "gate-2025-da", 3, "quantitative_aptitude", "gate_da_t166_tables", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t167_numerical_computation", "gate_da_t178_elementary_statistics"],
         "2D array / table grid computation calculating arithmetic mean across 16 integer cells and threshold filtering."),
        ("gate-2025-da-q4", "gate-2025-da", 4, "quantitative_aptitude", "gate_da_t184_numerical_relations", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t180_logic"],
         "Intersecting geometric regions Venn diagram determining numerical attributes of disjoint and overlapping partitions."),
        ("gate-2025-da-q5", "gate-2025-da", 5, "quantitative_aptitude", "gate_da_t170_percentages", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t176_mensuration"],
         "Successive percentage change on product of two dimensions: (1 + 0.10)(1 - 0.10) = 0.99, an area decrease of 1%."),
        ("gate-2025-da-q6", "gate-2025-da", 6, "verbal_aptitude", "gate_da_t181_deduction", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t180_logic"],
         "Logical deduction and matching conversational statements based on formal inference and validity."),
        ("gate-2025-da-q7", "gate-2025-da", 7, "quantitative_aptitude", "gate_da_t163_2_dimensional_plots", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t159_data_interpretation"],
         "Interpretation of 2D Cartesian function curves representing non-linear growth curves across age intervals."),
        ("gate-2025-da-q8", "gate-2025-da", 8, "analytical_spatial", "gate_da_t177_geometry", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t176_mensuration"],
         "Geometric computation of regular n-gon area inscribed in a circle: 12 * (1/2 * r^2 * sin(360/12)) = 3 r^2."),
        ("gate-2025-da-q9", "gate-2025-da", 9, "quantitative_aptitude", "gate_da_t172_exponents", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t171_powers"],
         "Exponential algebraic equation reduction to quadratic equation x^2 = 2x + 3, yielding ratio x^2 / (2x + 3) = 1."),
        ("gate-2025-da-q10", "gate-2025-da", 10, "quantitative_aptitude", "gate_da_t160_bar_graphs", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t178_elementary_statistics", "gate_da_t159_data_interpretation"],
         "Discrete frequency distribution interpretation from bar histogram to calculate empirical probabilities and expectation."),
        ("gate-2025-da-q11", "gate-2025-da", 11, "probability_statistics_inference", "gate_da_t013_conditional_expectation", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t015_mean", "gate_da_t021_random_variables"],
         "Law of Total Expectation / tower property of conditional expectation: E_Y[E_X[X|Y]] = E[X]."),
        ("gate-2025-da-q12", "gate-2025-da", 12, "linear_algebra_optimization", "gate_da_t055_gaussian_elimination", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t054_solutions_of_linear_equations"],
         "Operation count complexity of forward Gaussian elimination on n linear equations: sum k(k-1) = n^3/3 + O(n^2)."),
        ("gate-2025-da-q13", "gate-2025-da", 13, "linear_algebra_optimization", "gate_da_t056_eigenvalues", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t057_eigenvectors", "gate_da_t047_matrices"],
         "All-ones vector is an eigenvector of row-stochastic matrix A with eigenvalue lambda = 1; polynomial p(A) eigenvalue is p(1) = 0."),
        ("gate-2025-da-q14", "gate-2025-da", 14, "calculus", "gate_da_t068_taylor_series", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t067_differentiability"],
         "Maclaurin / Taylor series expansion of the hyperbolic sine function sinh(x) = sum x^{2n+1}/(2n+1)!."),
        ("gate-2025-da-q15", "gate-2025-da", 15, "artificial_intelligence", "gate_da_t139_propositional_logic", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t138_logic_in_ai"],
         "Contrapositive equivalence in propositional logic: (p -> q) equiv (~q -> ~p)."),
        ("gate-2025-da-q16", "gate-2025-da", 16, "database_management", "gate_da_t095_normal_forms", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t094_integrity_constraints", "gate_da_t091_relational_algebra"],
         "Preservation of functional dependencies during schema decomposition to 3NF/BCNF and checking cross-relation constraints via joins."),
        ("gate-2025-da-q17", "gate-2025-da", 17, "database_management", "gate_da_t094_integrity_constraints", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t090_relational_model"],
         "Primary key and foreign key referential integrity constraints across related database schemas."),
        ("gate-2025-da-q18", "gate-2025-da", 18, "programming_data_structures", "gate_da_t077_hash_tables", 0.95, "ACCEPTED_CANDIDATE", [],
         "Open addressing with linear probing collision resolution: h(x, i) = (h(x) + i) mod 10 tracing key insertions."),
        ("gate-2025-da-q19", "gate-2025-da", 19, "probability_statistics_inference", "gate_da_t036_cumulative_distribution_function_cdf", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t027_continuous_random_variables"],
         "Interval probability calculation from the cumulative distribution function: P(a <= X <= b) = F_X(b) - F_X(a)."),
        ("gate-2025-da-q20", "gate-2025-da", 20, "probability_statistics_inference", "gate_da_t033_standard_normal_distribution", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t032_normal_distribution", "gate_da_t015_mean", "gate_da_t014_conditional_variance"],
         "Affine transformation of Gaussian random variables: Z ~ N(0, 1) implies X ~ N(b, a^2); finding parameters b = 5, |a| = 4."),
        ("gate-2025-da-q21", "gate-2025-da", 21, "probability_statistics_inference", "gate_da_t030_exponential_distribution", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t028_probability_density_functions_pdf"],
         "Memoryless property of exponential distribution: P(X >= 4) = P(X >= 2 + 2) = P(X >= 2)^2 = 0.25^2 = 0.0625."),
        ("gate-2025-da-q22", "gate-2025-da", 22, "machine_learning", "gate_da_t108_classification_problems", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t116_support_vector_machine_svm"],
         "Linear classification hyperplane formulation sign(w^T x + b) and condition for linear separability of training sets."),
        ("gate-2025-da-q23", "gate-2025-da", 23, "programming_data_structures", "gate_da_t072_programming_in_python", 0.95, "ACCEPTED_CANDIDATE", [],
         "Python list manipulation, mutation, slicing syntax, and memory reference aliasing semantics."),
        ("gate-2025-da-q24", "gate-2025-da", 24, "calculus", "gate_da_t067_differentiability", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t064_functions_of_a_single_variable"],
         "Differentiation calculus rules for algebraic compositions: (f/g)' = (f'g - fg')/g^2 and chain rule."),
        ("gate-2025-da-q25", "gate-2025-da", 25, "linear_algebra_optimization", "gate_da_t049_orthogonal_matrices", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t056_eigenvalues", "gate_da_t057_eigenvectors"],
         "Spectral theorem for real symmetric matrices: real spectrum and orthogonal diagonalization by orthogonal matrix Q."),
        ("gate-2025-da-q26", "gate-2025-da", 26, "artificial_intelligence", "gate_da_t142_conditional_independence_representation", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t141_reasoning_under_uncertainty"],
         "Local Markov property and d-separation criteria in directed acyclic probabilistic graphical models."),
        ("gate-2025-da-q27", "gate-2025-da", 27, "programming_data_structures", "gate_da_t079_binary_search", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t075_linked_lists"],
         "Random access requirement for O(log n) binary search: random access in array vs sequential traversal in linked list."),
        ("gate-2025-da-q28", "gate-2025-da", 28, "linear_algebra_optimization", "gate_da_t056_eigenvalues", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t058_determinants", "gate_da_t057_eigenvectors"],
         "Eigenspace analysis of rank-1 perturbation of identity: eigenvalue 1 + ||x||^2 with multiplicity 1, and 1 with multiplicity n-1."),
        ("gate-2025-da-q29", "gate-2025-da", 29, "programming_data_structures", "gate_da_t082_insertion_sort", 0.95, "ACCEPTED_CANDIDATE", [],
         "Tracing insertion sort comparison loop counting shifts to determine feasible integer range for x."),
        ("gate-2025-da-q30", "gate-2025-da", 30, "machine_learning", "gate_da_t131_multiple_linkage_clustering", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t130_single_linkage_clustering", "gate_da_t127_hierarchical_clustering"],
         "Cluster distance metrics in agglomerative hierarchical clustering: complete-linkage (max distance) vs single-linkage (min distance)."),
        ("gate-2025-da-q31", "gate-2025-da", 31, "probability_statistics_inference", "gate_da_t012_bayes_theorem", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t010_conditional_probability"],
         "Application of Bayes theorem and law of total probability for posterior box probability given observed white ball draw."),
        ("gate-2025-da-q32", "gate-2025-da", 32, "calculus", "gate_da_t065_limits", 0.95, "ACCEPTED_CANDIDATE", [],
         "Algebraic rationalization of infinity minus infinity indeterminate limit: t / (sqrt(t^2 + t) + t) = 1/2 = 0.5."),
        ("gate-2025-da-q33", "gate-2025-da", 33, "database_management", "gate_da_t093_sql", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t090_relational_model"],
         "SQL GROUP BY aggregation, tuple grouping, and HAVING clause predicate filtering."),
        ("gate-2025-da-q34", "gate-2025-da", 34, "machine_learning", "gate_da_t109_simple_linear_regression", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t107_regression_problems"],
         "Normal equation for unconstrained zero-intercept simple linear regression: w = sum(x_i y_i) / sum(x_i^2)."),
        ("gate-2025-da-q35", "gate-2025-da", 35, "machine_learning", "gate_da_t114_naive_bayes_classifier", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t012_bayes_theorem"],
         "Naive Bayes posterior probability computation under conditional feature independence assumption."),
        ("gate-2025-da-q36", "gate-2025-da", 36, "probability_statistics_inference", "gate_da_t035_chi_squared_distribution", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t033_standard_normal_distribution", "gate_da_t032_normal_distribution"],
         "Definition of Chi-squared distribution with 1 degree of freedom as square of a standard normal random variable."),
        ("gate-2025-da-q37", "gate-2025-da", 37, "linear_algebra_optimization", "gate_da_t056_eigenvalues", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t047_matrices"],
         "Annihilating polynomial p(lambda) = lambda^3 - lambda = lambda(lambda - 1)(lambda + 1) = 0 restricting eigenvalues to {-1, 0, 1}."),
        ("gate-2025-da-q38", "gate-2025-da", 38, "linear_algebra_optimization", "gate_da_t046_linear_independence_of_vectors", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t059_rank_of_a_matrix", "gate_da_t047_matrices"],
         "Fundamental equivalence between linear independence of n basis vectors in R^n and non-singularity/invertibility of matrix X."),
        ("gate-2025-da-q39", "gate-2025-da", 39, "probability_statistics_inference", "gate_da_t036_cumulative_distribution_function_cdf", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t028_probability_density_functions_pdf"],
         "Relation between CDF and PDF f_X(x) = d/dx F_X(x) and jump discontinuities corresponding to point mass probabilities."),
        ("gate-2025-da-q40", "gate-2025-da", 40, "probability_statistics_inference", "gate_da_t025_bernoulli_distribution", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t023_probability_mass_functions_pmf"],
         "Bernoulli distribution probability mass function P(X=x) = theta^x (1-theta)^{1-x} and Maximum Likelihood Estimation."),
        ("gate-2025-da-q41", "gate-2025-da", 41, "probability_statistics_inference", "gate_da_t029_continuous_uniform_distribution", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t015_mean", "gate_da_t027_continuous_random_variables"],
         "Expectation of a transformed continuous uniform random variable via piecewise integration over unit intervals."),
        ("gate-2025-da-q42", "gate-2025-da", 42, "machine_learning", "gate_da_t123_feed_forward_neural_networks", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t122_multi_layer_perceptron_mlp"],
         "Multi-layer feed-forward neural network forward pass activation computation and backpropagation weight gradients."),
        ("gate-2025-da-q43", "gate-2025-da", 43, "artificial_intelligence", "gate_da_t137_adversarial_search", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t076_trees"],
         "Minimax value determination on two-player zero-sum adversarial game tree and branch pruning order."),
        ("gate-2025-da-q44", "gate-2025-da", 44, "artificial_intelligence", "gate_da_t136_informed_search", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t134_search_in_ai"],
         "A* search priority queue node expansion tracking f(n) = g(n) + h(n) on directed weighted state space graph."),
        ("gate-2025-da-q45", "gate-2025-da", 45, "probability_statistics_inference", "gate_da_t038_central_limit_theorem_clt", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t032_normal_distribution", "gate_da_t015_mean"],
         "Normal approximation of the sum of 100 independent identically distributed uniform discrete random variables via CLT."),
        ("gate-2025-da-q46", "gate-2025-da", 46, "database_management", "gate_da_t104_schemas_for_multidimensional_data_models", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t103_data_warehouse_modelling"],
         "Data warehousing fact table structure, star schema dimensions, and multidimensional OLAP aggregation rollups."),
        ("gate-2025-da-q47", "gate-2025-da", 47, "programming_data_structures", "gate_da_t072_programming_in_python", 0.95, "ACCEPTED_CANDIDATE", [],
         "Python set data structure operations (union |, intersection &, difference -) and boolean expression evaluation."),
        ("gate-2025-da-q48", "gate-2025-da", 48, "machine_learning", "gate_da_t123_feed_forward_neural_networks", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t122_multi_layer_perceptron_mlp", "gate_da_t067_differentiability"],
         "Properties of ReLU activation function: non-saturating gradient for x > 0, non-differentiability at origin x = 0, dying ReLU."),
        ("gate-2025-da-q49", "gate-2025-da", 49, "calculus", "gate_da_t069_maxima", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t070_minima", "gate_da_t067_differentiability"],
         "First derivative roots f'(x) = x^2 + 7x + 10 = (x + 5)(x + 2) = 0 and second derivative f''(x) = 2x + 7 test for extrema."),
        ("gate-2025-da-q50", "gate-2025-da", 50, "linear_algebra_optimization", "gate_da_t049_orthogonal_matrices", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t048_projection_matrices", "gate_da_t044_subspaces"],
         "Orthonormal basis projection theorem: P_U = sum_{i=1}^3 x_i x_i^T and properties of orthogonal complements."),
        ("gate-2025-da-q51", "gate-2025-da", 51, "calculus", "gate_da_t071_optimization_involving_a_single_variable", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t070_minima", "gate_da_t067_differentiability"],
         "Convexity characterization by positive semi-definite second derivative: global minimum property of stationary points."),
        ("gate-2025-da-q52", "gate-2025-da", 52, "linear_algebra_optimization", "gate_da_t049_orthogonal_matrices", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t056_eigenvalues", "gate_da_t058_determinants"],
         "Isometry characterization of real orthogonal matrices: preservation of inner product and norm, det(A) in {+1, -1}, |lambda| = 1."),
        ("gate-2025-da-q53", "gate-2025-da", 53, "machine_learning", "gate_da_t116_support_vector_machine_svm", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t108_classification_problems"],
         "Primal SVM quadratic programming optimization to find maximum margin separating hyperplane w and bias b."),
        ("gate-2025-da-q54", "gate-2025-da", 54, "probability_statistics_inference", "gate_da_t026_binomial_distribution", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t025_bernoulli_distribution", "gate_da_t038_central_limit_theorem_clt"],
         "Sequence of independent Bernoulli trials, sample mean variance Var(X_bar) = p(1-p)/n, and convergence in probability."),
        ("gate-2025-da-q55", "gate-2025-da", 55, "machine_learning", "gate_da_t115_linear_discriminant_analysis_lda", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t132_dimensionality_reduction"],
         "Fisher Linear Discriminant projection vector w = Sigma^-1 (mu_red - mu_green) maximizing separation of class means."),
        ("gate-2025-da-q56", "gate-2025-da", 56, "database_management", "gate_da_t093_sql", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t090_relational_model"],
         "SQL correlated subquery evaluation, IN / EXISTS predicate testing, and relation joins."),
        ("gate-2025-da-q57", "gate-2025-da", 57, "database_management", "gate_da_t095_normal_forms", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t094_integrity_constraints"],
         "Attribute closure of cyclic functional dependencies, proving every single attribute is a candidate key; BCNF decomposition."),
        ("gate-2025-da-q58", "gate-2025-da", 58, "programming_data_structures", "gate_da_t087_graph_traversals", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t086_introduction_to_graph_theory"],
         "BFS queue level-order traversal on undirected graph calculating shortest path tree distances."),
        ("gate-2025-da-q59", "gate-2025-da", 59, "calculus", "gate_da_t067_differentiability", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t064_functions_of_a_single_variable"],
         "Difference quotient limit |(f(x)-f(y))/(x-y)| <= |x-y| -> 0 as x -> y proves f'(y) = 0 everywhere, hence f is constant."),
        ("gate-2025-da-q60", "gate-2025-da", 60, "linear_algebra_optimization", "gate_da_t133_principal_component_analysis_pca", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t132_dimensionality_reduction", "gate_da_t056_eigenvalues"],
         "First principal component as eigenvector corresponding to maximum eigenvalue of the empirical sample covariance matrix."),
        ("gate-2025-da-q61", "gate-2025-da", 61, "probability_statistics_inference", "gate_da_t003_combinations", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t010_conditional_probability", "gate_da_t022_discrete_random_variables"],
         "Sampling without replacement probability calculation using binomial coefficients C(n, k) and Hypergeometric distribution."),
        ("gate-2025-da-q62", "gate-2025-da", 62, "database_management", "gate_da_t090_relational_model", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t094_integrity_constraints", "gate_da_t093_sql"],
         "Relational schema referential integrity constraint validation and relational algebra natural join tuple cardinality."),
        ("gate-2025-da-q63", "gate-2025-da", 63, "programming_data_structures", "gate_da_t072_programming_in_python", 0.95, "ACCEPTED_CANDIDATE", [],
         "Python recursion stack execution and summation sequence f(a, b) = b + sum_{k=1}^a k = b + a(a+1)/2."),
        ("gate-2025-da-q64", "gate-2025-da", 64, "programming_data_structures", "gate_da_t073_stacks", 0.95, "ACCEPTED_CANDIDATE", [],
         "LIFO stack push/pop operation sequence tracing and evaluating final stack state and variable sum."),
        ("gate-2025-da-q65", "gate-2025-da", 65, "programming_data_structures", "gate_da_t086_introduction_to_graph_theory", 0.95, "ACCEPTED_CANDIDATE", ["gate_da_t087_graph_traversals", "gate_da_t001_counting"],
         "Dynamic programming path counting on a directed acyclic graph satisfying the Fibonacci recurrence P(n) = P(n-1) + P(n-2).")
    ]

    print(f'Total raw mappings defined: {len(mappings_raw)}')
    assert len(mappings_raw) == 130, f'Expected 130 mappings, got {len(mappings_raw)}'

    registry_entries = []
    topics_with_questions = set()
    accepted_count = 0
    ambiguous_count = 0
    review_required_count = 0

    for item in mappings_raw:
        qid, paper, qnum, existing_mod, leaf_id, conf, decision, sec_topics, evidence = item
        
        # Verify leaf_id exists in 196 topics
        if leaf_id not in topic_map:
            raise ValueError(f'Invalid leaf topic id: {leaf_id} for question {qid}')
        
        t_meta = topic_map[leaf_id]
        sec_id = t_meta.get('sectionId', '')
        subj_id, subj_name = section_to_subject.get(sec_id, ('general_aptitude', 'General Aptitude'))

        # Check secondary topics exist
        for st in sec_topics:
            if st not in topic_map:
                raise ValueError(f'Invalid secondary topic id: {st} for question {qid}')

        # Determine mapped status
        # Preserve original trust status:
        # In 2024, questions are RULE_BASED (REVIEW_REQUIRED or PROVISIONAL_RULE).
        # In 2025, questions are RULE_BASED (VERIFIED or PROVISIONAL_RULE).
        # Section 5: Automated classification must not create staff verification.
        # States: CANDIDATE, REVIEW_REQUIRED, ACCEPTED_PROVISIONAL, STAFF_VERIFIED, REJECTED
        if decision == 'ACCEPTED_CANDIDATE':
            review_status = 'ACCEPTED_PROVISIONAL'
            accepted_count += 1
            topics_with_questions.add(leaf_id)
        elif decision == 'AMBIGUOUS':
            review_status = 'REVIEW_REQUIRED'
            ambiguous_count += 1
        else:
            review_status = 'REVIEW_REQUIRED'
            review_required_count += 1

        entry = {
            "questionId": qid,
            "paperId": paper,
            "questionNumber": qnum,
            "existingModule": existing_mod,
            "proposedLeafTopicId": leaf_id,
            "proposedLeafTopicName": t_meta['name'],
            "parentSubjectId": subj_id,
            "parentSubjectName": subj_name,
            "sectionId": sec_id,
            "sectionName": t_meta.get('sectionName', ''),
            "evidence": evidence,
            "confidence": conf,
            "reviewDecision": decision,
            "reviewStatus": review_status,
            "secondaryTopics": sec_topics,
            "mappingProvenance": "GATE_DA_EXPERT_SYLLABUS_AUDIT_PHASE_10E",
            "mappingVersion": "1.0.0"
        }
        registry_entries.append(entry)

    registry_obj = {
        "registryId": "gate-da-fine-grained-mapping-v1",
        "title": "GATE Data Science & AI (DA) Fine-Grained Question-to-Topic Mapping Registry",
        "version": "1.0.0",
        "description": "Authoritative fine-grained mapping overlay connecting authentic GATE DA questions to the 196 official syllabus topics.",
        "authority": "MOCK.AI Examination Taxonomy Architecture Authority",
        "createdAt": "2026-11-21T13:15:00Z",
        "totalInspectedQuestions": len(registry_entries),
        "acceptedProvisionalMappings": accepted_count,
        "ambiguousMappings": ambiguous_count,
        "reviewRequiredMappings": review_required_count,
        "totalCatalogTopics": len(topics_196),
        "populatedTopicsCount": len(topics_with_questions),
        "emptyTopicsCount": len(topics_196) - len(topics_with_questions),
        "mappings": registry_entries
    }

    out_path = 'web/src/data/topics/gate-da-mapping-registry.json'
    with open(out_path, 'w') as f:
        json.dump(registry_obj, f, indent=2)

    print(f'Successfully wrote registry to {out_path}')
    print(f'Total Inspected: {len(registry_entries)}')
    print(f'Accepted Provisional: {accepted_count}')
    print(f'Ambiguous / Review Required: {ambiguous_count + review_required_count}')
    print(f'Populated Topics: {len(topics_with_questions)} / 196')
    print(f'Empty Topics: {len(topics_196) - len(topics_with_questions)} / 196')

if __name__ == '__main__':
    build_mapping_registry()
