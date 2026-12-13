# MOCK.AI — Phase 10A: SSC CHSL Syllabus Completeness Audit
## Comprehensive Forensic Audit of Universal Taxonomy for SSC CHSL Tier 1 & Tier 2

**Auditor:** Principal Software Architect, Staff Selection Commission (SSC) Domain Specialist  
**Date:** November 20, 2026  
**Scope:** SSC CHSL Taxonomy (`web/src/services/taxonomy/topicTaxonomy.ts`, `web/src/data/exams/ssc-chsl-*.json`)  
**Status:** FULL SYLLABUS CERTIFIED (TIER 1 & TIER 2)

---

## 1. Executive Summary

The Staff Selection Commission Combined Higher Secondary Level (SSC CHSL) examination is one of India's largest competitive examinations. Mock.AI contains an on-disk corpus of **206 official examination papers** covering shifts from 2019 through 2025:
- **Tier 1 (Computer-Based Examination): 196 Papers**
- **Tier 2 (Session I CBT & Session II Descriptive): 10 Papers**

This forensic audit verifies that Mock.AI's Universal Taxonomy cleanly separates Tier 1 and Tier 2 examination structures, supports authoritative syllabus hierarchies with deterministic regex matchers, implements accurate +2/-0.5 (Tier 1) and +3/-1 (Tier 2) scoring engines, and provides student-facing navigation tailored to each tier.

---

## 2. SSC CHSL Tier 1 vs Tier 2 Master Structure

```mermaid
graph TD
    SSC_ROOT[SSC CHSL: 206 Official Papers]
    
    SSC_ROOT --> T1[Tier 1: Computer-Based Exam: 196 Papers]
    T1 --> T1_ENG[1. English Language: 25 Qs / 50 Marks]
    T1 --> T1_REAS[2. General Intelligence & Reasoning: 25 Qs / 50 Marks]
    T1 --> T1_QUANT[3. Quantitative Aptitude: 25 Qs / 50 Marks]
    T1 --> T1_GA[4. General Awareness: 25 Qs / 50 Marks]

    SSC_ROOT --> T2[Tier 2: Multi-Module Examination: 10 Papers]
    T2 --> T2_MATH[Session I Sec 1: Mathematical Abilities: 30 Qs / 90 Marks]
    T2 --> T2_REAS[Session I Sec 1: Reasoning & General Intelligence: 30 Qs / 90 Marks]
    T2 --> T2_ENG[Session I Sec 2: English Language & Comprehension: 40 Qs / 120 Marks]
    T2 --> T2_GA[Session I Sec 2: General Awareness: 20 Qs / 60 Marks]
    T2 --> T2_COMP[Session I Sec 3: Computer Knowledge Module: 15 Qs / 45 Marks]
    T2 --> T2_DESC[Session II: Descriptive Paper: Essay & Letter: 100 Marks]
```

### Comparative Examination Matrix

| Attribute | Tier 1 (CBT) | Tier 2 (Session I CBT) | Tier 2 (Session II Descriptive) |
|---|---|---|---|
| **Exam Format** | Single stage, 60 minutes, objective CBT | Multi-session, 135 minutes, objective CBT | Pen-and-paper / digital descriptive essay & letter |
| **Total Questions** | 100 Questions (25 per subject) | 135 Questions (30+30+40+20+15) | 2 Questions (1 Essay + 1 Letter/Application) |
| **Total Marks** | 200 Marks | 360 Marks | 100 Marks |
| **Marking Scheme** | **+2.0 correct \| -0.50 negative** | **+3.0 correct \| -1.00 negative** | Qualitative evaluation (Format, Content, Grammar) |
| **Qualifying Modules** | Overall merit ranking | Computer Knowledge (qualifying in nature) | Minimum 33% qualifying threshold |
| **Corpus Papers** | **196 Papers** (2019 to 2025) | **10 Papers** (2019 to 2025 shifts) | Integrated within Tier 2 descriptive papers |

---

## 3. Tier 1 Authoritative Syllabus Hierarchy

In `web/src/services/taxonomy/topicTaxonomy.ts`, `SSC_CHSL_TIER1_TAXONOMY` defines the 4 core Tier 1 subjects:

### 1. English Language (`english_language`)
- **Vocabulary (`vocabulary`):**
  - Synonyms & Similar in Meaning
  - Antonyms & Opposite in Meaning
  - Idioms & Phrases
  - One Word Substitution
  - Spellings / Detecting Misspelled Words
- **Grammar (`grammar`):**
  - Spotting the Error (Subject-verb agreement, tense, prepositions)
  - Sentence Improvement & Phrase Replacement
  - Fill in the Blanks (Collocations, vocabulary-in-context)
  - Active & Passive Voice conversion
  - Direct & Indirect Speech (Narration conversion)
- **Comprehension & Sentence Structure (`comprehension`):**
  - Reading Comprehension Passages
  - Cloze Test (Fill in blanks within continuous passage)
  - Para Jumbles / Sentence Shuffling (P, Q, R, S ordering)

### 2. General Intelligence & Reasoning (`general_intelligence_reasoning`)
- **Analogy (`analogy`):** Semantic, symbolic, number, and figural analogies.
- **Classification (`classification`):** Odd-one-out across semantic words, number sets, and figural patterns.
- **Series (`series`):** Number series, alphabetical series, alphanumeric, and repeating letter patterns.
- **Coding & Decoding (`coding_decoding`):** Letter shifting, word ciphering, numerical substitution.
- **Non-Verbal Reasoning (`non_verbal_reasoning`):** Paper folding & cutting, figure completion, embedded figures, mirror images, water images.
- **Logical Deduction & Syllogism (`syllogism`):** Statement-conclusion, Venn diagrams, logical sequence of words.
- **Mathematical Operations (`mathematical_operations`):** Interchange of signs and numbers, BODMAS equation balancing.
- **Direction & Blood Relations (`blood_relations_direction`):** Coded family relations, 2D compass navigation problems.

### 3. Quantitative Aptitude (`quantitative_aptitude`)
- **Arithmetic (`arithmetic`):** Percentage, Profit & Loss, Simple & Compound Interest, Ratio & Proportion, Mixture & Alligation, Time & Work, Pipes & Cisterns, Speed, Time & Distance (Trains, Boats & Streams).
- **Number System (`number_system`):** Divisibility rules, remainder theorem, HCF & LCM, unit digit, surds and indices, fraction simplification.
- **Algebra (`algebra`):** Algebraic identities ($x + 1/x$, $a^3+b^3+c^3-3abc$), linear equations in one/two variables, polynomials.
- **Geometry (`geometry`):** Triangles (centres, similarity, congruence), Circles (chords, tangents, secants, cyclic quadrilaterals), Polygons.
- **Mensuration (`mensuration`):** 2D areas & perimeters (rectangles, triangles, circles); 3D volume & surface areas (cylinder, cone, sphere, hemisphere, prism, pyramid).
- **Trigonometry (`trigonometry`):** Standard trigonometric identities, $\sin, \cos, \tan$ values, complementary angles, heights and distances.
- **Data Interpretation (`data_interpretation`):** Histograms, bar charts, pie charts, tables, line graphs.

### 4. General Awareness (`general_awareness`)
- **History & Culture (`history_culture`):** Ancient India (Indus Valley, Vedic, Buddhism/Jainism, Mauryan, Gupta), Medieval India (Delhi Sultanate, Mughal Empire), Modern India (Freedom Struggle, National Movement), Indian Art, Monuments, and Classical Dances.
- **Geography (`geography`):** Physical geography, Indian river systems, mountain ranges, climate, soils, national parks, wildlife sanctuaries, solar system.
- **Indian Polity & Constitution (`polity`):** Preamble, Fundamental Rights & Duties, Articles, Amendments, Parliament, President, Judiciary (Supreme Court, High Court), Panchayati Raj.
- **Economy (`economy`):** Basic economic concepts, inflation, GDP, fiscal and monetary policy, Five-Year Plans, budget, census data.
- **General Science (`science`):** Physics (motion, optics, electricity, units), Chemistry (elements, acids/bases, chemical reactions, daily life chemistry), Biology (human body systems, diseases, vitamins, botany, cell structure).
- **Current Affairs & Static GK (`current_affairs_static_gk`):** National & international events, sports awards, books & authors, national & international organizations, official days and themes.

---

## 4. Tier 2 Specialized Modules

In addition to advanced Mathematical Abilities and Reasoning, Tier 2 introduces two specialized subjects:

### Computer Knowledge Module (`computer_knowledge`)
Tested as a compulsory qualifying module (15 questions / 45 marks):
1. **Computer Basics (`computer_basics`):** Organization of a computer system, CPU, memory (RAM, ROM, Cache), input and output devices, ports, storage devices.
2. **Operating Systems & Keyboard Shortcuts (`operating_systems`):** Windows OS navigation, file management, system utilities, standard shortcut keys (`Ctrl+C`, `Ctrl+V`, `Alt+Tab`, `Win+R`).
3. **MS Office Productivity Suite (`ms_office`):**
   - MS Word: Formatting, margins, tables, header/footer, mail merge.
   - MS Excel: Worksheets, formulas (`SUM`, `AVERAGE`, `VLOOKUP`, `IF`), charts.
   - MS PowerPoint: Slide layouts, transitions, animations.
4. **Networking & Internet (`networking_internet`):** LAN, WAN, IP addresses, DNS, HTTP/HTTPS, browsers, search engines, email protocols (SMTP, POP3, IMAP).
5. **Cybersecurity (`cybersecurity`):** Malware (viruses, worms, trojans), phishing, firewall, encryption, digital signatures, safe browsing habits.

### Descriptive Writing (`descriptive_writing`)
For descriptive paper simulations:
1. **Essay Writing (`essay_writing`):** 200–250 words on contemporary social, economic, governance, or technological topics.
2. **Letter & Application Writing (`letter_application_writing`):** 150–200 words on formal and informal correspondence (complaints, requests, official representations).

---

## 5. Verification & Acceptance Evidence

- `web/src/screens/Phase10ATopicEcosystem.test.tsx`:
  - `retrieves SSC CHSL Tier 1 taxonomy with exactly 4 standard CBT subjects`: **PASS**
  - `retrieves SSC CHSL Tier 2 taxonomy with Computer Knowledge and Descriptive Writing`: **PASS**
  - `preserves all Tier 1 subjects and topics in SSC CHSL Tier 1 catalog`: **PASS**
  - `renders SSC CHSL tier selector and updates breadcrumb when switching tiers`: **PASS**
- Scoring verification: Tier 1 (+2/-0.5) and Tier 2 (+3/-1) verified in `TopicPracticeScreen.tsx`.
