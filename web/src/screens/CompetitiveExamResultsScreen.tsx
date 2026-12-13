import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  Award,
  Home,
  Share2,
  ChevronDown,
  ChevronUp,
  Filter,
  ArrowLeft,
  HelpCircle,
  TrendingUp,
  Percent,
  Bookmark,
  ZoomIn,
  X,
  PenTool,
  FileText,
  BookOpen,
  Check,
  AlertCircle,
  Upload,
  Info,
} from 'lucide-react';
import { getClassificationTrustLevel } from '../services/practice/topicPracticeService';
import { ExamPaper, ExamTestSession, CompetitiveQuestion, ExamResultSummary } from '../types';
import { LatexRenderer } from '../components/LatexRenderer';
import { StructuredContentRenderer, OptionContentRenderer } from '../components/StructuredContentRenderer';
import { ExamAsset } from '../components/ExamAsset';
import { AdSlot } from '../components/ads/AdSlot';
import { UniversalMockService } from '../services/ingestion/universal/universalMockService';
import { ExamService } from '../services/examService';

interface CompetitiveExamResultsScreenProps {
  session: ExamTestSession;
  paper: ExamPaper;
  onRetake: () => void;
  onExplore: () => void;
  onPracticeTopic?: (topicId: string, topicName?: string) => void;
  onReportQuestion?: (context: {
    examId: string;
    editionYear?: number;
    paperId: string;
    paperTitle?: string;
    questionId: string;
    questionNumber: number;
    tier?: string;
    shift?: string;
  }) => void;
  onAttachAnswerKey?: (answerKeyInput: { file?: File; textData?: string }) => Promise<void> | void;
}

export const CompetitiveExamResultsScreen: React.FC<CompetitiveExamResultsScreenProps> = ({
  session,
  paper: initialPaper,
  onRetake,
  onExplore,
  onPracticeTopic,
  onReportQuestion,
  onAttachAnswerKey,
}) => {
  const [currentPaper, setCurrentPaper] = useState<ExamPaper>(initialPaper);
  const [currentResult, setCurrentResult] = useState<ExamResultSummary | undefined>(session.result);
  const [isAttachModalOpen, setIsAttachModalOpen] = useState(false);
  const [pastedAnswerKey, setPastedAnswerKey] = useState('');
  const [selectedKeyFile, setSelectedKeyFile] = useState<File | null>(null);
  const [attachLoading, setAttachLoading] = useState(false);
  const [attachError, setAttachError] = useState<string | null>(null);

  useEffect(() => {
    setCurrentPaper(initialPaper);
    setCurrentResult(session.result);
  }, [initialPaper, session.result]);

  const paper = currentPaper;
  const result = currentResult;
  const questions = paper.questions;
  const userAnswers = session.userAnswers || {};
  const descriptiveAnswers = session.userDescriptiveAnswers || {};
  const isDescriptive = paper.paperType === 'DESCRIPTIVE';
  const isAuthoritative = Boolean(result?.isAuthoritative || (paper as any).isPresentationOnly);

  const isScoreUnavailable =
    !isAuthoritative &&
    (result?.isScoreCalculated === false ||
      result?.answerKeyStatus === 'UNAVAILABLE' ||
      paper.answerKeyStatus === 'UNAVAILABLE');

  const [selectedSectionFilter, setSelectedSectionFilter] = useState<string>('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [expandedExplanations, setExpandedExplanations] = useState<Record<number, boolean>>({});
  const [zoomImageUrl, setZoomImageUrl] = useState<string | null>(null);

  // Trigger celebration confetti for strong scores or descriptive completion
  useEffect(() => {
    if (result && !isScoreUnavailable && (isDescriptive || (typeof result.percentage === 'number' && result.percentage >= 65))) {
      confetti({
        particleCount: 75,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#4F6EF7', '#9B4DFF', '#1DB974', '#FF9500'],
      });
    }
  }, [result, isDescriptive, isScoreUnavailable]);

  if (!result) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-surface-muted">No result calculation found for this session.</p>
        <button
          onClick={onExplore}
          className="px-4 py-2 bg-brand-primary text-white rounded-xl text-xs font-bold"
        >
          Back to Explore
        </button>
      </div>
    );
  }

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}m ${s}s`;
  };

  const toggleExplanation = (index: number) => {
    setExpandedExplanations((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  // Filter questions for review
  const evaluatedQuestions = questions
    .map((q, idx) => {
      const userChoice = userAnswers[idx];
      const qMarks = q.marks !== undefined ? q.marks : (paper.markingScheme?.marksPerCorrect ?? 2);
      const qNegative =
        q.negativeMarks !== undefined
          ? q.negativeMarks
          : q.questionType === 'MSQ' || q.questionType === 'NAT'
          ? 0
          : (paper.markingScheme?.negativeMarks ?? 0);

      let isAttempted = false;
      let isCorrect = false;
      let isWrong = false;
      let isSkipped = false;

      if (isAuthoritative) {
        // In server-authoritative delivery, evaluation is done strictly by the backend scoring engine.
        // Answer keys are stripped/withheld during presentation. Never evaluate client-side against stripped keys!
        const userMsq = session.userMsqAnswers?.[idx] || [];
        const userNat = session.userNatAnswers?.[idx];
        isAttempted =
          q.questionType === 'MSQ'
            ? userMsq.length > 0
            : q.questionType === 'NAT'
            ? typeof userNat === 'string' && userNat.trim().length > 0
            : userChoice !== undefined && userChoice !== null;

        const itemScore = result?.itemScores?.[q.id || `q_${idx}`];
        if (itemScore) {
          isCorrect = itemScore.isCorrect;
          isWrong = isAttempted && !itemScore.isCorrect;
        } else {
          // In authoritative delivery where answer keys are withheld, do not falsely label attempted questions as wrong
          isCorrect = false;
          isWrong = false;
        }
        isSkipped = !isAttempted;
      } else if (q.isMta) {
        isAttempted = true;
        isCorrect = true;
      } else if (q.questionType === 'MSQ') {
        const userMsq = session.userMsqAnswers?.[idx] || [];
        isAttempted = userMsq.length > 0;
        if (isAttempted) {
          const sortedUserLetters = [...userMsq].sort().map((i) => q.richOptions?.[i]?.id || ['A', 'B', 'C', 'D'][i] || String.fromCharCode(65 + i));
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
          isWrong = !isCorrect;
        } else {
          isSkipped = true;
        }
      } else if (q.questionType === 'NAT') {
        const userNat = session.userNatAnswers?.[idx];
        isAttempted = typeof userNat === 'string' && userNat.trim().length > 0;
        if (isAttempted && userNat && ExamService.hasQuestionKey(q)) {
          isCorrect = ExamService.isNatAnswerCorrect(userNat, q);
          isWrong = !isCorrect;
        } else if (!isAttempted) {
          isSkipped = true;
        }
      } else {
        isAttempted = userChoice !== undefined && userChoice !== null;
        if (isAttempted && ExamService.hasQuestionKey(q)) {
          isCorrect = userChoice === q.correctAnswerIndex;
          isWrong = userChoice !== q.correctAnswerIndex;
        }
        isSkipped = !isAttempted;
      }

      if (isScoreUnavailable) {
        isCorrect = false;
        isWrong = false;
        isSkipped = !isAttempted;
      }

      const status = session.questionStatuses[idx] || 'NOT_VISITED';
      const isMarked =
        status === 'MARKED_FOR_REVIEW' || status === 'ANSWERED_AND_MARKED_FOR_REVIEW';

      return {
        q,
        idx,
        userChoice,
        qMarks,
        qNegative,
        isAttempted,
        isCorrect,
        isWrong,
        isSkipped,
        isMarked,
      };
    });

  const hasMixedMarking =
    new Set(
      questions.map((q) => `${q.marks ?? paper.markingScheme?.marksPerCorrect ?? 2}/${q.negativeMarks ?? paper.markingScheme?.negativeMarks ?? 0}`)
    ).size > 1;

  const positiveMarksEarned = Number(
    evaluatedQuestions
      .reduce((sum, item) => sum + (item.isCorrect ? item.qMarks : 0), 0)
      .toFixed(2)
  );
  const penaltyMarksDeducted = Number(
    evaluatedQuestions
      .reduce((sum, item) => sum + (item.isWrong ? item.qNegative : 0), 0)
      .toFixed(2)
  );

  const filteredQuestions = evaluatedQuestions
    .filter((item) => {
      // Section filter
      if (selectedSectionFilter !== 'all' && item.q.sectionId !== selectedSectionFilter) {
        return false;
      }
      // Status filter
      if (selectedStatusFilter === 'attempted') return item.isAttempted;
      if (selectedStatusFilter === 'correct') return item.isCorrect;
      if (selectedStatusFilter === 'wrong') return item.isWrong;
      if (selectedStatusFilter === 'skipped') return item.isSkipped;
      if (selectedStatusFilter === 'marked') return item.isMarked;
      return true;
    });

  const attemptedTotal = questions.filter(
    (_, idx) =>
      session.userAnswers[idx] !== undefined ||
      (session.userMsqAnswers?.[idx] && session.userMsqAnswers[idx].length > 0) ||
      (session.userNatAnswers?.[idx] && session.userNatAnswers[idx].trim().length > 0) ||
      (session.userDescriptiveAnswers?.[idx] && session.userDescriptiveAnswers[idx].trim().length > 0)
  ).length;

  const handleAttachKey = async () => {
    if (!selectedKeyFile && !pastedAnswerKey.trim()) {
      setAttachError('Please select an Answer Key file or paste answer key content.');
      return;
    }

    setAttachLoading(true);
    setAttachError(null);

    try {
      if (onAttachAnswerKey) {
        await onAttachAnswerKey({
          file: selectedKeyFile || undefined,
          textData: pastedAnswerKey.trim() || undefined,
        });
      } else {
        const { paper: updatedPaper, updatedCount } = await UniversalMockService.attachLateAnswerKey(
          paper.id,
          {
            file: selectedKeyFile || undefined,
            textData: pastedAnswerKey.trim() || undefined,
          }
        );
        const recalculated = ExamService.calculateExamResult(session, updatedPaper);
        session.result = recalculated;
        setCurrentPaper(updatedPaper);
        setCurrentResult(recalculated);
      }

      setIsAttachModalOpen(false);
      setPastedAnswerKey('');
      setSelectedKeyFile(null);

      confetti({
        particleCount: 80,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#1DB974', '#4F6EF7', '#9B4DFF'],
      });
    } catch (err: any) {
      setAttachError(err?.message || 'Failed to attach answer key.');
    } finally {
      setAttachLoading(false);
    }
  };

  const handleShare = () => {
    const text = isDescriptive
      ? `📝 I completed "${paper.title}" descriptive practice on MOCK.AI!`
      : isScoreUnavailable
      ? `📝 I completed practice session for "${paper.title}" on MOCK.AI (${attemptedTotal}/${paper.totalQuestions} attempted)!`
      : `🎯 I scored ${result.totalScore}/${result.maxMarks} (${result.percentage}%) on "${paper.title}" on MOCK.AI!`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      alert('Score summary copied to clipboard!');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 space-y-8 animate-in fade-in duration-200">
      {/* ── Top Bar ───────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-surface-border dark:border-darkSurface-border">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-brand-primary">
            <span>Official Examination Result</span>
            <span>•</span>
            <span>{paper.tier}{isDescriptive ? ' • Descriptive Pen & Paper Mode' : ''}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold font-display text-surface-text dark:text-darkSurface-text">
            {paper.title}
          </h1>
          <p className="text-xs text-surface-muted dark:text-darkSurface-muted">
            Submitted on {new Date(result.submittedAt).toLocaleDateString()} at{' '}
            {new Date(result.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <button
            onClick={onRetake}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-white dark:bg-darkSurface-elev1 text-xs font-bold text-surface-text hover:bg-surface-elev1 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 text-brand-primary" />
            <span>Retake Paper</span>
          </button>
          <button
            onClick={onExplore}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-primary text-white text-xs font-bold hover:bg-brand-primary/90 transition-all shadow-sm shadow-brand-primary/20"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Back to Explore</span>
          </button>
        </div>
      </div>

      {/* ── Provisional Practice Notice Banner ── */}
      {((paper as any).isProvisionalPractice || paper.questions.some((q) => getClassificationTrustLevel(q.topicMetadata) === 'RULE_BASED_PROVISIONAL')) && (
        <div className="rounded-2xl p-4 bg-amber-500/10 border border-amber-500/25 flex items-center gap-3 text-xs text-amber-900 dark:text-amber-200" data-testid="results-provisional-banner">
          <Info className="w-4 h-4 text-amber-600 shrink-0" />
          <span>This test includes accepted provisional questions. Their classification has not necessarily received staff verification.</span>
        </div>
      )}

      {isDescriptive ? (
        /* ═══════════════════════════════════════════════════════════════════
           DESCRIPTIVE TIER 2 PRACTICE RESULTS & BENCHMARK REVIEW
           ═══════════════════════════════════════════════════════════════════ */
        <div className="space-y-8">
          {/* Summary Metric Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Modules Completed Card */}
            <div className="rounded-3xl bg-gradient-to-br from-brand-primary/10 via-brand-purple/5 to-transparent dark:from-brand-primary/20 dark:via-brand-purple/10 border border-brand-primary/20 p-6 flex flex-col justify-between shadow-sm">
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-brand-primary">
                  Descriptive Modules Attempted
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl sm:text-5xl font-extrabold font-display text-surface-text dark:text-darkSurface-text">
                    {result.correctCount} / {questions.length}
                  </span>
                  <span className="text-xs font-semibold text-surface-muted dark:text-darkSurface-muted">
                    Completed
                  </span>
                </div>
                <p className="text-xs text-surface-muted dark:text-darkSurface-muted">
                  Official SSC Tier 2 pen-and-paper syllabus (50 Marks Essay + 50 Marks Letter/Application).
                </p>
              </div>
              <div className="pt-4 mt-4 border-t border-brand-primary/20 flex items-center justify-between text-xs">
                <span className="font-bold text-surface-text dark:text-darkSurface-text">
                  Total Paper Marks: {paper.totalMarks}
                </span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Ready for Review
                </span>
              </div>
            </div>

            {/* Time Taken Card */}
            <div className="rounded-3xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border p-6 flex flex-col justify-between shadow-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-surface-muted">
                Exam Time & Pacing
              </span>
              <div className="text-center my-auto py-2">
                <div className="flex items-center justify-center gap-2 text-surface-text dark:text-darkSurface-text">
                  <Clock className="w-6 h-6 text-brand-primary" />
                  <span className="text-3xl font-extrabold font-display">
                    {formatTime(result.timeSpentSeconds)}
                  </span>
                </div>
                <span className="block text-xs text-surface-muted mt-1">
                  Official Duration: {paper.durationMinutes} Minutes
                </span>
              </div>
              <div className="text-[11px] text-surface-muted pt-2 border-t border-surface-border text-center">
                Pacing: ~{Math.round(result.timeSpentSeconds / 60)} min used out of {paper.durationMinutes} min
              </div>
            </div>

            {/* Evaluation Guidelines Card */}
            <div className="rounded-3xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border p-6 flex flex-col justify-between shadow-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-surface-muted">
                Evaluation Guidelines
              </span>
              <div className="space-y-1.5 py-1 text-xs text-surface-muted dark:text-darkSurface-muted">
                <div className="flex items-center gap-1.5 text-surface-text dark:text-darkSurface-text font-medium">
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Topic relevance & clarity (15M)</span>
                </div>
                <div className="flex items-center gap-1.5 text-surface-text dark:text-darkSurface-text font-medium">
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Structure & paragraph flow (15M)</span>
                </div>
                <div className="flex items-center gap-1.5 text-surface-text dark:text-darkSurface-text font-medium">
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Grammar & vocabulary (10M)</span>
                </div>
                <div className="flex items-center gap-1.5 text-surface-text dark:text-darkSurface-text font-medium">
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Word limit & format adherence (10M)</span>
                </div>
              </div>
              <button
                onClick={handleShare}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-surface-border text-xs font-bold text-surface-muted hover:text-surface-text transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share Summary</span>
              </button>
            </div>
          </div>

          {/* Module-by-Module Submissions & Benchmark Solutions */}
          <div className="space-y-6">
            <div>
              <h3 className="text-xl font-bold font-display text-surface-text dark:text-darkSurface-text">
                Candidate Submissions & Official Benchmark Solutions
              </h3>
              <p className="text-xs text-surface-muted dark:text-darkSurface-muted">
                Compare your drafted essay and letter with official SSC model answers and evaluation rubrics.
              </p>
            </div>

            {questions.map((q, idx) => {
              const draft = descriptiveAnswers[idx] || '';
              const wordCount = draft.trim() ? draft.trim().split(/\s+/).filter(Boolean).length : 0;
              const charCount = draft.length;
              const isExpanded = expandedExplanations[idx] !== false;

              // Parse target word limit
              const limitMatch = q.wordLimit?.match(/(\d+)\s*-\s*(\d+)/);
              const minLimit = limitMatch ? parseInt(limitMatch[1], 10) : 150;
              const maxLimit = limitMatch ? parseInt(limitMatch[2], 10) : 250;
              const isWithinLimit = wordCount >= minLimit && wordCount <= maxLimit;
              const isUnderLimit = wordCount > 0 && wordCount < minLimit;

              return (
                <div
                  key={q.id}
                  className="rounded-3xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border p-6 sm:p-8 shadow-sm space-y-6"
                >
                  {/* Module Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-surface-border dark:border-darkSurface-border">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center font-bold text-sm">
                        Q{idx + 1}
                      </div>
                      <div>
                        <h4 className="text-sm sm:text-base font-bold text-surface-text dark:text-darkSurface-text">
                          {q.sectionName}
                        </h4>
                        <span className="text-xs text-surface-muted">
                          Maximum Marks: {q.marks} Marks • Word Limit: {q.wordLimit || '200-250 words'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {wordCount === 0 ? (
                        <span className="px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-bold flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>Not Attempted</span>
                        </span>
                      ) : (
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 ${
                            isWithinLimit
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {wordCount} Words {isWithinLimit ? '(Optimal Range)' : isUnderLimit ? '(Below Target)' : '(Above Target)'}
                          </span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Question Prompt */}
                  <div className="p-4 rounded-2xl bg-surface-elev1/50 dark:bg-darkSurface-elev2/50 border border-surface-border dark:border-darkSurface-border space-y-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-surface-muted">
                      Official Question Topic
                    </span>
                    <div className="text-sm font-semibold text-surface-text dark:text-darkSurface-text leading-relaxed whitespace-pre-line">
                      <LatexRenderer content={q.questionText} />
                    </div>
                  </div>

                  {/* Candidate Drafted Content */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-surface-text dark:text-darkSurface-text">
                        <PenTool className="w-3.5 h-3.5 text-brand-primary" />
                        <span>Your Drafted Submission</span>
                      </div>
                      <span className="text-xs text-surface-muted">
                        {wordCount} words • {charCount} characters
                      </span>
                    </div>

                    {draft.trim() ? (
                      <div className="p-5 rounded-2xl bg-white dark:bg-darkSurface-elev2/30 border border-surface-border dark:border-darkSurface-border font-serif text-sm sm:text-base leading-relaxed text-surface-text dark:text-darkSurface-text whitespace-pre-line shadow-2xs">
                        {draft}
                      </div>
                    ) : (
                      <div className="p-8 rounded-2xl border border-dashed border-surface-border dark:border-darkSurface-border text-center space-y-1">
                        <p className="text-xs font-semibold text-surface-muted">
                          No written response was recorded for this module.
                        </p>
                        <p className="text-[11px] text-surface-muted">
                          You can review the benchmark model answer below to prepare for this topic.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Official SSC Evaluation Rubrics */}
                  {q.rubrics && q.rubrics.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-xs font-bold text-surface-text dark:text-darkSurface-text flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-amber-500" />
                        <span>Official Evaluation Rubrics</span>
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.rubrics.map((rubric, rIdx) => (
                          <div
                            key={rIdx}
                            className="p-3 rounded-xl bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20 text-xs font-medium text-surface-text dark:text-darkSurface-text flex items-center gap-2"
                          >
                            <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px] font-bold flex items-center justify-center shrink-0">
                              {rIdx + 1}
                            </span>
                            <span>{rubric}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Official SSC Model Solution */}
                  {q.modelSolution && (
                    <div className="space-y-2 pt-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-brand-primary">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Official SSC Model Benchmark Solution</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleExplanation(idx)}
                          className="text-xs font-bold text-brand-primary hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <span>{isExpanded ? 'Collapse Model Answer' : 'Expand Model Answer'}</span>
                          {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="p-6 rounded-2xl bg-brand-primary/5 dark:bg-brand-primary/10 border border-brand-primary/20 space-y-3 animate-in fade-in duration-200">
                          <div className="flex items-center justify-between text-[11px] font-bold text-brand-primary pb-2 border-b border-brand-primary/15">
                            <span>High-Scoring Standard Sample (Target Word Range Met)</span>
                            <span>Reference Standard</span>
                          </div>
                          <div className="text-xs sm:text-sm text-surface-text dark:text-darkSurface-text leading-relaxed whitespace-pre-line font-serif">
                            <LatexRenderer content={q.modelSolution} />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* ═══════════════════════════════════════════════════════════════════
           CBE OBJECTIVE RESULTS FLOW
           ═══════════════════════════════════════════════════════════════════ */
        <>
          {/* ── Authoritative Delivery (Server-Scored) Banner ─────────────── */}
          {isAuthoritative && (
            <div className="rounded-3xl bg-blue-500/10 border border-blue-500/30 p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-blue-900 dark:text-blue-300 flex items-center gap-2">
                    <span>Official Authoritative Evaluation</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-700 dark:text-blue-300">
                      Server-Scored
                    </span>
                  </h4>
                  <p className="text-xs text-blue-800/80 dark:text-blue-400/80 leading-relaxed">
                    This examination attempt was evaluated server-side by the authoritative UADUE delivery engine.
                    Raw score is sealed: {result?.totalRawScore ?? result?.totalScore} / {result?.maxMarks ?? paper.totalMarks}.
                    Normalized scoring is withheld until batch normalization.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ── Practice Mode (Answer Key Unavailable) Banner ─────────────── */}
          {isScoreUnavailable && (
            <div className="rounded-3xl bg-amber-500/10 border border-amber-500/30 p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-amber-900 dark:text-amber-300 flex items-center gap-2">
                    <span>Practice Mode — Answer Key Unavailable</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-700 dark:text-amber-300">
                      Unscored Attempt
                    </span>
                  </h4>
                  <p className="text-xs text-amber-800/80 dark:text-amber-400/80 leading-relaxed">
                    This paper was converted in practice mode without an official answer key. Your attempted answers and timing have been recorded, but scoring and correctness evaluations are disabled. No negative deductions or penalties have been applied.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAttachModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0 transition-colors shadow-sm"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Attach Answer Key</span>
              </button>
            </div>
          )}

          {/* ── Score Cards Overview ──────────────────────────────────────── */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Main Net Score Card */}
            <div className="md:col-span-2 rounded-3xl bg-gradient-to-br from-brand-primary/10 via-brand-purple/5 to-transparent dark:from-brand-primary/20 dark:via-brand-purple/10 border border-brand-primary/20 p-6 sm:p-8 flex flex-col justify-between shadow-sm">
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-brand-primary">
                  {isScoreUnavailable ? 'Attempt Status (Unscored Practice)' : 'Net Score (After Negative Deductions)'}
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl sm:text-5xl font-extrabold font-display text-surface-text dark:text-darkSurface-text">
                    {isScoreUnavailable ? 'Pending' : result.totalScore}
                  </span>
                  <span className="text-sm font-semibold text-surface-muted dark:text-darkSurface-muted">
                    {isScoreUnavailable ? `(${attemptedTotal} Attempted / ${result.totalQuestions} Questions)` : `/ ${result.maxMarks} Marks`}
                  </span>
                </div>
                <p className="text-xs text-surface-muted dark:text-darkSurface-muted">
                  {isScoreUnavailable
                    ? 'Official answer key has not been attached. Scoring will be computed automatically once answer key is uploaded.'
                    : hasMixedMarking
                    ? 'Calculated using official per-question marks and negative marking scheme.'
                    : `Calculated at +${paper.markingScheme?.marksPerCorrect ?? 2} marks per correct answer and -${paper.markingScheme?.negativeMarks ?? 0} marks per incorrect answer.`}
                </p>
              </div>

              <div className="pt-4 mt-4 border-t border-brand-primary/20 flex items-center justify-between text-xs">
                <span className="font-bold text-surface-text dark:text-darkSurface-text">
                  {isScoreUnavailable ? 'Scoring: Disabled (Practice Mode)' : `Accuracy: ${result.accuracy}%`}
                </span>
                <span className="text-surface-muted">
                  Time Taken: {formatTime(result.timeSpentSeconds)}
                </span>
              </div>
            </div>

            {/* Detailed Breakdown Numbers */}
            <div className="rounded-3xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border p-6 flex flex-col justify-between shadow-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-surface-muted">
                Question Status
              </span>
              <div className="space-y-2 py-2">
                {isScoreUnavailable ? (
                  <>
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Attempted
                      </span>
                      <span className="font-bold">{attemptedTotal}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-surface-muted font-medium">Unattempted</span>
                      <span className="font-bold">{result.unansweredCount}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-surface-muted">
                      <span>Evaluation</span>
                      <span className="font-medium text-amber-600 dark:text-amber-400">Awaiting Key</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Correct
                      </span>
                      <span className="font-bold">
                        {result.correctCount ?? 0} (+{positiveMarksEarned})
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 text-red-500 font-medium">
                        <XCircle className="w-3.5 h-3.5" /> Incorrect
                      </span>
                      <span className="font-bold">
                        {result.wrongCount ?? 0} (-{penaltyMarksDeducted})
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-surface-muted font-medium">Unattempted</span>
                      <span className="font-bold">{result.unansweredCount}</span>
                    </div>
                  </>
                )}
              </div>
              <div className="text-[11px] text-surface-muted pt-2 border-t border-surface-border">
                Total Attempted: {attemptedTotal} / {result.totalQuestions}
              </div>
            </div>

            {/* Percentile & Accuracy Metric */}
            <div className="rounded-3xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border p-6 flex flex-col justify-between shadow-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-surface-muted">
                {isScoreUnavailable ? 'Answer Key Status' : 'Overall Accuracy'}
              </span>
              <div className="text-center my-auto py-2">
                <span className={`text-4xl font-extrabold font-display ${isScoreUnavailable ? 'text-amber-500 text-2xl' : 'text-emerald-600 dark:text-emerald-400'}`}>
                  {isScoreUnavailable ? 'UNAVAILABLE' : `${result.accuracy}%`}
                </span>
                <span className="block text-xs text-surface-muted mt-1">
                  {isScoreUnavailable ? 'Late Key Supported' : 'Precision Rate'}
                </span>
              </div>
              <button
                onClick={handleShare}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-surface-border text-xs font-bold text-surface-muted hover:text-surface-text transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share Result</span>
              </button>
            </div>
          </div>

          {/* ── Section-Wise Performance Table ────────────────────────────── */}
          <div className="rounded-3xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border p-6 sm:p-8 shadow-sm space-y-4">
            <h3 className="text-base font-bold font-display text-surface-text dark:text-darkSurface-text">
              Section-Wise Performance Analysis
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-elev1 dark:bg-darkSurface-elev2 font-bold text-surface-muted border-b border-surface-border">
                  <tr>
                    <th className="p-3">Section</th>
                    <th className="p-3 text-center">Questions</th>
                    <th className="p-3 text-center">Attempted</th>
                    <th className="p-3 text-center text-emerald-600">Correct</th>
                    <th className="p-3 text-center text-red-500">Wrong</th>
                    <th className="p-3 text-center">Accuracy</th>
                    <th className="p-3 text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border dark:divide-darkSurface-border font-medium">
                  {Object.values(result.sectionResults || {}).map((sec) => (
                    <tr key={sec.sectionId} className="hover:bg-surface-elev1/40 transition-colors">
                      <td className="p-3 font-bold text-surface-text dark:text-darkSurface-text">
                        {sec.sectionName}
                      </td>
                      <td className="p-3 text-center text-surface-muted">{sec.totalQuestions}</td>
                      <td className="p-3 text-center">{sec.attempted}</td>
                      <td className="p-3 text-center text-emerald-600 font-bold">{isScoreUnavailable ? '—' : sec.correct}</td>
                      <td className="p-3 text-center text-red-500 font-bold">{isScoreUnavailable ? '—' : sec.wrong}</td>
                      <td className="p-3 text-center font-bold">
                        {isScoreUnavailable ? (
                          <span className="text-surface-muted">—</span>
                        ) : (
                          <span
                            className={`px-2 py-0.5 rounded-full ${
                              sec.accuracy >= 75
                                ? 'bg-emerald-500/10 text-emerald-600'
                                : sec.accuracy >= 50
                                ? 'bg-amber-500/10 text-amber-600'
                                : 'bg-red-500/10 text-red-500'
                            }`}
                          >
                            {sec.accuracy}%
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right font-extrabold text-brand-primary">
                        {isScoreUnavailable ? '—' : `${sec.score} / ${sec.maxMarks}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── Topic-wise Performance Breakdown ───────────────────────── */}
          {result.topicResults && Object.keys(result.topicResults).length > 0 && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-xl font-bold font-display text-surface-text dark:text-darkSurface-text">
                    Topic-wise Performance Breakdown
                  </h3>
                  <p className="text-xs text-surface-muted dark:text-darkSurface-muted">
                    Syllabus-level accuracy breakdown to pinpoint conceptual mastery and weak spots.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border overflow-hidden shadow-sm">
                <table className="w-full text-xs text-left">
                  <thead className="bg-surface-elev1 dark:bg-darkSurface-elev2 text-surface-muted font-bold border-b border-surface-border dark:border-darkSurface-border">
                    <tr>
                      <th className="p-3">Topic</th>
                      <th className="p-3 text-center">Questions</th>
                      <th className="p-3 text-center">Attempted</th>
                      <th className="p-3 text-center text-emerald-600">Correct</th>
                      <th className="p-3 text-center text-red-500">Wrong</th>
                      <th className="p-3 text-center">Accuracy</th>
                      <th className="p-3 text-right">Score</th>
                      {onPracticeTopic && <th className="p-3 text-right">Action</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-border dark:divide-darkSurface-border font-medium">
                    {Object.values(result.topicResults).map((top) => {
                      const isWeak = top.attempted > 0 && (top.accuracy < 60 || top.wrong > top.correct);
                      return (
                        <tr key={top.topicId} className="hover:bg-surface-elev1/40 transition-colors">
                          <td className="p-3 font-bold text-surface-text dark:text-darkSurface-text">
                            <div className="flex items-center gap-2">
                              <span>{top.topicName}</span>
                              {isWeak && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                                  Focus Needed
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-3 text-center text-surface-muted">{top.totalQuestions}</td>
                          <td className="p-3 text-center">{top.attempted}</td>
                          <td className="p-3 text-center text-emerald-600 font-bold">{isScoreUnavailable ? '—' : top.correct}</td>
                          <td className="p-3 text-center text-red-500 font-bold">{isScoreUnavailable ? '—' : top.wrong}</td>
                          <td className="p-3 text-center font-bold">
                            {isScoreUnavailable ? (
                              <span className="text-surface-muted">—</span>
                            ) : (
                              <span
                                className={`px-2 py-0.5 rounded-full ${
                                  top.accuracy >= 75
                                    ? 'bg-emerald-500/10 text-emerald-600'
                                    : top.accuracy >= 50
                                    ? 'bg-amber-500/10 text-amber-600'
                                    : 'bg-red-500/10 text-red-500'
                                }`}
                              >
                                {top.accuracy}%
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-right font-extrabold text-brand-primary">
                            {isScoreUnavailable ? '—' : `${top.score} / ${top.maxMarks}`}
                          </td>
                          {onPracticeTopic && (
                            <td className="p-3 text-right">
                              <button
                                type="button"
                                onClick={() => onPracticeTopic(top.topicId)}
                                className="px-2.5 py-1 rounded-lg bg-brand-primary/10 hover:bg-brand-primary text-brand-primary hover:text-white font-bold text-[11px] transition-colors"
                              >
                                Practice
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── Difficulty-wise Performance Breakdown ───────────────────── */}
          {result.difficultyResults && Object.keys(result.difficultyResults).some((k) => (result.difficultyResults![k]?.totalQuestions || 0) > 0) && (
            <div className="space-y-4">
              <div>
                <h3 className="text-xl font-bold font-display text-surface-text dark:text-darkSurface-text">
                  Difficulty-wise Performance
                </h3>
                <p className="text-xs text-surface-muted dark:text-darkSurface-muted">
                  Accuracy comparison between foundational 1-mark and advanced 2-mark examination problems.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {(['EASY', 'MEDIUM', 'HARD'] as const).map((diff) => {
                  const stat = result.difficultyResults?.[diff];
                  if (!stat || stat.totalQuestions === 0) return null;
                  const label = diff === 'HARD' ? '2-Mark Advanced' : '1-Mark Foundational';
                  return (
                    <div
                      key={diff}
                      className="p-5 rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border shadow-sm space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-surface-muted uppercase">{label}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-extrabold ${
                            stat.accuracy >= 70
                              ? 'bg-emerald-500/10 text-emerald-600'
                              : stat.accuracy >= 45
                              ? 'bg-amber-500/10 text-amber-600'
                              : 'bg-red-500/10 text-red-500'
                          }`}
                        >
                          {stat.accuracy}% Accuracy
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between pt-1">
                        <span className="text-2xl font-black text-surface-text dark:text-darkSurface-text">
                          {stat.correct} <span className="text-xs text-surface-muted font-normal">/ {stat.attempted} attempted</span>
                        </span>
                        <span className="text-xs font-bold text-brand-primary">
                          {stat.score} Marks
                        </span>
                      </div>
                      <div className="text-[11px] text-surface-muted flex justify-between">
                        <span>Total Questions: {stat.totalQuestions}</span>
                        <span>Wrong: {stat.wrong}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── Question-by-Question Solution Review ───────────────────────── */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold font-display text-surface-text dark:text-darkSurface-text">
                  Detailed Question Review & Verified Solutions
                </h3>
                <p className="text-xs text-surface-muted dark:text-darkSurface-muted">
                  Review every answer with full mathematical derivations and explanations.
                </p>
              </div>

              {/* Review Filter Controls */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Section Filter */}
                <select
                  value={selectedSectionFilter}
                  onChange={(e) => setSelectedSectionFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-surface-border dark:border-darkSurface-border bg-white dark:bg-darkSurface-elev1 text-xs font-semibold focus:outline-none"
                >
                  <option value="all">All Sections</option>
                  {paper.sections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>

                {/* Status Filter */}
                <div className="flex items-center gap-1 bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border rounded-xl p-1 text-xs">
                  {(isScoreUnavailable
                    ? [
                        { id: 'all', label: 'All' },
                        { id: 'attempted', label: 'Attempted' },
                        { id: 'skipped', label: 'Unattempted' },
                      ]
                    : [
                        { id: 'all', label: 'All' },
                        { id: 'correct', label: 'Correct' },
                        { id: 'wrong', label: 'Wrong' },
                        { id: 'skipped', label: 'Skipped' },
                      ]
                  ).map((st) => (
                    <button
                      key={st.id}
                      onClick={() => setSelectedStatusFilter(st.id)}
                      className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                        selectedStatusFilter === st.id
                          ? 'bg-brand-primary text-white shadow-sm'
                          : 'text-surface-muted hover:text-surface-text'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Questions List */}
            <div className="space-y-4">
              {filteredQuestions.map(
                ({ q, idx, userChoice, isAttempted, isCorrect, isWrong, isSkipped, qMarks, qNegative }) => {
                  const isExpanded = expandedExplanations[idx] !== false; // expanded by default

                return (
                  <div
                    key={q.id}
                    className="rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border p-5 sm:p-6 shadow-sm space-y-4"
                  >
                    {/* Question Header Status */}
                    <div className="flex flex-wrap items-center justify-between pb-3 border-b border-surface-border dark:border-darkSurface-border gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-extrabold text-surface-text dark:text-darkSurface-text">
                          Q{idx + 1}.
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-surface-elev2 dark:bg-darkSurface-elev2 text-surface-muted text-[10px] font-bold">
                          {q.sectionName}
                        </span>
                        {q.questionType && (
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              q.questionType === 'MSQ'
                                ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20'
                                : q.questionType === 'NAT'
                                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                                : 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                            }`}
                          >
                            {q.questionType}
                          </span>
                        )}
                        {(() => {
                          const meta = q.topicMetadata;
                          const topicName = meta?.primaryTopicName || (typeof q.topic === 'string' ? q.topic : null);
                          const subtopicName = meta?.subtopicName || q.subtopic;
                          const trust = getClassificationTrustLevel(meta);
                          return (
                            <>
                              {topicName && (
                                <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-[10px] font-semibold">
                                  {topicName}
                                  {subtopicName ? ` • ${subtopicName}` : ''}
                                </span>
                              )}
                              {trust === 'STAFF_VERIFIED' && (
                                <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold" data-testid="results-trust-badge">
                                  Verified
                                </span>
                              )}
                              {trust === 'RULE_BASED_PROVISIONAL' && (
                                <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[10px] font-bold" data-testid="results-trust-badge">
                                  Provisional
                                </span>
                              )}
                              {q.examId && (
                                <span className="px-2 py-0.5 rounded-md bg-surface-elev2 dark:bg-darkSurface-elev2 text-surface-muted border border-surface-border dark:border-darkSurface-border text-[10px] font-medium">
                                  PYQ: {q.examId.toUpperCase()}{q.year ? ` ${q.year}` : ''}
                                </span>
                              )}
                            </>
                          );
                        })()}
                      </div>

                      <div className="flex items-center gap-2">
                        {q.isMta ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full">
                            <Award className="w-3.5 h-3.5" />
                            <span>Marks to All (+{qMarks})</span>
                          </span>
                        ) : isScoreUnavailable ? (
                          isAttempted ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-500/10 px-2.5 py-0.5 rounded-full">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Attempted (Unscored)</span>
                            </span>
                          ) : (
                            <span className="text-xs font-semibold text-surface-muted bg-surface-elev2 dark:bg-darkSurface-elev2 px-2.5 py-0.5 rounded-full">
                              Unattempted
                            </span>
                          )
                        ) : isCorrect ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Correct (+{qMarks})</span>
                          </span>
                        ) : isWrong ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-red-500 bg-red-500/10 px-2.5 py-0.5 rounded-full">
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Wrong (-{Number(qNegative.toFixed(2))})</span>
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-surface-muted bg-surface-elev2 dark:bg-darkSurface-elev2 px-2.5 py-0.5 rounded-full">
                            Unattempted (0)
                          </span>
                        )}

                        {onReportQuestion && (
                          <button
                            onClick={() =>
                              onReportQuestion({
                                examId: paper.examId,
                                editionYear: paper.editionYear,
                                paperId: paper.id,
                                paperTitle: paper.title,
                                questionId: q.id,
                                questionNumber: idx + 1,
                                tier: paper.tier,
                                shift: paper.shift,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-surface-muted hover:text-amber-500 hover:bg-amber-500/10 border border-transparent hover:border-amber-500/20 transition-all cursor-pointer"
                            title="Report an issue with this question (incorrect formula, wrong answer key, rendering error, etc.)"
                          >
                            <AlertCircle className="w-3.5 h-3.5" />
                            <span>Report</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Question Text / Structured Academic Content */}
                    {((q.contentBlocks && q.contentBlocks.length > 0) ||
                      (q.questionText && q.questionText.trim().length > 0)) && (
                      <div className="text-xs sm:text-sm text-surface-text dark:text-darkSurface-text leading-relaxed font-medium">
                        <StructuredContentRenderer
                          blocks={q.contentBlocks}
                          fallbackText={q.questionText}
                          onZoomImage={setZoomImageUrl}
                          questionNumber={idx + 1}
                        />
                      </div>
                    )}

                    {/* Diagram if available (deduplicated against contentBlocks to prevent double-rendering) */}
                    {(() => {
                      const contentBlockAssetUrls = new Set(
                        (q.contentBlocks || [])
                          .filter((b) => (b.type === 'diagram' || b.type === 'image') && b.assetUrl)
                          .map((b) => b.assetUrl!)
                      );
                      const unrenderedDiagramUrls = (
                        q.diagramUrls && q.diagramUrls.length > 0
                          ? q.diagramUrls
                          : q.diagramUrl
                          ? [q.diagramUrl]
                          : []
                      ).filter((url) => !contentBlockAssetUrls.has(url));

                      if (unrenderedDiagramUrls.length === 0) return null;

                      return (
                        <div className="my-2 space-y-2">
                          {unrenderedDiagramUrls.map((url, dIdx) => (
                            <ExamAsset
                              key={dIdx}
                              url={url}
                              alt={`Diagram for Question ${idx + 1}`}
                              variant="diagram"
                              onZoom={setZoomImageUrl}
                            />
                          ))}
                        </div>
                      );
                    })()}

                    {/* Question Options or Numerical Answer Review */}
                    {q.questionType === 'NAT' ? (
                      /* NAT Review Comparison */
                      <div className="p-4 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev1/40 dark:bg-darkSurface-elev2/30 space-y-3 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="p-3 rounded-lg bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border">
                            <span className="text-[10px] font-bold uppercase text-surface-muted block mb-1">
                              Your Entered Answer
                            </span>
                            <span
                              className={`font-mono font-bold text-sm ${
                                isScoreUnavailable
                                  ? 'text-surface-text dark:text-darkSurface-text'
                                  : isCorrect
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : isWrong
                                  ? 'text-red-500'
                                  : 'text-surface-muted'
                              }`}
                            >
                              {session.userNatAnswers?.[idx] || 'Not Attempted'}
                            </span>
                          </div>
                          <div className="p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20">
                            <span className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400 block mb-1">
                              Official Accepted Range
                            </span>
                            <span className="font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400">
                              {isScoreUnavailable ? 'Pending Official Answer Key' : q.correctAnswer || 'Not Available'}
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : q.questionType === 'MSQ' ? (
                      /* MSQ Review Options */
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {q.options.map((optText, optIndex) => {
                          const optLetter = q.richOptions?.[optIndex]?.id || ['A', 'B', 'C', 'D', 'E', 'F'][optIndex] || String.fromCharCode(65 + optIndex);
                          const userMsq = session.userMsqAnswers?.[idx] || [];
                          const isUserPick = userMsq.includes(optIndex);
                          const isCorrectOpt = q.correctAnswerSets && q.correctAnswerSets.length > 0
                            ? q.correctAnswerSets.some((set) => set.includes(optLetter))
                            : q.correctAnswerSet && q.correctAnswerSet.length > 0
                            ? q.correctAnswerSet.includes(optLetter)
                            : q.correctAnswerIndices && q.correctAnswerIndices.length > 0
                            ? q.correctAnswerIndices.includes(optIndex)
                            : false;
                          const richOpt = q.richOptions?.[optIndex];
                          const optImage = richOpt?.imageUrl || q.optionImages?.[optIndex] || null;
                          const optBlocks = richOpt?.contentBlocks;

                          let optStyle =
                            'bg-surface-elev1/40 dark:bg-darkSurface-elev2/40 border-surface-border/60 text-surface-muted';
                          if (isScoreUnavailable) {
                            if (isUserPick) {
                              optStyle = 'bg-purple-500/10 border-purple-500 text-purple-700 dark:text-purple-300 font-bold';
                            }
                          } else if (isCorrectOpt) {
                            optStyle =
                              'bg-emerald-500/10 border-emerald-500 text-emerald-700 dark:text-emerald-300 font-bold';
                          } else if (isUserPick && !isCorrectOpt) {
                            optStyle =
                              'bg-red-500/10 border-red-500 text-red-700 dark:text-red-300';
                          }

                          return (
                            <div
                              key={optIndex}
                              className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs transition-all ${optStyle}`}
                            >
                              <span
                                className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5 ${
                                  isScoreUnavailable
                                    ? isUserPick
                                       ? 'bg-purple-600 text-white'
                                       : 'bg-surface-elev2 text-surface-muted'
                                    : isCorrectOpt
                                    ? 'bg-emerald-500 text-white'
                                    : isUserPick
                                    ? 'bg-red-500 text-white'
                                    : 'bg-surface-elev2 text-surface-muted'
                                }`}
                              >
                                {isUserPick ? '✓' : optLetter}
                              </span>
                              <div className="flex-1 pt-0.5 space-y-1.5 option-content text-left">
                                <OptionContentRenderer
                                  blocks={optBlocks}
                                  fallbackText={richOpt?.text ?? optText}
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
                      /* Standard MCQ Option Choices */
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {q.options.map((optText, optIndex) => {
                          const optLetter = q.richOptions?.[optIndex]?.id || ['A', 'B', 'C', 'D', 'E', 'F'][optIndex] || String.fromCharCode(65 + optIndex);
                          const isCorrectOpt = optIndex === q.correctAnswerIndex;
                          const isUserPick = userChoice === optIndex;
                          const richOpt = q.richOptions?.[optIndex];
                          const optImage = richOpt?.imageUrl || q.optionImages?.[optIndex] || null;
                          const optBlocks = richOpt?.contentBlocks;

                          let optStyle =
                            'bg-surface-elev1/40 dark:bg-darkSurface-elev2/40 border-surface-border/60 text-surface-muted';
                          if (isScoreUnavailable) {
                            if (isUserPick) {
                              optStyle = 'bg-brand-primary/10 border-brand-primary text-brand-primary font-bold';
                            }
                          } else if (isCorrectOpt) {
                            optStyle =
                              'bg-emerald-500/10 border-emerald-500 text-emerald-700 dark:text-emerald-300 font-bold';
                          } else if (isUserPick && !isCorrectOpt) {
                            optStyle =
                              'bg-red-500/10 border-red-500 text-red-700 dark:text-red-300';
                          }

                          return (
                            <div
                              key={optIndex}
                              className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs transition-all ${optStyle}`}
                            >
                              <span
                                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5 ${
                                  isScoreUnavailable
                                    ? isUserPick
                                      ? 'bg-brand-primary text-white'
                                      : 'bg-surface-elev2 text-surface-muted'
                                    : isCorrectOpt
                                    ? 'bg-emerald-500 text-white'
                                    : isUserPick
                                    ? 'bg-red-500 text-white'
                                    : 'bg-surface-elev2 text-surface-muted'
                                }`}
                              >
                                {optLetter}
                              </span>
                              <div className="flex-1 pt-0.5 space-y-1.5 option-content text-left">
                                <OptionContentRenderer
                                  blocks={optBlocks}
                                  fallbackText={richOpt?.text ?? optText}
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

                    {/* Detailed Solution Box */}
                    <div className="pt-2 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          onClick={() => toggleExplanation(idx)}
                          className="flex items-center gap-1.5 text-xs font-bold text-brand-primary hover:underline cursor-pointer"
                        >
                          <span>{isExpanded ? 'Hide Solution' : 'View Verified Solution'}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>

                        {onReportQuestion && (
                          <button
                            onClick={() =>
                              onReportQuestion({
                                examId: paper.examId,
                                editionYear: paper.editionYear,
                                paperId: paper.id,
                                paperTitle: paper.title,
                                questionId: q.id,
                                questionNumber: idx + 1,
                                tier: paper.tier,
                                shift: paper.shift,
                              })
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-surface-muted hover:text-amber-500 cursor-pointer transition-colors"
                          >
                            <AlertCircle className="w-3 h-3" />
                            <span>Question wrong or corrupted? Report</span>
                          </button>
                        )}
                      </div>

                      {isExpanded && (
                        <div className="p-4 rounded-xl bg-brand-primary/5 dark:bg-brand-primary/10 border border-brand-primary/20 space-y-2 text-xs animate-in fade-in duration-200">
                          <span className="font-bold text-brand-primary flex items-center gap-1 text-[11px] uppercase tracking-wider">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Correct Answer:{' '}
                            {q.isMta ? 'Marks to All (MTA)' : q.questionType === 'NAT' ? `Range ${q.correctAnswer}` : `Option ${q.correctAnswer}`}
                          </span>
                          <div className="text-surface-text dark:text-darkSurface-text leading-relaxed whitespace-pre-line">
                            <LatexRenderer content={q.explanation} />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {filteredQuestions.length === 0 && (
                <div className="text-center py-12 rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border text-surface-muted text-xs">
                  No questions match the current section and status filters.
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* ── Sponsored Learning Space (Post-Exam Analysis & Resources) ── */}
      <div className="mt-8">
        <AdSlot placement="exam_results_footer" format="responsive" />
      </div>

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
      {/* ── Attach Late Answer Key Modal ───────────────────────────────── */}
      {isAttachModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => !attachLoading && setIsAttachModalOpen(false)}
        >
          <div
            className="relative bg-white dark:bg-darkSurface-elev1 p-6 sm:p-8 rounded-3xl max-w-lg w-full shadow-2xl border border-surface-border dark:border-darkSurface-border space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-surface-border dark:border-darkSurface-border">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  <FileText className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-display font-bold text-lg text-surface-text dark:text-darkSurface-text">
                    Attach Official Answer Key
                  </h3>
                  <p className="text-xs text-surface-muted">
                    Score this paper without re-taking or losing recorded attempts
                  </p>
                </div>
              </div>
              <button
                onClick={() => !attachLoading && setIsAttachModalOpen(false)}
                className="p-1.5 rounded-xl text-surface-muted hover:bg-surface-elev2 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {attachError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{attachError}</span>
              </div>
            )}

            {/* File Upload Option */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-surface-muted">
                Option 1: Upload Answer Key File (.pdf, .txt, .csv)
              </label>
              <div className="border-2 border-dashed border-surface-border dark:border-darkSurface-border rounded-2xl p-4 text-center hover:border-brand-primary/50 transition-colors">
                <input
                  type="file"
                  accept=".pdf,.txt,.csv"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setSelectedKeyFile(f);
                  }}
                  className="hidden"
                  id="late-ak-file-input"
                />
                <label
                  htmlFor="late-ak-file-input"
                  className="cursor-pointer flex flex-col items-center gap-2"
                >
                  <Upload className="w-6 h-6 text-brand-primary" />
                  <span className="text-xs font-semibold text-surface-text dark:text-darkSurface-text">
                    {selectedKeyFile ? selectedKeyFile.name : 'Choose or drop answer key file'}
                  </span>
                  <span className="text-[11px] text-surface-muted">
                    Supports official GATE, SSC, UPSC, and institute answer keys
                  </span>
                </label>
              </div>
            </div>

            {/* Paste Text Option */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-surface-muted">
                Option 2: Paste Answer Key Text
              </label>
              <textarea
                value={pastedAnswerKey}
                onChange={(e) => setPastedAnswerKey(e.target.value)}
                placeholder={"Example format:\n1 A\n2 B\n3 C\n4 24.5 to 25.5\n5 MTA"}
                rows={4}
                className="w-full p-3 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev1 dark:bg-darkSurface-elev2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brand-primary"
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-surface-border dark:border-darkSurface-border">
              <button
                type="button"
                onClick={() => setIsAttachModalOpen(false)}
                disabled={attachLoading}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-surface-muted hover:text-surface-text transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAttachKey}
                disabled={attachLoading || (!selectedKeyFile && !pastedAnswerKey.trim())}
                className="px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary/90 text-white text-xs font-bold transition-all shadow-md active:scale-95 disabled:opacity-50 flex items-center gap-2"
              >
                {attachLoading ? (
                  <>Reconciling & Scoring...</>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Apply & Score Mock</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
