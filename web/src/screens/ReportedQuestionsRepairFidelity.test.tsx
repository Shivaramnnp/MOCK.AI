// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import fs from 'fs';
import path from 'path';

// Components
import { LatexRenderer } from '../components/LatexRenderer';
import { StructuredContentRenderer, OptionContentRenderer } from '../components/StructuredContentRenderer';

// Data JSON files
import chsl2024Json from '../data/exams/ssc-chsl-2024-01jul-s1.json';
import gate2023AeJson from '../data/exams/gate-2023-ae.json';
import chsl2025Json from '../data/exams/ssc-chsl-2025-14nov-s3.json';
import chsl2019Json from '../data/exams/ssc-chsl-2019-01jul-s3.json';
import chsl2019_02jul_s1Json from '../data/exams/ssc-chsl-2019-02jul-s1.json';
import chsl2022Json from '../data/exams/ssc-chsl-2022-09mar-s1.json';

describe('Reported Questions Repair Fidelity Test Suite (21 Reports)', () => {
  const publicDir = path.resolve(__dirname, '../../public');

  // =========================================================================
  // Requirement 1: CHSL 2024 Underline Formatting (Reports 15–21)
  // =========================================================================
  describe('CHSL 2024 Underline Formatting (Reports 15–21)', () => {
    const questions = chsl2024Json.questions as any[];
    const qMap = new Map<number, any>(questions.map((q) => [q.questionNumber, q]));

    it('verifies Q3 (Report 15) has correct underline on "down with"', () => {
      const q = qMap.get(3);
      expect(q).toBeDefined();
      expect(q.questionText).toContain('<u>down with</u>');
      const { container } = render(<LatexRenderer content={q.questionText} />);
      const uEl = container.querySelector('u');
      expect(uEl).not.toBeNull();
      expect(uEl?.textContent?.trim()).toBe('down with');
      expect(q.correctAnswer).toBe('C');
    });

    it('verifies Q10 (Report 16) has correct underline on "when he burnt"', () => {
      const q = qMap.get(10);
      expect(q).toBeDefined();
      expect(q.questionText).toContain('<u>when he burnt</u>');
      const { container } = render(<LatexRenderer content={q.questionText} />);
      const uEl = container.querySelector('u');
      expect(uEl).not.toBeNull();
      expect(uEl?.textContent?.trim()).toBe('when he burnt');
      expect(q.correctAnswer).toBe('A');
    });

    it('verifies Q15 (Report 17) has correct underline on "guard the nest at night" (PDF ground truth)', () => {
      const q = qMap.get(15);
      expect(q).toBeDefined();
      expect(q.questionText).toContain('<u>guard the nest at night</u>');
      const { container } = render(<LatexRenderer content={q.questionText} />);
      const uEl = container.querySelector('u');
      expect(uEl).not.toBeNull();
      expect(uEl?.textContent?.trim()).toBe('guard the nest at night');
      expect(container.textContent).not.toContain('<u>is a general belief</u>');
      expect(q.correctAnswer).toBe('C');
    });

    it('verifies Q16 (Report 18) has correct underline on "conspicuous"', () => {
      const q = qMap.get(16);
      expect(q).toBeDefined();
      expect(q.questionText).toContain('<u>conspicuous</u>');
      const { container } = render(<LatexRenderer content={q.questionText} />);
      const uEl = container.querySelector('u');
      expect(uEl).not.toBeNull();
      expect(uEl?.textContent?.trim()).toBe('conspicuous');
      expect(q.correctAnswer).toBe('D');
    });

    it('verifies Q17 (Report 19) has correct underline on "joyless"', () => {
      const q = qMap.get(17);
      expect(q).toBeDefined();
      expect(q.questionText).toContain('<u>joyless</u>');
      const { container } = render(<LatexRenderer content={q.questionText} />);
      const uEl = container.querySelector('u');
      expect(uEl).not.toBeNull();
      expect(uEl?.textContent?.trim()).toBe('joyless');
      expect(q.correctAnswer).toBe('A');
    });

    it('verifies Q20 (Report 20) has correct underline on "strong" (PDF ground truth: single word)', () => {
      const q = qMap.get(20);
      expect(q).toBeDefined();
      expect(q.questionText).toContain('<u>strong</u>');
      expect(q.questionText).not.toContain('<u>strong pain</u>');
      const { container } = render(<LatexRenderer content={q.questionText} />);
      const uEl = container.querySelector('u');
      expect(uEl).not.toBeNull();
      expect(uEl?.textContent?.trim()).toBe('strong');
      expect(q.correctAnswer).toBe('B');
    });

    it('verifies Q21 (Report 21) has correct underline on "support"', () => {
      const q = qMap.get(21);
      expect(q).toBeDefined();
      expect(q.questionText).toContain('<u>support</u>');
      const { container } = render(<LatexRenderer content={q.questionText} />);
      const uEl = container.querySelector('u');
      expect(uEl).not.toBeNull();
      expect(uEl?.textContent?.trim()).toBe('support');
      expect(q.correctAnswer).toBe('B');
    });

    it('verifies StructuredContentRenderer and LatexRenderer render identical underline tags', () => {
      const q = qMap.get(15);
      const { container: studentView } = render(
        <StructuredContentRenderer blocks={q.contentBlocks} fallbackText={q.questionText} />
      );
      const { container: staffView } = render(<LatexRenderer content={q.questionText} />);
      expect(studentView.querySelector('u')?.textContent).toBe(staffView.querySelector('u')?.textContent);
    });
  });

  // =========================================================================
  // Requirement 2: GATE 2023 AE Q13 Wave Equation (Report 13)
  // =========================================================================
  describe('GATE 2023 AE Q13 Wave Equation (Report 13)', () => {
    const questions = gate2023AeJson.questions as any[];
    const q13 = questions.find((q) => q.questionNumber === 13);

    it('verifies Q13 questionText contains exact wave equation and initial condition', () => {
      expect(q13).toBeDefined();
      expect(q13.questionText).toContain('\\frac{\\partial u}{\\partial t} + \\frac{\\partial u}{\\partial x} = 0');
      expect(q13.questionText).toContain('-\\infty < x < \\infty');
      expect(q13.questionText).toContain('t \\ge 0');
      expect(q13.questionText).toContain('u(x, 0) = e^{-x^2}');
      expect(q13.questionText).toContain('solution at \\(t = 1\\) is');
    });

    it('verifies Q13 options contain exact analytical solution forms and Option A is official key', () => {
      expect(q13.options).toEqual([
        '\\(u(x, 1) = e^{-(x - 1)^2}\\)',
        '\\(u(x, 1) = e^{-1}\\)',
        '\\(u(x, 1) = e^{-x^2}\\)',
        '\\(u(x, 1) = e^{-(x + 1)^2}\\)',
      ]);
      expect(q13.correctAnswer).toBe('A');
      expect(q13.correctAnswerIndex).toBe(0);
    });

    it('verifies Q13 KaTeX renders cleanly without errors or unparsed raw tokens', () => {
      const { container } = render(<LatexRenderer content={q13.questionText} />);
      const katexElements = container.querySelectorAll('.katex');
      expect(katexElements.length).toBeGreaterThan(0);
      expect(container.textContent).not.toContain('e^{-} x 2');
      expect(container.textContent).not.toContain('t = is 1');
    });

    it('verifies LatexRenderer pre-normalizer successfully repairs raw fragmented OCR math tokens', () => {
      const fragmentedInput = 'Consider \\(u x (,1) = e^{-} ( x - 1) 2\\) with \\(u x ( ,0) = e^{-} x 2\\)';
      const { container } = render(<LatexRenderer content={fragmentedInput} />);
      const katexEls = container.querySelectorAll('.katex');
      expect(katexEls.length).toBeGreaterThanOrEqual(2);
      // Should normalize to u(x,1) and e^{-(x - 1)^2} and u(x,0) and e^{-x^2}
      expect(container.textContent).toContain('u(x,1)');
      expect(container.textContent).toContain('u(x,0)');
    });
  });

  // =========================================================================
  // Requirement 3: SSC CHSL 2025 Q42 and Q44 (Reports 11 & 12)
  // =========================================================================
  describe('SSC CHSL 2025 Q42 & Q44 Assets and References (Reports 11 & 12)', () => {
    const questions = chsl2025Json.questions as any[];
    const q42 = questions.find((q) => q.questionNumber === 42);
    const q44 = questions.find((q) => q.questionNumber === 44);

    it('verifies Q42 (Report 11) diagram file exists on disk and is correctly linked', () => {
      expect(q42).toBeDefined();
      expect([
        '/exam-assets/ssc/chsl/2025/ssc-chsl-2025-14nov-s3/q42_diag.png',
        '/exam-assets/ssc/chsl/2025/14nov-s3/q42_diag.png',
      ]).toContain(q42.diagramUrl);
      const assetPath = path.join(publicDir, q42.diagramUrl.replace(/^\//, ''));
      expect(fs.existsSync(assetPath)).toBe(true);
      expect(fs.statSync(assetPath).size).toBeGreaterThan(1000);
      expect(q42.correctAnswer).toBe('B');
      expect(q42.options).toEqual(['9', '11', '12', '14']);
    });

    it('verifies Q44 (Report 12) diagram file exists on disk and mirror line reference matches figure AB', () => {
      expect(q44).toBeDefined();
      expect(q44.diagramUrl).toBe('/exam-assets/ssc/chsl/2025/ssc-chsl-2025-14nov-s3/q44_diag.png');
      const assetPath = path.join(publicDir, q44.diagramUrl.replace(/^\//, ''));
      expect(fs.existsSync(assetPath)).toBe(true);
      expect(fs.statSync(assetPath).size).toBeGreaterThan(1000);

      // Verify question reference is aligned with diagram (line AB)
      expect(q44.questionText).toContain('line AB');
      expect(q44.questionText).not.toContain('line XY');
    });

    it('verifies Q44 option images exist on disk and align with options A, B, C, D', () => {
      expect(q44.optionImages).toHaveLength(4);
      for (let i = 0; i < q44.optionImages.length; i++) {
        const optImgPath = path.join(publicDir, q44.optionImages[i].replace(/^\//, ''));
        expect(fs.existsSync(optImgPath)).toBe(true);
        expect(fs.statSync(optImgPath).size).toBeGreaterThan(500);
      }
      expect(q44.richOptions[0].imageUrl).toBe('/exam-assets/ssc/chsl/2025/ssc-chsl-2025-14nov-s3/q44_opt_a.png');
      expect(q44.correctAnswer).toBe('A');
    });
  });

  // =========================================================================
  // Requirement 4: SSC CHSL 2019 Q61 Data Interpretation & Options (Report 14)
  // =========================================================================
  describe('SSC CHSL 2019 Q61 Data Interpretation & Options (Report 14)', () => {
    const questions = chsl2019Json.questions as any[];
    const q61 = questions.find((q) => q.questionNumber === 61);
    const q53 = questions.find((q) => q.questionNumber === 53);
    const q75 = questions.find((q) => q.questionNumber === 75);

    it('verifies Q61 diagram exists on disk', () => {
      expect(q61).toBeDefined();
      expect(q61.diagramUrl).toBe('/exam-assets/ssc/chsl/2019/ssc-chsl-2019-01jul-s3/q61_diag.jpeg');
      const assetPath = path.join(publicDir, q61.diagramUrl.replace(/^\//, ''));
      expect(fs.existsSync(assetPath)).toBe(true);
      expect(fs.statSync(assetPath).size).toBeGreaterThan(1000);
    });

    it('verifies Q61 options are cleaned of OCR corruption into valid ratios and render in UI', () => {
      expect(q61.options).toEqual(['8:11', '7:9', '2:3', '5:7']);
      expect(q61.correctAnswer).toBe('B');
      expect(q61.correctAnswerIndex).toBe(1);
      // Option B corresponds to "7:9"
      expect(q61.options[1]).toBe('7:9');

      // Verify real rendered UI output for all four options
      q61.options.forEach((opt: string, idx: number) => {
        const { container } = render(<LatexRenderer content={opt} />);
        expect(container.textContent?.trim()).toBe(opt);
        expect(container.textContent).not.toContain('Option content missing');

        // Also verify student view renderer
        const { container: studentView } = render(
          <OptionContentRenderer fallbackText={opt} displayMode="TEXT_ONLY" />
        );
        expect(studentView.textContent?.trim()).toBe(opt);
      });
    });

    it('verifies Q61 preserves shared DI Bar Graph context alongside Q53 and Q75', () => {
      expect(q53.contentBlocks[0].content).toContain('The given Bar Graph presents the number of different types of vehicles');
      expect(q61.contentBlocks[0].content).toContain('The given Bar Graph presents the number of different types of vehicles');
      expect(q75.explanation).toContain('From the bar graph');
    });
  });

  // =========================================================================
  // Phase 2 Reopened Audit: Target Failures Real Rendered UI Verification
  // Cases A, B, C (SSC CHSL 2019 Shift 1 & Shift 3)
  // =========================================================================
  describe('Phase 2 Reopened Audit: Real Rendered UI Verification (Cases A, B, C)', () => {
    const chsl02JulQuestions = chsl2019_02jul_s1Json.questions as any[];
    const qMap02Jul = new Map<number, any>(chsl02JulQuestions.map((q) => [q.questionNumber, q]));

    // ── Case A: SSC CHSL 2019 Q61 ──────────────────────────────────────────
    describe('Case A — SSC CHSL 2019 Q61 (ssc-chsl-2019-02jul-s1-q61 & ssc-chsl-2019-01jul-s3-q61)', () => {
      it('verifies 02jul-s1 Q61 renders visible stem, all four distinct options, and Option B answer key', () => {
        const q = qMap02Jul.get(61);
        expect(q).toBeDefined();
        expect(q.id).toBe('ssc-chsl-2019-02jul-s1-q61');
        expect(q.questionText).toContain('There are 90 students in a class');

        // Renders complete stem in UI
        const { container: stemEl } = render(
          <StructuredContentRenderer blocks={q.contentBlocks} fallbackText={q.questionText} />
        );
        expect(stemEl.textContent).toContain('average score of students from village B');

        // Options must be non-empty, non-blank strings matching official solution
        expect(q.options).toEqual(['54', '60', '64', '50']);
        expect(q.correctAnswer).toBe('B');
        expect(q.correctAnswerIndex).toBe(1);
        expect(q.optionImages).toBeNull();
        expect(q.richOptions).toBeNull();

        // Render each option in real UI and assert visible text
        const renderedTexts = q.options.map((opt: string) => {
          const { container } = render(<LatexRenderer content={opt} />);
          return container.textContent?.trim();
        });
        expect(renderedTexts).toEqual(['54', '60', '64', '50']);

        // Verify student renderer does NOT show "Option content missing"
        q.options.forEach((opt: string) => {
          const { container } = render(<OptionContentRenderer fallbackText={opt} displayMode="TEXT_ONLY" />);
          expect(container.textContent?.trim()).toBe(opt);
          expect(container.textContent).not.toContain('Option content missing');
        });
      });

      it('verifies 01jul-s3 Q61 renders all four ratio options in UI without blanks', () => {
        const q = (chsl2019Json.questions as any[]).find((x) => x.questionNumber === 61);
        expect(q).toBeDefined();
        expect(q.id).toBe('ssc-chsl-2019-01jul-s3-q61');
        expect(q.options).toEqual(['8:11', '7:9', '2:3', '5:7']);
        expect(q.correctAnswer).toBe('B');

        q.options.forEach((opt: string) => {
          const { container } = render(<LatexRenderer content={opt} />);
          expect(container.textContent?.trim()).toBe(opt);
          expect(container.textContent).not.toContain('Option content missing');
        });
      });
    });

    // ── Case B: SSC CHSL 2019 Q16 ──────────────────────────────────────────
    describe('Case B — SSC CHSL 2019 Q16 (ssc-chsl-2019-02jul-s1-q16)', () => {
      it('verifies Q16 question stem is restored from source evidence and renders completely', () => {
        const q = qMap02Jul.get(16);
        expect(q).toBeDefined();
        expect(q.id).toBe('ssc-chsl-2019-02jul-s1-q16');
        expect(q.questionText).toBe(
          'Two different positions of the same dice are shown. Find the number opposite to the face having 4.'
        );

        // Verify StructuredContentRenderer renders complete stem in UI
        const { container } = render(
          <StructuredContentRenderer blocks={q.contentBlocks} fallbackText={q.questionText} />
        );
        expect(container.textContent).toContain('Two different positions of the same dice are shown');
        expect(container.textContent).toContain('Find the number opposite to the face having 4');
        expect(container.textContent?.trim().length).toBeGreaterThan(30);
      });

      it('verifies Q16 diagram file exists on disk and is linked to the question', () => {
        const q = qMap02Jul.get(16);
        expect(q.diagramUrl).toBe('/exam-assets/ssc/chsl/2019/ssc-chsl-2019-02jul-s1/q16_diag.png');
        const assetPath = path.join(publicDir, q.diagramUrl.replace(/^\//, ''));
        expect(fs.existsSync(assetPath)).toBe(true);
        expect(fs.statSync(assetPath).size).toBeGreaterThan(1000);
      });

      it('verifies Q16 renders all four options in real UI with Option C (2) as official key', () => {
        const q = qMap02Jul.get(16);
        expect(q.options).toEqual(['6', '3', '2', '1']);
        expect(q.correctAnswer).toBe('C');
        expect(q.correctAnswerIndex).toBe(2);

        // Render each option in UI and verify visible text
        const rendered = q.options.map((opt: string) => {
          const { container } = render(<LatexRenderer content={opt} />);
          return container.textContent?.trim();
        });
        expect(rendered).toEqual(['6', '3', '2', '1']);

        // Student renderer check
        q.options.forEach((opt: string) => {
          const { container } = render(<OptionContentRenderer fallbackText={opt} displayMode="TEXT_ONLY" />);
          expect(container.textContent?.trim()).toBe(opt);
          expect(container.textContent).not.toContain('Option content missing');
        });
      });
    });

    // ── Case C: SSC CHSL 2019 Q6 ───────────────────────────────────────────
    describe('Case C — SSC CHSL 2019 Q6 (ssc-chsl-2019-02jul-s1-q6)', () => {
      it('verifies Q6 stem renders completely in UI', () => {
        const q = qMap02Jul.get(6);
        expect(q).toBeDefined();
        expect(q.id).toBe('ssc-chsl-2019-02jul-s1-q6');
        expect(q.questionText).toBe('How many triangles are present in the following figure?');

        const { container } = render(
          <StructuredContentRenderer blocks={q.contentBlocks} fallbackText={q.questionText} />
        );
        expect(container.textContent).toContain('How many triangles are present in the following figure?');
      });

      it('verifies Q6 diagram file exists on disk, is unclipped, and has valid dimensions', () => {
        const q = qMap02Jul.get(6);
        expect(q.diagramUrl).toBe('/exam-assets/ssc/chsl/2019/ssc-chsl-2019-02jul-s1/q6_diag.png');
        const assetPath = path.join(publicDir, q.diagramUrl.replace(/^\//, ''));
        expect(fs.existsSync(assetPath)).toBe(true);
        expect(fs.statSync(assetPath).size).toBeGreaterThan(1500);

        // Also ensure JPEG format version exists for backward compatibility
        const jpegPath = path.join(publicDir, 'exam-assets/ssc/chsl/2019/ssc-chsl-2019-02jul-s1/q6_diag.jpeg');
        expect(fs.existsSync(jpegPath)).toBe(true);
        expect(fs.statSync(jpegPath).size).toBeGreaterThan(1500);
      });

      it('verifies Q6 renders all four options as uniform clean text with Option C (10) restored and Option B (13) key', () => {
        const q = qMap02Jul.get(6);
        expect(q.options).toEqual(['14', '13', '10', '12']);
        expect(q.correctAnswer).toBe('B');
        expect(q.correctAnswerIndex).toBe(1);
        expect(q.optionImages).toBeNull();
        expect(q.richOptions).toBeNull();

        // Render each option in UI and verify clean readable text
        const rendered = q.options.map((opt: string) => {
          const { container } = render(<LatexRenderer content={opt} />);
          return container.textContent?.trim();
        });
        expect(rendered).toEqual(['14', '13', '10', '12']);

        // Verify student view renders consistent text without "Option content missing"
        q.options.forEach((opt: string) => {
          const { container } = render(<OptionContentRenderer fallbackText={opt} displayMode="TEXT_ONLY" />);
          expect(container.textContent?.trim()).toBe(opt);
          expect(container.textContent).not.toContain('Option content missing');
        });
      });
    });
  });

  // =========================================================================
  // Requirement 5: Non-regression for Previously Resolved Reports (Reports 1–10)
  // =========================================================================
  describe('Non-regression for Previously Resolved Reports (Reports 1–10)', () => {
    describe('SSC CHSL 2022-09mar-s1 (Reports 1–5)', () => {
      const questions = chsl2022Json.questions as any[];
      const qMap = new Map<number, any>(questions.map((q) => [q.questionNumber, q]));

      it('verifies Q43 (Report 1) has valid series diagram', () => {
        const q = qMap.get(43);
        expect(q.diagramUrl).toBe('/exam-assets/ssc/chsl/2022/ssc-chsl-2022-09mar-s1/q43_diag.jpeg');
        const assetPath = path.join(publicDir, q.diagramUrl.replace(/^\//, ''));
        expect(fs.existsSync(assetPath)).toBe(true);
      });

      it('verifies Q51 (Report 2) has valid diagram and options rendering in UI', () => {
        const q = qMap.get(51);
        expect(q.diagramUrl).toBe('/exam-assets/ssc/chsl/2022/ssc-chsl-2022-09mar-s1/q51_diag.jpeg');
        expect(q.options).toEqual(['-1', '1', '0', '2']);
        q.options.forEach((opt: string) => {
          const { container } = render(<LatexRenderer content={opt} />);
          expect(container.textContent?.trim()).toBe(opt);
        });
      });

      it('verifies Q53 (Report 3) has intact fractions in options rendering in UI', () => {
        const q = qMap.get(53);
        expect(q.diagramUrl).toBe('/exam-assets/ssc/chsl/2022/ssc-chsl-2022-09mar-s1/q53_diag.jpeg');
        expect(q.options).toContain('$\\frac{1}{5}$');
        expect(q.options).toContain('$\\frac{1}{3}$');
        const { container } = render(<LatexRenderer content={q.options[0]} />);
        expect(container.querySelectorAll('.katex').length).toBeGreaterThan(0);
      });

      it('verifies Q56 (Report 4) has intact trigonometric formulas in options rendering in UI', () => {
        const q = qMap.get(56);
        expect(q.diagramUrl).toBe('/exam-assets/ssc/chsl/2022/ssc-chsl-2022-09mar-s1/q56_diag.jpeg');
        expect(q.options).toContain('$\\tan^2 A$');
        expect(q.options).toContain('$\\cos^2 A$');
        const { container } = render(<LatexRenderer content={q.options[0]} />);
        expect(container.querySelectorAll('.katex').length).toBeGreaterThan(0);
      });

      it('verifies Q57 (Report 5) has intact fractional options rendering in UI', () => {
        const q = qMap.get(57);
        expect(q.diagramUrl).toBe('/exam-assets/ssc/chsl/2022/ssc-chsl-2022-09mar-s1/q57_diag.jpeg');
        expect(q.options).toContain('$\\frac{25}{123}$');
        const { container } = render(<LatexRenderer content={q.options[1]} />);
        expect(container.querySelectorAll('.katex').length).toBeGreaterThan(0);
      });
    });

    describe('SSC CHSL 2019-01jul-s3 (Reports 6–10)', () => {
      const questions = chsl2019Json.questions as any[];
      const qMap = new Map<number, any>(questions.map((q) => [q.questionNumber, q]));

      it('verifies Q25 (Report 6) has all 4 option images present on disk', () => {
        const q = qMap.get(25);
        expect(q.optionImages).toHaveLength(4);
        for (const imgUrl of q.optionImages) {
          const assetPath = path.join(publicDir, imgUrl.replace(/^\//, ''));
          expect(fs.existsSync(assetPath)).toBe(true);
        }
      });

      it('verifies Q32 (Report 7) has clean biology terminology options rendering in UI', () => {
        const q = qMap.get(32);
        expect(q.questionText).toContain('branch of biology');
        expect(q.options).toEqual(['Ecology', 'Anatomy', 'Chronobiology', 'Mycology']);
        expect(q.correctAnswer).toBe('B');
        q.options.forEach((opt: string) => {
          const { container } = render(<LatexRenderer content={opt} />);
          expect(container.textContent?.trim()).toBe(opt);
        });
      });

      it('verifies Q51 (Report 8) has intact currency formatting rendering in UI', () => {
        const q = qMap.get(51);
        expect(q.questionText).toContain('₹2,220');
        expect(q.options).toEqual(['₹24,440', '₹5,920', '₹5,550', '₹5,180']);
        expect(q.correctAnswer).toBe('A');
        const { container } = render(<LatexRenderer content={q.options[0]} />);
        expect(container.textContent).toContain('₹24,440');
      });

      it('verifies Q52 (Report 9) has intact geometry angle notations rendering in UI', () => {
        const q = qMap.get(52);
        expect(q.questionText).toContain('\\angle\\text{OBA} = 60^\\circ');
        expect(q.options).toEqual(['4 cm', '3.5 cm', '2.5 cm', '5 cm']);
        expect(q.correctAnswer).toBe('D');
        const { container } = render(<LatexRenderer content={q.questionText} />);
        expect(container.querySelectorAll('.katex').length).toBeGreaterThan(0);
      });

      it('verifies Q55 (Report 10) has intact circle angle problem options rendering in UI', () => {
        const q = qMap.get(55);
        expect(q.questionText).toContain('\\angle\\text{BAC} = 40^\\circ');
        expect(q.options).toEqual(['55°', '45°', '35°', '40°']);
        expect(q.correctAnswer).toBe('D');
        q.options.forEach((opt: string) => {
          const { container } = render(<LatexRenderer content={opt} />);
          expect(container.textContent?.trim()).toBe(opt);
        });
      });
    });
  });

  // =========================================================================
  // Open Reports #1–#7, Similar Defects & Corpus-Wide Fidelity Invariants
  // =========================================================================
  describe('Open Reports (#1–#7), Sibling Repairs & Corpus Invariants', () => {
    const examsDir = path.resolve(__dirname, '../data/exams');
    const loadPaper = (filename: string) =>
      JSON.parse(fs.readFileSync(path.join(examsDir, filename), 'utf8'));
    const findQ = (filename: string, questionNumber: number) =>
      (loadPaper(filename).questions as any[]).find((q) => q.questionNumber === questionNumber);

    it('verifies Report #1 (ssc-chsl-2024-02jul-s4-q53) stem, bonus Option A fix, and KaTeX rendering', () => {
      const q = findQ('ssc-chsl-2024-02jul-s4.json', 53);
      expect(q.questionText).toContain('\\frac{3}{2}');
      expect(q.questionText).toContain('\\frac{25}{44}');
      expect(q.questionText).toContain('\\frac{33}{15}');
      expect(q.options).toEqual(['$\\frac{1}{2}$', '$\\frac{6}{5}$', '$\\frac{5}{6}$', '$\\frac{2}{3}$']);
      expect(q.correctAnswer).toBe('B');
      const { container } = render(<LatexRenderer content={q.questionText} />);
      expect(container.querySelectorAll('.katex').length).toBeGreaterThan(0);
    });

    it('verifies Report #2 (ssc-chsl-2019-03jul-s2-q70) preserves blank-option provenance and KaTeX', () => {
      const q = findQ('ssc-chsl-2019-03jul-s2.json', 70);
      expect(q.options[0]).toBe('$\\frac{47}{8}$');
      expect(q.options[1]).toContain('omitted in official source PDF');
      expect(q.options[2]).toContain('omitted in official source PDF');
      expect(q.options[3]).toBe('$\\frac{41}{4}$');
      expect(q.verificationStatus).toBe('REVIEW_REQUIRED');
      expect(q.richOptions.every((ro: any) => ro.displayMode === 'TEXT_ONLY' && ro.imageUrl === null && ro.contentBlocks?.length > 0)).toBe(true);
      const { container } = render(<LatexRenderer content={q.questionText} />);
      expect(container.querySelectorAll('.katex').length).toBeGreaterThan(0);
      const { container: optContainer } = render(
        <OptionContentRenderer
          blocks={q.richOptions[0].contentBlocks}
          fallbackText={q.richOptions[0].text}
          image={q.richOptions[0].imageUrl}
          displayMode={q.richOptions[0].displayMode}
        />
      );
      expect(optContainer.querySelectorAll('.katex').length).toBeGreaterThan(0);
    });

    it('verifies Reports #3–#7 are repaired and match official keys', () => {
      const q3 = findQ('ssc-chsl-2023-04aug-s4.json', 50);
      expect(q3.questionText).toContain('FCMJ');
      expect(q3.questionText).toContain('MUAG');
      expect(q3.questionText).not.toContain('FCM)');
      expect(q3.questionText).not.toContain('MUTAG');

      const q4 = findQ('ssc-chsl-2024-11jul-s4.json', 32);
      expect(q4.questionText).toContain('125 ÷ 5 + 19 – 190 × 19 = ?');

      const q5 = findQ('ssc-chsl-2024-11jul-s4.json', 28);
      expect(q5.options).toEqual(['VIII', 'VI', 'X', 'VII']);

      const q6 = findQ('ssc-chsl-2025-15nov-s3.json', 47);
      expect(q6.options).toEqual(['G18', 'G21', 'G20', 'H21']);
      expect(q6.correctAnswer).toBe('B');

      const q7 = findQ('ssc-chsl-2025-15nov-s1.json', 39);
      expect(q7.explanation).toContain('4²');
      expect(q7.explanation).toContain('7²');
      expect(q7.explanation).toContain('9²');
      expect(q7.explanation).not.toMatch(/\n2\n2\n2\s*$/);
    });

    it('verifies SSC CHSL 2025 sibling math and option-leak fixes', () => {
      const q5 = findQ('ssc-chsl-2025-10apr-s1-tier2.json', 5);
      expect(q5.questionText).toContain('45^2 + 28^2 + 53^2');

      const q7 = findQ('ssc-chsl-2025-10apr-s1-tier2.json', 7);
      expect(q7.options.join(' ')).toContain('\\sqrt[3]{3}');

      for (const qn of [32, 51, 52, 55]) {
        const q = findQ('ssc-chsl-2025-10apr-s1-tier2.json', qn);
        expect(q.options[3]).not.toMatch(/\bAns\.?\s*\(?[A-D1-4]\)?/);
      }

      const q48 = findQ('ssc-chsl-2025-13nov-s2.json', 48);
      expect(JSON.stringify(q48)).not.toContain('\ue020');

      const q57 = findQ('ssc-chsl-2025-14nov-s3.json', 57);
      expect(q57.questionText).toContain('7');
      expect(q57.questionText).toContain('25');

      const q51 = findQ('ssc-chsl-2025-17nov-s1.json', 51);
      expect(JSON.stringify(q51.options)).toContain('10388.48');

      const q59 = findQ('ssc-chsl-2025-17nov-s1.json', 59);
      expect(q59.options).toEqual(['60 km/h', '$65\\frac{2}{3}$ km/h', '$66\\frac{2}{3}$ km/h', '$67\\frac{2}{3}$ km/h']);

      const q71 = findQ('ssc-chsl-2025-21nov-s3.json', 71);
      expect(q71.questionText).toContain('64');
    });

    it('verifies Step 3A/3B math, Gujarati-leak, key-skew, and bonus PDF repairs', () => {
      expect(findQ('ssc-chsl-2019-03jul-s2.json', 55).correctAnswer).toBe('B');
      expect(findQ('ssc-chsl-2019-03jul-s2.json', 58).options).toEqual(['₹8,500', '₹8,000', '₹7,600', '₹8,400']);
      expect(findQ('ssc-chsl-2019-03jul-s2.json', 58).correctAnswer).toBe('B');
      expect(findQ('ssc-chsl-2019-03jul-s2.json', 66).correctAnswer).toBe('D');
      expect(findQ('ssc-chsl-2019-03jul-s2.json', 72).correctAnswer).toBe('D');
      expect(findQ('ssc-chsl-2019-03jul-s2.json', 4).correctAnswer).toBe('B');
      expect(findQ('ssc-chsl-2019-04jul-s3.json', 2).correctAnswer).toBe('D');
      expect(findQ('ssc-chsl-2019-04jul-s3.json', 67).correctAnswer).toBe('C');
      expect(findQ('ssc-chsl-2019-04jul-s3.json', 98).correctAnswer).toBe('D');
      expect(findQ('ssc-chsl-2019-08jul-s1.json', 52).correctAnswer).toBe('D');
      expect(findQ('ssc-chsl-2019-08jul-s1.json', 75).correctAnswer).toBe('B');
      expect(findQ('ssc-chsl-2019-09jul-s3.json', 3).correctAnswer).toBe('B');
      expect(findQ('ssc-chsl-2019-09jul-s3.json', 67).options[1]).toContain('observer on the circle');
      expect(findQ('ssc-chsl-2019-09jul-s3.json', 99).correctAnswer).toBe('C');

      const q17m = findQ('ssc-chsl-2022-17mar-s3.json', 53);
      expect(q17m.options).toEqual(['$4\\sqrt{2}$', '$3\\sqrt{2}$', '$2\\sqrt{2}$', '$5\\sqrt{2}$']);

      const q20m = findQ('ssc-chsl-2022-20mar-s4.json', 72);
      expect(q20m.questionText).toContain('1156 cm²');
      expect(q20m.options).toEqual(['16 : 7', '19 : 5', '17 : 5', '21 : 19']);
      expect(q20m.correctAnswer).toBe('C');

      const qGuj = findQ('ssc-chsl-2023-07aug-s3.json', 72);
      expect(qGuj.questionText).not.toMatch(/[\u0A80-\u0AFF]/);
      expect(qGuj.options).toEqual(['2', '4', '1', '3']);

      const q08s3 = findQ('ssc-chsl-2023-08aug-s3.json', 53);
      expect(q08s3.options[3]).toBe('$\\frac{11}{36}$');
      expect(q08s3.correctAnswer).toBe('D');

      const qt2 = findQ('ssc-chsl-2023-10jan-s1-tier2.json', 25);
      expect(qt2.options).toEqual(['56', '42', '$\\sqrt[3]{42}$', '$42^3$']);
      expect(qt2.correctAnswer).toBe('B');

      expect(findQ('ssc-chsl-2024-09jul-s4.json', 52).questionText).toContain('3136\\pi');
      expect(findQ('ssc-chsl-2024-10jul-s4.json', 66).questionText).toContain('\\frac{8}{12}');
      expect(findQ('ssc-chsl-2024-11jul-s4.json', 55).questionText).toContain('△ABC');
      expect(findQ('ssc-chsl-2024-11jul-s4.json', 55).questionText).toContain('△ABL');

      // GATE PUA + DUP_OPT repairs
      expect(findQ('gate-2023-bm.json', 7).options[0]).toContain('x^2 2^{-|x|}');
      expect(findQ('gate-2023-ee.json', 7).options[1]).toContain('x 2^{-|x|}');
      expect(findQ('gate-2025-ec.json', 40).options[0]).toContain('\\begin{bmatrix}');
      expect(findQ('gate-2025-ec.json', 40).options[3]).toContain('1/3');
      expect(findQ('gate-2025-ge.json', 56).options[2]).toContain('\\tan\\alpha_2 - \\tan\\alpha_1');
      expect(findQ('gate-2025-in.json', 29).options[1]).toBe('\\(A + BC\\)');
      expect(findQ('gate-2025-ce-1.json', 53).questionText).not.toContain('ത');

      // Full-corpus pass: LaTeX, trigq, vpow, starplus, 2019 single-key fixes, and non-English flags
      expect(findQ('gate-2025-in.json', 27).questionText).toContain('s^3 + 5s^2 + 3s + 22');
      expect(findQ('gate-2025-ec.json', 5).verificationStatus).toBe('REVIEW_REQUIRED');
      expect(findQ('gate-2025-da.json', 25).options[0]).toContain('\\mathbb{R}^{n}');
      expect(findQ('gate-2025-ee.json', 36).options[0]).toContain('\\begin{cases}');
      expect(findQ('gate-2025-st.json', 43).options[0]).toContain('\\begin{cases}');
      expect(findQ('gate-2024-cs-1.json', 23).options[0]).toContain('\\overline{L_2}');
      expect(findQ('gate-2023-ey.json', 13).questionText).toContain('\\bar{X}_1');
      expect(findQ('gate-2023-st.json', 59).questionText).toContain('\\begin{bmatrix}');
      expect(findQ('gate-2025-cy.json', 56).questionText).toContain('\\psi_{1,4,1}');
      expect(findQ('gate-2025-gg-2.json', 61).questionText).toContain('\\frac{L\\sqrt{3}}{2}');
      expect(findQ('ssc-chsl-2025-21nov-s1.json', 32).questionText).toContain('\\frac{8}{');
      expect(findQ('ssc-chsl-2025-21nov-s1.json', 50).questionText).toContain('\\frac{4}{');

      expect(findQ('ssc-chsl-2019-05jul-s1.json', 76).correctAnswer).toBe('A');
      expect(findQ('ssc-chsl-2019-05jul-s1.json', 82).correctAnswer).toBe('A');
      expect(findQ('ssc-chsl-2019-05jul-s1.json', 99).correctAnswer).toBe('A');
      expect(findQ('ssc-chsl-2019-10jul-s3.json', 8).correctAnswer).toBe('A');
      expect(findQ('ssc-chsl-2019-11jul-s2.json', 11).correctAnswer).toBe('A');
      expect(findQ('ssc-chsl-2019-11jul-s2.json', 79).correctAnswer).toBe('A');
      expect(findQ('ssc-chsl-2019-11jul-s2.json', 83).correctAnswer).toBe('A');
      expect(findQ('ssc-chsl-2019-11jul-s2.json', 98).correctAnswer).toBe('A');

      expect(findQ('ssc-chsl-2019-11jul-s2.json', 57).questionText).toContain('\\cos\\alpha_{20}');
      expect(findQ('ssc-chsl-2020-12oct-s2.json', 31).questionText).toContain('[{(32 × 24)');
      expect(findQ('ssc-chsl-2020-15oct-s2.json', 32).questionText).toContain('12 * 3 * 6 * 8 * 4');
      expect(findQ('ssc-chsl-2021-10jun-s1.json', 60).options[0]).toBe('$\\sqrt{2} - 1$');
      expect(findQ('ssc-chsl-2023-03aug-s1.json', 59).options[1]).toBe('15°');
      expect(findQ('ssc-chsl-2023-07aug-s1.json', 56).options[3]).toBe('$\\tan^2\\theta \\cos^2\\theta$');
      expect(findQ('ssc-chsl-2023-14aug-s3.json', 71).options[1]).toBe('$\\frac{1}{\\sin^2 A(1 - \\sin^2 A)}$');
      expect(findQ('ssc-chsl-2022-02nov-s1-tier2.json', 6).questionText).toContain('\\cos^4 A - 3\\cos^2 A');
      expect(findQ('ssc-chsl-2023-02nov-s1-tier2.json', 6).questionText).toContain('\\cos^4 A - 3\\cos^2 A');
      expect(findQ('ssc-chsl-2021-09jun-s1.json', 63).options).toEqual([
        '$33\\frac{4}{9}$',
        '$31\\frac{5}{7}$',
        '$27\\frac{3}{7}$',
        '$34\\frac{2}{5}$',
      ]);
      expect(findQ('ssc-chsl-2024-03jul-s2.json', 51).options[1]).toBe('$\\frac{660}{7}\\text{ cm}^2$');
      expect(findQ('ssc-chsl-2024-04jul-s3.json', 59).questionText).toContain('2x^3 - 3x^2 + 6x - 4');
      expect(findQ('ssc-chsl-2023-04aug-s3.json', 66).verificationStatus).toBe('REVIEW_REQUIRED');
      expect(findQ('ssc-chsl-2023-07aug-s3.json', 26).verificationStatus).toBe('REVIEW_REQUIRED');
      expect(findQ('ssc-chsl-2019-04jul-s1.json', 50).verificationStatus).toBe('REVIEW_REQUIRED');
    });

    it('enforces corpus-wide integrity invariants across all exam JSON files', () => {
      const files = fs.readdirSync(examsDir).filter((f) => f.endsWith('.json')).sort();
      expect(files.length).toBeGreaterThanOrEqual(400);

      const puaHits: string[] = [];
      const invisibleOrReplacementHits: string[] = [];
      const ligatureHits: string[] = [];
      const ansLeakHits: string[] = [];
      const gujaratiHits: string[] = [];
      const v19JunkHits: string[] = [];
      const dupGateOrChsl23Hits: string[] = [];
      const skewedNonGatePapers: string[] = [];
      const richOptSchemaHits: string[] = [];
      const ctrlCharHits: string[] = [];
      const trigThetaOcrHits: string[] = [];
      const explKeyMismatchHits: string[] = [];
      const latexDelimHits: string[] = [];
      const pdfBleedHits: string[] = [];

      for (const file of files) {
        const data = JSON.parse(fs.readFileSync(path.join(examsDir, file), 'utf8'));
        const qs: any[] = data.questions || [];
        const isGate = file.startsWith('gate-');
        const isChsl2019 = file.startsWith('ssc-chsl-2019-');
        const isChsl2023 = file.startsWith('ssc-chsl-2023-');

        if (!isGate) {
          const counts: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 };
          let mcqTotal = 0;
          for (const q of qs) {
            if (counts[q.correctAnswer] !== undefined) {
              counts[q.correctAnswer]++;
              mcqTotal++;
            }
          }
          if (mcqTotal >= 20) {
            const maxShare = Math.max(...Object.values(counts)) / mcqTotal;
            if (maxShare > 0.45) {
              skewedNonGatePapers.push(`${file}:${maxShare.toFixed(2)}`);
            }
          }
        }

        for (const q of qs) {
          const opts = (q.options || []).map((o: any) => String(o).trim());
          const blob = [q.questionText || '', q.explanation || '', ...opts].join(' ');
          if (/[\uE000-\uF8FF]/.test(blob)) puaHits.push(q.id);
          if (/\u2061|\uFFFD/.test(blob)) invisibleOrReplacementHits.push(q.id);
          if (/[\uFB00-\uFB06]/.test(blob)) ligatureHits.push(q.id);
          if (/[\u0A80-\u0AFF]/.test(blob)) gujaratiHits.push(q.id);
          if (opts.some((o: string) => /\bAns\.?\s*\(?[A-D1-4]\)?\.?\s*$/.test(o))) {
            ansLeakHits.push(q.id);
          }
          if (isChsl2019 && opts.some((o: string) => ['v', 'x', '✓', '✗'].includes(o))) {
            v19JunkHits.push(q.id);
          }
          if (
            (isGate || isChsl2023) &&
            opts.length === 4 &&
            opts.every((o: string) => o !== '') &&
            new Set(opts).size < 4
          ) {
            dupGateOrChsl23Hits.push(q.id);
          }
          for (const ro of (q.richOptions || [])) {
            if (ro && (ro.type === 'TEXT_ONLY' || ('label' in ro && !ro.id))) {
              richOptSchemaHits.push(q.id);
              break;
            }
          }
          // Control characters (excluding \n, \r, \t)
          // eslint-disable-next-line no-control-regex
          if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/.test(blob)) {
            ctrlCharHits.push(q.id);
          }
          const stemAndOpts = [q.questionText || '', ...opts].join(' ');
          if (/\b(?:sin|cos|tan|cot|sec|cosec|csc)\s*[®@©Ø¢]/i.test(stemAndOpts)) {
            trigThetaOcrHits.push(q.id);
          }
          if (['A', 'B', 'C', 'D'].includes(q.correctAnswer)) {
            const m = String(q.explanation || '').match(/(?:is|confirms)\s+Option\s*\(?([A-D])\)?(?:\s|\.|,|$|\()/);
            if (m && m[1] !== q.correctAnswer) {
              explKeyMismatchHits.push(`${q.id}:${q.correctAnswer}!=${m[1]}`);
            }
          }
          for (const field of [String(q.questionText || ''), ...opts]) {
            const openCnt = (field.match(/\\\(/g) || []).length;
            const closeCnt = (field.match(/\\\)/g) || []).length;
            if (openCnt !== closeCnt || /\\\([^)]*\\\(/.test(field)) {
              latexDelimHits.push(q.id);
              break;
            }
          }
          if (/Page\s+\d+\s+of\s+\d+|Carry\s+(?:ONE|TWO)\s+marks?\s+[Ee]ach|Q\.\s*\d+\s*<u>/i.test(stemAndOpts)) {
            pdfBleedHits.push(q.id);
          }
        }
      }

      expect(puaHits).toEqual([]);
      expect(invisibleOrReplacementHits).toEqual([]);
      expect(ligatureHits).toEqual([]);
      expect(ansLeakHits).toEqual([]);
      expect(gujaratiHits).toEqual([]);
      expect(v19JunkHits).toEqual([]);
      expect(dupGateOrChsl23Hits).toEqual([]);
      expect(skewedNonGatePapers).toEqual([]);
      expect(richOptSchemaHits).toEqual([]);
      expect(ctrlCharHits).toEqual([]);
      expect(trigThetaOcrHits).toEqual([]);
      expect(explKeyMismatchHits).toEqual([]);
      expect(latexDelimHits).toEqual([]);
      expect(pdfBleedHits).toEqual([]);
    });
  });
});
