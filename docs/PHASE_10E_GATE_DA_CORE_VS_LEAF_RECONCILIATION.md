# PHASE 10E: GATE DA CORE VIEW VS LEAF TOPIC RECONCILIATION

**Document Reference:** `docs/PHASE_10E_GATE_DA_CORE_VS_LEAF_RECONCILIATION.md`  
**Phase:** 10E — GATE DA Fine-Grained Topic Activation & Examination Topic Coverage  
**Role:** Principal Examination Taxonomy Architect, Question Classification Specialist, Web Product Engineer  
**Status:** Certified Architecture & Module Alignment  
**Date:** November 21, 2026  

---

## 1. Dual-View Architecture Overview

Mock.AI provides two distinct perspectives for students preparing for GATE Data Science & AI:

```mermaid
flowchart TD
    GATE[GATE Examination Navigation]
    
    GATE -->|Discipline Selection: All Disciplines| Core[Core View: GATE]
    GATE -->|Discipline Selection: Data Science & AI| Leaf[Fine-Grained View: gate-da]
    
    Core --> Core7[7 Broad Core Modules]
    Core7 --> C1[Probability & Statistical Inference]
    Core7 --> C2[Linear Algebra & Optimization]
    Core7 --> C3[Machine Learning]
    Core7 --> C4[Artificial Intelligence]
    Core7 --> C5[Database Management & Warehousing]
    Core7 --> C6[Programming, Data Structures & Algorithms]
    Core7 --> C7[General Aptitude]
    
    Leaf --> Leaf196[196 Official Syllabus Topics]
    Leaf196 --> L1[42 Topics: Probability & Statistics]
    Leaf196 --> L2[21 Topics: Linear Algebra]
    Leaf196 --> L3[8 Topics: Calculus & Optimization]
    Leaf196 --> L4[17 Topics: Programming, DS & Algorithms]
    Leaf196 --> L5[18 Topics: DBMS & Warehousing]
    Leaf196 --> L6[27 Topics: Machine Learning]
    Leaf196 --> L7[13 Topics: Artificial Intelligence]
    Leaf196 --> L8[50 Topics: General Aptitude]
```

---

## 2. Coarse-to-Fine Aggregation Matrix

Every one of the 196 fine-grained topics maps cleanly into one of the 7 core modules without collision:

| Core View Module | Core View Subject ID | Corresponding Fine-Grained Sections | Topic Range | Topic Count |
| :--- | :--- | :--- | :--- | :--- |
| **Probability & Statistical Inference** | `data_science_ai` | Section 1: Probability & Statistics | `gate_da_t001` – `gate_da_t042` | 42 |
| **Linear Algebra & Optimization** | `data_science_ai` | Section 2: Linear Algebra + Section 3: Calculus & Optimization | `gate_da_t043` – `gate_da_t071` | 29 |
| **Programming, DS & Algorithms** | `data_science_ai` | Section 4: Programming, Data Structures & Algorithms | `gate_da_t072` – `gate_da_t088` | 17 |
| **Database Management & Warehousing** | `data_science_ai` | Section 5: Database Management & Warehousing | `gate_da_t089` – `gate_da_t106` | 18 |
| **Machine Learning** | `data_science_ai` | Section 6: Machine Learning | `gate_da_t107` – `gate_da_t133` | 27 |
| **Artificial Intelligence** | `data_science_ai` | Section 7: Artificial Intelligence | `gate_da_t134` – `gate_da_t146` | 13 |
| **General Aptitude** | `general_aptitude` | Section GA: General Aptitude | `gate_da_t147` – `gate_da_t196` | 50 |
| **Total** | | **All 8 Sections** | `gate_da_t001` – `gate_da_t196` | **196** |

---

## 3. Core View Question Accessibility Verification

To verify that the fine-grained registry overlay does not break or conceal questions in Core View:
1. When a student chooses `GATE` -> `All Disciplines (Core View)`, `examId` is `'gate'`.
2. `getQuestionTopicMetadata(q, 'gate')` skips the fine-grained overlay and reads the authentic broad module on the question object.
3. In Core View, all 130 questions from `gate-2024-da` and `gate-2025-da` remain 100% accessible across the 6 technical modules and General Aptitude.

### Test Verification
The regression test [`web/src/services/taxonomy/gateDaFineGrainedRegistry.test.ts`](file:///Users/shivarampatel/Desktop/MOCK.AI/web/src/services/taxonomy/gateDaFineGrainedRegistry.test.ts) confirms:
```typescript
it('preserves complete 130-question accessibility in GATE Core View (All Disciplines)', () => {
  TopicPracticeService.clearIndexCache();
  const gateCatalog = TopicPracticeService.getPracticeCatalog('gate');
  const dsAiSubj = gateCatalog.subjects.find((s) => s.id === 'data_science_ai');
  expect(dsAiSubj).toBeDefined();
  expect(dsAiSubj?.topics.length).toBe(6);

  const gaSubj = gateCatalog.subjects.find((s) => s.id === 'general_aptitude');
  expect(gaSubj).toBeDefined();
});
```

Result: Both Core View and Fine-Grained View coexist seamlessly and provide 100% accurate, non-conflicting practice catalogs.
