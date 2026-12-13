import { describe, it, expect, beforeEach } from 'vitest';
import { GateDaPracticeBridge } from './gateDaPracticeBridge';
import { GateDaPreparationStore } from './gateDaPreparationStore';
import { TopicPracticeService, getClassificationTrustLevel } from '../practice/topicPracticeService';
import { GATE_DA_REGISTRY_MAP } from '../taxonomy/topicClassifier';

describe('GATE DA Topic-Wise Test Question Eligibility Modes & Trust Invariants', () => {
  let store: GateDaPreparationStore;

  beforeEach(() => {
    store = GateDaPreparationStore.getInstance();
    store.setUserId(`eligibility_test_${Date.now()}`);
    store.resetProgress();
  });

  // Scenario 1: Verified Only returns only verified questions
  it('Scenario 1: Verified Only mode returns strictly staff-verified questions (0 for unpromoted GATE DA topics)', () => {
    // Topic: Eigenvalues (gate_da_t056_eigenvalues) has authentic questions in provisional status
    const verifiedQuestions = GateDaPracticeBridge.getEligibleQuestionsForTopic('gate_da_t056_eigenvalues', {
      trustMode: 'VERIFIED_ONLY',
    });

    // In GATE DA fine-grained taxonomy, authentic questions are currently accepted provisional
    expect(verifiedQuestions.length).toBe(0);
    for (const q of verifiedQuestions) {
      expect(getClassificationTrustLevel(q.topicMetadata)).toBe('STAFF_VERIFIED');
    }

    // Generating test in Verified Only with 0 questions must fail closed
    expect(() => {
      GateDaPracticeBridge.createTopicPracticePaper({
        topicId: 'gate_da_t056_eigenvalues',
        trustMode: 'VERIFIED_ONLY',
      });
    }).toThrow(/No staff-verified questions available/);

    expect(() => {
      GateDaPracticeBridge.createTopicMockTestPaper({
        topicId: 'gate_da_t056_eigenvalues',
        trustMode: 'VERIFIED_ONLY',
      });
    }).toThrow(/No staff-verified questions available/);
  });

  // Scenario 2: Verified + Provisional includes both eligible categories
  it('Scenario 2: Verified + Provisional (Default) includes both verified and accepted provisional questions', () => {
    // Topic: Eigenvalues (gate_da_t056_eigenvalues)
    const combinedQuestions = GateDaPracticeBridge.getEligibleQuestionsForTopic('gate_da_t056_eigenvalues', {
      trustMode: 'PROVISIONAL_INCLUDED',
    });

    expect(combinedQuestions.length).toBeGreaterThan(0);
    for (const q of combinedQuestions) {
      const trust = getClassificationTrustLevel(q.topicMetadata);
      expect(['STAFF_VERIFIED', 'RULE_BASED_PROVISIONAL']).toContain(trust);
      expect(trust).not.toBe('REVIEW_REQUIRED');
      expect(trust).not.toBe('REJECTED');
      expect(trust).not.toBe('UNCLASSIFIED');
    }

    // Default mode test generation succeeds
    const paper = GateDaPracticeBridge.createTopicPracticePaper({
      topicId: 'gate_da_t056_eigenvalues',
    });
    expect(paper.questions.length).toBe(combinedQuestions.length);
    expect(paper.isProvisionalPractice).toBe(true);
    expect(paper.subTitle).toContain('Provisional');
  });

  // Scenario 3: Provisional Only returns only provisional questions
  it('Scenario 3: Provisional Only mode returns strictly accepted-provisional questions', () => {
    const provQuestions = GateDaPracticeBridge.getEligibleQuestionsForTopic('gate_da_t056_eigenvalues', {
      trustMode: 'PROVISIONAL_ONLY',
    });

    expect(provQuestions.length).toBeGreaterThan(0);
    for (const q of provQuestions) {
      const trust = getClassificationTrustLevel(q.topicMetadata);
      expect(trust).toBe('RULE_BASED_PROVISIONAL');
    }

    const paper = GateDaPracticeBridge.createTopicPracticePaper({
      topicId: 'gate_da_t056_eigenvalues',
      trustMode: 'PROVISIONAL_ONLY',
    });
    expect(paper.questions.length).toBe(provQuestions.length);
    expect(paper.isProvisionalPractice).toBe(true);
  });

  // Scenario 4: REVIEW_REQUIRED questions never appear in any mode
  it('Scenario 4: REVIEW_REQUIRED and quarantined questions (gate-2024-da-q16) never appear in any mode', () => {
    const quarantinedId = 'gate-2024-da-q16';
    const reg = GATE_DA_REGISTRY_MAP.get(quarantinedId);
    expect(reg?.reviewStatus).toBe('REVIEW_REQUIRED');

    // Topic: Stacks (gate_da_t073_stacks)
    const modes: ('VERIFIED_ONLY' | 'PROVISIONAL_INCLUDED' | 'PROVISIONAL_ONLY')[] = [
      'VERIFIED_ONLY',
      'PROVISIONAL_INCLUDED',
      'PROVISIONAL_ONLY',
    ];

    for (const mode of modes) {
      const pool = GateDaPracticeBridge.getEligibleQuestionsForTopic('gate_da_t073_stacks', {
        trustMode: mode,
      });

      const hasQuarantined = pool.some((q) => q.id === quarantinedId);
      expect(hasQuarantined).toBe(false);

      const hasReviewRequired = pool.some((q) => {
        const itemReg = GATE_DA_REGISTRY_MAP.get(q.id.toLowerCase());
        return itemReg?.reviewStatus === 'REVIEW_REQUIRED';
      });
      expect(hasReviewRequired).toBe(false);
    }
  });

  // Scenario 5: Empty topics correctly prevent test generation
  it('Scenario 5: Honestly empty topics correctly prevent test generation (fail-closed)', () => {
    // Topic: Counting (gate_da_t001_counting) — honestly empty in official corpus
    const emptyTopicId = 'gate_da_t001_counting';
    const pool = GateDaPracticeBridge.getEligibleQuestionsForTopic(emptyTopicId, {
      trustMode: 'PROVISIONAL_INCLUDED',
    });
    expect(pool.length).toBe(0);

    // Fail-closed practice generation
    expect(() => {
      GateDaPracticeBridge.createTopicPracticePaper({
        topicId: emptyTopicId,
        trustMode: 'PROVISIONAL_INCLUDED',
      });
    }).toThrow(/No questions available for topic/);

    // Fail-closed mock test generation
    expect(() => {
      GateDaPracticeBridge.createTopicMockTestPaper({
        topicId: emptyTopicId,
        trustMode: 'PROVISIONAL_INCLUDED',
      });
    }).toThrow(/No authentic questions available for mock test in topic/);
  });

  // Scenario 6: Topics containing only provisional questions can generate tests in the default mode
  it('Scenario 6: Topics containing only provisional questions generate practice and mock tests in default mode', () => {
    const topicId = 'gate_da_t056_eigenvalues';

    // 1. Practice test generation
    const practicePaper = GateDaPracticeBridge.createTopicPracticePaper({
      topicId,
      // default trustMode is PROVISIONAL_INCLUDED
    });
    expect(practicePaper.questions.length).toBeGreaterThan(0);
    expect(practicePaper.examId).toBe('gate-da');
    expect(practicePaper.isTopicPractice).toBe(true);
    expect(practicePaper.isProvisionalPractice).toBe(true);

    // 2. Timed mock test generation
    const mockPaper = GateDaPracticeBridge.createTopicMockTestPaper({
      topicId,
      // default trustMode is PROVISIONAL_INCLUDED
    });
    expect(mockPaper.questions.length).toBeGreaterThan(0);
    expect(mockPaper.examId).toBe('gate-da');
    expect(mockPaper.isTopicPractice).toBe(true);
    expect(mockPaper.isProvisionalPractice).toBe(true);
    expect(mockPaper.durationMinutes).toBe(mockPaper.questions.length * 3);
  });

  // Scenario 7: Requested question counts cannot exceed the eligible pool
  it('Scenario 7: Requested question counts cannot exceed the eligible pool (capped to available)', () => {
    const topicId = 'gate_da_t056_eigenvalues';
    const pool = GateDaPracticeBridge.getEligibleQuestionsForTopic(topicId, {
      trustMode: 'PROVISIONAL_INCLUDED',
    });
    const poolSize = pool.length;
    expect(poolSize).toBeGreaterThan(0);

    // Request 50 questions when only poolSize exist
    const requestedCount = 50;
    const practicePaper = GateDaPracticeBridge.createTopicPracticePaper({
      topicId,
      count: requestedCount,
      trustMode: 'PROVISIONAL_INCLUDED',
    });

    // Invariant: Displayed count == eligible pool == maximum generatable questions
    expect(practicePaper.questions.length).toBe(poolSize);
    expect(practicePaper.questions.length).toBeLessThanOrEqual(poolSize);

    // Mock test requested count capping
    const mockPaper = GateDaPracticeBridge.createTopicMockTestPaper({
      topicId,
      count: requestedCount,
      trustMode: 'PROVISIONAL_INCLUDED',
    });
    expect(mockPaper.questions.length).toBe(poolSize);
    expect(mockPaper.totalQuestions).toBe(poolSize);
  });

  // Scenario 8: Trust labels are visible in practice and test review
  it('Scenario 8: Trust labels and provisional notice metadata are correctly configured', () => {
    const topicId = 'gate_da_t056_eigenvalues';
    const paper = GateDaPracticeBridge.createTopicPracticePaper({
      topicId,
      trustMode: 'PROVISIONAL_INCLUDED',
    });

    // Check paper-level trust flags
    expect(paper.isProvisionalPractice).toBe(true);
    expect(paper.subTitle).toContain('Provisional');

    // Check question-level trust classification
    for (const q of paper.questions) {
      const trust = getClassificationTrustLevel(q.topicMetadata);
      expect(trust).toBe('RULE_BASED_PROVISIONAL');
    }
  });

  // Scenario 9: Existing GATE DA preparation progress remains intact
  it('Scenario 9: Existing GATE DA preparation store progress remains intact across tests', () => {
    const topicId = 'gate_da_t056_eigenvalues';

    // Update study status and add personal notes
    store.updateStudyStatus(topicId, 'PRACTICED');
    store.updatePersonalNotes(topicId, '# Eigenvalues Derivation Notes\ndet(A - lambda*I) = 0');
    store.addExternalResource(topicId, {
      title: 'MIT Gilbert Strang Lecture 21',
      type: 'YOUTUBE',
      urlOrRef: 'https://youtube.com/watch?v=example',
    });

    // Generate and process a test session
    const paper = GateDaPracticeBridge.createTopicPracticePaper({ topicId });
    const session: any = {
      sessionId: 'test_session_prog',
      paperId: paper.id,
      durationSeconds: 180,
      userAnswers: { 0: paper.questions[0].correctAnswerIndex },
      result: {
        totalScore: 1.0,
        correctCount: 1,
        wrongCount: 0,
        unansweredCount: 0,
      },
    };

    GateDaPracticeBridge.processCompletedSession(session, paper);

    // Verify progress records persisted without corruption
    const progress = store.getTopicProgress(topicId);
    expect(progress.studyStatus).toBe('PRACTICED');
    expect(progress.personalNotes).toContain('det(A - lambda*I) = 0');
    expect(progress.externalResources.length).toBe(1);
    expect(progress.practiceStats.attemptsCount).toBe(1);
    expect(progress.practiceStats.correctCount).toBe(1);
  });

  // Scenario 10: Other examination workflows remain unchanged
  it('Scenario 10: Non-GATE-DA workflows (e.g. SSC CHSL & GATE Core View) maintain strict separation and default behavior', () => {
    // 1. SSC CHSL: 0 staff-verified questions, all provisional, zero leakage of GATE DA
    expect(TopicPracticeService.getEligibleVerifiedQuestions('ssc-chsl').length).toBe(0);
    const sscProvisional = TopicPracticeService.getProvisionalQuestions('ssc-chsl');
    expect(sscProvisional.length).toBeGreaterThan(0);

    // GATE DA questions must NEVER leak into SSC CHSL pool
    const hasGateInSsc = sscProvisional.some((q) => (q.id || '').toLowerCase().startsWith('gate-'));
    expect(hasGateInSsc).toBe(false);

    // 2. GATE Core View (All Disciplines): preserves authentic core module questions
    const gateCorePool = TopicPracticeService.getMatchingQuestionPool('gate', ['machine_learning'], {
      includeProvisional: true,
    });
    expect(gateCorePool.length).toBeGreaterThan(0);
  });
});
