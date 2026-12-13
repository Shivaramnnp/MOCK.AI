import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  Plus,
  Play,
  Edit3,
  Share2,
  Trash2,
  CheckCircle2,
  Circle,
  Clock,
  Search,
  BookOpen,
  Flame,
  ChevronRight,
  ChevronDown,
  Target,
  AlertCircle,
  Compass,
} from 'lucide-react';
import { TestHistory, DailyTask, DailyInsight, UserProfile, ExamTestSession } from '../types';
import { AdSlot } from '../components/ads/AdSlot';
import { PlatformStatsBar } from '../components/PlatformStatsBar';
import { AnalyticsService } from '../services/analyticsService';
import { ExamFocusGoal } from '../services/storage';

interface HomeScreenProps {
  tests: TestHistory[];
  profile: UserProfile;
  streakCount: number;
  dailyTasks: DailyTask[];
  dailyInsight: DailyInsight;
  activeSessions?: ExamTestSession[];
  onResumeSession?: (session: ExamTestSession) => void;
  onDiscardSession?: (sessionId: string) => void;
  onToggleTask: (taskId: string) => void;
  onOpenCreateModal: () => void;
  onStartTest: (test: TestHistory) => void;
  onEditTest: (test: TestHistory) => void;
  onDeleteTest: (testId: string) => void;
  onPublishTest?: (test: TestHistory) => void;
  onTopicPractice?: (examId?: string) => void;
  onGateDaPrep?: () => void;
  onBrowseExams?: () => void;
  onSelectExam?: (examId: string) => void;
  examFocus?: ExamFocusGoal;
  onChangeExamFocus?: (goal: ExamFocusGoal) => void;
}

const GOAL_OPTIONS: { id: ExamFocusGoal; label: string }[] = [
  { id: 'all', label: 'All Exams' },
  { id: 'gate-da', label: 'GATE DA' },
  { id: 'ssc-chsl', label: 'SSC CHSL' },
  { id: 'gate', label: 'GATE (All)' },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  tests,
  profile,
  streakCount,
  dailyTasks,
  dailyInsight,
  activeSessions = [],
  onResumeSession,
  onDiscardSession,
  onToggleTask,
  onOpenCreateModal,
  onStartTest,
  onEditTest,
  onDeleteTest,
  onTopicPractice,
  onGateDaPrep,
  onBrowseExams,
  onSelectExam,
  examFocus,
  onChangeExamFocus,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [localGoal, setLocalGoal] = useState<ExamFocusGoal>(examFocus ?? 'all');
  const [insightsOpen, setInsightsOpen] = useState(false);

  const activeGoal = examFocus ?? localGoal;
  const handleGoalChange = (goal: ExamFocusGoal) => {
    setLocalGoal(goal);
    onChangeExamFocus?.(goal);
  };

  // Calculate statistics from authoritative analytics service
  const overallStats = useMemo(
    () => AnalyticsService.getOverallStats(profile?.uid || 'guest'),
    [profile?.uid, tests]
  );
  const avgScore = overallStats.avgScore;
  const completedTasksCount = dailyTasks.filter((t) => t.isDone).length;

  const unfinishedTest = tests.find((t) => t.lastTakenAt === null);

  const categories = ['All', ...Array.from(new Set(tests.map((t) => t.category)))];

  const filteredTests = tests.filter((t) => {
    const matchesCategory = selectedCategory === 'All' || t.category === selectedCategory;
    const matchesSearch =
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleShare = async (test: TestHistory) => {
    const jsonStr = JSON.stringify(test, null, 2);
    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(jsonStr);
        alert(`Test "${test.title}" copied to clipboard as JSON!`);
      } catch {
        alert('Unable to copy test JSON to clipboard.');
      }
    }
  };

  const renderPrimaryPracticeCard = () => {
    if (activeGoal === 'gate-da') {
      return (
        <div
          className="rounded-3xl bg-gradient-to-br from-indigo-900 via-indigo-800 to-purple-900 border border-indigo-700/40 p-6 text-white shadow-lg flex flex-col justify-between gap-4"
          data-testid="home-gate-da-banner"
        >
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/15 text-indigo-100">
              Focused Goal • GATE DA
            </span>
            <h2 className="text-xl font-extrabold font-display">
              Continue GATE DA Prep
            </h2>
            <p className="text-xs text-indigo-100/90 leading-relaxed">
              Study 196 syllabus topics, track notes, take topic tests, and review mistakes in one place.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => (onGateDaPrep ? onGateDaPrep() : onTopicPractice?.('gate'))}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-indigo-900 font-bold text-xs shadow-sm hover:bg-indigo-50 transition-all"
            >
              <span>Open GATE DA Hub</span>
              <ChevronRight className="w-4 h-4" />
            </button>
            {onTopicPractice && (
              <button
                type="button"
                onClick={() => onTopicPractice('gate')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs border border-white/20 transition-all"
              >
                <Target className="w-3.5 h-3.5" />
                <span>Quick Topic Test</span>
              </button>
            )}
          </div>
        </div>
      );
    }

    if (activeGoal === 'ssc-chsl' || activeGoal === 'gate') {
      const isChsl = activeGoal === 'ssc-chsl';
      const title = isChsl ? 'Practice SSC CHSL' : 'Practice GATE';
      const subtitle = isChsl
        ? 'Jump directly into Tier 1 & Tier 2 mock papers or chapter-wise practice.'
        : 'Solve official previous-year GATE papers or focus on specific subjects.';
      return (
        <div className="rounded-3xl bg-white dark:bg-darkSurface-elev1 border border-brand-primary/25 p-6 shadow-sm flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-brand-primary/10 text-brand-primary">
              Focused Goal • {isChsl ? 'SSC CHSL' : 'GATE'}
            </span>
            <h2 className="text-xl font-extrabold font-display text-surface-text dark:text-darkSurface-text">
              {title}
            </h2>
            <p className="text-xs text-surface-muted dark:text-darkSurface-muted leading-relaxed">
              {subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            {onTopicPractice && (
              <button
                type="button"
                onClick={() => onTopicPractice(activeGoal)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-primary text-white font-bold text-xs shadow-sm hover:brightness-110 transition-all"
              >
                <Target className="w-3.5 h-3.5" />
                <span>Start Topic Practice</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => (onSelectExam ? onSelectExam(activeGoal) : onBrowseExams?.())}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surface-elev2 dark:bg-darkSurface-elev2 text-surface-text dark:text-darkSurface-text font-semibold text-xs border border-surface-border dark:border-darkSurface-border hover:border-brand-primary/40 transition-all"
            >
              <Compass className="w-3.5 h-3.5 text-brand-primary" />
              <span>Full Mock Papers</span>
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="rounded-3xl bg-white dark:bg-darkSurface-elev1 border border-brand-primary/25 p-6 shadow-sm flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            Step 1 • Guided Practice
          </span>
          <h2 className="text-xl font-extrabold font-display text-surface-text dark:text-darkSurface-text">
            Practice by Exam or Topic
          </h2>
          <p className="text-xs text-surface-muted dark:text-darkSurface-muted leading-relaxed">
            Choose an exam and syllabus topic to start practicing right away with real previous-year questions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-2">
          {onTopicPractice && (
            <button
              type="button"
              onClick={() => onTopicPractice('gate')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-primary text-white font-bold text-xs shadow-sm hover:brightness-110 transition-all"
            >
              <Target className="w-3.5 h-3.5" />
              <span>Topic Practice</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
          {onBrowseExams && (
            <button
              type="button"
              onClick={onBrowseExams}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surface-elev2 dark:bg-darkSurface-elev2 text-surface-text dark:text-darkSurface-text font-semibold text-xs border border-surface-border dark:border-darkSurface-border hover:border-brand-primary/40 transition-all"
            >
              <Compass className="w-3.5 h-3.5 text-brand-primary" />
              <span>Browse Exams</span>
            </button>
          )}
          {onGateDaPrep && (
            <button
              type="button"
              onClick={onGateDaPrep}
              data-testid="home-gate-da-banner"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-bold text-xs border border-indigo-500/20 hover:bg-indigo-500/20 transition-all"
            >
              <span>GATE DA Hub</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 space-y-6 animate-in fade-in duration-300">
      {/* ── Calm Header & Focus Goal Bar ──────────────────────────────── */}
      <div className="rounded-3xl bg-gradient-to-r from-brand-primary/10 via-brand-variant/5 to-transparent p-5 sm:p-6 border border-brand-primary/15 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-display font-black text-surface-text dark:text-darkSurface-text">
              Welcome back, {profile.fullName || 'Scholar'}
            </h1>
            <p className="text-xs sm:text-sm text-surface-muted dark:text-darkSurface-muted mt-1">
              Pick one path below to start practicing, or create a custom test from your own notes.
            </p>
          </div>

          {/* Light Summary Pills */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="px-3 py-1.5 rounded-xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border text-xs font-semibold text-surface-text dark:text-darkSurface-text">
              {tests.length} Tests
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border text-xs font-semibold text-brand-primary">
              {avgScore}% Avg
            </span>
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs font-bold text-amber-600 dark:text-amber-400">
              <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              <span>{streakCount}d Streak</span>
            </span>
          </div>
        </div>

        {/* My Study Goal Selector */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-brand-primary/10">
          <span className="text-xs font-bold text-surface-muted dark:text-darkSurface-muted mr-1">
            My Study Goal:
          </span>
          {GOAL_OPTIONS.map((goal) => {
            const isSelected = activeGoal === goal.id;
            return (
              <button
                key={goal.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleGoalChange(goal.id)}
                className={`px-3 py-1 rounded-full text-xs font-bold transition-all border ${
                  isSelected
                    ? 'bg-brand-primary text-white border-brand-primary shadow-sm'
                    : 'bg-white/80 dark:bg-darkSurface-elev1 border-surface-border dark:border-darkSurface-border text-surface-muted dark:text-darkSurface-muted hover:text-surface-text dark:hover:text-darkSurface-text'
                }`}
              >
                {goal.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Guided Two-Card Start Here Row ────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {renderPrimaryPracticeCard()}

        {/* Secondary Card: Custom Test Creator */}
        <div className="rounded-3xl bg-gradient-to-br from-brand-primary via-indigo-600 to-brand-variant p-6 text-white shadow-lg flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/20 text-white">
              Step 2 • Custom AI Test
            </span>
            <h2 className="text-xl font-bold font-display">
              Create Test from Notes
            </h2>
            <p className="text-xs text-white/85 leading-relaxed max-w-md">
              Turn any topic name, PDF document, or YouTube lecture into an instant custom practice test.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={onOpenCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-brand-primary font-bold text-xs shadow-md hover:bg-indigo-50 active:scale-95 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Create Custom Test</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Continue Test Section (Persistent Saved Tests) ───────────── */}
      {activeSessions && activeSessions.length > 0 && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-brand-primary animate-pulse" />
              <h2 className="text-xl font-bold font-display text-surface-text dark:text-darkSurface-text">
                Continue Tests ({activeSessions.length})
              </h2>
            </div>
            <span className="text-xs text-surface-muted dark:text-darkSurface-muted">
              Resume in-progress mock exams exactly where you left off
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeSessions.map((sess) => {
              // Calculate answered count
              let answeredCount = 0;
              if (sess.questionStatuses) {
                Object.values(sess.questionStatuses).forEach((st) => {
                  if (st === 'ANSWERED' || st === 'ANSWERED_AND_MARKED_FOR_REVIEW') {
                    answeredCount++;
                  }
                });
              } else if (sess.userAnswers) {
                answeredCount = Object.keys(sess.userAnswers).length;
              }

              const totalQuestions = Object.keys(sess.questionStatuses || {}).length || 100;
              const percent = Math.min(100, Math.round((answeredCount / totalQuestions) * 100));

              // Time formatting
              const safeTime = Number.isFinite(sess.timeRemainingSeconds) && sess.timeRemainingSeconds >= 0
                ? Math.floor(sess.timeRemainingSeconds)
                : (sess.durationSeconds || 3600);
              const mins = Math.floor(safeTime / 60);
              const secs = safeTime % 60;
              const timeFormatted = `${mins}:${secs.toString().padStart(2, '0')}`;

              // Relative last saved time
              const elapsedMinutes = Math.max(0, Math.floor((Date.now() - (sess.lastSavedAt || sess.startedAt)) / 60000));
              const lastSavedStr =
                elapsedMinutes < 1
                  ? 'Just now'
                  : elapsedMinutes === 1
                  ? '1 minute ago'
                  : elapsedMinutes < 60
                  ? `${elapsedMinutes} minutes ago`
                  : `${Math.floor(elapsedMinutes / 60)} hours ago`;

              return (
                <div
                  key={sess.sessionId}
                  className="rounded-3xl bg-white dark:bg-darkSurface-elev1 border border-brand-primary/25 hover:border-brand-primary p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-brand-primary/10 text-brand-primary font-extrabold text-[11px] uppercase tracking-wider">
                        {sess.examId === 'gate' ? 'GATE' : 'SSC CHSL'} {sess.tier ? `• ${sess.tier}` : ''}
                      </span>
                      <span className="text-[11px] font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full uppercase">
                        {sess.status}
                      </span>
                    </div>

                    <h3 className="font-bold text-sm sm:text-base text-surface-text dark:text-darkSurface-text line-clamp-2">
                      {sess.paperTitle}
                    </h3>

                    {(sess.examDate || sess.shift) && (
                      <p className="text-xs text-surface-muted dark:text-darkSurface-muted">
                        {[sess.examDate, sess.shift].filter(Boolean).join(' • ')}
                      </p>
                    )}
                  </div>

                  {/* Progress & Timing */}
                  <div className="space-y-2 pt-2 border-t border-surface-border dark:border-darkSurface-border text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-surface-muted">Progress:</span>
                      <span className="font-bold text-surface-text dark:text-darkSurface-text">
                        {answeredCount} / {totalQuestions} answered
                      </span>
                    </div>
                    {/* Progress Bar */}
                    <div className="w-full h-2 rounded-full bg-surface-elev2 dark:bg-darkSurface-elev2 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-brand-primary to-brand-variant rounded-full transition-all"
                        style={{ width: `${percent}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-surface-muted pt-1">
                      <div className="flex items-center gap-1.5 font-mono font-bold text-surface-text dark:text-darkSurface-text">
                        <Clock className="w-3.5 h-3.5 text-brand-primary" />
                        <span>Time left: {timeFormatted}</span>
                      </div>
                      <span className="text-[11px] text-surface-muted">
                        Saved: {lastSavedStr}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2">
                    {onDiscardSession && (
                      <button
                        onClick={() => {
                          if (window.confirm('Discard this test attempt? Progress will be permanently lost.')) {
                            onDiscardSession(sess.sessionId);
                          }
                        }}
                        className="p-2 rounded-xl text-surface-muted hover:text-red-500 hover:bg-red-500/10 transition-colors"
                        title="Discard Test"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => onResumeSession?.(sess)}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-brand-primary to-brand-variant text-white font-bold text-xs sm:text-sm shadow-md hover:brightness-110 active:scale-95 transition-all"
                    >
                      <Play className="w-4 h-4 fill-white" />
                      <span>Resume Test</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Resume Unfinished Test (if any) ───────────────────────────── */}
      {unfinishedTest && (
        <div className="rounded-3xl bg-amber-500/10 border border-amber-500/25 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <Play className="w-5 h-5 fill-white" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                Unattempted Test Ready
              </span>
              <h4 className="font-bold text-sm sm:text-base text-surface-text dark:text-darkSurface-text">
                {unfinishedTest.title}
              </h4>
              <p className="text-xs text-surface-muted dark:text-darkSurface-muted">
                {unfinishedTest.questions.length} Questions • {unfinishedTest.category}
              </p>
            </div>
          </div>
          <button
            onClick={() => onStartTest(unfinishedTest)}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs sm:text-sm shadow-md transition-colors self-start sm:self-auto"
          >
            Start Test Now
          </button>
        </div>
      )}

      {/* ── Your Tests Section ───────────────────────────────────────── */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold font-display text-surface-text dark:text-darkSurface-text">
              Your Tests ({tests.length})
            </h2>
            <p className="text-xs text-surface-muted dark:text-darkSurface-muted">
              Select any test to start practice, edit questions, or review analytics
            </p>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search tests..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-white dark:bg-darkSurface-elev1 text-xs text-surface-text dark:text-darkSurface-text focus:outline-none focus:border-brand-primary"
            />
          </div>
        </div>

        {/* Category Filter Pills */}
        {categories.length > 2 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 transition-all ${
                  selectedCategory === cat
                    ? 'bg-brand-primary text-white shadow-sm'
                    : 'bg-surface-elev1 dark:bg-darkSurface-elev2 border border-surface-border dark:border-darkSurface-border text-surface-muted hover:text-surface-text'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* Tests Grid */}
        {filteredTests.length === 0 ? (
          <div className="text-center py-12 px-4 rounded-3xl border border-dashed border-surface-border dark:border-darkSurface-border">
            <BookOpen className="w-12 h-12 text-surface-muted mx-auto mb-3 opacity-50" />
            <h3 className="font-bold text-base text-surface-text dark:text-darkSurface-text">
              No tests found
            </h3>
            <p className="text-xs text-surface-muted dark:text-darkSurface-muted mt-1 max-w-sm mx-auto">
              Create your first test using any PDF, doc, YouTube link, or topic.
            </p>
            <button
              onClick={onOpenCreateModal}
              className="mt-4 px-5 py-2.5 rounded-xl bg-brand-primary text-white font-bold text-xs shadow-md hover:brightness-110"
            >
              + Create Test
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTests.map((test) => {
              const hasScore = test.bestScorePercent !== null && test.bestScorePercent !== undefined;

              return (
                <div
                  key={test.id}
                  className="group relative rounded-3xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border hover:border-brand-primary/50 shadow-sm hover:shadow-card p-5 flex flex-col justify-between transition-all"
                >
                  <div>
                    {/* Top Row: Category + Question Count */}
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-brand-primary/10 text-brand-primary">
                        {test.category || 'General'}
                      </span>
                      <span className="text-xs font-medium text-surface-muted dark:text-darkSurface-muted flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>{test.questions.length} Questions</span>
                      </span>
                    </div>

                    {/* Title */}
                    <h3 className="font-bold text-base text-surface-text dark:text-darkSurface-text group-hover:text-brand-primary transition-colors line-clamp-2">
                      {test.title}
                    </h3>

                    {/* Best Score or Unattempted Status */}
                    <div className="mt-3">
                      {hasScore ? (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-surface-muted dark:text-darkSurface-muted">
                              Best Score:
                            </span>
                            <span className="font-bold text-brand-primary">
                              {test.bestScore} / {test.bestTotal} ({test.bestScorePercent}%)
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-surface-elev2 dark:bg-darkSurface-elev2 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-brand-primary to-brand-variant"
                              style={{ width: `${test.bestScorePercent}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-amber-500 font-semibold flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>Not taken yet</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="flex items-center justify-between mt-5 pt-3 border-t border-surface-border dark:border-darkSurface-border">
                    <button
                      onClick={() => onStartTest(test)}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-brand-primary to-brand-variant text-white text-xs font-bold shadow-md hover:brightness-110 active:scale-95 transition-all"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" />
                      <span>{hasScore ? 'Re-take' : 'Start'}</span>
                    </button>

                    <div className="flex items-center gap-1 text-surface-muted">
                      <button
                        onClick={() => onEditTest(test)}
                        title="Edit in Studio"
                        className="p-1.5 rounded-lg hover:bg-surface-elev2 dark:hover:bg-darkSurface-elev2 hover:text-brand-primary transition-colors"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleShare(test)}
                        title="Share / Copy JSON"
                        className="p-1.5 rounded-lg hover:bg-surface-elev2 dark:hover:bg-darkSurface-elev2 hover:text-brand-primary transition-colors"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Delete test "${test.title}"?`)) {
                            onDeleteTest(test.id);
                          }
                        }}
                        title="Delete test"
                        className="p-1.5 rounded-lg hover:bg-red-500/10 hover:text-brand-red transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── Collapsible Daily Coach, Study Checklist & Platform Stats ─── */}
        <div className="rounded-3xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border shadow-sm overflow-hidden mt-6">
          <button
            type="button"
            aria-expanded={insightsOpen}
            onClick={() => setInsightsOpen((prev) => !prev)}
            className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-surface-elev2/40 dark:hover:bg-darkSurface-elev2/40 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="font-bold text-sm sm:text-base text-surface-text dark:text-darkSurface-text truncate">
                  Daily Coach, Checklist & Platform Stats
                </h3>
                <p className="text-xs text-surface-muted dark:text-darkSurface-muted truncate">
                  {completedTasksCount}/{dailyTasks.length} checklist tasks complete • Focus: {dailyInsight.focusArea}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-primary shrink-0">
              <span>{insightsOpen ? 'Hide' : 'Show'}</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${insightsOpen ? 'rotate-180' : ''}`} />
            </span>
          </button>

          {insightsOpen && (
            <div className="px-5 sm:px-6 pb-6 pt-3 border-t border-surface-border dark:border-darkSurface-border space-y-5 animate-in fade-in duration-150">
              <PlatformStatsBar variant="compact" />

              <div className="rounded-2xl bg-surface-elev2/40 dark:bg-darkSurface-elev2/40 border border-surface-border dark:border-darkSurface-border p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-brand-primary">
                    Daily AI Learning Coach
                  </span>
                  <span className="text-xs text-surface-muted dark:text-darkSurface-muted font-mono">
                    {dailyInsight.dateStr}
                  </span>
                </div>
                <h4 className="font-bold text-sm text-surface-text dark:text-darkSurface-text">
                  {dailyInsight.title}
                </h4>
                <p className="text-xs text-surface-muted dark:text-darkSurface-muted leading-relaxed">
                  {dailyInsight.summary}
                </p>
              </div>

              {dailyTasks.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-surface-muted dark:text-darkSurface-muted">
                      Today's Study Checklist
                    </span>
                    <span className="text-xs font-bold text-surface-muted dark:text-darkSurface-muted">
                      {completedTasksCount} of {dailyTasks.length} completed
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {dailyTasks.map((task) => (
                      <div
                        key={task.id}
                        onClick={() => onToggleTask(task.id)}
                        className={`cursor-pointer flex items-center gap-3 p-3.5 rounded-2xl border transition-all ${
                          task.isDone
                            ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                            : 'bg-surface-elev2 dark:bg-darkSurface-elev2 border-surface-border dark:border-darkSurface-border text-surface-text dark:text-darkSurface-text hover:border-brand-primary'
                        }`}
                      >
                        {task.isDone ? (
                          <CheckCircle2 className="w-5 h-5 text-brand-green shrink-0" />
                        ) : (
                          <Circle className="w-5 h-5 text-surface-muted dark:text-darkSurface-muted shrink-0" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-xs sm:text-sm font-semibold truncate ${
                              task.isDone ? 'line-through opacity-80' : ''
                            }`}
                          >
                            {task.title}
                          </p>
                          <span className="text-[10px] text-surface-muted dark:text-darkSurface-muted block">
                            {task.description}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Non-distracting footer slot only outside Single-Exam Focus Mode ── */}
        {activeGoal === 'all' && (
          <div className="mt-6">
            <AdSlot placement="home_banner" />
          </div>
        )}
      </div>
    </div>
  );
};
