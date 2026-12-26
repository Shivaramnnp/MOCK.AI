import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {

  Clock,
  ChevronLeft,
  ChevronRight,
  Send,
  AlertTriangle,
  RotateCcw,
  CheckCircle2,
  Bookmark,
  Eraser,
  HelpCircle,
  Maximize2,
  Minimize2,
  ShieldAlert,
  ZoomIn,
  X,
  LayoutGrid,
  Flag,
  Info,
  Lock,
} from 'lucide-react';
import {
  SectionalTimerPlan,
  TimerAccommodationMode,
  advanceSectionOnExpiry,
  getActiveSectionIndex,
  isSectionNavigable,
  reconcileSectionalTimer,
  resolveSectionalTimerPlan,
} from '../services/exam/sectionalTimerPolicy';
import { getClassificationTrustLevel } from '../services/practice/topicPracticeService';
import {
  ExamPaper,
  ExamPresentationPaper,
  ExamTestSession,
  QuestionAttemptStatus,
  CompetitiveQuestion,
  UserProfile,
} from '../types';
import { ExamService } from '../services/examService';
import { ExamSessionService } from '../services/examSessionService';
import { LatexRenderer } from '../components/LatexRenderer';
import { StructuredContentRenderer, OptionContentRenderer } from '../components/StructuredContentRenderer';
import { resolveAssetUrl } from '../lib/supabaseContent';
import { ExamAsset } from '../components/ExamAsset';
import { ReportQuestionModal } from '../components/exam/ReportQuestionModal';
import { TopicNavigationMenu } from '../components/exam/TopicNavigationMenu';
import {
  calculateTopicProgress,
  getQuestionTopicMetadata,
} from '../services/taxonomy/topicClassifier';
import { CandidateApiClient } from '../services/uadue/delivery/candidateApiClient';

interface CompetitiveExamPlayerScreenProps {
  paper: ExamPaper | ExamPresentationPaper;
  initialSession?: ExamTestSession | null;
  userId?: string;
  user?: UserProfile | null;
  deliveryApiClient?: CandidateApiClient;
  timerMode?: TimerAccommodationMode;
  onExit: () => void;
  onSubmit: (completedSession: ExamTestSession) => void;
}

function formatExamTime(totalSecs: number): string {
  if (!Number.isFinite(totalSecs) || totalSecs < 0) {
    return '00:00';
  }
  const safeSecs = Math.floor(totalSecs);
  const hours = Math.floor(safeSecs / 3600);
  const minutes = Math.floor((safeSecs % 3600) / 60);
  const seconds = safeSecs % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

// Isolated timer component so 1-second ticks never re-render the entire 2,400-line exam player
const ExamTimerPill: React.FC<{
  sessionRef: React.MutableRefObject<ExamTestSession>;
  sessionId: string;
  isUntimed: boolean;
  isSectionalTimed?: boolean;
  isScribeEligible?: boolean;
  activeSectionIndex?: number;
  activeSectionLabel?: string;
  initialRemaining: number;
  initialElapsed: number;
  timeRemainingRef: React.MutableRefObject<number>;
  elapsedSecondsRef: React.MutableRefObject<number>;
  onExpire: () => void;
}> = React.memo(({
  sessionRef,
  sessionId,
  isUntimed,
  isSectionalTimed = false,
  isScribeEligible = false,
  activeSectionIndex = 0,
  activeSectionLabel,
  initialRemaining,
  initialElapsed,
  timeRemainingRef,
  elapsedSecondsRef,
  onExpire,
}) => {
  const [displayRemaining, setDisplayRemaining] = useState(initialRemaining);
  const [displayElapsed, setDisplayElapsed] = useState(initialElapsed);
  const hasAutoSubmittedRef = useRef(false);

  useEffect(() => {
    hasAutoSubmittedRef.current = false;
    const currentDisplay = isSectionalTimed
      ? ExamSessionService.calculateSectionRemainingSeconds(sessionRef.current)
      : timeRemainingRef.current;
    setDisplayRemaining(currentDisplay);
    setDisplayElapsed(elapsedSecondsRef.current);
  }, [sessionId, activeSectionIndex, isSectionalTimed, sessionRef, timeRemainingRef, elapsedSecondsRef]);

  useEffect(() => {
    if (isUntimed) {
      const timer = setInterval(() => {
        const next = elapsedSecondsRef.current + 1;
        elapsedSecondsRef.current = next;
        setDisplayElapsed(next);
      }, 1000);
      return () => clearInterval(timer);
    }

    const timer = setInterval(() => {
      const overallRemaining = ExamSessionService.calculateRemainingSeconds(sessionRef.current);
      const safeOverall = Number.isFinite(overallRemaining) ? overallRemaining : 0;
      const sectionRemaining = isSectionalTimed
        ? ExamSessionService.calculateSectionRemainingSeconds(sessionRef.current)
        : safeOverall;
      const safeDisplay = Number.isFinite(sectionRemaining) ? sectionRemaining : 0;
      const nextElapsed = elapsedSecondsRef.current + 1;
      timeRemainingRef.current = safeOverall;
      elapsedSecondsRef.current = nextElapsed;
      setDisplayRemaining(safeDisplay);
      setDisplayElapsed(nextElapsed);

      if (safeDisplay <= 0 && !hasAutoSubmittedRef.current) {
        hasAutoSubmittedRef.current = true;
        clearInterval(timer);
        onExpire();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [sessionId, activeSectionIndex, isUntimed, isSectionalTimed, sessionRef, timeRemainingRef, elapsedSecondsRef, onExpire]);

  const criticalThreshold = isSectionalTimed ? 60 : 300;
  const warningThreshold = isSectionalTimed ? 180 : 600;

  return (
    <div
      data-testid="exam-timer-pill"
      className={`flex items-center gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl font-mono text-xs sm:text-sm font-extrabold transition-all shrink-0 ${
        isUntimed
          ? 'bg-brand-primary/10 text-brand-primary border border-brand-primary/20'
          : displayRemaining < criticalThreshold
          ? 'bg-red-500/10 text-red-600 border border-red-500/30 animate-pulse'
          : displayRemaining < warningThreshold
          ? 'bg-amber-500/10 text-amber-600 border border-amber-500/30'
          : 'bg-surface-elev2 dark:bg-darkSurface-elev2 text-surface-text dark:text-darkSurface-text border border-surface-border dark:border-darkSurface-border'
      }`}
    >
      {isSectionalTimed ? (
        <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-brand-primary shrink-0" />
      ) : (
        <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-brand-primary shrink-0" />
      )}
      <span>
        {isUntimed ? (
          <>
            <span className="hidden sm:inline">Elapsed: </span>
            {formatExamTime(displayElapsed)}
            <span className="ml-1 text-[10px] font-sans font-bold uppercase tracking-wider text-brand-primary/80 hidden md:inline">
              (Untimed)
            </span>
          </>
        ) : (
          <>
            <span className="hidden sm:inline">
              {isSectionalTimed
                ? `${activeSectionLabel ? `${activeSectionLabel} • ` : ''}Section Left: `
                : isScribeEligible
                ? 'Scribe • Time Left: '
                : 'Time Left: '}
            </span>
            {formatExamTime(displayRemaining)}
          </>
        )}
      </span>
    </div>
  );
});

export const CompetitiveExamPlayerScreen: React.FC<CompetitiveExamPlayerScreenProps> = ({
  paper,
  initialSession,
  userId = 'guest',
  user,
  deliveryApiClient,
  timerMode = 'standard',
  onExit,
  onSubmit,
}) => {
  // Load existing session or create fresh (reconciling locked sectional timers on mount)
  const initialHydration = useMemo(() => {
    const isAuthPaper = Boolean(
      deliveryApiClient ||
      (paper as any).isPresentationOnly ||
      (paper as any).deliveryMode === 'AUTHORITATIVE' ||
      initialSession?.deliveryMode === 'AUTHORITATIVE'
    );
    let base: ExamTestSession;
    if (initialSession && initialSession.paperId === paper.id) {
      base = initialSession;
    } else {
      const existing = ExamSessionService.getActiveSession(paper.id, userId);
      base = existing || ExamSessionService.createSession(paper, userId, { timerMode });
    }
    const resolvedMode: TimerAccommodationMode = base.timerMode || timerMode || 'standard';
    const plan = isAuthPaper ? null : resolveSectionalTimerPlan(paper, resolvedMode);
    if (plan) {
      const rec = reconcileSectionalTimer(base, plan, Date.now());
      ExamSessionService.saveSessionLocal(rec.session);
      return {
        session: rec.session,
        plan,
        sectionRemaining: rec.sectionRemainingSeconds,
        overallRemaining: rec.overallRemainingSeconds,
        autoAdvancedCount: rec.autoAdvancedCount,
        didFinishOnMount: rec.didFinishExam,
      };
    }
    return {
      session: base,
      plan: null,
      sectionRemaining: ExamSessionService.calculateRemainingSeconds(base),
      overallRemaining: ExamSessionService.calculateRemainingSeconds(base),
      autoAdvancedCount: 0,
      didFinishOnMount: false,
    };
    // Only compute hydration once per paper/session mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paper.id, initialSession?.sessionId, userId]);

  const sectionalPlan: SectionalTimerPlan | null = initialHydration.plan;
  const [session, setSession] = useState<ExamTestSession>(() => initialHydration.session);
  const [sectionNotice, setSectionNotice] = useState<string | null>(() => {
    if (initialHydration.autoAdvancedCount > 0 && initialHydration.plan) {
      const curName =
        initialHydration.plan.sections[getActiveSectionIndex(initialHydration.session, initialHydration.plan)]
          ?.label || 'current section';
      return `${initialHydration.autoAdvancedCount} previous section${initialHydration.autoAdvancedCount > 1 ? 's' : ''} expired and locked while away. Now in ${curName}.`;
    }
    return null;
  });
  const [endOfSectionHint, setEndOfSectionHint] = useState<boolean>(false);

  const [currentIndex, setCurrentIndex] = useState<number>(session.currentQuestionIndex || 0);
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>(() => {
    const answers = { ...(session.userAnswers || {}) };
    if (session.canonicalAnswers) {
      paper.questions.forEach((q, idx) => {
        if (q?.id && session.canonicalAnswers![q.id] !== undefined && typeof session.canonicalAnswers![q.id] === 'number') {
          answers[idx] = session.canonicalAnswers![q.id];
        }
      });
    }
    return answers;
  });
  const [userMsqAnswers, setUserMsqAnswers] = useState<Record<number, number[]>>(() => {
    const answers = { ...(session.userMsqAnswers || {}) };
    if (session.canonicalAnswers) {
      paper.questions.forEach((q, idx) => {
        if (q?.id && Array.isArray(session.canonicalAnswers![q.id])) {
          answers[idx] = session.canonicalAnswers![q.id];
        }
      });
    }
    return answers;
  });
  const [userNatAnswers, setUserNatAnswers] = useState<Record<number, string>>(() => {
    const answers = { ...(session.userNatAnswers || {}) };
    if (session.canonicalAnswers) {
      paper.questions.forEach((q, idx) => {
        if (q?.id && typeof session.canonicalAnswers![q.id] === 'string') {
          answers[idx] = session.canonicalAnswers![q.id];
        }
      });
    }
    return answers;
  });
  const [descriptiveAnswers, setDescriptiveAnswers] = useState<Record<number, string>>(() => {
    const answers = { ...(session.userDescriptiveAnswers || {}) };
    if (session.canonicalAnswers) {
      paper.questions.forEach((q, idx) => {
        if (q?.id && typeof session.canonicalAnswers![q.id] === 'string') {
          answers[idx] = session.canonicalAnswers![q.id];
        }
      });
    }
    return answers;
  });
  const [statuses, setStatuses] = useState<Record<number, QuestionAttemptStatus>>(() => {
    const st = { ...(session.questionStatuses || {}) };
    if (session.canonicalQuestionStatuses) {
      paper.questions.forEach((q, idx) => {
        if (q?.id && session.canonicalQuestionStatuses![q.id]) {
          st[idx] = session.canonicalQuestionStatuses![q.id];
        }
      });
    }
    return st;
  });
  const initialRemaining = ExamSessionService.calculateRemainingSeconds(session);
  const timeRemainingRef = useRef<number>(
    Number.isFinite(initialRemaining) ? initialRemaining : (session.durationSeconds || 3600)
  );
  const sectionTimeRemainingRef = useRef<number>(
    sectionalPlan ? initialHydration.sectionRemaining : timeRemainingRef.current
  );
  const elapsedSecondsRef = useRef<number>(session.elapsedSeconds);
  const sessionRef = useRef<ExamTestSession>(session);
  sessionRef.current = session;
  const [showSubmitModal, setShowSubmitModal] = useState<boolean>(false);
  const [showExitConfirm, setShowExitConfirm] = useState<boolean>(false);
  const [isSavingExit, setIsSavingExit] = useState<boolean>(false);
  const [saveExitError, setSaveExitError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<'saving' | 'saved' | 'error' | 'idle'>('idle');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [zoomImageUrl, setZoomImageUrl] = useState<string | null>(null);
  const [isMobilePaletteOpen, setIsMobilePaletteOpen] = useState<boolean>(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);
  const reportButtonRef = useRef<HTMLButtonElement>(null);

  // Phase 3.6C / 3.6V: Authoritative Delivery Gateway & Fail-Closed Protection
  // CRITICAL ROLLBACK SAFEGUARD: If a session was initiated under authoritative delivery,
  // it is strictly locked into AUTHORITATIVE mode. Disabling VITE_ENABLE_AUTHORITATIVE_DELIVERY
  // or omitting deliveryApiClient will FAIL CLOSED rather than silently degrading to client-side evaluation.
  const isAuthoritativeMode = Boolean(
    deliveryApiClient ||
    (paper as any).isPresentationOnly ||
    (paper as any).deliveryMode === 'AUTHORITATIVE' ||
    initialSession?.deliveryMode === 'AUTHORITATIVE' ||
    session?.deliveryMode === 'AUTHORITATIVE'
  );
  const [deliverySyncStatus, setDeliverySyncStatus] = useState<'SYNCED' | 'PENDING' | 'ERROR' | 'TERMINAL'>('SYNCED');
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);
  const [terminalError, setTerminalError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const isSubmittingRef = useRef<boolean>(false);
  const hasAutoSubmittedRef = useRef<boolean>(false);
  const handleFinalSubmitRef = useRef<() => Promise<void> | void>(() => {});
  const pendingNatDispatchRef = useRef<{
    qId: string;
    value: string;
    timer: ReturnType<typeof setTimeout>;
  } | null>(null);

  // SEC-003: Sanitize questions in memory to withhold answer keys, options, and explanations during the active test session
  const sanitizedQuestions: CompetitiveQuestion[] = useMemo(() => {
    return paper.questions.map((q) => {
      const qAny = q as any;
      const {
        correctAnswer: _ca,
        correctAnswerIndex: _cai,
        correctAnswerSet: _cas,
        correctAnswerSets: _cass,
        correctAnswerIndices: _cais,
        answerRange: _ar,
        answerRanges: _ars,
        explanation: _exp,
        modelSolution: _ms,
        ...safeQ
      } = qAny;
      return {
        ...safeQ,
        rubrics: paper.paperType === 'DESCRIPTIVE' ? q.rubrics : undefined,
      } as CompetitiveQuestion;
    });
  }, [paper.questions, paper.paperType]);

  const questions = sanitizedQuestions;
  const currentQuestion = questions[currentIndex] || questions[0];

  // ENG-001: Intercept browser back navigation to prevent accidental loss of test progress
  useEffect(() => {
    window.history.pushState({ mockaiExam: true }, '', window.location.href);

    const handlePopState = () => {
      window.history.pushState({ mockaiExam: true }, '', window.location.href);
      setShowExitConfirm(true);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      if (pendingNatDispatchRef.current) {
        clearTimeout(pendingNatDispatchRef.current.timer);
        pendingNatDispatchRef.current = null;
      }
    };
  }, []);

  // Subscribe to autosave status
  useEffect(() => {
    return ExamSessionService.subscribeToAutosaveStatus((status) => {
      setSaveStatus(status);
    });
  }, []);

  // Session Recovery & Gateway Initialization Hook
  useEffect(() => {
    if (deliveryApiClient && !deliveryApiClient.getActiveSessionId()) {
      deliveryApiClient
        .initializeSession(paper.id, initialSession?.sessionId)
        .catch((err) => {
          if (CandidateApiClient.isTerminalError(err)) {
            setTerminalError(err.message || 'Session authorization failed');
            setDeliverySyncStatus('TERMINAL');
          } else {
            console.warn('Initial session sync warning:', err);
          }
        });
    }
  }, [deliveryApiClient, paper.id, initialSession?.sessionId]);

  // Reference container to prevent stale closures and timer dependency churn
  const stateRef = useRef({
    currentIndex,
    currentSection: paper.sections[0],
    userAnswers,
    userMsqAnswers,
    userNatAnswers,
    descriptiveAnswers,
    statuses,
    session,
  });

  // Current section determination (locked to activeSectionIndex when sectional timing is enabled)
  const activeSectionIndex = useMemo(() => {
    if (sectionalPlan) {
      return getActiveSectionIndex(session, sectionalPlan);
    }
    const found = paper.sections.findIndex(
      (sec) => currentIndex >= sec.startIndex && currentIndex <= sec.endIndex
    );
    return found >= 0 ? found : 0;
  }, [sectionalPlan, session, paper.sections, currentIndex]);

  const activeSectionRule = sectionalPlan ? sectionalPlan.sections[activeSectionIndex] : null;
  const isFinalSection = sectionalPlan ? activeSectionIndex >= sectionalPlan.sections.length - 1 : true;
  const lockedSectionIdsSet = useMemo(
    () => new Set<string>(session.lockedSectionIds || []),
    [session.lockedSectionIds]
  );

  const currentSection = useMemo(() => {
    if (activeSectionRule) {
      return (
        paper.sections.find((sec) => sec.id === activeSectionRule.sectionId) ||
        paper.sections[activeSectionIndex] ||
        paper.sections[0]
      );
    }
    return (
      paper.sections.find(
        (sec) => currentIndex >= sec.startIndex && currentIndex <= sec.endIndex
      ) || paper.sections[0]
    );
  }, [activeSectionRule, activeSectionIndex, paper.sections, currentIndex]);

  // ── Topic Navigation State (NAV-001) ──────────────────────────────────────
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);

  // Compute topic progress summaries for the current section
  const {
    topics: sectionTopics,
    allTotal: topicAllTotal,
    allAttempted: topicAllAttempted,
    allReview: topicAllReview,
  } = useMemo(() => {
    const bookmarksRecord: Record<number, boolean> = {};
    Object.entries(statuses).forEach(([idxStr, st]) => {
      const idx = Number(idxStr);
      if (st === 'MARKED_FOR_REVIEW' || st === 'ANSWERED_AND_MARKED_FOR_REVIEW') {
        bookmarksRecord[idx] = true;
      }
    });

    const mergedAnswers: Record<number, any> = { ...userAnswers };
    Object.entries(userMsqAnswers).forEach(([idx, val]) => {
      if (val && val.length > 0) mergedAnswers[Number(idx)] = val;
    });
    Object.entries(userNatAnswers).forEach(([idx, val]) => {
      if (val !== undefined && val !== null && val !== '') mergedAnswers[Number(idx)] = val;
    });
    Object.entries(descriptiveAnswers).forEach(([idx, val]) => {
      if (val && val.trim().length > 0) mergedAnswers[Number(idx)] = val;
    });

    return calculateTopicProgress(
      questions,
      mergedAnswers,
      bookmarksRecord,
      paper.examId,
      currentSection?.id || 'general'
    );
  }, [
    questions,
    userAnswers,
    userMsqAnswers,
    userNatAnswers,
    descriptiveAnswers,
    statuses,
    paper.examId,
    currentSection.id,
  ]);

  // Reset selected topic if it doesn't exist in current section
  useEffect(() => {
    if (selectedTopicId && !sectionTopics.some((t) => t.topicId === selectedTopicId)) {
      setSelectedTopicId(null);
    }
  }, [currentSection.id, sectionTopics, selectedTopicId]);

  // Set of question indices belonging to the selected topic
  const matchingTopicIndices = useMemo(() => {
    if (!selectedTopicId) return null;
    const topic = sectionTopics.find((t) => t.topicId === selectedTopicId);
    return topic ? new Set(topic.questionIndices) : null;
  }, [selectedTopicId, sectionTopics]);

  const activeTopic = useMemo(() => {
    return sectionTopics.find((t) => t.topicId === selectedTopicId) || null;
  }, [sectionTopics, selectedTopicId]);

  const currentQuestionTopic = useMemo(() => {
    if (!currentQuestion) return null;
    return getQuestionTopicMetadata(currentQuestion, paper.examId, currentQuestion.sectionName);
  }, [currentQuestion, paper.examId]);

  // Keep stateRef synchronously up-to-date on each render
  useEffect(() => {
    stateRef.current = {
      currentIndex,
      currentSection,
      userAnswers,
      userMsqAnswers,
      userNatAnswers,
      descriptiveAnswers,
      statuses,
      session,
    };
  });

  // Get authoritative complete session state snapshot
  const getCurrentSessionSnapshot = useCallback(
    (overrides?: Partial<ExamTestSession>): ExamTestSession => {
      const cur = stateRef.current;
      const canonicalAnswers: Record<string, any> = { ...(cur.session.canonicalAnswers || {}) };
      const canonicalStatuses: Record<string, QuestionAttemptStatus> = {
        ...(cur.session.canonicalQuestionStatuses || {}),
      };

      questions.forEach((q, idx) => {
        if (!q?.id) return;
        if (cur.statuses[idx]) {
          canonicalStatuses[q.id] = cur.statuses[idx];
        }
        if (q.questionType === 'MSQ' && cur.userMsqAnswers[idx]) {
          canonicalAnswers[q.id] = cur.userMsqAnswers[idx];
        } else if (q.questionType === 'NAT' && cur.userNatAnswers[idx]) {
          canonicalAnswers[q.id] = cur.userNatAnswers[idx];
        } else if (paper.paperType === 'DESCRIPTIVE' && cur.descriptiveAnswers[idx]) {
          canonicalAnswers[q.id] = cur.descriptiveAnswers[idx];
        } else if (cur.userAnswers[idx] !== undefined && cur.userAnswers[idx] !== null) {
          canonicalAnswers[q.id] = cur.userAnswers[idx];
        }
      });

      return {
        ...cur.session,
        currentQuestionIndex: cur.currentIndex,
        currentSectionId: cur.currentSection?.id || cur.session.currentSectionId,
        userAnswers: cur.userAnswers,
        userMsqAnswers: cur.userMsqAnswers,
        userNatAnswers: cur.userNatAnswers,
        userDescriptiveAnswers: cur.descriptiveAnswers,
        questionStatuses: cur.statuses,
        canonicalAnswers,
        canonicalQuestionStatuses: canonicalStatuses,
        timeRemainingSeconds: timeRemainingRef.current,
        ...(sectionalPlan
          ? {
              sectionalTimerEnabled: true,
              timerMode: sectionalPlan.mode,
              activeSectionIndex: getActiveSectionIndex(cur.session, sectionalPlan),
              sectionTimeRemainingSeconds: ExamSessionService.calculateSectionRemainingSeconds(cur.session),
            }
          : {}),
        elapsedSeconds: elapsedSecondsRef.current,
        deliveryMode: isAuthoritativeMode ? 'AUTHORITATIVE' : (cur.session.deliveryMode || 'CLIENT'),
        ...overrides,
      };
    },
    [questions, paper.paperType, isAuthoritativeMode]
  );

  // Auto-sync session state to storage (kept for backwards-compatibility without dependency churn)
  const syncToStorage = useCallback(
    (overrides?: Partial<ExamTestSession>) => {
      const snapshot = getCurrentSessionSnapshot(overrides);
      setSession(snapshot);
      ExamSessionService.saveSessionLocal(snapshot);
      ExamSessionService.queueAutosave(snapshot);
    },
    [getCurrentSessionSnapshot]
  );

  // Flush on unload to prevent data loss on sudden browser close
  useEffect(() => {
    const handleBeforeUnload = () => {
      const snapshot = getCurrentSessionSnapshot();
      ExamSessionService.saveSessionLocal(snapshot);
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [getCurrentSessionSnapshot]);

  // Stable callback fired once by ExamTimerPill when section or exam countdown reaches zero
  const handleTimerExpire = useCallback(() => {
    if (sectionalPlan && !isAuthoritativeMode) {
      const snapshot = getCurrentSessionSnapshot();
      const { nextSession, didFinishExam, lockedSectionName, nextSectionName } =
        advanceSectionOnExpiry(snapshot, sectionalPlan, Date.now());

      if (didFinishExam) {
        if (!hasAutoSubmittedRef.current) {
          hasAutoSubmittedRef.current = true;
          sessionRef.current = nextSession;
          setSession(nextSession);
          timeRemainingRef.current = 0;
          sectionTimeRemainingRef.current = 0;
          handleFinalSubmitRef.current();
        }
        return;
      }

      sessionRef.current = nextSession;
      timeRemainingRef.current = nextSession.timeRemainingSeconds;
      sectionTimeRemainingRef.current = nextSession.sectionTimeRemainingSeconds || 0;
      setSession(nextSession);
      setStatuses(nextSession.questionStatuses);
      setCurrentIndex(nextSession.currentQuestionIndex);
      setSelectedTopicId(null);
      setEndOfSectionHint(false);
      setSectionNotice(
        `Time's up for ${lockedSectionName} — answers saved and locked. Now in ${nextSectionName || 'next section'}.`
      );
      ExamSessionService.saveSessionLocal(nextSession);
      ExamSessionService.triggerRemoteCheckpoint(nextSession, 'section');
      return;
    }

    if (!hasAutoSubmittedRef.current) {
      hasAutoSubmittedRef.current = true;
      handleFinalSubmitRef.current();
    }
  }, [sectionalPlan, isAuthoritativeMode, getCurrentSessionSnapshot]);

  // Auto-submit immediately if all locked sections already expired before reopening
  useEffect(() => {
    if (initialHydration.didFinishOnMount && !hasAutoSubmittedRef.current) {
      hasAutoSubmittedRef.current = true;
      handleFinalSubmitRef.current();
    }
  }, [initialHydration.didFinishOnMount]);

  // Scalable adaptive heartbeat: 60 seconds with ±10s randomized jitter (ONLY fires if isDirty === true)
  useEffect(() => {
    const stopHeartbeat = ExamSessionService.startHeartbeat(() => {
      return getCurrentSessionSnapshot();
    });
    return stopHeartbeat;
  }, [getCurrentSessionSnapshot]);

  // Format timer HH:MM:SS (shared helper avoids recreation per render)
  const formatTime = formatExamTime;

  // Fullscreen toggle
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const dispatchNatToApi = useCallback(
    (qId: string, rawValue: string) => {
      if (!deliveryApiClient || !qId) return Promise.resolve();
      const trimmed = rawValue.trim();
      setDeliverySyncStatus('PENDING');
      setPendingSyncCount((prev) => prev + 1);

      const dispatchPromise =
        trimmed !== ''
          ? deliveryApiClient.recordNatAnswer(qId, trimmed)
          : deliveryApiClient.clearOption(qId);

      return dispatchPromise
        .then(() => {
          const count = deliveryApiClient.getPendingAnswersCount();
          setPendingSyncCount(count);
          if (count === 0) {
            setDeliverySyncStatus('SYNCED');
          }
        })
        .catch((err) => {
          if (CandidateApiClient.isTerminalError(err)) {
            setTerminalError(err.message || 'Session lease revoked or expired.');
            setDeliverySyncStatus('TERMINAL');
          } else {
            setDeliverySyncStatus('PENDING');
            setPendingSyncCount(deliveryApiClient.getPendingAnswersCount());
          }
        });
    },
    [deliveryApiClient]
  );

  const flushPendingNatDispatch = useCallback(async () => {
    const pending = pendingNatDispatchRef.current;
    if (pending) {
      clearTimeout(pending.timer);
      pendingNatDispatchRef.current = null;
      await dispatchNatToApi(pending.qId, pending.value);
    }
  }, [dispatchNatToApi]);

  const computeStatusWithAnswer = (
    prevStatus: QuestionAttemptStatus | undefined,
    hasAnswer: boolean
  ): QuestionAttemptStatus => {
    const isMarked =
      prevStatus === 'MARKED_FOR_REVIEW' || prevStatus === 'ANSWERED_AND_MARKED_FOR_REVIEW';
    if (hasAnswer) {
      return isMarked ? 'ANSWERED_AND_MARKED_FOR_REVIEW' : 'ANSWERED';
    }
    return isMarked ? 'MARKED_FOR_REVIEW' : 'NOT_ANSWERED';
  };

  // Question navigation handler
  const jumpToQuestion = (targetIndex: number, currentStatusesMap?: Record<number, QuestionAttemptStatus>) => {
    if (targetIndex < 0 || targetIndex >= questions.length) return;
    if (
      activeSectionRule &&
      (targetIndex < activeSectionRule.startIndex || targetIndex > activeSectionRule.endIndex)
    ) {
      return;
    }
    void flushPendingNatDispatch();
    setEndOfSectionHint(false);

    const baseStatuses = currentStatusesMap || statuses;
    let nextStatuses = baseStatuses;
    if (baseStatuses[targetIndex] === 'NOT_VISITED') {
      nextStatuses = { ...baseStatuses, [targetIndex]: 'NOT_ANSWERED' };
    }
    setStatuses(nextStatuses);

    setCurrentIndex(targetIndex);

    const snapshot = getCurrentSessionSnapshot({
      currentQuestionIndex: targetIndex,
      questionStatuses: nextStatuses,
    });
    ExamSessionService.saveSessionLocal(snapshot);

    // Milestone checkpoint: Sync to remote cloud every 20 answered questions
    let answered = 0;
    for (const st of Object.values(nextStatuses)) {
      if (st === 'ANSWERED' || st === 'ANSWERED_AND_MARKED_FOR_REVIEW') {
        answered++;
      }
    }
    if (answered > 0 && answered % 20 === 0) {
      ExamSessionService.triggerRemoteCheckpoint(snapshot, 'checkpoint');
    }
  };

  // Jump to first question in selected topic
  const handleJumpToFirstInTopic = useCallback(
    (topicId: string) => {
      const topic = sectionTopics.find((t) => t.topicId === topicId);
      if (topic && topic.questionIndices.length > 0) {
        jumpToQuestion(topic.questionIndices[0]);
      }
    },
    [sectionTopics, jumpToQuestion]
  );

  // Select option (MCQ)
  const handleSelectOption = (optionIndex: number) => {
    if (terminalError) {
      console.warn('Action blocked: Exam session is locked due to terminal condition:', terminalError);
      return;
    }
    ExamSessionService.markDirty();
    const q = questions[currentIndex];
    if (deliveryApiClient && q?.id) {
      const optId = q.richOptions?.[optionIndex]?.id || `opt_${optionIndex}`;
      setDeliverySyncStatus('PENDING');
      setPendingSyncCount((prev) => prev + 1);
      deliveryApiClient
        .selectOption(q.id, optId)
        .then(() => {
          const count = deliveryApiClient.getPendingAnswersCount();
          setPendingSyncCount(count);
          if (count === 0) {
            setDeliverySyncStatus('SYNCED');
          }
        })
        .catch((err) => {
          if (CandidateApiClient.isTerminalError(err)) {
            setTerminalError(err.message || 'Session lease revoked or expired.');
            setDeliverySyncStatus('TERMINAL');
          } else {
            setDeliverySyncStatus('PENDING');
            setPendingSyncCount(deliveryApiClient.getPendingAnswersCount());
          }
        });
    }
    const updatedAnswers = { ...stateRef.current.userAnswers, [currentIndex]: optionIndex };
    const nextStatuses: Record<number, QuestionAttemptStatus> = {
      ...stateRef.current.statuses,
      [currentIndex]: computeStatusWithAnswer(stateRef.current.statuses[currentIndex], true),
    };
    setUserAnswers(updatedAnswers);
    setStatuses(nextStatuses);
    ExamSessionService.saveSessionLocal(
      getCurrentSessionSnapshot({ userAnswers: updatedAnswers, questionStatuses: nextStatuses })
    );
  };

  // Toggle MSQ option
  const handleToggleMsqOption = (optionIndex: number) => {
    if (terminalError) {
      console.warn('Action blocked: Exam session is locked due to terminal condition:', terminalError);
      return;
    }
    ExamSessionService.markDirty();
    const current = stateRef.current.userMsqAnswers[currentIndex] || [];
    const exists = current.includes(optionIndex);
    const updatedSelection = exists
      ? current.filter((i) => i !== optionIndex)
      : [...current, optionIndex].sort((a, b) => a - b);

    const updatedMsq = { ...stateRef.current.userMsqAnswers, [currentIndex]: updatedSelection };
    const nextStatuses: Record<number, QuestionAttemptStatus> = {
      ...stateRef.current.statuses,
      [currentIndex]: computeStatusWithAnswer(
        stateRef.current.statuses[currentIndex],
        updatedSelection.length > 0
      ),
    };
    setUserMsqAnswers(updatedMsq);
    setStatuses(nextStatuses);
    ExamSessionService.saveSessionLocal(
      getCurrentSessionSnapshot({ userMsqAnswers: updatedMsq, questionStatuses: nextStatuses })
    );

    const q = questions[currentIndex];
    if (deliveryApiClient && q?.id) {
      setDeliverySyncStatus('PENDING');
      setPendingSyncCount((prev) => prev + 1);

      const optionIds = updatedSelection.map(
        (idx) => q.richOptions?.[idx]?.id || ['A', 'B', 'C', 'D'][idx] || `opt_${idx}`
      );

      const dispatchPromise =
        optionIds.length > 0
          ? deliveryApiClient.selectMsqOptions(q.id, optionIds)
          : deliveryApiClient.clearOption(q.id);

      dispatchPromise
        .then(() => {
          const count = deliveryApiClient.getPendingAnswersCount();
          setPendingSyncCount(count);
          if (count === 0) {
            setDeliverySyncStatus('SYNCED');
          }
        })
        .catch((err) => {
          if (CandidateApiClient.isTerminalError(err)) {
            setTerminalError(err.message || 'Session lease revoked or expired.');
            setDeliverySyncStatus('TERMINAL');
          } else {
            setDeliverySyncStatus('PENDING');
            setPendingSyncCount(deliveryApiClient.getPendingAnswersCount());
          }
        });
    }
  };

  // NAT input change
  const handleNatChange = (value: string) => {
    if (terminalError) {
      console.warn('Action blocked: Exam session is locked due to terminal condition:', terminalError);
      return;
    }
    ExamSessionService.markDirty();
    const updatedNat = {
      ...stateRef.current.userNatAnswers,
      [currentIndex]: value,
    };
    const hasNatValue = value.trim().length > 0;
    const nextStatuses: Record<number, QuestionAttemptStatus> = {
      ...stateRef.current.statuses,
      [currentIndex]: computeStatusWithAnswer(stateRef.current.statuses[currentIndex], hasNatValue),
    };
    setUserNatAnswers(updatedNat);
    setStatuses(nextStatuses);
    ExamSessionService.saveSessionLocal(
      getCurrentSessionSnapshot({ userNatAnswers: updatedNat, questionStatuses: nextStatuses })
    );

    const q = questions[currentIndex];
    if (deliveryApiClient && q?.id) {
      setDeliverySyncStatus('PENDING');
      if (pendingNatDispatchRef.current) {
        const prevPending = pendingNatDispatchRef.current;
        clearTimeout(prevPending.timer);
        if (prevPending.qId !== q.id) {
          void dispatchNatToApi(prevPending.qId, prevPending.value);
        }
      }
      const qId = q.id;
      const timer = setTimeout(() => {
        if (pendingNatDispatchRef.current?.timer === timer) {
          pendingNatDispatchRef.current = null;
        }
        void dispatchNatToApi(qId, value);
      }, 350);
      pendingNatDispatchRef.current = { qId, value, timer };
    }
  };

  // Check if current question has an answer
  const checkHasAnswer = (idx: number) => {
    const q = questions[idx];
    if (!q) return false;
    if (paper.paperType === 'DESCRIPTIVE') {
      return (descriptiveAnswers[idx] || '').trim().length > 0;
    }
    if (q.questionType === 'MSQ') {
      return (userMsqAnswers[idx] || []).length > 0;
    }
    if (q.questionType === 'NAT') {
      return (userNatAnswers[idx] || '').trim().length > 0;
    }
    return userAnswers[idx] !== undefined && userAnswers[idx] !== null;
  };

  // Clear response
  const handleClearResponse = () => {
    if (terminalError) return;
    ExamSessionService.markDirty();

    const q = questions[currentIndex];
    if (pendingNatDispatchRef.current && q?.id && pendingNatDispatchRef.current.qId === q.id) {
      clearTimeout(pendingNatDispatchRef.current.timer);
      pendingNatDispatchRef.current = null;
    }

    if (deliveryApiClient && q?.id) {
      setDeliverySyncStatus('PENDING');
      setPendingSyncCount((prev) => prev + 1);
      deliveryApiClient
        .clearOption(q.id)
        .then(() => {
          const count = deliveryApiClient.getPendingAnswersCount();
          setPendingSyncCount(count);
          if (count === 0) {
            setDeliverySyncStatus('SYNCED');
          }
        })
        .catch((err) => {
          if (CandidateApiClient.isTerminalError(err)) {
            setTerminalError(err.message || 'Session lease revoked or expired.');
            setDeliverySyncStatus('TERMINAL');
          } else {
            setDeliverySyncStatus('PENDING');
            setPendingSyncCount(deliveryApiClient.getPendingAnswersCount());
          }
        });
    }

    const updatedAnswers = { ...stateRef.current.userAnswers };
    delete updatedAnswers[currentIndex];
    const updatedMsq = { ...stateRef.current.userMsqAnswers };
    delete updatedMsq[currentIndex];
    const updatedNat = { ...stateRef.current.userNatAnswers };
    delete updatedNat[currentIndex];
    const updatedDescriptive = { ...stateRef.current.descriptiveAnswers };
    delete updatedDescriptive[currentIndex];

    const nextStatuses: Record<number, QuestionAttemptStatus> = {
      ...stateRef.current.statuses,
      [currentIndex]: computeStatusWithAnswer(stateRef.current.statuses[currentIndex], false),
    };

    setUserAnswers(updatedAnswers);
    setUserMsqAnswers(updatedMsq);
    setUserNatAnswers(updatedNat);
    setDescriptiveAnswers(updatedDescriptive);
    setStatuses(nextStatuses);

    ExamSessionService.saveSessionLocal(
      getCurrentSessionSnapshot({
        userAnswers: updatedAnswers,
        userMsqAnswers: updatedMsq,
        userNatAnswers: updatedNat,
        userDescriptiveAnswers: updatedDescriptive,
        questionStatuses: nextStatuses,
      })
    );
  };

  // Save & Next
  const handleSaveAndNext = () => {
    ExamSessionService.markDirty();
    const hasAnswer = checkHasAnswer(currentIndex);
    const nextStatuses: Record<number, QuestionAttemptStatus> = {
      ...statuses,
      [currentIndex]: hasAnswer ? 'ANSWERED' : 'NOT_ANSWERED',
    };

    setStatuses(nextStatuses);

    const maxIndex = activeSectionRule ? activeSectionRule.endIndex : questions.length - 1;
    if (currentIndex < maxIndex) {
      jumpToQuestion(currentIndex + 1, nextStatuses);
    } else {
      if (activeSectionRule && !isFinalSection) {
        setEndOfSectionHint(true);
      }
      const snapshot = getCurrentSessionSnapshot({ questionStatuses: nextStatuses });
      ExamSessionService.saveSessionLocal(snapshot);
    }
  };

  // Mark for Review & Next
  const handleMarkForReviewAndNext = () => {
    ExamSessionService.markDirty();
    const hasAnswer = checkHasAnswer(currentIndex);
    const nextStatuses: Record<number, QuestionAttemptStatus> = {
      ...statuses,
      [currentIndex]: hasAnswer
        ? 'ANSWERED_AND_MARKED_FOR_REVIEW'
        : 'MARKED_FOR_REVIEW',
    };

    setStatuses(nextStatuses);

    const maxIndex = activeSectionRule ? activeSectionRule.endIndex : questions.length - 1;
    if (currentIndex < maxIndex) {
      jumpToQuestion(currentIndex + 1, nextStatuses);
    } else {
      if (activeSectionRule && !isFinalSection) {
        setEndOfSectionHint(true);
      }
      const snapshot = getCurrentSessionSnapshot({ questionStatuses: nextStatuses });
      ExamSessionService.saveSessionLocal(snapshot);
    }
  };

  // A11Y-001: Standard CBT Keyboard Navigation (1-4 / A-D for options, Enter for Save & Next, Esc for modal dismiss)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Escape key dismisses open overlays
      if (e.key === 'Escape') {
        if (zoomImageUrl) {
          setZoomImageUrl(null);
          return;
        }
        if (showSubmitModal) {
          setShowSubmitModal(false);
          return;
        }
        if (showExitConfirm) {
          setShowExitConfirm(false);
          return;
        }
        if (isMobilePaletteOpen) {
          setIsMobilePaletteOpen(false);
          return;
        }
      }

      // Do NOT intercept keys when user is typing inside an input or textarea
      const target = document.activeElement;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        (target as HTMLElement)?.isContentEditable
      ) {
        return;
      }

      // Do NOT intercept if modifier keys are active
      if (e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

      // 2. Option Selection: 1-4 or A-D
      const key = e.key.toUpperCase();
      const optionMap: Record<string, number> = {
        '1': 0, 'A': 0,
        '2': 1, 'B': 1,
        '3': 2, 'C': 2,
        '4': 3, 'D': 3,
      };

      if (optionMap[key] !== undefined) {
        const optIdx = optionMap[key];
        if (currentQuestion?.options && optIdx < currentQuestion.options.length) {
          if (currentQuestion.questionType === 'MSQ') {
            handleToggleMsqOption(optIdx);
          } else if (currentQuestion.questionType !== 'NAT' && paper.paperType !== 'DESCRIPTIVE') {
            handleSelectOption(optIdx);
          }
        }
        return;
      }

      // 3. Enter key: Save & Next
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSaveAndNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    zoomImageUrl,
    showSubmitModal,
    showExitConfirm,
    isMobilePaletteOpen,
    currentQuestion,
    handleToggleMsqOption,
    handleSelectOption,
    handleSaveAndNext,
    paper.paperType,
  ]);

  // Section switcher (strictly locked when sectional timing is active)
  const handleSelectSection = (sectionId: string) => {
    if (sectionalPlan && !isSectionNavigable(sectionalPlan, activeSectionIndex, sectionId)) {
      return;
    }
    const targetSection = paper.sections.find((s) => s.id === sectionId);
    if (targetSection) {
      jumpToQuestion(targetSection.startIndex);
      const snapshot = getCurrentSessionSnapshot({
        currentQuestionIndex: targetSection.startIndex,
        currentSectionId: sectionId,
      });
      // Section boundary checkpoint: Trigger remote cloud synchronization
      ExamSessionService.triggerRemoteCheckpoint(snapshot, 'section');
    }
  };

  // Final Submission
  const handleFinalSubmit = useCallback(async () => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      const snapshot = getCurrentSessionSnapshot();

      if (isAuthoritativeMode) {
        if (pendingNatDispatchRef.current) {
          await flushPendingNatDispatch();
        }
        if (!deliveryApiClient) {
          isSubmittingRef.current = false;
          setIsSubmitting(false);
          setSubmitError(
            'AUTHORITATIVE_DELIVERY_REQUIRED: This exam attempt was initiated under Server-Authoritative delivery. Silent fallback to client-side scoring is strictly prohibited. Your responses are preserved in the authoritative cloud ledger. Please contact administrator or re-enable authoritative delivery.'
          );
          return;
        }
        if (terminalError) {
          isSubmittingRef.current = false;
          setIsSubmitting(false);
          setSubmitError(
            `Cannot submit: Examination session is locked due to terminal condition (${terminalError}).`
          );
          return;
        }

        setSubmitError(null);
        try {
          await deliveryApiClient.submitExam();
          const authoritativeResult = await deliveryApiClient.getResult();
          snapshot.result = authoritativeResult;
          snapshot.status = 'COMPLETED';
          snapshot.completedAt = Date.now();
          setIsSubmitting(false);
          setShowSubmitModal(false);
          onSubmit(snapshot);
          return;
        } catch (err: any) {
          isSubmittingRef.current = false;
          setIsSubmitting(false);
          if (CandidateApiClient.isTerminalError(err)) {
            const errMsg = err.message || 'Session terminated on server.';
            setTerminalError(errMsg);
            setDeliverySyncStatus('TERMINAL');
            setSubmitError(`Session error: ${errMsg}`);
          } else {
            setSubmitError(
              `Submission synchronization failed: ${err.message || 'Network error'}. Your local answers are preserved. Please verify network connectivity and click Retry Submission.`
            );
          }
          return;
        }
      }

      const completed = ExamService.submitExamSession(snapshot, paper);
      setIsSubmitting(false);
      setShowSubmitModal(false);
      onSubmit(completed);
    } catch (err: any) {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      setSubmitError(err?.message || 'Unexpected error during submission.');
    }
  }, [getCurrentSessionSnapshot, flushPendingNatDispatch, paper, onSubmit, deliveryApiClient, isAuthoritativeMode, terminalError]);

  handleFinalSubmitRef.current = handleFinalSubmit;

  // Save & Exit handler: Flushes pending changes, sets status to 'PAUSED', persists and exits
  const handleSaveAndExit = useCallback(async () => {
    setIsSavingExit(true);
    setSaveExitError(null);
    try {
      await flushPendingNatDispatch();
      if (isAuthoritativeMode && deliveryApiClient) {
        try {
          await deliveryApiClient.pauseSession();
        } catch (pauseErr: any) {
          setIsSavingExit(false);
          if (CandidateApiClient.isTerminalError(pauseErr)) {
            if (pauseErr.message?.includes('PAUSE_LIMIT_EXCEEDED') || pauseErr.code === 'PAUSE_LIMIT_EXCEEDED') {
              setSaveExitError('Pause limit exceeded: Maximum 3 pauses allowed for this official exam.');
              return;
            }
            setSaveExitError(`Cannot pause session: ${pauseErr.message || 'Session locked'}`);
            return;
          }
          setSaveExitError(
            `Cannot pause authoritative exam timer on server (${pauseErr?.message || 'network unavailable'}). Retry or stay in exam so your timer is not lost.`
          );
          return;
        }
      }
      const snapshot = getCurrentSessionSnapshot();
      await ExamSessionService.saveAndExit(snapshot);
      setIsSavingExit(false);
      setShowExitConfirm(false);
      onExit();
    } catch (err: any) {
      console.error('Failed to save & exit test session:', err);
      setIsSavingExit(false);
      setSaveExitError(err?.message || 'Failed to save session state');
    }
  }, [getCurrentSessionSnapshot, onExit, isAuthoritativeMode, deliveryApiClient]);

  // Status statistics for palette and modal
  const paletteStats = useMemo(() => {
    let answered = 0;
    let notAnswered = 0;
    let notVisited = 0;
    let markedForReview = 0;
    let answeredAndMarked = 0;

    for (let i = 0; i < questions.length; i++) {
      const st = statuses[i] || 'NOT_VISITED';
      if (st === 'ANSWERED') answered++;
      else if (st === 'NOT_ANSWERED') notAnswered++;
      else if (st === 'MARKED_FOR_REVIEW') markedForReview++;
      else if (st === 'ANSWERED_AND_MARKED_FOR_REVIEW') answeredAndMarked++;
      else notVisited++;
    }

    return { answered, notAnswered, notVisited, markedForReview, answeredAndMarked };
  }, [statuses, questions.length]);

  if (!currentQuestion || questions.length === 0) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B0F19] text-surface-text dark:text-darkSurface-text flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-white dark:bg-darkSurface border border-surface-border dark:border-darkSurface-border p-6 text-center space-y-4 shadow-card">
          <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
          <h2 className="text-lg font-bold">No Questions Available in This Paper</h2>
          <p className="text-xs text-surface-muted dark:text-darkSurface-muted">
            The selected paper currently contains zero playable questions. Please return to the exam catalog and choose another paper.
          </p>
          <button
            type="button"
            onClick={onExit}
            className="px-4 py-2 rounded-xl bg-brand-primary text-white text-xs font-bold hover:bg-brand-primary/90 transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B0F19] text-surface-text dark:text-darkSurface-text flex flex-col select-none overflow-x-hidden">
      {/* Fail-Closed Terminal Lock Banner */}
      {terminalError && (
        <div className="bg-red-600 text-white px-4 py-2.5 flex items-center justify-between text-xs font-semibold sticky top-0 z-50 shadow-md">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>SESSION LOCKED: {terminalError}</span>
          </div>
          <span className="text-[10px] uppercase tracking-wider bg-red-700/80 px-2 py-0.5 rounded font-mono">Fail-Closed Protected</span>
        </div>
      )}

      {/* ── Official Examination Header ─────────────────────────────── */}
      <header className="sticky top-0 z-30 bg-white dark:bg-darkSurface-elev1 border-b border-surface-border dark:border-darkSurface-border px-3 sm:px-4 py-2.5 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-brand-primary/10 text-brand-primary flex items-center justify-center font-bold text-xs uppercase shrink-0">
              {paper.examId === 'gate' ? 'GATE' : 'SSC'}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-xs sm:text-sm font-bold font-display truncate">
                {paper.title}
              </h1>
              <p className="text-[10px] text-surface-muted dark:text-darkSurface-muted hidden sm:block truncate">
                {paper.examId === 'gate'
                  ? 'IIT Roorkee / IISc • Graduate Aptitude Test in Engineering'
                  : 'Staff Selection Commission • Computer Based Examination'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Authoritative Delivery Sync Status */}
            {isAuthoritativeMode && (
              <>
                {!deliveryApiClient && (
                  <div
                    className="flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20"
                    title="Authoritative Delivery Gateway required. Client evaluation locked."
                  >
                    <ShieldAlert className="w-3.5 h-3.5 text-red-500" />
                    <span className="hidden sm:inline">Gateway Locked</span>
                  </div>
                )}
                {deliverySyncStatus === 'PENDING' && (
                  <div
                    className="flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                    title={`${pendingSyncCount} answer selection(s) queued for synchronization`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                    <span>Syncing ({pendingSyncCount})</span>
                  </div>
                )}
                {deliverySyncStatus === 'TERMINAL' && (
                  <div
                    className="flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20"
                    title="Session is locked due to terminal condition"
                  >
                    <ShieldAlert className="w-3.5 h-3.5 text-red-500" />
                    <span className="hidden sm:inline">Session Locked</span>
                  </div>
                )}
              </>
            )}

            {/* Autosave Status Indicator */}
            <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-lg bg-surface-elev1 dark:bg-darkSurface-elev2 border border-surface-border dark:border-darkSurface-border">
              {saveStatus === 'saving' && (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-primary animate-ping" />
                  <span className="text-surface-muted">Saving...</span>
                </>
              )}
              {saveStatus === 'saved' && (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="text-emerald-600 dark:text-emerald-400">Saved</span>
                </>
              )}
              {saveStatus === 'error' && (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                  <span className="text-amber-600 dark:text-amber-400">Saved offline</span>
                </>
              )}
              {saveStatus === 'idle' && (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-surface-muted/60" />
                  <span className="text-surface-muted">Saved</span>
                </>
              )}
            </div>

            {/* Countdown / Elapsed Timer (isolated component prevents 1s full-screen re-renders) */}
            <ExamTimerPill
              sessionRef={sessionRef}
              sessionId={session.sessionId}
              isUntimed={Boolean((paper as any).isUntimed)}
              isSectionalTimed={Boolean(sectionalPlan)}
              isScribeEligible={session.timerMode === 'scribe_eligible'}
              activeSectionIndex={activeSectionIndex}
              activeSectionLabel={activeSectionRule?.label}
              initialRemaining={sectionalPlan ? sectionTimeRemainingRef.current : timeRemainingRef.current}
              initialElapsed={elapsedSecondsRef.current}
              timeRemainingRef={timeRemainingRef}
              elapsedSecondsRef={elapsedSecondsRef}
              onExpire={handleTimerExpire}
            />

            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-xl text-surface-muted hover:text-surface-text hover:bg-surface-elev2 dark:hover:bg-darkSurface-elev2 transition-colors hidden sm:block"
              title="Toggle Fullscreen"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            {/* UX-001: Mobile Question Palette Trigger */}
            <button
              onClick={() => setIsMobilePaletteOpen(true)}
              className="lg:hidden flex items-center gap-1 px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-xl bg-brand-primary/10 hover:bg-brand-primary/20 text-brand-primary border border-brand-primary/20 text-xs font-bold transition-colors cursor-pointer shrink-0"
              title="Open Question Palette"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Palette</span>
            </button>

            <button
              onClick={() => setShowExitConfirm(true)}
              className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl border border-surface-border dark:border-darkSurface-border text-xs font-semibold text-surface-muted hover:text-red-500 hover:border-red-500/30 transition-colors shrink-0"
            >
              Exit
            </button>
          </div>
        </div>
      </header>

      {/* ── Section Navigation Bar ───────────────────────────────────── */}
      <div className="bg-white dark:bg-darkSurface-elev1 border-b border-surface-border dark:border-darkSurface-border px-4 py-2">
        <div className="max-w-7xl mx-auto flex items-center gap-2 overflow-x-auto scrollbar-none">
          <span className="text-xs font-bold text-surface-muted mr-2 shrink-0 flex items-center gap-1">
            {sectionalPlan && <Lock className="w-3 h-3 text-brand-primary" />}
            <span>Sections:</span>
          </span>
          {paper.sections.map((sec, secIdx) => {
            const isActive = currentSection.id === sec.id;
            const isLocked = Boolean(
              sectionalPlan && !isSectionNavigable(sectionalPlan, activeSectionIndex, sec.id)
            );
            const isCompleted = Boolean(
              sectionalPlan && (lockedSectionIdsSet.has(sec.id) || secIdx < activeSectionIndex)
            );
            const rule = sectionalPlan?.sections[secIdx];
            const secMinutes = rule
              ? sectionalPlan?.mode === 'scribe_eligible'
                ? rule.scribeMinutes
                : rule.standardMinutes
              : null;
            return (
              <button
                key={sec.id}
                type="button"
                disabled={isLocked}
                aria-disabled={isLocked}
                onClick={() => handleSelectSection(sec.id)}
                title={
                  isCompleted
                    ? 'Section completed and locked'
                    : isLocked
                    ? 'Opens automatically when the current section timer reaches 00:00'
                    : undefined
                }
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all inline-flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-brand-primary text-white shadow-sm'
                    : isCompleted
                    ? 'bg-surface-elev2/60 dark:bg-darkSurface-elev2/40 text-surface-muted/70 border border-surface-border/60 dark:border-darkSurface-border/60 cursor-not-allowed line-through'
                    : isLocked
                    ? 'bg-surface-elev1 dark:bg-darkSurface-elev2 text-surface-muted/60 border border-surface-border/60 dark:border-darkSurface-border/60 cursor-not-allowed'
                    : 'bg-surface-elev1 dark:bg-darkSurface-elev2 text-surface-muted hover:text-surface-text border border-surface-border dark:border-darkSurface-border'
                }`}
              >
                {isLocked && <Lock className="w-3 h-3 shrink-0" />}
                <span>
                  {sec.name} ({sec.questionCount}
                  {secMinutes ? ` • ${secMinutes}m` : ''})
                </span>
              </button>
            );
          })}
          {sectionalPlan && (
            <span className="ml-auto text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary border border-brand-primary/20 shrink-0">
              {sectionalPlan.mode === 'scribe_eligible' ? 'Scribe-Eligible' : 'Locked Timer'}
            </span>
          )}
        </div>
      </div>

      {/* ── Sectional Timer Auto-Transition Banner ───────────────────── */}
      {sectionNotice && (
        <div
          data-testid="section-transition-banner"
          className="bg-brand-primary/10 border-b border-brand-primary/25 px-4 py-2 text-xs text-surface-text dark:text-darkSurface-text"
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold">
              <Lock className="w-3.5 h-3.5 text-brand-primary shrink-0" />
              <span>{sectionNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setSectionNotice(null)}
              className="text-surface-muted hover:text-surface-text p-0.5"
              aria-label="Dismiss section notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ── Provisional Practice Notice Banner ── */}
      {((paper as any).isProvisionalPractice || paper.questions.some((q) => getClassificationTrustLevel(q.topicMetadata) === 'RULE_BASED_PROVISIONAL')) && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800/60 px-4 py-2 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2" data-testid="player-provisional-banner">
          <Info className="w-4 h-4 text-amber-600 shrink-0" />
          <span>This test includes accepted provisional questions. Their classification has not necessarily received staff verification.</span>
        </div>
      )}

      {/* ── Main Examination Workspace (Two Columns) ─────────────────── */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 grid grid-cols-1 lg:grid-cols-4 gap-6 lg:items-start">
        {/* Left 3 Columns: Active Question Area */}
        <div className="lg:col-span-3 flex flex-col justify-between bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border rounded-2xl p-6 shadow-sm min-h-[560px]">
          {paper.paperType === 'DESCRIPTIVE' ? (
            <div className="space-y-6">
              {/* Question Subheader */}
              <div className="flex items-center justify-between pb-3 border-b border-surface-border dark:border-darkSurface-border">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold font-display text-surface-text dark:text-darkSurface-text">
                    Question {currentIndex + 1} of {questions.length}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 text-xs font-bold border border-purple-500/20">
                    {currentQuestion.sectionName}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-500/10 px-2.5 py-1 rounded-lg">
                    {currentQuestion.marks} Marks
                  </span>
                  <span className="text-surface-muted bg-surface-elev2 dark:bg-darkSurface-elev2 px-2.5 py-1 rounded-lg font-medium">
                    {currentQuestion.wordLimit || '200 - 250 words'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsReportModalOpen(true)}
                    aria-label={`Report Question ${currentIndex + 1}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-surface-muted dark:text-darkSurface-muted hover:text-red-600 dark:hover:text-red-400 bg-surface-elev1 dark:bg-darkSurface-elev2 hover:bg-red-500/10 dark:hover:bg-red-500/10 border border-surface-border dark:border-darkSurface-border hover:border-red-500/30 transition-all"
                  >
                    <Flag className="w-3.5 h-3.5 text-red-500/90" />
                    <span>Report Question</span>
                  </button>
                </div>
              </div>

              {/* Question Prompt Box */}
              <div className="p-5 rounded-2xl bg-surface-elev1/70 dark:bg-darkSurface-elev2/70 border border-surface-border dark:border-darkSurface-border space-y-2">
                <span className="text-[11px] font-bold text-brand-primary uppercase tracking-wider block">
                  Question Prompt
                </span>
                <p className="text-sm sm:text-base leading-relaxed text-surface-text dark:text-darkSurface-text font-medium whitespace-pre-line">
                  {currentQuestion.questionText}
                </p>
              </div>

              {/* Rubric Card */}
              {currentQuestion.rubrics && currentQuestion.rubrics.length > 0 && (
                <div className="p-4 rounded-xl bg-brand-primary/5 border border-brand-primary/15 text-xs space-y-1.5">
                  <span className="font-bold text-brand-primary flex items-center gap-1.5">
                    <HelpCircle className="w-3.5 h-3.5" />
                    Official SSC Evaluation Rubrics & Guidelines (100 Marks Total)
                  </span>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-surface-text dark:text-darkSurface-text">
                    {currentQuestion.rubrics.map((r, ri) => (
                      <li key={ri} className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-brand-primary shrink-0" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Writing Editor Area */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-surface-text dark:text-darkSurface-text">
                    Draft Your Response:
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="text-surface-muted">
                      {(descriptiveAnswers[currentIndex] || '').length} characters
                    </span>
                    {(() => {
                      const words = (descriptiveAnswers[currentIndex] || '').trim()
                        ? (descriptiveAnswers[currentIndex] || '').trim().split(/\s+/).length
                        : 0;
                      const isEssay = currentIndex === 0;
                      const minWords = isEssay ? 200 : 150;
                      const maxWords = isEssay ? 250 : 200;
                      let badgeColor = 'bg-surface-elev2 text-surface-muted';
                      let statusText = `${words} words`;

                      if (words > 0 && words < minWords) {
                        badgeColor = 'bg-amber-500/10 text-amber-600 border border-amber-500/20';
                        statusText = `${words} / ${minWords}-${maxWords} words (Under Target)`;
                      } else if (words >= minWords && words <= maxWords) {
                        badgeColor = 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20';
                        statusText = `${words} words (Optimal Range)`;
                      } else if (words > maxWords) {
                        badgeColor = 'bg-red-500/10 text-red-600 border border-red-500/20';
                        statusText = `${words} / ${maxWords} words (+${words - maxWords} Over Limit)`;
                      }

                      return (
                        <span className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] ${badgeColor}`}>
                          {statusText}
                        </span>
                      );
                    })()}
                  </div>
                </div>

                <textarea
                  value={descriptiveAnswers[currentIndex] || ''}
                  onChange={(e) => {
                    const text = e.target.value;
                    ExamSessionService.markDirty();
                    const nextDesc = { ...stateRef.current.descriptiveAnswers, [currentIndex]: text };
                    const nextStatuses: Record<number, QuestionAttemptStatus> = {
                      ...stateRef.current.statuses,
                      [currentIndex]: computeStatusWithAnswer(
                        stateRef.current.statuses[currentIndex],
                        text.trim().length > 0
                      ),
                    };
                    setDescriptiveAnswers(nextDesc);
                    setStatuses(nextStatuses);
                    ExamSessionService.saveSessionLocal(
                      getCurrentSessionSnapshot({
                        userDescriptiveAnswers: nextDesc,
                        questionStatuses: nextStatuses,
                      })
                    );
                  }}
                  placeholder="Type your formal essay / letter response here in English. Use clear paragraphs, appropriate formal address, and structured arguments..."
                  className="w-full h-72 sm:h-80 p-4 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-base dark:bg-darkSurface-base text-surface-text dark:text-darkSurface-text font-serif text-sm sm:text-base leading-relaxed focus:outline-none focus:ring-2 focus:ring-brand-primary resize-y"
                />
              </div>

              {/* Action Footer Buttons for Descriptive */}
              <div className="pt-4 mt-4 border-t border-surface-border dark:border-darkSurface-border flex items-center justify-between gap-3">
                <button
                  onClick={() => jumpToQuestion(currentIndex - 1)}
                  disabled={currentIndex === 0}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border text-surface-muted hover:text-surface-text disabled:opacity-40 text-xs font-semibold transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous Question</span>
                </button>

                <div className="flex items-center gap-2">
                  {currentIndex < questions.length - 1 ? (
                    <button
                      onClick={() => jumpToQuestion(currentIndex + 1)}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary/90 text-white text-xs font-bold transition-all shadow-sm"
                    >
                      <span>Next: Letter Writing</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      onClick={() => setShowSubmitModal(true)}
                      className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm shadow-emerald-600/20"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit Descriptive Exam</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col justify-between h-full space-y-6">
              <div className="space-y-6">
                {/* Question Subheader */}
                <div className="flex flex-wrap items-center justify-between pb-3 border-b border-surface-border dark:border-darkSurface-border gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold font-display text-surface-text dark:text-darkSurface-text">
                      Question {currentIndex + 1} of {questions.length}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-brand-primary/10 text-brand-primary text-[11px] font-bold">
                      {currentQuestion.sectionName}
                    </span>
                    {currentQuestionTopic && currentQuestionTopic.primaryTopicName && currentQuestionTopic.primaryTopicId !== 'uncategorized' && (
                      <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[11px] font-medium border border-indigo-200/60 dark:border-indigo-800/60">
                        {currentQuestionTopic.primaryTopicName}
                      </span>
                    )}
                    {(() => {
                      const trust = getClassificationTrustLevel(currentQuestionTopic || currentQuestion.topicMetadata);
                      if (trust === 'STAFF_VERIFIED') {
                        return (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold border border-emerald-200/60 dark:border-emerald-800/60" data-testid="player-trust-badge">
                            Verified
                          </span>
                        );
                      }
                      if (trust === 'RULE_BASED_PROVISIONAL') {
                        return (
                          <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 text-[11px] font-bold border border-amber-200/60 dark:border-amber-800/60" data-testid="player-trust-badge">
                            Provisional
                          </span>
                        );
                      }
                      return null;
                    })()}
                    {currentQuestion.questionType && (
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                          currentQuestion.questionType === 'MSQ'
                            ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20'
                            : currentQuestion.questionType === 'NAT'
                            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                            : 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                        }`}
                      >
                        {currentQuestion.questionType}
                        {currentQuestion.questionType === 'MSQ'
                          ? ' (Multiple Select)'
                          : currentQuestion.questionType === 'NAT'
                          ? ' (Numerical Answer)'
                          : ' (Single Choice)'}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded">
                      +{currentQuestion.marks !== undefined ? currentQuestion.marks : paper.markingScheme.marksPerCorrect}
                    </span>
                    <span className="text-red-500 font-bold bg-red-500/10 px-2 py-0.5 rounded">
                      -{currentQuestion.negativeMarks !== undefined ? currentQuestion.negativeMarks : paper.markingScheme.negativeMarks}
                    </span>
                    <button
                      ref={reportButtonRef}
                      type="button"
                      onClick={() => setIsReportModalOpen(true)}
                      aria-label={`Report Question ${currentIndex + 1}`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold text-surface-muted dark:text-darkSurface-muted hover:text-red-600 dark:hover:text-red-400 bg-surface-elev1 dark:bg-darkSurface-elev2 hover:bg-red-500/10 dark:hover:bg-red-500/10 border border-surface-border dark:border-darkSurface-border hover:border-red-500/30 transition-all ml-1"
                    >
                      <Flag className="w-3 h-3 text-red-500/90" />
                      <span>Report Question</span>
                    </button>
                  </div>
                </div>

                {/* Question Text / Structured Academic Content */}
                {((currentQuestion.contentBlocks && currentQuestion.contentBlocks.length > 0) ||
                  (currentQuestion.questionText && currentQuestion.questionText.trim().length > 0)) && (
                  <div className="text-sm sm:text-base leading-relaxed text-surface-text dark:text-darkSurface-text font-medium">
                    <StructuredContentRenderer
                      blocks={currentQuestion.contentBlocks}
                      fallbackText={currentQuestion.questionText}
                      onZoomImage={setZoomImageUrl}
                      questionNumber={currentIndex + 1}
                    />
                  </div>
                )}

                {/* Diagram/Image if present (deduplicated against contentBlocks to prevent double-rendering) */}
                {(() => {
                  const contentBlockAssetUrls = new Set(
                    (currentQuestion.contentBlocks || [])
                      .filter((b) => (b.type === 'diagram' || b.type === 'image') && b.assetUrl)
                      .map((b) => b.assetUrl!)
                  );
                  const unrenderedDiagramUrls = (
                    currentQuestion.diagramUrls && currentQuestion.diagramUrls.length > 0
                      ? currentQuestion.diagramUrls
                      : currentQuestion.diagramUrl
                      ? [currentQuestion.diagramUrl]
                      : []
                  ).filter((url): url is string => Boolean(url && typeof url === 'string' && url.trim().length > 0) && !contentBlockAssetUrls.has(url.trim()));

                  if (unrenderedDiagramUrls.length === 0) return null;

                  return (
                    <div className="my-4 space-y-3">
                      {unrenderedDiagramUrls.map((url, dIdx) => (
                        <ExamAsset
                          key={`${currentQuestion.id}-diag-${dIdx}`}
                          url={url}
                          alt={`Figure ${dIdx + 1} for question ${currentIndex + 1}`}
                          variant="diagram"
                          onZoom={setZoomImageUrl}
                        />
                      ))}
                    </div>
                  );
                })()}

                {/* Question Input / Option Choices */}
                {currentQuestion.questionType === 'NAT' ? (
                  /* NAT (Numerical Answer Type) */
                  <div className="space-y-4 pt-3 p-5 rounded-2xl bg-surface-elev1/50 dark:bg-darkSurface-elev2/40 border border-surface-border dark:border-darkSurface-border max-w-md">
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase tracking-wider text-surface-muted">
                        Enter Numerical Answer:
                      </label>
                      <input
                        type="text"
                        value={userNatAnswers[currentIndex] || ''}
                        onChange={(e) => handleNatChange(e.target.value)}
                        placeholder="Type value (e.g. 14.5 or -0.25)"
                        className="w-full px-4 py-3 rounded-xl border border-surface-border dark:border-darkSurface-border bg-white dark:bg-darkSurface-base text-lg font-mono font-bold text-surface-text dark:text-darkSurface-text focus:outline-none focus:ring-2 focus:ring-brand-primary"
                      />
                    </div>
                    {/* On-Screen Virtual Keypad */}
                    <div className="space-y-2 pt-2 border-t border-surface-border/50 dark:border-darkSurface-border/50">
                      <div className="text-[11px] font-semibold text-surface-muted flex items-center justify-between">
                        <span>Virtual Keypad:</span>
                        {(userNatAnswers[currentIndex] || '').length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleNatChange('')}
                            className="text-red-500 hover:underline font-bold text-xs"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        {['7', '8', '9', 'Backspace', '4', '5', '6', '-', '1', '2', '3', '.', '0', '00', 'Clear', 'Next'].map((key) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => {
                              const curr = userNatAnswers[currentIndex] || '';
                              if (key === 'Backspace') {
                                handleNatChange(curr.slice(0, -1));
                              } else if (key === 'Clear') {
                                handleNatChange('');
                              } else if (key === 'Next') {
                                handleSaveAndNext();
                              } else {
                                handleNatChange(curr + key);
                              }
                            }}
                            className={`p-2.5 rounded-xl font-mono text-xs sm:text-sm font-bold transition-all ${
                              key === 'Backspace' || key === 'Clear'
                                ? 'bg-red-500/10 text-red-600 hover:bg-red-500/20'
                                : key === 'Next'
                                ? 'bg-brand-primary text-white hover:bg-brand-primary/90'
                                : 'bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border hover:bg-surface-elev2 text-surface-text dark:text-darkSurface-text shadow-2xs'
                            }`}
                          >
                            {key}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : currentQuestion.questionType === 'MSQ' ? (
                  /* MSQ (Multiple Select Question) Checkboxes */
                  <div className="space-y-3 pt-2">
                    <div className="text-xs font-semibold text-purple-600 dark:text-purple-400 bg-purple-500/10 px-3 py-1.5 rounded-lg border border-purple-500/20 inline-block">
                      Select one or more correct options. No negative marks for wrong answers.
                    </div>
                    {currentQuestion.options.map((optionText, optIdx) => {
                      const richOpt = currentQuestion.richOptions?.[optIdx];
                      const optLetter = richOpt?.id || ['A', 'B', 'C', 'D'][optIdx] || String.fromCharCode(65 + optIdx);
                      const currentSelected = userMsqAnswers[currentIndex] || [];
                      const isSelected = currentSelected.includes(optIdx);
                      const optImage = richOpt?.imageUrl || currentQuestion.optionImages?.[optIdx] || null;
                      const optBlocks = richOpt?.contentBlocks;

                      return (
                        <div
                          key={optIdx}
                          onClick={() => handleToggleMsqOption(optIdx)}
                          className={`flex items-start gap-3.5 p-3.5 rounded-xl border transition-all cursor-pointer ${
                            isSelected
                              ? 'border-purple-500 bg-purple-500/5 text-surface-text dark:text-darkSurface-text shadow-sm'
                              : 'border-surface-border dark:border-darkSurface-border hover:bg-surface-elev1 dark:hover:bg-darkSurface-elev2 text-surface-muted dark:text-darkSurface-muted'
                          }`}
                        >
                          <div
                            className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 transition-all ${
                              isSelected
                                ? 'bg-purple-600 text-white ring-2 ring-purple-500/30'
                                : 'border border-surface-border dark:border-darkSurface-border text-surface-muted bg-white dark:bg-darkSurface-elev1'
                            }`}
                          >
                            {isSelected ? '✓' : optLetter}
                          </div>
                          <div className="flex-1 text-xs sm:text-sm font-medium pt-0.5 text-surface-text dark:text-darkSurface-text space-y-2 option-content text-left">
                            <OptionContentRenderer
                              blocks={optBlocks}
                              fallbackText={richOpt?.text ?? optionText}
                              image={optImage}
                              imageAlt={richOpt?.altText || `Option ${optLetter} figure`}
                              displayMode={richOpt?.displayMode || (optImage ? 'IMAGE_ONLY' : 'TEXT_ONLY')}
                              onZoomImage={setZoomImageUrl}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* Standard MCQ Radio Options */
                  <div className="space-y-3 pt-2">
                    {currentQuestion.options.map((optionText, optIdx) => {
                      const richOpt = currentQuestion.richOptions?.[optIdx];
                      const optLetter = richOpt?.id || ['A', 'B', 'C', 'D'][optIdx] || String.fromCharCode(65 + optIdx);
                      const isSelected = userAnswers[currentIndex] === optIdx;
                      const optImage = richOpt?.imageUrl || currentQuestion.optionImages?.[optIdx] || null;
                      const optBlocks = richOpt?.contentBlocks;

                      return (
                        <div
                          key={optIdx}
                          onClick={() => handleSelectOption(optIdx)}
                          className={`flex items-start gap-3.5 p-3.5 rounded-xl border transition-all cursor-pointer ${
                            isSelected
                              ? 'border-brand-primary bg-brand-primary/5 text-surface-text dark:text-darkSurface-text shadow-sm'
                              : 'border-surface-border dark:border-darkSurface-border hover:bg-surface-elev1 dark:hover:bg-darkSurface-elev2 text-surface-muted dark:text-darkSurface-muted'
                          }`}
                        >
                          <div
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 transition-all ${
                              isSelected
                                ? 'bg-brand-primary text-white ring-2 ring-brand-primary/30'
                                : 'border border-surface-border dark:border-darkSurface-border text-surface-muted bg-white dark:bg-darkSurface-elev1'
                            }`}
                          >
                            {optLetter}
                          </div>
                          <div className="flex-1 text-xs sm:text-sm font-medium pt-0.5 text-surface-text dark:text-darkSurface-text space-y-2 option-content text-left">
                            <OptionContentRenderer
                              blocks={optBlocks}
                              fallbackText={richOpt?.text ?? optionText}
                              image={optImage}
                              imageAlt={richOpt?.altText || `Option ${optLetter} figure`}
                              displayMode={richOpt?.displayMode || (optImage ? 'IMAGE_ONLY' : 'TEXT_ONLY')}
                              onZoomImage={setZoomImageUrl}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Action Footer Buttons for CBE */}
              <div className="pt-6 mt-6 border-t border-surface-border dark:border-darkSurface-border flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleMarkForReviewAndNext}
                    className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl border border-purple-500/30 text-purple-600 dark:text-purple-400 bg-purple-500/10 hover:bg-purple-500/20 text-xs font-bold transition-colors"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>Mark for Review & Next</span>
                  </button>

                  <button
                    onClick={handleClearResponse}
                    disabled={!checkHasAnswer(currentIndex)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border text-surface-muted hover:text-surface-text disabled:opacity-40 text-xs font-semibold transition-colors"
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    <span>Clear Response</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => jumpToQuestion(currentIndex - 1)}
                    disabled={currentIndex <= (activeSectionRule ? activeSectionRule.startIndex : 0)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border text-surface-muted hover:text-surface-text disabled:opacity-40 text-xs font-semibold transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous</span>
                  </button>

                  <button
                    onClick={handleSaveAndNext}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm shadow-emerald-600/20"
                  >
                    <span>Save & Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {endOfSectionHint && activeSectionRule && !isFinalSection && (
                <div
                  data-testid="end-of-section-hint"
                  className="mt-3 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-700 dark:text-amber-300 text-xs flex items-center gap-2"
                >
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    End of {activeSectionRule.label}. Review your answers within this section—the next section opens automatically when the timer reaches 00:00.
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right 1 Column: Question Palette or Descriptive Modules */}
        <div className="space-y-4 lg:sticky lg:top-[116px]">
          {paper.paperType !== 'DESCRIPTIVE' && (
            <TopicNavigationMenu
              selectedTopicId={selectedTopicId}
              onSelectTopic={setSelectedTopicId}
              topicSummaries={sectionTopics}
              allTotal={topicAllTotal}
              allAttempted={topicAllAttempted}
              allReview={topicAllReview}
              onJumpToFirstInTopic={handleJumpToFirstInTopic}
            />
          )}

          <div className="bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border rounded-2xl p-5 shadow-sm space-y-4">
            {paper.paperType === 'DESCRIPTIVE' ? (
              <div className="space-y-4">
                <h3 className="text-xs font-bold font-display uppercase tracking-wider text-surface-muted dark:text-darkSurface-muted pb-2 border-b border-surface-border dark:border-darkSurface-border">
                  Descriptive Modules
                </h3>

                <div className="space-y-2.5">
                  {questions.map((q, idx) => {
                    const text = (descriptiveAnswers[idx] || '').trim();
                    const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
                    const isSelected = currentIndex === idx;

                    return (
                      <button
                        key={q.id}
                        onClick={() => jumpToQuestion(idx)}
                        className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                          isSelected
                            ? 'border-brand-primary bg-brand-primary/5 shadow-sm ring-1 ring-brand-primary/30'
                            : 'border-surface-border dark:border-darkSurface-border hover:bg-surface-elev1 dark:hover:bg-darkSurface-elev2'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-surface-text dark:text-darkSurface-text">
                            Q{idx + 1}. {q.sectionName}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              words > 0
                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                                : 'bg-surface-elev2 dark:bg-darkSurface-elev2 text-surface-muted'
                            }`}
                          >
                            {words > 0 ? `${words} words` : 'Draft empty'}
                          </span>
                        </div>
                        <p className="text-[11px] text-surface-muted dark:text-darkSurface-muted mt-1 truncate">
                          {q.wordLimit || '200 - 250 words'} • {q.marks} Marks
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="p-3 rounded-xl bg-surface-elev1/50 dark:bg-darkSurface-elev2/50 border border-surface-border dark:border-darkSurface-border text-xs space-y-1.5">
                  <div className="flex items-center justify-between text-surface-muted">
                    <span>Total Words Written:</span>
                    <span className="font-bold text-surface-text dark:text-darkSurface-text">
                      {Object.values(descriptiveAnswers).reduce(
                        (acc, cur) => acc + (cur.trim() ? cur.trim().split(/\s+/).filter(Boolean).length : 0),
                        0
                      )}{' '}
                      words
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-surface-muted">
                    <span>Modules Attempted:</span>
                    <span className="font-bold text-surface-text dark:text-darkSurface-text">
                      {Object.values(descriptiveAnswers).filter((t) => t.trim().length > 0).length} /{' '}
                      {questions.length}
                    </span>
                  </div>
                </div>

                {/* Submit Exam Button */}
                <div className="pt-2">
                  <button
                    onClick={() => setShowSubmitModal(true)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-brand-primary hover:bg-brand-primary/90 text-white text-xs font-bold transition-all shadow-sm shadow-brand-primary/20"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Submit Examination</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h3 className="text-xs font-bold font-display uppercase tracking-wider text-surface-muted dark:text-darkSurface-muted pb-2 border-b border-surface-border dark:border-darkSurface-border">
                  Question Palette ({currentSection.name})
                </h3>

                {/* Status Legend */}
                <div className="grid grid-cols-2 gap-2 text-[11px] text-surface-muted dark:text-darkSurface-muted pb-3 border-b border-surface-border dark:border-darkSurface-border">
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded bg-emerald-500 text-white font-bold flex items-center justify-center text-[9px]">
                      {paletteStats.answered}
                    </span>
                    <span>Answered</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded bg-red-500 text-white font-bold flex items-center justify-center text-[9px]">
                      {paletteStats.notAnswered}
                    </span>
                    <span>Not Answered</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded bg-purple-500 text-white font-bold flex items-center justify-center text-[9px]">
                      {paletteStats.markedForReview}
                    </span>
                    <span>Review</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded bg-surface-elev2 dark:bg-darkSurface-elev2 border border-surface-border font-bold flex items-center justify-center text-[9px]">
                      {paletteStats.notVisited}
                    </span>
                    <span>Not Visited</span>
                  </div>
                </div>

                {/* Topic Active Filter Banner if topic is filtered */}
                {selectedTopicId && activeTopic && (
                  <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-[11px] text-indigo-700 dark:text-indigo-300">
                    <div className="truncate">
                      <span>Highlighting: </span>
                      <span className="font-semibold">{activeTopic.topicName}</span>{' '}
                      <span className="opacity-75">({matchingTopicIndices?.size || 0} Qs)</span>
                    </div>
                    <button
                      onClick={() => setSelectedTopicId(null)}
                      className="font-bold underline hover:text-indigo-900 dark:hover:text-indigo-100 ml-2 shrink-0 cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                )}

                {/* Question Buttons Grid for Current Section */}
                <div className="grid grid-cols-5 gap-2 max-h-[220px] sm:max-h-[260px] overflow-y-auto overscroll-contain pr-1 custom-scrollbar">
                  {questions
                    .slice(currentSection.startIndex, currentSection.endIndex + 1)
                    .map((q, idx) => {
                      const actualIndex = currentSection.startIndex + idx;
                      const st = statuses[actualIndex] || 'NOT_VISITED';
                      const isCurrent = actualIndex === currentIndex;
                      const isMatchingTopic = matchingTopicIndices ? matchingTopicIndices.has(actualIndex) : true;

                      let badgeColor =
                        'bg-surface-elev1 dark:bg-darkSurface-elev2 border-surface-border text-surface-muted';
                      if (st === 'ANSWERED') {
                        badgeColor = 'bg-emerald-500 text-white border-emerald-600';
                      } else if (st === 'NOT_ANSWERED') {
                        badgeColor = 'bg-red-500 text-white border-red-600';
                      } else if (st === 'MARKED_FOR_REVIEW') {
                        badgeColor = 'bg-purple-500 text-white border-purple-600';
                      } else if (st === 'ANSWERED_AND_MARKED_FOR_REVIEW') {
                        badgeColor = 'bg-purple-600 text-white ring-2 ring-emerald-400 border-purple-700';
                      }

                      return (
                        <button
                          key={actualIndex}
                          onClick={() => jumpToQuestion(actualIndex)}
                          className={`h-8 rounded-lg text-xs font-bold flex items-center justify-center border transition-all ${badgeColor} ${
                            isCurrent ? 'ring-2 ring-brand-primary ring-offset-2 scale-105 shadow-sm' : ''
                          } ${
                            matchingTopicIndices !== null
                              ? isMatchingTopic
                                ? 'ring-2 ring-indigo-500/70 shadow-xs'
                                : 'opacity-25 hover:opacity-100'
                              : ''
                          }`}
                          title={`Question ${actualIndex + 1}${matchingTopicIndices && !isMatchingTopic ? ' (Outside selected topic)' : ''}`}
                        >
                          {actualIndex + 1}
                        </button>
                      );
                    })}
                </div>

                {/* Submit Exam Button */}
                <div className="pt-3 border-t border-surface-border dark:border-darkSurface-border space-y-1.5">
                  <button
                    type="button"
                    disabled={Boolean(sectionalPlan && !isFinalSection)}
                    onClick={() => {
                      if (sectionalPlan && !isFinalSection) return;
                      setShowSubmitModal(true);
                    }}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-brand-primary hover:bg-brand-primary/90 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold transition-all shadow-sm shadow-brand-primary/20"
                  >
                    {sectionalPlan && !isFinalSection ? (
                      <Lock className="w-3.5 h-3.5" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>Submit Examination</span>
                  </button>
                  {sectionalPlan && !isFinalSection && (
                    <p className="text-[10px] text-center text-surface-muted leading-snug">
                      Locked until the final section. Current section auto-submits at 00:00.
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      {/* ── Submit Confirmation Modal ─────────────────────────────────── */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-xl space-y-6 animate-in zoom-in-95 duration-200">
            <div className="text-center space-y-2">
              <h3 className="text-xl font-bold font-display text-surface-text dark:text-darkSurface-text">
                Submit Examination?
              </h3>
              <p className="text-xs text-surface-muted dark:text-darkSurface-muted">
                Please review your section summary before final submission. Once submitted, you cannot change your responses.
              </p>
            </div>

            {paper.paperType === 'DESCRIPTIVE' ? (
              <div className="space-y-4">
                <div className="border border-surface-border dark:border-darkSurface-border rounded-2xl overflow-hidden text-xs divide-y divide-surface-border dark:divide-darkSurface-border">
                  {questions.map((q, idx) => {
                    const text = (descriptiveAnswers[idx] || '').trim();
                    const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
                    return (
                      <div
                        key={q.id}
                        className="p-3.5 bg-surface-elev1/30 dark:bg-darkSurface-elev2/30 flex items-center justify-between"
                      >
                        <div>
                          <span className="font-bold text-surface-text dark:text-darkSurface-text block">
                            Q{idx + 1}. {q.sectionName}
                          </span>
                          <span className="text-surface-muted text-[11px]">
                            {q.wordLimit} • {q.marks} Marks
                          </span>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-full font-bold text-[11px] ${
                            words > 0
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                              : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                          }`}
                        >
                          {words > 0 ? `${words} words written` : 'Not attempted'}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="p-3.5 rounded-xl bg-surface-elev1/50 dark:bg-darkSurface-elev2/50 text-xs text-surface-muted space-y-1 leading-relaxed">
                  <p className="font-semibold text-surface-text dark:text-darkSurface-text">
                    Post-Submission Review:
                  </p>
                  <p>
                    Your written drafts will be preserved and compared side-by-side with official SSC
                    reference essays, model letter structures, and marking rubrics.
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Section Breakdown Summary Table */}
                <div className="border border-surface-border dark:border-darkSurface-border rounded-xl overflow-hidden text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-surface-elev1 dark:bg-darkSurface-elev2 font-bold text-surface-muted">
                      <tr>
                        <th className="p-2.5">Section</th>
                        <th className="p-2.5 text-center">Total</th>
                        <th className="p-2.5 text-center text-emerald-600">Answered</th>
                        <th className="p-2.5 text-center text-purple-600">Review</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-border dark:divide-darkSurface-border">
                      {paper.sections.map((sec) => {
                        let ans = 0;
                        let rev = 0;
                        for (let i = sec.startIndex; i <= sec.endIndex; i++) {
                          if (
                            statuses[i] === 'ANSWERED' ||
                            statuses[i] === 'ANSWERED_AND_MARKED_FOR_REVIEW'
                          )
                            ans++;
                          if (
                            statuses[i] === 'MARKED_FOR_REVIEW' ||
                            statuses[i] === 'ANSWERED_AND_MARKED_FOR_REVIEW'
                          )
                            rev++;
                        }
                        return (
                          <tr key={sec.id}>
                            <td className="p-2.5 font-medium">{sec.name}</td>
                            <td className="p-2.5 text-center">{sec.questionCount}</td>
                            <td className="p-2.5 text-center font-bold text-emerald-600">{ans}</td>
                            <td className="p-2.5 text-center font-bold text-purple-600">{rev}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-surface-elev1/50 dark:bg-darkSurface-elev2/50 text-xs">
                  <span className="text-surface-muted">Total Questions Attempted:</span>
                  <span className="font-bold text-surface-text dark:text-darkSurface-text">
                    {paletteStats.answered + paletteStats.answeredAndMarked} / {questions.length}
                  </span>
                </div>

                {paletteStats.notAnswered + paletteStats.notVisited > 0 && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      You have {paletteStats.notAnswered + paletteStats.notVisited} unanswered questions remaining.
                    </span>
                  </div>
                )}
              </>
            )}

            {submitError && (
              <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs space-y-1">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">Submission Blocked (Fail-Closed)</span>
                    <p className="mt-0.5 leading-relaxed">{submitError}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => {
                  setShowSubmitModal(false);
                  setSubmitError(null);
                }}
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl border border-surface-border text-xs font-bold text-surface-muted hover:text-surface-text transition-colors disabled:opacity-50"
              >
                Return to Test
              </button>
              <button
                onClick={handleFinalSubmit}
                disabled={isSubmitting || Boolean(terminalError)}
                className="px-5 py-2 rounded-xl bg-brand-primary hover:bg-brand-primary/90 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold transition-all shadow-sm flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Submitting to Server...</span>
                  </>
                ) : submitError ? (
                  <span>Retry Submission</span>
                ) : (
                  <span>Confirm & Submit</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Exit Confirmation Modal ──────────────────────────────────── */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold font-display text-surface-text dark:text-darkSurface-text">
                  Exit Test?
                </h3>
                <p className="text-xs text-surface-muted dark:text-darkSurface-muted">
                  Your progress will be saved.
                </p>
              </div>
            </div>

            {/* Test Stats Grid */}
            <div className="grid grid-cols-2 gap-3 py-1">
              <div className="p-3.5 rounded-2xl bg-surface-elev1 dark:bg-darkSurface-elev2 border border-surface-border dark:border-darkSurface-border">
                <span className="text-[11px] font-semibold text-surface-muted uppercase block">
                  You have attempted:
                </span>
                <span className="text-base font-extrabold text-surface-text dark:text-darkSurface-text mt-0.5 block">
                  {paletteStats.answered + paletteStats.answeredAndMarked} / {questions.length} questions
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-surface-elev1 dark:bg-darkSurface-elev2 border border-surface-border dark:border-darkSurface-border">
                <span className="text-[11px] font-semibold text-surface-muted uppercase block">
                  Marked for review:
                </span>
                <span className="text-base font-extrabold text-purple-600 dark:text-purple-400 mt-0.5 block">
                  {paletteStats.markedForReview + paletteStats.answeredAndMarked}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-surface-elev1 dark:bg-darkSurface-elev2 border border-surface-border dark:border-darkSurface-border">
                <span className="text-[11px] font-semibold text-surface-muted uppercase block">
                  Current question:
                </span>
                <span className="text-base font-extrabold text-brand-primary mt-0.5 block">
                  Q{currentIndex + 1}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-surface-elev1 dark:bg-darkSurface-elev2 border border-surface-border dark:border-darkSurface-border">
                <span className="text-[11px] font-semibold text-surface-muted uppercase block">
                  {(paper as any).isUntimed ? 'Time Elapsed:' : 'Time left:'}
                </span>
                <span className="text-base font-extrabold font-mono text-surface-text dark:text-darkSurface-text mt-0.5 block">
                  {(paper as any).isUntimed ? formatTime(elapsedSecondsRef.current) : formatTime(timeRemainingRef.current)}
                </span>
              </div>
            </div>

            {saveExitError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-center justify-between gap-2">
                <span>{saveExitError}</span>
                <button
                  onClick={handleSaveAndExit}
                  className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-bold text-[10px] hover:bg-red-700"
                >
                  Retry
                </button>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => {
                  setShowExitConfirm(false);
                  setSaveExitError(null);
                }}
                disabled={isSavingExit}
                className="px-4 py-2.5 rounded-xl border border-surface-border dark:border-darkSurface-border text-xs font-bold text-surface-text dark:text-darkSurface-text hover:bg-surface-elev1 transition-colors"
              >
                Continue Test
              </button>
              <button
                onClick={handleSaveAndExit}
                disabled={isSavingExit}
                className="px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary/90 text-white text-xs font-bold transition-all shadow-md flex items-center gap-2"
              >
                {isSavingExit ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save & Exit</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Zoom Image Lightbox Modal ─────────────────────────────────── */}
      {zoomImageUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setZoomImageUrl(null)}
        >
          <div
            className="relative bg-white p-4 rounded-2xl max-w-4xl max-h-[90vh] overflow-auto shadow-2xl flex flex-col items-center border border-surface-border"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setZoomImageUrl(null)}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-surface-elev1 text-surface-muted hover:text-surface-text hover:bg-surface-elev2 transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={zoomImageUrl}
              alt="Enlarged figure"
              className="max-h-[80vh] w-auto object-contain mx-auto rounded-lg"
            />
          </div>
        </div>
      )}

      {/* ── Mobile Floating Palette Pill (UX-001) ───────────────────── */}
      <div className="lg:hidden fixed bottom-4 right-4 z-40">
        <button
          onClick={() => setIsMobilePaletteOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-brand-primary text-white shadow-xl shadow-brand-primary/30 text-xs font-bold hover:scale-105 active:scale-95 transition-all cursor-pointer"
        >
          <LayoutGrid className="w-4 h-4" />
          <span>Grid ({currentIndex + 1}/{questions.length})</span>
        </button>
      </div>

      {/* ── Mobile Question Palette Drawer Modal (UX-001) ─────────────── */}
      {isMobilePaletteOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/60 backdrop-blur-xs flex flex-col justify-end animate-in fade-in duration-150"
          onClick={() => setIsMobilePaletteOpen(false)}
        >
          <div
            className="bg-white dark:bg-darkSurface-elev1 border-t border-surface-border dark:border-darkSurface-border rounded-t-3xl max-h-[85vh] flex flex-col shadow-2xl animate-in slide-in-from-bottom duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-4 border-b border-surface-border dark:border-darkSurface-border flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold font-display text-surface-text dark:text-darkSurface-text">
                  Question Palette ({currentSection.name})
                </h3>
                <p className="text-[11px] text-surface-muted">
                  Tap any question to jump directly
                </p>
              </div>
              <button
                onClick={() => setIsMobilePaletteOpen(false)}
                className="p-1.5 rounded-full bg-surface-elev2 hover:bg-surface-elev1 text-surface-muted cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Sections Selector */}
            <div className="p-3 border-b border-surface-border dark:border-darkSurface-border flex gap-1.5 overflow-x-auto scrollbar-none">
              {paper.sections.map((sec, secIdx) => {
                const isLocked = Boolean(
                  sectionalPlan && !isSectionNavigable(sectionalPlan, activeSectionIndex, sec.id)
                );
                const isCompleted = Boolean(
                  sectionalPlan && (lockedSectionIdsSet.has(sec.id) || secIdx < activeSectionIndex)
                );
                return (
                  <button
                    key={sec.id}
                    type="button"
                    disabled={isLocked}
                    aria-disabled={isLocked}
                    onClick={() => handleSelectSection(sec.id)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold shrink-0 transition-colors inline-flex items-center gap-1 ${
                      currentSection.id === sec.id
                        ? 'bg-brand-primary text-white'
                        : isCompleted
                        ? 'bg-surface-elev2/60 text-surface-muted/60 cursor-not-allowed line-through'
                        : isLocked
                        ? 'bg-surface-elev2/60 text-surface-muted/60 cursor-not-allowed'
                        : 'bg-surface-elev2 text-surface-muted hover:text-surface-text cursor-pointer'
                    }`}
                  >
                    {isLocked && <Lock className="w-2.5 h-2.5 shrink-0" />}
                    <span>{sec.name} ({sec.questionCount})</span>
                  </button>
                );
              })}
            </div>

            {/* Status Legend */}
            <div className="p-3 border-b border-surface-border dark:border-darkSurface-border grid grid-cols-4 gap-2 text-[10px] text-surface-muted">
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-emerald-500 text-white font-bold flex items-center justify-center text-[8px]">{paletteStats.answered}</span>
                <span>Answered</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-red-500 text-white font-bold flex items-center justify-center text-[8px]">{paletteStats.notAnswered}</span>
                <span>Unans</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-purple-500 text-white font-bold flex items-center justify-center text-[8px]">{paletteStats.markedForReview}</span>
                <span>Review</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-surface-elev2 border border-surface-border font-bold flex items-center justify-center text-[8px]">{paletteStats.notVisited}</span>
                <span>Left</span>
              </div>
            </div>

            {/* Topic Filter inside Mobile Drawer */}
            {paper.paperType !== 'DESCRIPTIVE' && (
              <div className="p-3 border-b border-surface-border dark:border-darkSurface-border shrink-0">
                <TopicNavigationMenu
                  selectedTopicId={selectedTopicId}
                  onSelectTopic={setSelectedTopicId}
                  topicSummaries={sectionTopics}
                  allTotal={topicAllTotal}
                  allAttempted={topicAllAttempted}
                  allReview={topicAllReview}
                  onJumpToFirstInTopic={(tId) => {
                    handleJumpToFirstInTopic(tId);
                    setIsMobilePaletteOpen(false);
                  }}
                  isCompact={true}
                  defaultExpanded={false}
                />
              </div>
            )}

            {/* Palette Grid */}
            <div className="p-4 overflow-y-auto overscroll-contain flex-1 min-h-0 custom-scrollbar">
              <div className="grid grid-cols-6 gap-2">
                {questions
                  .slice(currentSection.startIndex, currentSection.endIndex + 1)
                  .map((q, idx) => {
                    const actualIndex = currentSection.startIndex + idx;
                    const st = statuses[actualIndex] || 'NOT_VISITED';
                    const isCurrent = actualIndex === currentIndex;
                    const isMatchingTopic = matchingTopicIndices ? matchingTopicIndices.has(actualIndex) : true;

                    let badgeColor = 'bg-surface-elev1 dark:bg-darkSurface-elev2 border-surface-border text-surface-muted';
                    if (st === 'ANSWERED') badgeColor = 'bg-emerald-500 text-white border-emerald-600';
                    else if (st === 'NOT_ANSWERED') badgeColor = 'bg-red-500 text-white border-red-600';
                    else if (st === 'MARKED_FOR_REVIEW') badgeColor = 'bg-purple-500 text-white border-purple-600';
                    else if (st === 'ANSWERED_AND_MARKED_FOR_REVIEW') badgeColor = 'bg-purple-600 text-white ring-2 ring-emerald-400 border-purple-700';

                    return (
                      <button
                        key={actualIndex}
                        onClick={() => {
                          jumpToQuestion(actualIndex);
                          setIsMobilePaletteOpen(false);
                        }}
                        className={`h-9 rounded-lg text-xs font-bold flex items-center justify-center border transition-all cursor-pointer ${badgeColor} ${
                          isCurrent ? 'ring-2 ring-brand-primary ring-offset-2 scale-105 shadow-sm' : ''
                        } ${
                          matchingTopicIndices !== null
                            ? isMatchingTopic
                              ? 'ring-2 ring-indigo-500/70 shadow-xs'
                              : 'opacity-25 hover:opacity-100'
                            : ''
                        }`}
                        title={`Question ${actualIndex + 1}`}
                      >
                        {actualIndex + 1}
                      </button>
                    );
                  })}
              </div>
            </div>

            {/* Bottom Submit Action */}
            <div className="p-3 border-t border-surface-border dark:border-darkSurface-border space-y-1.5">
              <button
                disabled={Boolean(sectionalPlan && !isFinalSection)}
                onClick={() => {
                  if (sectionalPlan && !isFinalSection) return;
                  setIsMobilePaletteOpen(false);
                  setShowSubmitModal(true);
                }}
                className="w-full py-2.5 rounded-xl bg-brand-primary disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                {sectionalPlan && !isFinalSection ? (
                  <Lock className="w-3.5 h-3.5" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>Submit Examination</span>
              </button>
              {sectionalPlan && !isFinalSection && (
                <p className="text-[10px] text-center text-surface-muted leading-snug">
                  Locked until the final section. Current section auto-submits at 00:00.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* In-Test Question Reporting Modal */}
      <ReportQuestionModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        examId={paper.examId || 'competitive-exam'}
        examName={paper.examId?.toUpperCase()}
        paperId={paper.id}
        paperTitle={paper.title}
        questionId={currentQuestion.id}
        questionNumber={currentIndex + 1}
        sessionId={session.sessionId}
        user={user}
      />
    </div>
  );
};
