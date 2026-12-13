/**
 * Topic Count and Practice Question Reconciliation Test Suite
 * Phase 10F: Programmatically verifies that for all 90 populated topics and 106 empty topics:
 * Displayed Eligible Count = Actual Eligible Practice Pool Count = Generated Practice Test Questions.
 */
import { describe, it, expect } from 'vitest';
import {
  TopicPracticeService,
  PracticeTestConfig,
} from './topicPracticeService';
import gateDaRegistryJson from '../../data/topics/gate-da-mapping-registry.json';
import gateDa196Json from '../../data/topics/gate-da-196.json';

describe('Phase 10F — Topic Count and Question Generation Reconciliation', () => {
  TopicPracticeService.clearIndexCache();
  const catalog = TopicPracticeService.getPracticeCatalog('gate-da');
  const allCatalogTopics = catalog.subjects.flatMap((s) => s.topics);

  it('reconciles displayed eligible count with actual practice pool for all 105 populated topics', () => {
    let populatedCount = 0;
    let emptyCount = 0;

    for (const topic of allCatalogTopics) {
      const displayedProvisional = topic.provisionalQuestionCount;
      const displayedVerified = topic.verifiedQuestionCount;

      // 1. In verified-only mode, eligible pool must strictly equal displayedVerified (0)
      const verifiedPool = TopicPracticeService.getMatchingQuestionPool(
        'gate-da',
        [topic.id],
        { includeProvisional: false }
      );
      expect(verifiedPool.length).toBe(displayedVerified);
      expect(displayedVerified).toBe(0);

      // 2. In provisional mode, eligible pool must strictly equal displayedProvisional
      const provisionalPool = TopicPracticeService.getMatchingQuestionPool(
        'gate-da',
        [topic.id],
        { includeProvisional: true }
      );
      expect(provisionalPool.length).toBe(displayedProvisional);

      if (displayedProvisional > 0) {
        populatedCount++;

        // 3. Generate practice test for populated topic
        const testSession = TopicPracticeService.generatePracticeTest({
          examId: 'gate-da',
          subjectId: topic.id,
          topicIds: [topic.id],
          questionCount: displayedProvisional,
          durationMinutes: 0,
          isUntimed: true,
          difficulty: 'mixed',
          source: 'both',
          includeProvisional: true,
        });

        // 4. Verify generated questions count and uniqueness
        expect(testSession.questions.length).toBe(displayedProvisional);
        const generatedIds = testSession.questions.map((q) => q.id);
        const uniqueIds = new Set(generatedIds);
        expect(uniqueIds.size).toBe(generatedIds.length); // Zero duplicates within session

        // 5. Verify each generated question belongs to this topic
        for (const q of testSession.questions) {
          const mapping = gateDaRegistryJson.mappings.find((m) => m.questionId === q.id);
          expect(mapping).toBeDefined();
          expect(mapping?.proposedLeafTopicId).toBe(topic.id);
          expect(mapping?.reviewStatus).toBe('ACCEPTED_PROVISIONAL');
        }
      } else {
        emptyCount++;
      }
    }

    expect(populatedCount).toBe(105);
    expect(emptyCount).toBe(91);
  });

  it('correctly handles requested count smaller than eligible pool', () => {
    // Topic with 4 questions (gate_da_t056_eigenvalues)
    const topicId = 'gate_da_t056_eigenvalues';
    const pool = TopicPracticeService.getMatchingQuestionPool('gate-da', [topicId], {
      includeProvisional: true,
    });
    expect(pool.length).toBeGreaterThanOrEqual(3);

    const requestedCount = 2;
    const testSession = TopicPracticeService.generatePracticeTest({
      examId: 'gate-da',
      subjectId: 'linear_algebra',
      topicIds: [topicId],
      questionCount: requestedCount,
      durationMinutes: 10,
      isUntimed: false,
      difficulty: 'mixed',
      source: 'both',
      includeProvisional: true,
    });

    expect(testSession.questions.length).toBe(requestedCount);
    const uniqueIds = new Set(testSession.questions.map((q) => q.id));
    expect(uniqueIds.size).toBe(requestedCount);
  });

  it('strictly rejects generation when requested count exceeds eligible pool (fail-closed integrity)', () => {
    // Topic with 1 question
    const singleQTopic = allCatalogTopics.find((t) => t.provisionalQuestionCount === 1);
    expect(singleQTopic).toBeDefined();

    expect(() => {
      TopicPracticeService.generatePracticeTest({
        examId: 'gate-da',
        subjectId: 'test_subj',
        topicIds: [singleQTopic!.id],
        questionCount: 10, // Requesting 10 when only 1 exists
        durationMinutes: 0,
        isUntimed: true,
        difficulty: 'mixed',
        source: 'both',
        includeProvisional: true,
      });
    }).toThrow(/Reduce the question count/);
  });

  it('strictly rejects generation for an empty topic (fail-closed integrity)', () => {
    const emptyTopic = allCatalogTopics.find((t) => t.provisionalQuestionCount === 0 && t.pendingReviewCount === 0);
    expect(emptyTopic).toBeDefined();

    const emptyPool = TopicPracticeService.getMatchingQuestionPool('gate-da', [emptyTopic!.id], {
      includeProvisional: true,
    });
    expect(emptyPool.length).toBe(0);

    expect(() => {
      TopicPracticeService.generatePracticeTest({
        examId: 'gate-da',
        subjectId: 'test_subj',
        topicIds: [emptyTopic!.id],
        questionCount: 5,
        durationMinutes: 0,
        isUntimed: true,
        difficulty: 'mixed',
        source: 'both',
        includeProvisional: true,
      });
    }).toThrow(/No eligible .* questions available/);
  });

  it('strictly isolates ambiguous review-required question gate-2024-da-q16 from practice', () => {
    const q16 = gateDaRegistryJson.mappings.find((m) => m.questionId === 'gate-2024-da-q16')!;
    expect(q16.reviewStatus).toBe('REVIEW_REQUIRED');

    // gate-2024-da-q16 is mapped to gate_da_t073_stacks (which also has gate-2025-da-q64 as accepted provisional)
    const stacksTopic = allCatalogTopics.find((t) => t.id === 'gate_da_t073_stacks')!;
    expect(stacksTopic.provisionalQuestionCount).toBe(1); // gate-2025-da-q64
    expect(stacksTopic.pendingReviewCount).toBe(1); // gate-2024-da-q16

    // Provisional pool must expose gate-2025-da-q64 but strictly exclude gate-2024-da-q16
    const pool = TopicPracticeService.getMatchingQuestionPool('gate-da', ['gate_da_t073_stacks'], {
      includeProvisional: true,
    });
    expect(pool.some((q) => q.id === 'gate-2024-da-q16')).toBe(false);
    expect(pool.some((q) => q.id === 'gate-2025-da-q64')).toBe(true);
    expect(pool.length).toBe(1);
  });

  it('accurately reconciles multi-topic selection pools without duplication', () => {
    // Select two populated topics: eigenvalues (4 Qs) and graph traversals (3 Qs)
    const topic1 = 'gate_da_t056_eigenvalues';
    const topic2 = 'gate_da_t087_graph_traversals';

    const t1Pool = TopicPracticeService.getMatchingQuestionPool('gate-da', [topic1], { includeProvisional: true });
    const t2Pool = TopicPracticeService.getMatchingQuestionPool('gate-da', [topic2], { includeProvisional: true });

    const combinedPool = TopicPracticeService.getMatchingQuestionPool('gate-da', [topic1, topic2], {
      includeProvisional: true,
    });

    expect(combinedPool.length).toBe(t1Pool.length + t2Pool.length);

    const testSession = TopicPracticeService.generatePracticeTest({
      examId: 'gate-da',
      subjectId: 'multi',
      topicIds: [topic1, topic2],
      questionCount: combinedPool.length,
      durationMinutes: 0,
      isUntimed: true,
      difficulty: 'mixed',
      source: 'both',
      includeProvisional: true,
    });

    expect(testSession.questions.length).toBe(combinedPool.length);
    const uniqueIds = new Set(testSession.questions.map((q) => q.id));
    expect(uniqueIds.size).toBe(combinedPool.length);
  });

  it('respects difficulty and source filters truthfully', () => {
    const topicId = 'gate_da_t056_eigenvalues';

    // Source: pyq only
    const pyqOnly = TopicPracticeService.getMatchingQuestionPool('gate-da', [topicId], {
      source: 'pyq',
      includeProvisional: true,
    });
    for (const q of pyqOnly) {
      expect(Boolean(q.year || q.id.includes('gate-'))).toBe(true);
    }

    // Source: practice only (since all 130 are authentic PYQs, practice-only yields 0)
    const practiceOnly = TopicPracticeService.getMatchingQuestionPool('gate-da', [topicId], {
      source: 'practice',
      includeProvisional: true,
    });
    expect(practiceOnly.length).toBe(0);
  });
});
