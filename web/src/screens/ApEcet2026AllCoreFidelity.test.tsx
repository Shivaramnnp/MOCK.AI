import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';
import csePaper from '../data/exams/ap-ecet-2026-cse-shift-1.json';
import eeePaper from '../data/exams/ap-ecet-2026-eee-shift-1.json';
import civilPaper from '../data/exams/ap-ecet-2026-civil-shift-1.json';
import ecePaper from '../data/exams/ap-ecet-2026-ece-shift-2.json';
import mechPaper from '../data/exams/ap-ecet-2026-mech-shift-2.json';
import {
  PAPER_MANIFEST_MAP,
  getPaperMetadataForExam,
  getPaperById,
} from '../data/exams/catalog';
import {
  StructuredContentRenderer,
  OptionContentRenderer,
} from '../components/StructuredContentRenderer';

const ALL_CORE_PAPERS = [
  {
    paper: csePaper,
    branchFilter: 'ap-ecet-cse',
    coreSectionId: 'computer_science',
    shift: 'Shift 1',
    diagramQuestion: 96,
    sampleQs: [1, 2, 6, 31, 40, 62, 73, 77, 86, 96, 164, 195],
  },
  {
    paper: eeePaper,
    branchFilter: 'ap-ecet-eee',
    coreSectionId: 'electrical_engineering',
    shift: 'Shift 1',
    diagramQuestion: 96,
    sampleQs: [1, 2, 40, 62, 73, 77, 86, 96, 118, 131, 137, 152, 200],
  },
  {
    paper: civilPaper,
    branchFilter: 'ap-ecet-civil',
    coreSectionId: 'civil_engineering',
    shift: 'Shift 1',
    diagramQuestion: 96,
    sampleQs: [1, 2, 40, 62, 73, 77, 86, 96, 132, 158, 174, 183, 193, 200],
  },
  {
    paper: ecePaper,
    branchFilter: 'ap-ecet-ece',
    coreSectionId: 'electronics_communication',
    shift: 'Shift 2',
    diagramQuestion: 95,
    sampleQs: [1, 2, 40, 45, 51, 57, 71, 73, 76, 81, 88, 95, 108, 123, 147, 148, 171, 178, 182, 189],
  },
  {
    paper: mechPaper,
    branchFilter: 'ap-ecet-mech',
    coreSectionId: 'mechanical_engineering',
    shift: 'Shift 2',
    diagramQuestion: 95,
    sampleQs: [1, 2, 40, 45, 51, 57, 71, 73, 76, 88, 95, 115, 132, 135, 136, 145, 149, 158, 163, 172, 180, 186],
  },
];

describe('AP ECET 2026 All 5 Core Branches (1,000 Qs) Fidelity & LaTeX Rendering', () => {
  it('registers all 5 core papers in manifest, AP ECET filter, and branch-specific filters', () => {
    const apEcetIds = getPaperMetadataForExam('ap-ecet').map((p) => p.id);
    for (const cfg of ALL_CORE_PAPERS) {
      const id = cfg.paper.id;
      expect(PAPER_MANIFEST_MAP[id]).toBeDefined();
      expect(apEcetIds).toContain(id);
      expect(getPaperMetadataForExam(cfg.branchFilter).some((p) => p.id === id)).toBe(true);
      expect(getPaperById(id)?.questions.length).toBe(200);
    }
  });

  it('satisfies exact 200-question schema, sections, keys, and diagram-only image rule for every paper', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    for (const cfg of ALL_CORE_PAPERS) {
      const { paper, coreSectionId, shift, diagramQuestion } = cfg;
      expect(paper.examId).toBe('ap-ecet');
      expect(paper.editionYear).toBe(2026);
      expect(paper.date).toBe('2026-04-23');
      expect(paper.shift).toBe(shift);
      expect(paper.durationMinutes).toBe(180);
      expect(paper.totalMarks).toBe(200);
      expect(paper.totalQuestions).toBe(200);
      expect(paper.publicationStatus).toBe('PUBLISHED');
      expect(paper.answerKeyVersion).toBe('v1_preliminary');
      expect(paper.markingScheme).toEqual({
        marksPerCorrect: 1,
        negativeMarks: 0,
        unansweredMarks: 0,
      });
      expect(paper.sections.map((s) => [s.id, s.startIndex, s.endIndex])).toEqual([
        ['mathematics', 0, 49],
        ['physics', 50, 74],
        ['chemistry', 75, 99],
        [coreSectionId, 100, 199],
      ]);

      const seenIds = new Set<string>();
      paper.questions.forEach((q: any, idx: number) => {
        expect(q.questionNumber).toBe(idx + 1);
        expect(seenIds.has(q.id)).toBe(false);
        seenIds.add(q.id);
        expect(q.questionText.trim().length).toBeGreaterThan(0);
        expect(q.options.length).toBe(4);
        expect(new Set(q.options.map((o: string) => o.trim())).size).toBe(4);
        expect(q.correctAnswerIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctAnswerIndex).toBeLessThanOrEqual(3);
        expect(['A', 'B', 'C', 'D'][q.correctAnswerIndex]).toBe(q.correctAnswer);
        expect(q.diagramUrl).toBeNull();

        if (q.questionNumber === diagramQuestion) {
          expect(q.optionImages?.length).toBe(4);
          for (const u of q.optionImages) {
            expect(fs.existsSync(path.join(publicDir, u.replace(/^\//, '')))).toBe(true);
          }
          q.richOptions.forEach((ro: any) => {
            expect(ro.displayMode).toBe('IMAGE_ONLY');
          });
        } else {
          expect(q.optionImages).toBeUndefined();
          q.richOptions.forEach((ro: any) => {
            expect(ro.displayMode).toBe('TEXT_ONLY');
          });
        }
      });
    }
  });

  it('compiles every LaTeX expression strictly with zero KaTeX errors across all 1,000 questions', () => {
    const mathRe = /\$\$([\s\S]+?)\$\$|\$(?!\s)([^$\n]+?)(?<!\s)\$/g;
    let totalExpressions = 0;

    for (const cfg of ALL_CORE_PAPERS) {
      const validate = (text: string) => {
        mathRe.lastIndex = 0;
        let m: RegExpExecArray | null;
        while ((m = mathRe.exec(text)) !== null) {
          totalExpressions++;
          katex.renderToString((m[1] || m[2]).trim(), {
            throwOnError: true,
            displayMode: Boolean(m[1]),
          });
        }
      };

      for (const q of cfg.paper.questions as any[]) {
        validate(q.questionText);
        for (const opt of q.options) validate(opt);
      }
    }

    expect(totalExpressions).toBeGreaterThan(2500);
  });

  it('renders representative math, bold/underline, code, and chemical-structure diagram questions cleanly', () => {
    for (const cfg of ALL_CORE_PAPERS) {
      const byNum = new Map((cfg.paper.questions as any[]).map((q) => [q.questionNumber, q]));
      for (const qn of cfg.sampleQs) {
        const q = byNum.get(qn)!;
        const { container } = render(
          <StructuredContentRenderer
            blocks={q.contentBlocks}
            fallbackText={q.questionText}
          />
        );
        expect(container.querySelector('.katex-error')).toBeNull();
        expect(container.textContent).not.toContain('<b>');
        expect(container.textContent).not.toContain('<u>');
        q.richOptions.forEach((ro: any, oi: number) => {
          const optView = render(
            <OptionContentRenderer
              blocks={ro.contentBlocks}
              fallbackText={q.options[oi]}
              image={ro.imageUrl}
              ocrText={ro.ocrText}
              displayMode={ro.displayMode}
            />
          );
          expect(optView.container.querySelector('.katex-error')).toBeNull();
          if (qn === cfg.diagramQuestion) {
            expect(optView.container.querySelector('img')).not.toBeNull();
          }
        });
      }
    }
  });
});
