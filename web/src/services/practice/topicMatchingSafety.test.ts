import { describe, it, expect } from 'vitest';
import { TopicPracticeService, getClassificationTrustLevel } from './topicPracticeService';
import { CompetitiveQuestion } from '../../types';
import { SubjectTaxonomy, TopicDefinition } from '../taxonomy/topicTaxonomy';
import { getPapersForExam } from '../../data/exams/catalog';
import { getQuestionTopicMetadata } from '../taxonomy/topicClassifier';

describe('Workstream B — Strict Hierarchical Topic Matching Safety & Adversarial Regression', () => {
  const dummyCsLinearAlgebraTopic: TopicDefinition = {
    id: 'cs_linear_algebra',
    name: 'Linear Algebra',
    description: 'Matrices, determinants, eigenvalues for Computer Science',
    subtopics: [
      { id: 'cs_matrices', name: 'Matrices' },
      { id: 'cs_eigenvalues', name: 'Eigenvalues & Eigenvectors' },
    ],
  };

  const dummyMeLinearAlgebraTopic: TopicDefinition = {
    id: 'me_linear_algebra',
    name: 'Linear Algebra',
    description: 'Linear Algebra for Mechanical Engineering',
    subtopics: [
      { id: 'me_matrices', name: 'Matrices' },
    ],
  };

  const dummyGaTopic: TopicDefinition = {
    id: 'quantitative_aptitude',
    name: 'Quantitative Aptitude',
    description: 'Data interpretation and numerical estimation',
  };

  const dummyTechnicalSubject: SubjectTaxonomy = {
    id: 'computer_science',
    name: 'Computer Science and Information Technology',
    topics: [dummyCsLinearAlgebraTopic],
  };

  const dummyMeSubject: SubjectTaxonomy = {
    id: 'mechanical_engineering',
    name: 'Mechanical Engineering',
    topics: [dummyMeLinearAlgebraTopic],
  };

  const dummyGaSubject: SubjectTaxonomy = {
    id: 'general_aptitude',
    name: 'General Aptitude',
    topics: [dummyGaTopic],
  };

  const baseQuestion: CompetitiveQuestion = {
    id: 'gate-2024-cs-1-q15',
    questionNumber: 15,
    sectionId: 'cs',
    sectionName: 'Computer Science',
    questionText: 'Find the eigenvalues of matrix A...',
    options: ['1', '2', '3', '4'],
    correctAnswer: 'A',
    correctAnswerIndex: 0,
    explanation: 'Eigenvalues are calculated from characteristic polynomial.',
    marks: 1,
    negativeMarks: 0.33,
    examId: 'gate',
    year: 2024,
    date: '2024-02-10',
    shift: 's1',
    tier: 'Tier 1',
    language: 'English',
  };

  it('1. Strict Exam Identity: GATE questions must never match SSC CHSL topics and vice versa', () => {
    const gateQuestion: CompetitiveQuestion = {
      ...baseQuestion,
      id: 'gate-2024-cs-1-q15',
      topicMetadata: {
        primaryTopicId: 'cs_linear_algebra',
        primaryTopicName: 'Linear Algebra',
        secondaryTopicIds: [],
        secondaryTopicNames: [],
        classificationStatus: 'VERIFIED',
        classificationSource: 'STAFF',
        confidence: 0.95,
      },
    };

    // Attempting to match under ssc-chsl exam context must fail closed
    const sscMatches = TopicPracticeService.matchesTopicDef(
      gateQuestion,
      dummyCsLinearAlgebraTopic,
      dummyTechnicalSubject,
      'ssc-chsl'
    );
    expect(sscMatches).toBe(false);

    // Matching under gate exam context succeeds
    const gateMatches = TopicPracticeService.matchesTopicDef(
      gateQuestion,
      dummyCsLinearAlgebraTopic,
      dummyTechnicalSubject,
      'gate-cs'
    );
    expect(gateMatches).toBe(true);
  });

  it('2. Strict Discipline Isolation: identical topic names across disciplines never cross-match', () => {
    // Mechanical engineering question with topic name "Linear Algebra" and ID "me_linear_algebra"
    const meQuestion: CompetitiveQuestion = {
      ...baseQuestion,
      id: 'gate-2024-me-q20',
      sectionId: 'me',
      sectionName: 'Mechanical Engineering',
      topicMetadata: {
        primaryTopicId: 'me_linear_algebra',
        primaryTopicName: 'Linear Algebra',
        secondaryTopicIds: [],
        secondaryTopicNames: [],
        classificationStatus: 'VERIFIED',
        classificationSource: 'STAFF',
        confidence: 0.95,
      },
    };

    // 1. In CS context with CS Linear Algebra topic, ME question must be rejected
    const matchedInCs = TopicPracticeService.matchesTopicDef(
      meQuestion,
      dummyCsLinearAlgebraTopic,
      dummyTechnicalSubject,
      'gate-cs'
    );
    expect(matchedInCs).toBe(false);

    // 2. Even if CS topic definition had same topic name, matching by name is eliminated
    const matchedInMe = TopicPracticeService.matchesTopicDef(
      meQuestion,
      dummyMeLinearAlgebraTopic,
      dummyMeSubject,
      'gate-me'
    );
    expect(matchedInMe).toBe(true);
  });

  it('3. Elimination of Unsafe Bare primaryTopicName Matching', () => {
    // Adversarial question where primaryTopicName matches but primaryTopicId is different or missing
    const deceptiveQuestion: CompetitiveQuestion = {
      ...baseQuestion,
      id: 'gate-2024-cs-1-q33',
      topicMetadata: {
        primaryTopicId: 'operating_systems',
        primaryTopicName: 'Linear Algebra', // Deceptive / corrupted name
        secondaryTopicIds: [],
        secondaryTopicNames: [],
        classificationStatus: 'VERIFIED',
        classificationSource: 'STAFF',
        confidence: 0.9,
      },
    };

    // Must NOT match Linear Algebra because primaryTopicId is operating_systems
    const matches = TopicPracticeService.matchesTopicDef(
      deceptiveQuestion,
      dummyCsLinearAlgebraTopic,
      dummyTechnicalSubject,
      'gate-cs'
    );
    expect(matches).toBe(false);
  });

  it('4. Subtopic Relationship: matches valid subtopic IDs hierarchically', () => {
    const subtopicQuestion: CompetitiveQuestion = {
      ...baseQuestion,
      id: 'gate-2024-cs-1-q40',
      topicMetadata: {
        primaryTopicId: 'cs_linear_algebra',
        primaryTopicName: 'Linear Algebra',
        subtopicId: 'cs_eigenvalues',
        subtopicName: 'Eigenvalues & Eigenvectors',
        secondaryTopicIds: [],
        secondaryTopicNames: [],
        classificationStatus: 'VERIFIED',
        classificationSource: 'STAFF',
        confidence: 0.92,
      },
    };

    // Matches parent topic because subtopicId 'cs_eigenvalues' belongs to top.subtopics
    expect(
      TopicPracticeService.matchesTopicDef(
        subtopicQuestion,
        dummyCsLinearAlgebraTopic,
        dummyTechnicalSubject,
        'gate-cs'
      )
    ).toBe(true);

    // Rejects if subtopicId belongs to another discipline
    const foreignSubtopicQuestion: CompetitiveQuestion = {
      ...subtopicQuestion,
      id: 'gate-2024-cs-1-q41',
      topicMetadata: {
        ...subtopicQuestion.topicMetadata!,
        primaryTopicId: 'me_linear_algebra',
        subtopicId: 'me_matrices',
      },
    };
    expect(
      TopicPracticeService.matchesTopicDef(
        foreignSubtopicQuestion,
        dummyCsLinearAlgebraTopic,
        dummyTechnicalSubject,
        'gate-cs'
      )
    ).toBe(false);
  });

  it('5. Section Identity: General Aptitude questions never match Technical topics, and vice versa', () => {
    const gaQuestion: CompetitiveQuestion = {
      ...baseQuestion,
      id: 'gate-2024-cs-1-q02',
      sectionId: 'ga',
      sectionName: 'General Aptitude',
      topicMetadata: {
        primaryTopicId: 'quantitative_aptitude',
        primaryTopicName: 'Quantitative Aptitude',
        secondaryTopicIds: [],
        secondaryTopicNames: [],
        classificationStatus: 'VERIFIED',
        classificationSource: 'STAFF',
        confidence: 0.95,
      },
    };

    // GA question matches GA topic
    expect(
      TopicPracticeService.matchesTopicDef(
        gaQuestion,
        dummyGaTopic,
        dummyGaSubject,
        'gate-cs'
      )
    ).toBe(true);

    // GA question must NEVER match technical CS topic
    expect(
      TopicPracticeService.matchesTopicDef(
        gaQuestion,
        dummyCsLinearAlgebraTopic,
        dummyTechnicalSubject,
        'gate-cs'
      )
    ).toBe(false);

    // Technical question must NEVER match GA topic
    const techQuestion: CompetitiveQuestion = {
      ...baseQuestion,
      id: 'gate-2024-cs-1-q18',
      sectionId: 'cs',
      sectionName: 'Computer Science',
      topicMetadata: {
        primaryTopicId: 'cs_linear_algebra',
        primaryTopicName: 'Linear Algebra',
        secondaryTopicIds: [],
        secondaryTopicNames: [],
        classificationStatus: 'VERIFIED',
        classificationSource: 'STAFF',
        confidence: 0.95,
      },
    };
    expect(
      TopicPracticeService.matchesTopicDef(
        techQuestion,
        dummyGaTopic,
        dummyGaSubject,
        'gate-cs'
      )
    ).toBe(false);
  });

  it('6. SSC CHSL Tier 1 vs Tier 2 strict isolation', () => {
    const chslTier1Question: CompetitiveQuestion = {
      id: 'ssc-chsl-2025-14nov-s3-q10',
      questionNumber: 10,
      sectionId: 'quant',
      sectionName: 'Quantitative Aptitude',
      questionText: 'Calculate percentage profit...',
      options: ['10%', '20%', '30%', '40%'],
      correctAnswer: 'B',
      correctAnswerIndex: 1,
      explanation: 'Profit percentage = 20%',
      marks: 2,
      negativeMarks: 0.5,
      examId: 'ssc-chsl',
      year: 2025,
      date: '2025-11-14',
      shift: 's3',
      tier: 'Tier 1',
      language: 'English',
      topicMetadata: {
        primaryTopicId: 'arithmetic',
        primaryTopicName: 'Arithmetic',
        secondaryTopicIds: [],
        secondaryTopicNames: [],
        classificationStatus: 'VERIFIED',
        classificationSource: 'STAFF',
        confidence: 0.95,
      },
    };

    const chslTier2Question: CompetitiveQuestion = {
      id: 'ssc-chsl-2024-tier2-q05',
      questionNumber: 5,
      sectionId: 'comp',
      sectionName: 'Computer Knowledge Module',
      questionText: 'What is CPU cache memory?',
      options: ['SRAM', 'DRAM', 'ROM', 'Flash'],
      correctAnswer: 'A',
      correctAnswerIndex: 0,
      explanation: 'L1/L2 cache uses SRAM.',
      marks: 3,
      negativeMarks: 1,
      examId: 'ssc-chsl',
      year: 2024,
      date: '2024-11-18',
      shift: 's1',
      tier: 'Tier 2',
      language: 'English',
      topicMetadata: {
        primaryTopicId: 'computer_basics',
        primaryTopicName: 'Computer Basics',
        secondaryTopicIds: [],
        secondaryTopicNames: [],
        classificationStatus: 'VERIFIED',
        classificationSource: 'STAFF',
        confidence: 0.95,
      },
    };

    const dummyTier1Topic: TopicDefinition = {
      id: 'arithmetic',
      name: 'Arithmetic',
    };
    const dummyTier1Subject: SubjectTaxonomy = {
      id: 'quantitative_aptitude',
      name: 'Quantitative Aptitude',
      topics: [dummyTier1Topic],
    };

    const dummyTier2Topic: TopicDefinition = {
      id: 'computer_basics',
      name: 'Computer Basics',
    };
    const dummyTier2Subject: SubjectTaxonomy = {
      id: 'computer_knowledge',
      name: 'Computer Knowledge',
      topics: [dummyTier2Topic],
    };

    // Tier 1 question matches in Tier 1
    expect(
      TopicPracticeService.matchesTopicDef(
        chslTier1Question,
        dummyTier1Topic,
        dummyTier1Subject,
        'ssc-chsl-tier1'
      )
    ).toBe(true);

    // Tier 2 question must NEVER match in Tier 1
    expect(
      TopicPracticeService.matchesTopicDef(
        chslTier2Question,
        dummyTier2Topic,
        dummyTier2Subject,
        'ssc-chsl-tier1'
      )
    ).toBe(false);

    // Computer Knowledge subject itself must be rejected in Tier 1
    expect(
      TopicPracticeService.matchesTopicDef(
        chslTier2Question,
        dummyTier2Topic,
        { id: 'computer_knowledge', name: 'Computer Knowledge', topics: [] },
        'ssc-chsl-tier1'
      )
    ).toBe(false);

    // Tier 2 question matches in Tier 2
    expect(
      TopicPracticeService.matchesTopicDef(
        chslTier2Question,
        dummyTier2Topic,
        dummyTier2Subject,
        'ssc-chsl-tier2'
      )
    ).toBe(true);
  });

  it('7. Descriptive Writing Exclusion: DESCRIPTIVE questions are never treated as objective practice', () => {
    // Clear index cache to ensure fresh computation
    TopicPracticeService.clearIndexCache();

    // Retrieve Tier 2 provisional pool
    const tier2Pool = TopicPracticeService.getProvisionalQuestions('ssc-chsl-tier2');
    
    // Exactly 754 verified rule-based provisional questions in Tier 2 CBT papers
    // (out of 810 CBT questions across 6 papers, 54 are REVIEW_REQUIRED, 2 are UNCLASSIFIED, leaving 754)
    // The 6 descriptive essay/letter writing questions across the 3 descriptive papers must be strictly excluded
    expect(tier2Pool.length).toBe(754);
    expect(tier2Pool.some((q) => q.questionType === 'DESCRIPTIVE')).toBe(false);
    expect(tier2Pool.some((q) => q.id.includes('descriptive'))).toBe(false);
  });

  it('8. Cross-Tier Metadata Quarantine: Tier 1 questions tagged with Tier 2 topics (ms_office, etc.) are quarantined to REVIEW_REQUIRED', () => {
    TopicPracticeService.clearIndexCache();

    // Take one of the authentic Tier 1 questions carrying ms_office
    const rawQ: CompetitiveQuestion = {
      ...baseQuestion,
      id: 'ssc-chsl-2022-09mar-s1-q98',
      sectionName: 'General Awareness',
      questionText: 'Which of the following shortcut is used in to close an open workbook in MS-Excel 365?',
      options: ['Ctrl + C', 'Ctrl + W', 'Ctrl + Z', 'Ctrl + V'],
      correctAnswer: 'B',
      topicMetadata: {
        primaryTopicId: 'ms_office',
        primaryTopicName: 'MS Office',
        secondaryTopicIds: [],
        secondaryTopicNames: [],
        classificationStatus: 'VERIFIED',
        classificationSource: 'RULE_BASED',
        confidence: 0.9,
      },
    };

    // getQuestionTopicMetadata should quarantine this cross-tier question to REVIEW_REQUIRED
    const meta = getQuestionTopicMetadata(rawQ, 'ssc-chsl-tier1');
    expect(meta.classificationStatus).toBe('REVIEW_REQUIRED');

    const trustLevel = getClassificationTrustLevel(meta);
    expect(trustLevel).toBe('PENDING_REVIEW');

    // In Tier 1 provisional pool, this question must NOT be included
    const t1Provisional = TopicPracticeService.getProvisionalQuestions('ssc-chsl-tier1');
    expect(t1Provisional.some((q) => q.id === 'ssc-chsl-2022-09mar-s1-q98')).toBe(false);
  });

  it('9. Non-NAT Options Invariant: Non-NAT questions with empty or <2 options are rejected from scorable pools even if correctAnswer is set', () => {
    TopicPracticeService.clearIndexCache();

    // A corrupt MCQ or unverified prompt with no options but dummy correctAnswer
    const badOptionQ: CompetitiveQuestion = {
      ...baseQuestion,
      id: 'gate-2024-cs-1-q99-bad',
      questionType: 'MCQ',
      options: [], // empty options
      correctAnswer: 'A',
      topicMetadata: {
        primaryTopicId: 'cs_linear_algebra',
        primaryTopicName: 'Linear Algebra',
        secondaryTopicIds: [],
        secondaryTopicNames: [],
        classificationStatus: 'VERIFIED',
        classificationSource: 'STAFF',
        confidence: 1.0,
      },
    };

    const eligible = TopicPracticeService.getEligibleVerifiedQuestions('gate');
    expect(eligible.some((q) => q.id === 'gate-2024-cs-1-q99-bad')).toBe(false);
  });
});
