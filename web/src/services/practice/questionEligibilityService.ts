/**
 * Question Eligibility Service — Universal Trust & Practice Eligibility
 *
 * Enforces global eligibility rules across ALL competitive examinations:
 * 1. Three Question Source Modes:
 *    - VERIFIED_ONLY: strictly STAFF_VERIFIED questions.
 *    - VERIFIED_AND_PROVISIONAL (Default): STAFF_VERIFIED + RULE_BASED_PROVISIONAL questions.
 *    - PROVISIONAL_ONLY: strictly RULE_BASED_PROVISIONAL questions.
 * 2. Invariant: Displayed eligible count = actual eligible pool = maximum generatable questions.
 * 3. Invariant: PENDING_REVIEW, REVIEW_REQUIRED, UNCLASSIFIED, REJECTED, and QUARANTINED
 *    (e.g. gate-2024-da-q16) questions are strictly EXCLUDED in all modes.
 * 4. Mode persistence in localStorage ('mockai_topic_test_source_mode') defaulting to VERIFIED_AND_PROVISIONAL.
 * 5. Strict deduplication by question ID.
 * 6. Non-promoted provisional questions are never masqueraded as staff-verified.
 */

import { CompetitiveQuestion, ExamPaper } from '../../types';
import {
  TopicPracticeService,
  getClassificationTrustLevel,
  ClassificationTrustLevel,
  PracticeTestConfig,
} from './topicPracticeService';
import { GATE_DA_REGISTRY_MAP } from '../taxonomy/topicClassifier';

export type QuestionSourceMode =
  | 'VERIFIED_ONLY'
  | 'VERIFIED_AND_PROVISIONAL'
  | 'PROVISIONAL_ONLY';

export const QUESTION_SOURCE_MODE_STORAGE_KEY = 'mockai_topic_test_source_mode';
export const DEFAULT_QUESTION_SOURCE_MODE: QuestionSourceMode = 'VERIFIED_AND_PROVISIONAL';

export const PROVISIONAL_TRUST_NOTICE =
  'This test includes accepted provisional questions. Their classification has not necessarily received staff verification.';

/**
 * Normalizes any legacy or variant mode string to canonical QuestionSourceMode.
 */
export function toCanonicalSourceMode(mode?: string | null): QuestionSourceMode {
  if (!mode) return DEFAULT_QUESTION_SOURCE_MODE;
  const upper = mode.toUpperCase();
  if (upper === 'VERIFIED_ONLY') return 'VERIFIED_ONLY';
  if (upper === 'PROVISIONAL_ONLY') return 'PROVISIONAL_ONLY';
  if (upper === 'VERIFIED_AND_PROVISIONAL' || upper === 'PROVISIONAL_INCLUDED') {
    return 'VERIFIED_AND_PROVISIONAL';
  }
  return DEFAULT_QUESTION_SOURCE_MODE;
}

/**
 * Retrieves the persisted question source mode from localStorage.
 * Defaults globally to VERIFIED_AND_PROVISIONAL across all examinations.
 */
export function getSavedQuestionSourceMode(): QuestionSourceMode {
  if (typeof localStorage === 'undefined') {
    return DEFAULT_QUESTION_SOURCE_MODE;
  }
  try {
    const raw = localStorage.getItem(QUESTION_SOURCE_MODE_STORAGE_KEY);
    return toCanonicalSourceMode(raw);
  } catch {
    return DEFAULT_QUESTION_SOURCE_MODE;
  }
}

/**
 * Persists the user's question source mode selection in localStorage.
 */
export function saveQuestionSourceMode(mode: QuestionSourceMode | string): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const canonical = toCanonicalSourceMode(mode);
    localStorage.setItem(QUESTION_SOURCE_MODE_STORAGE_KEY, canonical);
  } catch (err) {
    console.warn('Non-fatal: failed to persist question source mode:', err);
  }
}

/**
 * Pure evaluation function: checks if a single question is eligible
 * for a specific question source mode and exam context.
 */
export function isQuestionEligibleForMode(
  q: CompetitiveQuestion,
  mode: QuestionSourceMode | string,
  _examId?: string
): boolean {
  if (!q || !q.id) return false;

  const canonicalMode = toCanonicalSourceMode(mode);
  const qIdLower = q.id.toLowerCase();

  // 1. Quarantine & Specific Review Exclusion
  if (q.isQuarantined || qIdLower === 'gate-2024-da-q16') {
    return false;
  }

  // Check GATE DA mapping registry status if present
  const reg = GATE_DA_REGISTRY_MAP.get(qIdLower);
  if (reg && reg.reviewStatus === 'REVIEW_REQUIRED') {
    return false;
  }

  // 2. Question Scorability Check
  if (
    q.verificationStatus === 'FAILED' ||
    q.verificationStatus === 'UNVERIFIED' ||
    q.questionType === 'DESCRIPTIVE'
  ) {
    return false;
  }

  const isNat =
    q.questionType === 'NAT' ||
    Boolean(q.answerRange) ||
    (Array.isArray(q.answerRanges) && q.answerRanges.length > 0);

  if (!isNat && (!Array.isArray(q.options) || q.options.length < 2)) {
    return false;
  }

  const hasAnswer = Boolean(
    q.isMta ||
      (typeof q.correctAnswer === 'string' && q.correctAnswer.trim().length > 0) ||
      (Array.isArray(q.correctAnswerSet) && q.correctAnswerSet.length > 0) ||
      (q.correctAnswerIndex !== undefined && q.correctAnswerIndex >= 0) ||
      Boolean(q.answerRange) ||
      (Array.isArray(q.answerRanges) && q.answerRanges.length > 0)
  );

  if (!hasAnswer) return false;

  // 3. Trust Level Evaluation
  const trust: ClassificationTrustLevel = getClassificationTrustLevel(q.topicMetadata);

  // Invariant: PENDING_REVIEW, REVIEW_REQUIRED, UNCLASSIFIED, and REJECTED questions are strictly excluded in ALL modes
  if (
    trust === 'PENDING_REVIEW' ||
    trust === 'UNCLASSIFIED' ||
    trust === 'REJECTED'
  ) {
    return false;
  }

  if (canonicalMode === 'VERIFIED_ONLY') {
    return trust === 'STAFF_VERIFIED';
  }

  if (canonicalMode === 'PROVISIONAL_ONLY') {
    return trust === 'RULE_BASED_PROVISIONAL';
  }

  // VERIFIED_AND_PROVISIONAL mode includes both STAFF_VERIFIED and RULE_BASED_PROVISIONAL
  return trust === 'STAFF_VERIFIED' || trust === 'RULE_BASED_PROVISIONAL';
}

export class QuestionEligibilityService {
  /**
   * Returns the deduplicated, uncapped matching pool of eligible questions
   * for given topics, exam, and source mode.
   */
  public static getEligibleQuestionPool(
    examId: string,
    topicIds: string[],
    mode: QuestionSourceMode | string = getSavedQuestionSourceMode(),
    options: {
      difficulty?: 'easy' | 'medium' | 'hard' | 'mixed';
      source?: 'pyq' | 'practice' | 'both';
    } = {}
  ): CompetitiveQuestion[] {
    const canonicalMode = toCanonicalSourceMode(mode);
    const includeProvisional = canonicalMode !== 'VERIFIED_ONLY';
    const provisionalOnly = canonicalMode === 'PROVISIONAL_ONLY';

    const rawPool = TopicPracticeService.getMatchingQuestionPool(examId, topicIds, {
      difficulty: options.difficulty,
      source: options.source,
      includeProvisional,
      provisionalOnly,
    });

    const seenIds = new Set<string>();
    const eligible: CompetitiveQuestion[] = [];

    for (const q of rawPool) {
      if (!q || !q.id) continue;
      const idKey = q.id.toLowerCase();
      if (seenIds.has(idKey)) continue;

      if (isQuestionEligibleForMode(q, canonicalMode, examId)) {
        seenIds.add(idKey);
        eligible.push(q);
      }
    }

    return eligible;
  }

  /**
   * Generates a topic practice test with strict eligibility and optional count clamping.
   * If requestedCount > pool.length:
   *   - If autoClamp is true: clamps to pool.length and reports clamped: true.
   *   - Otherwise throws an availability error.
   */
  public static generatePracticeTest(
    config: {
      examId: string;
      subjectId: string;
      topicIds: string[];
      questionCount: number;
      durationMinutes?: number;
      isUntimed?: boolean;
      difficulty?: 'easy' | 'medium' | 'hard' | 'mixed';
      source?: 'pyq' | 'practice' | 'both';
      sourceMode?: QuestionSourceMode | string;
      userId?: string;
      autoClamp?: boolean;
    }
  ): {
    paper: ExamPaper;
    clamped: boolean;
    requestedCount: number;
    generatedCount: number;
    message?: string;
  } {
    const canonicalMode = toCanonicalSourceMode(config.sourceMode || getSavedQuestionSourceMode());
    const pool = this.getEligibleQuestionPool(
      config.examId,
      config.topicIds,
      canonicalMode,
      {
        difficulty: config.difficulty,
        source: config.source,
      }
    );

    if (pool.length === 0) {
      const modeLabel =
        canonicalMode === 'VERIFIED_ONLY'
          ? 'verified'
          : canonicalMode === 'PROVISIONAL_ONLY'
          ? 'accepted provisional'
          : 'eligible (verified or provisional)';
      throw new Error(
        `No ${modeLabel} questions available for the selected topic(s).`
      );
    }

    let finalCount = config.questionCount;
    let clamped = false;
    let message: string | undefined;

    if (finalCount > pool.length) {
      if (config.autoClamp) {
        clamped = true;
        message = `Generated ${pool.length} available questions (clamped from requested ${finalCount}).`;
        finalCount = pool.length;
      } else {
        throw new Error(
          `Only ${pool.length} questions available for your selection, but ${finalCount} were requested.`
        );
      }
    }

    const practiceConfig: PracticeTestConfig = {
      examId: config.examId,
      subjectId: config.subjectId,
      topicIds: config.topicIds,
      questionCount: finalCount,
      durationMinutes: config.durationMinutes ?? 30,
      isUntimed: Boolean(config.isUntimed),
      difficulty: config.difficulty ?? 'mixed',
      source: config.source ?? 'both',
      userId: config.userId,
      includeProvisional: canonicalMode !== 'VERIFIED_ONLY',
      provisionalOnly: canonicalMode === 'PROVISIONAL_ONLY',
    };

    const paper = TopicPracticeService.generatePracticeTest(practiceConfig);

    return {
      paper,
      clamped,
      requestedCount: config.questionCount,
      generatedCount: finalCount,
      message,
    };
  }
}
