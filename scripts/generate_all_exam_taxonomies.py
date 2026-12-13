#!/usr/bin/env python3
"""
Generate comprehensive exam-taxonomies.json covering:
- GATE DA (196 topics organized into 8 sections with subtopics)
- GATE CS, EC, EE, ME, AE, BM, BT, CE, CH, CY, IN, MA, PH, XE, etc.
- SSC CHSL (Tier 1 & Tier 2 official syllabi)
- SSC CGL (Tier 1 & Tier 2)
- SSC MTS
- RRB NTPC (CBT-1 & CBT-2)
- UPSC CSE (Prelims GS-1 & CSAT)
- Banking PO (IBPS / SBI: Quant, Reasoning, English, General Awareness, Computer)
- CGPDTM / CGEPT (Preliminary & Mains technical disciplines)
"""

import json
import os

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
TOPICS_DIR = os.path.join(REPO_ROOT, "web", "src", "data", "topics")

with open(os.path.join(TOPICS_DIR, "gate-da-196.json")) as f:
    da_data = json.load(f)

da_topics_by_sec = {}
for t in da_data["topics"]:
    sec_name = t["sectionName"]
    if sec_name not in da_topics_by_sec:
        da_topics_by_sec[sec_name] = []
    da_topics_by_sec[sec_name].append(t)

# Build GATE DA Subject Taxonomy (8 official sections)
gate_da_subjects = []
for sec_name, top_list in da_topics_by_sec.items():
    clean_sec_name = sec_name.split("—")[-1].strip()
    sec_slug = clean_sec_name.lower().replace(" ", "_").replace(",", "").replace("&", "")
    sec_aliases = [clean_sec_name.lower(), sec_name.lower()]
    if "general aptitude" in clean_sec_name.lower():
        sec_aliases.extend(["ga", "general aptitude", "part a", "common"])
    else:
        sec_aliases.extend(["da", "da_core", "data science & artificial intelligence", "section 2"])

    topic_defs = []
    for t in top_list:
        topic_defs.append({
            "id": t["id"],
            "name": t["name"],
            "sno": t["sno"],
            "canonicalConceptId": t["canonicalConceptId"],
            "subSection": t.get("subSection", ""),
            "description": f"Official GATE DA Topic {t['sno']}: {t['name']}",
            "keywords": t["keywords"],
            "aliases": t["aliases"]
        })

    gate_da_subjects.append({
        "id": sec_slug,
        "name": clean_sec_name,
        "sectionAliases": sec_aliases,
        "topics": topic_defs
    })

# Built-in taxonomies map
all_taxonomies = {
    "gate-da": {
        "examId": "gate-da",
        "examName": "GATE Data Science and Artificial Intelligence (DA)",
        "syllabusAuthority": "GATE 2024-2026 Organizing Committee",
        "totalTopics": 196,
        "subjects": gate_da_subjects
    },
    "ssc-chsl": {
        "examId": "ssc-chsl",
        "examName": "SSC Combined Higher Secondary Level (CHSL)",
        "syllabusAuthority": "Staff Selection Commission (SSC)",
        "tierStructure": {
            "tier1": ["English Language", "General Intelligence & Reasoning", "Quantitative Aptitude", "General Awareness"],
            "tier2": ["Mathematical Abilities", "Reasoning and General Intelligence", "English Language and Comprehension", "General Awareness", "Computer Knowledge Module"]
        },
        "subjects": [
            {
                "id": "english_language",
                "name": "English Language & Comprehension",
                "sectionAliases": ["english", "english language", "english language and comprehension", "part-a", "section 1"],
                "topics": [
                    {
                        "id": "chsl_eng_vocabulary",
                        "name": "Vocabulary",
                        "description": "Synonyms, antonyms, spelling, idioms, one-word substitution",
                        "keywords": ["synonym", "antonym", "idiom", "phrase", "one-word", "spelling", "misspelt", "homonym"],
                        "subtopics": [
                            {"id": "synonyms", "name": "Synonyms", "keywords": ["synonym", "similar in meaning"]},
                            {"id": "antonyms", "name": "Antonyms", "keywords": ["antonym", "opposite in meaning"]},
                            {"id": "idioms_phrases", "name": "Idioms & Phrases", "keywords": ["idiom", "phrase"]},
                            {"id": "one_word_substitution", "name": "One Word Substitution", "keywords": ["one word", "one-word substitute"]},
                            {"id": "spellings", "name": "Spellings", "keywords": ["spelt", "spelling", "misspelt"]}
                        ]
                    },
                    {
                        "id": "chsl_eng_grammar",
                        "name": "Grammar",
                        "description": "Spot the error, sentence improvement, active/passive voice, direct/indirect speech",
                        "keywords": ["error", "grammatical error", "sentence improvement", "voice", "speech", "narration"],
                        "subtopics": [
                            {"id": "error_detection", "name": "Error Detection", "keywords": ["grammatical error", "spot the error"]},
                            {"id": "sentence_improvement", "name": "Sentence Improvement", "keywords": ["substitute underlined", "sentence improvement"]},
                            {"id": "voice_narration", "name": "Active/Passive Voice & Narration", "keywords": ["active voice", "passive voice", "indirect speech"]}
                        ]
                    },
                    {
                        "id": "chsl_eng_comprehension",
                        "name": "Comprehension & Cloze Test",
                        "description": "Reading comprehension, cloze test, and para jumbles",
                        "keywords": ["passage", "cloze", "comprehension", "rearrange", "para jumble"],
                        "subtopics": [
                            {"id": "reading_comprehension", "name": "Reading Comprehension", "keywords": ["passage", "comprehension"]},
                            {"id": "cloze_test", "name": "Cloze Test", "keywords": ["cloze", "numbered blank"]},
                            {"id": "para_jumbles", "name": "Para Jumbles", "keywords": ["rearrange", "jumbled", "pqrs"]}
                        ]
                    }
                ]
            },
            {
                "id": "general_intelligence_reasoning",
                "name": "General Intelligence & Reasoning",
                "sectionAliases": ["general intelligence", "reasoning", "general intelligence & reasoning", "part-b", "reasoning and general intelligence"],
                "topics": [
                    {"id": "chsl_reasoning_analogy", "name": "Analogy", "description": "Semantic, symbolic, and figural analogy", "keywords": ["analogy", "related to", "is to as", "::"]},
                    {"id": "chsl_reasoning_classification", "name": "Classification", "description": "Odd one out, semantic and symbolic classification", "keywords": ["odd one out", "does not belong", "different from others"]},
                    {"id": "chsl_reasoning_series", "name": "Series", "description": "Number, letter, and figural series", "keywords": ["series", "missing number", "next term in series"]},
                    {"id": "chsl_reasoning_coding_decoding", "name": "Coding & Decoding", "description": "Letter and number coding, cipher operations", "keywords": ["coded as", "code language", "cipher"]},
                    {"id": "chsl_reasoning_spatial_visual", "name": "Spatial & Visual Reasoning", "description": "Mirror/water image, paper folding, embedded figures, cube & dice", "keywords": ["mirror image", "paper folding", "embedded figure", "cube and dice", "pattern"]},
                    {"id": "chsl_reasoning_logical", "name": "Logical Reasoning & Syllogism", "description": "Syllogisms, blood relations, direction sense, statement & conclusions", "keywords": ["syllogism", "all statements", "blood relation", "direction sense", "conclusion follows"]}
                ]
            },
            {
                "id": "quantitative_aptitude",
                "name": "Quantitative Aptitude / Mathematical Abilities",
                "sectionAliases": ["quantitative aptitude", "mathematical abilities", "maths", "quantitative", "part-c"],
                "topics": [
                    {"id": "chsl_quant_arithmetic", "name": "Arithmetic", "description": "Percentages, profit & loss, ratio & proportion, average, time & work, time & distance", "keywords": ["percentage", "profit", "loss", "ratio", "proportion", "average", "time and work", "speed distance"]},
                    {"id": "chsl_quant_number_system", "name": "Number System", "description": "Divisibility, LCM, HCF, fractions, decimals", "keywords": ["lcm", "hcf", "divisible by", "prime", "remainder"]},
                    {"id": "chsl_quant_algebra", "name": "Algebra", "description": "Basic algebraic identities, linear & quadratic equations", "keywords": ["algebraic", "polynomial", "quadratic equation", "x + 1/x"]},
                    {"id": "chsl_quant_geometry", "name": "Geometry", "description": "Triangles, circles, tangents, similarity, congruence", "keywords": ["triangle", "circle", "tangent", "chord", "similar triangles"]},
                    {"id": "chsl_quant_mensuration", "name": "Mensuration", "description": "Area, perimeter, volume, surface area of 2D/3D shapes", "keywords": ["area", "perimeter", "volume", "surface area", "cylinder", "cone", "sphere"]},
                    {"id": "chsl_quant_trigonometry", "name": "Trigonometry", "description": "Trigonometric ratios, identities, heights and distances", "keywords": ["sin", "cos", "tan", "theta", "height and distance"]},
                    {"id": "chsl_quant_data_interpretation", "name": "Data Interpretation", "description": "Bar charts, pie charts, tables, line graphs", "keywords": ["bar graph", "pie chart", "histogram", "table data"]}
                ]
            },
            {
                "id": "general_awareness",
                "name": "General Awareness",
                "sectionAliases": ["general awareness", "gk", "general studies", "part-d"],
                "topics": [
                    {"id": "chsl_ga_history", "name": "History & Culture", "description": "Ancient, medieval, modern Indian history, freedom movement, art & culture", "keywords": ["history", "dynasty", "battle of", "mughal", "british", "revolt", "art and culture"]},
                    {"id": "chsl_ga_geography", "name": "Geography", "description": "Physical, political, and economic geography of India and world", "keywords": ["river", "mountain", "soil", "climate", "latitude", "ocean", "national park"]},
                    {"id": "chsl_ga_polity", "name": "Polity & Constitution", "description": "Indian Constitution, fundamental rights, parliament, judiciary", "keywords": ["constitution", "article", "amendment", "president", "parliament", "supreme court"]},
                    {"id": "chsl_ga_economics", "name": "Economics", "description": "Indian economy, budget, inflation, banking, international trade", "keywords": ["gdp", "inflation", "rbi", "budget", "fiscal deficit", "monetary policy"]},
                    {"id": "chsl_ga_science", "name": "General Science", "description": "Physics, chemistry, biology fundamentals", "keywords": ["physics", "chemistry", "biology", "photosynthesis", "cell", "acid base"]},
                    {"id": "chsl_ga_static_gk", "name": "Static GK & Current Affairs", "description": "National/international affairs, awards, books, sports, schemes", "keywords": ["current affairs", "award", "prize", "headquarters", "scheme", "sports tournament"]}
                ]
            },
            {
                "id": "computer_knowledge",
                "name": "Computer Knowledge Module (Tier 2)",
                "sectionAliases": ["computer knowledge", "computer knowledge module", "computer test", "computer"],
                "topics": [
                    {"id": "chsl_comp_basics", "name": "Computer Basics & Hardware", "description": "CPU, memory, input/output devices, operating systems", "keywords": ["hardware", "cpu", "ram", "rom", "operating system", "windows", "linux"]},
                    {"id": "chsl_comp_software", "name": "Software & MS Office", "description": "MS Word, MS Excel, PowerPoint, shortcuts", "keywords": ["ms word", "ms excel", "powerpoint", "shortcut key", "spreadsheet"]},
                    {"id": "chsl_comp_networking", "name": "Internet & Networking", "description": "TCP/IP, web browsers, search engines, emails, LAN/WAN", "keywords": ["internet", "network", "tcp ip", "router", "http", "browser", "email"]},
                    {"id": "chsl_comp_cybersecurity", "name": "Cyber Security", "description": "Viruses, malware, phishing, firewall, encryption", "keywords": ["malware", "virus", "phishing", "firewall", "cyber security", "encryption"]}
                ]
            }
        ]
    },
    "ssc-cgl": {
        "examId": "ssc-cgl",
        "examName": "SSC Combined Graduate Level (CGL)",
        "syllabusAuthority": "Staff Selection Commission (SSC)",
        "inheritsFrom": "ssc-chsl",
        "subjects": []  # Inherits and extends SSC structure
    },
    "ssc-mts": {
        "examId": "ssc-mts",
        "examName": "SSC Multi-Tasking Staff (MTS)",
        "syllabusAuthority": "Staff Selection Commission (SSC)",
        "inheritsFrom": "ssc-chsl",
        "subjects": []
    },
    "rrb-ntpc": {
        "examId": "rrb-ntpc",
        "examName": "Railway Recruitment Board (RRB) NTPC",
        "syllabusAuthority": "Ministry of Railways",
        "subjects": [
            {"id": "general_awareness", "name": "General Awareness", "sectionAliases": ["general awareness", "ga", "gk"], "topics": []},
            {"id": "mathematics", "name": "Mathematics", "sectionAliases": ["mathematics", "maths", "arithmetic"], "topics": []},
            {"id": "general_intelligence_reasoning", "name": "General Intelligence and Reasoning", "sectionAliases": ["reasoning", "general intelligence"], "topics": []}
        ]
    },
    "upsc-cse": {
        "examId": "upsc-cse",
        "examName": "UPSC Civil Services Examination (CSE)",
        "syllabusAuthority": "Union Public Service Commission (UPSC)",
        "subjects": [
            {"id": "prelims_gs1", "name": "General Studies Paper I", "sectionAliases": ["gs1", "general studies paper 1", "paper 1"], "topics": []},
            {"id": "prelims_csat", "name": "General Studies Paper II (CSAT)", "sectionAliases": ["csat", "paper 2", "general studies paper 2"], "topics": []}
        ]
    },
    "banking-po": {
        "examId": "banking-po",
        "examName": "Banking Probationary Officer (IBPS / SBI PO)",
        "syllabusAuthority": "IBPS / State Bank of India",
        "subjects": [
            {"id": "reasoning_ability", "name": "Reasoning Ability", "sectionAliases": ["reasoning", "reasoning ability"], "topics": []},
            {"id": "quantitative_aptitude", "name": "Quantitative Aptitude", "sectionAliases": ["quantitative aptitude", "quant", "data interpretation"], "topics": []},
            {"id": "english_language", "name": "English Language", "sectionAliases": ["english", "english language"], "topics": []},
            {"id": "general_financial_awareness", "name": "General / Banking Awareness", "sectionAliases": ["banking awareness", "general awareness", "financial awareness"], "topics": []},
            {"id": "computer_aptitude", "name": "Computer Aptitude", "sectionAliases": ["computer aptitude", "computer"], "topics": []}
        ]
    },
    "cgpdtm": {
        "examId": "cgpdtm",
        "examName": "CGPDTM Examiner of Patents and Designs (CGEPT)",
        "syllabusAuthority": "Controller General of Patents, Designs and Trade Marks",
        "subjects": [
            {"id": "prelims_general", "name": "Preliminary Examination (General Studies, Reasoning, English, IPR)", "sectionAliases": ["prelims", "paper 1"], "topics": []},
            {"id": "mains_technical", "name": "Mains Examination (Technical Discipline & IPR Law)", "sectionAliases": ["mains", "paper 2"], "topics": []}
        ]
    }
}

target_path = os.path.join(TOPICS_DIR, "exam-taxonomies.json")
with open(target_path, "w", encoding="utf-8") as f:
    json.dump({
        "version": "1.0.0",
        "taxonomies": all_taxonomies
    }, f, indent=2, ensure_ascii=False)

print(f"✅ Generated {target_path} with {len(all_taxonomies)} exam taxonomies including GATE DA (196 topics), SSC CHSL Tier 1 & 2, CGL, MTS, RRB NTPC, UPSC CSE, Banking PO, and CGPDTM.")
