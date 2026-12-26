import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import katex from 'katex';
import apEcetCsePaper from '../data/exams/ap-ecet-2026-cse-shift-1.json';
import {
  PAPER_MANIFEST_MAP,
  getPaperMetadataForExam,
  getPaperById,
} from '../data/exams/catalog';
import {
  StructuredContentRenderer,
  OptionContentRenderer,
} from '../components/StructuredContentRenderer';

describe('AP ECET 2026 CSE (Shift 1) Fidelity & LaTeX Rendering', () => {
  it('registers cleanly in catalog manifest and AP ECET / branch filters', () => {
    expect(PAPER_MANIFEST_MAP['ap-ecet-2026-cse-shift-1']).toBeDefined();
    expect(getPaperMetadataForExam('ap-ecet').some((p) => p.id === 'ap-ecet-2026-cse-shift-1')).toBe(true);
    expect(getPaperMetadataForExam('ap-ecet-cse').some((p) => p.id === 'ap-ecet-2026-cse-shift-1')).toBe(true);
    expect(getPaperById('ap-ecet-2026-cse-shift-1')?.questions.length).toBe(200);
  });

  it('satisfies exact 200-question official paper schema, sections, and answer keys', () => {
    expect(apEcetCsePaper.examId).toBe('ap-ecet');
    expect(apEcetCsePaper.editionYear).toBe(2026);
    expect(apEcetCsePaper.date).toBe('2026-04-23');
    expect(apEcetCsePaper.durationMinutes).toBe(180);
    expect(apEcetCsePaper.totalMarks).toBe(200);
    expect(apEcetCsePaper.markingScheme).toEqual({
      marksPerCorrect: 1,
      negativeMarks: 0,
      unansweredMarks: 0,
    });
    expect(apEcetCsePaper.sections.map((s) => [s.id, s.startIndex, s.endIndex])).toEqual([
      ['mathematics', 0, 49],
      ['physics', 50, 74],
      ['chemistry', 75, 99],
      ['computer_science', 100, 199],
    ]);

    const seenIds = new Set<string>();
    apEcetCsePaper.questions.forEach((q, idx) => {
      expect(q.questionNumber).toBe(idx + 1);
      expect(seenIds.has(q.id)).toBe(false);
      seenIds.add(q.id);
      expect(q.questionText.trim().length).toBeGreaterThan(0);
      expect(q.options.length).toBe(4);
      expect(new Set(q.options.map((o) => o.trim())).size).toBe(4);
      expect(q.correctAnswerIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctAnswerIndex).toBeLessThanOrEqual(3);
      expect(['A', 'B', 'C', 'D'][q.correctAnswerIndex]).toBe(q.correctAnswer);
      expect(q.richOptions.length).toBe(4);
    });
  });

  it('uses images strictly only for Q96 chemical structure diagrams and keeps math as LaTeX', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    for (const q of apEcetCsePaper.questions) {
      expect(q.diagramUrl).toBeNull();
      if (q.questionNumber === 96) {
        expect(q.optionImages?.length).toBe(4);
        for (const u of q.optionImages || []) {
          expect(fs.existsSync(path.join(publicDir, u.replace(/^\//, '')))).toBe(true);
        }
        q.richOptions.forEach((ro) => {
          expect(ro.displayMode).toBe('IMAGE_ONLY');
        });
      } else {
        expect((q as any).optionImages).toBeUndefined();
        q.richOptions.forEach((ro) => {
          expect(ro.displayMode).toBe('TEXT_ONLY');
        });
      }
    }
  });

  it('compiles every LaTeX expression strictly with zero KaTeX errors', () => {
    const mathRe = /\$\$([\s\S]+?)\$\$|\$(?!\s)([^$\n]+?)(?<!\s)\$/g;
    let totalExpressions = 0;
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
    for (const q of apEcetCsePaper.questions) {
      validate(q.questionText);
      for (const opt of q.options) validate(opt);
    }
    expect(totalExpressions).toBeGreaterThanOrEqual(500);
  });

  it('renders representative math, underline, code, HTML-tag, currency, and diagram questions cleanly in UI renderers', () => {
    const byNum = new Map(apEcetCsePaper.questions.map((q) => [q.questionNumber, q]));

    // Check Q1 matrix, Q6 partial fraction, Q31 piecewise, Q40 definite integral, Q73 Ångström, Q164/Q195/Q198 code
    for (const qn of [1, 2, 6, 7, 13, 28, 29, 31, 33, 34, 37, 38, 40, 41, 42, 43, 45, 50, 51, 57, 73, 164, 195, 198]) {
      const q = byNum.get(qn)!;
      const { container } = render(
        <StructuredContentRenderer
          blocks={(q as any).contentBlocks}
          fallbackText={q.questionText}
        />
      );
      expect(container.querySelector('.katex-error')).toBeNull();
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
      });
    }

    // Q77 & Q86 preserve underlined variables
    const q77 = render(<StructuredContentRenderer fallbackText={byNum.get(77)!.questionText} />);
    expect(q77.container.querySelector('u')?.textContent).toBe('X');
    const q86 = render(<StructuredContentRenderer fallbackText={byNum.get(86)!.questionText} />);
    expect(Array.from(q86.container.querySelectorAll('u')).map((el) => el.textContent)).toEqual(['X', 'Y']);

    // Q96 renders 4 chemical structure images
    const q96 = byNum.get(96)!;
    q96.richOptions.forEach((ro: any, oi: number) => {
      const v = render(
        <OptionContentRenderer
          blocks={ro.contentBlocks}
          fallbackText={q96.options[oi]}
          image={ro.imageUrl}
          ocrText={ro.ocrText}
          displayMode={ro.displayMode}
        />
      );
      expect(v.container.querySelector('img')).not.toBeNull();
    });

    // Q165 HTML tags, Q170 JSP tags, Q171 literal '$' render cleanly without corruption
    const q165d = render(<OptionContentRenderer fallbackText={byNum.get(165)!.options[3]} displayMode="TEXT_ONLY" />);
    expect(q165d.container.textContent).toContain('<a>');
    const q170c = render(<OptionContentRenderer fallbackText={byNum.get(170)!.options[2]} displayMode="TEXT_ONLY" />);
    expect(q170c.container.textContent).toContain('<% %>');
    const q171d = render(<OptionContentRenderer fallbackText={byNum.get(171)!.options[3]} displayMode="TEXT_ONLY" />);
    expect(q171d.container.textContent?.trim()).toBe('$');
  });
});
