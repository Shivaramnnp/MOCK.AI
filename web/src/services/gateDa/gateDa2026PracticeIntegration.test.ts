import { describe, it, expect, beforeEach } from 'vitest';
import { GateDaPracticeBridge } from './gateDaPracticeBridge';
import { GateDaPreparationStore } from './gateDaPreparationStore';
import { TopicPracticeService } from '../practice/topicPracticeService';

describe('GATE DA Phase 3 — Actual 2026 Question IDs Practice & Mock Test Integration', () => {
  beforeEach(() => {
    TopicPracticeService.clearIndexCache();
    const store = GateDaPreparationStore.getInstance();
    store.setUserId(`test_user_2026_${Date.now()}`);
  });

  it('retrieves gate-2026-da-q33 for newly activated topic Permutations', () => {
    const topicId = 'gate_da_t002_permutations';
    const eligible = GateDaPracticeBridge.getEligibleQuestionsForTopic(topicId, {
      trustMode: 'PROVISIONAL_INCLUDED',
    });

    expect(eligible.length).toBeGreaterThanOrEqual(1);
    const q33 = eligible.find((q) => q.id === 'gate-2026-da-q33');
    expect(q33).toBeDefined();
    expect(q33?.questionNumber).toBe(33);
    expect(q33?.year).toBe(2026);
    expect(q33?.questionType).toBe('NAT');
    expect(q33?.answerRange).toEqual({ min: 10.0, max: 10.0 });
  });

  it('retrieves gate-2026-da-q43 for newly activated topic Concept hierarchies with diagram', () => {
    const topicId = 'gate_da_t105_concept_hierarchies';
    const eligible = GateDaPracticeBridge.getEligibleQuestionsForTopic(topicId, {
      trustMode: 'PROVISIONAL_INCLUDED',
    });

    expect(eligible.length).toBeGreaterThanOrEqual(1);
    const q43 = eligible.find((q) => q.id === 'gate-2026-da-q43');
    expect(q43).toBeDefined();
    expect(q43?.questionNumber).toBe(43);
    expect(q43?.year).toBe(2026);
    expect(q43?.diagramUrl).toBe('/exam-assets/gate/2026/da/q43_diag.png');
    expect(q43?.options.length).toBe(4);
    expect(q43?.correctAnswer).toBe('A');
  });

  it('retrieves gate-2026-da-q12 for newly activated topic Cross-validation', () => {
    const topicId = 'gate_da_t119_cross_validation';
    const eligible = GateDaPracticeBridge.getEligibleQuestionsForTopic(topicId, {
      trustMode: 'PROVISIONAL_INCLUDED',
    });

    expect(eligible.length).toBeGreaterThanOrEqual(1);
    const q12 = eligible.find((q) => q.id === 'gate-2026-da-q12');
    expect(q12).toBeDefined();
    expect(q12?.questionNumber).toBe(12);
    expect(q12?.year).toBe(2026);
    expect(q12?.correctAnswer).toBe('C');
  });

  it('retrieves gate-2026-da-q21 for newly activated topic Matrices', () => {
    const topicId = 'gate_da_t047_matrices';
    const eligible = GateDaPracticeBridge.getEligibleQuestionsForTopic(topicId, {
      trustMode: 'PROVISIONAL_INCLUDED',
    });

    expect(eligible.length).toBeGreaterThanOrEqual(1);
    const q21 = eligible.find((q) => q.id === 'gate-2026-da-q21');
    expect(q21).toBeDefined();
    expect(q21?.questionNumber).toBe(21);
    expect(q21?.correctAnswer).toBe('B');
  });

  it('retrieves gate-2026-da-q37 and gate-2026-da-q55 for Ridge regression', () => {
    const topicId = 'gate_da_t111_ridge_regression';
    const eligible = GateDaPracticeBridge.getEligibleQuestionsForTopic(topicId, {
      trustMode: 'PROVISIONAL_INCLUDED',
    });

    expect(eligible.length).toBeGreaterThanOrEqual(2);
    const q37 = eligible.find((q) => q.id === 'gate-2026-da-q37');
    const q55 = eligible.find((q) => q.id === 'gate-2026-da-q55');
    expect(q37).toBeDefined();
    expect(q55).toBeDefined();
    expect(q37?.questionType).toBe('MCQ');
    expect(q55?.questionType).toBe('NAT');
  });

  it('retrieves gate-2026-da-q56 for Multi-layer perceptron (MLP)', () => {
    const topicId = 'gate_da_t122_multi_layer_perceptron_mlp';
    const eligible = GateDaPracticeBridge.getEligibleQuestionsForTopic(topicId, {
      trustMode: 'PROVISIONAL_INCLUDED',
    });

    expect(eligible.length).toBeGreaterThanOrEqual(1);
    const q56 = eligible.find((q) => q.id === 'gate-2026-da-q56');
    expect(q56).toBeDefined();
    expect(q56?.questionType).toBe('NAT');
    expect(q56?.answerRange).toEqual({ min: 135.0, max: 135.0 });
  });

  it('generates an authentic untimed topic practice test containing 2026 questions', () => {
    const topicId = 'gate_da_t105_concept_hierarchies';
    const paper = GateDaPracticeBridge.createTopicPracticePaper({
      topicId,
      isUntimed: true,
      trustMode: 'PROVISIONAL_INCLUDED',
    });

    expect(paper).toBeDefined();
    expect(paper.id).toContain('gate_da_t105_concept_hierarchies');
    expect(paper.questions.length).toBe(1);
    expect(paper.questions[0].id).toBe('gate-2026-da-q43');
    expect(paper.questions[0].diagramUrl).toBe('/exam-assets/gate/2026/da/q43_diag.png');
  });

  it('generates a timed mock test with 3 minutes per question pacing and correct GATE marks', () => {
    const topicId = 'gate_da_t111_ridge_regression';
    const paper = GateDaPracticeBridge.createTopicMockTestPaper({
      topicId,
      count: 2,
    });

    expect(paper).toBeDefined();
    expect(paper.id).toContain('gate_da_t111_ridge_regression');
    expect(paper.durationMinutes).toBe(6); // 2 questions * 3 mins = 6 mins
    expect(paper.questions.length).toBe(2);

    for (const q of paper.questions) {
      expect(q.id.startsWith('gate-2026-da')).toBe(true);
      expect(q.marks).toBeGreaterThanOrEqual(1);
    }
  });
});
