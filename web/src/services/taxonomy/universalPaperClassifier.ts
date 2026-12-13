/**
 * MOCK.AI — Universal Paper & Question Topic Classification Engine
 *
 * Implements Phase 3 & Phase 4 Universal Classification & Future Paper Ingestion:
 * 1. Exam & Paper Identity Resolution
 * 2. Section & Subject Structural Mapping
 * 3. Canonical Concept Matching via Keywords, Aliases & Normalized Text
 * 4. Novel Concept Detection & Proposal Generation for Staff Review
 * 5. Strict Trust Boundary Enforcement (Never promotes provisional to verified)
 * 6. High-Fidelity Math, Diagram & Asset Preservation
 */

import {
  QuestionTopicMetadata,
  TopicClassificationStatus,
  TopicClassificationSource,
  CompetitiveQuestion,
  ExamPaper,
} from '../../types';
import {
  getExamTaxonomy,
  findSubjectTaxonomy,
  ExamTaxonomy,
  SubjectTaxonomy,
  TopicDefinition,
} from './topicTaxonomy';
import {
  TopicClassificationStore,
} from './topicClassificationStore';
import {
  UNCATEGORIZED_TOPIC_ID,
  UNCATEGORIZED_TOPIC_NAME,
  extractQuestionStem,
  getQuestionSearchableText,
} from './topicClassifier';

export interface ProposedTopicCandidate {
  proposedId: string;
  suggestedName: string;
  examId: string;
  sectionName: string;
  questionId: string;
  triggerPhrases: string[];
  sampleStemSnippet: string;
  confidence: number;
}

export interface PaperClassificationResult {
  paperId: string;
  examId: string;
  totalQuestions: number;
  verifiedCount: number;
  provisionalCount: number;
  reviewRequiredCount: number;
  unclassifiedCount: number;
  proposedNewTopics: ProposedTopicCandidate[];
  updatedQuestions: CompetitiveQuestion[];
}

/**
 * Normalizes text for canonical keyword matching.
 */
function normalizeForMatching(text: string): string {
  return text
    .toLowerCase()
    .replace(/\\[a-zA-Z]+(\{[^}]*\})?/g, ' ') // Strip LaTeX commands
    .replace(/\$[^$]*\$/g, ' ') // Strip inline math symbols
    .replace(/[^a-z0-9\s]/g, ' ') // Normalize punctuation
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Derives the canonical examId from a paper or question identifier.
 */
export function resolveExamId(paperOrQuestionId: string, explicitExamId?: string): string {
  const normalizeAlias = (val: string): string => {
    const lower = val.trim().toLowerCase();
    if (lower === 'ts-ecet' || lower.startsWith('ts-ecet-')) return lower.replace(/^ts-ecet/, 'tg-ecet');
    if (lower === 'ts-eapcet' || lower.startsWith('ts-eapcet-')) return lower.replace(/^ts-eapcet/, 'tg-eapcet');
    if (lower === 'ts-eamcet' || lower.startsWith('ts-eamcet-') || lower === 'tg-eamcet' || lower.startsWith('tg-eamcet-')) {
      return lower.replace(/^(?:ts|tg)-eamcet/, 'tg-eapcet');
    }
    if (lower === 'ap-eamcet' || lower.startsWith('ap-eamcet-')) return lower.replace(/^ap-eamcet/, 'ap-eapcet');
    return lower;
  };

  if (explicitExamId && explicitExamId.trim().length > 0) {
    return normalizeAlias(explicitExamId);
  }
  const id = paperOrQuestionId.toLowerCase();
  if (id.startsWith('gate-')) {
    if (id.includes('-da') || id.includes('da-')) return 'gate-da';
    return 'gate';
  }
  if (id.startsWith('ap-ecet-')) return 'ap-ecet';
  if (id.startsWith('tg-ecet-') || id.startsWith('ts-ecet-')) return 'tg-ecet';
  if (id.startsWith('ecet-')) return 'ecet';
  if (id.startsWith('ap-eapcet-') || id.startsWith('ap-eamcet-')) return 'ap-eapcet';
  if (id.startsWith('tg-eapcet-') || id.startsWith('ts-eapcet-') || id.startsWith('tg-eamcet-') || id.startsWith('ts-eamcet-')) return 'tg-eapcet';
  if (id.startsWith('eapcet-') || id.startsWith('eamcet-')) return 'eapcet';
  if (id.startsWith('ssc-chsl-') || id.startsWith('chsl-')) return 'ssc-chsl';
  if (id.startsWith('ssc-cgl-') || id.startsWith('cgl-')) return 'ssc-cgl';
  if (id.startsWith('ssc-mts-') || id.startsWith('mts-')) return 'ssc-mts';
  if (id.startsWith('rrb-ntpc-') || id.startsWith('ntpc-')) return 'rrb-ntpc';
  if (id.startsWith('upsc-cse-') || id.startsWith('upsc-')) return 'upsc-cse';
  if (id.startsWith('banking-')) return 'banking-po';
  if (id.startsWith('cgpdtm-')) return 'cgpdtm';
  return 'unknown';
}

/**
 * Universal Question Classifier: Evaluates a question against the canonical taxonomy.
 */
export function classifyUniversalQuestion(
  question: CompetitiveQuestion,
  explicitExamId?: string,
  explicitSectionId?: string
): {
  metadata: QuestionTopicMetadata;
  proposedTopic?: ProposedTopicCandidate;
} {
  // 1. Authoritative Staff Override precedence (even for diagram/OCR-blank stems)
  if (question.id) {
    const override = TopicClassificationStore.getOverride(question.id);
    if (override) {
      return { metadata: override };
    }
  }

  // 2. Invariant: Empty or whitespace-only stem fails closed immediately for automated matching
  const stem = extractQuestionStem(question);
  if (stem.length === 0) {
    return {
      metadata: {
        primaryTopicId: UNCATEGORIZED_TOPIC_ID,
        primaryTopicName: UNCATEGORIZED_TOPIC_NAME,
        secondaryTopicIds: [],
        secondaryTopicNames: [],
        classificationStatus: 'UNCLASSIFIED',
        classificationSource: 'RULE_BASED',
        confidence: 0,
      },
    };
  }

  // 3. Official Verified Ingestion Metadata preservation
  if (
    question.topicMetadata &&
    question.topicMetadata.classificationStatus === 'VERIFIED' &&
    (question.topicMetadata.classificationSource === 'OFFICIAL' ||
      question.topicMetadata.classificationSource === 'STAFF') &&
    question.topicMetadata.primaryTopicId &&
    question.topicMetadata.primaryTopicId !== UNCATEGORIZED_TOPIC_ID
  ) {
    return { metadata: question.topicMetadata };
  }

  // 4. Resolve Exam and Section Taxonomy
  const examId = resolveExamId(question.id || question.examId || '', explicitExamId);
  const examTaxonomy = getExamTaxonomy(examId);
  const sectionName = explicitSectionId || question.sectionName || question.sectionId || '';

  if (!examTaxonomy || !sectionName) {
    return {
      metadata: {
        primaryTopicId: UNCATEGORIZED_TOPIC_ID,
        primaryTopicName: UNCATEGORIZED_TOPIC_NAME,
        secondaryTopicIds: [],
        secondaryTopicNames: [],
        classificationStatus: 'REVIEW_REQUIRED',
        classificationSource: 'RULE_BASED',
        confidence: 0.2,
      },
    };
  }

  const subject = findSubjectTaxonomy(examTaxonomy, sectionName);
  const candidateTopics = subject ? [...subject.topics] : [];

  // If engineering exam subject is not general aptitude, also consider Engineering Mathematics
  if (examTaxonomy.examId.toLowerCase().startsWith('gate') && subject?.id !== 'general_aptitude') {
    const mathSubj = examTaxonomy.subjects.find((s) => s.id === 'engineering_mathematics');
    if (mathSubj && mathSubj.id !== subject?.id) {
      candidateTopics.push(...mathSubj.topics);
    }
  }

  const searchableText = getQuestionSearchableText(question);
  const normText = normalizeForMatching(searchableText);

  // 5. Multi-tier Matching Engine
  interface ScoredTopicMatch {
    topic: TopicDefinition;
    score: number;
    subtopicId?: string;
    subtopicName?: string;
    evidence: string[];
  }

  const matches: ScoredTopicMatch[] = [];

  for (const top of candidateTopics) {
    let score = 0;
    const evidence: string[] = [];
    let bestSub: { id: string; name: string; score: number } | null = null;

    // A. Pattern checks
    if (top.patterns) {
      for (const p of top.patterns) {
        if (p.test(searchableText)) {
          score += 10;
          evidence.push(`pattern:${p.source.slice(0, 30)}`);
        }
      }
    }

    // B. Keyword & Alias checks
    const allKeywords = [...(top.keywords || []), ...(top.aliases || [])];
    for (const kw of allKeywords) {
      const normKw = normalizeForMatching(kw);
      if (normKw.length >= 3 && normText.includes(normKw)) {
        score += normKw.includes(' ') ? 6 : 4;
        evidence.push(`kw:${kw}`);
      }
    }

    // C. Subtopic checks
    if (top.subtopics) {
      for (const sub of top.subtopics) {
        let subScore = 0;
        if (sub.patterns) {
          for (const p of sub.patterns) {
            if (p.test(searchableText)) {
              score += 8;
              subScore += 8;
              evidence.push(`subpattern:${p.source.slice(0, 30)}`);
            }
          }
        }
        if (sub.keywords) {
          for (const kw of sub.keywords) {
            const normKw = normalizeForMatching(kw);
            if (normKw.length >= 3 && normText.includes(normKw)) {
              score += 4;
              subScore += 4;
              evidence.push(`subkw:${kw}`);
            }
          }
        }
        if (subScore > 0 && (!bestSub || subScore > bestSub.score)) {
          bestSub = { id: sub.id, name: sub.name, score: subScore };
        }
      }
    }

    if (score >= 4) {
      matches.push({
        topic: top,
        score,
        subtopicId: bestSub?.id,
        subtopicName: bestSub?.name,
        evidence,
      });
    }
  }

  matches.sort((a, b) => b.score - a.score);

  if (matches.length > 0 && matches[0].score >= 5) {
    const best = matches[0];
    const secondaries = matches.slice(1).filter((m) => m.score >= 5 && m.topic.id !== best.topic.id);
    const confidence = Math.min(
      0.98,
      Number(
        (best.score >= 10
          ? 0.85 + Math.min(0.13, (best.score - 10) * 0.01)
          : 0.65 + (best.score - 5) * 0.03
        ).toFixed(2)
      )
    );

    const isTieOrClose = secondaries.length > 0 && Math.abs(best.score - secondaries[0].score) <= 2;
    const status: TopicClassificationStatus = isTieOrClose
      ? 'REVIEW_REQUIRED'
      : confidence >= 0.80
      ? 'VERIFIED'
      : 'REVIEW_REQUIRED';

    return {
      metadata: {
        primaryTopicId: best.topic.id,
        primaryTopicName: best.topic.name,
        secondaryTopicIds: secondaries.map((s) => s.topic.id),
        secondaryTopicNames: secondaries.map((s) => s.topic.name),
        subtopicId: best.subtopicId || null,
        subtopicName: best.subtopicName || null,
        classificationStatus: status,
        classificationSource: 'RULE_BASED' as TopicClassificationSource,
        confidence,
      },
    };
  }

  // 6. Novel concept candidate detection (propose for staff review)
  const words = normText.split(' ').filter((w) => w.length >= 4);
  const potentialTrigger = words.slice(0, 4).join(' ');

  const proposedTopic: ProposedTopicCandidate = {
    proposedId: `proposed_${sectionName.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${Date.now()}`,
    suggestedName: `Unmapped Concept in ${sectionName}`,
    examId,
    sectionName,
    questionId: question.id || '',
    triggerPhrases: [potentialTrigger],
    sampleStemSnippet: stem.slice(0, 100),
    confidence: 0.3,
  };

  return {
    metadata: {
      primaryTopicId: UNCATEGORIZED_TOPIC_ID,
      primaryTopicName: UNCATEGORIZED_TOPIC_NAME,
      secondaryTopicIds: [],
      secondaryTopicNames: [],
      classificationStatus: 'REVIEW_REQUIRED',
      classificationSource: 'RULE_BASED',
      confidence: 0.3,
    },
    proposedTopic,
  };
}

/**
 * Batch classifies an entire exam paper.
 */
export function classifyExamPaper(
  paper: ExamPaper,
  options: { forceReclassify?: boolean } = {}
): PaperClassificationResult {
  const examId = resolveExamId(paper.id, paper.examId);
  const updatedQuestions: CompetitiveQuestion[] = [];
  const proposedTopics: ProposedTopicCandidate[] = [];

  let verifiedCount = 0;
  let provisionalCount = 0;
  let reviewRequiredCount = 0;
  let unclassifiedCount = 0;

  for (const q of paper.questions) {
    const existing = q.topicMetadata;
    const alreadyVerified =
      existing &&
      existing.classificationStatus === 'VERIFIED' &&
      (existing.classificationSource === 'STAFF' || existing.classificationSource === 'OFFICIAL') &&
      existing.primaryTopicId &&
      existing.primaryTopicId !== UNCATEGORIZED_TOPIC_ID;

    if (alreadyVerified && !options.forceReclassify) {
      verifiedCount++;
      updatedQuestions.push(q);
      continue;
    }

    const { metadata, proposedTopic } = classifyUniversalQuestion(q, examId, q.sectionName || q.sectionId);

    const updatedQ: CompetitiveQuestion = {
      ...q,
      topic: metadata.primaryTopicName || UNCATEGORIZED_TOPIC_NAME,
      topicMetadata: metadata,
      subtopic: metadata.subtopicName || undefined,
    };

    if (metadata.classificationStatus === 'VERIFIED') {
      if (metadata.classificationSource === 'STAFF' || metadata.classificationSource === 'OFFICIAL') {
        verifiedCount++;
      } else {
        provisionalCount++;
      }
    } else if (
      metadata.classificationStatus === 'REVIEW_REQUIRED' ||
      metadata.classificationStatus === 'PENDING_REVIEW'
    ) {
      reviewRequiredCount++;
      if (proposedTopic) proposedTopics.push(proposedTopic);
    } else {
      unclassifiedCount++;
    }

    updatedQuestions.push(updatedQ);
  }

  return {
    paperId: paper.id,
    examId,
    totalQuestions: paper.questions.length,
    verifiedCount,
    provisionalCount,
    reviewRequiredCount,
    unclassifiedCount,
    proposedNewTopics: proposedTopics,
    updatedQuestions,
  };
}
