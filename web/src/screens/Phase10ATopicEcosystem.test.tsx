// @vitest-environment jsdom
/**
 * MOCK.AI — Phase 10A: Web-First Topic Ecosystem & Syllabus-Driven Practice Acceptance Suite
 *
 * Verifies:
 * 1. Paper catalog discipline and tier filtering (all 30 GATE disciplines, SSC CHSL Tier 1 & 2).
 * 2. Complete syllabus taxonomies (GATE DA 196 topics, 30 GATE disciplines, SSC CHSL Tier 1 & 2).
 * 3. Practice catalog generation with honest 0-question topic preservation.
 * 4. Topic Practice UI: Discipline switcher, Tier switcher, syllabus hierarchy breadcrumbs.
 * 5. Honest empty states for zero-question topics.
 * 6. Question trust mode gating (Verified-Only vs Include-Provisional).
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { TopicPracticeScreen } from './TopicPracticeScreen';
import { getPapersForExam, GATE_DISCIPLINES, SSC_CHSL_TIERS } from '../data/exams/catalog';
import {
  getExamTaxonomy,
  GATE_DA_TAXONOMY,
  SSC_CHSL_TIER1_TAXONOMY,
  SSC_CHSL_TIER2_TAXONOMY,
} from '../services/taxonomy/topicTaxonomy';
import { TopicPracticeService } from '../services/practice/topicPracticeService';

describe('Phase 10A — Web-First Topic Ecosystem Acceptance Suite', () => {
  const mockOnBack = vi.fn();
  const mockOnStartTest = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    TopicPracticeService.clearIndexCache();
  });

  afterEach(() => {
    cleanup();
  });

  describe('1. Paper Catalog Discipline & Tier Resolution', () => {
    it('resolves all 108 GATE papers for "gate" while filtering correctly for specific disciplines', () => {
      const allGate = getPapersForExam('gate');
      expect(allGate.length).toBe(108);

      const daPapers = getPapersForExam('gate-da');
      expect(daPapers.length).toBe(3);

      const csPapers = getPapersForExam('gate-cs');
      expect(csPapers.length).toBe(5);

      const mePapers = getPapersForExam('gate-me');
      expect(mePapers.length).toBe(3);

      const ecPapers = getPapersForExam('gate-ec');
      expect(ecPapers.length).toBe(3);

      const eePapers = getPapersForExam('gate-ee');
      expect(eePapers.length).toBe(3);

      const cePapers = getPapersForExam('gate-ce');
      expect(cePapers.length).toBe(6);
    });

    it('resolves all 206 SSC CHSL papers for "ssc-chsl" while separating Tier 1 and Tier 2', () => {
      const allSsc = getPapersForExam('ssc-chsl');
      expect(allSsc.length).toBe(206);

      const tier1Papers = getPapersForExam('ssc-chsl-tier1');
      expect(tier1Papers.length).toBe(196);

      const tier2Papers = getPapersForExam('ssc-chsl-tier2');
      expect(tier2Papers.length).toBe(10);
    });

    it('exposes exactly 30 disciplines in GATE_DISCIPLINES metadata', () => {
      expect(GATE_DISCIPLINES.length).toBe(30);
      const codes = GATE_DISCIPLINES.map((d) => d.code);
      expect(codes).toContain('da');
      expect(codes).toContain('cs');
      expect(codes).toContain('me');
      expect(codes).toContain('ec');
      expect(codes).toContain('ee');
      expect(codes).toContain('ce');
      expect(codes).toContain('ae');
      expect(codes).toContain('xh');
      expect(codes).toContain('xl');
    });

    it('exposes Tier 1 and Tier 2 in SSC_CHSL_TIERS metadata', () => {
      expect(SSC_CHSL_TIERS.length).toBe(2);
      expect(SSC_CHSL_TIERS[0].tierId).toBe('ssc-chsl-tier1');
      expect(SSC_CHSL_TIERS[0].paperCount).toBe(196);
      expect(SSC_CHSL_TIERS[1].tierId).toBe('ssc-chsl-tier2');
      expect(SSC_CHSL_TIERS[1].paperCount).toBe(10);
    });
  });

  describe('2. Authoritative Syllabus Taxonomies', () => {
    it('retrieves the complete GATE DA taxonomy with 8 subjects and 196 topics', () => {
      const tax = getExamTaxonomy('gate-da');
      expect(tax).not.toBeNull();
      expect(tax?.subjects.length).toBe(8);

      const totalTopics = tax?.subjects.reduce((sum, s) => sum + s.topics.length, 0);
      expect(totalTopics).toBe(196);

      const subjectIds = tax?.subjects.map((s) => s.id);
      expect(subjectIds).toContain('probability_and_statistics');
      expect(subjectIds).toContain('linear_algebra');
      expect(subjectIds).toContain('calculus_and_optimization');
      expect(subjectIds).toContain('programming_data_structures_and_algorithms');
      expect(subjectIds).toContain('database_management_and_warehousing');
      expect(subjectIds).toContain('machine_learning');
      expect(subjectIds).toContain('artificial_intelligence');
      expect(subjectIds).toContain('general_aptitude');
    });

    it('retrieves SSC CHSL Tier 1 taxonomy with exactly 4 standard CBT subjects', () => {
      const t1Tax = getExamTaxonomy('ssc-chsl-tier1');
      expect(t1Tax).not.toBeNull();
      expect(t1Tax?.subjects.length).toBe(4);

      const subjectIds = t1Tax?.subjects.map((s) => s.id);
      expect(subjectIds).toContain('english_language');
      expect(subjectIds).toContain('general_intelligence_reasoning');
      expect(subjectIds).toContain('quantitative_aptitude');
      expect(subjectIds).toContain('general_awareness');
      expect(subjectIds).not.toContain('computer_knowledge');
    });

    it('retrieves SSC CHSL Tier 2 taxonomy with Computer Knowledge and Descriptive Writing', () => {
      const t2Tax = getExamTaxonomy('ssc-chsl-tier2');
      expect(t2Tax).not.toBeNull();
      expect(t2Tax?.subjects.length).toBe(6);

      const subjectIds = t2Tax?.subjects.map((s) => s.id);
      expect(subjectIds).toContain('computer_knowledge');
      expect(subjectIds).toContain('descriptive_writing');
    });
  });

  describe('3. Practice Catalog & Honest Topic Empty States', () => {
    it('preserves all 196 GATE DA topics in the practice catalog even if question count is 0', () => {
      const catalog = TopicPracticeService.getPracticeCatalog('gate-da');
      expect(catalog).not.toBeNull();
      expect(catalog.subjects.length).toBe(8);

      const totalTopicsInCatalog = catalog.subjects.reduce((sum, s) => sum + s.topics.length, 0);
      expect(totalTopicsInCatalog).toBe(196);

      // Verify at least some topics have 0 verified questions and are retained honestly
      const zeroCountTopics = catalog.subjects
        .flatMap((s) => s.topics)
        .filter((t) => t.verifiedQuestionCount === 0);
      expect(zeroCountTopics.length).toBeGreaterThan(0);
    });

    it('preserves all Tier 1 subjects and topics in SSC CHSL Tier 1 catalog', () => {
      const catalog = TopicPracticeService.getPracticeCatalog('ssc-chsl-tier1');
      expect(catalog.subjects.length).toBe(4);
      expect(catalog.totalVerifiedQuestions).toBeGreaterThanOrEqual(0);
    });
  });

  describe('4. Student Topic-First UX & Hierarchy Navigation', () => {
    it('renders GATE discipline selector and syllabus hierarchy breadcrumbs', () => {
      render(
        <TopicPracticeScreen
          initialExamId="gate"
          onBack={mockOnBack}
          onStartTest={mockOnStartTest}
        />
      );

      // GATE Discipline selector is visible
      expect(screen.getByText(/GATE Discipline \(All 30 Official Disciplines\)/i)).toBeInTheDocument();
      expect(screen.getByText('All Disciplines (Core View)')).toBeInTheDocument();
      expect(screen.getByText(/DA: Data/i)).toBeInTheDocument();
      expect(screen.getByText(/CS: Computer/i)).toBeInTheDocument();

      // Syllabus Hierarchy breadcrumb and Live Test Summary are present
      expect(screen.getByText(/Syllabus Hierarchy:/i)).toBeInTheDocument();
      expect(screen.getAllByText('All Disciplines / Core View').length).toBeGreaterThanOrEqual(1);
    });

    it('renders SSC CHSL tier selector and updates breadcrumb when switching tiers', () => {
      render(
        <TopicPracticeScreen
          initialExamId="ssc-chsl"
          onBack={mockOnBack}
          onStartTest={mockOnStartTest}
        />
      );

      // SSC CHSL Tier selector is visible
      expect(screen.getByText(/SSC CHSL Examination Tier/i)).toBeInTheDocument();
      expect(screen.getByText('All Tiers (Combined)')).toBeInTheDocument();
      expect(screen.getByText('Tier 1 (CBT)')).toBeInTheDocument();
      expect(screen.getByText('Tier 2 (CBT & Descriptive)')).toBeInTheDocument();

      // Click Tier 1
      const tier1Btn = screen.getByText('Tier 1 (CBT)');
      fireEvent.click(tier1Btn);

      // Breadcrumb & Summary update to Tier 1
      expect(screen.getAllByText('Tier 1 (Computer-Based Exam)').length).toBeGreaterThanOrEqual(1);
    });

    it('allows switching to GATE DA discipline and displays DA subjects', () => {
      render(
        <TopicPracticeScreen
          initialExamId="gate"
          onBack={mockOnBack}
          onStartTest={mockOnStartTest}
        />
      );

      // Click DA quick switcher pill
      const daPill = screen.getByText(/DA: Data/i);
      fireEvent.click(daPill);

      // Breadcrumb & Summary update to Data Science and Artificial Intelligence
      expect(
        screen.getAllByText('Data Science and Artificial Intelligence (DA)').length
      ).toBeGreaterThanOrEqual(1);
    });

    it('persists generated practice test in localStorage via TopicPracticeService', () => {
      const paper = TopicPracticeService.generatePracticeTest({
        examId: 'gate',
        subjectId: 'general_aptitude',
        topicIds: ['verbal_aptitude'],
        questionCount: 5,
        durationMinutes: 15,
        isUntimed: false,
        difficulty: 'mixed',
        source: 'both',
        userId: 'student_10a',
        includeProvisional: true,
      });

      expect(paper).toBeDefined();
      expect(paper.id).toContain('practice_');

      TopicPracticeService.persistPracticePaper(paper, 'student_10a');
      const retrieved = TopicPracticeService.getPersistedPracticePaper(paper.id, 'student_10a');
      expect(retrieved).toBeDefined();
      expect(retrieved?.id).toBe(paper.id);
    });
  });
});
