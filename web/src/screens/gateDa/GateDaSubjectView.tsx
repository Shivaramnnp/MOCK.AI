import React, { useState, useMemo } from 'react';
import {
  GateDaPreparationStore,
  OFFICIAL_SUBJECTS,
} from '../../services/gateDa/gateDaPreparationStore';
import { StudyStatus, TopicDetailMetadata } from '../../services/gateDa/gateDaTypes';

interface GateDaSubjectViewProps {
  subjectId: string;
  onBack: () => void;
  onSelectTopic: (topicId: string) => void;
  onQuickPractice?: (topicId: string) => void;
  userId?: string;
  refreshTick?: number;
}

export const GateDaSubjectView: React.FC<GateDaSubjectViewProps> = ({
  subjectId,
  onBack,
  onSelectTopic,
  onQuickPractice,
  userId,
  refreshTick = 0,
}) => {
  const store = GateDaPreparationStore.getInstance();
  const subjectMeta = OFFICIAL_SUBJECTS.find((s) => s.id === subjectId);
  const topics = useMemo(() => store.getTopicsBySubject(subjectId), [store, subjectId, userId, refreshTick]);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [populationFilter, setPopulationFilter] = useState<'ALL' | 'POPULATED' | 'EMPTY'>('ALL');

  const filteredTopics = useMemo(() => {
    return topics.filter((t) => {
      // Search filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = t.name.toLowerCase().includes(query);
        const matchesKeywords = t.keywords.some((k) => k.toLowerCase().includes(query));
        if (!matchesName && !matchesKeywords) return false;
      }

      // Population filter
      if (populationFilter === 'POPULATED' && !t.isPopulated) return false;
      if (populationFilter === 'EMPTY' && t.isPopulated) return false;

      // Status filter
      if (statusFilter !== 'ALL') {
        const prog = store.getTopicProgress(t.id);
        if (prog.studyStatus !== statusFilter) return false;
      }

      return true;
    });
  }, [topics, searchQuery, populationFilter, statusFilter, store, userId, refreshTick]);

  const populatedCount = topics.filter((t) => t.isPopulated).length;
  const emptyCount = topics.length - populatedCount;

  const getStatusBadge = (status: StudyStatus) => {
    switch (status) {
      case 'MASTERED':
        return <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-100 text-emerald-800">Mastered</span>;
      case 'TEST_COMPLETED':
        return <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-sky-100 text-sky-800">Tested</span>;
      case 'PRACTICED':
        return <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-100 text-amber-800">Practiced</span>;
      case 'STUDIED':
        return <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-purple-100 text-purple-800">Studied</span>;
      case 'IN_PROGRESS':
        return <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-100 text-blue-800">In Progress</span>;
      case 'NEEDS_REVISION':
        return <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-100 text-rose-800">Needs Revision</span>;
      case 'NOT_STARTED':
      default:
        return <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-600">Not Started</span>;
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn" data-testid="gate-da-subject-view">
      {/* Top Header */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm">
        <button
          onClick={onBack}
          className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 mb-3 flex items-center gap-1 group"
        >
          <span className="group-hover:-translate-x-0.5 transition-transform">←</span>
          <span>Back to All Subjects</span>
        </button>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700">
                {subjectMeta?.sectionId.replace('gate_da_sec_', 'Section ')}
              </span>
              <span className="text-xs text-slate-500 font-medium">Official GATE DA Syllabus</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {subjectMeta?.name || 'Subject Topics'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {topics.length} official topics • {populatedCount} populated with authentic questions • {emptyCount} honest syllabus topics
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-center min-w-[100px]">
              <span className="text-[11px] text-slate-500 block">Total Topics</span>
              <span className="text-xl font-bold text-slate-800">{topics.length}</span>
            </div>
            <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-3 text-center min-w-[100px]">
              <span className="text-[11px] text-emerald-700 block">Populated</span>
              <span className="text-xl font-bold text-emerald-800">{populatedCount}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Search box */}
          <div className="sm:col-span-1">
            <label className="text-xs font-semibold text-slate-600 block mb-1">Search Topics</label>
            <input
              type="text"
              placeholder="Filter by keyword..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Population filter */}
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Question Availability</label>
            <select
              value={populationFilter}
              onChange={(e) => setPopulationFilter(e.target.value as any)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
            >
              <option value="ALL">All Topics ({topics.length})</option>
              <option value="POPULATED">With Authentic PYQs ({populatedCount})</option>
              <option value="EMPTY">Syllabus Topics without PYQs ({emptyCount})</option>
            </select>
          </div>

          {/* Status filter */}
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Study Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="NOT_STARTED">Not Started</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="STUDIED">Studied</option>
              <option value="PRACTICED">Practiced</option>
              <option value="TEST_COMPLETED">Test Completed</option>
              <option value="NEEDS_REVISION">Needs Revision</option>
              <option value="MASTERED">Mastered</option>
            </select>
          </div>
        </div>

        <div className="text-xs text-slate-500 pt-1 border-t border-slate-100 flex items-center justify-between">
          <span>Showing {filteredTopics.length} of {topics.length} topics</span>
          {(searchQuery || statusFilter !== 'ALL' || populationFilter !== 'ALL') && (
            <button
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('ALL');
                setPopulationFilter('ALL');
              }}
              className="text-indigo-600 hover:text-indigo-800 font-semibold"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Topics List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3" data-testid="gate-da-topics-list">
        {filteredTopics.map((topic) => {
          const progress = store.getTopicProgress(topic.id);
          const hasResources = progress.externalResources.length > 0;
          const hasNotes = Boolean(progress.personalNotes.trim());

          return (
            <div
              key={topic.id}
              className="bg-white rounded-xl border border-slate-200 hover:border-indigo-300 hover:shadow-sm transition-all p-4 flex flex-col justify-between"
              data-testid={`topic-card-${topic.id}`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-bold text-slate-400">#{topic.sno}</span>
                    {getStatusBadge(progress.studyStatus)}
                    {topic.isPopulated ? (
                      <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-indigo-50 text-indigo-700">
                        {topic.questionCount} {topic.questionCount === 1 ? 'PYQ' : 'PYQs'}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-50 text-slate-400">
                        0 PYQs (Empty)
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 text-xs text-slate-400">
                    {hasNotes && <span title="Notes added">📝</span>}
                    {hasResources && <span title="Resources added">📚</span>}
                  </div>
                </div>

                <h3 className="font-bold text-slate-800 text-sm sm:text-base leading-snug">
                  {topic.name}
                </h3>

                {topic.keywords.length > 0 && (
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">
                    Keywords: {topic.keywords.slice(0, 4).join(', ')}
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500">
                  {progress.practiceStats.attemptsCount > 0
                    ? `${progress.practiceStats.attemptsCount} practiced`
                    : 'Not practiced'}
                </span>

                <div className="flex items-center gap-2">
                  {topic.isPopulated && onQuickPractice && (
                    <button
                      onClick={() => onQuickPractice(topic.id)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 transition"
                    >
                      Practice
                    </button>
                  )}
                  <button
                    onClick={() => onSelectTopic(topic.id)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition shadow-sm"
                  >
                    Study Hub →
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
