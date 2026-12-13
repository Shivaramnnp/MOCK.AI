import { describe, it, expect } from 'vitest';
import {
  GATE_TAXONOMY,
  GATE_DA_TAXONOMY,
  getExamTaxonomy,
} from './topicTaxonomy';
import {
  ALL_30_GATE_DISCIPLINE_CODES,
  GATE_DISCIPLINE_METADATA,
} from './gateDisciplineTaxonomies';

describe('Priority 1 — Complete 30-Discipline GATE Runtime Taxonomy Acceptance Tests', () => {
  it('contains exactly 30 unique discipline codes in the metadata registry', () => {
    expect(ALL_30_GATE_DISCIPLINE_CODES).toHaveLength(30);
    const uniqueCodes = new Set(ALL_30_GATE_DISCIPLINE_CODES);
    expect(uniqueCodes.size).toBe(30);

    for (const code of ALL_30_GATE_DISCIPLINE_CODES) {
      expect(GATE_DISCIPLINE_METADATA[code]).toBeDefined();
      expect(GATE_DISCIPLINE_METADATA[code].code).toBe(code);
      expect(GATE_DISCIPLINE_METADATA[code].name.length).toBeGreaterThan(0);
      expect(GATE_DISCIPLINE_METADATA[code].subjectId.length).toBeGreaterThan(0);
    }
  });

  it('exposes all 30 disciplines as distinct subjects in GATE_TAXONOMY', () => {
    const subjects = GATE_TAXONOMY.subjects;
    const subjectIds = new Set(subjects.map((s) => s.id));

    // Common shared sections
    expect(subjectIds.has('general_aptitude')).toBe(true);
    expect(subjectIds.has('engineering_mathematics')).toBe(true);

    // All 30 disciplines must be represented by their canonical subjectId
    for (const code of ALL_30_GATE_DISCIPLINE_CODES) {
      const expectedSubjectId = GATE_DISCIPLINE_METADATA[code].subjectId;
      expect(
        subjectIds.has(expectedSubjectId),
        `Discipline ${code.toUpperCase()} subjectId "${expectedSubjectId}" must be present in GATE_TAXONOMY`
      ).toBe(true);
    }
  });

  it('resolves every discipline through getExamTaxonomy for both short code and paper format', () => {
    for (const code of ALL_30_GATE_DISCIPLINE_CODES) {
      // 1. Short code lookup: e.g. "gate-bt", "gate-ch", "gate-ae"
      const taxShort = getExamTaxonomy(`gate-${code}`);
      expect(taxShort, `getExamTaxonomy('gate-${code}') should resolve`).not.toBeNull();
      expect(taxShort?.subjects.length).toBeGreaterThanOrEqual(1);

      // 2. Paper ID format: e.g. "gate-2024-bt", "gate-2025-ch", "gate-2023-xe"
      const taxPaper = getExamTaxonomy(`gate-2024-${code}`);
      expect(taxPaper, `getExamTaxonomy('gate-2024-${code}') should resolve`).not.toBeNull();
      expect(taxPaper?.examId).toBe(`gate-${code}`);
    }
  });

  it('guarantees that every discipline exposes correct, non-empty syllabus topics', () => {
    for (const code of ALL_30_GATE_DISCIPLINE_CODES) {
      const meta = GATE_DISCIPLINE_METADATA[code];
      const subj = GATE_TAXONOMY.subjects.find((s) => s.id === meta.subjectId);
      expect(subj, `Subject ${meta.subjectId} must exist`).toBeDefined();
      expect(subj?.topics.length).toBeGreaterThanOrEqual(3);

      for (const topic of subj?.topics || []) {
        expect(topic.id.length).toBeGreaterThan(0);
        expect(topic.name.length).toBeGreaterThan(0);
        expect(topic.keywords && topic.keywords.length).toBeGreaterThan(0);
      }
    }
  });

  it('guarantees that no discipline uses another discipline subject ID accidentally', () => {
    const seenSubjects = new Map<string, string>();
    for (const code of ALL_30_GATE_DISCIPLINE_CODES) {
      const subjectId = GATE_DISCIPLINE_METADATA[code].subjectId;
      expect(
        seenSubjects.has(subjectId),
        `Subject ID "${subjectId}" was already assigned to ${seenSubjects.get(subjectId)}`
      ).toBe(false);
      seenSubjects.set(subjectId, code);
    }
  });

  it('strictly isolates General Aptitude from discipline-specific technical topics', () => {
    const gaSubj = GATE_TAXONOMY.subjects.find((s) => s.id === 'general_aptitude');
    expect(gaSubj).toBeDefined();
    expect(gaSubj?.topics.map((t) => t.id)).toEqual([
      'verbal_aptitude',
      'quantitative_aptitude',
      'analytical_spatial',
    ]);

    // Discipline subjects must not include verbal_aptitude or analytical_aptitude
    for (const code of ALL_30_GATE_DISCIPLINE_CODES) {
      const meta = GATE_DISCIPLINE_METADATA[code];
      const subj = GATE_TAXONOMY.subjects.find((s) => s.id === meta.subjectId);
      if (!subj) continue;

      for (const t of subj.topics) {
        expect(t.id).not.toBe('verbal_aptitude');
        expect(t.id).not.toBe('analytical_aptitude');
        expect(t.id).not.toBe('spatial_aptitude');
      }
    }
  });

  it('preserves the authoritative GATE DA 196-topic reference taxonomy intact', () => {
    const daTax = getExamTaxonomy('gate-da');
    expect(daTax).not.toBeNull();
    expect(daTax?.examId).toBe('gate-da');

    const totalTopics = daTax?.subjects.reduce((sum, s) => sum + s.topics.length, 0);
    expect(totalTopics).toBe(196);

    expect(daTax?.subjects).toHaveLength(8);
    const subjectNames = daTax?.subjects.map((s) => s.name);
    expect(subjectNames).toContain('Probability and Statistics');
    expect(subjectNames).toContain('Linear Algebra');
    expect(subjectNames).toContain('Calculus and Optimization');
    expect(subjectNames).toContain('Programming, Data Structures and Algorithms');
    expect(subjectNames).toContain('Database Management and Warehousing');
    expect(subjectNames).toContain('Machine Learning');
    expect(subjectNames).toContain('Artificial Intelligence');
    expect(subjectNames).toContain('General Aptitude');
  });
});
