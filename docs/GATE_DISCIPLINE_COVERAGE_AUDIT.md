# MOCK.AI — GATE DISCIPLINE COVERAGE AUDIT
## Independent Forensic Audit Across All 30 GATE Engineering & Science Disciplines

**Auditor:** Principal Software Architect, Senior Data Architect, Examination Domain Specialist & Quality Assurance Engineer  
**Audit Date:** 2026-11-20  
**Target Corpus:** 107 GATE Papers (2023–2025), 7,561 Total Questions  
**Scope:** Verification of Official Syllabi, Section Structures, Topic-Level Practice Granularity, and Question Ingestion Coverage across all 30 official GATE disciplines.  
**Overall GATE Corpus Verdict:** `FAILED (INGESTION)` / `PARTIALLY VERIFIED (TAXONOMY SCHEMA)`  
*(While the taxonomy infrastructure supports all disciplines, 106 out of 107 papers in the repository have `topic: null` across 100% of their questions).*

---

## 1. Executive Summary & Hard Forensic Numbers

Mock.AI hosts **107 full-length official GATE papers** from examination years 2023, 2024, and 2025, comprising **7,561 questions**. 

### 1.1 The Forensic "Smoking Gun"
An exhaustive, line-by-line inspection of all 107 JSON paper files revealed the following startling empirical reality:
- **Total GATE Papers:** 107 papers
- **Total GATE Questions:** 7,561 questions
- **Papers with populated topic metadata:** **1 paper** (`gate-2025-da.json`, 65 questions, **0.86%**)
- **Papers with `topic: null` on all questions:** **106 papers** (7,496 questions, **99.14%**)
- **General Aptitude Questions (Q1–Q10 in every paper):** 1,070 questions. 1,060 have `topic: null` despite General Aptitude sharing an identical syllabus across all 30 papers.
- **Student Impact:** Because `TopicPracticeScreen.tsx` dynamically filters out any subject with 0 available questions, **29 out of 30 GATE disciplines do NOT even appear in the student topic practice interface**. Only GATE DA appears, and even then, only 65 questions from 2025 are selectable.

---

## 2. Discipline-by-Discipline Forensic Audit (All 30 Disciplines)

Every discipline was audited against its official GATE organizing institute syllabus (IIT Kanpur / IISc Bengaluru / IIT Roorkee).

```
Status Classification Legend:
• VERIFIED: Complete official syllabus mapped to granular topics AND questions classified in JSON.
• PARTIALLY VERIFIED: Official syllabus correctly structured in taxonomy schema, but question files lack topic tags.
• UNVERIFIED / PLACEHOLDER: Discipline declared at section level only; granular subtopics missing.
• FAILED: Critical omission, incorrect section mapping, or broken practice mapping.
```

---

### 1. GATE DA — Data Science & Artificial Intelligence
- **Paper Code:** DA
- **Monorepo Papers:** 2 papers (`gate-2024-da.json`, `gate-2025-da.json` = 130 questions).
- **Official Sections (8):**
  1. Probability and Statistics (Topics 1–42)
  2. Linear Algebra (Topics 43–63)
  3. Calculus and Optimization (Topics 64–71)
  4. Programming, Data Structures and Algorithms (Topics 72–88)
  5. Database Management and Warehousing (Topics 89–106)
  6. Machine Learning (Topics 107–133)
  7. Artificial Intelligence (Topics 134–146)
  8. General Aptitude (Topics 147–196)
- **Taxonomy Status:** `VERIFIED` (Complete 196-topic authoritative taxonomy preserved in `gate-da-196.json` and registered in `exam-taxonomies.json`).
- **Real Question Status:** `PARTIALLY VERIFIED`. `gate-2025-da.json` has 65/65 questions classified. `gate-2024-da.json` has 65/65 questions with `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED` (Taxonomy 100%, Ingestion 50%).

---

### 2. GATE CS — Computer Science and Information Technology
- **Paper Code:** CS
- **Monorepo Papers:** 5 papers (2023 Shift 1 & 2, 2024 Shift 1 & 2, 2025 = 335 questions).
- **Official Sections (10):** Engineering Mathematics, Digital Logic, Computer Organization & Architecture, Programming & Data Structures, Algorithms, Theory of Computation, Compiler Design, Operating Systems, Databases, Computer Networks + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json` with 10 official subjects and 48 granular topics.
- **Real Question Status:** `FAILED`. All 5 papers (335 questions) have `topic: null`.
- **Missing Concepts:** RISC-V / MIPS pipelining hazards, modern cache coherence (MESI), B-tree concurrency.
- **Verdict:** `PARTIALLY VERIFIED` (Syllabus sound, question tagging missing).

---

### 3. GATE EC — Electronics and Communication Engineering
- **Paper Code:** EC
- **Monorepo Papers:** 4 papers (2023, 2024, 2025 Shift 1 & 2 = 260 questions).
- **Official Sections (8):** Engineering Mathematics, Networks Signals & Systems, Electronic Devices, Analog Circuits, Digital Circuits, Control Systems, Communications, Electromagnetics + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json` with 8 subjects and 42 topics.
- **Real Question Status:** `FAILED`. All 4 papers (260 questions) have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED` (Schema exists, 0 questions tagged).

---

### 4. GATE EE — Electrical Engineering
- **Paper Code:** EE
- **Monorepo Papers:** 3 papers (2023, 2024, 2025 = 195 questions).
- **Official Sections (9):** Engineering Mathematics, Electric Circuits, Electromagnetic Fields, Signals & Systems, Electrical Machines, Power Systems, Control Systems, Electrical & Electronic Measurements, Analog & Digital Electronics, Power Electronics + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json` with 9 subjects and 38 topics.
- **Real Question Status:** `FAILED`. All 3 papers (195 questions) have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 5. GATE ME — Mechanical Engineering
- **Paper Code:** ME
- **Monorepo Papers:** 5 papers (2023 Shift 1 & 2, 2024 Shift 1 & 2, 2025 = 335 questions).
- **Official Sections (4 Main Sections):**
  1. Engineering Mathematics
  2. Applied Mechanics and Design (Mechanics, SOM, Theory of Machines, Vibrations, Machine Design)
  3. Fluid Mechanics and Thermal Sciences (Fluid Mechanics, Heat Transfer, Thermodynamics, Power Engineering, IC Engines, Refrigeration)
  4. Materials, Manufacturing and Industrial Engineering (Engineering Materials, Casting, Forming, Joining, Machining, Metrology, Production Planning, Inventory, Operations Research) + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json` with 11 subjects and 52 topics.
- **Real Question Status:** `FAILED`. All 5 papers (335 questions) have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 6. GATE CE — Civil Engineering
- **Paper Code:** CE
- **Monorepo Papers:** 5 papers (2023 Shift 1 & 2, 2024 Shift 1 & 2, 2025 = 335 questions).
- **Official Sections (7):** Engineering Mathematics, Structural Engineering, Geotechnical Engineering, Water Resources Engineering, Environmental Engineering, Transportation Engineering, Geomatics Engineering + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json` with 7 subjects and 45 topics.
- **Real Question Status:** `FAILED`. All 5 papers (335 questions) have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 7. GATE AE — Aerospace Engineering
- **Paper Code:** AE
- **Monorepo Papers:** 3 papers (2023, 2024, 2025 = 195 questions).
- **Official Sections (6):** Engineering Mathematics, Flight Mechanics, Space Dynamics, Aerodynamics, Air-breathing Propulsion, Rocket Propulsion, Structures + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json` with 6 subjects.
- **Real Question Status:** `FAILED`. All 3 papers (195 questions) have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 8. GATE AG — Agricultural Engineering
- **Paper Code:** AG
- **Monorepo Papers:** 3 papers (2023, 2024, 2025 = 195 questions).
- **Official Sections (5):** Engineering Mathematics, Farm Power, Farm Machinery, Soil and Water Conservation Engineering, Irrigation and Drainage Engineering, Agricultural Processing Engineering + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json`.
- **Real Question Status:** `FAILED`. 195 questions with `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 9. GATE AR — Architecture and Planning
- **Paper Code:** AR
- **Monorepo Papers:** 3 papers (2023, 2024, 2025 = 243 questions).
- **Official Structure:** Part A (Common) + Part B1 (Architecture) / Part B2 (Planning).
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Part A, B1, and B2 subjects declared.
- **Real Question Status:** `FAILED`. All questions have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 10. GATE BM — Biomedical Engineering
- **Paper Code:** BM
- **Monorepo Papers:** 3 papers (2023, 2024, 2025 = 195 questions).
- **Official Sections (7):** Engineering Mathematics, Electrical Circuits & Systems, Sensors and Bioinstrumentation, Analog and Digital Electronics, Medical Imaging Systems, Biomechanics, Biomaterials + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json`.
- **Real Question Status:** `FAILED`. All questions have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 11. GATE BT — Biotechnology
- **Paper Code:** BT
- **Monorepo Papers:** 3 papers (2023, 2024, 2025 = 195 questions).
- **Official Sections (7):** Engineering Mathematics, General Biology, Genetics & Cellular Biology, Bioprocess Engineering & Process Biotechnology, Molecular Biology & Genomics, Recombinant DNA Technology, Bioinformatics + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json`.
- **Real Question Status:** `FAILED`. All questions have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 12. GATE CH — Chemical Engineering
- **Paper Code:** CH
- **Monorepo Papers:** 3 papers (2023, 2024, 2025 = 195 questions).
- **Official Sections (8):** Engineering Mathematics, Process Calculations & Thermodynamics, Fluid Mechanics & Mechanical Operations, Heat Transfer, Mass Transfer, Chemical Reaction Engineering, Instrumentation & Process Control, Plant Design & Economics, Chemical Technology + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json`.
- **Real Question Status:** `FAILED`. All questions have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 13. GATE CY — Chemistry
- **Paper Code:** CY
- **Monorepo Papers:** 3 papers (2023, 2024, 2025 = 195 questions).
- **Official Sections (3 Major Divisions):** Physical Chemistry, Inorganic Chemistry, Organic Chemistry + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json`.
- **Real Question Status:** `FAILED`. All questions have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 14. GATE ES — Environmental Science & Engineering
- **Paper Code:** ES
- **Monorepo Papers:** 3 papers (2023, 2024, 2025 = 195 questions).
- **Official Sections (9):** Mathematics Foundation, Environmental Chemistry, Environmental Microbiology, Water Resources & Environmental Hydraulics, Water & Wastewater Treatment, Air Quality & Control, Solid & Hazardous Waste Management, Global & Regional Environmental Issues, Environmental Management + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json`.
- **Real Question Status:** `FAILED`. All questions have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 15. GATE EY — Ecology and Evolution
- **Paper Code:** EY
- **Monorepo Papers:** 3 papers (2023, 2024, 2025 = 195 questions).
- **Official Sections (4):** Ecology, Evolution, Mathematics & Statistics in Biology, Behavioural Ecology + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json`.
- **Real Question Status:** `FAILED`. All questions have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 16. GATE GE — Geomatics Engineering
- **Paper Code:** GE
- **Monorepo Papers:** 3 papers (2023, 2024, 2025 = 165 questions).
- **Official Structure:** Part A (Common: Remote Sensing, GNSS, GIS, Basics of Mathematics) + Part B (Section I or II).
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json`.
- **Real Question Status:** `FAILED`. All questions have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 17. GATE GG — Geology and Geophysics
- **Paper Code:** GG
- **Monorepo Papers:** 3 papers (2023, 2024, 2025 = 255 questions).
- **Official Structure:** Part A (Common to Geology and Geophysics) + Part B1 (Geology) / Part B2 (Geophysics).
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json`.
- **Real Question Status:** `FAILED`. All questions have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 18. GATE IN — Instrumentation Engineering
- **Paper Code:** IN
- **Monorepo Papers:** 3 papers (2023, 2024, 2025 = 195 questions).
- **Official Sections (8):** Engineering Mathematics, Electrical Circuits and Machines, Signals and Systems, Control Systems, Analog and Digital Electronics, Measurements, Sensors and Industrial Instrumentation, Communication and Optical Instrumentation + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json`.
- **Real Question Status:** `FAILED`. All questions have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 19. GATE MA — Mathematics
- **Paper Code:** MA
- **Monorepo Papers:** 3 papers (2023, 2024, 2025 = 195 questions).
- **Official Sections (10):** Linear Algebra, Complex Analysis, Real Analysis, Ordinary Differential Equations, Algebra, Functional Analysis, Numerical Analysis, Partial Differential Equations, Topology, Linear Programming + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json`.
- **Real Question Status:** `FAILED`. All questions have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 20. GATE MN — Mining Engineering
- **Paper Code:** MN
- **Monorepo Papers:** 3 papers (2023, 2024, 2025 = 195 questions).
- **Official Sections (6):** Engineering Mathematics, Mine Development and Surveying, Geomechanics and Ground Control, Mining Methods and Machinery, Surface Environment, Mine Ventilation and Underground Hazards, Mine Economics, Mine Planning, Systems Engineering + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json`.
- **Real Question Status:** `FAILED`. All questions have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 21. GATE MT — Metallurgical Engineering
- **Paper Code:** MT
- **Monorepo Papers:** 3 papers (2023, 2024, 2025 = 195 questions).
- **Official Sections (7):** Engineering Mathematics, Thermodynamics and Rate Processes, Extractive Metallurgy, Physical Metallurgy, Mechanical Metallurgy, Manufacturing Processes, Characterization of Materials + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json`.
- **Real Question Status:** `FAILED`. All questions have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 22. GATE NM — Naval Architecture and Marine Engineering
- **Paper Code:** NM
- **Monorepo Papers:** 3 papers (2023, 2024, 2025 = 195 questions).
- **Official Sections (6):** Engineering Mathematics, Applied Mechanics and Marine Structures, Hydrostatics and Stability, Hydrodynamics and Marine Hydrodynamics, Marine Machinery and Systems, Ship Production and Management + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json`.
- **Real Question Status:** `FAILED`. All questions have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 23. GATE PE — Petroleum Engineering
- **Paper Code:** PE
- **Monorepo Papers:** 3 papers (2023, 2024, 2025 = 195 questions).
- **Official Sections (8):** Petroleum Exploration, Oil and Gas Well Drilling, Reservoir Engineering, Petroleum Production Operations, Offshore Drilling and Production, Petroleum Formation Evaluation, Enhanced Oil Recovery, Health, Safety and Environment + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json`.
- **Real Question Status:** `FAILED`. All questions have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 24. GATE PH — Physics
- **Paper Code:** PH
- **Monorepo Papers:** 3 papers (2023, 2024, 2025 = 195 questions).
- **Official Sections (9):** Mathematical Physics, Classical Mechanics, Electromagnetic Theory, Quantum Mechanics, Thermodynamics and Statistical Physics, Atomic and Molecular Physics, Solid State Physics, Nuclear and Particle Physics, Electronics + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json`.
- **Real Question Status:** `FAILED`. All questions have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 25. GATE PI — Production and Industrial Engineering
- **Paper Code:** PI
- **Monorepo Papers:** 3 papers (2023, 2024, 2025 = 195 questions).
- **Official Sections (4):** Engineering Mathematics, General Engineering, Manufacturing Processes, Quality and Reliability, Industrial Engineering, Operations Research and Operations Management + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json`.
- **Real Question Status:** `FAILED`. All questions have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 26. GATE ST — Statistics
- **Paper Code:** ST
- **Monorepo Papers:** 3 papers (2023, 2024, 2025 = 195 questions).
- **Official Sections (9):** Calculus, Matrix Theory, Probability Theory, Stochastic Processes, Estimation, Testing of Hypotheses, Non-parametric Statistics, Multivariate Analysis, Regression Analysis + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json`.
- **Real Question Status:** `FAILED`. All questions have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 27. GATE TF — Textile Engineering and Fibre Science
- **Paper Code:** TF
- **Monorepo Papers:** 3 papers (2023, 2024, 2025 = 195 questions).
- **Official Sections (5):** Engineering Mathematics, Textile Fibres, Yarn Manufacture, Fabric Manufacture, Textile Testing, Chemical Processing + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json`.
- **Real Question Status:** `FAILED`. All questions have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 28. GATE XE — Engineering Sciences
- **Paper Code:** XE
- **Monorepo Papers:** 4 papers (2023, 2024, 2025 = 340 questions).
- **Official Structure:** Section A (Engineering Mathematics - Compulsory, 15 marks) + Any Two Optional Sections:
  - XE-B: Fluid Mechanics
  - XE-C: Materials Science
  - XE-D: Solid Mechanics
  - XE-E: Thermodynamics
  - XE-F: Polymer Science and Engineering
  - XE-G: Food Technology
  - XE-H: Atmospheric and Oceanic Sciences + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared with Section A and all 7 optional sections.
- **Real Question Status:** `FAILED`. All questions have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 29. GATE XH — Humanities and Social Sciences
- **Paper Code:** XH
- **Monorepo Papers:** 3 papers (2023, 2024, 2025 = 195 questions).
- **Official Structure:** Section B1 (Reasoning and Comprehension - Compulsory, 25 marks) + Any One Optional Discipline:
  - C1: Economics
  - C2: English
  - C3: Linguistics
  - C4: Philosophy
  - C5: Psychology
  - C6: Sociology + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json`.
- **Real Question Status:** `FAILED`. All questions have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

### 30. GATE XL — Life Sciences
- **Paper Code:** XL
- **Monorepo Papers:** 3 papers (2023, 2024, 2025 = 255 questions).
- **Official Structure:** Section P (Chemistry - Compulsory, 25 marks) + Any Two Optional Sections:
  - XL-Q: Biochemistry
  - XL-R: Botany
  - XL-S: Microbiology
  - XL-T: Zoology
  - XL-U: Food Technology + General Aptitude.
- **Taxonomy Status:** `PARTIALLY VERIFIED`. Declared in `exam-taxonomies.json`.
- **Real Question Status:** `FAILED`. All questions have `topic: null`.
- **Verdict:** `PARTIALLY VERIFIED`.

---

## 3. General Aptitude Audit (Common Across All 30 Disciplines)

In every GATE discipline, **Questions 1 to 10** (15 marks) are General Aptitude.
- **Verbal Aptitude (Q1–Q5):** Grammar, vocabulary, sentence completion, analogies, critical reasoning.
- **Quantitative, Analytical & Spatial Aptitude (Q6–Q10):** Data interpretation, number series, geometry, mensuration, mirror images, folding, spatial rotations.
- **Corpus Findings:**
  - Total GA questions in monorepo: 1,070 questions.
  - Classified GA questions: 10 questions (`gate-2025-da.json` Q1–Q10).
  - Unclassified GA questions: 1,060 questions (99.07% unclassified).
  - All 1,060 questions have known question numbers (1 to 10) and known section IDs (`ga` / `General Aptitude`), but lack `topic` and `topicMetadata`.
- **Remediation Opportunity:** Because the GA syllabus is universal across all papers, a single deterministic pass using the 50 GATE DA General Aptitude topics (`gate_da_t147` to `gate_da_t196`) can immediately classify all 1,060 GA questions with 100% confidence.

---

## 4. Remediation Action Plan

1. **Step 1 — GA Automatic Ingestion:** Run `scripts/classify_topics.py --exam-type gate --section ga --apply` across all 107 papers to immediately classify all 1,060 GA questions.
2. **Step 2 — GATE 2024 DA Ingestion:** Run `scripts/classify_topics.py --file gate-2024-da.json --apply` to classify all 65 questions using the authoritative 196 topics.
3. **Step 3 — Discipline Subject Population:** For each of the other 28 disciplines, assign questions Q11–Q65 to their respective discipline subjects based on the paper's section metadata (`sectionName`).
4. **Step 4 — UI Practice Unblocking:** Once questions have non-null topics, `TopicPracticeScreen.tsx` will automatically expose all 30 disciplines in the student practice menu.
