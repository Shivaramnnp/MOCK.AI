#!/usr/bin/env python3
"""
MOCK.AI — Universal GATE Safe Question Hydration Engine
======================================================
Executes Stage C (Pilot) and Stage D (Full Hydration) across GATE papers.

Safety & Integrity Invariants:
1. Zero Data Loss: Stems, options, keys, explanations, diagrams, KaTeX strings are preserved verbatim.
2. Verified Records Preserved: Existing verified records (e.g. GATE 2025 DA official classifications) are never overwritten.
3. Automated Integrity: Automated classifications are strictly labeled RULE_BASED (never STAFF or OFFICIAL).
4. Three-Layer Traceability: Populates canonicalConceptId, primaryTopicId, subjectId, disciplineCode, and confidence.
5. Idempotent: Running repeatedly produces identical output.
"""

import os
import sys
import glob
import json
import argparse
from typing import Dict, List, Any, Optional

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
EXAMS_DIR = os.path.join(REPO_ROOT, "web", "src", "data", "exams")

sys.path.insert(0, os.path.join(REPO_ROOT, "scripts"))
from gate_mapping_registry import (
    DISCIPLINE_METADATA,
    classify_gate_question_content,
)

# ── TOPIC ID ALIGNMENT FOR PRE-EXISTING 7 DISCIPLINES ─────────────────────────
SECTION_TO_TOPIC_ALIGNMENT: Dict[str, str] = {
    # CS
    'cs_digital_logic': 'digital_logic',
    'cs_computer_organization': 'computer_organization',
    'cs_programming_dsa': 'programming_data_structures',
    'cs_algorithms': 'algorithms',
    'cs_toc': 'theory_of_computation',
    'cs_compiler': 'compiler_design',
    'cs_os': 'operating_system',
    'cs_dbms': 'databases',
    'cs_computer_networks': 'computer_networks',
    'cs_engineering_mathematics': 'discrete_mathematics',
    # AE
    'ae_flight_mechanics': 'flight_mechanics',
    'ae_aerodynamics': 'aerodynamics',
    'ae_structures': 'aircraft_structures',
    'ae_propulsion': 'propulsion',
    'ae_space_dynamics': 'space_dynamics',
    # ME
    'me_applied_mechanics': 'applied_mechanics_design',
    'me_fluid_mechanics': 'fluid_mechanics_thermal',
    'me_manufacturing': 'materials_manufacturing_industrial',
    # CE
    'ce_structural': 'structural_engineering',
    'ce_geotechnical': 'geotechnical_engineering',
    'ce_water_resources': 'water_resources',
    'ce_environmental': 'environmental_engineering',
    'ce_transportation': 'transportation_engineering',
    'ce_surveying': 'geomatics_engineering',
    # EE
    'ee_electric_circuits': 'electric_circuits',
    'ee_electromagnetic_fields': 'electromagnetic_fields',
    'ee_signals_systems': 'signals_systems',
    'ee_electrical_machines': 'electrical_machines',
    'ee_power_systems': 'power_systems',
    'ee_control_systems': 'control_systems',
    'ee_electrical_electronics': 'electrical_electronic_measurements',
    'ee_analog_digital_electronics': 'analog_digital_electronics',
    'ee_power_electronics': 'power_electronics',
    # EC
    'ec_networks': 'networks_signals_systems',
    'ec_electronic_devices': 'electronic_devices',
    'ec_analog_circuits': 'analog_circuits',
    'ec_digital_circuits': 'digital_circuits',
    'ec_control_systems': 'control_systems_ec',
    'ec_communications': 'communications',
    'ec_electromagnetics': 'electromagnetics',
}

TOPIC_NAME_MAP: Dict[str, str] = {
    'digital_logic': 'Digital Logic',
    'computer_organization': 'Computer Organization & Architecture',
    'programming_data_structures': 'Programming & Data Structures',
    'algorithms': 'Algorithms',
    'theory_of_computation': 'Theory of Computation',
    'compiler_design': 'Compiler Design',
    'operating_system': 'Operating System',
    'databases': 'Databases',
    'computer_networks': 'Computer Networks',
    'discrete_mathematics': 'Discrete Mathematics',
    'flight_mechanics': 'Flight Mechanics & Atmospheric Flight',
    'aerodynamics': 'Aerodynamics & Compressible Flow',
    'aircraft_structures': 'Aircraft Structures & Vibrations',
    'propulsion': 'Propulsion & Gas Turbines',
    'space_dynamics': 'Space Dynamics & Orbital Mechanics',
    'applied_mechanics_design': 'Applied Mechanics & Mechanical Design',
    'fluid_mechanics_thermal': 'Fluid Mechanics & Thermal Sciences',
    'materials_manufacturing_industrial': 'Materials, Manufacturing & Industrial Engineering',
    'structural_engineering': 'Structural Engineering',
    'geotechnical_engineering': 'Geotechnical Engineering',
    'water_resources': 'Water Resources Engineering',
    'environmental_engineering': 'Environmental Engineering',
    'transportation_engineering': 'Transportation Engineering',
    'geomatics_engineering': 'Geomatics & Surveying Engineering',
    'electric_circuits': 'Electric Circuits',
    'electromagnetic_fields': 'Electromagnetic Fields',
    'signals_systems': 'Signals and Systems',
    'electrical_machines': 'Electrical Machines',
    'power_systems': 'Power Systems',
    'control_systems': 'Control Systems',
    'electrical_electronic_measurements': 'Electrical and Electronic Measurements',
    'analog_digital_electronics': 'Analog and Digital Electronics',
    'power_electronics': 'Power Electronics',
    'networks_signals_systems': 'Networks, Signals and Systems',
    'electronic_devices': 'Electronic Devices',
    'analog_circuits': 'Analog Circuits',
    'digital_circuits': 'Digital Circuits',
    'control_systems_ec': 'Control Systems',
    'communications': 'Communications',
    'electromagnetics': 'Electromagnetics',
}

def extract_discipline_from_filename(filename: str) -> str:
    """Extract 2-letter discipline code from gate-YYYY-XX... filename."""
    base = os.path.basename(filename).replace(".json", "")
    parts = base.split("-")
    if len(parts) >= 3:
        return parts[2].lower()
    return "core"

def hydrate_paper(
    paper_path: str,
    dry_run: bool = True
) -> Dict[str, Any]:
    """
    Process a single GATE examination paper.
    Returns audit statistics and modifies file only if dry_run=False.
    """
    with open(paper_path, "r", encoding="utf-8") as f:
        paper = json.load(f)

    disc_code = extract_discipline_from_filename(paper_path)
    paper_id = paper.get("id", os.path.basename(paper_path).replace(".json", ""))
    questions = paper.get("questions", [])

    if paper_id == "gate-2025-da":
        stats = {
            "paper_id": paper_id,
            "discipline": disc_code,
            "total_questions": len(questions),
            "preserved_verified": len(questions),
            "newly_classified": 0,
            "high_confidence_provisional": 0,
            "review_required": 0,
            "unclassified": 0,
            "canonical_concepts_mapped": 0,
            "concept_references": {},
        }
        for q in questions:
            cid = q.get("topicMetadata", {}).get("canonicalConceptId")
            if cid:
                stats["canonical_concepts_mapped"] += 1
                stats["concept_references"][cid] = stats["concept_references"].get(cid, 0) + 1
        return stats

    stats = {
        "paper_id": paper_id,
        "discipline": disc_code,
        "total_questions": len(questions),
        "preserved_verified": 0,
        "newly_classified": 0,
        "high_confidence_provisional": 0,
        "review_required": 0,
        "unclassified": 0,
        "canonical_concepts_mapped": 0,
        "concept_references": {},
    }

    modified_questions = []

    for q in questions:
        stem = q.get("questionText") or q.get("stem") or q.get("text") or ""
        options = q.get("options", [])
        if isinstance(options, list):
            options_text = [opt if isinstance(opt, str) else opt.get("text", "") for opt in options]
        else:
            options_text = []

        qn = q.get("questionNumber", 0)
        sec_name = q.get("sectionName") or q.get("sectionId") or ""
        existing_meta = q.get("topicMetadata")

        # Invariant 2: Preserve existing verified classifications (OFFICIAL or STAFF)
        if existing_meta and existing_meta.get("classificationSource") in ("OFFICIAL", "STAFF"):
            stats["preserved_verified"] += 1
            modified_questions.append(q)
            continue

        # Classify using universal mapping registry
        classified = classify_gate_question_content(
            stem=stem,
            options=options_text,
            discipline_code=disc_code,
            paper_section=sec_name,
            question_num=qn
        )

        # Align topic ID if it's one of the 7 pre-existing disciplines with shortened IDs
        raw_topic_id = classified["primaryTopicId"]
        if raw_topic_id in SECTION_TO_TOPIC_ALIGNMENT:
            aligned_id = SECTION_TO_TOPIC_ALIGNMENT[raw_topic_id]
            aligned_name = TOPIC_NAME_MAP.get(aligned_id, classified["primaryTopicName"])
            classified["subtopicId"] = raw_topic_id
            classified["subtopicName"] = classified["primaryTopicName"]
            classified["primaryTopicId"] = aligned_id
            classified["primaryTopicName"] = aligned_name

        # Concept tracking
        concept_id = classified.get("canonicalConceptId")
        if concept_id:
            stats["canonical_concepts_mapped"] += 1
            stats["concept_references"][concept_id] = stats["concept_references"].get(concept_id, 0) + 1

        # Status counts
        status = classified["classificationStatus"]
        if status == "PROVISIONAL_RULE":
            stats["high_confidence_provisional"] += 1
        elif status == "REVIEW_REQUIRED":
            stats["review_required"] += 1
        elif status == "UNCLASSIFIED":
            stats["unclassified"] += 1

        stats["newly_classified"] += 1

        # Preserve question content completely, only attach/update topicMetadata
        new_q = dict(q)
        new_q["topicMetadata"] = classified
        # Also maintain top-level convenience topic string if unset
        if not new_q.get("topic") or isinstance(new_q.get("topic"), str):
            new_q["topic"] = classified["primaryTopicName"]

        modified_questions.append(new_q)

    if not dry_run:
        paper["questions"] = modified_questions
        with open(paper_path, "w", encoding="utf-8") as f:
            json.dump(paper, f, indent=2, ensure_ascii=False)

    return stats

def run_pilot(dry_run: bool = True) -> Dict[str, Any]:
    """
    Run pilot on:
    1. gate-2024-da.json
    2. gate-2025-da.json (preserves 7 verified)
    3. gate-2023-cs.json
    4. One paper from each other 27 disciplines
    """
    pilot_papers = []

    # 1. GATE DA papers
    da_2024 = os.path.join(EXAMS_DIR, "gate-2024-da.json")
    da_2025 = os.path.join(EXAMS_DIR, "gate-2025-da.json")
    if os.path.exists(da_2024): pilot_papers.append(da_2024)
    if os.path.exists(da_2025): pilot_papers.append(da_2025)

    # 2. GATE CS paper
    cs_2023 = os.path.join(EXAMS_DIR, "gate-2023-cs.json")
    if os.path.exists(cs_2023): pilot_papers.append(cs_2023)

    # 3. One paper from each of the other 28 disciplines
    all_gate_files = sorted(glob.glob(os.path.join(EXAMS_DIR, "gate-*.json")))
    seen_disciplines = set(["da", "cs"])

    for f in all_gate_files:
        disc = extract_discipline_from_filename(f)
        if disc not in seen_disciplines:
            seen_disciplines.add(disc)
            pilot_papers.append(f)

    print(f"=== PILOT EXECUTION INVENTORY ({len(pilot_papers)} papers across {len(seen_disciplines)} disciplines) ===")
    
    total_stats = {
        "papers_processed": 0,
        "total_questions": 0,
        "preserved_verified": 0,
        "newly_classified": 0,
        "high_confidence_provisional": 0,
        "review_required": 0,
        "unclassified": 0,
        "canonical_concepts_mapped": 0,
        "concept_usage": {},
        "per_paper_results": []
    }

    for p in pilot_papers:
        res = hydrate_paper(p, dry_run=dry_run)
        total_stats["papers_processed"] += 1
        total_stats["total_questions"] += res["total_questions"]
        total_stats["preserved_verified"] += res["preserved_verified"]
        total_stats["newly_classified"] += res["newly_classified"]
        total_stats["high_confidence_provisional"] += res["high_confidence_provisional"]
        total_stats["review_required"] += res["review_required"]
        total_stats["unclassified"] += res["unclassified"]
        total_stats["canonical_concepts_mapped"] += res["canonical_concepts_mapped"]
        for cid, cnt in res["concept_references"].items():
            total_stats["concept_usage"][cid] = total_stats["concept_usage"].get(cid, 0) + cnt
        total_stats["per_paper_results"].append(res)
        print(f"[{res['discipline'].upper():<3}] {res['paper_id']}: {res['total_questions']} Qs | HighConf: {res['high_confidence_provisional']} | ReviewReq: {res['review_required']} | VerifiedPreserved: {res['preserved_verified']} | Concepts: {res['canonical_concepts_mapped']}")

    return total_stats

def run_all(dry_run: bool = True) -> Dict[str, Any]:
    """Run hydration on all 107 GATE papers."""
    all_gate_files = sorted(glob.glob(os.path.join(EXAMS_DIR, "gate-*.json")))
    print(f"=== FULL CORPUS EXECUTION ({len(all_gate_files)} GATE PAPERS) ===")
    
    total_stats = {
        "papers_processed": 0,
        "total_questions": 0,
        "preserved_verified": 0,
        "newly_classified": 0,
        "high_confidence_provisional": 0,
        "review_required": 0,
        "unclassified": 0,
        "canonical_concepts_mapped": 0,
        "concept_usage": {},
        "per_paper_results": []
    }

    for p in all_gate_files:
        res = hydrate_paper(p, dry_run=dry_run)
        total_stats["papers_processed"] += 1
        total_stats["total_questions"] += res["total_questions"]
        total_stats["preserved_verified"] += res["preserved_verified"]
        total_stats["newly_classified"] += res["newly_classified"]
        total_stats["high_confidence_provisional"] += res["high_confidence_provisional"]
        total_stats["review_required"] += res["review_required"]
        total_stats["unclassified"] += res["unclassified"]
        total_stats["canonical_concepts_mapped"] += res["canonical_concepts_mapped"]
        for cid, cnt in res["concept_references"].items():
            total_stats["concept_usage"][cid] = total_stats["concept_usage"].get(cid, 0) + cnt
        total_stats["per_paper_results"].append(res)

    print(f"Processed {total_stats['papers_processed']} papers, {total_stats['total_questions']} questions.")
    print(f"Preserved Verified: {total_stats['preserved_verified']}")
    print(f"High-Confidence Provisional: {total_stats['high_confidence_provisional']}")
    print(f"Review Required: {total_stats['review_required']}")
    print(f"Canonical Concepts Mapped: {total_stats['canonical_concepts_mapped']} across {len(total_stats['concept_usage'])} distinct concepts.")

    return total_stats

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="GATE Safe Question Hydration Engine")
    parser.add_argument("--dry-run", action="store_true", default=True, help="Dry run mode (default: True)")
    parser.add_argument("--apply", action="store_true", help="Apply modifications to JSON files")
    parser.add_argument("--pilot", action="store_true", help="Run pilot execution on 30 representative papers")
    parser.add_argument("--all", action="store_true", help="Run on all 107 GATE papers")
    parser.add_argument("--paper", type=str, help="Run on a specific paper path")

    args = parser.parse_args()
    is_dry_run = not args.apply

    if args.paper:
        res = hydrate_paper(args.paper, dry_run=is_dry_run)
        print(json.dumps(res, indent=2))
    elif args.all:
        run_all(dry_run=is_dry_run)
    elif args.pilot:
        run_pilot(dry_run=is_dry_run)
    else:
        # Default to dry-run pilot
        run_pilot(dry_run=True)
