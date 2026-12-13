/**
 * GATE DA Fine-Grained Topic Registry & Practice Engine Test Suite
 * Phase 10E: Validates the 196 canonical syllabus topics, the 130-question mapping registry,
 * trust level invariants, core view compatibility, and topic isolation.
 */
import { describe, it, expect } from 'vitest';
import gateDa196Json from '../../data/topics/gate-da-196.json';
import gateDaRegistryJson from '../../data/topics/gate-da-mapping-registry.json';
import gate2024Da from '../../data/exams/gate-2024-da.json';
import gate2025Da from '../../data/exams/gate-2025-da.json';
import gate2026Da from '../../data/exams/gate-2026-da.json';
import {
  getQuestionTopicMetadata,
  GATE_DA_REGISTRY_MAP,
} from './topicClassifier';
import {
  TopicPracticeService,
  getClassificationTrustLevel,
} from '../practice/topicPracticeService';
import { getExamTaxonomy } from './topicTaxonomy';

describe('GATE DA 196 Canonical Syllabus Taxonomy', () => {
  it('contains exactly 196 unique fine-grained topics', () => {
    const topics = gateDa196Json.topics;
    expect(topics.length).toBe(196);

    const ids = new Set(topics.map((t) => t.id));
    expect(ids.size).toBe(196);
  });

  it('matches the 8 official subjects in exam-taxonomies.json', () => {
    const taxonomy = getExamTaxonomy('gate-da');
    expect(taxonomy).toBeDefined();
    expect(taxonomy?.subjects.length).toBe(8);

    const subjectIds = taxonomy?.subjects.map((s) => s.id);
    expect(subjectIds).toEqual([
      'probability_and_statistics',
      'linear_algebra',
      'calculus_and_optimization',
      'programming_data_structures_and_algorithms',
      'database_management_and_warehousing',
      'machine_learning',
      'artificial_intelligence',
      'general_aptitude',
    ]);

    const totalTopicsInTaxonomy = taxonomy?.subjects.reduce(
      (sum, s) => sum + s.topics.length,
      0
    );
    expect(totalTopicsInTaxonomy).toBe(196);
  });
});

describe('GATE DA Fine-Grained Mapping Registry Integrity', () => {
  it('covers all 195 authentic questions across 2024, 2025, and 2026 papers', () => {
    expect(gateDaRegistryJson.mappings.length).toBe(195);
    expect(gate2024Da.questions.length).toBe(65);
    expect(gate2025Da.questions.length).toBe(65);
    expect(gate2026Da.questions.length).toBe(65);

    const registryQIds = new Set(gateDaRegistryJson.mappings.map((m) => m.questionId));
    expect(registryQIds.size).toBe(195);

    for (const q of gate2024Da.questions) {
      expect(registryQIds.has(q.id)).toBe(true);
    }
    for (const q of gate2025Da.questions) {
      expect(registryQIds.has(q.id)).toBe(true);
    }
    for (const q of gate2026Da.questions) {
      expect(registryQIds.has(q.id)).toBe(true);
    }
  });

  it('maps every question strictly to canonical 196 topic IDs', () => {
    const canonicalIds = new Set(gateDa196Json.topics.map((t) => t.id));

    for (const m of gateDaRegistryJson.mappings) {
      expect(canonicalIds.has(m.proposedLeafTopicId)).toBe(true);
      for (const sec of m.secondaryTopics) {
        expect(canonicalIds.has(sec)).toBe(true);
      }
    }
  });

  it('maintains strict trust boundaries (0 staff verified fabricated)', () => {
    // Section 5: Automated classification must not create staff verification
    for (const m of gateDaRegistryJson.mappings) {
      expect(m.reviewStatus).not.toBe('STAFF_VERIFIED');
      expect(['ACCEPTED_PROVISIONAL', 'REVIEW_REQUIRED']).toContain(m.reviewStatus);
    }

    expect(gateDaRegistryJson.acceptedProvisionalMappings).toBe(194);
    expect(gateDaRegistryJson.ambiguousMappings + gateDaRegistryJson.reviewRequiredMappings).toBe(1);
  });

  it('honestly reports populated vs empty topic distribution', () => {
    expect(gateDaRegistryJson.populatedTopicsCount).toBe(105);
    expect(gateDaRegistryJson.emptyTopicsCount).toBe(91);
    expect(gateDaRegistryJson.populatedTopicsCount + gateDaRegistryJson.emptyTopicsCount).toBe(196);
  });
});

describe('Runtime Practice Engine Integration', () => {
  it('resolves fine-grained topic metadata when examId is gate-da', () => {
    const qSample = gate2024Da.questions.find((q) => q.id === 'gate-2024-da-q13')!;
    const meta = getQuestionTopicMetadata(qSample as any, 'gate-da');

    expect(meta.primaryTopicId).toBe('gate_da_t056_eigenvalues');
    expect(meta.primaryTopicName).toBe('Eigenvalues');
    expect(meta.classificationStatus).toBe('PROVISIONAL_RULE');
    expect(meta.classificationSource).toBe('RULE_BASED');

    const trust = getClassificationTrustLevel(meta);
    expect(trust).toBe('RULE_BASED_PROVISIONAL');
  });

  it('preserves core module metadata when examId is gate (Core View)', () => {
    const qSample = gate2024Da.questions.find((q) => q.id === 'gate-2024-da-q13')!;
    const meta = getQuestionTopicMetadata(qSample as any, 'gate');

    expect(meta.primaryTopicId).toBe('linear_algebra_optimization');
  });

  it('preserves REVIEW_REQUIRED status for ambiguous multi-structure question gate-2024-da-q16', () => {
    const q16 = gate2024Da.questions.find((q) => q.id === 'gate-2024-da-q16')!;
    const meta = getQuestionTopicMetadata(q16 as any, 'gate-da');

    expect(meta.classificationStatus).toBe('REVIEW_REQUIRED');
    const trust = getClassificationTrustLevel(meta);
    expect(trust).toBe('PENDING_REVIEW');
  });

  it('generates truthful practice catalog counts for gate-da', () => {
    TopicPracticeService.clearIndexCache();
    const catalog = TopicPracticeService.getPracticeCatalog('gate-da');

    expect(catalog.examId).toBe('gate-da');
    expect(catalog.subjects.length).toBe(8);

    // Sum all topics across subjects
    let totalVerified = 0;
    let totalProvisional = 0;
    let totalPending = 0;
    let populatedCount = 0;
    let emptyCount = 0;

    for (const subj of catalog.subjects) {
      for (const t of subj.topics) {
        totalVerified += t.verifiedQuestionCount;
        totalProvisional += t.provisionalQuestionCount;
        totalPending += t.pendingReviewCount;

        if (t.provisionalQuestionCount > 0) {
          populatedCount++;
        } else {
          emptyCount++;
        }
      }
    }

    // Zero questions are staff verified
    expect(totalVerified).toBe(0);
    // 194 provisional questions matched across topics
    expect(totalProvisional).toBe(194);
    // 1 question pending review
    expect(totalPending).toBe(1);

    // 105 populated topics, 91 empty topics
    expect(populatedCount).toBe(105);
    expect(emptyCount).toBe(91);
  });

  it('matches questions to fine-grained topics accurately in topic practice pool', () => {
    // Linear algebra eigenvalue topic
    const pool = TopicPracticeService.getMatchingQuestionPool(
      'gate-da',
      ['gate_da_t056_eigenvalues'],
      { includeProvisional: true }
    );

    expect(pool.length).toBeGreaterThan(0);
    for (const q of pool) {
      expect(
        q.id.startsWith('gate-2024-da') ||
          q.id.startsWith('gate-2025-da') ||
          q.id.startsWith('gate-2026-da')
      ).toBe(true);
    }

    // Empty topic yields strictly 0 questions (gate_da_t040_z_test is unpopulated)
    const emptyPool = TopicPracticeService.getMatchingQuestionPool(
      'gate-da',
      ['gate_da_t040_z_test'],
      { includeProvisional: true }
    );
    expect(emptyPool.length).toBe(0);
  });

  it('strictly isolates GATE DA from other GATE papers (e.g. CS, EC)', () => {
    const catalog = TopicPracticeService.getPracticeCatalog('gate-da');
    const allTopics = catalog.subjects.flatMap((s) => s.topics);

    // Check all provisional questions in gate-da
    const daProvisional = TopicPracticeService.getProvisionalQuestions('gate-da');
    expect(daProvisional.length).toBe(194);

    for (const q of daProvisional) {
      const isDa =
        q.id.startsWith('gate-2024-da') ||
        q.id.startsWith('gate-2025-da') ||
        q.id.startsWith('gate-2026-da');
      expect(isDa).toBe(true);
    }
  });

  it('preserves complete 130-question accessibility in GATE Core View (All Disciplines)', () => {
    TopicPracticeService.clearIndexCache();
    const gateCatalog = TopicPracticeService.getPracticeCatalog('gate');
    expect(gateCatalog).toBeDefined();

    const dsAiSubj = gateCatalog.subjects.find((s) => s.id === 'data_science_ai');
    expect(dsAiSubj).toBeDefined();
    expect(dsAiSubj?.topics.length).toBe(6); // 6 technical modules

    const gaSubj = gateCatalog.subjects.find((s) => s.id === 'general_aptitude');
    expect(gaSubj).toBeDefined(); // GA module

    // In Core View, all DA questions match their respective core modules or GA
    const allGateProvisional = TopicPracticeService.getProvisionalQuestions('gate');
    const daQuestionsInGate = allGateProvisional.filter(
      (q) => q.id.startsWith('gate-2024-da') || q.id.startsWith('gate-2025-da')
    );
    expect(daQuestionsInGate.length).toBe(70); // exact provisional scorable count in gate Core View
  });
});
