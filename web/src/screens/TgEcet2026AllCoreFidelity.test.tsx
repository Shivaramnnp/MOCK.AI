import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';
import csePaper from '../data/exams/tg-ecet-2026-cse-shift-1.json';
import ecePaper from '../data/exams/tg-ecet-2026-ece-shift-1.json';
import eeePaper from '../data/exams/tg-ecet-2026-eee-shift-1.json';
import mechPaper from '../data/exams/tg-ecet-2026-mech-shift-1.json';
import civilPaper from '../data/exams/tg-ecet-2026-civil-shift-1.json';
import {
  PAPER_MANIFEST_MAP,
  getPaperMetadataForExam,
  getPaperById,
} from '../data/exams/catalog';
import {
  StructuredContentRenderer,
  OptionContentRenderer,
} from '../components/StructuredContentRenderer';

const ALL_TG_PAPERS = [
  {
    paper: csePaper,
    branchFilter: 'tg-ecet-cse',
    coreSectionId: 'computer_science',
    expectedDiagrams: [] as number[],
    tableQs: [] as number[],
    sampleQs: [1, 3, 6, 23, 26, 27, 45, 47, 51, 69, 73, 102, 103, 121, 130, 150, 172, 191, 196, 200],
  },
  {
    paper: ecePaper,
    branchFilter: 'tg-ecet-ece',
    coreSectionId: 'electronics_communication',
    expectedDiagrams: [107, 126, 127, 128, 129, 167, 170, 171, 174, 175, 186, 195],
    tableQs: [103, 183],
    sampleQs: [1, 26, 51, 73, 103, 107, 121, 126, 127, 128, 129, 167, 170, 171, 174, 175, 181, 183, 186, 195],
  },
  {
    paper: eeePaper,
    branchFilter: 'tg-ecet-eee',
    coreSectionId: 'electrical_engineering',
    expectedDiagrams: [101, 102, 142, 181],
    tableQs: [183],
    sampleQs: [1, 26, 51, 101, 102, 103, 113, 127, 131, 142, 149, 150, 181, 183, 184, 194],
  },
  {
    paper: mechPaper,
    branchFilter: 'tg-ecet-mech',
    coreSectionId: 'mechanical_engineering',
    expectedDiagrams: [] as number[],
    tableQs: [] as number[],
    sampleQs: [1, 26, 51, 104, 124, 146, 148, 180, 186, 189, 195],
  },
  {
    paper: civilPaper,
    branchFilter: 'tg-ecet-civil',
    coreSectionId: 'civil_engineering',
    expectedDiagrams: [] as number[],
    tableQs: [135, 150],
    sampleQs: [1, 26, 51, 102, 103, 116, 122, 125, 134, 135, 145, 150, 153, 166, 175, 182, 195, 200],
  },
];

describe('TG ECET 2026 All 5 Core Branches (1,000 Qs) Fidelity, Diagrams & LaTeX Rendering', () => {
  it('registers all 5 core TG ECET 2026 papers in manifest, tg-ecet/ts-ecet/ecet, and branch filters', () => {
    const tgIds = getPaperMetadataForExam('tg-ecet').map((p) => p.id);
    const tsAliasIds = getPaperMetadataForExam('ts-ecet').map((p) => p.id);
    const combinedEcetIds = getPaperMetadataForExam('ecet').map((p) => p.id);

    for (const cfg of ALL_TG_PAPERS) {
      const id = cfg.paper.id;
      expect(PAPER_MANIFEST_MAP[id]).toBeDefined();
      expect(tgIds).toContain(id);
      expect(tsAliasIds).toContain(id);
      expect(combinedEcetIds).toContain(id);
      expect(getPaperMetadataForExam(cfg.branchFilter).some((p) => p.id === id)).toBe(true);
      expect(getPaperById(id)?.questions.length).toBe(200);
    }
    expect(combinedEcetIds.length).toBeGreaterThanOrEqual(10);
  });

  it('satisfies exact 200-question schema, sections, keys, and diagram-only image rule', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    for (const cfg of ALL_TG_PAPERS) {
      const { paper, coreSectionId, expectedDiagrams } = cfg;
      expect(paper.examId).toBe('tg-ecet');
      expect(paper.editionYear).toBe(2026);
      expect(paper.date).toBe('2026-05-15');
      expect(paper.shift).toBe('Shift 1');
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

      const foundDiagrams: number[] = [];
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

        if (q.diagramUrl) {
          foundDiagrams.push(q.questionNumber);
          expect(fs.existsSync(path.join(publicDir, q.diagramUrl.replace(/^\//, '')))).toBe(true);
        }
      });
      expect(foundDiagrams).toEqual(expectedDiagrams);
    }
  });

  it('compiles every LaTeX expression strictly with zero KaTeX errors across all 1,000 questions', () => {
    const mathRe = /\$\$([\s\S]+?)\$\$|\$(?!\s)([^$\n]+?)(?<!\s)\$/g;
    let totalExpressions = 0;

    for (const cfg of ALL_TG_PAPERS) {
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
        if (q.contentBlocks) {
          for (const b of q.contentBlocks) {
            if (b.type === 'text' && b.content) validate(b.content);
          }
        } else {
          validate(q.questionText);
        }
        q.richOptions.forEach((ro: any, oi: number) => {
          if (ro.contentTypes?.includes('code')) return;
          validate(q.options[oi]);
        });
      }
    }

    expect(totalExpressions).toBeGreaterThan(3000);
  });

  it('renders representative math, code (incl. PHP $), markdown tables, and circuit diagrams cleanly', () => {
    for (const cfg of ALL_TG_PAPERS) {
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
        if (cfg.tableQs.includes(qn)) {
          expect(container.querySelector('table')).not.toBeNull();
        }
        if (cfg.expectedDiagrams.includes(qn)) {
          expect(container.querySelector('img')).not.toBeNull();
        }
        q.richOptions.forEach((ro: any, oi: number) => {
          const optView = render(
            <OptionContentRenderer
              blocks={ro.contentBlocks}
              fallbackText={q.options[oi]}
              displayMode={ro.displayMode}
            />
          );
          expect(optView.container.querySelector('.katex-error')).toBeNull();
        });
      }
    }

    // Specifically verify TG CSE Q196 PHP options preserve literal '$name' without KaTeX corruption
    const cseQ196 = (csePaper.questions as any[]).find((q) => q.questionNumber === 196)!;
    const optC = render(
      <OptionContentRenderer
        blocks={cseQ196.richOptions[2].contentBlocks}
        fallbackText={cseQ196.options[2]}
        displayMode={cseQ196.richOptions[2].displayMode}
      />
    );
    expect(optC.container.textContent).toContain('$name');
    expect(optC.container.querySelector('.katex-error')).toBeNull();
  });
});
