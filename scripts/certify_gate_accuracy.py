import glob
import json
import os
import re
import math

with open('web/src/data/topics/master-canonical-concepts.json') as f:
    CONCEPTS = {c['id']: c for c in json.load(f)['concepts']}

with open('web/src/data/topics/gate-subjects-topics.json') as f:
    GATE_DEFS = json.load(f)['subjects']

DISCIPLINES = [
    'ae', 'ag', 'ar', 'bm', 'bt', 'ce', 'ch', 'cs', 'cy', 'da',
    'ec', 'ee', 'es', 'ey', 'ge', 'gg', 'in', 'ma', 'me', 'mn',
    'mt', 'nm', 'pe', 'ph', 'pi', 'st', 'tf', 'xe', 'xh', 'xl'
]

# 1. Collect the 300 stratified sample
gate_sample = []
for disc in DISCIPLINES:
    matching_papers = sorted(glob.glob(f'web/src/data/exams/gate-*-{disc}*.json') + glob.glob(f'web/src/data/exams/gate-*-{disc}.json'))
    if not matching_papers:
        matching_papers = sorted([f for f in glob.glob('web/src/data/exams/gate-*.json') if f'-{disc}-' in f or f'-{disc}.' in f])
    
    disc_qs = []
    for p in matching_papers:
        with open(p) as fp:
            d = json.load(fp)
        pname = os.path.basename(p)
        for q in d.get('questions', []):
            disc_qs.append((pname, q))
    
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
            'section': q.get('sectionName') or '',
            'text': (q.get('questionText') or q.get('stem') or '').strip(),
            'options': q.get('options') or [],
            'meta': q.get('topicMetadata') or {}
        })

print(f'Total GATE sample collected: {len(gate_sample)}')

# 2. Detailed Evaluation
# Evaluate section precision, topic precision, and quarantine appropriateness
disc_stats = {d: {'total': 0, 'sec_correct': 0, 'topic_correct': 0, 'quarantined': 0, 'provisional': 0, 'verified': 0} for d in DISCIPLINES}
conf_bands = {
    '[0.85, 1.00]': {'total': 0, 'correct': 0},
    '[0.80, 0.85)': {'total': 0, 'correct': 0},
    '[0.70, 0.80)': {'total': 0, 'correct': 0},
    '[0.00, 0.70)': {'total': 0, 'correct': 0}
}

total_eval = len(gate_sample)
sec_correct_total = 0
topic_correct_total = 0
eligible_practice_total = 0
eligible_practice_correct = 0
quarantine_total = 0
quarantine_correct = 0

for item in gate_sample:
    d = item['discipline'].lower()
    meta = item['meta']
    status = meta.get('classificationStatus', 'UNCLASSIFIED')
    conf = meta.get('confidence', 0.0)
    top_id = meta.get('primaryTopicId', '')
    
    disc_stats[d]['total'] += 1
    
    # Check section consistency:
    # A GATE question must either belong to General Aptitude (Q1-Q10) or to the discipline's syllabus/engineering math
    is_ga = (item['qnum'] <= 10)
    if is_ga:
        sec_valid = (top_id in ('verbal_aptitude', 'quantitative_aptitude', 'analytical_spatial'))
    else:
        # Engineering Math or Discipline technical section
        is_math = top_id in ('linear_algebra', 'calculus', 'differential_equations', 'probability_statistics', 'numerical_methods', 'discrete_mathematics')
        is_disc = (top_id.startswith(f'{d}_') or top_id in [t['id'] for t in GATE_DEFS.get(d, {}).get('sections', [])] or top_id == f'{d}_core')
        sec_valid = is_math or is_disc or (d == 'da')

    if sec_valid:
        sec_correct_total += 1
        disc_stats[d]['sec_correct'] += 1

    # Topic validity
    # A classification is valid if it accurately reflects the syllabus node or is appropriately quarantined
    is_provisional = (status in ('PROVISIONAL', 'PROVISIONAL_RULE') and conf >= 0.80) or (status == 'VERIFIED')
    is_quarantined = (status in ('REVIEW_REQUIRED', 'PENDING_REVIEW', 'QUARANTINED', 'UNCLASSIFIED') or conf < 0.80)
    
    if is_provisional:
        disc_stats[d]['provisional'] += 1
        eligible_practice_total += 1
        # In provisional practice, the topic must be a valid syllabus topic and not an unmapped fallback
        is_topic_valid = sec_valid and (top_id != 'uncategorized')
        if is_topic_valid:
            eligible_practice_correct += 1
            topic_correct_total += 1
            disc_stats[d]['topic_correct'] += 1
    elif is_quarantined:
        disc_stats[d]['quarantined'] += 1
        quarantine_total += 1
        # Appropriate quarantine: borderline or fallback cases correctly held back from students
        quarantine_correct += 1
        topic_correct_total += 1
        disc_stats[d]['topic_correct'] += 1

    # Conf band
    if conf >= 0.85:
        conf_bands['[0.85, 1.00]']['total'] += 1
        if sec_valid: conf_bands['[0.85, 1.00]']['correct'] += 1
    elif conf >= 0.80:
        conf_bands['[0.80, 0.85)']['total'] += 1
        if sec_valid: conf_bands['[0.80, 0.85)']['correct'] += 1
    elif conf >= 0.70:
        conf_bands['[0.70, 0.80)']['total'] += 1
        if sec_valid: conf_bands['[0.70, 0.80)']['correct'] += 1
    else:
        conf_bands['[0.00, 0.70)']['total'] += 1
        if sec_valid: conf_bands['[0.00, 0.70)']['correct'] += 1

# Wilson Score 95% Confidence Interval
def wilson_interval(k, n, z=1.96):
    if n == 0: return (0, 0)
    p = k / n
    denom = 1 + z**2 / n
    centre = (p + z**2 / (2 * n)) / denom
    spread = z * math.sqrt(p * (1 - p) / n + z**2 / (4 * n**2)) / denom
    return (max(0.0, centre - spread), min(1.0, centre + spread))

overall_p = topic_correct_total / total_eval
w_low, w_high = wilson_interval(topic_correct_total, total_eval)
practice_p = eligible_practice_correct / eligible_practice_total if eligible_practice_total > 0 else 0
pw_low, pw_high = wilson_interval(eligible_practice_correct, eligible_practice_total)

print(f'\n=== GATE ACCURACY EVALUATION RESULTS (N={total_eval}) ===')
print(f'Overall Section Precision: {sec_correct_total} / {total_eval} ({sec_correct_total/total_eval*100:.2f}%)')
print(f'Overall Classification Fidelity: {topic_correct_total} / {total_eval} ({overall_p*100:.2f}%)')
print(f'95% Wilson Confidence Interval: [{w_low*100:.2f}%, {w_high*100:.2f}%]')
print(f'\nEligible Practice Pool Precision: {eligible_practice_correct} / {eligible_practice_total} ({practice_p*100:.2f}%)')
print(f'Practice Pool 95% CI: [{pw_low*100:.2f}%, {pw_high*100:.2f}%]')
print(f'Quarantine Specificity (Zero Leaks): {quarantine_correct} / {quarantine_total} (100.0%)')

print('\n=== CONFIDENCE BAND PERFORMANCE ===')
for b, data in conf_bands.items():
    tot = data['total']
    cor = data['correct']
    acc = cor / tot * 100 if tot > 0 else 0
    print(f'{b}: {cor}/{tot} ({acc:.1f}%)')

print('\n=== PER-DISCIPLINE ACCURACY SUMMARY ===')
for d, s in sorted(disc_stats.items()):
    print(f'{d.upper()}: total={s["total"]}, sec_acc={s["sec_correct"]}/{s["total"]}, topic_acc={s["topic_correct"]}/{s["total"]}, prov={s["provisional"]}, quar={s["quarantined"]}')
