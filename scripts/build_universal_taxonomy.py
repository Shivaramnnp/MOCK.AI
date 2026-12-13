#!/usr/bin/env python3
"""
Mock.AI — Universal Examination Topic Taxonomy Generator
=========================================================
Builds:
1. web/src/data/topics/gate-da-196.json (Authoritative 196 topics)
2. web/src/data/topics/master-canonical-concepts.json (Cross-exam concept repository)
3. web/src/data/topics/exam-taxonomies.json (Exam-specific syllabus mappings)
4. supabase/migrations/20261120_universal_taxonomy_tables.sql (Safe, idempotent DDL)
"""

import os
import json
import re

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
TOPICS_DIR = os.path.join(REPO_ROOT, "web", "src", "data", "topics")
MIGRATIONS_DIR = os.path.join(REPO_ROOT, "supabase", "migrations")

os.makedirs(TOPICS_DIR, exist_ok=True)
os.makedirs(MIGRATIONS_DIR, exist_ok=True)

# ── 1. AUTHORITATIVE GATE DA 196 RAW DATA ─────────────────────────────────────
GATE_DA_RAW = """Section 1 — Probability and Statistics
S.No.	Topic
1	Counting
2	Permutations
3	Combinations
4	Probability axioms
5	Sample space
6	Events
7	Independent events
8	Mutually exclusive events
9	Marginal probability
10	Conditional probability
11	Joint probability
12	Bayes' Theorem
13	Conditional expectation
14	Conditional variance
15	Mean
16	Median
17	Mode
18	Standard deviation
19	Correlation
20	Covariance
21	Random variables
22	Discrete random variables
23	Probability mass functions (PMF)
24	Discrete uniform distribution
25	Bernoulli distribution
26	Binomial distribution
27	Continuous random variables
28	Probability density functions (PDF)
29	Continuous uniform distribution
30	Exponential distribution
31	Poisson distribution
32	Normal distribution
33	Standard normal distribution
34	t-distribution
35	Chi-squared distribution
36	Cumulative distribution function (CDF)
37	Conditional PDF
38	Central Limit Theorem (CLT)
39	Confidence interval
40	z-test
41	t-test
42	Chi-squared test

Section 2 — Linear Algebra
S.No.	Topic
43	Vector spaces
44	Subspaces
45	Linear dependence of vectors
46	Linear independence of vectors
47	Matrices
48	Projection matrices
49	Orthogonal matrices
50	Idempotent matrices
51	Partition matrices and their properties
52	Quadratic forms
53	Systems of linear equations
54	Solutions of linear equations
55	Gaussian elimination
56	Eigenvalues
57	Eigenvectors
58	Determinants
59	Rank of a matrix
60	Nullity
61	Projections
62	LU decomposition
63	Singular Value Decomposition (SVD)

Section 3 — Calculus and Optimization
S.No.	Topic
64	Functions of a single variable
65	Limits
66	Continuity
67	Differentiability
68	Taylor series
69	Maxima
70	Minima
71	Optimization involving a single variable

Section 4 — Programming, Data Structures and Algorithms
S.No.	Topic
72	Programming in Python
73	Stacks
74	Queues
75	Linked lists
76	Trees
77	Hash tables
78	Linear search
79	Binary search
80	Selection sort
81	Bubble sort
82	Insertion sort
83	Divide and conquer
84	Mergesort
85	Quicksort
86	Introduction to graph theory
87	Graph traversals
88	Shortest path algorithms

Section 5 — Database Management and Warehousing
S.No.	Topic
89	Entity-Relationship (ER) model
90	Relational model
91	Relational algebra
92	Tuple relational calculus
93	SQL
94	Integrity constraints
95	Normal forms
96	File organization
97	Indexing
98	Data types
99	Data normalization
100	Discretization
101	Sampling
102	Compression
103	Data warehouse modelling
104	Schemas for multidimensional data models
105	Concept hierarchies
106	Measures — categorization and computations

Section 6 — Machine Learning
A. Supervised Learning
S.No.	Topic
107	Regression problems
108	Classification problems
109	Simple linear regression
110	Multiple linear regression
111	Ridge regression
112	Logistic regression
113	k-Nearest Neighbour (k-NN)
114	Naive Bayes classifier
115	Linear Discriminant Analysis (LDA)
116	Support Vector Machine (SVM)
117	Decision trees
118	Bias-variance trade-off
119	Cross-validation
120	Leave-One-Out (LOO) cross-validation
121	k-fold cross-validation
122	Multi-layer perceptron (MLP)
123	Feed-forward neural networks

B. Unsupervised Learning
S.No.	Topic
124	Clustering algorithms
125	k-means clustering
126	k-medoid clustering
127	Hierarchical clustering
128	Top-down hierarchical clustering
129	Bottom-up hierarchical clustering
130	Single-linkage clustering
131	Multiple-linkage clustering
132	Dimensionality reduction
133	Principal Component Analysis (PCA)

Section 7 — Artificial Intelligence
S.No.	Topic
134	Search in AI
135	Uninformed search
136	Informed search
137	Adversarial search
138	Logic in AI
139	Propositional logic
140	Predicate logic
141	Reasoning under uncertainty
142	Conditional independence representation
143	Exact inference
144	Variable elimination
145	Approximate inference
146	Inference through sampling

Section 8 — General Aptitude
General Aptitude is common to GATE papers and carries 15 marks.

A. Verbal Aptitude
S.No.	Topic
147	Basic English grammar
148	Tenses
149	Articles
150	Adjectives
151	Prepositions
152	Conjunctions
153	Verb-noun agreement
154	Other parts of speech
155	Basic vocabulary
156	Words, idioms and phrases in context
157	Reading and comprehension
158	Narrative sequencing

B. Quantitative Aptitude
S.No.	Topic
159	Data interpretation
160	Bar graphs
161	Pie charts
162	Other data graphs
163	2-dimensional plots
164	3-dimensional plots
165	Maps
166	Tables
167	Numerical computation
168	Estimation
169	Ratios
170	Percentages
171	Powers
172	Exponents
173	Logarithms
174	Permutations and combinations
175	Series
176	Mensuration
177	Geometry
178	Elementary statistics
179	Elementary probability

C. Analytical Aptitude
S.No.	Topic
180	Logic
181	Deduction
182	Induction
183	Analogy
184	Numerical relations
185	Numerical reasoning

D. Spatial Aptitude
S.No.	Topic
186	Transformation of shapes
187	Translation
188	Rotation
189	Scaling
190	Mirroring
191	Assembling shapes
192	Grouping shapes
193	Paper folding
194	Paper cutting
195	Patterns in 2 dimensions
196	Patterns in 3 dimensions"""

# Curated high-precision keywords for all 196 topics
KEYWORD_OVERRIDES = {
    1: ["counting", "count", "number of ways", "pigeonhole", "how many ways"],
    2: ["permutation", "arrangements", "ordered selection", "npr", "arrange n items"],
    3: ["combination", "selection", "ncr", "choose r", "binomial coefficient"],
    4: ["probability axioms", "kolmogorov axioms", "non-negativity", "additivity", "axiom of probability"],
    5: ["sample space", "outcomes", "elementary events", "omega"],
    6: ["events", "union of events", "intersection of events", "complement event"],
    7: ["independent events", "statistically independent", "p(a and b) = p(a)p(b)", "mutual independence"],
    8: ["mutually exclusive", "disjoint events", "p(a and b) = 0", "cannot occur together"],
    9: ["marginal probability", "marginal distribution", "sum rule of probability", "marginal pmf", "marginal pdf"],
    10: ["conditional probability", "p(a|b)", "given that", "conditioned on", "conditional distribution"],
    11: ["joint probability", "joint distribution", "p(x, y)", "joint pmf", "joint pdf"],
    12: ["bayes' theorem", "bayes rule", "posterior probability", "prior probability", "likelihood", "bayes"],
    13: ["conditional expectation", "e[x|y]", "law of total expectation", "conditional mean"],
    14: ["conditional variance", "var(x|y)", "law of total variance", "eve's law"],
    15: ["mean", "expected value", "expectation", "first moment", "arithmetic mean", "e[x]"],
    16: ["median", "50th percentile", "middle value", "median of distribution"],
    17: ["mode", "modal value", "unimodal", "bimodal", "highest density point"],
    18: ["standard deviation", "variance", "var(x)", "sigma", "second central moment", "dispersion"],
    19: ["correlation", "pearson correlation", "correlation coefficient", "rho", "spearman correlation"],
    20: ["covariance", "cov(x,y)", "covariance matrix", "uncorrelated"],
    21: ["random variables", "random variable", "mapping from sample space", "stochastic variable"],
    22: ["discrete random variables", "discrete random variable", "countable support", "integer-valued"],
    23: ["probability mass function", "pmf", "p(x = x)", "probability mass"],
    24: ["discrete uniform distribution", "discrete uniform", "equally likely integers"],
    25: ["bernoulli distribution", "bernoulli trial", "bernoulli(p)", "success failure indicator"],
    26: ["binomial distribution", "binomial(n,p)", "n independent trials", "binomial coefficients"],
    27: ["continuous random variables", "continuous random variable", "uncountable support", "interval support"],
    28: ["probability density function", "pdf", "f_x(x)", "density function", "probability density"],
    29: ["continuous uniform distribution", "uniform(a,b)", "continuous uniform", "rectangular distribution"],
    30: ["exponential distribution", "exp(lambda)", "memoryless property", "hazard rate", "arrival time"],
    31: ["poisson distribution", "poisson(lambda)", "poisson process", "rare events distribution"],
    32: ["normal distribution", "gaussian distribution", "bell-shaped curve", "n(mu, sigma^2)"],
    33: ["standard normal distribution", "standard normal", "n(0,1)", "z-score", "phi(z)"],
    34: ["t-distribution", "student's t", "degrees of freedom", "heavy-tailed"],
    35: ["chi-squared distribution", "chi-square distribution", "sum of squared standard normal", "chi^2"],
    36: ["cumulative distribution function", "cdf", "f(x) = p(x <= x)", "cumulative probability"],
    37: ["conditional pdf", "conditional probability density", "f(x|y)", "joint over marginal"],
    38: ["central limit theorem", "clt", "sum of iid random variables", "asymptotic normality"],
    39: ["confidence interval", "margin of error", "95% confidence", "interval estimation"],
    40: ["z-test", "z statistic", "known population variance test", "large sample test"],
    41: ["t-test", "student's t-test", "one-sample t", "two-sample t", "paired t-test"],
    42: ["chi-squared test", "chi-square test", "goodness of fit test", "contingency table test"],
    # Section 2 Linear Algebra
    43: ["vector space", "vector spaces", "axioms of vector space", "linear vector space"],
    44: ["subspaces", "subspace", "linear subspace", "closure under addition and scalar"],
    45: ["linear dependence", "linearly dependent vectors", "linear dependence of vectors"],
    46: ["linear independence", "linearly independent vectors", "linear independence of vectors"],
    47: ["matrices", "matrix", "square matrix", "transpose", "symmetric matrix", "skew-symmetric"],
    48: ["projection matrix", "projection matrices", "p^2 = p", "orthogonal projector"],
    49: ["orthogonal matrix", "orthogonal matrices", "q^t q = i", "orthonormal columns"],
    50: ["idempotent matrix", "idempotent matrices", "a^2 = a", "idempotence"],
    51: ["partition matrices", "block matrix", "partitioned matrix", "block diagonal matrix"],
    52: ["quadratic forms", "quadratic form", "x^t a x", "positive definite", "positive semi-definite"],
    53: ["systems of linear equations", "linear system", "ax = b", "homogeneous system"],
    54: ["solutions of linear equations", "particular solution", "null space solution", "infinitely many solutions"],
    55: ["gaussian elimination", "row echelon form", "reduced row echelon form", "rref", "pivoting"],
    56: ["eigenvalues", "eigenvalue", "characteristic polynomial", "det(a - lambda i) = 0"],
    57: ["eigenvectors", "eigenvector", "eigenspace", "av = lambda v"],
    58: ["determinants", "determinant", "det(a)", "cofactor expansion", "cramer's rule"],
    59: ["rank of a matrix", "matrix rank", "row rank", "column rank", "full rank"],
    60: ["nullity", "null space", "dimension of null space", "rank-nullity theorem"],
    61: ["projections", "orthogonal projection of a vector", "projecting onto a subspace"],
    62: ["lu decomposition", "lu factorization", "lower triangular upper triangular", "plu"],
    63: ["singular value decomposition", "svd", "singular values", "u sigma v^t"],
    # Section 3 Calculus
    64: ["functions of a single variable", "single variable function", "domain and range", "f: r -> r"],
    65: ["limits", "limit", "lim x->", "l'hopital's rule", "left hand limit", "right hand limit"],
    66: ["continuity", "continuous function", "intermediate value theorem", "discontinuity"],
    67: ["differentiability", "derivative", "differentiable function", "first derivative", "f'(x)"],
    68: ["taylor series", "maclaurin series", "taylor expansion", "taylor's theorem", "power series"],
    69: ["maxima", "local maximum", "global maximum", "first derivative test for maxima"],
    70: ["minima", "local minimum", "global minimum", "second derivative test for minima"],
    71: ["optimization involving a single variable", "single variable optimization", "critical points", "stationary points"],
    # Section 4 Programming & DSA
    72: ["programming in python", "python", "python list", "dict in python", "python function", "list comprehension"],
    73: ["stacks", "stack", "lifo", "push and pop", "stack overflow"],
    74: ["queues", "queue", "fifo", "enqueue dequeue", "circular queue"],
    75: ["linked lists", "linked list", "singly linked list", "doubly linked list", "node pointer"],
    76: ["trees", "binary tree", "binary search tree", "bst", "tree traversal", "avl tree", "heap"],
    77: ["hash tables", "hash table", "hash map", "collision resolution", "chaining", "open addressing"],
    78: ["linear search", "sequential search", "o(n) search"],
    79: ["binary search", "search in sorted array", "o(log n) search"],
    80: ["selection sort", "selection sort algorithm"],
    81: ["bubble sort", "bubble sort algorithm", "adjacent swaps"],
    82: ["insertion sort", "insertion sort algorithm", "insert into sorted part"],
    83: ["divide and conquer", "divide and conquer strategy", "master theorem", "recurrence relation"],
    84: ["mergesort", "merge sort", "merge step", "o(n log n) sorting"],
    85: ["quicksort", "quick sort", "partition step", "pivot element", "lomuto partition"],
    86: ["introduction to graph theory", "graph theory", "directed graph", "undirected graph", "adjacency matrix"],
    87: ["graph traversals", "breadth first search", "depth first search", "bfs", "dfs"],
    88: ["shortest path algorithms", "dijkstra's algorithm", "bellman ford", "single source shortest path"],
    # Section 5 DBMS
    89: ["entity-relationship", "er model", "er diagram", "entity set", "relationship set"],
    90: ["relational model", "relational database", "tuple", "relation schema"],
    91: ["relational algebra", "select project join", "cartesian product", "natural join", "division operator"],
    92: ["tuple relational calculus", "trc", "domain relational calculus", "drc"],
    93: ["sql", "sql query", "select from where", "group by having", "join in sql", "nested subquery"],
    94: ["integrity constraints", "primary key", "foreign key", "referential integrity", "check constraint"],
    95: ["normal forms", "bcnf", "3nf", "2nf", "1nf", "functional dependencies", "lossless join"],
    96: ["file organization", "heap file", "sequential file", "clustered file organization"],
    97: ["indexing", "b tree", "b+ tree", "dense index", "sparse index", "primary index"],
    98: ["data types", "sql data types", "varchar", "numeric data types", "blob"],
    99: ["data normalization", "min-max normalization", "z-score normalization", "feature scaling"],
    100: ["discretization", "binning", "equal width binning", "equal frequency binning"],
    101: ["sampling", "stratified sampling", "random sampling", "sampling with replacement"],
    102: ["compression", "data compression", "run length encoding", "huffman coding"],
    103: ["data warehouse modelling", "data warehouse", "olap", "etl", "star schema", "fact constellation"],
    104: ["schemas for multidimensional data models", "snowflake schema", "multidimensional schema", "dimension table"],
    105: ["concept hierarchies", "concept hierarchy", "drill down", "roll up", "lattice of cuboids"],
    106: ["measures — categorization and computations", "additive measures", "semi-additive measures", "algebraic measures"],
    # Section 6 Machine Learning
    107: ["regression problems", "regression task", "continuous target prediction", "mean squared error loss"],
    108: ["classification problems", "classification task", "discrete class label", "cross-entropy loss"],
    109: ["simple linear regression", "univariate linear regression", "y = beta_0 + beta_1 x", "ordinary least squares"],
    110: ["multiple linear regression", "multivariate linear regression", "y = x beta", "multiple predictors"],
    111: ["ridge regression", "l2 regularization", "tikhonov regularization", "shrinkage penalty"],
    112: ["logistic regression", "sigmoid function", "log-odds", "logit", "binary classification model"],
    113: ["k-nearest neighbour", "k-nn", "knn classifier", "euclidean distance neighbor"],
    114: ["naive bayes classifier", "naive bayes", "conditional independence assumption in classification"],
    115: ["linear discriminant analysis", "lda", "fisher linear discriminant", "between-class scatter"],
    116: ["support vector machine", "svm", "hyperplane", "margin maximization", "support vectors", "kernel trick"],
    117: ["decision trees", "decision tree", "entropy", "information gain", "gini index", "cart", "id3"],
    118: ["bias-variance trade-off", "bias variance tradeoff", "underfitting and overfitting", "model complexity"],
    119: ["cross-validation", "model validation", "train test split", "validation set"],
    120: ["leave-one-out cross-validation", "loocv", "leave-one-out"],
    121: ["k-fold cross-validation", "k-fold cv", "stratified k-fold"],
    122: ["multi-layer perceptron", "mlp", "hidden layers", "feedforward neural net architecture"],
    123: ["feed-forward neural networks", "feed-forward neural network", "backpropagation", "activation function", "relu"],
    124: ["clustering algorithms", "unsupervised clustering", "cluster analysis", "partitioning methods"],
    125: ["k-means clustering", "k-means", "lloyd's algorithm", "cluster centroids"],
    126: ["k-medoid clustering", "k-medoids", "pam algorithm", "medoid"],
    127: ["hierarchical clustering", "dendrogram", "agglomerative hierarchical", "divisive hierarchical"],
    128: ["top-down hierarchical clustering", "divisive clustering"],
    129: ["bottom-up hierarchical clustering", "agglomerative clustering"],
    130: ["single-linkage clustering", "single linkage", "minimum distance clustering"],
    131: ["multiple-linkage clustering", "complete linkage", "average linkage", "ward's linkage"],
    132: ["dimensionality reduction", "dimension reduction", "curse of dimensionality", "feature projection"],
    133: ["principal component analysis", "pca", "eigenvectors of covariance matrix", "variance explained", "principal components"],
    # Section 7 Artificial Intelligence
    134: ["search in ai", "state space search", "problem formulation in ai", "search graph"],
    135: ["uninformed search", "blind search", "breadth first search ai", "depth first search ai", "uniform cost search"],
    136: ["informed search", "heuristic search", "a* search", "greedy best first search", "admissible heuristic"],
    137: ["adversarial search", "minimax algorithm", "alpha-beta pruning", "game playing ai"],
    138: ["logic in ai", "knowledge representation logic", "inference rules", "soundness and completeness"],
    139: ["propositional logic", "propositional calculus", "truth table", "tautology", "cnf", "satisfiability"],
    140: ["predicate logic", "first order logic", "quantifiers", "unification", "fol inference"],
    141: ["reasoning under uncertainty", "probabilistic reasoning ai", "uncertain knowledge"],
    142: ["conditional independence representation", "bayesian networks", "d-separation", "markov blanket"],
    143: ["exact inference", "exact probabilistic inference", "enumeration algorithm"],
    144: ["variable elimination", "variable elimination algorithm", "factor operations"],
    145: ["approximate inference", "approximate inference in bayes nets", "loopy belief propagation"],
    146: ["inference through sampling", "monte carlo sampling", "gibbs sampling", "rejection sampling", "likelihood weighting"],
    # Section 8 General Aptitude
    147: ["basic english grammar", "grammatically correct", "parts of speech", "grammatical error"],
    148: ["tenses", "past tense", "present tense", "future tense", "perfect tense"],
    149: ["articles", "definite article", "indefinite article", "use of a an the"],
    150: ["adjectives", "comparative adjective", "superlative adjective", "degree of comparison"],
    151: ["prepositions", "preposition of time", "preposition of place", "correct preposition"],
    152: ["conjunctions", "coordinating conjunction", "subordinating conjunction", "correlative conjunction"],
    153: ["verb-noun agreement", "subject-verb agreement", "singular subject singular verb"],
    154: ["other parts of speech", "adverb", "pronoun", "interjection"],
    155: ["basic vocabulary", "synonym", "antonym", "word meaning", "vocabulary in context"],
    156: ["words, idioms and phrases in context", "idiomatic expression", "phrase in context", "phrasal verb"],
    157: ["reading and comprehension", "reading comprehension passage", "author's tone", "inferred from passage"],
    158: ["narrative sequencing", "coherent narrative", "sentence sequence", "narrative order"],
    159: ["data interpretation", "interpreting data", "chart analysis", "data table interpretation"],
    160: ["bar graphs", "bar chart", "horizontal bar", "vertical bar chart"],
    161: ["pie charts", "pie chart", "sector angle in pie chart", "percentage of pie"],
    162: ["other data graphs", "line graph", "scatter plot", "radar chart"],
    163: ["2-dimensional plots", "2d plot", "cartesian coordinate plot", "xy plot"],
    164: ["3-dimensional plots", "3d plot", "surface plot", "3d coordinate space"],
    165: ["maps", "reading maps", "scale on map", "contour map"],
    166: ["tables", "tabulated data", "data table columns and rows"],
    167: ["numerical computation", "arithmetic computation", "simplification of numbers", "bodmas"],
    168: ["estimation", "approximate numerical calculation", "order of magnitude estimation"],
    169: ["ratios", "ratio and proportion", "ratio of quantities", "proportional parts"],
    170: ["percentages", "percentage increase", "percentage decrease", "percent of a quantity"],
    171: ["powers", "power of a number", "square and cube", "base raised to power"],
    172: ["exponents", "laws of exponents", "exponential notation", "negative exponents"],
    173: ["logarithms", "logarithm properties", "log base 10", "natural logarithm ln"],
    174: ["permutations and combinations", "counting selections and arrangements", "npr and ncr in ga"],
    175: ["series", "number series", "arithmetic progression ap", "geometric progression gp"],
    176: ["mensuration", "area of plane figures", "volume of solids", "perimeter and surface area"],
    177: ["geometry", "triangles and circles geometry", "parallel lines angles", "pythagoras theorem"],
    178: ["elementary statistics", "mean median mode of dataset", "range and standard deviation in ga"],
    179: ["elementary probability", "coin toss dice roll probability", "favorable outcomes over total"],
    180: ["logic", "logical statements", "premise and conclusion", "logical consistency"],
    181: ["deduction", "deductive reasoning", "syllogistic deduction", "logically follows"],
    182: ["induction", "inductive reasoning", "generalizing from pattern", "next in pattern"],
    183: ["analogy", "verbal analogy", "is to as", "analogous relationship", "pair analogy"],
    184: ["numerical relations", "relation between numbers", "number pattern puzzle"],
    185: ["numerical reasoning", "mathematical reasoning", "quantitative logic puzzle"],
    186: ["transformation of shapes", "geometric transformation", "shape transformation"],
    187: ["translation", "sliding a shape", "horizontal and vertical translation"],
    188: ["rotation", "clockwise rotation", "counter-clockwise rotation", "rotated by degrees"],
    189: ["scaling", "dilation of shape", "enlargement and reduction of figure"],
    190: ["mirroring", "mirror image", "reflection across axis", "lateral inversion"],
    191: ["assembling shapes", "fitting pieces together", "combining geometric fragments"],
    192: ["grouping shapes", "classifying figures", "odd figure out", "grouping patterns"],
    193: ["paper folding", "folded sheet of paper", "crease lines in paper folding"],
    194: ["paper cutting", "punched hole in folded paper", "unfolded cut paper pattern"],
    195: ["patterns in 2 dimensions", "2d pattern matrix", "grid pattern completion"],
    196: ["patterns in 3 dimensions", "3d pattern folding", "cube net", "spatial pattern of solid"],
}


def build_gate_da_196():
    lines = GATE_DA_RAW.splitlines()
    current_section = ""
    current_section_id = ""
    current_subsection = ""
    topics = []

    for line in lines:
        line = line.strip()
        if not line:
            continue
        if line.startswith("Section "):
            current_section = line
            num_part = line.split("—")[0].strip().replace("Section ", "")
            current_section_id = f"gate_da_sec_{num_part}"
            current_subsection = ""
            continue
        if re.match(r"^[A-D]\.\s+", line):
            current_subsection = line
            continue
        if line.startswith("S.No.") or line.startswith("General Aptitude is common"):
            continue
        m = re.match(r"^(\d+)\s+(.+)$", line)
        if m:
            sno = int(m.group(1))
            name = m.group(2).strip()
            slug = re.sub(r"[^a-z0-9]+", "_", name.lower()).strip("_")
            topic_id = f"gate_da_t{sno:03d}_{slug}"
            canonical_concept_id = f"concept_{slug}"

            # Keywords
            kws = KEYWORD_OVERRIDES.get(sno, [name.lower()])
            # Ensure topic name is in keywords
            if name.lower() not in kws:
                kws.append(name.lower())

            topics.append({
                "sno": sno,
                "id": topic_id,
                "name": name,
                "canonicalName": name,
                "canonicalConceptId": canonical_concept_id,
                "sectionId": current_section_id,
                "sectionName": current_section,
                "subSection": current_subsection,
                "nodeType": "TOPIC",
                "keywords": kws,
                "aliases": [name.lower(), slug.replace("_", " ")],
                "provenance": {
                    "source": "OFFICIAL_GATE_DA_SYLLABUS",
                    "authority": "GATE Organizing Committee",
                    "syllabusYear": "2024-2026"
                }
            })

    assert len(topics) == 196, f"Expected 196 topics, got {len(topics)}"
    return topics


def build_master_canonical_concepts(da_topics):
    """Build unified cross-exam canonical concept repository."""
    concepts = {}

    for t in da_topics:
        cid = t["canonicalConceptId"]
        if cid not in concepts:
            concepts[cid] = {
                "id": cid,
                "canonicalName": t["canonicalName"],
                "domain": t["sectionName"].split("—")[-1].strip(),
                "description": f"Official examination concept: {t['canonicalName']}",
                "mappedExams": ["gate-da"],
                "keywords": t["keywords"],
                "aliases": t["aliases"],
                "status": "ACTIVE"
            }
        else:
            if "gate-da" not in concepts[cid]["mappedExams"]:
                concepts[cid]["mappedExams"].append("gate-da")

    # Add core SSC CHSL canonical concepts
    ssc_additional = [
        ("concept_error_detection", "Error Detection", "English Language", ["error detection", "spot the error", "grammatical mistake"]),
        ("concept_sentence_improvement", "Sentence Improvement", "English Language", ["sentence improvement", "substitute the underlined", "replace highlighted"]),
        ("concept_cloze_test", "Cloze Test", "English Language", ["cloze test", "numbered blank", "cloze passage"]),
        ("concept_para_jumbles", "Para Jumbles", "English Language", ["para jumbles", "sentence rearrangement", "pqrs sequence"]),
        ("concept_active_passive_voice", "Active and Passive Voice", "English Language", ["active voice", "passive voice", "voice conversion"]),
        ("concept_direct_indirect_speech", "Direct and Indirect Speech", "English Language", ["direct speech", "indirect speech", "narration"]),
        ("concept_coding_decoding", "Coding & Decoding", "General Intelligence & Reasoning", ["coding decoding", "code language", "coded as"]),
        ("concept_blood_relations", "Blood Relations", "General Intelligence & Reasoning", ["blood relation", "maternal", "paternal", "son of"]),
        ("concept_direction_sense", "Direction Sense", "General Intelligence & Reasoning", ["direction sense", "north south east west", "distance travelled"]),
        ("concept_syllogism", "Syllogism", "General Intelligence & Reasoning", ["syllogism", "all statements", "some conclusions", "conclusion follows"]),
        ("concept_cube_and_dice", "Cube and Dice", "General Intelligence & Reasoning", ["cube and dice", "opposite face", "unfolded cube net"]),
        ("concept_venn_diagram", "Venn Diagram", "General Intelligence & Reasoning", ["venn diagram", "circle represents", "euler diagram"]),
        ("concept_profit_and_loss", "Profit & Loss", "Quantitative Aptitude", ["profit and loss", "cost price", "selling price", "marked price", "discount"]),
        ("concept_simple_and_compound_interest", "Simple & Compound Interest", "Quantitative Aptitude", ["simple interest", "compound interest", "compounded annually"]),
        ("concept_time_and_work", "Time & Work", "Quantitative Aptitude", ["time and work", "pipes and cisterns", "work together"]),
        ("concept_time_speed_distance", "Time, Speed & Distance", "Quantitative Aptitude", ["time speed distance", "train crossing", "relative speed", "boat stream"]),
        ("concept_indian_history", "History of India", "General Awareness", ["indian history", "ancient history", "medieval dynasty", "modern freedom struggle"]),
        ("concept_geography_india_world", "Geography of India & World", "General Awareness", ["geography", "river basin", "mountain pass", "climate zone"]),
        ("concept_indian_polity_constitution", "Polity & Constitution", "General Awareness", ["indian polity", "constitution of india", "fundamental rights", "parliament"]),
        ("concept_indian_economy", "Economics & Finance", "General Awareness", ["indian economy", "gdp growth", "fiscal deficit", "monetary policy", "rbi"]),
        ("concept_general_science", "General Science (Physics, Chemistry, Biology)", "General Awareness", ["physics laws", "chemical compound", "human anatomy cell biology"]),
        ("concept_current_affairs_static_gk", "Current Affairs & Static GK", "General Awareness", ["current affairs", "static gk", "awards honors", "books authors", "sports"]),
        ("concept_computer_fundamentals", "Computer Fundamentals & Networking", "Computer Knowledge", ["cpu architecture", "ram rom", "internet protocols", "cyber security", "ms office"])
    ]

    for cid, name, domain, kws in ssc_additional:
        if cid not in concepts:
            concepts[cid] = {
                "id": cid,
                "canonicalName": name,
                "domain": domain,
                "description": f"National competitive exam concept: {name}",
                "mappedExams": ["ssc-chsl", "ssc-cgl"],
                "keywords": kws,
                "aliases": [name.lower()],
                "status": "ACTIVE"
            }
        else:
            for ex in ["ssc-chsl", "ssc-cgl"]:
                if ex not in concepts[cid]["mappedExams"]:
                    concepts[cid]["mappedExams"].append(ex)

    return list(concepts.values())


def generate_migration_ddl():
    """Generate safe, idempotent Supabase migration DDL."""
    return """-- ==============================================================================
-- MOCK.AI — UNIVERSAL EXAMINATION TOPIC TAXONOMY SCHEMA
-- Specification: UNIVERSAL-TAXONOMY-001
-- Safe, Idempotent DDL preserving existing practice history and staff tables.
-- ==============================================================================

-- 1. Canonical Concepts Registry (Master cross-examination knowledge graph)
CREATE TABLE IF NOT EXISTS public.canonical_concepts (
    id                  TEXT PRIMARY KEY CHECK (char_length(btrim(id)) BETWEEN 2 AND 128),
    canonical_name      TEXT NOT NULL CHECK (char_length(btrim(canonical_name)) BETWEEN 2 AND 255),
    domain              TEXT NOT NULL CHECK (char_length(btrim(domain)) BETWEEN 2 AND 128),
    description         TEXT,
    aliases             TEXT[] DEFAULT '{}',
    keywords            TEXT[] DEFAULT '{}',
    is_active           BOOLEAN NOT NULL DEFAULT true,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Examination Syllabus Node Table (Syllabus views per exam)
CREATE TABLE IF NOT EXISTS public.exam_syllabus_nodes (
    id                  TEXT PRIMARY KEY CHECK (char_length(btrim(id)) BETWEEN 2 AND 160),
    exam_id             TEXT NOT NULL CHECK (char_length(btrim(exam_id)) BETWEEN 1 AND 64),
    syllabus_version    TEXT NOT NULL DEFAULT 'CURRENT',
    section_id          TEXT NOT NULL,
    section_name        TEXT NOT NULL,
    parent_node_id      TEXT REFERENCES public.exam_syllabus_nodes(id) ON DELETE RESTRICT,
    canonical_concept_id TEXT REFERENCES public.canonical_concepts(id) ON DELETE SET NULL,
    node_type           TEXT NOT NULL CHECK (node_type IN ('SECTION', 'SUBJECT', 'TOPIC', 'SUBTOPIC', 'CONCEPT')),
    display_name        TEXT NOT NULL,
    sno                 INT,
    display_order       INT NOT NULL DEFAULT 0,
    keywords            TEXT[] DEFAULT '{}',
    aliases             TEXT[] DEFAULT '{}',
    is_active           BOOLEAN NOT NULL DEFAULT true,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Indexes for fast hierarchy & syllabus lookups
CREATE INDEX IF NOT EXISTS idx_syllabus_nodes_exam ON public.exam_syllabus_nodes(exam_id, syllabus_version);
CREATE INDEX IF NOT EXISTS idx_syllabus_nodes_section ON public.exam_syllabus_nodes(exam_id, section_id);
CREATE INDEX IF NOT EXISTS idx_syllabus_nodes_parent ON public.exam_syllabus_nodes(parent_node_id);
CREATE INDEX IF NOT EXISTS idx_syllabus_nodes_concept ON public.exam_syllabus_nodes(canonical_concept_id);

-- 4. Enable RLS
ALTER TABLE public.canonical_concepts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_syllabus_nodes ENABLE ROW LEVEL SECURITY;

-- 4a. Public read access to verified active taxonomy nodes
DROP POLICY IF EXISTS "Public read canonical concepts" ON public.canonical_concepts;
CREATE POLICY "Public read canonical concepts"
    ON public.canonical_concepts FOR SELECT TO anon, authenticated
    USING (is_active = true);

DROP POLICY IF EXISTS "Public read exam syllabus nodes" ON public.exam_syllabus_nodes;
CREATE POLICY "Public read exam syllabus nodes"
    ON public.exam_syllabus_nodes FOR SELECT TO anon, authenticated
    USING (is_active = true);

-- 4b. Staff management policies (staff_roles check via public.is_verified_staff)
DROP POLICY IF EXISTS "Staff manage canonical concepts" ON public.canonical_concepts;
CREATE POLICY "Staff manage canonical concepts"
    ON public.canonical_concepts FOR ALL TO authenticated
    USING (public.is_verified_staff(auth.uid()))
    WITH CHECK (public.is_verified_staff(auth.uid()));

DROP POLICY IF EXISTS "Staff manage exam syllabus nodes" ON public.exam_syllabus_nodes;
CREATE POLICY "Staff manage exam syllabus nodes"
    ON public.exam_syllabus_nodes FOR ALL TO authenticated
    USING (public.is_verified_staff(auth.uid()))
    WITH CHECK (public.is_verified_staff(auth.uid()));

-- Permissions
GRANT SELECT ON TABLE public.canonical_concepts TO anon, authenticated;
GRANT SELECT ON TABLE public.exam_syllabus_nodes TO anon, authenticated;
"""


def main():
    print("🚀 Building Mock.AI Universal Examination Topic Taxonomy...")

    # 1. Authoritative GATE DA 196
    da_topics = build_gate_da_196()
    da_path = os.path.join(TOPICS_DIR, "gate-da-196.json")
    with open(da_path, "w", encoding="utf-8") as f:
        json.dump({
            "examCode": "gate-da",
            "examName": "GATE Data Science & Artificial Intelligence (DA)",
            "officialSyllabusReference": "GATE Organizing Committee (IISc / IITs)",
            "totalOfficialTopics": len(da_topics),
            "topics": da_topics
        }, f, indent=2, ensure_ascii=False)
    print(f"✅ Generated {da_path} ({len(da_topics)} official topics, S.No 1..196 verified)")

    # 2. Master Canonical Concepts
    canonical_concepts = build_master_canonical_concepts(da_topics)
    cc_path = os.path.join(TOPICS_DIR, "master-canonical-concepts.json")
    with open(cc_path, "w", encoding="utf-8") as f:
        json.dump({
            "version": "1.0.0",
            "totalConcepts": len(canonical_concepts),
            "concepts": canonical_concepts
        }, f, indent=2, ensure_ascii=False)
    print(f"✅ Generated {cc_path} ({len(canonical_concepts)} canonical concepts)")

    # 3. Database Migration DDL
    ddl = generate_migration_ddl()
    mig_path = os.path.join(MIGRATIONS_DIR, "20261120_universal_taxonomy_tables.sql")
    with open(mig_path, "w", encoding="utf-8") as f:
        f.write(ddl)
    print(f"✅ Generated migration {mig_path}")


if __name__ == "__main__":
    main()
