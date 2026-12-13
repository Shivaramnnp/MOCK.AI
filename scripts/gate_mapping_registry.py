#!/usr/bin/env python3
"""
MOCK.AI — Universal GATE Discipline Mapping Registry & Classification Engine
=============================================================================
Provides authoritative mapping from 30 GATE examination papers to:
1. Canonical Runtime Subject IDs (Layer 2)
2. Discipline-Specific Syllabus Topic IDs (Layer 2)
3. Master Canonical Concepts (Layer 1)
4. Structured Question Topic Metadata (Layer 3)

Version: 1.0.0
Provenance: OFFICIAL_GATE_SYLLABUS_2024_2026
"""

import os
import json
import re
import unicodedata
from typing import Dict, List, Tuple, Optional, Any

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
TOPICS_DIR = os.path.join(REPO_ROOT, "web", "src", "data", "topics")

# ── 1. ALL 30 DISCIPLINE METADATA ─────────────────────────────────────────────
DISCIPLINE_METADATA: Dict[str, Dict[str, str]] = {
    'ae': {'code': 'ae', 'name': 'Aerospace Engineering', 'subjectId': 'aerospace_engineering'},
    'ag': {'code': 'ag', 'name': 'Agricultural Engineering', 'subjectId': 'agricultural_engineering'},
    'ar': {'code': 'ar', 'name': 'Architecture and Planning', 'subjectId': 'architecture_planning'},
    'bm': {'code': 'bm', 'name': 'Biomedical Engineering', 'subjectId': 'biomedical_engineering'},
    'bt': {'code': 'bt', 'name': 'Biotechnology', 'subjectId': 'biotechnology'},
    'ce': {'code': 'ce', 'name': 'Civil Engineering', 'subjectId': 'civil_engineering'},
    'ch': {'code': 'ch', 'name': 'Chemical Engineering', 'subjectId': 'chemical_engineering'},
    'cs': {'code': 'cs', 'name': 'Computer Science & Information Technology', 'subjectId': 'computer_science'},
    'cy': {'code': 'cy', 'name': 'Chemistry', 'subjectId': 'chemistry'},
    'da': {'code': 'da', 'name': 'Data Science & Artificial Intelligence', 'subjectId': 'data_science_ai'},
    'ec': {'code': 'ec', 'name': 'Electronics & Communication Engineering', 'subjectId': 'electronics_communication'},
    'ee': {'code': 'ee', 'name': 'Electrical Engineering', 'subjectId': 'electrical_engineering'},
    'es': {'code': 'es', 'name': 'Environmental Science & Engineering', 'subjectId': 'environmental_science'},
    'ey': {'code': 'ey', 'name': 'Ecology and Evolution', 'subjectId': 'ecology_evolution'},
    'ge': {'code': 'ge', 'name': 'Geomatics Engineering', 'subjectId': 'geomatics_engineering'},
    'gg': {'code': 'gg', 'name': 'Geology and Geophysics', 'subjectId': 'geology_geophysics'},
    'in': {'code': 'in', 'name': 'Instrumentation Engineering', 'subjectId': 'instrumentation_engineering'},
    'ma': {'code': 'ma', 'name': 'Mathematics', 'subjectId': 'mathematics'},
    'me': {'code': 'me', 'name': 'Mechanical Engineering', 'subjectId': 'mechanical_engineering'},
    'mn': {'code': 'mn', 'name': 'Mining Engineering', 'subjectId': 'mining_engineering'},
    'mt': {'code': 'mt', 'name': 'Metallurgical Engineering', 'subjectId': 'metallurgical_engineering'},
    'nm': {'code': 'nm', 'name': 'Naval Architecture and Marine Engineering', 'subjectId': 'naval_architecture'},
    'pe': {'code': 'pe', 'name': 'Petroleum Engineering', 'subjectId': 'petroleum_engineering'},
    'ph': {'code': 'ph', 'name': 'Physics', 'subjectId': 'physics'},
    'pi': {'code': 'pi', 'name': 'Production and Industrial Engineering', 'subjectId': 'production_industrial'},
    'st': {'code': 'st', 'name': 'Statistics', 'subjectId': 'statistics'},
    'tf': {'code': 'tf', 'name': 'Textile Engineering and Fibre Science', 'subjectId': 'textile_engineering'},
    'xe': {'code': 'xe', 'name': 'Engineering Sciences', 'subjectId': 'engineering_sciences'},
    'xh': {'code': 'xh', 'name': 'Humanities and Social Sciences', 'subjectId': 'humanities_social_sciences'},
    'xl': {'code': 'xl', 'name': 'Life Sciences', 'subjectId': 'life_sciences'},
}

# ── 2. LOAD SYLLABUS DATASETS ────────────────────────────────────────────────
with open(os.path.join(TOPICS_DIR, "gate-subjects-topics.json")) as f:
    GATE_SUBJECTS_JSON = json.load(f)["subjects"]

with open(os.path.join(TOPICS_DIR, "gate-da-196.json")) as f:
    GATE_DA_196 = json.load(f)["topics"]

with open(os.path.join(TOPICS_DIR, "master-canonical-concepts.json")) as f:
    CANONICAL_CONCEPTS = json.load(f)["concepts"]

# ── 3. CANONICAL CONCEPT MATCHER DEFINITIONS (29 NEW CONCEPTS) ────────────────
CANONICAL_CONCEPT_PATTERNS: List[Tuple[str, re.Pattern]] = [
    # Operating Systems
    ('concept_cpu_scheduling', re.compile(r'\b(round[- ]robin|shortest job first|sjf\b|fcfs\b|priority scheduling|cpu scheduling|turnaround time|waiting time|preemptive scheduling|context switch)\b', re.I)),
    ('concept_process_synchronization', re.compile(r'\b(semaphore|mutex|critical section|peterson|race condition|counting semaphore|binary semaphore|test_and_set|producer[- ]consumer|dining philosophers)\b', re.I)),
    ('concept_deadlocks', re.compile(r'\b(deadlock|banker\'?s algorithm|resource allocation graph|circular wait|safe state|deadlock detection|deadlock avoidance|deadlock prevention)\b', re.I)),
    ('concept_virtual_memory', re.compile(r'\b(virtual memory|page fault|demand paging|page replacement|least recently used|lru\b|fifo page|tlb\b|translation lookaside|page table|inverted page table|thrashing|working set)\b', re.I)),
    ('concept_file_systems', re.compile(r'\b(file system|inode|disk scheduling|sstf\b|c-scan|scan disk|elevator algorithm|contiguous allocation|indexed allocation|fat32|ext4)\b', re.I)),
    
    # Computer Networks
    ('concept_osi_tcp_ip', re.compile(r'\b(osi model|osi reference|tcp/ip protocol|transport layer|network layer|data link layer|physical layer|session layer|presentation layer|application layer)\b', re.I)),
    ('concept_ip_addressing', re.compile(r'\b(ip address|subnet mask|subnetting|cidr\b|classless inter-domain|ipv4|ipv6|routing table|distance vector|link state|dijkstra routing|ospf\b|bgp\b|rip protocol)\b', re.I)),
    ('concept_flow_congestion_control', re.compile(r'\b(flow control|congestion control|sliding window|stop[- ]and[- ]wait|go[- ]back[- ]n|selective repeat|slow start|congestion window|additive increase|tcp tahoe|tcp reno)\b', re.I)),
    ('concept_network_security', re.compile(r'\b(cryptography|rsa algorithm|public key|private key|symmetric key|diffie[- ]hellman|digital signature|hash function|sha-256|firewall|ssl/tls|ipsec)\b', re.I)),
    
    # Theory of Computation
    ('concept_regular_languages', re.compile(r'\b(regular language|deterministic finite|nondeterministic finite|dfa\b|nfa\b|regular expression|pumping lemma for regular|myhill[- ]nerode|minimal dfa|state minimization)\b', re.I)),
    ('concept_context_free_languages', re.compile(r'\b(context[- ]free (?:grammar|language)|cfg\b|cfl\b|pushdown automat|pda\b|chomsky normal form|cnf\b|greibach normal form|pumping lemma for context|ambiguous grammar)\b', re.I)),
    ('concept_turing_machines', re.compile(r'\b(turing machine|undecidab\w*|halting problem|recursively enumerable|decidable language|rice\'?s theorem|post correspondence|pcp\b|universal turing)\b', re.I)),
    
    # Compiler Design
    ('concept_lexical_analysis', re.compile(r'\b(lexical analy\w*|lexer\b|lexeme|token\b|lexical error|flex\b|input buffering|transition diagram)\b', re.I)),
    ('concept_parsing_techniques', re.compile(r'\b(parsing|parser\b|ll\(1\)|lr\(0\)|slr\(1\)|clr\(1\)|lalr\(1\)|shift[- ]reduce|operator precedence|top[- ]down pars|bottom[- ]up pars|first and follow)\b', re.I)),
    ('concept_intermediate_code', re.compile(r'\b(intermediate code|three[- ]address code|quadruple|triple|syntax[- ]directed translation|sdt\b|s[- ]attributed|l[- ]attributed|dag for expressions|code generation)\b', re.I)),
    
    # Computer Architecture & Digital Logic
    ('concept_instruction_pipelining', re.compile(r'\b(instruction pipeline|pipeline hazard|branch prediction|hazard handling|structural hazard|data hazard|control hazard|instruction throughput|clock cycles per instruction|cpi\b)\b', re.I)),
    ('concept_cache_memory', re.compile(r'\b(cache memory|cache hit|cache miss|direct[- ]mapped cache|set[- ]associative cache|fully associative|miss penalty|hit latency|write[- ]through|write[- ]back|dirty bit)\b', re.I)),
    ('concept_boolean_algebra', re.compile(r'\b(boolean algebra|karnaugh map|k[- ]map|logic minimization|boolean function|sum of products|sop\b|product of sums|pos\b|de morgan)\b', re.I)),
    ('concept_combinational_circuits', re.compile(r'\b(combinational (?:logic|circuit)|multiplexer|mux\b|demultiplexer|demux\b|decoder\b|encoder\b|priority encoder|half adder|full adder|ripple carry adder)\b', re.I)),
    ('concept_sequential_circuits', re.compile(r'\b(sequential (?:logic|circuit)|flip[- ]flop|latch\b|jk flip[- ]flop|d flip[- ]flop|t flip[- ]flop|master[- ]slave|synchronous counter|ripple counter|state transition)\b', re.I)),
    
    # Core Engineering
    ('concept_fluid_mechanics_core', re.compile(r'\b(navier[- ]stokes|bernoulli(?:\'s)? equation|reynolds number|laminar flow|turbulent flow|boundary layer|stream function|velocity potential|continuity equation|euler equation)\b', re.I)),
    ('concept_thermodynamics_core', re.compile(r'\b(first law of thermo|second law of thermo|carnot (?:cycle|engine)|entropy\b|enthalpy\b|rankine cycle|brayton cycle|otto cycle|diesel cycle|heat exchanger|gibbs free energy)\b', re.I)),
    ('concept_strength_of_materials_core', re.compile(r'\b(strength of materials|mohr\'?s circle|principal stress|shear stress|bending moment|shear force diagram|deflection of beams|torsion of shafts|euler buckling|stress strain curve)\b', re.I)),
    ('concept_electric_circuits_core', re.compile(r'\b(thevenin|norton(?:\'s)? theorem|superposition theorem|kirchhoff|kcl\b|kvl\b|transient response|rlc circuit|phasor\b|maximum power transfer|two[- ]port network)\b', re.I)),
    ('concept_signals_and_systems_core', re.compile(r'\b(fourier transform|laplace transform|z[- ]transform|linear time[- ]invariant|lti system|convolution integral|impulse response|frequency response|nyquist rate|sampling theorem)\b', re.I)),
    
    # Civil Services / General Studies
    ('concept_indian_constitution_polity', re.compile(r'\b(indian constitution|fundamental rights|directive principles|preamble of india|president of india|supreme court of india|parliament of india|lok sabha|rajya sabha|article \d+ of the constitution)\b', re.I)),
    ('concept_indian_national_movement_history', re.compile(r'\b(indian national movement|freedom struggle|non[- ]cooperation movement|civil disobedience|quit india|mahatma gandhi|indian national congress|swadeshi movement|subhas chandra bose)\b', re.I)),
    ('concept_physical_geography_climatology', re.compile(r'\b(physical geography|climatology|monsoon in india|tropical cyclone|atmospheric pressure|troposphere|stratosphere|ocean current|plate tectonics|geomorphology)\b', re.I)),
    ('concept_macroeconomics_policy', re.compile(r'\b(macroeconomics|gross domestic product|gdp\b|inflation rate|fiscal policy|monetary policy|reserve bank of india|rbi repo rate|fiscal deficit|balance of payments|gst council)\b', re.I)),
]

def resolve_canonical_concept(text: str) -> Optional[str]:
    """Return matching canonical concept ID if high confidence match found in text."""
    for concept_id, pattern in CANONICAL_CONCEPT_PATTERNS:
        if pattern.search(text):
            return concept_id
    return None

# ── 4. GENERAL APTITUDE TOPIC CLASSIFIER (Q1–Q10 IN ALL GATE PAPERS) ──────────
GA_TOPIC_PATTERNS = [
    ('verbal_aptitude', 'Verbal Aptitude', re.compile(r'\b(grammar|vocabulary|synonym|antonym|spelling|preposition|idiom|phrase|coherent narrative|sentence sequence|fill in the blank|grammatically correct|inferred from the passage|according to the passage|underlined word|meaning of the phrase)\b', re.I)),
    ('quantitative_aptitude', 'Quantitative Aptitude', re.compile(r'\b(percentage|ratio|proportion|data interpretation|pie chart|bar chart|logarithm|speed and distance|time and work|profit and loss|simple interest|compound interest|arithmetic progression|geometric progression|mensuration|prime numbers)\b', re.I)),
    ('analytical_spatial', 'Analytical & Spatial Aptitude', re.compile(r'\b(syllogism|deduction|induction|analogy|numerical reasoning|logical reasoning|paper folding|mirror image|reflection|rotation of shapes|cube folding|spatial aptitude|pattern in 2d|pattern in 3d|transformation of shapes)\b', re.I)),
]

def classify_gate_general_aptitude(text: str) -> Tuple[str, str, float]:
    """Classify Q1-Q10 General Aptitude questions deterministically."""
    for topic_id, topic_name, pattern in GA_TOPIC_PATTERNS:
        if pattern.search(text):
            return topic_id, topic_name, 0.88
    # Default fallback within General Aptitude
    return 'verbal_aptitude', 'Verbal Aptitude', 0.70

# ── 5. DISCIPLINE TECHNICAL CLASSIFIER ─────────────────────────────────────────

def classify_gate_question_content(
    stem: str,
    options: List[str],
    discipline_code: str,
    paper_section: str,
    question_num: int
) -> Dict[str, Any]:
    """
    Classify a GATE question into the correct Layer 2 subject & topic,
    and optionally Layer 1 canonical concept.
    """
    clean_stem = (stem or '').strip()
    if not clean_stem:
        return {
            'primaryTopicId': 'uncategorized',
            'primaryTopicName': 'Uncategorized',
            'secondaryTopicIds': [],
            'secondaryTopicNames': [],
            'subtopicId': None,
            'subtopicName': None,
            'canonicalConceptId': None,
            'classificationStatus': 'UNCLASSIFIED',
            'classificationSource': 'RULE_BASED',
            'confidence': 0.0,
            'reviewNotes': 'EMPTY_OR_WHITESPACE_STEM',
        }

    full_text = unicodedata.normalize('NFKD', clean_stem + ' ' + ' '.join(options))
    disc = discipline_code.lower()
    disc_meta = DISCIPLINE_METADATA.get(disc, {'code': disc, 'name': disc.upper(), 'subjectId': f'{disc}_core'})
    subject_id = disc_meta['subjectId']
    subject_name = disc_meta['name']

    # 1. Check if General Aptitude (Q1-Q10 in GATE)
    is_ga = (1 <= question_num <= 10) or ('general aptitude' in paper_section.lower()) or (paper_section.lower() == 'ga')
    if is_ga:
        top_id, top_name, conf = classify_gate_general_aptitude(full_text)
        return {
            'primaryTopicId': top_id,
            'primaryTopicName': top_name,
            'secondaryTopicIds': [],
            'secondaryTopicNames': [],
            'subtopicId': None,
            'subtopicName': None,
            'canonicalConceptId': None,
            'classificationStatus': 'PROVISIONAL_RULE' if conf >= 0.80 else 'REVIEW_REQUIRED',
            'classificationSource': 'RULE_BASED',
            'confidence': conf,
            'reviewNotes': 'Automated classification: GATE General Aptitude syllabus',
        }

    # 2. Check if Engineering Mathematics section within an engineering paper
    is_eng_math = ('engineering mathematics' in paper_section.lower()) or ('math' in paper_section.lower() and disc not in ('ma', 'st'))
    if is_eng_math:
        concept_id = resolve_canonical_concept(full_text)
        math_topics = [
            ('linear_algebra', 'Linear Algebra', re.compile(r'\b(eigenvalues?|eigenvectors?|determinants?|matrix|matrices|rank|null space|vector space|system of linear equations|orthogonal matrix|symmetric matrix)\b', re.I)),
            ('calculus', 'Calculus & Vector Calculus', re.compile(r'\b(calculus|limit|continuity|derivative|integral|integration|maxima|minima|gradient|divergence|curl|taylor series|directional derivative|vector field|divergence theorem|stokes)\b', re.I)),
            ('differential_equations', 'Differential Equations', re.compile(r'\b(differential equation|ode\b|pde\b|cauchy[- ]euler|euler[- ]cauchy|initial condition|boundary condition|laplace transform|dy/dx)\b', re.I)),
            ('probability_statistics', 'Probability & Statistics', re.compile(r'\b(probability|random variable|distribution|poisson|normal distribution|binomial|exponential|variance|covariance|bayes|expectation|fair coin|fair die)\b', re.I)),
            ('discrete_mathematics', 'Discrete Mathematics', re.compile(r'\b(discrete mathematics|propositional logic|predicate|truth table|tautology|lattice|partial order|equivalence relation|graph theory|vertex|vertices|edge|planar|combinatorics|recurrence relation)\b', re.I)),
            ('numerical_methods', 'Numerical Methods', re.compile(r'\b(newton[- ]raphson|trapezoidal rule|simpson|runge[- ]kutta|euler method|bisection method|secant method|numerical integration)\b', re.I)),
        ]
        for m_id, m_name, m_pat in math_topics:
            if m_pat.search(full_text):
                return {
                    'primaryTopicId': m_id,
                    'primaryTopicName': m_name,
                    'secondaryTopicIds': [],
                    'secondaryTopicNames': [],
                    'subtopicId': None,
                    'subtopicName': None,
                    'canonicalConceptId': concept_id,
                    'classificationStatus': 'PROVISIONAL_RULE',
                    'classificationSource': 'RULE_BASED',
                    'confidence': 0.85,
                    'reviewNotes': 'Automated classification: Engineering Mathematics syllabus',
                }
        return {
            'primaryTopicId': 'linear_algebra',
            'primaryTopicName': 'Linear Algebra',
            'secondaryTopicIds': [],
            'secondaryTopicNames': [],
            'subtopicId': None,
            'subtopicName': None,
            'canonicalConceptId': concept_id,
            'classificationStatus': 'REVIEW_REQUIRED',
            'classificationSource': 'RULE_BASED',
            'confidence': 0.70,
            'reviewNotes': 'Engineering Mathematics section fallback',
        }

    # 3. GATE DA Paper: Match against Data Science & AI syllabus and the 196 reference topics
    if disc == 'da':
        concept_id = resolve_canonical_concept(full_text)
        best_topic = None
        best_score = 0
        for t in GATE_DA_196:
            score = 0
            for kw in t.get('keywords', []):
                if re.search(r'\b' + re.escape(kw) + r'\b', full_text, re.I):
                    score += 4
            if score > best_score:
                best_score = score
                best_topic = t

        sec_name = best_topic.get('sectionName', '') if best_topic else ''

        ml_subtopics = [
            ('clustering', re.compile(r'\b(clustering|k[- ]means|k[- ]medoids?|hierarchical clustering|single linkage|complete linkage|dendrogram)\b', re.I)),
            ('linear_regression', re.compile(r'\b(linear (?:least[- ]squares )?regression|ridge regression|lasso\b|mean squared error|linear regression)\b', re.I)),
            ('logistic_regression', re.compile(r'\b(logistic regression|cross[- ]entropy|sigmoid|log[- ]odds)\b', re.I)),
            ('decision_trees', re.compile(r'\b(decision trees?|random forests?|information gain|gini index|gini impurity|informationgain)\b', re.I)),
            ('svm', re.compile(r'\b(support vectors?|support vector machine|svm\b|margin of (?:the )?classifier|linearly separable)\b', re.I)),
            ('neural_networks', re.compile(r'\b(neural networks?|relu\b|activation function|perceptron|backpropagation|feed[- ]forward)\b', re.I)),
        ]
        is_ml_explicit = bool(re.search(r'\b(machine learning|two[- ]class classification|binary classification|linear classifier|naive bayes|scatter matrix|scatter matrices|between[- ]class|within[- ]class|k-means|nearest neighbor|linearly separable|informationgain)\b', full_text, re.I))

        # Check if Machine Learning (Section 6 or explicit ML match)
        if 'Machine Learning' in sec_name or is_ml_explicit:
            subtopic = None
            for s_id, s_pat in ml_subtopics:
                if s_pat.search(full_text):
                    subtopic = s_id
                    break
            if not subtopic:
                subtopic = 'linear_regression'

            subtopic_names = {
                'linear_regression': 'Linear Regression',
                'logistic_regression': 'Logistic Regression',
                'decision_trees': 'Decision Trees',
                'svm': 'Support Vector Machines',
                'clustering': 'Clustering',
                'neural_networks': 'Neural Networks & Deep Learning',
            }

            sec_ids = [best_topic['id']] if best_topic else []
            sec_names = [best_topic['name']] if best_topic else []
            conf = round(min(0.95, 0.75 + max(best_score, 8) * 0.015), 2)
            return {
                'primaryTopicId': 'machine_learning',
                'primaryTopicName': 'Machine Learning',
                'secondaryTopicIds': sec_ids,
                'secondaryTopicNames': sec_names,
                'subtopicId': subtopic,
                'subtopicName': subtopic_names.get(subtopic),
                'canonicalConceptId': concept_id or (best_topic.get('canonicalConceptId') if best_topic else None),
                'classificationStatus': 'PROVISIONAL_RULE' if conf >= 0.80 else 'REVIEW_REQUIRED',
                'classificationSource': 'RULE_BASED',
                'confidence': conf,
                'reviewNotes': f'Automated match to GATE DA Machine Learning syllabus ({subtopic_names.get(subtopic)})',
            }

        # Check other sections
        if 'Probability and Statistics' in sec_name or re.search(r'\b(probability|random variable|poisson|normal distribution|exponential|uniform distribution|bernoulli|binomial|hypothesis testing|p-value|t-test|maximum likelihood|mle\b|central limit theorem)\b', full_text, re.I):
            subtopic = 'probability_distributions'
            if re.search(r'\b(conditional expectation|expectation|variance|covariance|correlation|moment)\b', full_text, re.I):
                subtopic = 'conditional_expectation'
            elif re.search(r'\b(hypothesis testing|p-value|t-test|z-test|chi-square|maximum likelihood|mle\b|confidence interval)\b', full_text, re.I):
                subtopic = 'statistical_inference'

            return {
                'primaryTopicId': 'probability_statistics_inference',
                'primaryTopicName': 'Probability & Statistical Inference',
                'secondaryTopicIds': [best_topic['id']] if best_topic else [],
                'secondaryTopicNames': [best_topic['name']] if best_topic else [],
                'subtopicId': subtopic,
                'subtopicName': subtopic.replace('_', ' ').title(),
                'canonicalConceptId': concept_id or (best_topic.get('canonicalConceptId') if best_topic else None),
                'classificationStatus': 'PROVISIONAL_RULE' if best_score >= 8 else 'REVIEW_REQUIRED',
                'classificationSource': 'RULE_BASED',
                'confidence': round(min(0.95, 0.75 + max(best_score, 4) * 0.015), 2),
                'reviewNotes': f'Automated match to GATE DA Probability & Statistics ({best_topic["name"] if best_topic else "General"})',
            }

        if 'Linear Algebra' in sec_name or 'Calculus and Optimization' in sec_name or re.search(r'\b(matrix|matrices|gaussian elimination|determinant|eigenvalue|eigenvector|svd\b|pca\b|convex|gradient descent)\b', full_text, re.I):
            subtopic = 'matrices_linear_systems'
            if re.search(r'\b(eigenvalues?|eigenvectors?|svd\b|singular value|orthonormal)\b', full_text, re.I):
                subtopic = 'eigenvalues_decompositions'
            elif re.search(r'\b(pca\b|principal component|gradient descent|convex|loss function|optimization)\b', full_text, re.I):
                subtopic = 'pca_optimization'

            return {
                'primaryTopicId': 'linear_algebra_optimization',
                'primaryTopicName': 'Linear Algebra & Optimization',
                'secondaryTopicIds': [best_topic['id']] if best_topic else [],
                'secondaryTopicNames': [best_topic['name']] if best_topic else [],
                'subtopicId': subtopic,
                'subtopicName': subtopic.replace('_', ' ').title(),
                'canonicalConceptId': concept_id or (best_topic.get('canonicalConceptId') if best_topic else None),
                'classificationStatus': 'PROVISIONAL_RULE' if best_score >= 8 else 'REVIEW_REQUIRED',
                'classificationSource': 'RULE_BASED',
                'confidence': round(min(0.95, 0.75 + max(best_score, 4) * 0.015), 2),
                'reviewNotes': 'Automated match to GATE DA Linear Algebra & Optimization',
            }

        if 'Programming' in sec_name or re.search(r'\b(python|def |stack|queue|linked list|binary search|sorting|quicksort|mergesort|hash table|dfs\b|bfs\b|directed graph|asymptotic)\b', full_text, re.I):
            subtopic = 'data_structures'
            if re.search(r'\b(python|def |append|extend|dictionary|list comprehension)\b', full_text, re.I):
                subtopic = 'python_programming'
            elif re.search(r'\b(binary search|quicksort|mergesort|sorting|depth-first|breadth-first|complexity|o\(|dag\b|topological)\b', full_text, re.I):
                subtopic = 'algorithms_complexity'

            return {
                'primaryTopicId': 'programming_data_structures',
                'primaryTopicName': 'Programming & Data Structures',
                'secondaryTopicIds': [best_topic['id']] if best_topic else [],
                'secondaryTopicNames': [best_topic['name']] if best_topic else [],
                'subtopicId': subtopic,
                'subtopicName': subtopic.replace('_', ' ').title(),
                'canonicalConceptId': concept_id or (best_topic.get('canonicalConceptId') if best_topic else None),
                'classificationStatus': 'PROVISIONAL_RULE' if best_score >= 8 else 'REVIEW_REQUIRED',
                'classificationSource': 'RULE_BASED',
                'confidence': round(min(0.95, 0.75 + max(best_score, 4) * 0.015), 2),
                'reviewNotes': 'Automated match to GATE DA Programming & Data Structures',
            }

        if 'Database' in sec_name or re.search(r'\b(sql\b|database|relational|primary key|foreign key|functional dependenc|normalization|bcnf|3nf|data warehouse|olap)\b', full_text, re.I):
            subtopic = 'relational_algebra_sql'
            if re.search(r'\b(functional dependenc|candidate key|primary key|normalization|bcnf|3nf|lossless)\b', full_text, re.I):
                subtopic = 'normalization_integrity'
            elif re.search(r'\b(data warehouse|olap|fact table|dimension|star schema)\b', full_text, re.I):
                subtopic = 'data_warehousing_olap'

            return {
                'primaryTopicId': 'database_management',
                'primaryTopicName': 'Database Management & Warehousing',
                'secondaryTopicIds': [best_topic['id']] if best_topic else [],
                'secondaryTopicNames': [best_topic['name']] if best_topic else [],
                'subtopicId': subtopic,
                'subtopicName': subtopic.replace('_', ' ').title(),
                'canonicalConceptId': concept_id or (best_topic.get('canonicalConceptId') if best_topic else None),
                'classificationStatus': 'PROVISIONAL_RULE' if best_score >= 8 else 'REVIEW_REQUIRED',
                'classificationSource': 'RULE_BASED',
                'confidence': round(min(0.95, 0.75 + max(best_score, 4) * 0.015), 2),
                'reviewNotes': 'Automated match to GATE DA Database Management & Warehousing',
            }

        if 'Artificial Intelligence' in sec_name or re.search(r'\b(a\* search|heuristic|admissible|game tree|minimax|alpha-beta|adversarial search|bayesian network|variable elimination|propositional logic|tautology)\b', full_text, re.I):
            subtopic = 'search_algorithms'
            if re.search(r'\b(propositional|predicate logic|first-order|tautology|modus ponens)\b', full_text, re.I):
                subtopic = 'logic_reasoning'
            elif re.search(r'\b(bayesian network|conditional independence|variable elimination|gibbs sampling)\b', full_text, re.I):
                subtopic = 'bayesian_networks'

            return {
                'primaryTopicId': 'artificial_intelligence',
                'primaryTopicName': 'Artificial Intelligence',
                'secondaryTopicIds': [best_topic['id']] if best_topic else [],
                'secondaryTopicNames': [best_topic['name']] if best_topic else [],
                'subtopicId': subtopic,
                'subtopicName': subtopic.replace('_', ' ').title(),
                'canonicalConceptId': concept_id or (best_topic.get('canonicalConceptId') if best_topic else None),
                'classificationStatus': 'PROVISIONAL_RULE' if best_score >= 8 else 'REVIEW_REQUIRED',
                'classificationSource': 'RULE_BASED',
                'confidence': round(min(0.95, 0.75 + max(best_score, 4) * 0.015), 2),
                'reviewNotes': 'Automated match to GATE DA Artificial Intelligence',
            }

        # Fallback for DA
        return {
            'primaryTopicId': 'machine_learning',
            'primaryTopicName': 'Machine Learning',
            'secondaryTopicIds': [best_topic['id']] if best_topic else [],
            'secondaryTopicNames': [best_topic['name']] if best_topic else [],
            'subtopicId': 'linear_regression',
            'subtopicName': 'Linear Regression',
            'canonicalConceptId': concept_id,
            'classificationStatus': 'REVIEW_REQUIRED',
            'classificationSource': 'RULE_BASED',
            'confidence': 0.65,
            'reviewNotes': 'GATE DA general fallback',
        }

    # 4. All Other 29 Disciplines: Match against discipline-specific syllabus sections
    concept_id = resolve_canonical_concept(full_text)
    disc_data = GATE_SUBJECTS_JSON.get(disc, {})
    sections = [s for s in disc_data.get('sections', []) if 'general_aptitude' not in s['id']]

    best_sec = None
    best_sec_score = 0
    for s in sections:
        score = 0
        # Check section name match
        if paper_section and (s['name'].lower() in paper_section.lower() or paper_section.lower() in s['name'].lower()):
            score += 10
        # Check section keywords
        for kw in s.get('keywords', []):
            if re.search(r'\b' + re.escape(kw) + r'\b', full_text, re.I):
                score += 4
        if score > best_sec_score:
            best_sec_score = score
            best_sec = s

    if best_sec:
        conf = round(min(0.95, 0.75 + best_sec_score * 0.015), 2) if best_sec_score >= 8 else 0.65
        status = 'PROVISIONAL_RULE' if conf >= 0.80 else 'REVIEW_REQUIRED'

        # Check if the matched section is Engineering Mathematics
        if best_sec['id'].endswith('_engineering_mathematics') or best_sec['id'].endswith('_math'):
            m_id, m_name = None, None
            for mt_id, mt_name, mt_pat in [
                ('differential_equations', 'Differential Equations', re.compile(r'\b(differential equation|ode\b|pde\b|cauchy[- ]euler|euler[- ]cauchy|initial condition|boundary condition|laplace transform|dy/dx)\b', re.I)),
                ('calculus', 'Calculus & Vector Calculus', re.compile(r'\b(calculus|limit|continuity|derivative|integral|integration|maxima|minima|gradient|divergence|curl|taylor series|directional derivative|vector field|divergence theorem|stokes)\b', re.I)),
                ('probability_statistics', 'Probability & Statistics', re.compile(r'\b(probability|random variable|distribution|poisson|normal distribution|binomial|exponential|variance|covariance|bayes|expectation|fair coin|fair die)\b', re.I)),
                ('discrete_mathematics', 'Discrete Mathematics', re.compile(r'\b(discrete mathematics|propositional logic|predicate|truth table|tautology|lattice|partial order|equivalence relation|graph theory|vertex|vertices|edge|planar|combinatorics|recurrence relation)\b', re.I)),
                ('numerical_methods', 'Numerical Methods', re.compile(r'\b(newton[- ]raphson|trapezoidal rule|simpson|runge[- ]kutta|euler method|bisection method|secant method|numerical integration)\b', re.I)),
                ('linear_algebra', 'Linear Algebra', re.compile(r'\b(eigenvalues?|eigenvectors?|determinants?|matrix|matrices|rank|null space|vector space|system of linear equations|orthogonal matrix|symmetric matrix|characteristic equation)\b', re.I)),
            ]:
                if mt_pat.search(full_text):
                    m_id, m_name = mt_id, mt_name
                    break

            if m_id:
                m_conf = 0.85
                m_status = 'PROVISIONAL_RULE'
            else:
                m_id, m_name = 'linear_algebra', 'Linear Algebra'
                m_conf = 0.70
                m_status = 'REVIEW_REQUIRED'

            return {
                'primaryTopicId': m_id,
                'primaryTopicName': m_name,
                'secondaryTopicIds': [best_sec['id']],
                'secondaryTopicNames': [best_sec['name']],
                'subtopicId': best_sec['id'],
                'subtopicName': best_sec['name'],
                'canonicalConceptId': concept_id,
                'classificationStatus': m_status,
                'classificationSource': 'RULE_BASED',
                'confidence': m_conf,
                'reviewNotes': f'Automated match to {disc_meta["name"]} Engineering Mathematics syllabus ({m_name})',
            }

        return {
            'primaryTopicId': best_sec['id'],
            'primaryTopicName': best_sec['name'],
            'secondaryTopicIds': [],
            'secondaryTopicNames': [],
            'subtopicId': None,
            'subtopicName': None,
            'canonicalConceptId': concept_id,
            'classificationStatus': status,
            'classificationSource': 'RULE_BASED',
            'confidence': conf,
            'reviewNotes': f'Automated match to {disc_meta["name"]} official syllabus section' if best_sec_score >= 8 else f'Tentative match to {disc_meta["name"]} section',
        }

    # Default fallback to first section of discipline
    first_sec = sections[0] if sections else {'id': f'{disc}_core', 'name': f'{disc_meta["name"]} Core'}
    return {
        'primaryTopicId': first_sec['id'],
        'primaryTopicName': first_sec['name'],
        'secondaryTopicIds': [],
        'secondaryTopicNames': [],
        'subtopicId': None,
        'subtopicName': None,
        'canonicalConceptId': concept_id,
        'classificationStatus': 'REVIEW_REQUIRED',
        'classificationSource': 'RULE_BASED',
        'confidence': 0.50,
        'reviewNotes': f'Section fallback for {disc_meta["name"]}',
    }
