import { CompetitiveExam, ExamPaper, ExamSyllabus } from '../../types';
import { ECET_BRANCHES, type EcetBranchMeta } from './ecetMetadata';

export { ECET_BRANCHES, type EcetBranchMeta };

export const COMPETITIVE_EXAMS_CATALOG: CompetitiveExam[] = [
  {
    id: 'ssc-chsl',
    name: 'SSC CHSL',
    fullName: 'Combined Higher Secondary (10+2) Level Examination',
    organization: 'Staff Selection Commission (SSC)',
    category: 'SSC / Government',
    description: 'Premier national competitive examination for recruitment to Lower Division Clerk (LDC), Junior Secretariat Assistant (JSA), and Data Entry Operator (DEO) positions.',
    status: 'AVAILABLE',
    availableYears: [2025, 2024, 2023, 2022, 2021, 2020, 2019],
    paperCount: 204,
    tier: 'Tier 1 & Tier 2',
    defaultPattern: {
      durationMinutes: 60,
      totalQuestions: 100,
      totalMarks: 200,
      markingScheme: {
        marksPerCorrect: 2.0,
        negativeMarks: 0.5,
        unansweredMarks: 0.0,
      },
      sections: [
        'English Language',
        'General Intelligence & Reasoning',
        'Quantitative Aptitude',
        'General Awareness',
      ],
    },
    highlights: [
      'Official 2019 to 2025 Tier 1 (196 Papers) & Tier 2 (8 Papers)',
      'Accurate +2/-0.5 (Tier 1) & +3/-1 (Tier 2) Scoring Engines',
      'Dedicated Tier 2 Descriptive Exam Simulation (Essay & Letter Writing)',
      'Complete Diagrams, Graphs, and Visual Option Choice Figures',
    ],
    syllabus: {
      officialNoticeRef: 'SSC CHSL Official Examination Notice',
      sections: [
        {
          title: 'English Language',
          description: 'Tests candidate comprehension and fundamental command over English language.',
          topics: [
            {
              name: 'Grammar & Usage',
              subtopics: [
                'Spot the Error',
                'Fill in the Blanks',
                'Sentence Improvement',
                'Active/Passive Voice of Verbs',
                'Direct / Indirect Narration conversion',
              ],
            },
            {
              name: 'Vocabulary',
              subtopics: [
                'Synonyms & Homonyms',
                'Antonyms',
                'Spellings / Detecting misspelled words',
                'Idioms & Phrases',
                'One Word Substitution',
              ],
            },
            {
              name: 'Reading & Sentence Arrangement',
              subtopics: [
                'Shuffling of Sentence parts',
                'Shuffling of Sentences in a passage',
                'Cloze Passage',
                'Comprehension Passage',
              ],
            },
          ],
        },
        {
          title: 'General Intelligence & Reasoning',
          description: 'Both verbal and non-verbal reasoning, visual spatial skills, and logical deduction.',
          topics: [
            {
              name: 'Analogies & Classification',
              subtopics: [
                'Semantic Analogy',
                'Symbolic & Number Analogy',
                'Figural Analogy',
                'Semantic Classification',
                'Symbolic & Number Classification',
                'Figural Classification',
              ],
            },
            {
              name: 'Series & Coding',
              subtopics: [
                'Semantic Series',
                'Number Series',
                'Figural Series',
                'Coding and De-coding',
                'Numerical & Symbolic Operations',
              ],
            },
            {
              name: 'Spatial & Logical Reasoning',
              subtopics: [
                'Space Orientation & Visualization',
                'Venn Diagrams',
                'Drawing Inferences',
                'Punched hole / pattern-folding & unfolding',
                'Figural Pattern folding and completion',
                'Critical Thinking & Problem Solving',
              ],
            },
          ],
        },
        {
          title: 'Quantitative Aptitude',
          description: 'Mathematical concepts, computational efficiency, and geometric/statistical awareness.',
          topics: [
            {
              name: 'Number Systems & Arithmetic',
              subtopics: [
                'Computation of Whole Numbers, Decimals & Fractions',
                'Percentages, Ratio & Proportion, Square Roots',
                'Averages, Simple & Compound Interest',
                'Profit & Loss, Discount, Partnership Business',
                'Mixture and Alligation, Time & Distance, Time & Work',
              ],
            },
            {
              name: 'Algebra',
              subtopics: [
                'Basic algebraic identities of School Algebra',
                'Elementary Surds & Factorization',
                'Graphs of Linear Equations',
              ],
            },
            {
              name: 'Geometry & Mensuration',
              subtopics: [
                'Triangles and centres of congruence/similarity',
                'Circles, chords, tangents, and angles',
                'Quadrilaterals & Regular Polygons',
                'Right Prism, Cone, Cylinder, Sphere, Hemispheres',
              ],
            },
            {
              name: 'Trigonometry & Statistics',
              subtopics: [
                'Trigonometric ratios & Standard Identities',
                'Heights and Distances',
                'Histograms, Frequency Polygons, Bar Diagrams & Pie Charts',
              ],
            },
          ],
        },
        {
          title: 'General Awareness',
          description: 'Environment around the candidate, scientific observation, and national heritage.',
          topics: [
            {
              name: 'Static General Knowledge',
              subtopics: [
                'History and Indian Freedom Struggle',
                'Culture and Heritage',
                'Physical & Political Geography',
                'Economic Scene & Policies',
                'Indian Polity & Constitution',
              ],
            },
            {
              name: 'Current Affairs & Science',
              subtopics: [
                'National & International Events',
                'Scientific Research & Technology',
                'India and its Neighboring Countries',
                'Environmental Awareness & Sports',
              ],
            },
          ],
        },
      ],
    },
  },
  {
    id: 'ssc-cgl',
    name: 'SSC CGL',
    fullName: 'Combined Graduate Level Examination',
    organization: 'Staff Selection Commission (SSC)',
    category: 'SSC / Government',
    description: 'National level exam for recruitment into Group B and Group C Gazetted and Non-Gazetted positions in Ministries and Departments of the Government of India.',
    status: 'AVAILABLE',
    availableYears: [2025],
    paperCount: 46,
    tier: 'Tier 1 & Tier 2',
    defaultPattern: {
      durationMinutes: 60,
      totalQuestions: 100,
      totalMarks: 200,
      markingScheme: {
        marksPerCorrect: 2.0,
        negativeMarks: 0.5,
        unansweredMarks: 0.0,
      },
      sections: [
        'General Intelligence & Reasoning',
        'General Awareness',
        'Quantitative Aptitude',
        'English Comprehension',
      ],
    },
    highlights: [
      'Verified Official 2025 Tier 1 (45 Shifts: 12 Sep – 26 Sep 2025) & Tier 2 (19 Jan 2026 Paper I) Papers',
      '100% Visual & Official Green/Yellow Answer Key Audited',
      'Accurate +2/-0.5 (Tier 1) & +3/-1 (Tier 2) Scoring & Section Timing',
      'Preserved Tables, Highlighted Target Spans, Diagrams & KaTeX Equations',
    ],
    syllabus: {
      officialNoticeRef: 'SSC CGL Official Examination Notice',
      sections: [
        {
          title: 'General Intelligence & Reasoning',
          description: 'Verbal and non-verbal reasoning, analogies, series, coding-decoding, syllogism, blood relations, and visual spatial deduction.',
          topics: [
            {
              name: 'Verbal, Symbolic & Analytical Reasoning',
              subtopics: [
                'Semantic, Symbolic & Number Analogy',
                'Letter & Number Series, Odd One Out',
                'Coding-Decoding & Mathematical Operations',
                'Blood Relations, Direction Sense & Seating Arrangement',
                'Address Matching, Date & City Matching',
              ],
            },
          ],
        },
        {
          title: 'General Awareness',
          description: 'History, Polity, Geography, Economy, General Science, Art & Culture, and Current Events.',
          topics: [
            {
              name: 'Core GK & Current Affairs',
              subtopics: [
                'Indian Polity, Constitution & Legislation',
                'History, Culture, Heritage & Folk Traditions',
                'Geography, Ecology & General Science',
                'National & International Current Affairs',
              ],
            },
          ],
        },
        {
          title: 'Quantitative Aptitude',
          description: 'Computation of whole numbers, fractions, percentages, ratios, algebra, geometry, mensuration, and data interpretation.',
          topics: [
            {
              name: 'Arithmetic, Algebra & Mensuration',
              subtopics: [
                'Number Systems, Fractions & Algebraic Identities',
                'Percentages, Profit & Loss, Discount & Partnership',
                'Compound Interest, Mixtures, Time & Work, Time & Distance',
                'Mensuration (2D/3D), Coordinate Geometry & Data Interpretation Tables',
              ],
            },
          ],
        },
        {
          title: 'English Comprehension',
          description: 'Vocabulary, grammar, sentence improvement, active/passive voice, direct/indirect speech, and reading comprehension.',
          topics: [
            {
              name: 'Vocabulary, Grammar & Comprehension',
              subtopics: [
                'Synonyms, Antonyms, Spellings, Idioms & One-Word Substitution',
                'Fill in the Blanks, Error Detection & Sentence Improvement',
                'Active/Passive Voice, Direct/Indirect Speech & Para Jumbles',
                'Reading Comprehension Passages',
              ],
            },
          ],
        },
        {
          title: 'Computer Knowledge',
          description: 'Tier 2 Paper I module covering computer basics, operating systems, MS Office, networking, and cybersecurity.',
          topics: [
            {
              name: 'Hardware, Office Suite & Networks',
              subtopics: [
                'Computer Basics, CPU, Memory, I/O Ports & Storage',
                'MS Word, Excel Formulas/Filters & PowerPoint Slide Design',
                'OSI Model, TCP/IP Networking & Internet Protocols',
                'Cybersecurity, Encryption & Malware Defense',
              ],
            },
          ],
        },
      ],
    },
  },
  {
    id: 'gate',
    name: 'GATE',
    fullName: 'Graduate Aptitude Test in Engineering',
    organization: 'IISc & IITs (Joint Committee)',
    category: 'Engineering',
    description: 'High-stakes examination for admission to postgraduate engineering/technology programs (M.Tech/Ph.D.) and recruitment in premier Public Sector Undertakings (PSUs).',
    status: 'AVAILABLE',
    availableYears: [2025, 2024],
    paperCount: 76,
    tier: 'Single Stage',
    defaultPattern: {
      durationMinutes: 180,
      totalQuestions: 65,
      totalMarks: 100,
      markingScheme: {
        marksPerCorrect: 1.0, // 1 or 2 marks depending on question
        negativeMarks: 0.33,
        unansweredMarks: 0.0,
      },
      sections: [
        'General Aptitude',
        'Engineering Mathematics',
        'Core Technical Subject',
      ],
    },
    highlights: [
      '76 Official Papers across 2025 (IIT Roorkee) & 2024 (IISc Bangalore)',
      'Full Fidelity MCQ, MSQ (Multiple Select) & NAT (Numerical Answer Type)',
      'High-Resolution Vector Circuit Schematics, Diagrams & Mathematical Formulations',
      'Official Master Answer Keys, Multi-Session Separation & Range-Tolerance Verification',
    ],
    syllabus: {
      officialNoticeRef: 'GATE Official Information Brochure (IISc / IITs)',
      sections: [
        {
          title: 'General Aptitude (GA)',
          description: 'Common to all GATE papers (15 Marks total: 5 x 1-mark and 5 x 2-mark questions).',
          topics: [
            {
              name: 'Verbal Aptitude',
              subtopics: [
                'Basic English Grammar: tenses, articles, prepositions, concord',
                'Vocabulary: words, idioms and phrases in context',
                'Reading Comprehension and narrative sequencing',
              ],
            },
            {
              name: 'Quantitative Aptitude',
              subtopics: [
                'Data Interpretation: data graphs, charts, tables',
                'Numerical Computation and Estimation: ratios, percentages, powers, logarithms',
                'Permutations, Combinations & Elementary Probability',
              ],
            },
            {
              name: 'Analytical & Spatial Aptitude',
              subtopics: [
                'Logic: deduction, induction, analogy, numerical reasoning',
                'Spatial Aptitude: transformation of shapes, paper folding and cutting, patterns in 2D and 3D',
              ],
            },
          ],
        },
        {
          title: 'Engineering Mathematics',
          description: 'Fundamental mathematical formulations for engineering analysis and algorithm rigor.',
          topics: [
            {
              name: 'Discrete Mathematics',
              subtopics: [
                'Propositional and First-Order Logic',
                'Sets, Relations, Functions, Partial Orders and Lattices',
                'Monoids, Groups, Graphs: connectivity, matching, coloring',
                'Combinatorics: counting, recurrence relations, generating functions',
              ],
            },
            {
              name: 'Linear Algebra & Calculus',
              subtopics: [
                'Matrices, Determinants, Systems of Linear Equations',
                'Eigenvalues, Eigenvectors, LU Decomposition',
                'Limits, Continuity and Differentiability, Maxima and Minima',
                'Mean Value Theorem, Integration, Vector Calculus',
              ],
            },
            {
              name: 'Probability and Statistics',
              subtopics: [
                'Random Variables, Uniform, Normal, Exponential, Poisson distributions',
                'Mean, Median, Mode, Standard Deviation, Conditional Probability, Bayes Theorem',
              ],
            },
          ],
        },
        {
          title: 'Core Technical Subjects (CS & Engineering)',
          description: 'Discipline-specific subject modules evaluated through MCQ, MSQ, and NAT questions.',
          topics: [
            {
              name: 'Digital Logic & Computer Architecture',
              subtopics: [
                'Boolean Algebra, Combinational & Sequential Circuits, Minimization',
                'Machine Instructions & Addressing Modes, ALU, Data-Path & Control Unit',
                'Instruction Pipelining & Hazards, Memory Hierarchy, Cache & I/O Interface',
              ],
            },
            {
              name: 'Programming, Data Structures & Algorithms',
              subtopics: [
                'Programming in C, Recursion, Arrays, Stacks, Queues, Linked Lists, Trees, Heaps, Graphs',
                'Searching, Sorting, Hashing, Asymptotic Analysis (Worst, Average, Best Case)',
                'Greedy Algorithms, Dynamic Programming, Divide-and-Conquer, Graph Algorithms',
              ],
            },
            {
              name: 'Theory of Computation & Compiler Design',
              subtopics: [
                'Regular Expressions, Finite Automata, Context-Free Grammars, Push-Down Automata',
                'Pumping Lemma, Turing Machines, Undecidability',
                'Lexical Analysis, Parsing, Syntax-Directed Translation, Runtime Environments',
              ],
            },
            {
              name: 'Operating Systems & Databases',
              subtopics: [
                'Processes, Threads, IPC, Concurrency, Synchronization, Deadlocks, CPU Scheduling',
                'Memory Management, Virtual Memory, File Systems, Disk Scheduling',
                'ER-Model, Relational Model, Relational Algebra, SQL, Normal Forms, Transactions & ACID',
              ],
            },
            {
              name: 'Computer Networks',
              subtopics: [
                'OSI and TCP/IP Layering, Framing, Error Detection & Correction',
                'Routing Algorithms, IP Addressing, IPv4/IPv6, CIDR, Subnetting',
                'TCP/UDP, Flow Control, Congestion Control, Sockets, HTTP, DNS, SMTP',
              ],
            },
          ],
        },
      ],
    },
  },
  {
    id: 'upsc-cse',
    name: 'UPSC CSE',
    fullName: 'Civil Services Examination',
    organization: 'Union Public Service Commission (UPSC)',
    category: 'Civil Services',
    description: 'India’s premier civil service recruitment exam for administrative positions including IAS, IPS, IFS, and Central Group A & B services.',
    status: 'COMING_SOON',
    availableYears: [2025, 2024],
    paperCount: 0,
    tier: 'Prelims (GS-1 & CSAT)',
    defaultPattern: {
      durationMinutes: 120,
      totalQuestions: 100,
      totalMarks: 200,
      markingScheme: {
        marksPerCorrect: 2.0,
        negativeMarks: 0.66,
        unansweredMarks: 0.0,
      },
      sections: [
        'History & Art & Culture',
        'Polity & Governance',
        'Economy & Social Development',
        'Environment & Ecology',
        'General Science & Tech',
        'Current Affairs',
      ],
    },
    syllabus: {
      officialNoticeRef: 'UPSC CSE Official Notification',
      sections: [
        {
          title: 'Paper I — General Studies (Prelims)',
          description: '100 Objective Multiple Choice Questions carrying 200 marks (2 hours duration).',
          topics: [
            {
              name: 'History of India & Indian National Movement',
              subtopics: [
                'Ancient, Medieval, and Modern Indian History',
                'Indian National Movement, Freedom Fighters & Constitutional milestones',
                'Indian Art, Literature, Architecture & Cultural heritage',
              ],
            },
            {
              name: 'Indian & World Geography',
              subtopics: [
                'Physical Geography: geomorphology, climatology, oceanography',
                'Social Geography: demographics, urbanization, migration patterns',
                'Economic Geography: natural resources, agriculture, industrial locations',
              ],
            },
            {
              name: 'Indian Polity & Governance',
              subtopics: [
                'Constitution of India, Preamble, Fundamental Rights & Duties',
                'Parliament, Union & State Executive, Judiciary & Constitutional bodies',
                'Panchayati Raj, Public Policy, Governance, and Rights issues',
              ],
            },
            {
              name: 'Economic & Social Development',
              subtopics: [
                'Sustainable Development, Poverty alleviation, Demographics, Inclusion',
                'Macroeconomic indicators, Fiscal & Monetary policies, Banking sector',
                'Social sector initiatives, government welfare programs',
              ],
            },
            {
              name: 'Environment, Ecology & General Science',
              subtopics: [
                'Biodiversity, Conservation, Climate Change & International Treaties',
                'Space technology, Biotechnology, IT & AI advancements',
                'Everyday science and health awareness',
              ],
            },
          ],
        },
        {
          title: 'Paper II — CSAT (Aptitude Test)',
          description: '80 Objective Multiple Choice Questions carrying 200 marks (Qualifying minimum 33%).',
          topics: [
            {
              name: 'Comprehension & Interpersonal Skills',
              subtopics: [
                'Reading Comprehension & Critical inference',
                'Interpersonal skills including communication',
              ],
            },
            {
              name: 'Reasoning & Mental Ability',
              subtopics: [
                'Logical reasoning and analytical ability',
                'Decision making and problem solving',
                'General mental ability',
              ],
            },
            {
              name: 'Basic Numeracy & Data Interpretation',
              subtopics: [
                'Numbers and their relations, orders of magnitude (Class X level)',
                'Data Interpretation: charts, graphs, tables, data sufficiency (Class X level)',
              ],
            },
          ],
        },
      ],
    },
  },
  {
    id: 'ssc-mts',
    name: 'SSC MTS',
    fullName: 'Multi-Tasking (Non-Technical) Staff Examination',
    organization: 'Staff Selection Commission (SSC)',
    category: 'SSC / Government',
    description: 'Entry-level competitive examination for various central government ministries and constitutional offices across India.',
    status: 'COMING_SOON',
    availableYears: [2025],
    paperCount: 0,
    tier: 'Session 1 & Session 2',
    defaultPattern: {
      durationMinutes: 90,
      totalQuestions: 90,
      totalMarks: 270,
      markingScheme: {
        marksPerCorrect: 3.0,
        negativeMarks: 1.0,
        unansweredMarks: 0.0,
      },
      sections: [
        'Numerical & Mathematical Ability',
        'Reasoning Ability & Problem Solving',
        'General Awareness',
        'English Language & Comprehension',
      ],
    },
  },
  {
    id: 'rrb-ntpc',
    name: 'RRB NTPC',
    fullName: 'Non-Technical Popular Categories Examination',
    organization: 'Railway Recruitment Boards (Ministry of Railways)',
    category: 'Railways',
    description: 'Recruitment for commercial apprentices, station masters, goods guards, traffic assistants, and clerical posts across Indian Railways zones.',
    status: 'AVAILABLE',
    availableYears: [2025],
    paperCount: 107,
    tier: 'Graduate & UG (CBT 1 & CBT 2)',
    highlights: [
      '107 Official 2025 Papers (10,760 Questions)',
      'Graduate CBT-1 (47 Shifts) & CBT-2 (2 Shifts)',
      'Under Graduate CBT-1 (57 Shifts) & CBT-2 (1 Shift)',
      'Exact +1 / -0.33 Marking Scheme & Original Diagrams',
    ],
    defaultPattern: {
      durationMinutes: 90,
      totalQuestions: 100,
      totalMarks: 100,
      markingScheme: {
        marksPerCorrect: 1.0,
        negativeMarks: 0.33,
        unansweredMarks: 0.0,
      },
      sections: [
        'General Awareness',
        'Mathematics',
        'General Intelligence & Reasoning',
      ],
    },
    syllabus: {
      lastUpdated: '2026-12-13',
      officialNoticeRef: 'CEN 05/2024 (Graduate) & CEN 06/2024 (Under Graduate)',
      sections: [
        {
          title: 'General Awareness',
          topics: [
            'Current Events of National and International Importance',
            'Games and Sports & Art and Culture of India',
            'Indian Literature, Monuments & Freedom Struggle',
            'Physical, Social & Economic Geography of India and World',
            'Indian Polity and Governance & General Science (10th CBSE)',
          ],
        },
        {
          title: 'Mathematics',
          topics: [
            'Number System, Decimals & Fractions, LCM and HCF',
            'Ratio and Proportions, Percentage, Time & Work, Time & Distance',
            'Simple and Compound Interest, Profit and Loss',
            'Elementary Algebra, Geometry and Trigonometry',
            'Elementary Statistics & Mensuration',
          ],
        },
        {
          title: 'General Intelligence & Reasoning',
          topics: [
            'Analogies, Number and Alphabetical Series',
            'Coding and Decoding, Mathematical Operations',
            'Similarities and Differences, Relationships & Syllogism',
            'Venn Diagrams, Data Sufficiency & Decision Making',
            'Maps, Interpretation of Graphs & Seating Arrangement',
          ],
        },
      ],
    },
  },
  {
    id: 'banking-po',
    name: 'Banking (IBPS & SBI PO)',
    fullName: 'Probationary Officers / Management Trainees',
    organization: 'IBPS / State Bank of India',
    category: 'Banking',
    description: 'Nationwide recruitment for officer scale vacancies in public sector commercial banks across India.',
    status: 'COMING_SOON',
    availableYears: [2025],
    paperCount: 0,
    tier: 'Prelims',
    defaultPattern: {
      durationMinutes: 60,
      totalQuestions: 100,
      totalMarks: 100,
      markingScheme: {
        marksPerCorrect: 1.0,
        negativeMarks: 0.25,
        unansweredMarks: 0.0,
      },
      sections: [
        'English Language',
        'Quantitative Aptitude',
        'Reasoning Ability',
      ],
    },
  },
  {
    id: 'ap-ecet',
    name: 'AP ECET',
    fullName: 'Andhra Pradesh Engineering Common Entrance Test (Diploma Lateral Entry)',
    organization: 'APSCHE / JNTU Anantapur',
    category: 'State Entrance',
    description: 'Andhra Pradesh state-level lateral entry entrance examination for Diploma holders seeking direct admission into 2nd year B.Tech / B.E. degree programs (MPC + Core Engineering Branch).',
    status: 'AVAILABLE',
    availableYears: [2025, 2024],
    paperCount: 0,
    tier: 'Single Stage',
    highlights: [
      'MPC (100Q) + Core Engineering Branch 100Q (CSE, ECE, EEE, MECH, CIVIL)',
      '200 MCQs • 180 Mins • Zero Negative Marking (+1 / 0)',
    ],
    defaultPattern: {
      durationMinutes: 180,
      totalQuestions: 200,
      totalMarks: 200,
      markingScheme: {
        marksPerCorrect: 1.0,
        negativeMarks: 0.0,
        unansweredMarks: 0.0,
      },
      sections: [
        'Mathematics',
        'Physics',
        'Chemistry',
        'Core Engineering Branch',
      ],
    },
    syllabus: buildEcetSyllabus('AP ECET'),
  },
  {
    id: 'tg-ecet',
    name: 'TG ECET',
    fullName: 'Telangana Engineering Common Entrance Test (Diploma Lateral Entry)',
    organization: 'TGCHE / Osmania University',
    category: 'State Entrance',
    description: 'Telangana state-level lateral entry entrance examination (formerly TS ECET) for Diploma holders seeking direct admission into 2nd year B.Tech / B.E. degree programs (MPC + Core Engineering Branch).',
    status: 'AVAILABLE',
    availableYears: [2025, 2024],
    paperCount: 0,
    tier: 'Single Stage',
    highlights: [
      'MPC (100Q) + Core Engineering Branch 100Q (CSE, ECE, EEE, MECH, CIVIL)',
      '200 MCQs • 180 Mins • Zero Negative Marking (+1 / 0)',
    ],
    defaultPattern: {
      durationMinutes: 180,
      totalQuestions: 200,
      totalMarks: 200,
      markingScheme: {
        marksPerCorrect: 1.0,
        negativeMarks: 0.0,
        unansweredMarks: 0.0,
      },
      sections: [
        'Mathematics',
        'Physics',
        'Chemistry',
        'Core Engineering Branch',
      ],
    },
    syllabus: buildEcetSyllabus('TG ECET'),
  },
  {
    id: 'ap-eapcet',
    name: 'AP EAPCET',
    fullName: 'Andhra Pradesh Engineering, Agriculture & Pharmacy Common Entrance Test (MPC)',
    organization: 'APSCHE / JNTU Kakinada',
    category: 'State Entrance',
    description: 'Andhra Pradesh state-level entrance examination for 10+2 MPC students seeking admission into B.Tech / B.E. Engineering degree programs (Mathematics 80Q, Physics 40Q, Chemistry 40Q).',
    status: 'AVAILABLE',
    availableYears: [2025, 2024],
    paperCount: 0,
    tier: 'Engineering (MPC)',
    highlights: [
      'Mathematics (80Q) • Physics (40Q) • Chemistry (40Q)',
      '160 MCQs • 180 Mins • Zero Negative Marking (+1 / 0)',
    ],
    defaultPattern: {
      durationMinutes: 180,
      totalQuestions: 160,
      totalMarks: 160,
      markingScheme: {
        marksPerCorrect: 1.0,
        negativeMarks: 0.0,
        unansweredMarks: 0.0,
      },
      sections: [
        'Mathematics',
        'Physics',
        'Chemistry',
      ],
    },
    syllabus: buildEapcetSyllabus('AP EAPCET'),
  },
  {
    id: 'tg-eapcet',
    name: 'TG EAPCET',
    fullName: 'Telangana Engineering, Agriculture & Pharmacy Common Entrance Test (MPC)',
    organization: 'TGCHE / JNTUH Hyderabad',
    category: 'State Entrance',
    description: 'Telangana state-level entrance examination (formerly TS EAMCET) for 10+2 MPC students seeking admission into B.Tech / B.E. Engineering degree programs (Mathematics 80Q, Physics 40Q, Chemistry 40Q).',
    status: 'AVAILABLE',
    availableYears: [2025, 2024],
    paperCount: 0,
    tier: 'Engineering (MPC)',
    highlights: [
      'Mathematics (80Q) • Physics (40Q) • Chemistry (40Q)',
      '160 MCQs • 180 Mins • Zero Negative Marking (+1 / 0)',
    ],
    defaultPattern: {
      durationMinutes: 180,
      totalQuestions: 160,
      totalMarks: 160,
      markingScheme: {
        marksPerCorrect: 1.0,
        negativeMarks: 0.0,
        unansweredMarks: 0.0,
      },
      sections: [
        'Mathematics',
        'Physics',
        'Chemistry',
      ],
    },
    syllabus: buildEapcetSyllabus('TG EAPCET'),
  },
];

function buildEcetSyllabus(examTitle: string): ExamSyllabus {
  return {
    lastUpdated: '2025',
    officialNoticeRef: `${examTitle} Official Lateral Entry Diploma Syllabus (200 MCQs • 180 Mins • +1 / 0)`,
    sections: [
      {
        title: 'Mathematics (50 Questions • 50 Marks)',
        description: 'Diploma engineering mathematics common to all branches.',
        topics: [
          { name: 'Matrices & Determinants', subtopics: ['Types of matrices', 'Cramer’s rule', 'Rank of a matrix', 'Eigenvalues & system of linear equations'] },
          { name: 'Trigonometry', subtopics: ['Compound, multiple & sub-multiple angles', 'Trigonometric equations', 'Inverse trigonometric functions', 'Heights & distances'] },
          { name: 'Analytical Geometry', subtopics: ['Straight lines', 'Circles', 'Conic sections (parabola, ellipse, hyperbola)'] },
          { name: 'Differential & Integral Calculus', subtopics: ['Limits & continuity', 'Differentiation & maxima/minima', 'Indefinite & definite integrals', 'Areas & Differential Equations (1st/2nd order ODE, Laplace transforms)'] },
        ],
      },
      {
        title: 'Physics (25 Questions • 25 Marks)',
        description: 'Applied diploma physics.',
        topics: [
          { name: 'Units, Dimensions & Vectors', subtopics: ['SI units & dimensional analysis', 'Scalar & vector resolution', 'Projectile & circular motion'] },
          { name: 'Mechanics, Work, Power & Energy', subtopics: ['Newton’s laws & friction', 'Conservation of energy & momentum', 'Simple Harmonic Motion & acoustics'] },
          { name: 'Properties of Matter, Heat & Thermodynamics', subtopics: ['Elasticity, surface tension & viscosity', 'Gas laws & first/second laws of thermodynamics'] },
          { name: 'Electricity, Magnetism & Modern Physics', subtopics: ['Ohm’s & Kirchhoff’s laws', 'Capacitors & electromagnetism', 'Photoelectric effect & optical fibers'] },
        ],
      },
      {
        title: 'Chemistry (25 Questions • 25 Marks)',
        description: 'Engineering & applied diploma chemistry.',
        topics: [
          { name: 'Atomic Structure & Chemical Bonding', subtopics: ['Quantum numbers & electronic configuration', 'Ionic, covalent & coordinate bonds', 'Acids, bases & pH solutions'] },
          { name: 'Electrochemistry & Corrosion', subtopics: ['Electrolytes & Faraday’s laws', 'Galvanic cells & corrosion prevention'] },
          { name: 'Water Technology & Environmental Chemistry', subtopics: ['Hardness of water & softening', 'Air/water pollutants'] },
          { name: 'Engineering Materials & Polymers', subtopics: ['Metallurgy & alloys', 'Plastics, elastomers, fuels & lubricants'] },
        ],
      },
      {
        title: 'Core Engineering Branch (100 Questions • 100 Marks)',
        description: 'Branch-specific engineering subject (CSE, ECE, EEE, MECH, or CIVIL).',
        topics: [
          { name: 'CSE Stream', subtopics: ['Digital Electronics & Microprocessors', 'C / C++ / Python Programming & Data Structures', 'Computer Networks & OS', 'DBMS, Web Technologies & Software Engineering'] },
          { name: 'ECE Stream', subtopics: ['Electronic Devices & Analog Circuits', 'Digital Circuits & Microcontrollers', 'Signals, Systems & Analog/Digital Communication', 'Industrial & Microwave/Radar Systems'] },
          { name: 'EEE Stream', subtopics: ['DC & AC Circuits & Measuring Instruments', 'DC/AC Machines & Transformers', 'Power Generation, Transmission & Protection', 'Power Electronics & Control Systems'] },
          { name: 'MECH Stream', subtopics: ['Engineering Mechanics & Strength of Materials', 'Thermodynamics, IC Engines & Heat Transfer', 'Fluid Mechanics & Hydraulic Machines', 'Theory of Machines, Metallurgy & Manufacturing'] },
          { name: 'CIVIL Stream', subtopics: ['Strength of Materials & Theory of Structures', 'RCC Design & Surveying', 'Fluid Mechanics, Hydraulics & Geotechnical', 'Transportation & Environmental Engineering'] },
        ],
      },
    ],
  };
}

function buildEapcetSyllabus(examTitle: string): ExamSyllabus {
  return {
    lastUpdated: '2025',
    officialNoticeRef: `${examTitle} Official Engineering (MPC) Syllabus (160 MCQs • 180 Mins • +1 / 0)`,
    sections: [
      {
        title: 'Mathematics (80 Questions • 80 Marks)',
        description: '10+2 Intermediate MPC Mathematics.',
        topics: [
          { name: 'Algebra & Matrices', subtopics: ['Complex numbers & De Moivre’s theorem', 'Quadratic equations & Theory of equations', 'Permutations, combinations & Binomial theorem', 'Matrices & Determinants'] },
          { name: 'Trigonometry & Vectors', subtopics: ['Trigonometric ratios, identities & equations', 'Properties of triangles', 'Addition of vectors, scalar & vector products'] },
          { name: 'Coordinate Geometry (2D & 3D)', subtopics: ['Locus, Straight lines & Pair of straight lines', 'Circle, Parabola, Ellipse & Hyperbola', '3D Direction cosines, planes & straight lines'] },
          { name: 'Calculus & Probability', subtopics: ['Limits, continuity & differentiation applications', 'Indefinite & definite integration', 'Differential equations', 'Measures of dispersion & Probability'] },
        ],
      },
      {
        title: 'Physics (40 Questions • 40 Marks)',
        description: '10+2 Intermediate MPC Physics.',
        topics: [
          { name: 'Mechanics & Gravitation', subtopics: ['Units, dimensions & kinematics', 'Laws of motion, work, energy & rotational dynamics', 'Oscillations, waves & gravitation'] },
          { name: 'Thermal Physics & Properties of Matter', subtopics: ['Mechanical properties of solids/fluids', 'Thermal properties, kinetic theory & thermodynamics'] },
          { name: 'Electricity, Magnetism & Optics', subtopics: ['Electrostatics & Current electricity', 'Moving charges, EM induction & AC circuits', 'Ray & wave optics'] },
          { name: 'Modern Physics & Electronics', subtopics: ['Dual nature of radiation & atoms/nuclei', 'Semiconductor electronics & communication systems'] },
        ],
      },
      {
        title: 'Chemistry (40 Questions • 40 Marks)',
        description: '10+2 Intermediate MPC Chemistry.',
        topics: [
          { name: 'Physical Chemistry', subtopics: ['Atomic structure & chemical bonding', 'States of matter, thermodynamics & chemical equilibrium', 'Solutions, electrochemistry & chemical kinetics'] },
          { name: 'Inorganic Chemistry', subtopics: ['Periodic classification', 's-, p-, d- and f-block elements', 'Coordination compounds & metallurgy'] },
          { name: 'Organic Chemistry & Biomolecules', subtopics: ['GOC & hydrocarbons', 'Haloalkanes, alcohols, aldehydes, ketones & carboxylic acids', 'Amines, biomolecules & polymers'] },
        ],
      },
    ],
  };
}

import { PAPER_MANIFEST as RAW_PAPER_MANIFEST } from 'virtual:paper-manifest';
import { EAGER_TEST_PAPERS } from 'virtual:paper-seed';

export interface PaperMetadata extends Omit<ExamPaper, 'questions'> {
  fileName: string;
  unclassifiedCount?: number;
}

// Lightweight manifest of all papers (loaded synchronously in ~15 KB gzip; zero question payloads on startup)
export const PAPER_MANIFEST: PaperMetadata[] = RAW_PAPER_MANIFEST as PaperMetadata[];

export const PAPER_MANIFEST_MAP: Record<string, PaperMetadata> = {};
for (const meta of PAPER_MANIFEST) {
  if (meta && meta.id) {
    PAPER_MANIFEST_MAP[meta.id] = meta;
  }
}

// Lazy per-paper chunk loaders (code-split into individual JSON chunks on build; zero startup download!)
const paperLoaders = import.meta.glob<{ default: ExamPaper }>(
  [
    './ssc-chsl-*.json',
    './ssc-cgl-*.json',
    './rrb-ntpc-*.json',
    './gate-*.json',
    './ap-ecet-*.json',
    './tg-ecet-*.json',
    './ap-eapcet-*.json',
    './tg-eapcet-*.json',
  ]
);

const inFlightPaperLoads = new Map<string, Promise<ExamPaper | undefined>>();
const inFlightExamLoads = new Map<string, Promise<ExamPaper[]>>();

// Runtime cache of fully loaded papers (populated on demand in browser; pre-seeded only in Vitest)
export const EXAM_PAPERS_MAP: Record<string, ExamPaper> = {};

for (const paper of EAGER_TEST_PAPERS as ExamPaper[]) {
  if (paper && paper.id) {
    EXAM_PAPERS_MAP[paper.id] = paper;
  }
}

// Sync discovered paper counts and availableYears once from the lightweight manifest
const DYNAMIC_EXAM_IDS = new Set(['ssc-cgl', 'rrb-ntpc', 'ap-ecet', 'tg-ecet', 'ap-eapcet', 'tg-eapcet']);
const manifestByExamId = new Map<string, PaperMetadata[]>();
for (const meta of PAPER_MANIFEST) {
  const list = manifestByExamId.get(meta.examId) || [];
  list.push(meta);
  manifestByExamId.set(meta.examId, list);
}
for (const exam of COMPETITIVE_EXAMS_CATALOG) {
  if (DYNAMIC_EXAM_IDS.has(exam.id)) {
    const matchingPapers = manifestByExamId.get(exam.id) || [];
    exam.paperCount = matchingPapers.length;
    if (matchingPapers.length > 0) {
      const years = new Set<number>(matchingPapers.map((p) => p.editionYear));
      exam.availableYears = Array.from(years).sort((a, b) => b - a);
    }
  }
}

type PaperFilterable = {
  id: string;
  examId: string;
  tier?: string;
  paperCode?: string;
  discipline?: string;
};

function filterPapersByExamId<T extends PaperFilterable>(items: T[], examId: string): T[] {
  const normalized = examId.toLowerCase();

  // Specific GATE discipline e.g. 'gate-da', 'gate-cs', 'gate-ec'
  if (normalized.startsWith('gate-') && normalized !== 'gate') {
    const disc = normalized.replace('gate-', '');
    const discPapers = items.filter((p) => {
      if (p.examId !== 'gate') return false;
      const m = p.id.match(/^gate-\d{4}-([a-z]{2})(?:-.*)?$/);
      return m && m[1] === disc;
    });
    if (discPapers.length > 0) return discPapers;
  }

  // Specific ECET branch e.g. 'ap-ecet-cse', 'tg-ecet-mech'
  const ecetBranchMatch = normalized.match(/^(ap-ecet|ts-ecet|tg-ecet)-([a-z]+)$/);
  if (ecetBranchMatch) {
    const baseId = ecetBranchMatch[1].replace(/^ts-/, 'tg-');
    const branch = ecetBranchMatch[2];
    const branchPapers = items.filter((p) => {
      if (p.examId.toLowerCase() !== baseId) return false;
      const pid = p.id.toLowerCase();
      const pcode = (p.paperCode || '').toLowerCase();
      const disc = (p.discipline || '').toLowerCase();
      return (
        pid.includes(`-${branch}`) ||
        pcode === branch ||
        pcode.startsWith(`${branch}-`) ||
        disc === branch ||
        disc.includes(branch)
      );
    });
    if (branchPapers.length > 0) return branchPapers;
  }

  // Specific SSC CGL tier e.g. 'ssc-cgl-tier1', 'ssc-cgl-tier2'
  if (normalized === 'ssc-cgl-tier1' || normalized === 'ssc-cgl-tier-1') {
    const t1Papers = items.filter((p) => {
      if (p.examId !== 'ssc-cgl') return false;
      return !p.tier || p.tier.includes('1') || !p.tier.includes('2');
    });
    if (t1Papers.length > 0) return t1Papers;
  }
  if (normalized === 'ssc-cgl-tier2' || normalized === 'ssc-cgl-tier-2') {
    const t2Papers = items.filter((p) => {
      if (p.examId !== 'ssc-cgl') return false;
      return Boolean(p.tier && p.tier.includes('2'));
    });
    if (t2Papers.length > 0) return t2Papers;
  }

  // Specific SSC CHSL tier e.g. 'ssc-chsl-tier1', 'ssc-chsl-tier2'
  if (normalized === 'ssc-chsl-tier1' || normalized === 'ssc-chsl-tier-1' || normalized === 'tier1' || normalized === 'tier-1') {
    const t1Papers = items.filter((p) => {
      if (p.examId !== 'ssc-chsl') return false;
      return !p.tier || p.tier.includes('1') || !p.tier.includes('2');
    });
    if (t1Papers.length > 0) return t1Papers;
  }
  if (normalized === 'ssc-chsl-tier2' || normalized === 'ssc-chsl-tier-2' || normalized === 'tier2' || normalized === 'tier-2') {
    const t2Papers = items.filter((p) => {
      if (p.examId !== 'ssc-chsl') return false;
      return Boolean(p.tier && p.tier.includes('2'));
    });
    if (t2Papers.length > 0) return t2Papers;
  }

  // Legacy / alternate exam aliases
  if (normalized === 'ts-ecet') {
    return items.filter((p) => p.examId.toLowerCase() === 'tg-ecet');
  }
  if (normalized === 'ecet') {
    return items.filter((p) =>
      ['ap-ecet', 'tg-ecet'].includes(p.examId.toLowerCase())
    );
  }
  if (normalized === 'ap-eamcet') {
    return items.filter((p) => p.examId.toLowerCase() === 'ap-eapcet');
  }
  if (normalized === 'ts-eapcet' || normalized === 'ts-eamcet' || normalized === 'tg-eamcet') {
    return items.filter((p) => p.examId.toLowerCase() === 'tg-eapcet');
  }
  if (normalized === 'eapcet' || normalized === 'eamcet') {
    return items.filter((p) =>
      ['ap-eapcet', 'tg-eapcet'].includes(p.examId.toLowerCase())
    );
  }

  // Specific RRB NTPC stage / level filters (e.g. 'rrb-ntpc-grad-cbt1', 'rrb-ntpc-ug-cbt2')
  const rrbStageFilters: Record<string, (p: PaperFilterable) => boolean> = {
    'rrb-ntpc-grad-cbt1': (p) => p.id.toLowerCase().includes('-grad-cbt1-'),
    'rrb-ntpc-grad-cbt2': (p) => p.id.toLowerCase().includes('-grad-cbt2-'),
    'rrb-ntpc-ug-cbt1': (p) => p.id.toLowerCase().includes('-ug-cbt1-'),
    'rrb-ntpc-ug-cbt2': (p) => p.id.toLowerCase().includes('-ug-cbt2-'),
    'rrb-ntpc-cbt1': (p) => p.id.toLowerCase().includes('-cbt1-'),
    'rrb-ntpc-cbt2': (p) => p.id.toLowerCase().includes('-cbt2-'),
  };
  if (rrbStageFilters[normalized]) {
    return items.filter(
      (p) => p.examId.toLowerCase() === 'rrb-ntpc' && rrbStageFilters[normalized](p)
    );
  }

  return items.filter((p) => p.examId.toLowerCase() === normalized);
}

// Synchronous lightweight metadata queries (instant, zero question JSON download)
export function getAllPaperMetadata(): PaperMetadata[] {
  return PAPER_MANIFEST;
}

export function getPaperMetadata(paperId: string): PaperMetadata | undefined {
  return PAPER_MANIFEST_MAP[paperId];
}

export function getPaperMetadataForExam(examId: string): PaperMetadata[] {
  return filterPapersByExamId(PAPER_MANIFEST, examId);
}

// On-demand async loader for a single exam paper (deduplicates concurrent loads)
export async function ensurePaperLoaded(paperId: string): Promise<ExamPaper | undefined> {
  if (!paperId) return undefined;
  const cached = EXAM_PAPERS_MAP[paperId];
  if (cached) return cached;

  const existingPromise = inFlightPaperLoads.get(paperId);
  if (existingPromise) return existingPromise;

  const meta = PAPER_MANIFEST_MAP[paperId];
  const loaderKey = meta ? `./${meta.fileName}` : `./${paperId}.json`;
  const loader = paperLoaders[loaderKey];
  if (!loader) return undefined;

  const promise = loader()
    .then((mod) => {
      const paper = ((mod as any)?.default || mod) as ExamPaper | undefined;
      if (paper && paper.id) {
        EXAM_PAPERS_MAP[paper.id] = paper;
      }
      return paper;
    })
    .catch((err) => {
      console.warn(`[Catalog] Failed to load paper chunk "${loaderKey}":`, err);
      return undefined;
    })
    .finally(() => {
      inFlightPaperLoads.delete(paperId);
    });

  inFlightPaperLoads.set(paperId, promise);
  return promise;
}

// On-demand async loader for all papers in a single exam (bounded concurrency)
export async function ensurePapersForExamLoaded(
  examId: string,
  concurrency: number = 8
): Promise<ExamPaper[]> {
  const key = examId.toLowerCase();
  const metas = getPaperMetadataForExam(key);
  if (metas.length === 0) return getPapersForExam(examId);

  const missing = metas.filter((m) => !EXAM_PAPERS_MAP[m.id]);
  if (missing.length === 0) return getPapersForExam(examId);

  const existing = inFlightExamLoads.get(key);
  if (existing) return existing;

  const promise = (async () => {
    for (let i = 0; i < missing.length; i += concurrency) {
      const batch = missing.slice(i, i + concurrency);
      await Promise.all(batch.map((m) => ensurePaperLoaded(m.id)));
    }
    return getPapersForExam(examId);
  })().finally(() => {
    inFlightExamLoads.delete(key);
  });

  inFlightExamLoads.set(key, promise);
  return promise;
}

// Load every paper on demand (reserved strictly for dev/staff full-corpus auditing)
export async function ensureAllPapersLoaded(concurrency: number = 10): Promise<ExamPaper[]> {
  const missing = PAPER_MANIFEST.filter((m) => !EXAM_PAPERS_MAP[m.id]);
  for (let i = 0; i < missing.length; i += concurrency) {
    const batch = missing.slice(i, i + concurrency);
    await Promise.all(batch.map((m) => ensurePaperLoaded(m.id)));
  }
  return Object.values(EXAM_PAPERS_MAP);
}

// Return all currently loaded papers for a specific exam, discipline, branch, or tier
export function getPapersForExam(examId: string): ExamPaper[] {
  return filterPapersByExamId(Object.values(EXAM_PAPERS_MAP), examId);
}

export interface SscChslTierMeta {
  tierId: 'ssc-chsl-tier1' | 'ssc-chsl-tier2';
  name: string;
  shortLabel: string;
  description: string;
  paperCount: number;
  durationMinutes: number;
  totalMarks: number;
  markingScheme: string;
}

export const SSC_CHSL_TIERS: SscChslTierMeta[] = [
  {
    tierId: 'ssc-chsl-tier1',
    name: 'Tier 1: Computer-Based Examination',
    shortLabel: 'Tier 1 (CBT)',
    description: '100 Objective Questions covering English Language, General Intelligence & Reasoning, Quantitative Aptitude, and General Awareness.',
    paperCount: 196,
    durationMinutes: 60,
    totalMarks: 200,
    markingScheme: '+2.0 correct | -0.50 negative',
  },
  {
    tierId: 'ssc-chsl-tier2',
    name: 'Tier 2: Computer Knowledge & Descriptive',
    shortLabel: 'Tier 2 (CBT & Descriptive)',
    description: 'Objective Session I (Mathematical Abilities, Reasoning, English, GA, Computer Knowledge Module) & Session II Descriptive Writing.',
    paperCount: 10,
    durationMinutes: 135,
    totalMarks: 360,
    markingScheme: '+3.0 correct | -1.00 negative',
  },
];

export interface GateDisciplineMeta {
  code: string;
  examId: string;
  name: string;
  paperCount: number;
}

export const GATE_DISCIPLINES: GateDisciplineMeta[] = [
  { code: 'da', examId: 'gate-da', name: 'Data Science and Artificial Intelligence', paperCount: 3 },
  { code: 'cs', examId: 'gate-cs', name: 'Computer Science and Information Technology', paperCount: 5 },
  { code: 'ec', examId: 'gate-ec', name: 'Electronics and Communication Engineering', paperCount: 3 },
  { code: 'ee', examId: 'gate-ee', name: 'Electrical Engineering', paperCount: 3 },
  { code: 'me', examId: 'gate-me', name: 'Mechanical Engineering', paperCount: 3 },
  { code: 'ce', examId: 'gate-ce', name: 'Civil Engineering', paperCount: 6 },
  { code: 'in', examId: 'gate-in', name: 'Instrumentation Engineering', paperCount: 3 },
  { code: 'ae', examId: 'gate-ae', name: 'Aerospace Engineering', paperCount: 3 },
  { code: 'ag', examId: 'gate-ag', name: 'Agricultural Engineering', paperCount: 3 },
  { code: 'ar', examId: 'gate-ar', name: 'Architecture and Planning', paperCount: 3 },
  { code: 'bm', examId: 'gate-bm', name: 'Biomedical Engineering', paperCount: 3 },
  { code: 'bt', examId: 'gate-bt', name: 'Biotechnology', paperCount: 3 },
  { code: 'ch', examId: 'gate-ch', name: 'Chemical Engineering', paperCount: 3 },
  { code: 'cy', examId: 'gate-cy', name: 'Chemistry', paperCount: 3 },
  { code: 'es', examId: 'gate-es', name: 'Environmental Science and Engineering', paperCount: 3 },
  { code: 'ey', examId: 'gate-ey', name: 'Ecology and Evolution', paperCount: 3 },
  { code: 'ge', examId: 'gate-ge', name: 'Geomatics Engineering', paperCount: 3 },
  { code: 'gg', examId: 'gate-gg', name: 'Geology and Geophysics', paperCount: 6 },
  { code: 'ma', examId: 'gate-ma', name: 'Mathematics', paperCount: 3 },
  { code: 'mn', examId: 'gate-mn', name: 'Mining Engineering', paperCount: 3 },
  { code: 'mt', examId: 'gate-mt', name: 'Metallurgical Engineering', paperCount: 3 },
  { code: 'nm', examId: 'gate-nm', name: 'Naval Architecture and Marine Engineering', paperCount: 3 },
  { code: 'pe', examId: 'gate-pe', name: 'Petroleum Engineering', paperCount: 3 },
  { code: 'ph', examId: 'gate-ph', name: 'Physics', paperCount: 3 },
  { code: 'pi', examId: 'gate-pi', name: 'Production and Industrial Engineering', paperCount: 3 },
  { code: 'st', examId: 'gate-st', name: 'Statistics', paperCount: 3 },
  { code: 'tf', examId: 'gate-tf', name: 'Textile Engineering and Fibre Science', paperCount: 3 },
  { code: 'xe', examId: 'gate-xe', name: 'Engineering Sciences', paperCount: 3 },
  { code: 'xh', examId: 'gate-xh', name: 'Humanities and Social Sciences', paperCount: 13 },
  { code: 'xl', examId: 'gate-xl', name: 'Life Sciences', paperCount: 3 },
];

// Return a specific paper by its unique deterministic ID
export function getPaperById(paperId: string): ExamPaper | undefined {
  return EXAM_PAPERS_MAP[paperId];
}

// Dynamically register an ExamPaper / MockPaper into the runtime catalog
export function registerExamPaper(paper: ExamPaper): void {
  if (paper && paper.id) {
    EXAM_PAPERS_MAP[paper.id] = paper;
  }
}

// Clear dynamically registered synthetic practice papers on logout/account switch
export function clearDynamicPracticePapers(): void {
  for (const key of Object.keys(EXAM_PAPERS_MAP)) {
    if (key.startsWith('practice_')) {
      delete EXAM_PAPERS_MAP[key];
    }
  }
}

