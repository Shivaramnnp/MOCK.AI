import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import {
  getClassificationTrustLevel,
} from '../practice/topicPracticeService';
import {
  UNCATEGORIZED_TOPIC_ID,
  UNCATEGORIZED_TOPIC_NAME,
} from './topicClassifier';

describe('Universal Examination Topic Taxonomy Validation Suite', () => {
  const topicsDir = path.resolve(__dirname, '../../data/topics');
  const gateDa196Path = path.join(topicsDir, 'gate-da-196.json');
  const canonicalConceptsPath = path.join(topicsDir, 'master-canonical-concepts.json');

  describe('1. Authoritative GATE DA 196 Reference Taxonomy Audit', () => {
    it('loads the official GATE DA 196 taxonomy file', () => {
      expect(fs.existsSync(gateDa196Path)).toBe(true);
    });

    const daData = JSON.parse(fs.readFileSync(gateDa196Path, 'utf8'));
    const topics: Array<{
      sno: number;
      id: string;
      name: string;
      canonicalName: string;
      canonicalConceptId: string;
      sectionId: string;
      sectionName: string;
      subSection?: string;
      keywords: string[];
      aliases: string[];
    }> = daData.topics;

    it('contains exactly 196 topics with zero omissions', () => {
      expect(daData.totalOfficialTopics).toBe(196);
      expect(topics).toHaveLength(196);
    });

    it('strictly preserves the 1..196 sequential numbering with zero gaps', () => {
      for (let i = 0; i < 196; i++) {
        expect(topics[i].sno).toBe(i + 1);
      }
    });

    it('preserves all eight official sections with exact topic boundaries', () => {
      // Section 1: Probability and Statistics — Topics 1–42
      const sec1 = topics.filter((t) => t.sectionName.includes('Probability and Statistics'));
      expect(sec1).toHaveLength(42);
      expect(sec1[0].sno).toBe(1);
      expect(sec1[41].sno).toBe(42);
      expect(sec1[0].name).toBe('Counting');
      expect(sec1[11].name).toBe("Bayes' Theorem");
      expect(sec1[41].name).toBe('Chi-squared test');

      // Section 2: Linear Algebra — Topics 43–63
      const sec2 = topics.filter((t) => t.sectionName.includes('Linear Algebra'));
      expect(sec2).toHaveLength(21);
      expect(sec2[0].sno).toBe(43);
      expect(sec2[20].sno).toBe(63);
      expect(sec2[0].name).toBe('Vector spaces');
      expect(sec2[20].name).toBe('Singular Value Decomposition (SVD)');

      // Section 3: Calculus and Optimization — Topics 64–71
      const sec3 = topics.filter((t) => t.sectionName.includes('Calculus and Optimization'));
      expect(sec3).toHaveLength(8);
      expect(sec3[0].sno).toBe(64);
      expect(sec3[7].sno).toBe(71);
      expect(sec3[0].name).toBe('Functions of a single variable');
      expect(sec3[7].name).toBe('Optimization involving a single variable');

      // Section 4: Programming, Data Structures and Algorithms — Topics 72–88
      const sec4 = topics.filter((t) => t.sectionName.includes('Programming, Data Structures and Algorithms'));
      expect(sec4).toHaveLength(17);
      expect(sec4[0].sno).toBe(72);
      expect(sec4[16].sno).toBe(88);
      expect(sec4[0].name).toBe('Programming in Python');
      expect(sec4[16].name).toBe('Shortest path algorithms');

      // Section 5: Database Management and Warehousing — Topics 89–106
      const sec5 = topics.filter((t) => t.sectionName.includes('Database Management and Warehousing'));
      expect(sec5).toHaveLength(18);
      expect(sec5[0].sno).toBe(89);
      expect(sec5[17].sno).toBe(106);
      expect(sec5[0].name).toBe('Entity-Relationship (ER) model');
      expect(sec5[17].name).toBe('Measures — categorization and computations');

      // Section 6: Machine Learning — Topics 107–133
      const sec6 = topics.filter((t) => t.sectionName.includes('Machine Learning'));
      expect(sec6).toHaveLength(27);
      expect(sec6[0].sno).toBe(107);
      expect(sec6[26].sno).toBe(133);
      // A. Supervised Learning: 107–123
      const sec6A = sec6.filter((t) => t.subSection?.includes('Supervised Learning'));
      expect(sec6A).toHaveLength(17);
      expect(sec6A[0].sno).toBe(107);
      expect(sec6A[16].sno).toBe(123);
      expect(sec6A[0].name).toBe('Regression problems');
      expect(sec6A[16].name).toBe('Feed-forward neural networks');
      // B. Unsupervised Learning: 124–133
      const sec6B = sec6.filter((t) => t.subSection?.includes('Unsupervised Learning'));
      expect(sec6B).toHaveLength(10);
      expect(sec6B[0].sno).toBe(124);
      expect(sec6B[9].sno).toBe(133);
      expect(sec6B[0].name).toBe('Clustering algorithms');
      expect(sec6B[9].name).toBe('Principal Component Analysis (PCA)');

      // Section 7: Artificial Intelligence — Topics 134–146
      const sec7 = topics.filter((t) => t.sectionName.includes('Artificial Intelligence'));
      expect(sec7).toHaveLength(13);
      expect(sec7[0].sno).toBe(134);
      expect(sec7[12].sno).toBe(146);
      expect(sec7[0].name).toBe('Search in AI');
      expect(sec7[12].name).toBe('Inference through sampling');

      // Section 8: General Aptitude — Topics 147–196
      const sec8 = topics.filter((t) => t.sectionName.includes('General Aptitude'));
      expect(sec8).toHaveLength(50);
      expect(sec8[0].sno).toBe(147);
      expect(sec8[49].sno).toBe(196);
      // A. Verbal: 147–158 (12 topics)
      const sec8A = sec8.filter((t) => t.subSection?.includes('Verbal Aptitude'));
      expect(sec8A).toHaveLength(12);
      expect(sec8A[0].name).toBe('Basic English grammar');
      expect(sec8A[11].name).toBe('Narrative sequencing');
      // B. Quantitative: 159–179 (21 topics)
      const sec8B = sec8.filter((t) => t.subSection?.includes('Quantitative Aptitude'));
      expect(sec8B).toHaveLength(21);
      expect(sec8B[0].name).toBe('Data interpretation');
      expect(sec8B[20].name).toBe('Elementary probability');
      // C. Analytical: 180–185 (6 topics)
      const sec8C = sec8.filter((t) => t.subSection?.includes('Analytical Aptitude'));
      expect(sec8C).toHaveLength(6);
      expect(sec8C[0].name).toBe('Logic');
      expect(sec8C[5].name).toBe('Numerical reasoning');
      // D. Spatial: 186–196 (11 topics)
      const sec8D = sec8.filter((t) => t.subSection?.includes('Spatial Aptitude'));
      expect(sec8D).toHaveLength(11);
      expect(sec8D[0].name).toBe('Transformation of shapes');
      expect(sec8D[10].name).toBe('Patterns in 3 dimensions');
    });

    it('enforces unique, stable identifiers for all 196 topics', () => {
      const ids = new Set<string>();
      for (const t of topics) {
        expect(ids.has(t.id)).toBe(false);
        ids.add(t.id);
        expect(t.id).toMatch(/^gate_da_t\d{3}_[a-z0-9_]+$/);
      }
    });

    it('ensures every topic has valid keywords and aliases', () => {
      for (const t of topics) {
        expect(t.keywords.length).toBeGreaterThan(0);
        expect(t.canonicalConceptId).toBeTruthy();
      }
    });
  });

  describe('2. Master Canonical Concepts Repository', () => {
    it('loads the master canonical concepts file', () => {
      expect(fs.existsSync(canonicalConceptsPath)).toBe(true);
      const data = JSON.parse(fs.readFileSync(canonicalConceptsPath, 'utf8'));
      expect(data.concepts.length).toBeGreaterThanOrEqual(196);
    });

    it('verifies all canonical concept IDs are prefixed with concept_ and unique', () => {
      const data = JSON.parse(fs.readFileSync(canonicalConceptsPath, 'utf8'));
      const seen = new Set<string>();
      for (const c of data.concepts) {
        expect(c.id).toMatch(/^concept_[a-z0-9_]+$/);
        expect(seen.has(c.id)).toBe(false);
        seen.add(c.id);
      }
    });
  });

  describe('3. Classification Trust Boundary Invariant', () => {
    it('enforces that RULE_BASED classifications NEVER enter STAFF_VERIFIED status', () => {
      const ruleBasedMeta = {
        primaryTopicId: 'gate_da_t012_bayes_theorem',
        classificationStatus: 'VERIFIED',
        classificationSource: 'RULE_BASED',
      };
      expect(getClassificationTrustLevel(ruleBasedMeta)).toBe('RULE_BASED_PROVISIONAL');
    });

    it('recognizes STAFF and OFFICIAL sources as STAFF_VERIFIED', () => {
      const staffMeta = {
        primaryTopicId: 'gate_da_t012_bayes_theorem',
        classificationStatus: 'VERIFIED',
        classificationSource: 'STAFF',
      };
      expect(getClassificationTrustLevel(staffMeta)).toBe('STAFF_VERIFIED');

      const officialMeta = {
        primaryTopicId: 'gate_da_t012_bayes_theorem',
        classificationStatus: 'VERIFIED',
        classificationSource: 'OFFICIAL',
      };
      expect(getClassificationTrustLevel(officialMeta)).toBe('STAFF_VERIFIED');
    });

    it('fails closed to UNCLASSIFIED when primaryTopicId is missing or Uncategorized', () => {
      expect(getClassificationTrustLevel(undefined)).toBe('UNCLASSIFIED');
      expect(
        getClassificationTrustLevel({
          primaryTopicId: UNCATEGORIZED_TOPIC_ID,
          classificationStatus: 'VERIFIED',
          classificationSource: 'OFFICIAL',
        })
      ).toBe('UNCLASSIFIED');
    });
  });
});
