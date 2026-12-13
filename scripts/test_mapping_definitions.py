import json

with open('web/src/data/topics/gate-da-196.json') as f:
    topics_catalog = json.load(f)['topics']

topic_map = {t['id']: t for t in topics_catalog}

# 65 question mapping assignments
# qno: (leaf_topic_id, secondary_topics, rationale)
MAPPINGS_DEF = {
    1: ('gate_da_t156_words_idioms_and_phrases_in_context', ['gate_da_t183_analogy'], 'Semantic verbal analogy test involving vocabulary antonyms (verbosity:brevity vs insolence:respect).'),
    2: ('gate_da_t167_numerical_computation', ['gate_da_t185_numerical_reasoning'], 'Finding digits of 3-digit number where product is 70 = 2*5*7, sum is 2+5+7=14.'),
    3: ('gate_da_t191_assembling_shapes', ['gate_da_t186_transformation_of_shapes'], 'Assembling 4 puzzle shapes into one of the composite figures P, Q, R, S without overlap.'),
    4: ('gate_da_t173_logarithms', ['gate_da_t171_powers'], 'Algebraic relationship between x = n^(log10 m) and y = m^(log10 n) using log identity.'),
    5: ('gate_da_t157_reading_and_comprehension', ['gate_da_t181_deduction'], 'Inference and deduction from conditional statement in text passage.'),
    6: ('gate_da_t151_prepositions', ['gate_da_t147_basic_english_grammar'], 'Grammatical sequence of English prepositions in context (parted at, door of, rented for).'),
    7: ('gate_da_t178_elementary_statistics', ['gate_da_t015_mean', 'gate_da_t016_median', 'gate_da_t017_mode'], 'Mean, median, and unique mode of 5 integers from 0 to 20.'),
    8: ('gate_da_t181_deduction', ['gate_da_t180_logic'], 'Logical deductive reasoning puzzle from constraints of chess tournament participants.'),
    9: ('gate_da_t185_numerical_reasoning', ['gate_da_t167_numerical_computation'], 'Distinct single-digit whole numbers satisfying two-digit product equation.'),
    10: ('gate_da_t177_geometry', ['gate_da_t176_mensuration'], 'Area of shaded circular segment formed by isosceles inscribed triangle with angle 45 deg.'),
    11: ('gate_da_t133_principal_component_analysis_pca', ['gate_da_t049_orthogonal_matrices'], 'Dimensionality reduction using PCA where distinct principal components are orthogonal (theta = 90 deg).'),
    12: ('gate_da_t119_cross_validation', ['gate_da_t108_classification_problems'], 'Dataset splitting between training and validation sets for 10-class classifier.'),
    13: ('gate_da_t135_uninformed_search', ['gate_da_t136_informed_search'], 'Classification of search algorithms: A* Search is heuristic/informed search, not uninformed.'),
    14: ('gate_da_t140_predicate_logic', ['gate_da_t138_logic_in_ai'], 'Semantic validity and translation of first-order predicate logic statements.'),
    15: ('gate_da_t085_quicksort', ['gate_da_t083_divide_and_conquer'], 'Quicksort average-case recurrence relation with random subarray partitioning.'),
    16: ('gate_da_t072_programming_in_python', [], 'Python function mutable default argument list behavior across multiple invocations.'),
    17: ('gate_da_t095_normal_forms', ['gate_da_t094_integrity_constraints'], 'Candidate keys and Boyce-Codd / 3rd normal form determination from functional dependencies.'),
    18: ('gate_da_t104_schemas_for_multidimensional_data_models', ['gate_da_t103_data_warehouse_modelling'], 'Data cube aggregation and dimensionality roll-up across Store dimension.'),
    19: ('gate_da_t022_discrete_random_variables', ['gate_da_t001_counting'], 'Probability distribution of minimum element in randomly chosen non-empty subset of S={1..2026}.'),
    20: ('gate_da_t022_discrete_random_variables', ['gate_da_t013_conditional_expectation'], 'Non-negative integer-valued random variable with tail probability P(X >= k) = (1/2)^k (geometric distribution).'),
    21: ('gate_da_t047_matrices', ['gate_da_t056_eigenvalues'], '2x2 rotation matrix properties, powers, and matrix multiplication.'),
    22: ('gate_da_t071_optimization_involving_a_single_variable', ['gate_da_t044_subspaces'], 'Convex sets, intersection, and geometric regions in 3D Euclidean space.'),
    23: ('gate_da_t108_classification_problems', ['gate_da_t126_k_medoid_clustering', 'gate_da_t115_linear_discriminant_analysis_lda', 'gate_da_t146_inference_through_sampling'], 'Matching ML tasks (clustering, classification, sampling, feature extraction) to corresponding algorithms.'),
    24: ('gate_da_t139_propositional_logic', ['gate_da_t138_logic_in_ai'], 'Propositional logic entailment definition: X entails Y iff whenever X is true, Y is true.'),
    25: ('gate_da_t076_trees', [], 'Reconstructing unique binary tree from Pre-order and In-order traversals.'),
    26: ('gate_da_t091_relational_algebra', ['gate_da_t090_relational_model'], 'Relational algebra equivalence involving projection, natural join, and Cartesian product.'),
    27: ('gate_da_t069_maxima', ['gate_da_t070_minima'], 'Calculus: local and global extrema of cubic polynomial f(x) = x^3 - 3x^2 + 2 on half-open interval.'),
    28: ('gate_da_t033_standard_normal_distribution', ['gate_da_t036_cumulative_distribution_function_cdf'], 'Symmetry and properties of cumulative distribution function Phi(z) of standard normal distribution.'),
    29: ('gate_da_t109_simple_linear_regression', ['gate_da_t071_optimization_involving_a_single_variable'], 'Gradient descent step computation for simple linear model fw(x) = wx.'),
    30: ('gate_da_t137_adversarial_search', [], 'Minimax value computation at root of a two-player game tree.'),
    31: ('gate_da_t079_binary_search', [], 'Number of comparisons in binary search on sorted array of 1000 distinct integers.'),
    32: ('gate_da_t097_indexing', [], 'B+ Tree index order, block sizing, and height computation for relational database records.'),
    33: ('gate_da_t002_permutations', ['gate_da_t001_counting'], 'Counting bijections from set {1,2,3,4} to itself satisfying cycle or fixed-point conditions.'),
    34: ('gate_da_t030_exponential_distribution', ['gate_da_t010_conditional_probability'], 'Memoryless property and conditional probability calculation for exponential distribution.'),
    35: ('gate_da_t068_taylor_series', ['gate_da_t175_series'], 'Summation of infinite 2D double geometric series sum_i sum_j 2^(-i) 3^(-j).'),
    36: ('gate_da_t125_k_means_clustering', ['gate_da_t124_clustering_algorithms'], 'K-means clustering iteration: cluster assignments and centroid updates in 3D.'),
    37: ('gate_da_t111_ridge_regression', ['gate_da_t110_multiple_linear_regression'], 'Ridge Regression properties: L2 penalty shrinkage, bias-variance tradeoff, non-zero weights.'),
    38: ('gate_da_t139_propositional_logic', ['gate_da_t181_deduction'], 'Propositional logic modeling and resolution: creative, succeed, and hardworking propositions.'),
    39: ('gate_da_t072_programming_in_python', [], 'Recursive function execution trace and return value computation in Python.'),
    40: ('gate_da_t087_graph_traversals', ['gate_da_t086_introduction_to_graph_theory'], 'Directed acyclic graph reachability, topological sorting, and cycle properties.'),
    41: ('gate_da_t097_indexing', [], 'B+ Tree leaf node insertion and splitting behavior when inserting key into existing tree.'),
    42: ('gate_da_t091_relational_algebra', ['gate_da_t090_relational_model'], 'Evaluation of relational algebra query with selection, projection, and multiple natural joins.'),
    43: ('gate_da_t105_concept_hierarchies', ['gate_da_t104_schemas_for_multidimensional_data_models'], 'Data cube concept hierarchies (Location: Country-State-City; Time: Year-Quarter-Month) lattice computation.'),
    44: ('gate_da_t020_covariance', ['gate_da_t025_bernoulli_distribution'], 'Covariance and correlation between two independent Bernoulli random variables.'),
    45: ('gate_da_t038_central_limit_theorem_clt', ['gate_da_t031_poisson_distribution'], 'Limiting behavior of cumulative Poisson distribution sum as n->inf (Central Limit Theorem yields 0.5).'),
    46: ('gate_da_t056_eigenvalues', ['gate_da_t047_matrices'], 'Eigenvalues of 3x3 block matrix with rotation block [cos t, sin t; -sin t, cos t].'),
    47: ('gate_da_t114_naive_bayes_classifier', ['gate_da_t010_conditional_probability'], 'Author attribution text classification using word probabilities and Naive Bayes / multinomial model.'),
    48: ('gate_da_t140_predicate_logic', ['gate_da_t138_logic_in_ai'], 'Predicate logic quantifiers equivalence and invalid negation distribution.'),
    49: ('gate_da_t085_quicksort', ['gate_da_t083_divide_and_conquer'], 'Number of inversions, comparisons, and passes to sort array in ascending order.'),
    50: ('gate_da_t072_programming_in_python', [], 'Python lexical scoping, nested closures, and list reference mutation across inner function calls.'),
    51: ('gate_da_t093_sql', ['gate_da_t090_relational_model'], 'SQL group by query and team size calculation on Employee table.'),
    52: ('gate_da_t048_projection_matrices', ['gate_da_t050_idempotent_matrices'], 'Centering matrix M = I - (1/n)1 1^T: symmetry, idempotency (M^2 = M), trace = n-1, projection matrix.'),
    53: ('gate_da_t035_chi_squared_distribution', ['gate_da_t032_normal_distribution', 'gate_da_t030_exponential_distribution'], 'Sampling distributions from standard normal: Chi-square with n and n-1 degrees of freedom.'),
    54: ('gate_da_t036_cumulative_distribution_function_cdf', ['gate_da_t022_discrete_random_variables'], 'Properties of cumulative distribution function F(x) of discrete random variable: non-decreasing, right-continuous, step jumps.'),
    55: ('gate_da_t111_ridge_regression', ['gate_da_t071_optimization_involving_a_single_variable'], 'Optimization of Ridge regression objective with MAE loss and L2 penalty on single weight.'),
    56: ('gate_da_t122_multi_layer_perceptron_mlp', ['gate_da_t123_feed_forward_neural_networks'], 'Parameter counting in multi-layer perceptron: 30 inputs, two hidden layers of 4 neurons, 1 output neuron with biases.'),
    57: ('gate_da_t012_bayes_theorem', ['gate_da_t010_conditional_probability'], 'Bayes theorem application: disease prevalence, sensitivity, and specificity to compute posterior probability.'),
    58: ('gate_da_t072_programming_in_python', ['gate_da_t081_bubble_sort'], 'Python recursive single-pass bubble sort adjacent swap count.'),
    59: ('gate_da_t092_tuple_relational_calculus', ['gate_da_t090_relational_model'], 'Evaluation of existential tuple relational calculus expression returning matching tuples.'),
    60: ('gate_da_t093_sql', ['gate_da_t090_relational_model'], 'SQL correlated subquery execution on Account table comparing balance rankings.'),
    61: ('gate_da_t089_entity_relationship_er_model', ['gate_da_t090_relational_model'], 'Conversion of ER diagram with multivalued attribute into minimum number of relational tables.'),
    62: ('gate_da_t020_covariance', ['gate_da_t018_standard_deviation'], 'Identity relating average pairwise squared differences to sample variance.'),
    63: ('gate_da_t020_covariance', ['gate_da_t029_continuous_uniform_distribution'], 'Covariance between X ~ U(-1,1) and conditional Y|X ~ U(x^2 - 0.1, x^2 + 0.1): Cov(X,Y) = 0 by symmetry.'),
    64: ('gate_da_t007_independent_events', ['gate_da_t025_bernoulli_distribution'], 'Independence of row-sum and column-sum in 5x5 independent Bernoulli random matrix.'),
    65: ('gate_da_t048_projection_matrices', ['gate_da_t056_eigenvalues'], 'Rayleigh quotient / maximum quadratic form x^T A x over unit sphere for projection matrix A = I - (1/n)1 1^T equals 1.')
}

print(f"Total mappings defined: {len(MAPPINGS_DEF)}")
missing = []
for qn, (tid, secs, rat) in MAPPINGS_DEF.items():
    if tid not in topic_map:
        missing.append((qn, tid))
    for st in secs:
        if st not in topic_map:
            missing.append((qn, f"sec:{st}"))

if missing:
    print(f"ERRORS FOUND: {len(missing)} missing topics:")
    for m in missing:
        print(" ", m)
else:
    print("ALL 65 MAPPINGS STRICTLY VALID AND MATCH CANONICAL 196 TOPIC IDS!")
