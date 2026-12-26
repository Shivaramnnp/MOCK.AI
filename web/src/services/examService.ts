import {
  CompetitiveExam,
  CompetitiveQuestion,
  ExamPaper,
  ExamPresentationPaper,
  ExamPresentationQuestion,
  ExamSolutionItem,
  ExamSolutionManifest,
  ExamTestSession,
  ExamResultSummary,
  SectionResultSummary,
  TopicResultSummary,
  DifficultyResultSummary,
} from '../types';
import {
  COMPETITIVE_EXAMS_CATALOG,
  EXAM_PAPERS_MAP,
  PaperMetadata,
  ensurePaperLoaded,
  getPaperMetadata,
  getPaperMetadataForExam,
  getPapersForExam,
  getPaperById,
  registerExamPaper,
} from '../data/exams/catalog';
import { examRepository, paperRepository, questionRepository } from '../repositories';
import { ExamSessionService } from './examSessionService';
import { TimerAccommodationMode } from './exam/sectionalTimerPolicy';
import { getQuestionTopicMetadata } from './taxonomy/topicClassifier';
import { TopicPracticeCloudSync } from './practice/topicPracticeCloudSync';

const ACTIVE_SESSION_STORAGE_KEY = 'mockai_active_exam_session';
const ATTEMPT_HISTORY_STORAGE_KEY = 'mockai_exam_attempt_history';

/**
 * Strips all answer keys, ranges, and explanations to produce a presentation-only paper (R1).
 */
export function toExamPresentationPaper(paper: ExamPaper): ExamPresentationPaper {
  const questions: ExamPresentationQuestion[] = paper.questions.map((q) => {
    const {
      correctAnswer: _ca,
      correctAnswerIndex: _cai,
      correctAnswerSet: _cas,
      correctAnswerSets: _cass,
      correctAnswerIndices: _cais,
      answerRange: _ar,
      answerRanges: _ars,
      isMta: _mta,
      explanation: _exp,
      modelSolution: _ms,
      ...presentationQuestion
    } = q;
    return {
      ...presentationQuestion,
      isPresentationOnly: true,
    };
  });

  return {
    ...paper,
    questions,
    isPresentationOnly: true,
  };
}

/**
 * Extracts isolated solution manifest from a full ExamPaper.
 */
export function extractSolutionManifest(paper: ExamPaper): ExamSolutionManifest {
  return {
    paperId: paper.id,
    examId: paper.examId,
    editionYear: paper.editionYear,
    answerKeyVersion: paper.answerKeyVersion,
    solutions: paper.questions.map((q) => ({
      questionId: q.id,
      questionNumber: q.questionNumber,
      questionType: q.questionType,
      correctAnswer: q.correctAnswer,
      correctAnswerIndex: q.correctAnswerIndex,
      correctAnswerSet: q.correctAnswerSet,
      correctAnswerSets: q.correctAnswerSets,
      correctAnswerIndices: q.correctAnswerIndices,
      answerRange: q.answerRange,
      answerRanges: q.answerRanges,
      isMta: q.isMta,
      explanation: q.explanation,
      modelSolution: q.modelSolution,
    })),
  };
}

export class ExamService {
  /**
   * Retrieve all supported competitive exams in the platform.
   * Sync — returns local catalog immediately.
   */
  static getAvailableExams(): CompetitiveExam[] {
    return COMPETITIVE_EXAMS_CATALOG;
  }

  /**
   * Retrieve exam metadata by exam ID. Sync — uses local catalog.
   */
  static getExamById(examId: string): CompetitiveExam | undefined {
    return COMPETITIVE_EXAMS_CATALOG.find((e) => e.id === examId);
  }

  /**
   * Retrieve lightweight metadata for all papers of an exam without downloading question JSONs.
   */
  static getPaperMetadataForExam(examId: string): PaperMetadata[] {
    return getPaperMetadataForExam(examId);
  }

  /**
   * Retrieve lightweight metadata for a single paper by ID.
   */
  static getPaperMetadataById(paperId: string): PaperMetadata | undefined {
    return getPaperMetadata(paperId);
  }

  /**
   * Retrieve all available previous-year papers for an exam. Sync — local.
   */
  static getPapersForExam(examId: string): ExamPaper[] {
    return getPapersForExam(examId);
  }

  /**
   * Retrieve a specific paper by its unique ID.
   * For synthetic Topic-wise Practice / GATE DA mock papers (`practice_*`, `mock_gate_da_*`),
   * strictly requires `userId` and fails closed if missing — never scans other users' localStorage namespaces.
   */
  static getPaperById(paperId: string, userId?: string): ExamPaper | undefined {
    if (paperId.startsWith('practice_') || paperId.startsWith('mock_gate_da_')) {
      const effectiveUser = typeof userId === 'string' ? userId.trim() : '';
      if (!effectiveUser) {
        return undefined;
      }
      if (typeof localStorage !== 'undefined') {
        try {
          const raw = localStorage.getItem(`mockai_practice_papers_v1_${effectiveUser}`);
          if (raw) {
            const papers = JSON.parse(raw) as ExamPaper[];
            const found = Array.isArray(papers)
              ? papers.find((p) => p && p.id === paperId)
              : undefined;
            if (found) {
              return found;
            }
          }
        } catch {
          // Non-fatal fallback
        }
      }
      if (paperId.startsWith('mock_gate_da_')) {
        return getPaperById(paperId);
      }
      return undefined;
    }

    return getPaperById(paperId);
  }

  /**
   * Dynamically register an ExamPaper / MockPaper into the runtime service.
   */
  static registerPaper(paper: ExamPaper): void {
    registerExamPaper(paper);
  }

  // ── Async Remote Methods (Project 2) ──────────────────────────────────────
  // These fetch from Supabase Project 2 with automatic local fallback.
  // Use these in new UI code. Existing sync methods remain for compatibility.

  /**
   * Fetch exam catalog from Project 2 (async, with local fallback).
   */
  static async getAvailableExamsAsync(): Promise<CompetitiveExam[]> {
    return examRepository.getExams();
  }

  /**
   * Fetch exam metadata from Project 2 by ID (async, with local fallback).
   */
  static async getExamByIdAsync(examId: string): Promise<CompetitiveExam | undefined> {
    return examRepository.getExamById(examId);
  }

  /**
   * Fetch all papers for an exam from Project 2 (async, with local fallback).
   * Optionally filter by year.
   */
  static async getPapersForExamAsync(examId: string, year?: number): Promise<Omit<ExamPaper, 'questions'>[]> {
    return paperRepository.getPapers(examId, year);
  }

  /**
   * Fetch a complete paper (metadata + questions + options + images) from Project 2.
   * Assembles the ExamPaper object ready for the exam player.
   * Falls back to local JSON when Project 2 is unavailable.
   */
  static async getPaperByIdAsync(paperId: string, userId?: string): Promise<ExamPaper | undefined> {
    // Check synthetic Topic-wise Practice & GATE DA mock papers strictly within userId scope (fail closed if missing)
    if (paperId.startsWith('practice_') || paperId.startsWith('mock_gate_da_')) {
      const effectiveUser = typeof userId === 'string' ? userId.trim() : '';
      if (!effectiveUser) return undefined;

      const localPractice = this.getPaperById(paperId, effectiveUser);
      if (localPractice) return localPractice;

      const remotePractice = await TopicPracticeCloudSync.fetchPracticePaperRemote(
        paperId,
        effectiveUser
      );
      if (remotePractice) {
        if (typeof localStorage !== 'undefined') {
          try {
            const key = `mockai_practice_papers_v1_${effectiveUser}`;
            const raw = localStorage.getItem(key);
            const existing: ExamPaper[] = raw ? JSON.parse(raw) : [];
            const updated = [
              remotePractice,
              ...existing.filter((p) => p.id !== remotePractice.id),
            ].slice(0, 12);
            localStorage.setItem(key, JSON.stringify(updated));
          } catch {
            // Non-fatal local cache write
          }
        }
        return remotePractice;
      }
      return undefined;
    }

    // Try remote: fetch meta and questions in parallel
    const [meta, questions] = await Promise.all([
      paperRepository.getPaperMeta(paperId),
      questionRepository.getQuestions(paperId),
    ]);

    if (!meta) {
      // Full local lazy-loaded fallback
      return await ensurePaperLoaded(paperId);
    }

    return {
      ...meta,
      questions,
    };
  }


  /**
   * Initialize a fresh exam test session with official section and question states.
   */
  static createExamSession(
    paper: ExamPaper,
    userId: string = 'guest',
    options?: { timerMode?: TimerAccommodationMode }
  ): ExamTestSession {
    return ExamSessionService.createSession(paper, userId, options);
  }

  /**
   * Auto-save the active exam test session to local persistence and queue remote persistence.
   */
  static saveActiveSession(session: ExamTestSession): void {
    ExamSessionService.saveSessionLocal(session);
    ExamSessionService.queueAutosave(session);
  }

  static hasQuestionKey(q: CompetitiveQuestion): boolean {
    return Boolean(
      q.isMta ||
        (q.correctAnswer && String(q.correctAnswer).trim().length > 0) ||
        (q.correctAnswerSet && q.correctAnswerSet.length > 0) ||
        (q.correctAnswerSets && q.correctAnswerSets.length > 0) ||
        (q.correctAnswerIndices && q.correctAnswerIndices.length > 0) ||
        q.answerRange ||
        (q.answerRanges && q.answerRanges.length > 0) ||
        (q.correctAnswerIndex !== undefined && q.correctAnswerIndex >= 0)
    );
  }

  /**
   * Strict numeric evaluation for NAT responses (rejects trailing non-numeric text like "4abc",
   * supports commas like "1,024", and checks both answerRanges and string correctAnswer fallbacks).
   */
  static isNatAnswerCorrect(
    userNat: string | undefined,
    q: Pick<CompetitiveQuestion, 'answerRange' | 'answerRanges' | 'correctAnswer'>
  ): boolean {
    if (typeof userNat !== 'string') return false;
    const cleaned = userNat.trim().replace(/,/g, '');
    if (!cleaned || !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(cleaned)) {
      return false;
    }
    const numVal = Number(cleaned);
    if (!Number.isFinite(numVal)) return false;

    const tolerance = 1e-4;
    if (q.answerRanges && q.answerRanges.length > 0) {
      return q.answerRanges.some(
        (r) => numVal >= r.min - tolerance && numVal <= r.max + tolerance
      );
    }
    if (q.answerRange) {
      return numVal >= q.answerRange.min - tolerance && numVal <= q.answerRange.max + tolerance;
    }
    if (q.correctAnswer && typeof q.correctAnswer === 'string') {
      const ca = q.correctAnswer.trim().replace(/,/g, '');
      const rangeMatch = ca.match(
        /^([+-]?(?:\d+\.?\d*|\.\d+))\s*(?:to|-)\s*([+-]?(?:\d+\.?\d*|\.\d+))$/i
      );
      if (rangeMatch) {
        const min = Number(rangeMatch[1]);
        const max = Number(rangeMatch[2]);
        if (Number.isFinite(min) && Number.isFinite(max)) {
          return numVal >= Math.min(min, max) - tolerance && numVal <= Math.max(min, max) + tolerance;
        }
      }
      if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(ca)) {
        const exact = Number(ca);
        if (Number.isFinite(exact)) {
          return numVal >= exact - tolerance && numVal <= exact + tolerance;
        }
      }
    }
    return false;
  }

  /**
   * Retrieve the active exam session if one exists.
   */
  static getActiveSession(paperId?: string, userId?: string): ExamTestSession | null {
    const effectiveUid = userId || 'guest';
    const sessions = ExamSessionService.getLocalSessions(effectiveUid);
    const candidate = sessions.find(
      (s) =>
        (s.status === 'IN_PROGRESS' || s.status === 'PAUSED') &&
        (!paperId || s.paperId === paperId)
    );
    if (candidate) {
      const remaining = ExamSessionService.calculateRemainingSeconds(candidate);
      if (!candidate.isUntimed && candidate.shift !== 'Untimed Practice' && remaining <= 0) {
        candidate.status = 'EXPIRED';
        ExamSessionService.saveSessionLocal(candidate);
        return null;
      }
      candidate.timeRemainingSeconds = remaining;
      return candidate;
    }

    // Check legacy single-session key as fallback (enforcing isolation when userId is explicit)
    if (typeof localStorage === 'undefined') return null;
    try {
      const data = localStorage.getItem(ACTIVE_SESSION_STORAGE_KEY);
      if (!data) return null;
      const session = JSON.parse(data) as ExamTestSession;
      if (userId && session.userId && session.userId !== userId) return null;
      if (session.status !== 'IN_PROGRESS' && session.status !== 'PAUSED') return null;
      if (paperId && session.paperId !== paperId) return null;
      const remaining = ExamSessionService.calculateRemainingSeconds(session);
      if (!session.isUntimed && session.shift !== 'Untimed Practice' && remaining <= 0) {
        session.status = 'EXPIRED';
        ExamSessionService.saveSessionLocal(session);
        return null;
      }
      session.timeRemainingSeconds = remaining;
      return session;
    } catch {
      return null;
    }
  }

  /**
   * Clear active exam session upon submission or cancellation.
   */
  static clearActiveSession(userId: string = 'guest'): void {
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.removeItem(`${ACTIVE_SESSION_STORAGE_KEY}_${userId || 'guest'}`);
        const raw = localStorage.getItem(ACTIVE_SESSION_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as ExamTestSession;
          if (!parsed.userId || parsed.userId === userId) {
            localStorage.removeItem(ACTIVE_SESSION_STORAGE_KEY);
          }
        }
      } catch (e) {
        console.error('Failed to clear active exam session', e);
      }
    }
  }

  /**
   * Converts an ExamPaper to a quarantined ExamPresentationPaper.
   */
  static toExamPresentationPaper(paper: ExamPaper): ExamPresentationPaper {
    return toExamPresentationPaper(paper);
  }

  /**
   * Extracts an isolated ExamSolutionManifest from an ExamPaper.
   */
  static extractSolutionManifest(paper: ExamPaper): ExamSolutionManifest {
    return extractSolutionManifest(paper);
  }

  /**
   * Calculate exact score based on exam-specific negative marking rules.
   */
  static calculateExamResult(
    session: ExamTestSession,
    paper: ExamPaper | ExamPresentationPaper,
    manifest?: ExamSolutionManifest
  ): ExamResultSummary {
    if ((paper as any).isPresentationOnly && (!manifest || !manifest.solutions || manifest.solutions.length === 0)) {
      throw new Error(
        'AUTHORITATIVE_EXAM_PROTECTION: Client-side scoring is strictly forbidden for presentation-only exam packages without an explicit server solution manifest. Submissions must proceed through CandidateDeliveryApi.'
      );
    }
    if (paper.paperType === 'DESCRIPTIVE') {
      const descriptiveAnswers = session.userDescriptiveAnswers || {};
      const questions = paper.questions;
      let completedCount = 0;
      const sectionResults: Record<string, SectionResultSummary> = {};

      for (const sec of paper.sections) {
        sectionResults[sec.id] = {
          sectionId: sec.id,
          sectionName: sec.name,
          totalQuestions: sec.questionCount,
          maxMarks: sec.maxMarks,
          attempted: 0,
          correct: 0,
          wrong: 0,
          skipped: 0,
          score: 0,
          accuracy: 0,
          timeSpentSeconds: 0,
        };
      }

      let descScore = 0;
      questions.forEach((q, index) => {
        const text = (descriptiveAnswers[index] || '').trim();
        const secSummary = sectionResults[q.sectionId];
        const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
        const qMarks =
          q.marks !== undefined
            ? q.marks
            : paper.totalMarks && questions.length > 0
            ? paper.totalMarks / questions.length
            : 50;
        if (words > 0) {
          completedCount += 1;
          descScore += qMarks;
          if (secSummary) {
            secSummary.attempted += 1;
            secSummary.correct += 1;
            secSummary.score += qMarks;
            secSummary.accuracy = Math.round((secSummary.correct / secSummary.attempted) * 100);
          }
        } else if (secSummary) {
          secSummary.skipped += 1;
        }
      });

      return {
        sessionId: session.sessionId,
        paperId: paper.id,
        examId: paper.examId,
        paperTitle: paper.title,
        totalQuestions: questions.length,
        maxMarks: paper.totalMarks,
        totalScore: Math.round(descScore * 100) / 100,
        percentage:
          paper.totalMarks > 0
            ? Math.round(((Math.round(descScore * 100) / 100) / paper.totalMarks) * 100)
            : Math.round((completedCount / Math.max(1, questions.length)) * 100),
        accuracy: completedCount > 0 ? 100 : 0,
        correctCount: completedCount,
        wrongCount: 0,
        unansweredCount: questions.length - completedCount,
        timeSpentSeconds: session.elapsedSeconds,
        submittedAt: Date.now(),
        sectionResults,
      };
    }

    const marksPerCorrect = paper.markingScheme.marksPerCorrect;
    const negativeMarks = paper.markingScheme.negativeMarks;

    // If a solution manifest is provided for an isolated presentation paper, merge answers for scoring
    let effectiveQuestions: (CompetitiveQuestion | ExamPresentationQuestion)[] = paper.questions;
    if (manifest && manifest.solutions && manifest.solutions.length > 0) {
      const solMap = new Map<string, ExamSolutionItem>(
        manifest.solutions.map((s) => [s.questionId, s])
      );
      effectiveQuestions = paper.questions.map((q, idx) => {
        const sol = solMap.get(q.id) || manifest.solutions[idx];
        if (!sol) return q;
        return {
          ...q,
          correctAnswer: sol.correctAnswer,
          correctAnswerIndex: sol.correctAnswerIndex,
          correctAnswerSet: sol.correctAnswerSet,
          correctAnswerSets: sol.correctAnswerSets,
          correctAnswerIndices: sol.correctAnswerIndices,
          answerRange: sol.answerRange,
          answerRanges: sol.answerRanges,
          isMta: sol.isMta,
          explanation: sol.explanation,
          modelSolution: sol.modelSolution,
        } as CompetitiveQuestion;
      });
    }

    const questions = effectiveQuestions as CompetitiveQuestion[];

    let totalScore = 0;
    let correctCount = 0;
    let wrongCount = 0;
    let unansweredCount = 0;

    // Track per-section scores
    const sectionResults: Record<string, SectionResultSummary> = {};
    const topicResults: Record<string, TopicResultSummary> = {};
    const difficultyResults: Record<string, DifficultyResultSummary> = {
      EASY: { difficulty: 'EASY', totalQuestions: 0, attempted: 0, correct: 0, wrong: 0, score: 0, accuracy: 0 },
      MEDIUM: { difficulty: 'MEDIUM', totalQuestions: 0, attempted: 0, correct: 0, wrong: 0, score: 0, accuracy: 0 },
      HARD: { difficulty: 'HARD', totalQuestions: 0, attempted: 0, correct: 0, wrong: 0, score: 0, accuracy: 0 },
    };

    for (const sec of paper.sections) {
      sectionResults[sec.id] = {
        sectionId: sec.id,
        sectionName: sec.name,
        totalQuestions: sec.questionCount,
        maxMarks: sec.maxMarks,
        attempted: 0,
        correct: 0,
        wrong: 0,
        skipped: 0,
        score: 0,
        accuracy: 0,
        timeSpentSeconds: 0,
      };
    }

    // Check if Answer Key is unavailable (Section 9 & 31: Paper -> Mock without answers)
    const isPresentation = (paper as any).isPresentationOnly;
    const isAnswerKeyUnavailable =
      paper.answerKeyStatus === 'UNAVAILABLE' ||
      (isPresentation && !manifest) ||
      questions.every(
        (q) =>
          !q.isMta &&
          !q.correctAnswer &&
          (!q.correctAnswerSet || q.correctAnswerSet.length === 0) &&
          !q.answerRange &&
          (!q.answerRanges || q.answerRanges.length === 0) &&
          (q.correctAnswerIndex === undefined || q.correctAnswerIndex === -1)
      );

    if (isAnswerKeyUnavailable) {
      let attemptedCount = 0;
      questions.forEach((q, index) => {
        const secSummary = sectionResults[q.sectionId];
        const isAttempted =
          session.userAnswers[index] !== undefined ||
          (session.userMsqAnswers?.[index] && session.userMsqAnswers[index].length > 0) ||
          (session.userNatAnswers?.[index] && session.userNatAnswers[index].trim().length > 0) ||
          (session.userDescriptiveAnswers?.[index] && session.userDescriptiveAnswers[index].trim().length > 0);

        if (isAttempted) {
          attemptedCount += 1;
          if (secSummary) secSummary.attempted += 1;
        } else {
          if (secSummary) secSummary.skipped += 1;
        }
      });

      return {
        sessionId: session.sessionId,
        paperId: paper.id,
        examId: paper.examId,
        paperTitle: paper.title,
        totalQuestions: paper.totalQuestions,
        maxMarks: paper.totalMarks,
        totalScore: null,
        percentage: null,
        accuracy: null,
        correctCount: null,
        wrongCount: null,
        attemptedCount,
        unansweredCount: questions.length - attemptedCount,
        timeSpentSeconds: session.elapsedSeconds,
        submittedAt: Date.now(),
        sectionResults,
        isScoreCalculated: false,
        scoreStatus: 'PENDING_ANSWER_KEY',
        answerKeyStatus: 'UNAVAILABLE',
        answerKeyVersion: paper.answerKeyVersion,
        scoringConfigVersion: paper.scoringConfigVersion,
      };
    }

    questions.forEach((q, index) => {
      const secSummary = sectionResults[q.sectionId];
      const qMarks = q.marks !== undefined ? q.marks : marksPerCorrect;
      const qNegative =
        q.negativeMarks !== undefined
          ? q.negativeMarks
          : q.questionType === 'MSQ' || q.questionType === 'NAT'
          ? 0
          : negativeMarks;

      // Topic attribution
      const meta = getQuestionTopicMetadata(q, paper.examId, q.sectionName);
      const topicId = meta.primaryTopicId || 'uncategorized';
      const topicName = meta.primaryTopicName || 'Uncategorized';
      if (!topicResults[topicId]) {
        topicResults[topicId] = {
          topicId,
          topicName,
          totalQuestions: 0,
          maxMarks: 0,
          attempted: 0,
          correct: 0,
          wrong: 0,
          skipped: 0,
          score: 0,
          accuracy: 0,
        };
      }
      const topSummary = topicResults[topicId];
      topSummary.totalQuestions += 1;
      topSummary.maxMarks += qMarks;

      const explicitDiff = (q as any).difficulty;
      const diffKey =
        explicitDiff === 'EASY' || explicitDiff === 'MEDIUM' || explicitDiff === 'HARD'
          ? explicitDiff
          : qMarks >= 2
          ? 'HARD'
          : qMarks < 2
          ? 'EASY'
          : 'MEDIUM';
      const diffSummary = difficultyResults[diffKey];
      diffSummary.totalQuestions += 1;

      const recordOutcome = (isCorrect: boolean, isAttempted: boolean) => {
        if (!isAttempted) {
          unansweredCount += 1;
          if (secSummary) secSummary.skipped += 1;
          topSummary.skipped += 1;
          return;
        }

        if (secSummary) secSummary.attempted += 1;
        topSummary.attempted += 1;
        diffSummary.attempted += 1;

        if (isCorrect) {
          correctCount += 1;
          totalScore += qMarks;
          if (secSummary) {
            secSummary.correct += 1;
            secSummary.score += qMarks;
          }
          topSummary.correct += 1;
          topSummary.score += qMarks;
          diffSummary.correct += 1;
          diffSummary.score += qMarks;
        } else {
          wrongCount += 1;
          totalScore -= qNegative;
          if (secSummary) {
            secSummary.wrong += 1;
            secSummary.score -= qNegative;
          }
          topSummary.wrong += 1;
          topSummary.score -= qNegative;
          diffSummary.wrong += 1;
          diffSummary.score -= qNegative;
        }
      };

      if (q.isMta) {
        // Marks to All awarded by official committee
        recordOutcome(true, true);
        return;
      }

      if (!this.hasQuestionKey(q)) {
        // Guard partial answer keys: never deduct negative marks on unkeyed questions
        recordOutcome(false, false);
        return;
      }

      if (q.questionType === 'MSQ') {
        const userMsq = session.userMsqAnswers?.[index] || [];
        if (userMsq.length > 0) {
          const sortedUserLetters = [...userMsq].sort().map((idx) => q.richOptions?.[idx]?.id || ['A', 'B', 'C', 'D'][idx] || String.fromCharCode(65 + idx));
          let isCorrect = false;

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

          recordOutcome(isCorrect, true);
        } else {
          recordOutcome(false, false);
        }
      } else if (q.questionType === 'NAT') {
        const userNat = session.userNatAnswers?.[index];
        const hasEntered = userNat !== undefined && userNat !== null && userNat.trim().length > 0;
        if (hasEntered) {
          const isCorrect = this.isNatAnswerCorrect(userNat, q);
          recordOutcome(isCorrect, true);
        } else {
          recordOutcome(false, false);
        }
      } else {
        // Standard MCQ
        const userChoice = session.userAnswers[index];
        if (userChoice !== undefined && userChoice !== null) {
          recordOutcome(userChoice === q.correctAnswerIndex, true);
        } else {
          recordOutcome(false, false);
        }
      }
    });

    // Calculate accuracy percentage for each section
    for (const secId in sectionResults) {
      const s = sectionResults[secId];
      s.accuracy = s.attempted > 0 ? Math.round((s.correct / s.attempted) * 100) : 0;
      s.score = Math.round(s.score * 100) / 100;
    }

    // Calculate accuracy percentage for each topic
    for (const topId in topicResults) {
      const t = topicResults[topId];
      t.accuracy = t.attempted > 0 ? Math.round((t.correct / t.attempted) * 100) : 0;
      t.score = Math.round(t.score * 100) / 100;
    }

    // Calculate accuracy percentage for difficulty
    for (const dKey in difficultyResults) {
      const d = difficultyResults[dKey];
      d.accuracy = d.attempted > 0 ? Math.round((d.correct / d.attempted) * 100) : 0;
      d.score = Math.round(d.score * 100) / 100;
    }

    const attemptedTotal = correctCount + wrongCount;
    const overallAccuracy = attemptedTotal > 0 ? Math.round((correctCount / attemptedTotal) * 100) : 0;
    const roundedTotalScore = Math.round(totalScore * 100) / 100;
    const percentage = paper.totalMarks > 0 ? Math.round((roundedTotalScore / paper.totalMarks) * 100) : 0;

    return {
      sessionId: session.sessionId,
      paperId: paper.id,
      examId: paper.examId,
      paperTitle: paper.title,
      totalQuestions: paper.totalQuestions,
      maxMarks: paper.totalMarks,
      totalScore: roundedTotalScore,
      percentage,
      accuracy: overallAccuracy,
      correctCount,
      wrongCount,
      attemptedCount: attemptedTotal,
      unansweredCount,
      timeSpentSeconds: session.elapsedSeconds,
      submittedAt: Date.now(),
      sectionResults,
      topicResults,
      difficultyResults,
      isScoreCalculated: true,
      scoreStatus: 'CALCULATED',
      answerKeyStatus: paper.answerKeyStatus || 'AVAILABLE',
      answerKeyVersion: paper.answerKeyVersion || 'v1_official',
      scoringConfigVersion: paper.scoringConfigVersion || 'v1_standard',
    };
  }

  /**
   * Finalize exam attempt: calculate scores, persist to attempt history, and clear active session.
   */
  static submitExamSession(
    session: ExamTestSession,
    paper: ExamPaper | ExamPresentationPaper,
    manifest?: ExamSolutionManifest
  ): ExamTestSession {
    if (
      ((paper as any).isPresentationOnly && (!manifest || !manifest.solutions || manifest.solutions.length === 0)) ||
      session.deliveryMode === 'AUTHORITATIVE' ||
      (paper as any).deliveryMode === 'AUTHORITATIVE'
    ) {
      throw new Error(
        'AUTHORITATIVE_EXAM_PROTECTION: Client-side submission and scoring is strictly forbidden for server-authoritative exam sessions. Submissions must proceed through CandidateDeliveryApi.'
      );
    }
    const result = this.calculateExamResult(session, paper, manifest);

    const completedSession: ExamTestSession = {
      ...session,
      status: 'COMPLETED',
      completedAt: Date.now(),
      result,
    };

    // Save to history and persistent service
    this.saveAttemptToHistory(completedSession);
    ExamSessionService.submitSessionSync(completedSession, result);
    ExamSessionService.submitSession(completedSession, result).catch((err) => {
      console.warn('Non-fatal: persistent submit sync error:', err);
    });
    if ((paper as ExamPaper).isTopicPractice) {
      TopicPracticeCloudSync.savePracticeHistoryRemote(completedSession, paper as ExamPaper).catch(
        (err) => {
          console.warn('Non-fatal: topic practice history cloud sync queued:', err);
        }
      );
    }
    this.clearActiveSession(session.userId);

    return completedSession;
  }

  /**
   * Save completed attempt to user's local history.
   */
  static saveAttemptToHistory(session: ExamTestSession): void {
    try {
      const uid = session.userId || 'guest';
      const scopedKey = `${ATTEMPT_HISTORY_STORAGE_KEY}_${uid}`;
      const history = this.getAttemptHistory(undefined, uid);
      // Prepend recent attempt
      const updated = [session, ...history.filter((s) => s.sessionId !== session.sessionId)].slice(0, 50);
      localStorage.setItem(scopedKey, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save attempt to history', e);
    }
  }

  /**
   * Retrieve attempt history list scoped by userId.
   */
  static getAttemptHistory(paperId?: string, userId?: string): ExamTestSession[] {
    try {
      const uid = userId || 'guest';
      const scopedRaw = localStorage.getItem(`${ATTEMPT_HISTORY_STORAGE_KEY}_${uid}`);
      let history: ExamTestSession[] = scopedRaw ? JSON.parse(scopedRaw) : [];

      if (history.length === 0) {
        const legacyRaw = localStorage.getItem(ATTEMPT_HISTORY_STORAGE_KEY);
        if (legacyRaw) {
          const legacyAll = JSON.parse(legacyRaw) as ExamTestSession[];
          history = userId
            ? legacyAll.filter((s) => !s.userId || s.userId === userId)
            : legacyAll;
        }
      }

      if (paperId) {
        return history.filter((s) => s.paperId === paperId);
      }
      return history;
    } catch (e) {
      console.error('Failed to read attempt history', e);
      return [];
    }
  }
}
