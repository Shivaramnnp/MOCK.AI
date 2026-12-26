import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { StructuredContentRenderer } from '../components/StructuredContentRenderer';
import { ExamService } from '../services/examService';
import { TopicPracticeService } from '../services/practice/topicPracticeService';
import {
  getQuestionTopicMetadata,
  UNCATEGORIZED_TOPIC_ID,
} from '../services/taxonomy/topicClassifier';
import { evaluateQuestionClassificationEligibility } from '../services/taxonomy/manualClassificationService';
import { checkEncodingAndMojibakeInvariants } from '../services/uadue/invariants/invariants';

const PUBLIC_ROOT = path.resolve(__dirname, '../../public');

// The 4 papers where the official source compilation PDF itself contains verbatim Hindi leakage or a duplicate option
const EXPECTED_REVIEW_PAPER_IDS = new Set([
  'rrb-ntpc-2025-grad-cbt1-13jun-s3',
  'rrb-ntpc-2025-grad-cbt1-23jun-s1',
  'rrb-ntpc-2025-ug-cbt1-02sep-s3',
  'rrb-ntpc-2025-ug-cbt1-08aug-s3',
]);

// Verbatim Hindi-text questions published inside those 3 official source PDFs
const SOURCE_HINDI_QUESTION_KEYS = new Set([
  'rrb-ntpc-2025-grad-cbt1-23jun-s1-q60',
  'rrb-ntpc-2025-ug-cbt1-02sep-s3-q56',
  'rrb-ntpc-2025-ug-cbt1-02sep-s3-q76',
  'rrb-ntpc-2025-ug-cbt1-08aug-s3-q30',
  'rrb-ntpc-2025-ug-cbt1-08aug-s3-q39',
  'rrb-ntpc-2025-ug-cbt1-08aug-s3-q59',
  'rrb-ntpc-2025-ug-cbt1-08aug-s3-q62',
  'rrb-ntpc-2025-ug-cbt1-08aug-s3-q77',
]);

describe('RRB NTPC 2025 Complete 107-Paper Ingestion & Fidelity Suite', () => {
  it('registers rrb-ntpc as AVAILABLE and resolves all 107 papers (10,760 Qs) across all 4 stages', () => {
    const exam = ExamService.getExamById('rrb-ntpc');
    expect(exam).toBeDefined();
    expect(exam?.status).toBe('AVAILABLE');
    expect(exam?.category).toBe('Railways');
    expect(exam?.paperCount).toBe(107);
    expect(exam?.availableYears).toEqual([2025]);

    const allPapers = ExamService.getPapersForExam('rrb-ntpc');
    expect(allPapers).toHaveLength(107);

    const gradCbt1 = ExamService.getPapersForExam('rrb-ntpc-grad-cbt1');
    const gradCbt2 = ExamService.getPapersForExam('rrb-ntpc-grad-cbt2');
    const ugCbt1 = ExamService.getPapersForExam('rrb-ntpc-ug-cbt1');
    const ugCbt2 = ExamService.getPapersForExam('rrb-ntpc-ug-cbt2');

    expect(gradCbt1).toHaveLength(47);
    expect(gradCbt2).toHaveLength(2);
    expect(ugCbt1).toHaveLength(57);
    expect(ugCbt2).toHaveLength(1);

    const totalQuestions = allPapers.reduce((acc, p) => acc + p.questions.length, 0);
    expect(totalQuestions).toBe(10760);

    for (const p of ugCbt1) {
      expect(p.sections.map((s) => [s.id, s.questionCount])).toEqual([
        ['general_awareness', 40],
        ['mathematics', 30],
        ['reasoning', 30],
      ]);
    }

    for (const p of [...gradCbt1, ...gradCbt2, ...ugCbt2]) {
      expect(p.sections).toHaveLength(1);
      expect(p.sections[0].id).toBe('combined');
    }

    for (const p of allPapers) {
      expect(p.isComplete).toBe(!EXPECTED_REVIEW_PAPER_IDS.has(p.id));
    }
  });

  it('passes UADUE encoding invariants, 4-option integrity, answer-key validation, and disk asset checks for all 10,760 questions', () => {
    const allPapers = ExamService.getPapersForExam('rrb-ntpc');
    const encodingFailures: string[] = [];
    const assetFailures: string[] = [];
    const checkedAssets = new Map<string, boolean>();

    const checkAssetExists = (url: string, label: string) => {
      if (checkedAssets.has(url)) {
        if (!checkedAssets.get(url)) assetFailures.push(`${label}: missing ${url}`);
        return;
      }
      const rel = url.replace(/^\//, '');
      const fullPath = path.join(PUBLIC_ROOT, rel);
      let ok = fs.existsSync(fullPath) && fs.statSync(fullPath).size > 64;
      if (ok) {
        const fd = fs.openSync(fullPath, 'r');
        const sig = Buffer.alloc(8);
        fs.readSync(fd, sig, 0, 8, 0);
        fs.closeSync(fd);
        ok = sig.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
      }
      checkedAssets.set(url, ok);
      if (!ok) assetFailures.push(`${label}: missing, empty, or invalid PNG ${fullPath}`);
    };

    for (const paper of allPapers) {
      const sectionIds = new Set(paper.sections.map((s) => s.id));
      const expectedCount = paper.id.includes('-cbt2-') ? 120 : 100;
      expect(paper.questions).toHaveLength(expectedCount);

      for (const q of paper.questions) {
        expect(sectionIds.has(q.sectionId || '')).toBe(true);
        expect(q.options).toHaveLength(4);
        expect(['A', 'B', 'C', 'D']).toContain(q.correctAnswer);
        expect([0, 1, 2, 3]).toContain(q.correctAnswerIndex);
        expect(q.options[q.correctAnswerIndex!]).toBeDefined();
        expect(Boolean(q.questionText.trim() || q.diagramUrl)).toBe(true);

        // Single-ownership invariant between stem and option image URLs
        const stemUrls = q.diagramUrls || (q.diagramUrl ? [q.diagramUrl] : []);
        const optUrls = (q.optionImages || []).filter((u): u is string => Boolean(u));
        const overlap = stemUrls.filter((u) => optUrls.includes(u));
        expect(overlap).toHaveLength(0);

        for (const u of stemUrls) checkAssetExists(u, q.id);
        for (const u of optUrls) checkAssetExists(u, q.id);

        if (!SOURCE_HINDI_QUESTION_KEYS.has(q.id)) {
          const textBlob = [q.questionText, ...q.options].join('\n');
          const invFailures = checkEncodingAndMojibakeInvariants(textBlob).filter((r) => !r.passed);
          if (invFailures.length > 0) {
            encodingFailures.push(`${q.id}: ${invFailures.map((r) => r.invariantName).join(',')}`);
          }
        }
      }
    }

    expect(assetFailures).toEqual([]);
    expect(encodingFailures).toEqual([]);
    // Only genuine visual diagrams (9 stems) and non-LaTeX icon option sets (2 questions x 4 options = 8) remain as images
    expect(checkedAssets.size).toBe(17);
  });

  it('renders reconstructed coding Markdown tables, Unicode/KaTeX superscripts, and diagram/option assets cleanly', () => {
    const pGrad1 = ExamService.getPaperById('rrb-ntpc-2025-grad-cbt1-05jun-s1')!;
    const pGrad1Jun19 = ExamService.getPaperById('rrb-ntpc-2025-grad-cbt1-19jun-s3')!;
    const pGrad2 = ExamService.getPaperById('rrb-ntpc-2025-grad-cbt2-13oct-s1')!;
    const pUg1 = ExamService.getPaperById('rrb-ntpc-2025-ug-cbt1-01sep-s1')!;
    const pUg2 = ExamService.getPaperById('rrb-ntpc-2025-ug-cbt2-20dec-s1')!;

    // Vector table -> HTML <table> in Q51 and Q52
    const q51 = pGrad1.questions[50];
    expect(q51.questionText).toContain('| Number/Symbol |');
    const r51 = render(<StructuredContentRenderer fallbackText={q51.questionText} />);
    expect(r51.container.querySelector('table')).not.toBeNull();

    const q52 = pGrad1Jun19.questions[51];
    expect(q52.questionText).toContain('| Code |');
    const r52 = render(<StructuredContentRenderer fallbackText={q52.questionText} />);
    expect(r52.container.querySelector('table')).not.toBeNull();

    // Exponents & math notation render cleanly without stray raw artifact braces
    const q9 = pGrad1.questions[8];
    const q29 = pGrad2.questions[28];
    const q49 = pUg1.questions[48];
    const q19 = pUg2.questions[18];
    expect(q9.questionText).toContain('2x²');
    expect(q29.questionText).toContain('cm²');
    expect(q49.questionText).toContain('cm³');
    expect(q19.questionText).toContain('x²');

    for (const q of [q9, q29, q49, q19]) {
      const { container } = render(<StructuredContentRenderer fallbackText={q.questionText} />);
      expect(container.textContent).toBeTruthy();
      expect(container.textContent).not.toContain('^{');
    }

    // Dotless option regression (Grad CBT-1 05jun S1 Q40 Option D) and @CPJ@ superscript regression (21jun S2 Q29)
    expect(pGrad1.questions[39].options[3]).toBe('Rudradaman');
    const p21JunS2 = ExamService.getPaperById('rrb-ntpc-2025-grad-cbt1-21jun-s2')!;
    expect(p21JunS2.questions[28].options[0]).toBe('@CPJ@');
    expect(p21JunS2.questions[28].options[1]).toBe('@PCJ@');

    // Leading-space PDF superscript flag regressions & white-text tracking-ID filtering
    const p03SepS1 = ExamService.getPaperById('rrb-ntpc-2025-ug-cbt1-03sep-s1')!;
    expect(p03SepS1.questions[56].questionText).toBe('Evaluate 24².');
    const p09SepS3 = ExamService.getPaperById('rrb-ntpc-2025-ug-cbt1-09sep-s3')!;
    expect(p09SepS3.questions[67].questionText).toBe('Find the value of 14⁻²³ × 25⁻²³ × 15⁻²³.');
    const p13OctS2 = ExamService.getPaperById('rrb-ntpc-2025-grad-cbt2-13oct-s2')!;
    expect(p13OctS2.questions[9].questionText).toBe(
      'The total surface area of a solid hemisphere is $155\\text{ cm}^2$. Its radius (in cm) is ______. (Take $\\pi = \\frac{22}{7}$)'
    );
    expect(p13OctS2.questions[9].diagramUrl).toBeNull();
    expect(p13OctS2.questions[21].questionText).toBe(
      'Find the value of the following expression.\n$\\frac{3}{2} + \\left(\\frac{1}{1 + \\frac{3}{7}}\\right) - \\frac{3}{5}$'
    );
    expect(p13OctS2.questions[21].diagramUrl).toBeNull();

    // LaTeX conversion regressions for reported questions & xref-aliased option fix
    const q21Grad1 = pGrad1.questions[20];
    expect(q21Grad1.questionText).toBe(
      'Simplify: $\\frac{\\sqrt[3]{5832}}{\\sqrt[4]{10000}} \\times \\frac{5}{24} \\times 78$'
    );
    expect(q21Grad1.diagramUrl).toBeNull();

    const q53Grad1 = pGrad1.questions[52];
    expect(q53Grad1.questionText).toBe(
      'What is the value of $\\frac{3}{8} + \\frac{1}{8} + \\frac{5}{16} + \\frac{2}{8} - 2$?'
    );
    expect(q53Grad1.diagramUrl).toBeNull();
    expect(q53Grad1.optionImages).toBeNull();
    expect(q53Grad1.options).toEqual([
      '$-\\frac{23}{16}$',
      '$-\\frac{13}{16}$',
      '$-\\frac{15}{16}$',
      '$-\\frac{21}{16}$',
    ]);

    expect(q9.optionImages).toBeNull();
    expect(q9.options).toEqual(['$\\frac{8}{3}$', '$\\frac{3}{2}$', '$\\frac{5}{3}$', '$\\frac{7}{2}$']);

    // Genuine Venn diagram stays preserved as an image
    expect(pGrad1.questions[26].diagramUrl).toBe(
      '/exam-assets/rrb/ntpc/2025/rrb-ntpc-2025-grad-cbt1-05jun-s1/q27_diag.png'
    );

    // Converted coding table renders as an HTML <table> and preserves literal $ code symbol
    const p10JunS3 = ExamService.getPaperById('rrb-ntpc-2025-grad-cbt1-10jun-s3')!;
    const rCoding = render(<StructuredContentRenderer fallbackText={p10JunS3.questions[1].questionText} />);
    expect(rCoding.container.querySelector('table')).not.toBeNull();
  });

  it('wires rrb-ntpc into TopicPracticeService and manual classification without cross-exam leakage', () => {
    const catalog = TopicPracticeService.getPracticeCatalog('rrb-ntpc');
    expect(catalog.examId).toBe('rrb-ntpc');
    expect(catalog.subjects.map((s) => s.id)).toEqual([
      'general_awareness',
      'mathematics',
      'general_intelligence_reasoning',
    ]);

    const mathPool = TopicPracticeService.getMatchingQuestionPool('rrb-ntpc', ['arithmetic'], {
      source: 'pyq',
      includeProvisional: true,
    });
    expect(mathPool.length).toBeGreaterThan(200);
    expect(mathPool.every((q) => q.examId === 'rrb-ntpc')).toBe(true);

    const reasoningPool = TopicPracticeService.getMatchingQuestionPool('rrb-ntpc', ['coding_decoding', 'series'], {
      source: 'pyq',
      includeProvisional: true,
    });
    expect(reasoningPool.length).toBeGreaterThan(200);
    expect(reasoningPool.every((q) => q.examId === 'rrb-ntpc')).toBe(true);

    const gaPool = TopicPracticeService.getMatchingQuestionPool('rrb-ntpc', ['history', 'polity', 'general_science'], {
      source: 'pyq',
      includeProvisional: true,
    });
    expect(gaPool.length).toBeGreaterThan(300);
    expect(gaPool.every((q) => q.examId === 'rrb-ntpc')).toBe(true);

    // Stage track isolation: UG CBT-1 pool must never include Grad CBT-1/CBT-2 or UG CBT-2 questions
    const ugCbt1Pool = TopicPracticeService.getMatchingQuestionPool('rrb-ntpc-ug-cbt1', ['arithmetic'], {
      includeProvisional: true,
    });
    expect(ugCbt1Pool.length).toBeGreaterThan(100);
    expect(ugCbt1Pool.every((q) => q.id.includes('-ug-cbt1-'))).toBe(true);

    const practicePaper = TopicPracticeService.generatePracticeTest({
      examId: 'rrb-ntpc',
      subjectId: 'mathematics',
      topicIds: ['arithmetic', 'mensuration'],
      questionCount: 20,
      durationMinutes: 20,
      isUntimed: false,
      difficulty: 'mixed',
      source: 'pyq',
      includeProvisional: true,
    });
    expect(practicePaper.questions).toHaveLength(20);
    expect(practicePaper.questions.every((q) => q.examId === 'rrb-ntpc')).toBe(true);

    // Verify zero unclassified questions across all 10,760 questions (including OCR-enriched visual stems)
    const allPapers = ExamService.getPapersForExam('rrb-ntpc');
    let unclassifiedAll = 0;
    let totalQuestions = 0;
    for (const paper of allPapers) {
      for (const q of paper.questions) {
        const evalRes = evaluateQuestionClassificationEligibility(q, paper, 'rrb-ntpc');
        expect(evalRes.examId).toBe('rrb-ntpc');
        expect(evalRes.taxonomyId).toBe('rrb-ntpc');

        totalQuestions += 1;
        if (evalRes.metadata.primaryTopicId === UNCATEGORIZED_TOPIC_ID) {
          unclassifiedAll += 1;
        }
      }
    }

    // Verify stage-level getQuestionTopicMetadata resolution on representative papers
    for (const pid of [
      'rrb-ntpc-2025-grad-cbt1-05jun-s1',
      'rrb-ntpc-2025-grad-cbt2-13oct-s1',
      'rrb-ntpc-2025-ug-cbt1-01sep-s1',
      'rrb-ntpc-2025-ug-cbt2-20dec-s1',
    ]) {
      const p = ExamService.getPaperById(pid)!;
      const sampleMeta = getQuestionTopicMetadata(p.questions[0], p.id, p.questions[0].sectionName);
      expect(sampleMeta).toBeDefined();
    }

    expect(totalQuestions).toBe(10760);
    expect(unclassifiedAll).toBe(0);
  }, 45000);
});
