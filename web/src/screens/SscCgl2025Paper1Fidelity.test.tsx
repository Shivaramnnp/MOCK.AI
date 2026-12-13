/** @vitest-environment jsdom */
import React from 'react';
import fs from 'fs';
import path from 'path';
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { LatexRenderer } from '../components/LatexRenderer';
import { ExamService } from '../services/examService';
import { TopicPracticeService } from '../services/practice/topicPracticeService';
import { getQuestionTopicMetadata } from '../services/taxonomy/topicClassifier';
import { evaluateQuestionClassificationEligibility } from '../services/taxonomy/manualClassificationService';
import { checkEncodingAndMojibakeInvariants } from '../services/uadue/invariants/invariants';

const PAPER_1_ID = 'ssc-cgl-2025-12sep-s1';
const PAPER_2_ID = 'ssc-cgl-2025-12sep-s2';
const PAPER_3_ID = 'ssc-cgl-2025-12sep-s3';
const INGESTED_PAPER_IDS = [
  PAPER_1_ID,
  PAPER_2_ID,
  PAPER_3_ID,
  'ssc-cgl-2025-14sep-s1',
  'ssc-cgl-2025-14sep-s2',
  'ssc-cgl-2025-15sep-s1',
  'ssc-cgl-2025-15sep-s2',
  'ssc-cgl-2025-15sep-s3',
  'ssc-cgl-2025-16sep-s2',
  'ssc-cgl-2025-17sep-s1',
  'ssc-cgl-2025-17sep-s3',
  'ssc-cgl-2025-18sep-s1',
  'ssc-cgl-2025-18sep-s2',
];

describe('SSC CGL 2025 Tier 1 — 13 Verified Papers (12 Sep – 18 Sep 2025) Fidelity Suite', () => {
  afterEach(() => {
    cleanup();
  });

  it('registers ssc-cgl in catalog as AVAILABLE and resolves all 46 ingested papers across Tier 1 and Tier 2', () => {
    const exam = ExamService.getExamById('ssc-cgl');
    expect(exam).toBeDefined();
    expect(exam?.status).toBe('AVAILABLE');
    expect(exam?.paperCount).toBe(46);

    const papers = ExamService.getPapersForExam('ssc-cgl');
    const tier1Papers = ExamService.getPapersForExam('ssc-cgl-tier1');
    const tier2Papers = ExamService.getPapersForExam('ssc-cgl-tier2');
    expect(papers).toHaveLength(46);
    expect(tier1Papers).toHaveLength(45);
    expect(tier2Papers).toHaveLength(1);
    for (const pid of INGESTED_PAPER_IDS) {
      expect(papers.some((p) => p.id === pid)).toBe(true);
      expect(tier1Papers.some((p) => p.id === pid)).toBe(true);

      const paper = ExamService.getPaperById(pid)!;
      expect(paper).toBeDefined();
      expect(paper.totalQuestions).toBe(100);
      expect(paper.totalMarks).toBe(200);
      expect(paper.durationMinutes).toBe(60);
      expect(paper.isComplete).toBe(pid !== 'ssc-cgl-2025-18sep-s1');
      expect(paper.sections).toHaveLength(4);
      expect(paper.sections.map((s) => s.id)).toEqual([
        'reasoning',
        'general_awareness',
        'quant',
        'english',
      ]);
      for (const sec of paper.sections) {
        expect(sec.questionCount).toBe(25);
      }
    }
  });

  it('passes UADUE encoding invariants, options/keys integrity, and asset disk checks for all 1,300 questions', () => {
    const publicDir = path.resolve(__dirname, '../../public');

    for (const pid of INGESTED_PAPER_IDS) {
      const paper = ExamService.getPaperById(pid)!;
      for (const q of paper.questions) {
        const isAuthenticDuplicateOptionDefect =
          pid === 'ssc-cgl-2025-18sep-s1' && q.questionNumber === 73;

        expect(q.options).toHaveLength(4);
        expect(q.options.every((o) => o.trim().length > 0)).toBe(true);
        if (isAuthenticDuplicateOptionDefect) {
          expect(q.verificationStatus).toBe('REVIEW_REQUIRED');
          expect(new Set(q.options).size).toBe(3);
        } else {
          expect(q.verificationStatus).toBe('VERIFIED');
          expect(new Set(q.options).size).toBe(4);
        }
        expect(['A', 'B', 'C', 'D']).toContain(q.correctAnswer);
        expect(q.correctAnswerIndex).toBe(q.correctAnswer.charCodeAt(0) - 65);

        const combinedText = `${q.questionText}\n${q.options.join('\n')}`;
        expect(/[\u0900-\u097F]/.test(combinedText)).toBe(false);

        const reports = checkEncodingAndMojibakeInvariants(combinedText);
        for (const rep of reports) {
          expect(rep.passed).toBe(true);
        }

        if (q.diagramUrl) {
          const assetPath = path.join(publicDir, q.diagramUrl.replace(/^\//, ''));
          expect(fs.existsSync(assetPath)).toBe(true);
          expect(fs.statSync(assetPath).size).toBeGreaterThan(0);
        }
      }
    }
  });

  it('renders math fractions, exponents, symbolic operators, RC passages, and highlighted spans cleanly across Paper 1', () => {
    const paper = ExamService.getPaperById(PAPER_1_ID)!;
    const byNum = new Map(paper.questions.map((q) => [q.questionNumber, q]));

    // Q25 symbolic operator substitution
    const q25 = byNum.get(25)!;
    expect(q25.questionText).toContain('@');
    expect(q25.correctAnswer).toBe('C');
    expect(q25.options[2]).toBe('16');
    const r25 = render(<LatexRenderer content={q25.questionText} />);
    expect(r25.container.textContent).toContain('9 # 2 @ 3 $ 1');

    // Q51 & Q53 stacked KaTeX fractions
    const q53 = byNum.get(53)!;
    expect(q53.correctAnswer).toBe('C');
    const r53 = render(<LatexRenderer content={q53.questionText} />);
    expect(r53.container.querySelector('.katex')).not.toBeNull();
    const r53Opt = render(<LatexRenderer content={q53.options[2]} />);
    expect(r53Opt.container.querySelector('.katex')).not.toBeNull();

    // Q54 Table asset without duplicate Hindi asset
    const q54 = byNum.get(54)!;
    expect(q54.diagramUrl).toBe(`/exam-assets/ssc/cgl/2025/${PAPER_1_ID}/q54_diag.png`);
    expect(q54.correctAnswer).toBe('B');
    expect(q54.options[1]).toBe('12:11');

    // Q75 cube identities rendered cleanly in KaTeX
    const q75 = byNum.get(75)!;
    expect(q75.correctAnswer).toBe('B');
    expect(q75.options[1]).toBe('-14820');
    const r75 = render(<LatexRenderer content={q75.questionText} />);
    expect(r75.container.querySelector('.katex')).not.toBeNull();

    // Q88, Q95, Q96 preserve highlighted <mark> target spans
    for (const qn of [88, 95, 96]) {
      const q = byNum.get(qn)!;
      expect(q.questionText).toContain('<mark>');
      const rendered = render(<LatexRenderer content={q.questionText} />);
      const mark = rendered.container.querySelector('mark');
      expect(mark).not.toBeNull();
      expect(mark!.textContent!.trim().length).toBeGreaterThan(3);
    }

    // Q90-Q94 include full shared passage text with clean hyphens and zero PNG fallback
    for (const qn of [90, 91, 92, 93, 94]) {
      const q = byNum.get(qn)!;
      expect(q.diagramUrl).toBeNull();
      expect(q.questionText).toContain('While education and wisdom are often conflated');
      expect(q.questionText).toContain('decision-making');
      expect(q.questionText).toContain('<b>Question:</b>');
    }
  });

  it('renders Paper 2 (12 Sep Shift 2) addresses, spaced $ operators, continued fractions, radicals, <mark>, and RC passages cleanly', () => {
    const paper2 = ExamService.getPaperById(PAPER_2_ID)!;
    const byNum = new Map(paper2.questions.map((q) => [q.questionNumber, q]));

    // Q10 preserves exact address '3/5' without KaTeX fraction conversion
    const q10 = byNum.get(10)!;
    expect(q10.questionText).toContain('3/5, Lotus Enclave');
    expect(q10.questionText).not.toContain('\\frac{3}{5}');
    expect(q10.correctAnswer).toBe('B');

    // Q20 preserves multiple spaced '$' operator tokens literally
    const q20 = byNum.get(20)!;
    const r20 = render(<LatexRenderer content={q20.questionText} />);
    expect(r20.container.textContent).toContain('7 $ 3 = 58');
    expect(r20.container.textContent).toContain('5 $ 1?');

    // Q24, Q53, Q73 render KaTeX fractions and nested radicals without katex-error
    for (const qn of [24, 53, 73]) {
      const q = byNum.get(qn)!;
      const rendered = render(<LatexRenderer content={q.questionText} />);
      expect(rendered.container.querySelector('.katex')).not.toBeNull();
      expect(rendered.container.querySelector('.katex-error')).toBeNull();
    }

    // Q88, Q95, Q96 preserve highlighted <mark> target spans
    for (const qn of [88, 95, 96]) {
      const q = byNum.get(qn)!;
      expect(q.questionText).toContain('<mark>');
      const rendered = render(<LatexRenderer content={q.questionText} />);
      expect(rendered.container.querySelector('mark')).not.toBeNull();
    }

    // Q90-Q94 include full social-media democracy passage text cleanly
    for (const qn of [90, 91, 92, 93, 94]) {
      const q = byNum.get(qn)!;
      expect(q.diagramUrl).toBeNull();
      expect(q.questionText).toContain('The proliferation of social media');
      expect(q.questionText).toContain('<b>Question:</b>');
    }
  });

  it('preserves Paper 3 (12 Sep Shift 3) visual verification fixes, Unicode cleanliness, and KaTeX rendering', () => {
    const paper3 = ExamService.getPaperById(PAPER_3_ID)!;
    expect(paper3).toBeDefined();
    const questions = paper3.questions;
    expect(questions).toHaveLength(100);
    const byNum = new Map(questions.map((q) => [q.questionNumber, q]));

    // Ensure zero Devanagari or Cyrillic leakage across all 13 ingested papers (1,300 questions)
    const forbiddenScript = /[\u0900-\u097F\u0400-\u04FF]/;
    for (const pid of INGESTED_PAPER_IDS) {
      for (const q of ExamService.getPaperById(pid)!.questions) {
        expect(q.questionText).not.toMatch(forbiddenScript);
        for (const opt of q.options) {
          expect(opt).not.toMatch(forbiddenScript);
        }
        if (q.explanation) {
          expect(q.explanation).not.toMatch(forbiddenScript);
        }
      }
    }

    // Q8: address comparison keeps 45/1 cleanly
    expect(byNum.get(8)!.options[3]).toContain('45/1');
    expect(byNum.get(8)!.correctAnswerIndex).toBe(1);

    // Q16: spaced $ operator must remain literal without breaking KaTeX math delimiters
    const q16 = byNum.get(16)!;
    expect(q16.questionText).toBe('If 6 $ 2 = 20 and 4 $ 3 = 19, then 5 $ 2 = ?');
    expect(q16.correctAnswerIndex).toBe(1);

    // Q17: star/hash cipher symbols preserved cleanly
    const q17 = byNum.get(17)!;
    expect(q17.questionText).toContain('★3#5');
    expect(q17.options[3]).toBe('5#3★');
    expect(q17.correctAnswerIndex).toBe(3);

    // Q23: percentage operator formula
    const q23 = byNum.get(23)!;
    expect(q23.questionText).toContain('a \\text{ \\% } b = 37');
    expect(q23.correctAnswerIndex).toBe(1);

    // Q53 & Q75: radical fractions and radians formula
    expect(byNum.get(53)!.questionText).toContain('\\frac{1}{7+\\sqrt{2}}');
    expect(byNum.get(53)!.correctAnswerIndex).toBe(0);
    expect(byNum.get(75)!.questionText).toContain('\\frac{2\\pi}{3}');
    expect(byNum.get(75)!.correctAnswerIndex).toBe(2);

    // Q88, Q95, Q96 preserve highlighted <mark> target spans
    for (const qn of [88, 95, 96]) {
      expect(byNum.get(qn)!.questionText).toContain('<mark>');
    }

    // Q90-Q94 include full groupthink passage text cleanly with no diagram
    for (const qn of [90, 91, 92, 93, 94]) {
      const q = byNum.get(qn)!;
      expect(q.diagramUrl).toBeNull();
      expect(q.questionText).toContain('Group thinking, often referred to as groupthink');
      expect(q.questionText).toContain('<b>Question:</b>');
    }

    // Q16, Q23, Q53, Q75 render via LatexRenderer with zero KaTeX errors
    for (const qn of [16, 23, 53, 75]) {
      const q = byNum.get(qn)!;
      const rendered = render(<LatexRenderer content={q.questionText} />);
      expect(rendered.container.textContent?.length).toBeGreaterThan(0);
      expect(rendered.container.querySelector('.katex-error')).toBeNull();
      if (qn === 16) {
        expect(rendered.container.textContent).toContain('6 $ 2 = 20');
      }
      rendered.unmount();
    }
  });

  it('preserves Papers 4–13 source fidelity: no trig leakage in English, authentic 18 Sep S1 Q73 defect, and diagram URLs', () => {
    for (const pid of INGESTED_PAPER_IDS) {
      const paper = ExamService.getPaperById(pid)!;
      for (const q of paper.questions) {
        if (q.sectionId === 'english') {
          const engPayload = `${q.questionText}\n${q.options.join('\n')}`;
          expect(/\\(sin|cos|tan|cot|sec|csc)\b/.test(engPayload)).toBe(false);
        }
      }
    }

    const q78Sep17S3 = ExamService.getPaperById('ssc-cgl-2025-17sep-s3')!.questions.find(
      (q) => q.questionNumber === 78
    )!;
    expect(q78Sep17S3.options).toEqual(['Depravity', 'Vice', 'Morality', 'Sin']);
    expect(q78Sep17S3.correctAnswer).toBe('C');

    const q73Sep18S1 = ExamService.getPaperById('ssc-cgl-2025-18sep-s1')!.questions.find(
      (q) => q.questionNumber === 73
    )!;
    expect(q73Sep18S1.verificationStatus).toBe('REVIEW_REQUIRED');
    expect(q73Sep18S1.options[0]).toBe(q73Sep18S1.options[1]);

    expect(
      ExamService.getPaperById('ssc-cgl-2025-15sep-s1')!.questions.find((q) => q.questionNumber === 58)!
        .diagramUrl
    ).toBe('/exam-assets/ssc/cgl/2025/ssc-cgl-2025-15sep-s1/q58_diag.png');
    expect(
      ExamService.getPaperById('ssc-cgl-2025-16sep-s2')!.questions.find((q) => q.questionNumber === 48)!
        .diagramUrl
    ).toBe('/exam-assets/ssc/cgl/2025/ssc-cgl-2025-16sep-s2/q48_diag.png');
    expect(
      ExamService.getPaperById('ssc-cgl-2025-18sep-s2')!.questions.find((q) => q.questionNumber === 49)!
        .diagramUrl
    ).toBe('/exam-assets/ssc/cgl/2025/ssc-cgl-2025-18sep-s2/q49_diag.png');
  });

  it('renders square and cube unit exponents across Paper 1 Q71, Paper 2 Q66, and Paper 3 Q71 without raw braces', () => {
    const cases: Array<[string, number]> = [
      [PAPER_1_ID, 71],
      [PAPER_2_ID, 66],
      [PAPER_3_ID, 71],
    ];
    for (const [paperId, qNum] of cases) {
      const q = ExamService.getPaperById(paperId)!.questions.find((item) => item.questionNumber === qNum)!;
      expect(q).toBeDefined();
      for (const sample of [q.questionText, ...q.options]) {
        const rendered = render(<LatexRenderer content={sample} />);
        expect(rendered.container.querySelector('.katex-error')).toBeNull();
        expect(rendered.container.textContent).not.toContain('^{');
        expect(rendered.container.textContent).not.toContain('_{');
        rendered.unmount();
      }
      for (const opt of q.options) {
        const renderedOpt = render(<LatexRenderer content={opt} />);
        expect(renderedOpt.container.querySelector('.katex')).not.toBeNull();
        renderedOpt.unmount();
      }
    }
  });

  it('wires ssc-cgl questions into TopicPracticeService without cross-exam leakage', () => {
    TopicPracticeService.clearIndexCache();
    const catalog = TopicPracticeService.getPracticeCatalog('ssc-cgl');
    expect(catalog.subjects.map((s) => s.id)).toEqual(
      expect.arrayContaining([
        'english_language',
        'general_intelligence_reasoning',
        'quantitative_aptitude',
        'general_awareness',
      ])
    );
    const totalEligible = catalog.subjects.reduce(
      (sum, s) =>
        sum +
        s.topics.reduce((tSum, t) => tSum + t.verifiedQuestionCount + t.provisionalQuestionCount, 0),
      0
    );
    expect(totalEligible).toBeGreaterThan(0);
    expect(catalog.totalUnclassifiedQuestions).toBe(0);

    const pool = TopicPracticeService.getMatchingQuestionPool('ssc-cgl', ['vocabulary'], {
      includeProvisional: true,
    });
    expect(pool.length).toBeGreaterThan(0);
    expect(pool.every((q) => q.examId === 'ssc-cgl')).toBe(true);
  });

  it('classifies all 1,300 SSC CGL 2025 Tier 1 questions across 13 papers with zero unclassified items and accurate Shift 2 topics', () => {
    for (const pid of INGESTED_PAPER_IDS) {
      const paper = ExamService.getPaperById(pid)!;
      expect(paper.questions).toHaveLength(100);
      for (const q of paper.questions) {
        const evalRes = evaluateQuestionClassificationEligibility(q, paper, 'ssc-cgl');
        expect(evalRes.isStrictlyUnclassified).toBe(false);
        expect(evalRes.metadata.primaryTopicId).not.toBe('uncategorized');
      }
    }

    const paper2 = ExamService.getPaperById(PAPER_2_ID)!;
    const byNum = new Map(paper2.questions.map((q) => [q.questionNumber, q]));
    const expectedShift2Topics: Array<[number, string, string?]> = [
      [6, 'series'],
      [8, 'logical_reasoning'],
      [10, 'logical_reasoning'],
      [12, 'analogy'],
      [14, 'analogy'],
      [17, 'classification'],
      [20, 'logical_reasoning'],
      [24, 'logical_reasoning'],
      [31, 'history'],
      [32, 'geography'],
      [35, 'current_affairs_static_gk'],
      [40, 'general_science'],
      [43, 'polity'],
      [45, 'economics'],
      [46, 'current_affairs_static_gk'],
      [48, 'polity'],
      [51, 'number_system'],
      [53, 'number_system'],
      [56, 'arithmetic'],
      [57, 'arithmetic'],
      [62, 'arithmetic'],
      [66, 'mensuration'],
      [67, 'trigonometry'],
      [68, 'geometry'],
      [71, 'algebra'],
      [82, 'grammar', 'fill_in_the_blanks'],
      [83, 'grammar', 'fill_in_the_blanks'],
      [84, 'grammar', 'fill_in_the_blanks'],
      [87, 'grammar', 'active_passive_voice'],
    ];

    for (const [qNum, expectedTopic, expectedSubtopic] of expectedShift2Topics) {
      const meta = getQuestionTopicMetadata(byNum.get(qNum)!, 'ssc-cgl', byNum.get(qNum)!.sectionName);
      expect(meta.primaryTopicId).toBe(expectedTopic);
      expect(meta.classificationStatus).toBe('VERIFIED');
      if (expectedSubtopic) {
        expect(meta.subtopicId).toBe(expectedSubtopic);
      }
    }

    // Safety guard: spelling blanks remain Vocabulary, and blank-only stems remain UNCLASSIFIED
    const spellingBlank = getQuestionTopicMetadata(
      {
        id: 'cgl-guard-spelling-blank',
        sectionName: 'English Comprehension',
        questionText: 'Select the correctly spelt word to fill in the blank: He showed great ____.',
        options: ['persistance', 'persistence', 'parsistance', 'parcistance'],
      },
      'ssc-cgl',
      'English Comprehension'
    );
    expect(spellingBlank.primaryTopicId).toBe('vocabulary');

    const emptyWithBlanksOnly = getQuestionTopicMetadata(
      {
        id: 'cgl-guard-empty',
        sectionName: 'English Comprehension',
        questionText: '   ',
        options: ['nor', 'or', 'and', 'but'],
      },
      'ssc-cgl',
      'English Comprehension'
    );
    expect(emptyWithBlanksOnly.classificationStatus).toBe('UNCLASSIFIED');
    expect(emptyWithBlanksOnly.confidence).toBe(0);
  });

  it('validates all 46 SSC CGL 2025 papers (4,605 Qs), Tier 2 structure/rendering, assets on disk, and zero unclassified topics', () => {
    const publicDir = path.resolve(__dirname, '../../public');
    const allPapers = ExamService.getPapersForExam('ssc-cgl');
    expect(allPapers).toHaveLength(46);

    let totalQuestions = 0;
    const forbiddenScript = /[\u0900-\u097F\u0400-\u04FF]/;

    for (const paper of allPapers) {
      expect(paper.questions.length).toBe(paper.totalQuestions);
      const tierExamId = paper.tier?.includes('2') ? 'ssc-cgl-tier2' : 'ssc-cgl-tier1';

      for (const q of paper.questions) {
        totalQuestions++;
        expect(q.options).toHaveLength(4);
        expect(q.options.every((o) => o.trim().length > 0)).toBe(true);
        expect(['A', 'B', 'C', 'D']).toContain(q.correctAnswer);
        expect(q.correctAnswerIndex).toBe(q.correctAnswer.charCodeAt(0) - 65);

        const combined = `${q.questionText}\n${q.options.join('\n')}`;
        expect(combined).not.toMatch(forbiddenScript);
        for (const rep of checkEncodingAndMojibakeInvariants(combined)) {
          expect(rep.passed).toBe(true);
        }

        if (q.diagramUrl) {
          const assetPath = path.join(publicDir, q.diagramUrl.replace(/^\//, ''));
          expect(fs.existsSync(assetPath)).toBe(true);
          expect(fs.statSync(assetPath).size).toBeGreaterThan(0);
        }
        if (q.optionImages) {
          for (const optImg of q.optionImages) {
            if (optImg) {
              const assetPath = path.join(publicDir, optImg.replace(/^\//, ''));
              expect(fs.existsSync(assetPath)).toBe(true);
              expect(fs.statSync(assetPath).size).toBeGreaterThan(0);
            }
          }
        }

        const evalRes = evaluateQuestionClassificationEligibility(q, paper, 'ssc-cgl');
        expect(evalRes.isStrictlyUnclassified).toBe(false);
        expect(evalRes.metadata.primaryTopicId).not.toBe('uncategorized');

        const tierMeta = getQuestionTopicMetadata(q, tierExamId, q.sectionName || q.sectionId);
        expect(tierMeta.primaryTopicId).not.toBe('uncategorized');
      }
    }

    expect(totalQuestions).toBe(4605);

    // Tier 2 (19 Jan 2026 Paper I) structural, rendering & topic checks
    const tier2 = ExamService.getPaperById('ssc-cgl-2025-19jan-s1-tier2')!;
    expect(tier2).toBeDefined();
    expect(tier2.isComplete).toBe(true);
    expect(tier2.totalQuestions).toBe(150);
    expect(tier2.totalMarks).toBe(450);
    expect(tier2.durationMinutes).toBe(135);
    expect(tier2.sections.map((s) => s.questionCount)).toEqual([30, 30, 45, 25, 20]);

    const t2ByNum = new Map(tier2.questions.map((q) => [q.questionNumber, q]));

    // Highlighted target spans preserved in Tier 2
    for (const qn of [72, 77, 83, 146]) {
      const q = t2ByNum.get(qn)!;
      expect(q.questionText).toContain('<mark>');
      const rendered = render(<LatexRenderer content={q.questionText} />);
      expect(rendered.container.querySelector('mark')).not.toBeNull();
      rendered.unmount();
    }

    // Tier 2 Q29 literal currency tokens ($360 / $250) do not trigger false KaTeX errors
    const q29 = t2ByNum.get(29)!;
    const r29 = render(<LatexRenderer content={q29.questionText} />);
    expect(r29.container.querySelector('.katex-error')).toBeNull();
    r29.unmount();

    // Tier 2 Q45 double matrix preserves native markdown table with no redundant image fallback
    const q45 = t2ByNum.get(45)!;
    expect(q45.diagramUrl).toBeNull();
    expect(q45.questionText).toContain('**Matrix-I**');

    // Tier 2 Q60 optionImages + Tier 2 Computer/English/Quant topic checks
    expect(t2ByNum.get(60)!.optionImages).toHaveLength(4);
    const tier2ExpectedTopics: Array<[number, string]> = [
      [6, 'data_interpretation'],
      [7, 'data_interpretation'],
      [22, 'data_interpretation'],
      [23, 'data_interpretation'],
      [27, 'data_interpretation'],
      [45, 'coding_decoding'],
      [60, 'spatial_visual'],
      [75, 'vocabulary'],
      [133, 'networking_internet'],
      [134, 'ms_office'],
      [139, 'ms_office'],
      [145, 'cybersecurity'],
      [146, 'ms_office'],
      [147, 'computer_basics'],
    ];
    for (const [qn, expectedTopic] of tier2ExpectedTopics) {
      const q = t2ByNum.get(qn)!;
      const m = getQuestionTopicMetadata(q, 'ssc-cgl-tier2', q.sectionName || q.sectionId);
      expect(m.primaryTopicId).toBe(expectedTopic);
    }
  });
});
