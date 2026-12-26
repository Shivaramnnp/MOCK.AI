import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Award,
  CheckCircle2,
  AlertCircle,
  Play,
  RotateCcw,
  BookOpen,
  HelpCircle,
  FileCheck2,
  ChevronRight,
  Target,
  Lock,
} from 'lucide-react';
import { ExamService } from '../services/examService';
import {
  TimerAccommodationMode,
  getSessionIIInfoForPlan,
  resolveExamTimerPlan,
} from '../services/exam/sectionalTimerPolicy';
import { ExamPaper } from '../types';
import { AdSlot } from '../components/ads/AdSlot';
import { SyllabusModal } from '../components/exam/SyllabusModal';

interface ExamDetailScreenProps {
  examId: string;
  userId?: string;
  onBack: () => void;
  onStartPaper: (paper: ExamPaper, options?: { timerMode?: TimerAccommodationMode }) => void;
  isStaff?: boolean;
  onStaffTestPaper?: (paperId: string) => void;
  onTopicPractice?: (examId: string) => void;
}

export const ExamDetailScreen: React.FC<ExamDetailScreenProps> = ({
  examId,
  userId,
  onBack,
  onStartPaper,
  isStaff = false,
  onStaffTestPaper,
  onTopicPractice,
}) => {
  const exam = ExamService.getExamById(examId);
  const papers = useMemo(() => ExamService.getPaperMetadataForExam(examId), [examId]);
  const [loadingPaperId, setLoadingPaperId] = useState<string | null>(null);

  const availableTiers = useMemo(() => {
    const tiers = Array.from(new Set(papers.map((p) => p.tier || 'Tier 1'))).sort();
    return tiers.length > 0 ? tiers : ['Tier 1', 'Tier 2'];
  }, [papers]);

  const [selectedTier, setSelectedTier] = useState<string>(() => availableTiers[0] || 'Tier 1');
  const [selectedYear, setSelectedYear] = useState<number>(2025);
  const [selectedShift, setSelectedShift] = useState<string>('All');
  const [selectedDate, setSelectedDate] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showInstructions, setShowInstructions] = useState<boolean>(false);
  const [showSyllabus, setShowSyllabus] = useState<boolean>(false);
  const [timerMode, setTimerMode] = useState<TimerAccommodationMode>('standard');

  React.useEffect(() => {
    if (availableTiers.length > 0 && !availableTiers.includes(selectedTier)) {
      setSelectedTier(availableTiers[0]);
    }
  }, [availableTiers, selectedTier]);

  const tierPapers = useMemo(() => {
    return papers.filter((p) => (p.tier || 'Tier 1') === selectedTier);
  }, [papers, selectedTier]);

  const availableYearsForTier = useMemo(() => {
    const yrs = Array.from(new Set(tierPapers.map((p) => p.editionYear))).sort((a, b) => b - a);
    return yrs.length > 0 ? yrs : exam?.availableYears || [];
  }, [tierPapers, exam]);

  // Adjust selectedYear if current year is not in availableYearsForTier
  React.useEffect(() => {
    if (availableYearsForTier.length > 0 && !availableYearsForTier.includes(selectedYear)) {
      setSelectedYear(availableYearsForTier[0]);
      setSelectedDate('All');
      setSelectedShift('All');
    }
  }, [availableYearsForTier, selectedYear]);

  const availableDates = useMemo(() => {
    const dates = Array.from(
      new Set(tierPapers.filter((p) => p.editionYear === selectedYear).map((p) => p.date))
    ).sort();
    return ['All', ...dates];
  }, [tierPapers, selectedYear]);

  const availableShifts = useMemo(() => {
    const shifts = Array.from(
      new Set(tierPapers.filter((p) => p.editionYear === selectedYear).map((p) => p.shift))
    ).sort();
    return ['All', ...shifts];
  }, [tierPapers, selectedYear]);

  const handleStartPaperClick = async (paperId: string) => {
    if (loadingPaperId) return;
    const activeSession = ExamService.getActiveSession(paperId, userId);
    const effectiveMode: TimerAccommodationMode = activeSession?.timerMode || timerMode;
    const dispatchStart = (loadedPaper: ExamPaper) => {
      const plan = resolveExamTimerPlan(loadedPaper, effectiveMode);
      if (plan) {
        onStartPaper(loadedPaper, { timerMode: effectiveMode });
      } else {
        onStartPaper(loadedPaper);
      }
    };

    const cached = ExamService.getPaperById(paperId, userId);
    if (cached) {
      dispatchStart(cached);
      return;
    }
    setLoadingPaperId(paperId);
    try {
      const fullPaper = await ExamService.getPaperByIdAsync(paperId, userId);
      if (fullPaper) {
        dispatchStart(fullPaper);
      }
    } finally {
      setLoadingPaperId(null);
    }
  };

  // Filter papers
  const filteredPapers = tierPapers.filter((paper) => {
    const matchesYear = paper.editionYear === selectedYear;
    const matchesShift =
      selectedShift === 'All' || paper.shift.toLowerCase().includes(selectedShift.toLowerCase());
    const matchesDate = selectedDate === 'All' || paper.date === selectedDate;
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      query.length === 0 ||
      paper.title.toLowerCase().includes(query) ||
      (paper.paperCode && paper.paperCode.toLowerCase().includes(query)) ||
      (paper.discipline && paper.discipline.toLowerCase().includes(query));
    return matchesYear && matchesShift && matchesDate && matchesSearch;
  });

  const samplePaper = filteredPapers[0] || tierPapers[0];

  const examTimerStandardPlan = useMemo(
    () => resolveExamTimerPlan(samplePaper, 'standard'),
    [samplePaper]
  );

  const examTimerPreviewPlan = useMemo(
    () => resolveExamTimerPlan(samplePaper, timerMode),
    [samplePaper, timerMode]
  );

  const examTimerScribePlan = useMemo(
    () => resolveExamTimerPlan(samplePaper, 'scribe_eligible'),
    [samplePaper]
  );

  const sectionalPreviewPlan =
    examTimerPreviewPlan?.kind === 'sectional_locked' ? examTimerPreviewPlan : null;

  const sessionIIInfo = sectionalPreviewPlan
    ? getSessionIIInfoForPlan(sectionalPreviewPlan.policyId)
    : [];

  const activePattern = useMemo(() => {
    if (samplePaper) {
      return {
        durationMinutes: examTimerPreviewPlan?.totalMinutes ?? samplePaper.durationMinutes,
        totalQuestions: samplePaper.totalQuestions,
        totalMarks: samplePaper.totalMarks,
        marksPerCorrect: samplePaper.markingScheme.marksPerCorrect,
        negativeMarks: samplePaper.markingScheme.negativeMarks,
        paperType: samplePaper.paperType || 'CBE_OBJECTIVE',
        sections: samplePaper.sections.map((s) => s.name),
      };
    }
    return {
      durationMinutes: exam?.defaultPattern.durationMinutes ?? 60,
      totalQuestions: exam?.defaultPattern.totalQuestions ?? 100,
      totalMarks: exam?.defaultPattern.totalMarks ?? 200,
      marksPerCorrect: exam?.defaultPattern.markingScheme.marksPerCorrect ?? 2.0,
      negativeMarks: exam?.defaultPattern.markingScheme.negativeMarks ?? 0.5,
      paperType: 'CBE_OBJECTIVE' as const,
      sections: exam?.defaultPattern.sections || [],
    };
  }, [samplePaper, examTimerPreviewPlan, exam]);

  if (!exam) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-surface-muted">Exam details not found.</p>
        <button
          onClick={onBack}
          className="px-4 py-2 bg-brand-primary text-white rounded-xl text-xs font-bold"
        >
          Return to Explore
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 space-y-8 animate-in fade-in duration-200">
      {/* ── Breadcrumb & Back Nav ────────────────────────────────────── */}
      <div className="flex items-center gap-2 text-xs text-surface-muted dark:text-darkSurface-muted">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 hover:text-brand-primary transition-colors font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Explore Exams</span>
        </button>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-surface-text dark:text-darkSurface-text font-bold">
          {exam.name}
        </span>
      </div>

      {/* ── Exam Header Card ─────────────────────────────────────────── */}
      <div className="rounded-3xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-primary/10 text-brand-primary border border-brand-primary/20">
                {exam.category}
              </span>
              <span className="text-xs font-semibold text-surface-muted dark:text-darkSurface-muted">
                {exam.organization}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-surface-text dark:text-darkSurface-text">
              {exam.fullName} ({exam.name})
            </h1>
            <p className="text-xs sm:text-sm text-surface-muted dark:text-darkSurface-muted max-w-3xl leading-relaxed">
              {exam.description}
            </p>
          </div>

          <div className="flex flex-col gap-2 self-start md:self-center shrink-0 w-full sm:w-auto">
            {onTopicPractice && (
              <button
                type="button"
                onClick={() => onTopicPractice(examId)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-brand-primary text-white text-xs font-bold shadow-sm hover:bg-brand-primary/90 transition-all w-full"
              >
                <Target className="w-4 h-4" />
                <span>Topic-wise Practice</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowInstructions(!showInstructions)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev1 dark:bg-darkSurface-elev2 text-xs font-bold text-surface-text dark:text-darkSurface-text hover:bg-surface-elev2 transition-colors w-full"
            >
              <HelpCircle className="w-4 h-4 text-brand-primary" />
              <span>Exam Pattern & Instructions</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSyllabus(true)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev1 dark:bg-darkSurface-elev2 text-xs font-bold text-surface-text dark:text-darkSurface-text hover:bg-surface-elev2 transition-colors w-full"
            >
              <BookOpen className="w-4 h-4 text-brand-primary" />
              <span>Syllabus</span>
            </button>
          </div>
        </div>

        {/* Exam Pattern Specs Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-2xl bg-surface-elev1/50 dark:bg-darkSurface-elev2/50 border border-surface-border/50 dark:border-darkSurface-border/50 text-xs">
          <div>
            <span className="text-surface-muted block text-[11px] font-medium">Duration</span>
            <span className="font-bold text-surface-text dark:text-darkSurface-text text-sm">
              {activePattern.durationMinutes} Minutes
            </span>
          </div>
          <div>
            <span className="text-surface-muted block text-[11px] font-medium">
              {activePattern.paperType === 'DESCRIPTIVE' ? 'Format' : 'Total Questions'}
            </span>
            <span className="font-bold text-surface-text dark:text-darkSurface-text text-sm">
              {activePattern.paperType === 'DESCRIPTIVE'
                ? `${activePattern.totalQuestions} Descriptive Qs`
                : `${activePattern.totalQuestions} MCQs`}
            </span>
          </div>
          <div>
            <span className="text-surface-muted block text-[11px] font-medium">Total Marks</span>
            <span className="font-bold text-surface-text dark:text-darkSurface-text text-sm">
              {activePattern.totalMarks} Marks
            </span>
          </div>
          <div>
            <span className="text-surface-muted block text-[11px] font-medium">
              {activePattern.paperType === 'DESCRIPTIVE' ? 'Evaluation' : 'Marking Scheme'}
            </span>
            <span className="font-bold text-surface-text dark:text-darkSurface-text text-sm">
              {activePattern.paperType === 'DESCRIPTIVE'
                ? 'Rubric-Based (50m each)'
                : `+${activePattern.marksPerCorrect} / ${activePattern.negativeMarks > 0 ? `-${activePattern.negativeMarks}` : '0'} Marks`}
            </span>
          </div>
        </div>

        {/* Timer Mode Selector (Locked Sectional or Free-Navigation Compensatory Time) */}
        {examTimerPreviewPlan && examTimerStandardPlan && examTimerScribePlan && (
          <div className={`p-4 rounded-2xl border space-y-3 text-xs ${
            sectionalPreviewPlan
              ? 'bg-indigo-500/5 dark:bg-indigo-500/10 border-indigo-500/20'
              : 'bg-sky-500/5 dark:bg-sky-500/10 border-sky-500/20'
          }`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                {sectionalPreviewPlan ? (
                  <>
                    <div className="flex items-center gap-1.5 font-bold text-indigo-700 dark:text-indigo-300">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Strictly Locked Sectional Timer (
                        {sectionalPreviewPlan.policyId.includes('tier2')
                          ? 'Tier 2 Session I'
                          : 'Tier 1'}{' '}
                        • 2026 Pattern)
                      </span>
                    </div>
                    <p className="text-[11px] text-surface-muted dark:text-darkSurface-muted">
                      Each section auto-submits and locks at 00:00. No switching back, manual skipping ahead, or unused-minute carry-over.
                    </p>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-1.5 font-bold text-sky-700 dark:text-sky-300">
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Exam Timer Mode (
                        {examTimerPreviewPlan.kind === 'overall_free'
                          ? examTimerPreviewPlan.label
                          : exam.name}{' '}
                        • Free Navigation)
                      </span>
                    </div>
                    <p className="text-[11px] text-surface-muted dark:text-darkSurface-muted">
                      No sectional timing — navigate freely across all sections and revisit questions within the overall clock.
                    </p>
                  </>
                )}
              </div>

              <div
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border shrink-0"
                role="group"
                aria-label="Timer accommodation mode"
              >
                <button
                  type="button"
                  data-testid="timer-mode-standard"
                  aria-pressed={timerMode === 'standard'}
                  onClick={() => setTimerMode('standard')}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    timerMode === 'standard'
                      ? 'bg-brand-primary text-white shadow-xs'
                      : 'text-surface-muted hover:text-surface-text'
                  }`}
                >
                  Standard ({examTimerStandardPlan.totalMinutes}m)
                </button>
                <button
                  type="button"
                  data-testid="timer-mode-scribe"
                  aria-pressed={timerMode === 'scribe_eligible'}
                  onClick={() => setTimerMode('scribe_eligible')}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                    timerMode === 'scribe_eligible'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-surface-muted hover:text-surface-text'
                  }`}
                >
                  Scribe-Eligible ({examTimerScribePlan.totalMinutes}m)
                </button>
              </div>
            </div>

            {sectionalPreviewPlan && (
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2">
                {sectionalPreviewPlan.sections.map((secRule) => {
                  const mins =
                    timerMode === 'scribe_eligible'
                      ? secRule.scribeMinutes
                      : secRule.standardMinutes;
                  return (
                    <div
                      key={secRule.sectionId}
                      className="px-2.5 py-1.5 rounded-xl bg-white/80 dark:bg-darkSurface-elev1/80 border border-indigo-500/15"
                    >
                      <span className="block text-[10px] text-surface-muted truncate">
                        {secRule.label}
                      </span>
                      <span className="font-bold text-surface-text dark:text-darkSurface-text">
                        {secRule.questionCount}Q • {mins}m locked
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="space-y-1 text-[11px] text-surface-muted dark:text-darkSurface-muted">
              <p>
                Compensatory time (+20 min/hr) applies to all candidates eligible for a scribe, even if they choose not to use one.
              </p>
              {sessionIIInfo.length > 0 && (
                <p>
                  Same-day Session II (not MCQ-simulated here):{' '}
                  {sessionIIInfo.map((item) =>
                    `${item.label}: ${
                      timerMode === 'scribe_eligible'
                        ? `${item.scribeMinutes}m`
                        : `${item.standardMinutes}m`
                    }`
                  ).join(' • ')}
                  .
                </p>
              )}
            </div>
          </div>
        )}

        {/* Instructions Collapsible Box */}
        {showInstructions && (
          <div className="p-5 rounded-2xl bg-brand-primary/5 border border-brand-primary/20 space-y-3 text-xs animate-in fade-in duration-200">
            <h4 className="font-bold text-brand-primary flex items-center gap-1.5 text-sm">
              <FileCheck2 className="w-4 h-4" />
              {selectedTier} Examination Rules & Instructions
            </h4>
            <ul className="space-y-1.5 text-surface-text dark:text-darkSurface-text list-disc list-inside">
              {activePattern.paperType === 'DESCRIPTIVE' ? (
                <>
                  <li>Descriptive pen & paper mode evaluation comprising Essay Writing (50 marks) and Letter/Application Writing (50 marks).</li>
                  <li>Strict adherence to word limits is evaluated: Essay (200-250 words) and Letter (150-200 words).</li>
                  <li>Marking rubrics focus on Relevance (15m), Structure & Coherence (15m), Language & Grammar (10m), and Format Adherence (10m).</li>
                  <li>Official SSC reference model solutions are provided upon submission for comparative self-evaluation.</li>
                </>
              ) : selectedTier === 'Tier 2' ? (
                <>
                  <li>Tier 2 Computer Based Examination carries <strong>3.0 marks</strong> per correct answer, with <strong>1.0 mark</strong> deducted for each wrong answer.</li>
                  <li>
                    Session I includes 5 independently timed, strictly locked modules:{' '}
                    {sectionalPreviewPlan
                      ? sectionalPreviewPlan.sections
                          .map((r) => {
                            const mins =
                              timerMode === 'scribe_eligible' ? r.scribeMinutes : r.standardMinutes;
                            return `${r.label} (${r.questionCount}Q — ${mins}m)`;
                          })
                          .join(', ')
                      : `Mathematical Abilities (30Q — ${timerMode === 'scribe_eligible' ? '40m' : '30m'}), Reasoning (30Q — ${timerMode === 'scribe_eligible' ? '40m' : '30m'}), English Language, General Awareness, and Computer Knowledge`}
                    .
                  </li>
                  {sectionalPreviewPlan && (
                    <>
                      <li>Each module auto-saves, locks, and opens the next module immediately at 00:00 with no switching back, manual skipping ahead, or unused-minute carry-over.</li>
                      {sessionIIInfo.length > 0 && (
                        <li>
                          Session II Skill/Typing tests (not simulated in MCQ mode):{' '}
                          {sessionIIInfo
                            .map((item) =>
                              `${item.label} (${
                                timerMode === 'scribe_eligible'
                                  ? `${item.scribeMinutes}m`
                                  : `${item.standardMinutes}m`
                              })`
                            )
                            .join(' and ')}
                          .
                        </li>
                      )}
                    </>
                  )}
                  <li>Computer Knowledge Module is qualifying in nature, while Merit is evaluated across Sections I & II.</li>
                  <li>Visual diagrams and math formulas are high-resolution with click-to-zoom support.</li>
                </>
              ) : (
                <>
                  <li>
                    Each question carries <strong>{activePattern.marksPerCorrect} {activePattern.marksPerCorrect === 1 ? 'mark' : 'marks'}</strong>.{' '}
                    {activePattern.negativeMarks > 0 ? (
                      <>
                        For each wrong answer, <strong>{activePattern.negativeMarks} {activePattern.negativeMarks === 1 ? 'mark' : 'marks'}</strong> will be deducted.
                      </>
                    ) : (
                      <>There is <strong>no negative marking</strong> for wrong answers.</>
                    )}
                  </li>
                  <li>There is no negative marking for unattempted questions.</li>
                  {sectionalPreviewPlan ? (
                    <>
                      <li>
                        Each of the {sectionalPreviewPlan.sections.length} sections runs on an independent{' '}
                        <strong>{timerMode === 'scribe_eligible' ? '20-minute' : '15-minute'}</strong> locked clock ({sectionalPreviewPlan.totalMinutes} minutes total).
                      </li>
                      <li>When a section timer hits 00:00, your answers save automatically, that section locks permanently, and the next section opens right away. You cannot switch back, skip ahead, or carry unused minutes forward.</li>
                      <li>If you finish a section early, review or wait within that same section until the clock hits 00:00.</li>
                    </>
                  ) : (
                    <>
                      <li>
                        Questions can be navigated freely across {activePattern.sections.length || 'all'} sections during the {activePattern.durationMinutes} minutes.
                      </li>
                      <li>When the timer reaches 00:00, the test will automatically be saved and submitted.</li>
                    </>
                  )}
                </>
              )}
            </ul>
          </div>
        )}
      </div>

      {/* ── Sponsored Learning Space (Pattern & Preparation Resources) ─ */}
      <AdSlot placement="exam_detail_preview" format="rectangle" />

      {/* ── Previous-Year Papers Section ──────────────────────────────── */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold font-display text-surface-text dark:text-darkSurface-text">
              Previous-Year Papers ({tierPapers.length})
            </h2>
            <p className="text-xs text-surface-muted dark:text-darkSurface-muted">
              Select an exam tier and shift-wise question paper to start a simulation.
            </p>
          </div>

          {/* Tier Selection Tabs */}
          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border">
            {availableTiers.map((tier) => {
              const isSelected = selectedTier === tier;
              const count = papers.filter((p) => (p.tier || 'Tier 1') === tier).length;
              return (
                <button
                  key={tier}
                  onClick={() => {
                    setSelectedTier(tier);
                    setSelectedShift('All');
                    setSelectedDate('All');
                  }}
                  className={`flex items-center gap-2 px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    isSelected
                      ? 'bg-brand-primary text-white shadow-sm'
                      : 'text-surface-muted hover:text-surface-text dark:hover:text-darkSurface-text'
                  }`}
                >
                  <span>{tier}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-surface-elev2 dark:bg-darkSurface-elev2 text-surface-muted'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Filters: Year, Date & Shift & Search */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border rounded-xl p-1 text-xs">
              <span className="text-surface-muted px-2 font-bold">Year:</span>
              {availableYearsForTier.map((yr) => (
                <button
                  key={yr}
                  onClick={() => {
                    setSelectedYear(yr);
                    setSelectedDate('All');
                    setSelectedShift('All');
                  }}
                  className={`px-3 py-1 rounded-lg font-bold transition-all ${
                    selectedYear === yr
                      ? 'bg-brand-primary text-white shadow-sm'
                      : 'text-surface-muted hover:text-surface-text'
                  }`}
                >
                  {yr}
                </button>
              ))}
            </div>

            {availableDates.length > 2 && (
              <div className="flex items-center gap-1 bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border rounded-xl p-1 text-xs">
                <span className="text-surface-muted px-2 font-bold">Date:</span>
                <select
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  aria-label="Filter papers by exam date"
                  className="bg-transparent text-surface-text dark:text-darkSurface-text font-bold px-2 py-1 rounded-lg focus:outline-none cursor-pointer"
                >
                  {availableDates.map((d) => (
                    <option key={d} value={d} className="dark:bg-darkSurface-elev1">
                      {d === 'All' ? 'All Dates' : d}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {availableShifts.length > 2 && (
              <div className="flex items-center gap-1 bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border rounded-xl p-1 text-xs">
                <span className="text-surface-muted px-2 font-bold">Shift:</span>
                {availableShifts.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSelectedShift(s)}
                    className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                      selectedShift === s
                        ? 'bg-brand-primary text-white shadow-sm'
                        : 'text-surface-muted hover:text-surface-text'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Search Discipline / Paper Code */}
          <div className="w-full sm:w-64">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search paper or code (e.g. CS, EE, DA)..."
              className="w-full px-3.5 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-white dark:bg-darkSurface-elev1 text-xs text-surface-text dark:text-darkSurface-text placeholder-surface-muted focus:outline-none focus:ring-2 focus:ring-brand-primary shadow-xs"
            />
          </div>
        </div>

        {/* Papers Grid */}
        <div className="grid grid-cols-1 gap-4">
          {filteredPapers.map((paper) => {
            const activeSession = ExamService.getActiveSession(paper.id, userId);
            const effectiveMode: TimerAccommodationMode = activeSession?.timerMode || timerMode;
            const paperTimerPlan = resolveExamTimerPlan(paper, effectiveMode);
            const paperSectionalPlan =
              paperTimerPlan?.kind === 'sectional_locked' ? paperTimerPlan : null;
            const displayDurationMinutes = paperTimerPlan?.totalMinutes ?? paper.durationMinutes;
            const activeRemainingMinutes = activeSession
              ? Math.floor(
                  (activeSession.sectionalTimerEnabled
                    ? (activeSession.sectionTimeRemainingSeconds ?? activeSession.timeRemainingSeconds)
                    : activeSession.timeRemainingSeconds) / 60
                )
              : 0;
            const history = ExamService.getAttemptHistory(paper.id, userId);
            const bestAttempt = history.length > 0
              ? history.reduce((prev, curr) =>
                  (curr.result?.totalScore || 0) > (prev.result?.totalScore || 0) ? curr : prev
                )
              : null;

            return (
              <div
                key={paper.id}
                className="rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border p-6 shadow-sm hover:shadow-md transition-all space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {paper.paperCode && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-primary text-white shadow-xs">
                          {paper.paperCode}
                        </span>
                      )}
                      {paper.paperType === 'DESCRIPTIVE' ? (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                          Descriptive (Pen & Paper Mode)
                        </span>
                      ) : paper.tier === 'Tier 2' ? (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                          CBE Objective ({paper.totalQuestions} Questions)
                        </span>
                      ) : paper.isComplete === false ? (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" />
                          Partial Paper ({paper.totalQuestions} Questions)
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                          Official Complete Paper
                        </span>
                      )}
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-surface-elev2 dark:bg-darkSurface-elev2 text-surface-muted dark:text-darkSurface-muted border border-surface-border dark:border-darkSurface-border">
                        {paper.tier}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-surface-elev2 dark:bg-darkSurface-elev2 text-surface-muted dark:text-darkSurface-muted border border-surface-border dark:border-darkSurface-border">
                        {paper.language}
                      </span>
                      {activeSession && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                          {activeSession.timerMode === 'scribe_eligible'
                            ? 'Scribe-Eligible • '
                            : activeSession.sectionalTimerEnabled
                            ? 'Standard • '
                            : ''}
                          Test In-Progress ({activeRemainingMinutes}m{' '}
                          {activeSession.sectionalTimerEnabled ? 'sec left' : 'left'})
                        </span>
                      )}
                    </div>

                    <h3 className="text-xl font-bold font-display text-surface-text dark:text-darkSurface-text">
                      {paper.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-surface-muted dark:text-darkSurface-muted">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-brand-primary" />
                        <span>Date: {paper.date} ({paper.shift})</span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-brand-primary" />
                        <span>
                          Duration: {displayDurationMinutes} Mins
                          {paperSectionalPlan
                            ? ' (Section-locked)'
                            : paperTimerPlan?.mode === 'scribe_eligible'
                            ? ' (Scribe-Eligible)'
                            : ''}
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-brand-primary" />
                        <span>Max Marks: {paper.totalMarks} ({paper.totalQuestions} Questions)</span>
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-3 shrink-0">
                    {bestAttempt && bestAttempt.result && (
                      <div className="text-right hidden sm:block pr-2">
                        <span className="block text-[10px] uppercase font-bold text-surface-muted">
                          Best Score
                        </span>
                        <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                          {bestAttempt.result.totalScore} / {paper.totalMarks}
                        </span>
                        <span className="text-[10px] text-surface-muted block">
                          ({bestAttempt.result.percentage}%)
                        </span>
                      </div>
                    )}

                    {isStaff && onStaffTestPaper && (
                      <button
                        type="button"
                        onClick={() => onStaffTestPaper(paper.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 transition-all shadow-sm"
                      >
                        <FileCheck2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span>Staff Testing Mode</span>
                      </button>
                    )}

                    <button
                      disabled={loadingPaperId === paper.id}
                      onClick={() => handleStartPaperClick(paper.id)}
                      className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm disabled:opacity-70 ${
                        activeSession
                          ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-500/20'
                          : 'bg-brand-primary hover:bg-brand-primary/90 text-white shadow-brand-primary/20'
                      }`}
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>
                        {loadingPaperId === paper.id
                          ? 'Loading Paper...'
                          : activeSession
                          ? 'Resume Exam'
                          : paper.paperType === 'DESCRIPTIVE'
                          ? 'Start Descriptive Practice'
                          : 'Start Simulation'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Section Distribution Preview */}
                <div className="pt-3 border-t border-surface-border/50 dark:border-darkSurface-border/50">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {paper.sections.map((sec) => {
                      const secRule = paperSectionalPlan?.sections.find((r) => r.sectionId === sec.id);
                      const secMins = secRule
                        ? effectiveMode === 'scribe_eligible'
                          ? secRule.scribeMinutes
                          : secRule.standardMinutes
                        : null;
                      return (
                        <div
                          key={sec.id}
                          className="px-3 py-2 rounded-xl bg-surface-elev1/40 dark:bg-darkSurface-elev2/40 border border-surface-border/40 text-xs"
                        >
                          <span className="text-[10px] text-surface-muted block font-medium">
                            {sec.name}
                          </span>
                          <span className="font-bold text-surface-text dark:text-darkSurface-text">
                            {sec.questionCount} Questions • {sec.maxMarks} Marks
                            {secMins !== null ? ` • ${secMins}m` : ''}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}

          {filteredPapers.length === 0 && (
            <div className="text-center py-12 rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border space-y-2 px-4">
              <BookOpen className="w-8 h-8 mx-auto text-surface-muted/40" />
              <p className="text-sm font-semibold text-surface-text dark:text-darkSurface-text">
                {papers.length === 0
                  ? `No papers imported yet for ${exam.name}`
                  : 'No papers found for the selected shift'}
              </p>
              <p className="text-xs text-surface-muted dark:text-darkSurface-muted max-w-xl mx-auto">
                {papers.length === 0
                  ? `Place official ${exam.name} PDF/DOCX question papers and answer keys in web/src/data/real_exams/ and run the UADUE ingestor to publish playable mock tests.`
                  : 'Try switching the Shift filter to "All".'}
              </p>
            </div>
          )}
        </div>
      </div>

      <SyllabusModal
        isOpen={showSyllabus}
        onClose={() => setShowSyllabus(false)}
        exam={exam}
      />
    </div>
  );
};
