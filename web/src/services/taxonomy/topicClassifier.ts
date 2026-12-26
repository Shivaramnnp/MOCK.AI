/**
 * Deterministic Topic Classifier & Progress Evaluation Engine
 *
 * Implements deterministic pattern and keyword-based topic classification
 * matching exam syllabi, handling primary and secondary topics, preserving
 * unclassified questions under 'Uncategorized', and calculating attempt progress
 * WITHOUT inspecting answer keys or calculating scores during active exams.
 */

import {
  QuestionTopicMetadata,
  TopicClassificationStatus,
  TopicClassificationSource,
} from '../../types';
import {
  getExamTaxonomy,
  resolveCandidateTopicsForSection,
  SubjectTaxonomy,
  TopicDefinition,
} from './topicTaxonomy';
import { TopicClassificationStore } from './topicClassificationStore';
import gateDaMappingRegistryJson from '../../data/topics/gate-da-mapping-registry.json';

export interface GateDaRegistryMapping {
  questionId: string;
  paperId: string;
  questionNumber: number;
  existingModule: string;
  proposedLeafTopicId: string;
  proposedLeafTopicName: string;
  parentSubjectId: string;
  parentSubjectName: string;
  sectionId: string;
  sectionName: string;
  evidence: string;
  confidence: number;
  reviewDecision: string;
  reviewStatus: string;
  secondaryTopics: string[];
  mappingProvenance: string;
  mappingVersion: string;
}

export const GATE_DA_REGISTRY_MAP = new Map<string, GateDaRegistryMapping>();
if (gateDaMappingRegistryJson && Array.isArray((gateDaMappingRegistryJson as any).mappings)) {
  for (const m of (gateDaMappingRegistryJson as any).mappings) {
    if (m.questionId) {
      GATE_DA_REGISTRY_MAP.set(m.questionId.toLowerCase(), m);
    }
  }
}

export interface TopicProgressSummary {
  topicId: string;
  topicName: string;
  totalQuestions: number;
  attemptedQuestions: number;
  unattemptedQuestions: number;
  reviewQuestions: number;
  questionIndices: number[]; // 0-based indices in paper questions array
  questionNumbers: number[]; // 1-based question numbers
  classificationStatus: TopicClassificationStatus;
}

export const UNCATEGORIZED_TOPIC_ID = 'uncategorized';
export const UNCATEGORIZED_TOPIC_NAME = 'Uncategorized';

export type QuestionInput = {
  id?: string;
  questionText?: string;
  sectionId?: string;
  sectionName?: string;
  topic?: string | QuestionTopicMetadata;
  topicMetadata?: QuestionTopicMetadata;
  diagramUrl?: string | null;
  diagramUrls?: string[];
  diagramOcrText?: string;
  contentBlocks?: any[];
  questionNumber?: number;
  [key: string]: any;
};

/**
 * Extracts the effective non-empty question stem from questionText, stem, or prompt aliases
 * (or authenticated visual-stem OCR text when an official stem diagram is attached).
 * Returns empty string if all stem sources are absent, empty, or whitespace-only.
 */
export function extractQuestionStem(question: QuestionInput): string {
  if (typeof question.questionText === 'string' && question.questionText.trim().length > 0) {
    return question.questionText.trim();
  }
  if (typeof question.stem === 'string' && question.stem.trim().length > 0) {
    return question.stem.trim();
  }
  if (typeof question.prompt === 'string' && question.prompt.trim().length > 0) {
    return question.prompt.trim();
  }
  const hasDiagramAsset = Boolean(
    (typeof question.diagramUrl === 'string' && question.diagramUrl.trim().length > 0) ||
      (Array.isArray(question.diagramUrls) && question.diagramUrls.some((u) => typeof u === 'string' && u.trim().length > 0))
  );
  if (hasDiagramAsset && typeof question.diagramOcrText === 'string' && question.diagramOcrText.trim().length > 0) {
    return question.diagramOcrText.trim();
  }
  return '';
}

/**
 * Extracts plain text from a question (stem, prompt, options, richOptions, content blocks, and diagram cues).
 */
export function getQuestionSearchableText(question: QuestionInput): string {
  // Guard: if the stem is empty or whitespace-only, options must not independently
  // construct searchable text for topic classification.
  const effectiveStem = extractQuestionStem(question);
  if (effectiveStem.length === 0) {
    return '';
  }

  const parts: string[] = [];
  if (typeof question.questionText === 'string' && question.questionText.trim().length > 0) {
    parts.push(question.questionText);
  }
  if (typeof question.stem === 'string' && question.stem.trim().length > 0) {
    parts.push(question.stem);
  }
  if (typeof question.prompt === 'string' && question.prompt.trim().length > 0) {
    parts.push(question.prompt);
  }
  if (
    typeof question.diagramOcrText === 'string' &&
    question.diagramOcrText.trim().length > 0 &&
    Boolean(
      (typeof question.diagramUrl === 'string' && question.diagramUrl.trim().length > 0) ||
        (Array.isArray(question.diagramUrls) && question.diagramUrls.some((u) => typeof u === 'string' && u.trim().length > 0))
    )
  ) {
    parts.push(question.diagramOcrText);
  }

  // Include standard options
  if (question.options && Array.isArray(question.options)) {
    for (const opt of question.options) {
      if (typeof opt === 'string') {
        parts.push(opt);
      } else if (opt && typeof opt === 'object' && (opt as any).text) {
        parts.push((opt as any).text);
      }
    }
  }

  // Include richOptions
  if (question.richOptions && Array.isArray(question.richOptions)) {
    for (const ro of question.richOptions) {
      if (ro && typeof ro === 'object') {
        if (ro.text) parts.push(ro.text);
        if (ro.altText) parts.push(ro.altText);
        if (ro.ocrText) parts.push(ro.ocrText);
      }
    }
  }

  // Include content blocks (text, latex math, ocrText, altText, caption)
  if (question.contentBlocks && Array.isArray(question.contentBlocks)) {
    for (const block of question.contentBlocks) {
      if (block.content) parts.push(block.content);
      if (block.latex) parts.push(block.latex);
      if (block.ocrText) parts.push(block.ocrText);
      if (block.altText) parts.push(block.altText);
      if (block.caption) parts.push(block.caption);
    }
  }

  // Include diagram cues
  if (question.diagramUrl && typeof question.diagramUrl === 'string') {
    parts.push(question.diagramUrl);
  }

  return parts
    .join(' ')
    .replace(/<\/?(?:u|b|i|strong|em|code|mark|span)(?:\s+[^>]*)?>/gi, ' ')
    .replace(/(?:^|(?<=\s))_{3,}(?=\s|[.,;?!:]|$)/g, ' blanktoken ')
    .replace(/_+/g, ' ')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\uFB01/g, 'fi')
    .replace(/\uFB02/g, 'fl')
    .replace(/\uFB00/g, 'ff')
    .replace(/\uFB03/g, 'ffi')
    .replace(/\uFB04/g, 'ffl')
    .trim();
}

/**
 * Determines whether an existing object is already a QuestionTopicMetadata structure.
 */
function isTopicMetadataObject(obj: unknown): obj is QuestionTopicMetadata {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'primaryTopicId' in obj &&
    'classificationStatus' in obj
  );
}

/**
 * Resolves or classifies the topic metadata for a single question.
 * Strictly avoids inventing classifications when no high-confidence match is found.
 */
const compiledKeywordRegexCache = new WeakMap<object, Array<{ kw: string; regex: RegExp }>>();
const baseClassificationCache = new WeakMap<object, Map<string, QuestionTopicMetadata>>();

function getCompiledKeywordRegexes(
  owner: { keywords?: string[] }
): Array<{ kw: string; regex: RegExp }> {
  const cached = compiledKeywordRegexCache.get(owner);
  if (cached) return cached;
  const compiled = (owner.keywords || []).map((kw) => ({
    kw,
    regex: new RegExp(`\\b${escapeRegExp(kw)}\\b`, 'i'),
  }));
  compiledKeywordRegexCache.set(owner, compiled);
  return compiled;
}

export function getQuestionTopicMetadata(
  question: QuestionInput,
  examId?: string,
  sectionIdentifier?: string
): QuestionTopicMetadata {
  // 0a. Check persisted staff override first (authoritative staff decisions take precedence,
  // including manual classifications on diagram-only or OCR-blank UNCLASSIFIED questions)
  if (question.id) {
    const staffOverride = TopicClassificationStore.getOverride(question.id);
    if (staffOverride) {
      return staffOverride;
    }
  }

  // Fast WeakMap cache for static base classification (keyed on question object, so live staff overrides above always win and GC cleans up automatically)
  const cacheKey = `${examId || ''}|${sectionIdentifier || question.sectionName || question.sectionId || ''}`;
  let perQuestionCache = baseClassificationCache.get(question);
  if (perQuestionCache) {
    const hit = perQuestionCache.get(cacheKey);
    if (hit) return hit;
  }

  const result = computeBaseQuestionTopicMetadata(question, examId, sectionIdentifier);
  if (!perQuestionCache) {
    perQuestionCache = new Map<string, QuestionTopicMetadata>();
    baseClassificationCache.set(question, perQuestionCache);
  }
  perQuestionCache.set(cacheKey, result);
  return result;
}

function computeBaseQuestionTopicMetadata(
  question: QuestionInput,
  examId?: string,
  sectionIdentifier?: string
): QuestionTopicMetadata {

  // 0b. Empty or whitespace-only stem safety invariant:
  // If effective stem (from questionText, stem, or prompt) is empty or whitespace-only
  // and no authoritative staff override exists, return canonical UNCLASSIFIED/UNCATEGORIZED with confidence 0.
  // Options must not independently trigger automated topic classification.
  const effectiveStem = extractQuestionStem(question);
  if (effectiveStem.length === 0) {
    return {
      primaryTopicId: UNCATEGORIZED_TOPIC_ID,
      primaryTopicName: UNCATEGORIZED_TOPIC_NAME,
      secondaryTopicIds: [],
      secondaryTopicNames: [],
      classificationStatus: 'UNCLASSIFIED',
      classificationSource: 'RULE_BASED',
      confidence: 0,
    };
  }

  // 0c. GATE DA Fine-Grained Topic Registry Overlay (Phase 10E):
  // When examId is 'gate-da', map authentic GATE DA questions directly to their
  // official 196 fine-grained syllabus topics without modifying source exam files.
  const normExamId = (examId || '').toLowerCase();
  if (normExamId === 'gate-da' && question.id) {
    const qIdKey = question.id.toLowerCase();
    const regEntry = GATE_DA_REGISTRY_MAP.get(qIdKey);
    if (regEntry) {
      const isAccepted = regEntry.reviewStatus === 'ACCEPTED_PROVISIONAL';
      return {
        primaryTopicId: regEntry.proposedLeafTopicId,
        primaryTopicName: regEntry.proposedLeafTopicName,
        secondaryTopicIds: regEntry.secondaryTopics || [],
        secondaryTopicNames: [],
        classificationStatus: isAccepted ? 'PROVISIONAL_RULE' : 'REVIEW_REQUIRED',
        classificationSource: 'RULE_BASED',
        confidence: regEntry.confidence,
      };
    }
  }

  // 1. Check existing topicMetadata on the question (fail closed if status/source invalid)
  const VALID_STATUSES = new Set([
    'VERIFIED',
    'STAFF_CLASSIFIED',
    'PENDING_REVIEW',
    'REVIEW_REQUIRED',
    'UNCLASSIFIED',
    'UNCATEGORIZED',
    'REJECTED',
    'PROVISIONAL_RULE',
  ]);
  const VALID_SOURCES = new Set(['OFFICIAL', 'STAFF', 'MANUAL_STAFF', 'RULE_BASED', 'AI_ASSISTED', 'MANUAL']);

  if (question.topicMetadata && isTopicMetadataObject(question.topicMetadata)) {
    const statusValid = VALID_STATUSES.has(question.topicMetadata.classificationStatus);
    const sourceValid =
      typeof question.topicMetadata.classificationSource === 'string' &&
      VALID_SOURCES.has(question.topicMetadata.classificationSource);

    if (!statusValid || !sourceValid) {
      return {
        primaryTopicId: UNCATEGORIZED_TOPIC_ID,
        primaryTopicName: UNCATEGORIZED_TOPIC_NAME,
        secondaryTopicIds: [],
        secondaryTopicNames: [],
        classificationStatus: 'REVIEW_REQUIRED',
        classificationSource: 'RULE_BASED',
        confidence: 0,
      };
    }

    // Tier 1 vs Tier 2 isolation invariant:
    // If a question is from an SSC CHSL Tier 1 paper, it cannot be classified under Tier 2-only topics.
    // Such records indicate a cross-tier classification defect and must be quarantined for staff review.
    const qIdLower = (question.id || '').toLowerCase();
    const isSscTier1 =
      (qIdLower.startsWith('ssc-chsl-') || examId === 'ssc-chsl-tier1') &&
      !qIdLower.includes('tier2') &&
      !qIdLower.includes('tier-2');

    const SSC_TIER2_ONLY_TOPICS = new Set([
      'computer_basics',
      'operating_systems',
      'ms_office',
      'networking_internet',
      'cybersecurity',
      'essay_writing',
      'letter_application_writing',
    ]);

    if (
      isSscTier1 &&
      question.topicMetadata.primaryTopicId &&
      SSC_TIER2_ONLY_TOPICS.has(question.topicMetadata.primaryTopicId.toLowerCase())
    ) {
      return {
        ...question.topicMetadata,
        classificationStatus: 'REVIEW_REQUIRED',
      };
    }

    if (
      question.topicMetadata.primaryTopicId !== UNCATEGORIZED_TOPIC_ID ||
      question.topicMetadata.classificationStatus === 'REJECTED' ||
      question.topicMetadata.classificationStatus === 'PENDING_REVIEW' ||
      question.topicMetadata.classificationStatus === 'REVIEW_REQUIRED'
    ) {
      return question.topicMetadata;
    }
  }

  // 2. Check question.topic if it is already a structured metadata object (fail closed if invalid)
  if (
    isTopicMetadataObject(question.topic) &&
    question.topic.primaryTopicId !== UNCATEGORIZED_TOPIC_ID
  ) {
    if (
      !VALID_STATUSES.has(question.topic.classificationStatus) ||
      !VALID_SOURCES.has(question.topic.classificationSource)
    ) {
      return {
        primaryTopicId: UNCATEGORIZED_TOPIC_ID,
        primaryTopicName: UNCATEGORIZED_TOPIC_NAME,
        secondaryTopicIds: [],
        secondaryTopicNames: [],
        classificationStatus: 'REVIEW_REQUIRED',
        classificationSource: 'RULE_BASED',
        confidence: 0,
      };
    }
    return question.topic;
  }

  // 3. A bare string question.topic is NEVER proof of human verification.
  // Always route through REVIEW_REQUIRED (RULE_BASED) so canonical strings cannot masquerade as verified.
  if (
    typeof question.topic === 'string' &&
    question.topic.trim().length > 0 &&
    question.topic.trim().toLowerCase() !== UNCATEGORIZED_TOPIC_ID &&
    question.topic.trim().toLowerCase() !== UNCATEGORIZED_TOPIC_NAME.toLowerCase()
  ) {
    const rawTopic = question.topic.trim();
    const id = rawTopic.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const targetExam = examId || question.examId;
    const tax = targetExam ? getExamTaxonomy(targetExam) : null;
    let isCanonicalTopic = false;
    if (tax) {
      isCanonicalTopic = tax.subjects.some((subj) =>
        subj.topics.some(
          (t) =>
            t.id.toLowerCase() === id ||
            t.name.toLowerCase() === rawTopic.toLowerCase() ||
            t.subtopics?.some(
              (s) => s.id.toLowerCase() === id || s.name.toLowerCase() === rawTopic.toLowerCase()
            )
        )
      );
    }
    return {
      primaryTopicId: isCanonicalTopic ? id : UNCATEGORIZED_TOPIC_ID,
      primaryTopicName: isCanonicalTopic ? rawTopic : UNCATEGORIZED_TOPIC_NAME,
      secondaryTopicIds: [],
      secondaryTopicNames: [],
      classificationStatus: 'REVIEW_REQUIRED',
      classificationSource: 'RULE_BASED',
      confidence: isCanonicalTopic ? 0.65 : 0.4,
    };
  }

  // 4. Deterministic syllabus matching
  let targetExamId = examId || question.examId;
  if (!targetExamId && question.id) {
    const qLower = question.id.toLowerCase();
    if (qLower.startsWith('gate-')) targetExamId = 'gate';
    else if (qLower.startsWith('ap-ecet-')) targetExamId = 'ap-ecet';
    else if (qLower.startsWith('tg-ecet-') || qLower.startsWith('ts-ecet-')) targetExamId = 'tg-ecet';
    else if (qLower.startsWith('ecet-')) targetExamId = 'ecet';
    else if (qLower.startsWith('ap-eapcet-') || qLower.startsWith('ap-eamcet-')) targetExamId = 'ap-eapcet';
    else if (qLower.startsWith('tg-eapcet-') || qLower.startsWith('ts-eapcet-') || qLower.startsWith('tg-eamcet-') || qLower.startsWith('ts-eamcet-')) targetExamId = 'tg-eapcet';
    else if (qLower.startsWith('eapcet-') || qLower.startsWith('eamcet-')) targetExamId = 'eapcet';
    else if (qLower.startsWith('ssc-chsl-') || qLower.startsWith('chsl-')) targetExamId = 'ssc-chsl';
    else if (qLower.startsWith('ssc-cgl-') || qLower.startsWith('cgl-')) targetExamId = 'ssc-cgl';
    else if (qLower.startsWith('ssc-mts-') || qLower.startsWith('mts-')) targetExamId = 'ssc-mts';
    else if (qLower.startsWith('rrb-ntpc-') || qLower.startsWith('ntpc-')) targetExamId = 'rrb-ntpc';
    else if (qLower.startsWith('upsc-cse-') || qLower.startsWith('upsc-')) targetExamId = 'upsc-cse';
    else if (qLower.startsWith('banking-')) targetExamId = 'banking-po';
    else if (qLower.startsWith('cgpdtm-')) targetExamId = 'cgpdtm';
  }
  if (!targetExamId) {
    targetExamId = 'ssc-chsl';
  }
  const examTaxonomy = getExamTaxonomy(targetExamId);

  const sectionName = sectionIdentifier || question.sectionName || question.sectionId || '';

  if (examTaxonomy && sectionName) {
    const { subject, candidateTopics } = resolveCandidateTopicsForSection(examTaxonomy, sectionName);
    if (candidateTopics.length > 0) {
      const matchResult = matchQuestionToTopics(question, candidateTopics, subject?.id);
      if (matchResult) {
        return matchResult;
      }
    }
  }

  // 5. Fallback: Unclassified / Uncategorized
  return {
    primaryTopicId: UNCATEGORIZED_TOPIC_ID,
    primaryTopicName: UNCATEGORIZED_TOPIC_NAME,
    secondaryTopicIds: [],
    secondaryTopicNames: [],
    classificationStatus: 'UNCLASSIFIED',
    classificationSource: 'RULE_BASED',
    confidence: 0,
  };
}

/**
 * Matches question content against candidate topics using deterministic patterns and keywords.
 */
function matchQuestionToTopics(
  question: QuestionInput,
  topics: TopicDefinition[],
  subjectId?: string
): QuestionTopicMetadata | null {
  const text = getQuestionSearchableText(question);
  if (!text || text.trim().length === 0) return null;

  interface ScoredTopic {
    topic: TopicDefinition;
    score: number;
    bestSubtopic?: { id: string; name: string };
    matchEvidence: string[];
  }

  const scored: ScoredTopic[] = [];

  for (const topic of topics) {
    let score = 0;
    const evidence: string[] = [];
    let topSubtopic: { id: string; name: string; score: number } | null = null;

    // Check regex patterns (high precision)
    if (topic.patterns) {
      for (const pattern of topic.patterns) {
        if (pattern.test(text)) {
          score += 10;
          evidence.push(`pattern:${pattern.source.slice(0, 30)}`);
        }
      }
    }

    // Check keywords (medium precision, precompiled regexes cached per topic)
    if (topic.keywords && topic.keywords.length > 0) {
      for (const { kw, regex } of getCompiledKeywordRegexes(topic)) {
        if (regex.test(text)) {
          score += 4;
          evidence.push(`kw:${kw}`);
        }
      }
    }

    // Check subtopics
    if (topic.subtopics) {
      for (const sub of topic.subtopics) {
        let subScore = 0;
        if (sub.patterns) {
          for (const pattern of sub.patterns) {
            if (pattern.test(text)) {
              score += 8;
              subScore += 8;
              evidence.push(`subpattern:${pattern.source.slice(0, 30)}`);
            }
          }
        }
        if (sub.keywords && sub.keywords.length > 0) {
          for (const { kw, regex } of getCompiledKeywordRegexes(sub)) {
            if (regex.test(text)) {
              score += 3;
              subScore += 3;
              evidence.push(`subkw:${kw}`);
            }
          }
        }
        if (subScore > 0 && (!topSubtopic || subScore > topSubtopic.score)) {
          topSubtopic = { id: sub.id, name: sub.name, score: subScore };
        }
      }
    }

    if (score >= 4) {
      scored.push({
        topic,
        score,
        bestSubtopic: topSubtopic ? { id: topSubtopic.id, name: topSubtopic.name } : undefined,
        matchEvidence: evidence,
      });
    }
  }

  if (scored.length === 0) {
    return null;
  }

  // Sort descending by match score
  scored.sort((a, b) => b.score - a.score);

  const best = scored[0];
  // Strictly require minimum score threshold of 5 (e.g. 1 pattern or 2+ keywords)
  // to avoid false classifications from an isolated weak keyword match.
  if (best.score < 5) {
    return null;
  }

  const secondaries = scored.slice(1).filter((s) => s.score >= 5 && s.topic.id !== best.topic.id);

  // Confidence calculation grounded in evidence weight
  const confidence = Math.min(
    0.98,
    Math.max(
      0.60,
      best.score >= 10
        ? 0.85 + Math.min(0.13, (best.score - 10) * 0.01)
        : 0.65 + (best.score - 5) * 0.03
    )
  );

  // Any close tie between top two distinct topics is ambiguous and must remain in staff review
  const isTieOrClose =
    secondaries.length > 0 && Math.abs(best.score - secondaries[0].score) <= 2;

  return {
    primaryTopicId: best.topic.id,
    primaryTopicName: best.topic.name,
    secondaryTopicIds: secondaries.map((s) => s.topic.id),
    secondaryTopicNames: secondaries.map((s) => s.topic.name),
    subtopicId: best.bestSubtopic?.id || null,
    subtopicName: best.bestSubtopic?.name || null,
    classificationStatus: isTieOrClose ? 'REVIEW_REQUIRED' : (confidence >= 0.75 ? 'VERIFIED' : 'REVIEW_REQUIRED'),
    classificationSource: 'RULE_BASED' as TopicClassificationSource,
    confidence: Number(confidence.toFixed(2)),
  };
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Calculates topic progress summaries for a given list of questions.
 *
 * IMPORTANT ACTIVE EXAM INVARIANT:
 * This function calculates candidate ATTEMPT / REVIEW progress ONLY.
 * It NEVER evaluates question correctness or accesses answer keys.
 */
export function calculateTopicProgress(
  questions: QuestionInput[],
  currentAnswers: Record<number, any>,
  bookmarks: Record<number, boolean>,
  examId?: string,
  filterSectionId?: string | null
): {
  topics: TopicProgressSummary[];
  allTotal: number;
  allAttempted: number;
  allUnattempted: number;
  allReview: number;
} {
  const topicMap: Record<string, TopicProgressSummary> = {};

  let allTotal = 0;
  let allAttempted = 0;
  let allUnattempted = 0;
  let allReview = 0;

  questions.forEach((q, idx) => {
    // If section filter is active, skip questions not in that section
    if (filterSectionId) {
      const qSection = q.sectionId || q.sectionName;
      if (qSection && qSection !== filterSectionId) {
        return;
      }
    }

    allTotal++;

    // Determine candidate attempt state
    const ans = currentAnswers[idx];
    const isAnswered =
      ans !== undefined &&
      ans !== null &&
      ans !== '' &&
      (Array.isArray(ans) ? ans.length > 0 : true);

    const isBookmarked = !!bookmarks[idx];

    if (isAnswered) {
      allAttempted++;
    } else {
      allUnattempted++;
    }

    if (isBookmarked) {
      allReview++;
    }

    // Resolve question topic metadata
    const meta = getQuestionTopicMetadata(q, examId, q.sectionName || q.sectionId);
    const topicId = meta.primaryTopicId || UNCATEGORIZED_TOPIC_ID;
    const topicName = meta.primaryTopicName || UNCATEGORIZED_TOPIC_NAME;

    if (!topicMap[topicId]) {
      topicMap[topicId] = {
        topicId,
        topicName,
        totalQuestions: 0,
        attemptedQuestions: 0,
        unattemptedQuestions: 0,
        reviewQuestions: 0,
        questionIndices: [],
        questionNumbers: [],
        classificationStatus: meta.classificationStatus,
      };
    }

    const summary = topicMap[topicId];
    summary.totalQuestions++;
    summary.questionIndices.push(idx);
    summary.questionNumbers.push(q.questionNumber || idx + 1);

    if (isAnswered) {
      summary.attemptedQuestions++;
    } else {
      summary.unattemptedQuestions++;
    }

    if (isBookmarked) {
      summary.reviewQuestions++;
    }
  });

  // Convert map to sorted array (Uncategorized placed last)
  const topics = Object.values(topicMap).sort((a, b) => {
    if (a.topicId === UNCATEGORIZED_TOPIC_ID) return 1;
    if (b.topicId === UNCATEGORIZED_TOPIC_ID) return -1;
    return b.totalQuestions - a.totalQuestions || a.topicName.localeCompare(b.topicName);
  });

  return {
    topics,
    allTotal,
    allAttempted,
    allUnattempted,
    allReview,
  };
}
