/**
 * Universal Topic-Wise Test Question Eligibility Modes & Trust Invariants Test Suite
 *
 * Validates the 15 core scenarios across ALL supported examinations:
 * (gate-da, gate, ssc-chsl, ssc-cgl, upsc-cse):
 * 1. Verified Only includes only staff-approved/verified questions.
 * 2. Verified + Provisional (Default) includes both verified and accepted provisional.
 * 3. Provisional Only includes only accepted provisional questions.
 * 4. Review-required questions are strictly excluded in all modes.
 * 5. Quarantined questions are strictly excluded in all modes.
 * 6. Unclassified questions are strictly excluded in all modes.
 * 7. Topics with only provisional questions can generate tests in default mode without promotion.
 * 8. Honestly empty topics cannot generate tests (fail closed).
 * 9. Displayed eligible counts match actual generated pool size (100% count reconciliation).
 * 10. Requested count cannot exceed available pool (clamped or rejected).
 * 11. Trust badges and provisional notices remain transparent in player & results.
 * 12. Non-GATE-DA exams retain expected behavior (SSC CHSL, SSC CGL, UPSC CSE, GATE Core View).
 * 13. Existing user progress and stored results remain intact.
 * 14. Changing source mode updates counts and generation immediately (localStorage persistence).
 * 15. No duplicate questions in generated tests.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  TopicPracticeService,
  getClassificationTrustLevel,
} from './topicPracticeService';
import {
  QuestionEligibilityService,
  QuestionSourceMode,
  getSavedQuestionSourceMode,
  saveQuestionSourceMode,
  isQuestionEligibleForMode,
  PROVISIONAL_TRUST_NOTICE,
} from './questionEligibilityService';
import { GateDaPreparationStore } from '../gateDa/gateDaPreparationStore';

describe('Global Topic-Wise Test Question Eligibility Modes & Trust Invariants', () => {
  beforeEach(() => {
    localStorage.clear();
    TopicPracticeService.clearIndexCache();
  });

  // Scenario 1: Verified Only includes only verified questions
  it('Scenario 1: Verified Only mode includes strictly staff-approved or officially verified questions', () => {
    // SSC CHSL currently has 0 staff-verified questions (all are provisional rule-based)
    const sscVerified = QuestionEligibilityService.getEligibleQuestionPool(
      'ssc-chsl',
      ['grammar'],
      'VERIFIED_ONLY'
    );
    expect(sscVerified.length).toBe(0);

    // GATE DA unpromoted topic (e.g. eigenvalues) has 0 staff-verified questions
    const gateDaVerified = QuestionEligibilityService.getEligibleQuestionPool(
      'gate-da',
      ['gate_da_t056_eigenvalues'],
      'VERIFIED_ONLY'
    );
    expect(gateDaVerified.length).toBe(0);

    // GATE Core View has authentic verified questions (e.g. in programming_data_structures)
    const gateCoreVerified = QuestionEligibilityService.getEligibleQuestionPool(
      'gate',
      ['programming_data_structures'],
      'VERIFIED_ONLY'
    );
    expect(gateCoreVerified.length).toBeGreaterThan(0);
    for (const q of gateCoreVerified) {
      const trust = getClassificationTrustLevel(q.topicMetadata);
      expect(trust).toBe('STAFF_VERIFIED');
    }
  });

  // Scenario 2: Verified + Provisional (Default) includes both eligible categories
  it('Scenario 2: Verified + Provisional (Default) includes both verified and accepted provisional questions', () => {
    expect(getSavedQuestionSourceMode()).toBe('VERIFIED_AND_PROVISIONAL');

    // Eigenvalues topic in GATE DA has accepted provisional questions from authentic papers
    const pool = QuestionEligibilityService.getEligibleQuestionPool(
      'gate-da',
      ['gate_da_t056_eigenvalues'],
      'VERIFIED_AND_PROVISIONAL'
    );
    expect(pool.length).toBeGreaterThan(0);

    for (const q of pool) {
      const trust = getClassificationTrustLevel(q.topicMetadata);
      expect(trust === 'STAFF_VERIFIED' || trust === 'RULE_BASED_PROVISIONAL').toBe(true);
      expect(trust).not.toBe('PENDING_REVIEW');
      expect(trust).not.toBe('UNCLASSIFIED');
      expect(trust).not.toBe('REJECTED');
    }

    // SSC CHSL has accepted provisional questions available in default mode
    const sscPool = QuestionEligibilityService.getEligibleQuestionPool(
      'ssc-chsl',
      ['grammar'],
      'VERIFIED_AND_PROVISIONAL'
    );
    expect(sscPool.length).toBeGreaterThan(0);
    for (const q of sscPool) {
      const trust = getClassificationTrustLevel(q.topicMetadata);
      expect(trust === 'STAFF_VERIFIED' || trust === 'RULE_BASED_PROVISIONAL').toBe(true);
    }
  });

  // Scenario 3: Provisional Only mode includes only provisional questions
  it('Scenario 3: Provisional Only mode includes only accepted provisional questions and excludes verified', () => {
    // In GATE Core View, machine_learning has provisional questions
    const provOnly = QuestionEligibilityService.getEligibleQuestionPool(
      'gate',
      ['machine_learning'],
      'PROVISIONAL_ONLY'
    );
    expect(provOnly.length).toBeGreaterThan(0);
    for (const q of provOnly) {
      const trust = getClassificationTrustLevel(q.topicMetadata);
      expect(trust).toBe('RULE_BASED_PROVISIONAL');
    }

    // In GATE DA, eigenvalues is provisional
    const daProvOnly = QuestionEligibilityService.getEligibleQuestionPool(
      'gate-da',
      ['gate_da_t056_eigenvalues'],
      'PROVISIONAL_ONLY'
    );
    expect(daProvOnly.length).toBeGreaterThan(0);
    for (const q of daProvOnly) {
      const trust = getClassificationTrustLevel(q.topicMetadata);
      expect(trust).toBe('RULE_BASED_PROVISIONAL');
    }
  });

  // Scenario 4: Review-required questions are always excluded
  it('Scenario 4: Review-required questions (e.g. REVIEW_REQUIRED, PENDING_REVIEW) are strictly excluded in all modes', () => {
    const modes: QuestionSourceMode[] = ['VERIFIED_ONLY', 'VERIFIED_AND_PROVISIONAL', 'PROVISIONAL_ONLY'];

    const fakeQuestionWithReview: any = {
      id: 'test-q-review',
      topicMetadata: {
        primaryTopicId: 'gate_da_t056_eigenvalues',
        classificationStatus: 'REVIEW_REQUIRED',
        classificationSource: 'RULE_BASED',
      },
      questionType: 'MCQ',
      options: ['A', 'B', 'C', 'D'],
      correctAnswer: 'A',
    };

    const fakeQuestionPending: any = {
      id: 'test-q-pending',
      topicMetadata: {
        primaryTopicId: 'gate_da_t056_eigenvalues',
        classificationStatus: 'PENDING_REVIEW',
        classificationSource: 'STAFF',
      },
      questionType: 'MCQ',
      options: ['A', 'B', 'C', 'D'],
      correctAnswer: 'A',
    };

    for (const mode of modes) {
      expect(isQuestionEligibleForMode(fakeQuestionWithReview, mode, 'gate-da')).toBe(false);
      expect(isQuestionEligibleForMode(fakeQuestionPending, mode, 'gate-da')).toBe(false);
    }
  });

  // Scenario 5: Quarantined questions are always excluded
  it('Scenario 5: Quarantined questions (e.g. gate-2024-da-q16, isQuarantined) are strictly excluded in all modes', () => {
    const modes: QuestionSourceMode[] = ['VERIFIED_ONLY', 'VERIFIED_AND_PROVISIONAL', 'PROVISIONAL_ONLY'];

    // In stacks topic, gate-2024-da-q16 is quarantined
    for (const mode of modes) {
      const pool = QuestionEligibilityService.getEligibleQuestionPool(
        'gate-da',
        ['gate_da_t073_stacks'],
        mode
      );
      expect(pool.some((q) => q.id.toLowerCase() === 'gate-2024-da-q16')).toBe(false);
    }

    // Direct check of isQuestionEligibleForMode
    const q16: any = {
      id: 'gate-2024-da-q16',
      questionType: 'MCQ',
      options: ['A', 'B', 'C', 'D'],
      correctAnswer: 'A',
      topicMetadata: {
        primaryTopicId: 'gate_da_t073_stacks',
        classificationStatus: 'PROVISIONAL_RULE',
        classificationSource: 'RULE_BASED',
      },
    };
    for (const mode of modes) {
      expect(isQuestionEligibleForMode(q16, mode, 'gate-da')).toBe(false);
    }

    const quarantinedQ: any = {
      id: 'custom-quarantined-q',
      isQuarantined: true,
      questionType: 'MCQ',
      options: ['A', 'B'],
      correctAnswer: 'A',
      topicMetadata: {
        primaryTopicId: 'gate_da_t056_eigenvalues',
        classificationStatus: 'VERIFIED',
        classificationSource: 'STAFF',
      },
    };
    for (const mode of modes) {
      expect(isQuestionEligibleForMode(quarantinedQ, mode, 'gate-da')).toBe(false);
    }
  });

  // Scenario 6: Unclassified questions are always excluded
  it('Scenario 6: Unclassified and uncategorized questions are strictly excluded in all modes', () => {
    const modes: QuestionSourceMode[] = ['VERIFIED_ONLY', 'VERIFIED_AND_PROVISIONAL', 'PROVISIONAL_ONLY'];

    const unclassifiedQ: any = {
      id: 'test-unclassified-q',
      questionType: 'MCQ',
      options: ['A', 'B'],
      correctAnswer: 'A',
      topicMetadata: {
        primaryTopicId: 'uncategorized',
        classificationStatus: 'UNCLASSIFIED',
        classificationSource: null,
      },
    };

    const rejectedQ: any = {
      id: 'test-rejected-q',
      questionType: 'MCQ',
      options: ['A', 'B'],
      correctAnswer: 'A',
      topicMetadata: {
        primaryTopicId: 'gate_da_t056_eigenvalues',
        classificationStatus: 'REJECTED',
        classificationSource: 'STAFF',
      },
    };

    for (const mode of modes) {
      expect(isQuestionEligibleForMode(unclassifiedQ, mode, 'gate-da')).toBe(false);
      expect(isQuestionEligibleForMode(rejectedQ, mode, 'gate-da')).toBe(false);
    }
  });

  // Scenario 7: Topic with only provisional questions can generate test in default mode
  it('Scenario 7: Topic with only provisional questions can generate test in default mode without manual promotion', () => {
    // gate_da_t056_eigenvalues has authentic provisional questions (0 staff verified)
    const pool = QuestionEligibilityService.getEligibleQuestionPool(
      'gate-da',
      ['gate_da_t056_eigenvalues'],
      'VERIFIED_AND_PROVISIONAL'
    );
    expect(pool.length).toBeGreaterThan(0);

    const result = QuestionEligibilityService.generatePracticeTest({
      examId: 'gate-da',
      subjectId: 'linear_algebra',
      topicIds: ['gate_da_t056_eigenvalues'],
      questionCount: Math.min(3, pool.length),
      sourceMode: 'VERIFIED_AND_PROVISIONAL',
    });

    expect(result.paper).toBeDefined();
    expect(result.paper.questions.length).toBe(Math.min(3, pool.length));
    expect(result.paper.isProvisionalPractice).toBe(true);
    expect(result.paper.subTitle).toContain('Provisional');
  });

  // Scenario 8: Genuinely empty topic cannot generate test
  it('Scenario 8: Genuinely empty topic cannot generate test (fail-closed)', () => {
    // gate_da_t001_counting has 0 questions in both verified and provisional pools
    const pool = QuestionEligibilityService.getEligibleQuestionPool(
      'gate-da',
      ['gate_da_t001_counting'],
      'VERIFIED_AND_PROVISIONAL'
    );
    expect(pool.length).toBe(0);

    expect(() =>
      QuestionEligibilityService.generatePracticeTest({
        examId: 'gate-da',
        subjectId: 'probability_statistics',
        topicIds: ['gate_da_t001_counting'],
        questionCount: 5,
        sourceMode: 'VERIFIED_AND_PROVISIONAL',
      })
    ).toThrow(/No .* questions available/i);
  });

  // Scenario 9: Displayed eligible counts match actual generated pool
  it('Scenario 9: Displayed eligible counts match actual generated pool size (count reconciliation)', () => {
    const topicId = 'gate_da_t056_eigenvalues';
    const catalog = TopicPracticeService.getPracticeCatalog('gate-da');
    const subject = catalog.subjects.find((s) => s.id === 'linear_algebra');
    const topicCatalog = subject?.topics.find((t) => t.id === topicId);

    expect(topicCatalog).toBeDefined();
    const catalogEligible =
      (topicCatalog?.verifiedQuestionCount || 0) + (topicCatalog?.provisionalQuestionCount || 0);

    const pool = QuestionEligibilityService.getEligibleQuestionPool(
      'gate-da',
      [topicId],
      'VERIFIED_AND_PROVISIONAL'
    );

    expect(catalogEligible).toBe(pool.length);

    // When generating test for all available questions
    const testGen = QuestionEligibilityService.generatePracticeTest({
      examId: 'gate-da',
      subjectId: 'linear_algebra',
      topicIds: [topicId],
      questionCount: pool.length,
      sourceMode: 'VERIFIED_AND_PROVISIONAL',
    });

    expect(testGen.generatedCount).toBe(pool.length);
    expect(testGen.paper.questions.length).toBe(catalogEligible);
  });

  // Scenario 10: Requested count cannot exceed available questions (clamped or rejected)
  it('Scenario 10: Requested count cannot exceed available questions (clamped with autoClamp or rejected)', () => {
    const topicId = 'gate_da_t056_eigenvalues';
    const pool = QuestionEligibilityService.getEligibleQuestionPool(
      'gate-da',
      [topicId],
      'VERIFIED_AND_PROVISIONAL'
    );
    const availableCount = pool.length;
    expect(availableCount).toBeGreaterThan(0);

    // Without autoClamp: throws explicit error
    expect(() =>
      QuestionEligibilityService.generatePracticeTest({
        examId: 'gate-da',
        subjectId: 'linear_algebra',
        topicIds: [topicId],
        questionCount: availableCount + 5,
        sourceMode: 'VERIFIED_AND_PROVISIONAL',
        autoClamp: false,
      })
    ).toThrow(/available/i);

    // With autoClamp: clamps to available count with informational message
    const clampedResult = QuestionEligibilityService.generatePracticeTest({
      examId: 'gate-da',
      subjectId: 'linear_algebra',
      topicIds: [topicId],
      questionCount: availableCount + 5,
      sourceMode: 'VERIFIED_AND_PROVISIONAL',
      autoClamp: true,
    });

    expect(clampedResult.clamped).toBe(true);
    expect(clampedResult.generatedCount).toBe(availableCount);
    expect(clampedResult.paper.questions.length).toBe(availableCount);
    expect(clampedResult.message).toContain(`clamped from requested ${availableCount + 5}`);
  });

  // Scenario 11: Trust badges and provisional notices remain transparent in player and results
  it('Scenario 11: Trust badges remain correct and notice is properly formulated', () => {
    expect(PROVISIONAL_TRUST_NOTICE).toBe(
      'This test includes accepted provisional questions. Their classification has not necessarily received staff verification.'
    );

    const testGen = QuestionEligibilityService.generatePracticeTest({
      examId: 'gate-da',
      subjectId: 'linear_algebra',
      topicIds: ['gate_da_t056_eigenvalues'],
      questionCount: 2,
      sourceMode: 'VERIFIED_AND_PROVISIONAL',
    });

    expect(testGen.paper.isProvisionalPractice).toBe(true);
    for (const q of testGen.paper.questions) {
      const trust = getClassificationTrustLevel(q.topicMetadata);
      expect(trust).toBe('RULE_BASED_PROVISIONAL');
    }
  });

  // Scenario 12: Non-GATE-DA exams retain expected behavior (SSC CHSL, SSC CGL, UPSC, GATE Core View)
  it('Scenario 12: Non-GATE-DA exams retain expected behavior (SSC CHSL, GATE Core View, SSC CGL, UPSC)', () => {
    // 1. SSC CHSL has 14,000+ provisional questions accessible in default mode
    const sscPool = QuestionEligibilityService.getEligibleQuestionPool(
      'ssc-chsl',
      ['grammar'],
      'VERIFIED_AND_PROVISIONAL'
    );
    expect(sscPool.length).toBeGreaterThan(0);

    // 2. GATE Core View has authentic questions in default mode
    const gateCorePool = QuestionEligibilityService.getEligibleQuestionPool(
      'gate',
      ['programming_data_structures'],
      'VERIFIED_AND_PROVISIONAL'
    );
    expect(gateCorePool.length).toBeGreaterThan(0);

    // 3. SSC CGL has taxonomy topics
    const sscCglCatalog = TopicPracticeService.getPracticeCatalog('ssc-cgl');
    expect(sscCglCatalog.subjects.length).toBeGreaterThan(0);

    // 4. UPSC CSE has taxonomy topics
    const upscCatalog = TopicPracticeService.getPracticeCatalog('upsc-cse');
    expect(upscCatalog.subjects.length).toBeGreaterThan(0);
  });

  // Scenario 13: Existing user progress and stored results remain intact
  it('Scenario 13: Existing user progress and stored results remain intact across mode transitions', () => {
    const store = GateDaPreparationStore.getInstance();
    const testTopic = 'gate_da_t056_eigenvalues';

    store.updateStudyStatus(testTopic, 'STUDIED');
    store.updatePersonalNotes(testTopic, 'Key concepts: characteristic equation and trace invariants.');

    // Switch mode to Verified Only
    saveQuestionSourceMode('VERIFIED_ONLY');
    expect(store.getTopicProgress(testTopic).studyStatus).toBe('STUDIED');
    expect(store.getTopicProgress(testTopic).personalNotes).toContain('characteristic equation');

    // Switch mode to Provisional Only
    saveQuestionSourceMode('PROVISIONAL_ONLY');
    expect(store.getTopicProgress(testTopic).studyStatus).toBe('STUDIED');
    expect(store.getTopicProgress(testTopic).personalNotes).toContain('characteristic equation');

    // Switch back to Verified + Provisional
    saveQuestionSourceMode('VERIFIED_AND_PROVISIONAL');
    expect(store.getTopicProgress(testTopic).studyStatus).toBe('STUDIED');
    expect(store.getTopicProgress(testTopic).personalNotes).toContain('characteristic equation');
  });

  // Scenario 14: Changing source mode updates counts and generation immediately
  it('Scenario 14: Changing source mode updates counts, pool resolution, and test generation immediately', () => {
    const topicId = 'gate_da_t056_eigenvalues';

    // In Verified Only: count is 0
    saveQuestionSourceMode('VERIFIED_ONLY');
    const verifiedPool = QuestionEligibilityService.getEligibleQuestionPool(
      'gate-da',
      [topicId],
      getSavedQuestionSourceMode()
    );
    expect(verifiedPool.length).toBe(0);

    // Change mode to Verified + Provisional: count immediately becomes > 0
    saveQuestionSourceMode('VERIFIED_AND_PROVISIONAL');
    const combinedPool = QuestionEligibilityService.getEligibleQuestionPool(
      'gate-da',
      [topicId],
      getSavedQuestionSourceMode()
    );
    expect(combinedPool.length).toBeGreaterThan(0);

    // Change mode to Provisional Only: count remains > 0 and equals provisional count
    saveQuestionSourceMode('PROVISIONAL_ONLY');
    const provPool = QuestionEligibilityService.getEligibleQuestionPool(
      'gate-da',
      [topicId],
      getSavedQuestionSourceMode()
    );
    expect(provPool.length).toBe(combinedPool.length);
  });

  // Scenario 15: No duplicate questions in generated tests
  it('Scenario 15: No duplicate questions in generated tests across any examination', () => {
    // Generate multi-question test for GATE DA
    const gateDaTest = QuestionEligibilityService.generatePracticeTest({
      examId: 'gate-da',
      subjectId: 'linear_algebra',
      topicIds: ['gate_da_t056_eigenvalues'],
      questionCount: 3,
      sourceMode: 'VERIFIED_AND_PROVISIONAL',
    });

    const daIds = gateDaTest.paper.questions.map((q) => q.id.toLowerCase());
    const uniqueDaIds = new Set(daIds);
    expect(uniqueDaIds.size).toBe(daIds.length);

    // Generate multi-question test for GATE Core View
    const gateCoreTest = QuestionEligibilityService.generatePracticeTest({
      examId: 'gate',
      subjectId: 'data_science_ai',
      topicIds: ['machine_learning'],
      questionCount: 5,
      sourceMode: 'VERIFIED_AND_PROVISIONAL',
    });

    const coreIds = gateCoreTest.paper.questions.map((q) => q.id.toLowerCase());
    const uniqueCoreIds = new Set(coreIds);
    expect(uniqueCoreIds.size).toBe(coreIds.length);

    // Multi-topic selection pool has zero duplicates
    const multiTopicPool = QuestionEligibilityService.getEligibleQuestionPool(
      'gate-da',
      ['gate_da_t056_eigenvalues', 'gate_da_t087_graph_traversals'],
      'VERIFIED_AND_PROVISIONAL'
    );
    const poolIds = multiTopicPool.map((q) => q.id.toLowerCase());
    const uniquePoolIds = new Set(poolIds);
    expect(uniquePoolIds.size).toBe(poolIds.length);
  });
});
