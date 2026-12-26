import { describe, it, expect } from 'vitest';
import JSZip from 'jszip';
import {
  COMPETITIVE_EXAMS_CATALOG,
  ECET_BRANCHES,
  getPapersForExam,
} from '../../../data/exams/catalog';
import { getExamTaxonomy } from '../../taxonomy/topicTaxonomy';
import {
  getDisciplinesForExamination,
  getClassificationExaminations,
  normalizeExamAndDiscipline,
} from '../../taxonomy/manualClassificationService';
import { universalExamRegistry } from '../../ingestion/universal/universalExamConfig';
import {
  ingestEcetEapcetPaperViaUadue,
  parseEcetEapcetAnswerKey,
  normalizeStateEntranceExamId,
  resolveEcetBranchMeta,
} from './ecetEapcetPaperIngestor';

function escapePdfText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function buildSyntheticTextPdf(lines: string[]): Uint8Array {
  const ops: string[] = ['BT', '/F1 11 Tf', '50 760 Td'];
  for (let i = 0; i < lines.length; i++) {
    const dy = i === 0 ? 0 : -18;
    if (i > 0) ops.push(`0 ${dy} Td`);
    ops.push(`(${escapePdfText(lines[i])}) Tj`);
  }
  ops.push('ET');
  const stream = ops.join('\n');

  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];

  let out = '%PDF-1.4\n';
  const offsets: number[] = [];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const startXref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    out += `${off.toString().padStart(10, '0')} 00000 n \n`;
  }
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${startXref}\n%%EOF\n`;
  return new TextEncoder().encode(out);
}

async function buildSyntheticDocx(paragraphs: string[]): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
    <Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Default Extension="xml" ContentType="application/xml"/>
      <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
    </Types>`
  );
  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
    <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
      <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
    </Relationships>`
  );
  const body = paragraphs
    .map(
      (p) =>
        `<w:p><w:r><w:t>${p
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')}</w:t></w:r></w:p>`
    )
    .join('\n');
  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
    <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
      <w:body>${body}</w:body>
    </w:document>`
  );
  return zip.generateAsync({ type: 'uint8array' });
}

describe('AP/TG ECET & AP/TG EAPCET Integration + UADUE Ingestion Bridge', () => {
  describe('1. Catalog, Branch Metadata, Syllabi & Taxonomies', () => {
    it('registers 4 separate state entrance cards with official patterns and full syllabi', () => {
      const ids = ['ap-ecet', 'tg-ecet', 'ap-eapcet', 'tg-eapcet'] as const;
      for (const id of ids) {
        const exam = COMPETITIVE_EXAMS_CATALOG.find((e) => e.id === id);
        expect(exam).toBeDefined();
        expect(exam!.category).toBe('State Entrance');
        expect(exam!.status).toBe('AVAILABLE');
        expect(exam!.defaultPattern.durationMinutes).toBe(180);
        expect(exam!.defaultPattern.markingScheme).toEqual({
          marksPerCorrect: 1.0,
          negativeMarks: 0.0,
          unansweredMarks: 0.0,
        });
        expect(exam!.syllabus?.sections.length).toBeGreaterThanOrEqual(3);
      }

      const apEcet = COMPETITIVE_EXAMS_CATALOG.find((e) => e.id === 'ap-ecet')!;
      const tgEapcet = COMPETITIVE_EXAMS_CATALOG.find((e) => e.id === 'tg-eapcet')!;
      expect(apEcet.defaultPattern.totalQuestions).toBe(200);
      expect(apEcet.defaultPattern.totalMarks).toBe(200);
      expect(tgEapcet.defaultPattern.totalQuestions).toBe(160);
      expect(tgEapcet.defaultPattern.totalMarks).toBe(160);
    });

    it('configures all 14 ECET branches (with dedicated CSE/ECE/EEE/MECH/CIVIL core taxonomies)', () => {
      expect(ECET_BRANCHES.map((b) => b.code)).toEqual([
        'cse',
        'ece',
        'eee',
        'mech',
        'civil',
        'age',
        'cer',
        'che',
        'eie',
        'met',
        'min',
        'bsc',
        'bsm',
        'phm',
      ]);

      const coreFive = new Set(['cse', 'ece', 'eee', 'mech', 'civil']);
      for (const examId of ['ap-ecet', 'tg-ecet']) {
        const disciplines = getDisciplinesForExamination(examId);
        expect(disciplines.length).toBe(ECET_BRANCHES.length + 1); // 14 branches + All Branches
        for (const branch of ECET_BRANCHES) {
          const tax = getExamTaxonomy(`${examId}-${branch.code}`);
          expect(tax).not.toBeNull();
          if (coreFive.has(branch.code)) {
            expect(tax!.subjects.map((s) => s.id)).toEqual([
              'mathematics',
              'physics',
              'chemistry',
              branch.subjectId,
            ]);
          } else {
            expect(tax!.subjects.length).toBeGreaterThanOrEqual(3);
          }
        }
      }

      const apEapcetTax = getExamTaxonomy('ap-eapcet');
      expect(apEapcetTax?.subjects.map((s) => s.id)).toEqual(['mathematics', 'physics', 'chemistry']);
      expect(getExamTaxonomy('ts-eamcet-2024')?.examId).toBe('tg-eapcet');

      const norm = normalizeExamAndDiscipline('ap-ecet', 'ece');
      expect(norm).toEqual({ examId: 'ap-ecet', disciplineOrTierId: 'ece', taxonomyId: 'ap-ecet-ece' });

      const exams = getClassificationExaminations();
      expect(exams.some((e) => e.id === 'ap-ecet')).toBe(true);
      expect(exams.some((e) => e.id === 'tg-ecet')).toBe(true);
      expect(exams.some((e) => e.id === 'ap-eapcet')).toBe(true);
      expect(exams.some((e) => e.id === 'tg-eapcet')).toBe(true);
    });

    it('registers scoring configurations in UniversalExamRegistry and supports paper queries safely', () => {
      expect(universalExamRegistry.get('ap-ecet')?.scoringConfig.defaultMarks).toBe(1);
      expect(universalExamRegistry.get('ap-ecet')?.scoringConfig.defaultNegativeMarks).toBe(0);
      expect(universalExamRegistry.get('tg-eapcet')?.defaultTotalQuestions).toBe(160);
      expect(normalizeStateEntranceExamId('ts-eamcet')).toBe('tg-eapcet');
      expect(resolveEcetBranchMeta('ME').code).toBe('mech');
      expect(Array.isArray(getPapersForExam('ap-ecet'))).toBe(true);
      expect(Array.isArray(getPapersForExam('tg-eapcet'))).toBe(true);
    });
  });

  describe('2. UADUE End-to-End DOCX & PDF Ingestion', () => {
    it('ingests an AP ECET CSE DOCX question paper and official JSON answer key via UADUE', async () => {
      const docxBytes = await buildSyntheticDocx([
        'AP ECET 2025 — CSE STREAM',
        'PART - I : MATHEMATICS',
        'Q.1 Find the eigenvalues of a 2x2 orthogonal symmetric matrix A.',
        '(A) 1 and -1',
        '(B) 2 and 3',
        '(C) 0 and 5',
        '(D) 4 and 4',
        'PART - II : PHYSICS',
        'Q.2 What is the critical angle for total internal reflection inside an optical fiber?',
        '(1) 30 degrees (2) 45 degrees (3) 60 degrees (4) 90 degrees',
        'PART - III : CHEMISTRY',
        'Q.3 Compute the pH value of a buffer solution using Nernst equation corrections.',
        '(A) 4.2',
        '(B) 5.0',
        '(C) 7.0',
        '(D) 9.4',
        'PART - IV : COMPUTER SCIENCE & ENGINEERING',
        'Q.4 Which scheduling algorithm in operating systems avoids starvation via aging?',
        '(A) Shortest Job First',
        '(B) Priority Scheduling with Aging',
        '(C) LIFO Batch',
        '(D) Random Preemption',
      ]);

      const keyJson = JSON.stringify({
        '1': 'A',
        '2': '2', // Numeric option index 2 -> 'B'
        '3': 'C',
        '4': 'B',
      });

      const res = await ingestEcetEapcetPaperViaUadue({
        examId: 'ap-ecet',
        branch: 'cse',
        editionYear: 2025,
        shift: 'Morning Shift',
        questionPaper: { bytes: docxBytes, fileName: 'ap_ecet_2025_cse.docx' },
        answerKey: { text: keyJson, format: 'JSON' },
      });

      expect(res.audit.sourceFormat).toBe('DOCX');
      expect(res.audit.totalParsed).toBe(4);
      expect(res.audit.answerKeyStatus).toBe('AVAILABLE');
      expect(res.audit.resolvedAnswersCount).toBe(4);
      expect(res.paper.isComplete).toBe(false); // 4 < 200 questions
      expect(res.paper.examId).toBe('ap-ecet');
      expect(res.paper.paperCode).toBe('CSE');
      expect(res.paper.markingScheme).toEqual({
        marksPerCorrect: 1,
        negativeMarks: 0,
        unansweredMarks: 0,
      });

      expect(res.paper.sections.map((s) => s.name)).toEqual([
        'Mathematics',
        'Physics',
        'Chemistry',
        'Computer Science & Engineering',
      ]);

      expect(res.paper.questions[0].correctAnswer).toBe('A');
      expect(res.paper.questions[0].correctAnswerIndex).toBe(0);
      expect(res.paper.questions[0].topicMetadata?.primaryTopicId).toBe('linear_algebra');

      expect(res.paper.questions[1].options).toHaveLength(4);
      expect(res.paper.questions[1].correctAnswer).toBe('B');
      expect(res.paper.questions[1].correctAnswerIndex).toBe(1);
      expect(res.paper.questions[1].topicMetadata?.primaryTopicId).toBe('optics_modern_physics');

      expect(res.paper.questions[2].correctAnswer).toBe('C');
      expect(res.paper.questions[2].topicMetadata?.primaryTopicId).toBe(
        'physical_chemistry_solutions_electro'
      );

      expect(res.paper.questions[3].correctAnswer).toBe('B');
      expect(res.paper.questions[3].topicMetadata?.primaryTopicId).toBe('operating_systems');
    });

    it('ingests a TG EAPCET MPC native PDF question paper and PDF answer key via UADUE', async () => {
      const pdfBytes = buildSyntheticTextPdf([
        'TG EAPCET 2025 Engineering MPC',
        'SECTION I - MATHEMATICS',
        'Q.1 Evaluate the definite integral of sin x from 0 to pi.',
        '(A) 0',
        '(B) 2',
        '(C) 1',
        '(D) -1',
        'SECTION II - PHYSICS',
        'Q.2 A Wheatstone bridge is balanced when the ratio of adjacent resistances is equal.',
        '(A) Unbalanced',
        '(B) Infinite current',
        '(C) Zero galvanometer deflection',
        '(D) Short circuit',
        'SECTION III - CHEMISTRY',
        'Q.3 Identify the IUPAC name and carboxylic acid functional derivative.',
        '(A) Ethanol',
        '(B) Propanone',
        '(C) Ethanal',
        '(D) Ethanoic acid',
      ]);

      const keyPdfBytes = buildSyntheticTextPdf([
        'TG EAPCET 2025 OFFICIAL ANSWER KEY',
        '1 B 2 C 3 D',
      ]);

      const res = await ingestEcetEapcetPaperViaUadue({
        examId: 'tg-eapcet',
        editionYear: 2025,
        shift: 'Afternoon Shift',
        questionPaper: { bytes: pdfBytes, fileName: 'tg_eapcet_2025_mpc.pdf' },
        answerKey: { bytes: keyPdfBytes, fileName: 'tg_eapcet_2025_key.pdf' },
      });

      expect(res.audit.sourceFormat).toBe('PDF_NATIVE');
      expect(res.audit.sourceSha256).toMatch(/^[a-f0-9]{64}$/);
      expect(res.audit.totalParsed).toBe(3);
      expect(res.audit.answerKeyStatus).toBe('AVAILABLE');
      expect(res.paper.examId).toBe('tg-eapcet');
      expect(res.paper.paperCode).toBe('MPC');
      expect(res.paper.questions[0].correctAnswer).toBe('B');
      expect(res.paper.questions[1].correctAnswer).toBe('C');
      expect(res.paper.questions[2].correctAnswer).toBe('D');
    });

    it('never fabricates answers when key is missing or contains invalid option markers', async () => {
      const pdfBytes = buildSyntheticTextPdf([
        'AP EAPCET 2025 Engineering MPC',
        'Q.1 Find the determinant of the identity matrix.',
        '(A) 0',
        '(B) 1',
        '(C) 2',
        '(D) -1',
      ]);

      const unkeyed = await ingestEcetEapcetPaperViaUadue({
        examId: 'ap-eapcet',
        editionYear: 2025,
        questionPaper: { bytes: pdfBytes },
      });

      expect(unkeyed.audit.answerKeyStatus).toBe('UNAVAILABLE');
      expect(unkeyed.audit.resolvedAnswersCount).toBe(0);
      expect(unkeyed.paper.isScored).toBe(false);
      expect(unkeyed.paper.questions[0].correctAnswer).toBe('');
      expect(unkeyed.paper.questions[0].correctAnswerIndex).toBe(-1);

      // Invalid answer key entries ('X', 'Z') must remain UNRESOLVED
      const malformedParsed = await parseEcetEapcetAnswerKey({
        text: '1: X\n2: Z',
        format: 'TEXT',
      });
      expect(Object.keys(malformedParsed)).toHaveLength(0);
    });
  });
});
