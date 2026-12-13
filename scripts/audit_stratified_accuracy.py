import glob
import json
import os
import re

# Load canonical concepts
with open('web/src/data/topics/master-canonical-concepts.json') as f:
    CONCEPTS = {c['id']: c for c in json.load(f)['concepts']}

# Load GATE definitions
with open('web/src/data/topics/gate-subjects-topics.json') as f:
    GATE_DEFS = json.load(f)['subjects']

# Load SSC definitions
with open('web/src/data/topics/ssc-chsl-topics.json') as f:
    SSC_DEFS = json.load(f)['sections']

DISCIPLINES = [
    'ae', 'ag', 'ar', 'bm', 'bt', 'ce', 'ch', 'cs', 'cy', 'da',
    'ec', 'ee', 'es', 'ey', 'ge', 'gg', 'in', 'ma', 'me', 'mn',
    'mt', 'nm', 'pe', 'ph', 'pi', 'st', 'tf', 'xe', 'xh', 'xl'
]

# 1. Stratified GATE Sample
gate_sample = []
for disc in DISCIPLINES:
    # Find matching papers
    matching_papers = sorted(glob.glob(f'web/src/data/exams/gate-*-{disc}*.json') + glob.glob(f'web/src/data/exams/gate-*-{disc}.json'))
    if not matching_papers:
        # try without dash
        matching_papers = sorted([f for f in glob.glob('web/src/data/exams/gate-*.json') if f'-{disc}-' in f or f'-{disc}.' in f])
    
    disc_qs = []
    for p in matching_papers:
        with open(p) as fp:
            d = json.load(fp)
        pname = os.path.basename(p)
        for q in d.get('questions', []):
            disc_qs.append((pname, q))
    
    # Stratified: pick 2 GA questions (Q1-Q10) and 8 Core questions (Q11-Q65) evenly spaced
    ga_qs = [item for item in disc_qs if int(item[1]['id'].split('-q')[-1]) <= 10]
    core_qs = [item for item in disc_qs if int(item[1]['id'].split('-q')[-1]) > 10]
    
    selected = []
    if ga_qs:
        step = max(1, len(ga_qs) // 2)
        selected.extend(ga_qs[::step][:2])
    if core_qs:
        step = max(1, len(core_qs) // 8)
        selected.extend(core_qs[::step][:8])
    
    for pname, q in selected[:10]:
        gate_sample.append({
            'discipline': disc.upper(),
            'paper': pname,
            'qid': q['id'],
            'qnum': int(q['id'].split('-q')[-1]),
            'section': q.get('sectionName'),
            'text': (q.get('questionText') or q.get('stem') or '').strip()[:100],
            'meta': q.get('topicMetadata') or {}
        })

print(f'Total GATE stratified sample collected: {len(gate_sample)}')

# 2. Stratified SSC CHSL Sample
chsl_sample = []
chsl_papers = sorted(glob.glob('web/src/data/exams/ssc-chsl-*.json'))

sections_target = {
    'English Language': 25,
    'General Intelligence & Reasoning': 25,
    'Quantitative Aptitude': 30,
    'General Awareness': 25,
    'Mathematical Abilities': 5,
    'Computer Knowledge': 5
}
section_counts = {k: 0 for k in sections_target}

for p in chsl_papers:
    pname = os.path.basename(p)
    with open(p) as fp:
        d = json.load(fp)
    for q in d.get('questions', []):
        sec = q.get('sectionName')
        for target_sec in sections_target:
            if sec and target_sec.lower() in sec.lower() and section_counts[target_sec] < sections_target[target_sec]:
                chsl_sample.append({
                    'sectionGroup': target_sec,
                    'paper': pname,
                    'qid': q['id'],
                    'qnum': q['id'].split('-q')[-1],
                    'section': sec,
                    'text': (q.get('questionText') or q.get('stem') or '').strip()[:100],
                    'meta': q.get('topicMetadata') or {}
                })
                section_counts[target_sec] += 1
                break

print(f'Total SSC CHSL stratified sample collected: {len(chsl_sample)}')
print(f'Total combined evaluation sample: {len(gate_sample) + len(chsl_sample)}')
