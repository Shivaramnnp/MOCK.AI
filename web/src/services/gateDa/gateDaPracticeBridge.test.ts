import { describe, it, expect, beforeEach } from 'vitest';
import { GateDaPracticeBridge } from './gateDaPracticeBridge';
import { GateDaPreparationStore } from './gateDaPreparationStore';

describe('GateDaPracticeBridge Unit Tests', () => {
  let store: GateDaPreparationStore;

  beforeEach(() => {
    store = GateDaPreparationStore.getInstance();
    store.setUserId(`bridge_test_${Date.now()}`);
    store.resetProgress();
  });

  it('retrieves authentic questions for populated topics and strictly excludes quarantined question', () => {
    // Topic: Stacks (gate_da_t073_stacks)
    // Has 2 authentic candidates in corpus: gate-2025-da-q64 (accepted) and gate-2024-da-q16 (quarantined)
    const questions = GateDaPracticeBridge.getEligibleQuestionsForTopic('gate_da_t073_stacks', {
      trustMode: 'PROVISIONAL_INCLUDED',
    });

    // Only gate-2025-da-q64 must be returned; gate-2024-da-q16 must be quarantined
    expect(questions.length).toBe(1);
    expect(questions[0].id).toBe('gate-2025-da-q64');

    // Double check that gate-2024-da-q16 is nowhere in the list
    const hasQuarantined = questions.some((q) => q.id === 'gate-2024-da-q16');
    expect(hasQuarantined).toBe(false);
  });

  it('honestly returns 0 questions for empty topics without inventing synthetic questions', () => {
    // Topic: Quadratic forms (gate_da_t030_quadratic_forms) — honestly empty
    const questions = GateDaPracticeBridge.getEligibleQuestionsForTopic('gate_da_t030_quadratic_forms', {
      trustMode: 'PROVISIONAL_INCLUDED',
    });
    expect(questions.length).toBe(0);
  });

  it('honestly returns 0 questions when trustMode is VERIFIED_ONLY', () => {
    // All 129 authentic questions are currently accepted provisional
    const questions = GateDaPracticeBridge.getEligibleQuestionsForTopic('gate_da_t056_eigenvalues', {
      trustMode: 'VERIFIED_ONLY',
    });
    expect(questions.length).toBe(0);
  });

  it('creates a valid topic practice paper with official GATE marking scheme', () => {
    const topicId = 'gate_da_t056_eigenvalues';
    const paper = GateDaPracticeBridge.createTopicPracticePaper({
      topicId,
      trustMode: 'PROVISIONAL_INCLUDED',
    });

    expect(paper.id).toContain('practice_gate_da_gate_da_t056_eigenvalues_');
    expect(paper.examId).toBe('gate-da');
    expect(paper.title).toContain('Eigenvalues');
    expect(paper.markingScheme.marksPerCorrect).toBe(1.0);
    expect(paper.markingScheme.negativeMarks).toBe(0.33);
    expect(paper.questions.length).toBeGreaterThan(0);
    expect(paper.questions[0].questionNumber).toBe(1);
  });

  it('creates a timed topic mock test paper with 3 minutes per question pacing', () => {
    const topicId = 'gate_da_t056_eigenvalues';
    const paper = GateDaPracticeBridge.createTopicMockTestPaper({
      topicId,
    });

    expect(paper.id).toContain('mock_gate_da_');
    expect(paper.isUntimed).toBe(false);
    expect(paper.durationMinutes).toBe(paper.questions.length * 3);
  });

  it('processes a completed session and records mistakes automatically', () => {
    const topicId = 'gate_da_t056_eigenvalues';
    const paper = GateDaPracticeBridge.createTopicMockTestPaper({
      topicId,
    });

    const mockSession: any = {
      sessionId: 'session_test_1',
      paperId: paper.id,
      durationSeconds: 120,
      userAnswers: {
        0: 99, // intentionally wrong index
      },
      userNotes: {
        0: 'Guessed wrong option',
      },
      result: {
        totalScore: -0.33,
        correctCount: 0,
        wrongCount: 1,
        unansweredCount: 0,
      },
    };

    GateDaPracticeBridge.processCompletedSession(mockSession, paper);

    // Verify mistake notebook was populated
    const mistakes = store.getMistakes({ topicId });
    expect(mistakes.length).toBe(1);
    expect(mistakes[0].questionId).toBe(paper.questions[0].id);
    expect(mistakes[0].resolved).toBe(false);

    // Verify mock test stats updated
    const progress = store.getTopicProgress(topicId);
    expect(progress.mockTestStats.testsCount).toBe(1);
    expect(progress.mockTestStats.latestScore).toBe(-0.33);
  });

  it('supports PROVISIONAL_ONLY trust mode and verifies exact counts matching', () => {
    const topicId = 'gate_da_t056_eigenvalues';
    const topicMeta = store.getTopicById(topicId);
    expect(topicMeta).toBeDefined();

    const provOnlyQuestions = GateDaPracticeBridge.getEligibleQuestionsForTopic(topicId, {
      trustMode: 'PROVISIONAL_ONLY',
    });
    const provIncludedQuestions = GateDaPracticeBridge.getEligibleQuestionsForTopic(topicId, {
      trustMode: 'PROVISIONAL_INCLUDED',
    });
    const verifiedOnlyQuestions = GateDaPracticeBridge.getEligibleQuestionsForTopic(topicId, {
      trustMode: 'VERIFIED_ONLY',
    });

    // In GATE DA fine-grained taxonomy:
    // Verified Only is strictly 0
    expect(verifiedOnlyQuestions.length).toBe(0);

    // Provisional Only returns authentic provisional questions
    expect(provOnlyQuestions.length).toBe(topicMeta!.questionCount);
    expect(provIncludedQuestions.length).toBe(topicMeta!.questionCount);

    // Invariant: Displayed count == eligible pool size == maximum generatable count
    const practicePaper = GateDaPracticeBridge.createTopicPracticePaper({
      topicId,
      trustMode: 'PROVISIONAL_ONLY',
    });
    expect(practicePaper.questions.length).toBe(topicMeta!.questionCount);
    expect(practicePaper.questions.length).toBe(provOnlyQuestions.length);
  });

  it('enforces distinct title and shift between Topic Practice and Timed Mock Test', () => {
    const topicId = 'gate_da_t056_eigenvalues';

    const practicePaper = GateDaPracticeBridge.createTopicPracticePaper({ topicId, isUntimed: true });
    expect(practicePaper.title).toMatch(/^GATE DA Practice:/);
    expect(practicePaper.shift).toBe('Untimed Practice');

    const timedPractice = GateDaPracticeBridge.createTopicPracticePaper({ topicId, isUntimed: false });
    expect(timedPractice.title).toMatch(/^GATE DA Practice:/);
    expect(timedPractice.shift).toBe('Timed Practice');

    const mockPaper = GateDaPracticeBridge.createTopicMockTestPaper({ topicId });
    expect(mockPaper.title).toMatch(/^GATE DA Timed Mock Test:/);
    expect(mockPaper.shift).toBe('Timed Mock Test');
  });

  it('ensures MSQ and NAT questions retain 0.0 negative marks in generated practice papers', () => {
    // Collect all eligible questions across all populated topics
    const allTopics = store.getAllTopics().filter((t) => t.isPopulated);
    let testedMsqOrNat = false;

    for (const t of allTopics) {
      const questions = GateDaPracticeBridge.getEligibleQuestionsForTopic(t.id, {
        trustMode: 'PROVISIONAL_INCLUDED',
      });
      for (const q of questions) {
        if (q.questionType === 'MSQ' || q.questionType === 'NAT') {
          expect(q.negativeMarks).toBe(0.0);
          testedMsqOrNat = true;
        }
      }
    }
    expect(testedMsqOrNat).toBe(true);
  });
});
