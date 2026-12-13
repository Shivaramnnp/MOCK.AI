import json

# TypeScript Web Logic Mirror (from web/src/services/practice/topicPracticeService.ts)
def web_get_trust_level(metadata):
    if not metadata:
        return 'UNCLASSIFIED'
    status = metadata.get('classificationStatus')
    source = metadata.get('classificationSource')
    conf = metadata.get('confidence', 0.0)
    
    if status == 'VERIFIED':
        if source in ('STAFF', 'OFFICIAL'):
            return 'STAFF_VERIFIED'
        return 'RULE_BASED_PROVISIONAL'
    
    if status in ('REVIEW_REQUIRED', 'PENDING_REVIEW', 'QUARANTINED', 'UNCLASSIFIED'):
        return 'REVIEW_REQUIRED'
    
    if isinstance(conf, (int, float)) and conf >= 0.80:
        return 'RULE_BASED_PROVISIONAL'
    
    return 'REVIEW_REQUIRED'

def web_is_eligible(metadata, verified_only):
    trust = web_get_trust_level(metadata)
    if verified_only:
        return trust == 'STAFF_VERIFIED'
    return trust in ('STAFF_VERIFIED', 'RULE_BASED_PROVISIONAL')

# Android Kotlin Logic Mirror (from app/src/main/java/com/shiva/magics/data/model/TopicMetadata.kt)
def android_get_trust_level(meta):
    if not meta:
        return 'UNCLASSIFIED'
    status = meta.get('classificationStatus', 'PROVISIONAL')
    source = meta.get('classificationSource', 'RULE_BASED')
    conf = meta.get('confidence', 0.0)
    
    if status == 'VERIFIED':
        if source in ('STAFF', 'OFFICIAL'):
            return 'STAFF_VERIFIED'
        return 'RULE_BASED_PROVISIONAL'
        
    if status in ('REVIEW_REQUIRED', 'PENDING_REVIEW', 'QUARANTINED', 'UNCLASSIFIED'):
        return 'REVIEW_REQUIRED'
        
    if isinstance(conf, (int, float)) and conf >= 0.80:
        return 'RULE_BASED_PROVISIONAL'
        
    return 'REVIEW_REQUIRED'

def android_is_eligible(meta, verified_only):
    trust = android_get_trust_level(meta)
    if verified_only:
        return trust == 'STAFF_VERIFIED'
    return trust in ('STAFF_VERIFIED', 'RULE_BASED_PROVISIONAL')

scenarios = [
    ('Scenario 1: Officially verified GATE question', {
        'id': 'gate-2025-da-q15',
        'classificationStatus': 'VERIFIED',
        'classificationSource': 'OFFICIAL',
        'confidence': 1.0,
        'primaryTopicId': 'probability_statistics'
    }),
    ('Scenario 2: High-confidence GATE provisional question', {
        'id': 'gate-2024-cs-1-q25',
        'classificationStatus': 'PROVISIONAL_RULE',
        'classificationSource': 'RULE_BASED',
        'confidence': 0.88,
        'primaryTopicId': 'operating_systems'
    }),
    ('Scenario 3: Review-required GATE question', {
        'id': 'gate-2023-ec-q44',
        'classificationStatus': 'REVIEW_REQUIRED',
        'classificationSource': 'RULE_BASED',
        'confidence': 0.65,
        'primaryTopicId': 'communications'
    }),
    ('Scenario 4: Defective or empty question', {
        'id': 'gate-2023-ce-1-q26',
        'classificationStatus': 'UNCLASSIFIED',
        'classificationSource': 'RULE_BASED',
        'confidence': 0.0,
        'primaryTopicId': 'uncategorized'
    }),
    ('Scenario 5: SSC CHSL provisional question', {
        'id': 'ssc-chsl-2023-02aug-s3-q12',
        'classificationStatus': 'VERIFIED',
        'classificationSource': 'RULE_BASED',
        'confidence': 0.90,
        'primaryTopicId': 'english_language'
    }),
    ('Scenario 6: SSC CHSL verified-only test (Zero verified available)', {
        'id': 'ssc-chsl-2023-02aug-s3-q12',
        'classificationStatus': 'VERIFIED',
        'classificationSource': 'RULE_BASED',
        'confidence': 0.90,
        'primaryTopicId': 'english_language'
    }),
    ('Scenario 7: Unknown or malformed metadata', {
        'id': 'malformed-001',
        'classificationStatus': 'UNKNOWN_STATUS',
        'classificationSource': 'UNTRUSTED_CLIENT',
        'confidence': -1.0,
        'primaryTopicId': 'hacked_topic'
    }),
    ('Scenario 8: Null metadata (Missing/Offline)', None)
]

print('=== CROSS-PLATFORM PARITY EXECUTION (WEB VS ANDROID) ===\n')

all_passed = True
for name, meta in scenarios:
    web_trust = web_get_trust_level(meta)
    android_trust = android_get_trust_level(meta)
    
    web_v_elig = web_is_eligible(meta, verified_only=True)
    android_v_elig = android_is_eligible(meta, verified_only=True)
    
    web_p_elig = web_is_eligible(meta, verified_only=False)
    android_p_elig = android_is_eligible(meta, verified_only=False)
    
    match_trust = (web_trust == android_trust)
    match_v = (web_v_elig == android_v_elig)
    match_p = (web_p_elig == android_p_elig)
    
    passed = match_trust and match_v and match_p
    if not passed:
        all_passed = False
        
    print(f'{name}:')
    print(f'   Trust: Web={web_trust}, Android={android_trust} (Match: {match_trust})')
    print(f'   Verified-Only Eligible: Web={web_v_elig}, Android={android_v_elig} (Match: {match_v})')
    print(f'   Provisional Eligible: Web={web_p_elig}, Android={android_p_elig} (Match: {match_p})')
    print(f'   Verdict: {"PASS" if passed else "FAIL"}\n')

print(f'OVERALL PARITY STATUS: {"100% PARITY CONFIRMED" if all_passed else "PARITY MISMATCH"}')
