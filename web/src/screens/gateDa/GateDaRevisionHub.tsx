import React, { useMemo } from 'react';
import { GateDaPreparationStore } from '../../services/gateDa/gateDaPreparationStore';

interface GateDaRevisionHubProps {
  onBack: () => void;
  onOpenTopic: (topicId: string) => void;
  onOpenMistakes: () => void;
  userId?: string;
  refreshTick?: number;
}

export const GateDaRevisionHub: React.FC<GateDaRevisionHubProps> = ({
  onBack,
  onOpenTopic,
  onOpenMistakes,
  userId,
  refreshTick = 0,
}) => {
  const store = GateDaPreparationStore.getInstance();
  const allTopics = useMemo(() => store.getAllTopics(), [store, userId, refreshTick]);

  const revisionTopics = useMemo(() => {
    return allTopics.filter((t) => {
      const prog = store.getTopicProgress(t.id);
      return prog.studyStatus === 'NEEDS_REVISION';
    });
  }, [allTopics, store, userId, refreshTick]);

  const bookmarkedQuestions = useMemo(() => {
    return store.getBookmarkedQuestions();
  }, [store, userId, refreshTick]);

  const unresolvedMistakes = useMemo(() => {
    return store.getMistakes({ resolved: false });
  }, [store, userId, refreshTick]);

  return (
    <div className="space-y-6 animate-fadeIn" data-testid="gate-da-revision-hub">
      {/* Header */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm">
        <button
          onClick={onBack}
          className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 mb-3 flex items-center gap-1 group"
        >
          <span className="group-hover:-translate-x-0.5 transition-transform">←</span>
          <span>Back to Dashboard</span>
        </button>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-50 text-purple-700">
                Spaced Revision & Reinforcement
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Revision Hub</h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Consolidated queue of topics flagged for review, bookmarked questions, and active mistake remediation.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-purple-50 border border-purple-100 rounded-lg p-3 text-center min-w-[110px]">
              <span className="text-[11px] text-purple-700 block">Weak Topics</span>
              <span className="text-xl font-bold text-purple-900">{revisionTopics.length}</span>
            </div>
            <div className="bg-amber-50 border border-amber-100 rounded-lg p-3 text-center min-w-[110px]">
              <span className="text-[11px] text-amber-700 block">Bookmarks</span>
              <span className="text-xl font-bold text-amber-900">{bookmarkedQuestions.length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Section 1: Topics Flagged for Revision */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Topics Flagged for Revision</h2>
            <p className="text-xs text-slate-500">
              Topics marked "Needs Revision" after test scores below 50% or manual review flags.
            </p>
          </div>
          <span className="text-xs font-bold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full">
            {revisionTopics.length} Pending
          </span>
        </div>

        {revisionTopics.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {revisionTopics.map((topic) => (
              <div
                key={topic.id}
                className="p-4 rounded-xl border border-rose-200 bg-rose-50/20 hover:border-rose-300 transition-all flex items-center justify-between"
              >
                <div>
                  <span className="text-[11px] font-bold text-rose-700 block">
                    #{topic.sno} • {topic.subjectName}
                  </span>
                  <h3 className="font-bold text-slate-800 text-sm">{topic.name}</h3>
                  <span className="text-xs text-slate-500 mt-1 block">
                    {topic.questionCount} Authentic PYQs
                  </span>
                </div>
                <button
                  onClick={() => onOpenTopic(topic.id)}
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg shadow-sm"
                >
                  Revise Now →
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 py-3 text-center">
            No topics currently marked for revision. Mark any weak topic as "Needs Revision" from its study hub.
          </p>
        )}
      </div>

      {/* Section 2: Bookmarked Questions */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Bookmarked Questions</h2>
            <p className="text-xs text-slate-500">
              Challenging questions you have saved for periodic spaced practice.
            </p>
          </div>
          <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full">
            {bookmarkedQuestions.length} Saved
          </span>
        </div>

        {bookmarkedQuestions.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {bookmarkedQuestions.map((qId) => (
              <div
                key={qId}
                className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg text-xs"
              >
                <span className="font-mono font-bold text-slate-700">{qId}</span>
                <button
                  onClick={() => store.toggleBookmark(qId)}
                  className="text-slate-400 hover:text-rose-600 text-[10px]"
                  title="Remove bookmark"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400 py-3 text-center">
            No bookmarked questions yet. Use the bookmark toggle on any practice question to save it here.
          </p>
        )}
      </div>

      {/* Section 3: Active Mistakes Strip */}
      <div className="bg-gradient-to-r from-rose-50 to-orange-50 rounded-xl p-6 border border-rose-200 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-rose-900">
            {unresolvedMistakes.length} Unresolved Mistakes Pending
          </h3>
          <p className="text-xs text-rose-700 mt-0.5">
            Clear your mistake notebook to ensure no recurring errors on examination day.
          </p>
        </div>
        <button
          onClick={onOpenMistakes}
          className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg shadow-sm whitespace-nowrap"
        >
          Open Mistake Notebook →
        </button>
      </div>
    </div>
  );
};
