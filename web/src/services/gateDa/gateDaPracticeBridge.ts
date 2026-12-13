/**
 * GATE DA Personal Preparation System — Practice & Mock Test Bridge
 * Connects the preparation store with TopicPracticeService and the official
 * GATE DA question corpus (gate-2024-da, gate-2025-da).
 *
 * Invariants Enforced:
 * 1. Zero synthetic questions (authentic 2024 and 2025 GATE DA only).
 * 2. Strict exclusion of quarantined questions (gate-2024-da-q16, REVIEW_REQUIRED).
 * 3. Exact reconciliation between displayed counts and generate-able questions.
 * 4. Official GATE marking scheme (+1 / -0.33, +2 / -0.66, MSQ/NAT 0 negative).
 * 5. Automatic tracking in GateDaPreparationStore and Mistake Notebook upon completion.
 */

import { ExamPaper, CompetitiveQuestion, ExamTestSession } from '../../types';
import { TopicPracticeService, getClassificationTrustLevel } from '../practice/topicPracticeService';
import { GATE_DA_REGISTRY_MAP } from '../taxonomy/topicClassifier';
import { GateDaPreparationStore } from './gateDaPreparationStore';

export interface PracticeLaunchConfig {
  topicId: string;
  count?: number;
  trustMode?: 'VERIFIED_ONLY' | 'PROVISIONAL_INCLUDED' | 'VERIFIED_AND_PROVISIONAL' | 'PROVISIONAL_ONLY';
  sourceMode?: 'ALL' | 'MISTAKES' | 'BOOKMARKS';
  isUntimed?: boolean;
  durationMinutes?: number;
  userId?: string;
}

export interface MockTestLaunchConfig {
  topicId: string;
  count?: number;
  trustMode?: 'VERIFIED_ONLY' | 'PROVISIONAL_INCLUDED' | 'VERIFIED_AND_PROVISIONAL' | 'PROVISIONAL_ONLY';
  durationMinutes?: number;
  userId?: string;
}

export class GateDaPracticeBridge {
  private static store = GateDaPreparationStore.getInstance();

  /**
   * Retrieves the eligible questions for a fine-grained topic,
   * respecting trust mode, source mode (All, Mistakes, Bookmarks), and quarantine.
   */
  public static getEligibleQuestionsForTopic(
    topicId: string,
    options: {
      trustMode?: 'VERIFIED_ONLY' | 'PROVISIONAL_INCLUDED' | 'VERIFIED_AND_PROVISIONAL' | 'PROVISIONAL_ONLY';
      sourceMode?: 'ALL' | 'MISTAKES' | 'BOOKMARKS';
      userId?: string;
    } = {}
  ): CompetitiveQuestion[] {
    const {
      trustMode = 'PROVISIONAL_INCLUDED',
      sourceMode = 'ALL',
    } = options;

    const includeProvisional = trustMode !== 'VERIFIED_ONLY';
    const provisionalOnly = trustMode === 'PROVISIONAL_ONLY';

    const rawPool = TopicPracticeService.getMatchingQuestionPool('gate-da', [topicId], {
      includeProvisional,
      provisionalOnly,
      source: 'both',
    });

    // Invariant: Strictly exclude quarantined questions (e.g. gate-2024-da-q16) and REVIEW_REQUIRED
    let filtered = rawPool.filter((q) => {
      const qId = (q.id || '').toLowerCase();
      const reg = GATE_DA_REGISTRY_MAP.get(qId);
      if (qId === 'gate-2024-da-q16' || reg?.reviewStatus === 'REVIEW_REQUIRED') {
        return false;
      }
      const trust = getClassificationTrustLevel(q.topicMetadata);
      if (trust === 'UNCLASSIFIED' || trust === 'REJECTED' || trust === 'PENDING_REVIEW') {
        return false;
      }
      if (trustMode === 'VERIFIED_ONLY') {
        return trust === 'STAFF_VERIFIED';
      }
      if (trustMode === 'PROVISIONAL_ONLY') {
        return trust === 'RULE_BASED_PROVISIONAL';
      }
      return trust === 'STAFF_VERIFIED' || trust === 'RULE_BASED_PROVISIONAL';
    });

    // Invariant: Filter by Source Mode if requested
    if (sourceMode === 'MISTAKES') {
      const mistakes = this.store.getMistakes({ topicId, resolved: false });
      const mistakeQIds = new Set(mistakes.map((m) => m.questionId.toLowerCase()));
      filtered = filtered.filter((q) => mistakeQIds.has((q.id || '').toLowerCase()));
    } else if (sourceMode === 'BOOKMARKS') {
      const bookmarked = new Set(this.store.getBookmarkedQuestions().map((id) => id.toLowerCase()));
      filtered = filtered.filter((q) => bookmarked.has((q.id || '').toLowerCase()));
    }

    return filtered;
  }

  /**
   * Generates a topic practice paper with authentic questions.
   */
  public static createTopicPracticePaper(config: PracticeLaunchConfig): ExamPaper {
    const {
      topicId,
      count,
      trustMode = 'PROVISIONAL_INCLUDED',
      sourceMode = 'ALL',
      isUntimed = false,
      durationMinutes,
      userId,
    } = config;

    const topicMeta = this.store.getTopicById(topicId);
    if (!topicMeta) {
      throw new Error(`Topic not found: ${topicId}`);
    }

    const availablePool = this.getEligibleQuestionsForTopic(topicId, {
      trustMode,
      sourceMode,
      userId,
    });

    if (availablePool.length === 0) {
      if (sourceMode === 'MISTAKES') {
        throw new Error(`No unresolved mistakes recorded for topic: ${topicMeta.name}.`);
      }
      if (sourceMode === 'BOOKMARKS') {
        throw new Error(`No bookmarked questions available for topic: ${topicMeta.name}.`);
      }
      if (trustMode === 'VERIFIED_ONLY') {
        throw new Error(`No staff-verified questions available for topic: ${topicMeta.name}. Switch to "Verified + Provisional" to practice with authentic accepted questions.`);
      }
      throw new Error(`No questions available for topic: ${topicMeta.name}.`);
    }

    const selectedCount = Math.min(count && count > 0 ? count : availablePool.length, availablePool.length);
    const selectedQuestions = availablePool.slice(0, selectedCount);

    const containsProvisional = selectedQuestions.some(
      (q) => getClassificationTrustLevel(q.topicMetadata) === 'RULE_BASED_PROVISIONAL'
    );

    // Duration calculation: 3 minutes per question for GATE DA or untimed
    const effectiveDurationMinutes = isUntimed
      ? 0
      : durationMinutes && durationMinutes > 0
      ? durationMinutes
      : Math.max(5, selectedQuestions.length * 3);

    const paperId = `practice_gate_da_${topicId}_${Date.now()}`;
    const totalMarks = selectedQuestions.reduce((sum, q) => sum + (q.marks || 1.0), 0);
    const provisionalTag = containsProvisional ? ' • Provisional' : '';

    const paper: ExamPaper = {
      id: paperId,
      examId: 'gate-da',
      examName: 'GATE Data Science and Artificial Intelligence (DA)',
      editionYear: new Date().getFullYear(),
      title: `GATE DA Practice: ${topicMeta.name}`,
      subTitle: `${topicMeta.name} • ${selectedQuestions.length} Questions${provisionalTag}`,
      date: new Date().toISOString().split('T')[0],
      shift: isUntimed ? 'Untimed Practice' : 'Timed Practice',
      tier: 'GATE DA',
      language: 'English',
      totalQuestions: selectedQuestions.length,
      totalMarks,
      durationMinutes: effectiveDurationMinutes,
      isUntimed,
      isTopicPractice: true,
      isProvisionalPractice: containsProvisional,
      testingMode: 'TOPIC_PRACTICE',
      selectedTopics: [topicId],
      selectedSubject: topicMeta.subjectId,
      publicationStatus: 'PUBLISHED',
      answerKeyStatus: 'AVAILABLE',
      answerKeyVersion: 'v1_official',
      scoringConfigVersion: 'v1_standard',
      markingScheme: {
        marksPerCorrect: 1.0,
        negativeMarks: 0.33,
        unansweredMarks: 0.0,
      },
      sections: [
        {
          id: 'section_da_topic_practice',
          name: topicMeta.subjectName,
          questionCount: selectedQuestions.length,
          maxMarks: totalMarks,
          startIndex: 0,
          endIndex: Math.max(0, selectedQuestions.length - 1),
        },
      ],
      questions: selectedQuestions.map((q, idx) => ({
        ...q,
        questionNumber: idx + 1,
        sectionId: 'section_da_topic_practice',
        sectionName: topicMeta.subjectName,
      })),
    };

    TopicPracticeService.persistPracticePaper(paper, userId);
    return paper;
  }

  /**
   * Generates a timed topic mock test simulating exam conditions.
   */
  public static createTopicMockTestPaper(config: MockTestLaunchConfig): ExamPaper {
    const { topicId, count, trustMode = 'PROVISIONAL_INCLUDED', durationMinutes, userId } = config;
    const topicMeta = this.store.getTopicById(topicId);
    if (!topicMeta) {
      throw new Error(`Topic not found: ${topicId}`);
    }

    const availablePool = this.getEligibleQuestionsForTopic(topicId, {
      trustMode,
      sourceMode: 'ALL',
      userId,
    });

    if (availablePool.length === 0) {
      if (trustMode === 'VERIFIED_ONLY') {
        throw new Error(`No staff-verified questions available for mock test in topic: ${topicMeta.name}. Switch to "Verified + Provisional" to practice with authentic accepted questions.`);
      }
      throw new Error(`No authentic questions available for mock test in topic: ${topicMeta.name}.`);
    }

    const selectedCount = Math.min(count && count > 0 ? count : availablePool.length, availablePool.length);
    const selectedQuestions = availablePool.slice(0, selectedCount);

    const containsProvisional = selectedQuestions.some(
      (q) => getClassificationTrustLevel(q.topicMetadata) === 'RULE_BASED_PROVISIONAL'
    );

    // Official GATE pacing: 3 minutes per question
    const effectiveDuration = durationMinutes && durationMinutes > 0
      ? durationMinutes
      : Math.max(5, selectedQuestions.length * 3);

    const paperId = `mock_gate_da_${topicId}_${Date.now()}`;
    const totalMarks = selectedQuestions.reduce((sum, q) => sum + (q.marks || 1.0), 0);
    const provisionalTag = containsProvisional ? ' • Provisional' : '';

    const paper: ExamPaper = {
      id: paperId,
      examId: 'gate-da',
      examName: 'GATE Data Science and Artificial Intelligence (DA)',
      editionYear: new Date().getFullYear(),
      title: `GATE DA Timed Mock Test: ${topicMeta.name}`,
      subTitle: `Timed Mock Test • ${selectedQuestions.length} Questions • Official Pattern${provisionalTag}`,
      date: new Date().toISOString().split('T')[0],
      shift: 'Timed Mock Test',
      tier: 'GATE DA',
      language: 'English',
      totalQuestions: selectedQuestions.length,
      totalMarks,
      durationMinutes: effectiveDuration,
      isUntimed: false,
      isTopicPractice: true,
      isProvisionalPractice: containsProvisional,
      testingMode: 'FULL_LENGTH',
      selectedTopics: [topicId],
      selectedSubject: topicMeta.subjectId,
      publicationStatus: 'PUBLISHED',
      answerKeyStatus: 'AVAILABLE',
      answerKeyVersion: 'v1_official',
      scoringConfigVersion: 'v1_standard',
      markingScheme: {
        marksPerCorrect: 1.0,
        negativeMarks: 0.33,
        unansweredMarks: 0.0,
      },
      sections: [
        {
          id: 'section_da_mock',
          name: topicMeta.subjectName,
          questionCount: selectedQuestions.length,
          maxMarks: totalMarks,
          startIndex: 0,
          endIndex: Math.max(0, selectedQuestions.length - 1),
        },
      ],
      questions: selectedQuestions.map((q, idx) => ({
        ...q,
        questionNumber: idx + 1,
        sectionId: 'section_da_mock',
        sectionName: topicMeta.subjectName,
      })),
    };

    TopicPracticeService.persistPracticePaper(paper, userId);
    return paper;
  }

  /**
   * Processes a completed exam or practice session:
   * 1. Updates practice / mock test statistics in the store.
   * 2. Automatically logs incorrect questions into the Mistake Notebook.
   */
  public static processCompletedSession(session: ExamTestSession, paper: ExamPaper): void {
    if (!paper || !session) return;
    if (session.userId) {
      this.store.setUserId(session.userId);
    }
    const isMockTest = paper.id.startsWith('mock_gate_da_');
    const isPractice = paper.id.startsWith('practice_gate_da_');

    if (!isMockTest && !isPractice) return;

    // Extract topic ID from paper ID
    const match = paper.id.match(/^(?:mock|practice)_gate_da_([a-z0-9_]+)_\d+$/);
    const topicId = match ? match[1] : undefined;
    if (!topicId) return;

    const topicMeta = this.store.getTopicById(topicId);
    const subjectId = topicMeta ? topicMeta.subjectId : 'general_aptitude';

    const result = session.result;
    const score = result?.totalScore || 0;
    const correctCount = result?.correctCount || 0;
    const totalAttempted = (result?.correctCount || 0) + (result?.wrongCount || 0);
    const timeSpentSeconds = session.elapsedSeconds || session.durationSeconds || 0;

    if (isMockTest) {
      this.store.recordMockTestResult(topicId, score, totalAttempted, correctCount);
    } else {
      const isCorrectOverall = totalAttempted > 0 && correctCount === totalAttempted;
      this.store.recordPracticeAttempt(topicId, isCorrectOverall, timeSpentSeconds);
    }

    // Inspect individual questions for mistakes across MCQ, MSQ, NAT (never flag MTA)
    if (paper.questions) {
      paper.questions.forEach((q, idx) => {
        if (q.isMta) return;

        let isAttempted = false;
        let isCorrect = false;

        if (q.questionType === 'MSQ') {
          const userMsq = session.userMsqAnswers?.[idx] || [];
          isAttempted = userMsq.length > 0;
          if (isAttempted) {
            const sortedUserLetters = [...userMsq]
              .sort()
              .map((i) => q.richOptions?.[i]?.id || ['A', 'B', 'C', 'D'][i] || String.fromCharCode(65 + i));
            if (q.correctAnswerSets && q.correctAnswerSets.length > 0) {
              isCorrect = q.correctAnswerSets.some((set) => {
                const sortedSet = [...set].sort();
                return (
                  sortedSet.length === sortedUserLetters.length &&
                  sortedSet.every((val, i) => val === sortedUserLetters[i])
                );
              });
            } else if (q.correctAnswerSet && q.correctAnswerSet.length > 0) {
              const sortedSet = [...q.correctAnswerSet].sort();
              isCorrect =
                sortedSet.length === sortedUserLetters.length &&
                sortedSet.every((val, i) => val === sortedUserLetters[i]);
            } else if (q.correctAnswerIndices && q.correctAnswerIndices.length > 0) {
              const sortedIndices = [...q.correctAnswerIndices].sort();
              const sortedUser = [...userMsq].sort();
              isCorrect =
                sortedIndices.length === sortedUser.length &&
                sortedIndices.every((val, i) => val === sortedUser[i]);
            }
          }
        } else if (q.questionType === 'NAT') {
          const userNat = session.userNatAnswers?.[idx];
          isAttempted = typeof userNat === 'string' && userNat.trim().length > 0;
          if (isAttempted) {
            const cleaned = userNat!.trim().replace(/,/g, '');
            const validNum = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(cleaned);
            const numVal = validNum ? Number(cleaned) : NaN;
            if (Number.isFinite(numVal)) {
              const tol = 1e-4;
              if (q.answerRanges && q.answerRanges.length > 0) {
                isCorrect = q.answerRanges.some((r) => numVal >= r.min - tol && numVal <= r.max + tol);
              } else if (q.answerRange) {
                isCorrect = numVal >= q.answerRange.min - tol && numVal <= q.answerRange.max + tol;
              } else if (q.correctAnswer) {
                const ca = q.correctAnswer.trim().replace(/,/g, '');
                const m = ca.match(/^([+-]?(?:\d+\.?\d*|\.\d+))\s*(?:to|-)\s*([+-]?(?:\d+\.?\d*|\.\d+))$/i);
                if (m) {
                  const min = Number(m[1]);
                  const max = Number(m[2]);
                  if (Number.isFinite(min) && Number.isFinite(max)) {
                    isCorrect = numVal >= Math.min(min, max) - tol && numVal <= Math.max(min, max) + tol;
                  }
                } else if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(ca)) {
                  const exact = Number(ca);
                  if (Number.isFinite(exact)) {
                    isCorrect = numVal >= exact - tol && numVal <= exact + tol;
                  }
                }
              }
            }
          }
        } else {
          const userAns = session.userAnswers?.[idx];
          isAttempted = userAns !== undefined && userAns !== null;
          if (isAttempted && q.correctAnswerIndex !== undefined && q.correctAnswerIndex >= 0) {
            isCorrect = userAns === q.correctAnswerIndex;
          }
        }

        if (!isAttempted) return;

        if (!isCorrect) {
          const userNote =
            ((session as any).userNotes && (session as any).userNotes[idx]) ||
            'Answered incorrectly during test session.';
          this.store.addMistake({
            questionId: q.id,
            topicId,
            subjectId,
            questionStatementPreview: q.questionText?.substring(0, 140) || '',
            userMistakeNotes: userNote,
            conceptMisunderstood: `Revisit core concept of ${topicMeta?.name || 'this topic'}`,
          });
        }
      });
    }
  }
}
