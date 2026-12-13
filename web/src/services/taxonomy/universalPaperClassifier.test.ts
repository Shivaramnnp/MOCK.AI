import { describe, it, expect, beforeEach } from 'vitest';
import {
  resolveExamId,
  classifyUniversalQuestion,
  classifyExamPaper,
} from './universalPaperClassifier';
import { TopicClassificationStore } from './topicClassificationStore';
import { CompetitiveQuestion, ExamPaper } from '../../types';

describe('Universal Paper & Question Classification Engine Suite', () => {
  beforeEach(() => {
    if (typeof localStorage !== 'undefined') {
      localStorage.clear();
    }
    TopicClassificationStore.clearCache();
  });

  describe('1. Exam Identity Resolution', () => {
    it('accurately resolves GATE DA versus general GATE engineering disciplines', () => {
      expect(resolveExamId('gate-2024-da')).toBe('gate-da');
      expect(resolveExamId('gate-2025-da')).toBe('gate-da');
      expect(resolveExamId('gate-2023-cs')).toBe('gate');
      expect(resolveExamId('gate-2023-ec')).toBe('gate');
      expect(resolveExamId('gate-2025-ee')).toBe('gate');
    });

    it('accurately resolves SSC CHSL, CGL, and MTS', () => {
      expect(resolveExamId('ssc-chsl-2023-02aug-s1')).toBe('ssc-chsl');
      expect(resolveExamId('chsl-2024-paper1')).toBe('ssc-chsl');
      expect(resolveExamId('ssc-cgl-2023-tier1')).toBe('ssc-cgl');
      expect(resolveExamId('ssc-mts-2023-s1')).toBe('ssc-mts');
    });

    it('accurately resolves RRB NTPC, UPSC CSE, Banking PO, and CGPDTM', () => {
      expect(resolveExamId('rrb-ntpc-2022-cbt1')).toBe('rrb-ntpc');
      expect(resolveExamId('upsc-cse-2023-prelims-gs1')).toBe('upsc-cse');
      expect(resolveExamId('banking-ibps-po-2023-mains')).toBe('banking-po');
      expect(resolveExamId('cgpdtm-2023-prelims')).toBe('cgpdtm');
    });

    it('accurately resolves AP/TG ECET and AP/TG EAPCET identifiers and aliases', () => {
      expect(resolveExamId('ap-ecet-2025-cse-shift-1')).toBe('ap-ecet');
      expect(resolveExamId('tg-ecet-2025-ece-shift-1')).toBe('tg-ecet');
      expect(resolveExamId('ts-ecet-2024-mech')).toBe('tg-ecet');
      expect(resolveExamId('ap-eapcet-2025-shift-1')).toBe('ap-eapcet');
      expect(resolveExamId('tg-eapcet-2025-shift-1')).toBe('tg-eapcet');
      expect(resolveExamId('ts-eamcet-2023-s1')).toBe('tg-eapcet');
      expect(resolveExamId('ap-eamcet-2023-s2')).toBe('ap-eapcet');
    });

    it('respects explicit examId override when provided', () => {
      expect(resolveExamId('generic-question-id', 'gate-da')).toBe('gate-da');
    });
  });

  describe('2. Universal Question Classification & Trust Guardrails', () => {
    it('fails closed to UNCLASSIFIED with confidence 0 on empty or whitespace stem', () => {
      const q: CompetitiveQuestion = {
        id: 'q-empty',
        questionNumber: 1,
        questionText: '   ',
        options: ['A', 'B', 'C', 'D'],
        correctAnswer: 'A',
        correctAnswerIndex: 0,
        marks: 1,
        negativeMarks: 0,
        examId: 'ssc-chsl',
        year: 2024,
        date: '2024-01-01',
        shift: '1',
        tier: 'Tier 1',
        language: 'en',
        sectionId: 'sec-1',
        sectionName: 'English Language',
        explanation: '',
      };
      const res = classifyUniversalQuestion(q, 'ssc-chsl', 'English Language');
      expect(res.metadata.primaryTopicId).toBe('uncategorized');
      expect(res.metadata.classificationStatus).toBe('UNCLASSIFIED');
      expect(res.metadata.confidence).toBe(0);
    });

    it('respects authoritative staff overrides over rule-based matcher', () => {
      TopicClassificationStore.saveStaffDecision({
        questionId: 'q-staff-test',
        examId: 'gate-da',
        paperId: 'paper-1',
        subjectId: 'probability_and_statistics',
        topicId: 'gate_da_t012_bayes_theorem',
        topicName: "Bayes' Theorem",
        status: 'VERIFIED',
        reviewedBy: 'usr_staff_verified_01',
        mirrorToPublic: true,
      });

      const q: CompetitiveQuestion = {
        id: 'q-staff-test',
        questionNumber: 1,
        questionText: 'Given prior P(A) and likelihood P(B|A), find posterior P(A|B).',
        options: ['0.1', '0.2', '0.3', '0.4'],
        correctAnswer: 'A',
        correctAnswerIndex: 0,
        marks: 1,
        negativeMarks: 0,
        examId: 'gate-da',
        year: 2024,
        date: '2024-01-01',
        shift: '1',
        tier: '1',
        language: 'en',
        sectionId: 'sec-1',
        sectionName: 'Section 1 — Probability and Statistics',
        explanation: '',
      };

      const res = classifyUniversalQuestion(q, 'gate-da', 'Section 1 — Probability and Statistics');
      expect(res.metadata.primaryTopicId).toBe('gate_da_t012_bayes_theorem');
      expect(res.metadata.classificationSource).toBe('STAFF');
      expect(res.metadata.classificationStatus).toBe('VERIFIED');
    });

    it('generates a ProposedTopicCandidate when encountering an unmapped novel concept', () => {
      const q: CompetitiveQuestion = {
        id: 'q-novel',
        questionNumber: 1,
        questionText: 'Quantum entanglement density matrix in hyperdimensional holographic space.',
        options: ['alpha', 'beta', 'gamma', 'delta'],
        correctAnswer: 'A',
        correctAnswerIndex: 0,
        marks: 1,
        negativeMarks: 0,
        examId: 'gate',
        year: 2024,
        date: '2024-01-01',
        shift: '1',
        tier: '1',
        language: 'en',
        sectionId: 'sec-1',
        sectionName: 'Unknown Exotic Science',
        explanation: '',
      };

      const res = classifyUniversalQuestion(q, 'gate', 'Unknown Exotic Science');
      expect(res.metadata.classificationStatus).toBe('REVIEW_REQUIRED');
      expect(res.proposedTopic).toBeDefined();
      expect(res.proposedTopic?.questionId).toBe('q-novel');
    });
  });

  describe('3. Batch Paper Classification', () => {
    it('classifies a complete paper and preserves verified items', () => {
      const dummyPaper: ExamPaper = {
        id: 'ssc-chsl-sample-test',
        title: 'Sample Test',
        examId: 'ssc-chsl',
        date: '2024-01-01',
        shift: '1',
        totalQuestions: 2,
        totalMarks: 4,
        durationMinutes: 60,
        questions: [
          {
            id: 'sample-q1',
            questionNumber: 1,
            questionText: 'Select the most appropriate synonym of the word: Benevolent',
            options: ['Kind', 'Cruel', 'Harsh', 'Greedy'],
            correctAnswer: 'Kind',
            correctAnswerIndex: 0,
            marks: 2,
            negativeMarks: 0.5,
            examId: 'ssc-chsl',
            year: 2024,
            date: '2024-01-01',
            shift: '1',
            tier: 'Tier 1',
            language: 'en',
            sectionId: 'sec-1',
            sectionName: 'English Language',
            explanation: '',
          },
          {
            id: 'sample-q2',
            questionNumber: 2,
            questionText: 'Find the area of a circle whose radius is 7 cm. (Take pi = 22/7)',
            options: ['154 cm^2', '144 cm^2', '164 cm^2', '174 cm^2'],
            correctAnswer: '154 cm^2',
            correctAnswerIndex: 0,
            marks: 2,
            negativeMarks: 0.5,
            examId: 'ssc-chsl',
            year: 2024,
            date: '2024-01-01',
            shift: '1',
            tier: 'Tier 1',
            language: 'en',
            sectionId: 'sec-2',
            sectionName: 'Quantitative Aptitude',
            explanation: '',
          },
        ],
      } as unknown as ExamPaper;

      const report = classifyExamPaper(dummyPaper);
      expect(report.totalQuestions).toBe(2);
      expect(report.updatedQuestions[0].topic).toBe('Vocabulary');
      expect(report.updatedQuestions[1].topic).toBe('Mensuration');
    });
  });
});
