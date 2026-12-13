import React, { useMemo } from 'react';
import {
  GateDaPreparationStore,
  OFFICIAL_SUBJECTS,
} from '../../services/gateDa/gateDaPreparationStore';

interface GateDaPrepDashboardProps {
  onSelectSubject: (subjectId: string) => void;
  onSelectTopic: (topicId: string) => void;
  onOpenMistakes: () => void;
  onOpenRevision: () => void;
  onOpenAnalytics: () => void;
  userId?: string;
  refreshTick?: number;
}

export const GateDaPrepDashboard: React.FC<GateDaPrepDashboardProps> = ({
  onSelectSubject,
  onSelectTopic,
  onOpenMistakes,
  onOpenRevision,
  onOpenAnalytics,
  userId,
  refreshTick = 0,
}) => {
  const store = GateDaPreparationStore.getInstance();
  const metrics = useMemo(() => store.getOverallMetrics(), [store, userId, refreshTick]);
  const subjectSummaries = useMemo(() => store.getSubjectSummaries(), [store, userId, refreshTick]);
  const recommendedTopic = useMemo(() => store.getRecommendedNextTopic(), [store, userId, refreshTick]);
  const lastStudiedTopic = useMemo(() => {
    const lastId = store.getState().lastStudiedTopicId;
    return lastId ? store.getTopicById(lastId) : undefined;
  }, [store, userId, refreshTick]);

  return (
    <div className="space-y-8 animate-fadeIn" data-testid="gate-da-prep-dashboard">
      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-900 via-indigo-800 to-purple-900 text-white p-8 shadow-xl">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/30 text-indigo-200 text-xs font-semibold uppercase tracking-wider mb-3">
            <span>Official Syllabus • 196 Topics</span>
            <span className="w-1 h-1 rounded-full bg-indigo-300" />
            <span>2024, 2025 & 2026 Authentic Papers</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-2">
            GATE Data Science & Artificial Intelligence (DA)
          </h1>
          <p className="text-indigo-200 max-w-2xl text-sm sm:text-base mb-6">
            Your dedicated personal study room for GATE DA. Master all 196 official syllabus topics,
            track your notes and resources, practice authentic questions, and eliminate mistakes.
          </p>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/10">
              <span className="text-xs text-indigo-200 block font-medium">Syllabus Topics</span>
              <span className="text-2xl font-bold text-white">{metrics.totalTopics}</span>
              <span className="text-[11px] text-indigo-300 block mt-0.5">
                {metrics.populatedTopics} with authentic PYQs
              </span>
            </div>

            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/10">
              <span className="text-xs text-indigo-200 block font-medium">Overall Progress</span>
              <span className="text-2xl font-bold text-emerald-400">{metrics.overallCompletionPct}%</span>
              <span className="text-[11px] text-indigo-300 block mt-0.5">
                {metrics.studiedCount + metrics.practicedCount + metrics.testedCount + metrics.masteredCount} active
              </span>
            </div>

            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/10">
              <span className="text-xs text-indigo-200 block font-medium">Practiced / Tested</span>
              <span className="text-2xl font-bold text-amber-300">
                {metrics.practicedCount + metrics.testedCount + metrics.masteredCount}
              </span>
              <span className="text-[11px] text-indigo-300 block mt-0.5">
                {metrics.masteredCount} Mastered
              </span>
            </div>

            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/10">
              <span className="text-xs text-indigo-200 block font-medium">Practice Accuracy</span>
              <span className="text-2xl font-bold text-sky-300">{metrics.overallAccuracyPct}%</span>
              <span className="text-[11px] text-indigo-300 block mt-0.5">Across all sessions</span>
            </div>

            <button
              onClick={onOpenMistakes}
              className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/10 hover:bg-white/20 transition-all text-left group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-indigo-200 font-medium">Mistake Notebook</span>
                <span className="text-xs text-rose-300 group-hover:translate-x-0.5 transition-transform">→</span>
              </div>
              <span className="text-2xl font-bold text-rose-300">{metrics.unresolvedMistakesCount}</span>
              <span className="text-[11px] text-indigo-300 block mt-0.5">
                {metrics.totalMistakesCount} total logged
              </span>
            </button>

            <button
              onClick={onOpenRevision}
              className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/10 hover:bg-white/20 transition-all text-left group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-indigo-200 font-medium">Revision Queue</span>
                <span className="text-xs text-purple-300 group-hover:translate-x-0.5 transition-transform">→</span>
              </div>
              <span className="text-2xl font-bold text-purple-300">
                {metrics.needsRevisionCount + metrics.bookmarksCount}
              </span>
              <span className="text-[11px] text-indigo-300 block mt-0.5">
                {metrics.needsRevisionCount} weak topics
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Action / Resume Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Continue Preparation Card */}
        <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">
                {lastStudiedTopic ? 'Resume Recent Topic' : 'Recommended Next Step'}
              </span>
              <span className="text-xs text-slate-400">
                {lastStudiedTopic ? 'Last Visited' : 'Suggested Topic'}
              </span>
            </div>
            {lastStudiedTopic ? (
              <div>
                <h3 className="text-lg font-bold text-slate-800">{lastStudiedTopic.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lastStudiedTopic.subjectName} • {lastStudiedTopic.questionCount} Authentic PYQs
                </p>
              </div>
            ) : recommendedTopic ? (
              <div>
                <h3 className="text-lg font-bold text-slate-800">{recommendedTopic.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {recommendedTopic.subjectName} • {recommendedTopic.questionCount} Authentic PYQs
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-500">Pick any subject below to begin.</p>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-500">100% Official GATE DA Syllabus</span>
            {(lastStudiedTopic || recommendedTopic) && (
              <button
                onClick={() => onSelectTopic((lastStudiedTopic || recommendedTopic)!.id)}
                className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 transition shadow-sm"
              >
                Open Study Hub →
              </button>
            )}
          </div>
        </div>

        {/* Quick Nav Tools */}
        <div className="bg-slate-50 rounded-xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-2">
              Study Tools & Quick Hubs
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={onOpenMistakes}
                className="p-3 bg-white rounded-lg border border-slate-200 hover:border-indigo-300 hover:shadow-sm transition text-left"
              >
                <span className="text-lg block mb-1">📓</span>
                <span className="text-xs font-bold text-slate-800 block">Mistakes</span>
                <span className="text-[10px] text-slate-500">{metrics.unresolvedMistakesCount} unresolved</span>
              </button>

              <button
                onClick={onOpenRevision}
                className="p-3 bg-white rounded-lg border border-slate-200 hover:border-indigo-300 hover:shadow-sm transition text-left"
              >
                <span className="text-lg block mb-1">🔄</span>
                <span className="text-xs font-bold text-slate-800 block">Revision</span>
                <span className="text-[10px] text-slate-500">{metrics.needsRevisionCount} topics</span>
              </button>

              <button
                onClick={onOpenAnalytics}
                className="p-3 bg-white rounded-lg border border-slate-200 hover:border-indigo-300 hover:shadow-sm transition text-left"
              >
                <span className="text-lg block mb-1">📊</span>
                <span className="text-xs font-bold text-slate-800 block">Analytics</span>
                <span className="text-[10px] text-slate-500">Readiness & Data</span>
              </button>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs text-slate-500">
            <span>Authentic GATE DA 2024, 2025 & 2026 Corpus</span>
            <span>Zero Synthetic Questions</span>
          </div>
        </div>
      </div>

      {/* 8 Official Subjects Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Official GATE DA Subjects</h2>
            <p className="text-xs text-slate-500">
              8 syllabus sections covering all 196 topics. Select a subject to explore its topics.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4" data-testid="gate-da-subjects-grid">
          {subjectSummaries.map((s, idx) => {
            const hasActivity = s.studiedTopics + s.practicedTopics + s.testedTopics + s.masteredTopics > 0;
            return (
              <div
                key={s.subjectId}
                onClick={() => onSelectSubject(s.subjectId)}
                className="bg-white rounded-xl border border-slate-200 hover:border-indigo-400 hover:shadow-md transition-all p-5 cursor-pointer flex flex-col justify-between group"
                data-testid={`subject-card-${s.subjectId}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                      Section {idx + 1}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      {s.totalTopics} Topics
                    </span>
                  </div>

                  <h3 className="font-bold text-slate-800 text-base group-hover:text-indigo-600 transition-colors">
                    {s.subjectName}
                  </h3>

                  <p className="text-xs text-slate-500 mt-1">
                    {s.populatedTopics} populated with authentic questions • {s.emptyTopics} syllabus topics
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100">
                  {/* Progress bar */}
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-500">Completion</span>
                    <span className="font-bold text-slate-700">{s.completionPercentage}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-indigo-600 h-1.5 rounded-full transition-all duration-300"
                      style={{ width: `${s.completionPercentage}%` }}
                    />
                  </div>

                  {/* Status Pills */}
                  <div className="flex items-center justify-between mt-3 text-[11px] text-slate-500">
                    <span>
                      {hasActivity ? `${s.masteredTopics} Mastered` : 'Not Started'}
                    </span>
                    <span className="text-indigo-600 font-semibold group-hover:translate-x-0.5 transition-transform">
                      Explore Topics →
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
