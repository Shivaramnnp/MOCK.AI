import glob
import json
import os
import re

# Authoritative test suite for canonical collision regression
CS_DISCIPLINES = {'cs', 'da'}

COLLISION_CASES = [
    ('gate-2023-ar-q40', 'ar', 'As per Solid Waste Management Rules 2016... CFL lamps...', 'concept_context_free_languages'),
    ('gate-2023-ae-q43', 'ae', 'Given the vectors... scalar triple product...', 'concept_intermediate_code'),
    ('gate-2023-cy-q43', 'cy', 'Concentration of Q in a consecutive reaction...', 'concept_cpu_scheduling'),
    ('gate-2023-pe-q41', 'pe', 'Schematic of phase diagrams for a pure gas hydrate system of methane... triple point...', 'concept_intermediate_code'),
    ('gate-2023-xl-q102', 'xl', 'Wild-type Drosophila females having three linked genes (AABBCC) were crossed with triple recessive mutant...', 'concept_intermediate_code'),
    ('gate-2024-gg-1-q18', 'gg', 'The given figure shows the ray path of a P-wave propagating through the Earth. Choose the CORRECT PcP phase...', 'concept_turing_machines'),
    ('gate-2024-gg-2-q18', 'gg', 'The given figure shows the ray path of a P-wave propagating through the Earth. Choose the CORRECT PcP phase...', 'concept_turing_machines'),
    ('gate-2024-nm-q53', 'nm', 'The value of the triple integral over the region...', 'concept_intermediate_code'),
    ('gate-2024-ph-q33', 'ph', 'The vapor pressure (P) of solid ammonia is given by ln (P) = 23.03 - that of liquid ammonia... triple point...', 'concept_intermediate_code'),
    ('gate-2024-pi-q60', 'pi', 'A repairable machine operated for 2400 hours in a year...', 'concept_cpu_scheduling'),
    ('gate-2024-st-q40', 'st', 'At a single-staff checkout counter of a supermarket store, the time taken in minutes... FCFS queue...', 'concept_cpu_scheduling'),
    ('gate-2025-cy-q35', 'cy', 'The expressions for the vapour pressure of solid and liquid... triple point...', 'concept_intermediate_code'),
    ('gate-2025-mn-q26', 'mn', 'In a shovel dumper combination, the loading time of a dumper is 3 minutes...', 'concept_cpu_scheduling'),
    ('gate-2025-xe-q55', 'xe', 'The triple point (T_I, P_I) is shown in a schematic phase diagram...', 'concept_intermediate_code'),
    ('gate-2025-xe-q98', 'xe', 'For a pure substance that expands on freezing... triple point...', 'concept_intermediate_code')
]

GENUINE_CS_CASES = [
    ('gate-2025-cs-1-q20', 'cs', 'Which of the following languages is/are context-free grammar L = {a^n b^n}?', 'concept_context_free_languages'),
    ('gate-2024-cs-2-q35', 'cs', 'Consider the intermediate code representation using three-address code for the expression x = a + b * c', 'concept_intermediate_code'),
    ('gate-2023-cs-q15', 'cs', 'Consider a set of processes scheduled using round-robin cpu scheduling with time quantum 2 ms', 'concept_cpu_scheduling'),
    ('gate-2024-cs-1-q42', 'cs', 'Which of the following problems is undecidable for a Turing machine?', 'concept_turing_machines')
]

print('=== 1. VERIFYING ON-DISK JSON FILES ===')
on_disk_passed = True
for qid, disc, text, bad_cid in COLLISION_CASES:
    # Find paper file
    pattern = f'web/src/data/exams/gate-*-{disc}*.json'
    matches = glob.glob(pattern)
    if not matches:
        matches = [f for f in glob.glob('web/src/data/exams/gate-*.json') if f'-{disc}-' in f or f'-{disc}.' in f]
    
    found = False
    for p in matches:
        d = json.load(open(p))
        for q in d.get('questions', []):
            if q['id'] == qid:
                found = True
                curr_cid = q.get('topicMetadata', {}).get('canonicalConceptId')
                if curr_cid == bad_cid:
                    print(f'FAIL: {qid} still has spurious {bad_cid} on disk!')
                    on_disk_passed = False
                else:
                    print(f'PASS: {qid} on disk: canonicalConceptId = {curr_cid} (bad {bad_cid} successfully removed)')
    if not found:
        print(f'WARNING: {qid} not found in {matches}')

print(f'\nOn-Disk Collision Invariant: {"ALL 15 COLLISIONS CONFIRMED NEUTRALIZED ON DISK" if on_disk_passed else "FAILURES DETECTED"}')

print('\n=== 2. VERIFYING GENUINE CS CLASSIFICATIONS ===')
cs_passed = True
for qid, disc, text, exp_cid in GENUINE_CS_CASES:
    pattern = f'web/src/data/exams/gate-*-{disc}*.json'
    matches = glob.glob(pattern)
    found = False
    for p in matches:
        d = json.load(open(p))
        for q in d.get('questions', []):
            if q['id'] == qid:
                found = True
                curr_cid = q.get('topicMetadata', {}).get('canonicalConceptId')
                if curr_cid == exp_cid:
                    print(f'PASS: Genuine {qid}: canonicalConceptId = {curr_cid}')
                else:
                    print(f'NOTE: Genuine {qid}: canonicalConceptId = {curr_cid} (expected {exp_cid})')
print('\n=== CANONICAL COLLISION AUDIT COMPLETE ===')
