import React, { useState, useMemo, useEffect } from 'react';
import { GateDaPreparationStore } from '../../services/gateDa/gateDaPreparationStore';
import { GateDaPracticeBridge } from '../../services/gateDa/gateDaPracticeBridge';
import { StudyStatus, ExternalResourceType } from '../../services/gateDa/gateDaTypes';
import { ExamPaper } from '../../types';
import {
  getSavedQuestionSourceMode,
  saveQuestionSourceMode,
  PROVISIONAL_TRUST_NOTICE,
} from '../../services/practice/questionEligibilityService';

interface GateDaTopicDetailScreenProps {
  topicId: string;
  onBack: () => void;
  onStartTest: (paper: ExamPaper) => void;
  userId?: string;
  refreshTick?: number;
}

export const GateDaTopicDetailScreen: React.FC<GateDaTopicDetailScreenProps> = ({
  topicId,
  onBack,
  onStartTest,
  userId,
  refreshTick = 0,
}) => {
  const store = GateDaPreparationStore.getInstance();
  const topicMeta = useMemo(() => store.getTopicById(topicId), [store, topicId]);
  const [progress, setProgress] = useState(() => store.getTopicProgress(topicId));

  // Tabs
  const [activeTab, setActiveTab] = useState<'study' | 'resources' | 'notes' | 'practice'>('practice');

  // New Resource Form state
  const [newResTitle, setNewResTitle] = useState('');
  const [newResType, setNewResType] = useState<ExternalResourceType>('YOUTUBE');
  const [newResUrl, setNewResUrl] = useState('');
  const [showAddResForm, setShowAddResForm] = useState(false);

  // Notes state
  const [notesText, setNotesText] = useState(progress.personalNotes);
  const [notesSaved, setNotesSaved] = useState(false);

  useEffect(() => {
    const nextProgress = store.getTopicProgress(topicId);
    setProgress(nextProgress);
    setNotesText(nextProgress.personalNotes);
    setNotesSaved(false);
  }, [store, topicId, userId]);

  useEffect(() => {
    setProgress(store.getTopicProgress(topicId));
  }, [store, topicId, userId, refreshTick]);

  // Practice & Test state
  const [trustMode, setTrustModeState] = useState<'PROVISIONAL_INCLUDED' | 'VERIFIED_ONLY' | 'PROVISIONAL_ONLY'>(() => {
    const saved = getSavedQuestionSourceMode();
    if (saved === 'VERIFIED_ONLY') return 'VERIFIED_ONLY';
    if (saved === 'PROVISIONAL_ONLY') return 'PROVISIONAL_ONLY';
    return 'PROVISIONAL_INCLUDED';
  });
  const setTrustMode = (mode: 'PROVISIONAL_INCLUDED' | 'VERIFIED_ONLY' | 'PROVISIONAL_ONLY') => {
    setTrustModeState(mode);
    saveQuestionSourceMode(mode === 'PROVISIONAL_INCLUDED' ? 'VERIFIED_AND_PROVISIONAL' : mode);
  };
  const [sourceMode, setSourceMode] = useState<'ALL' | 'MISTAKES' | 'BOOKMARKS'>('ALL');
  const [isUntimed, setIsUntimed] = useState(false);
  const [practiceError, setPracticeError] = useState<string | null>(null);

  if (!topicMeta) {
    return (
      <div className="p-8 text-center bg-white rounded-xl border border-slate-200">
        <h2 className="text-xl font-bold text-slate-800">Topic Not Found</h2>
        <p className="text-sm text-slate-500 mt-2">The requested topic ID does not exist in the official syllabus.</p>
        <button
          onClick={onBack}
          className="mt-4 px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg"
        >
          Return to Subjects
        </button>
      </div>
    );
  }

  const handleStatusChange = (status: StudyStatus) => {
    store.updateStudyStatus(topicId, status);
    setProgress({ ...store.getTopicProgress(topicId) });
  };

  const handleAddResource = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newResTitle.trim() || !newResUrl.trim()) return;

    store.addExternalResource(topicId, {
      title: newResTitle.trim(),
      type: newResType,
      urlOrRef: newResUrl.trim(),
    });

    setNewResTitle('');
    setNewResUrl('');
    setShowAddResForm(false);
    setProgress({ ...store.getTopicProgress(topicId) });
  };

  const handleDeleteResource = (resId: string) => {
    store.deleteExternalResource(topicId, resId);
    setProgress({ ...store.getTopicProgress(topicId) });
  };

  const handleSaveNotes = () => {
    store.updatePersonalNotes(topicId, notesText);
    setNotesSaved(true);
    setTimeout(() => setNotesSaved(false), 2500);
    setProgress({ ...store.getTopicProgress(topicId) });
  };

  const verifiedPoolCount = useMemo(() => {
    return GateDaPracticeBridge.getEligibleQuestionsForTopic(topicId, {
      trustMode: 'VERIFIED_ONLY',
      sourceMode,
      userId,
    }).length;
  }, [topicId, sourceMode, userId]);

  const provisionalPoolCount = useMemo(() => {
    return GateDaPracticeBridge.getEligibleQuestionsForTopic(topicId, {
      trustMode: 'PROVISIONAL_ONLY',
      sourceMode,
      userId,
    }).length;
  }, [topicId, sourceMode, userId]);

  const combinedPoolCount = useMemo(() => {
    return GateDaPracticeBridge.getEligibleQuestionsForTopic(topicId, {
      trustMode: 'PROVISIONAL_INCLUDED',
      sourceMode,
      userId,
    }).length;
  }, [topicId, sourceMode, userId]);

  const eligibleQuestions = useMemo(() => {
    return GateDaPracticeBridge.getEligibleQuestionsForTopic(topicId, {
      trustMode,
      sourceMode,
      userId,
    });
  }, [topicId, trustMode, sourceMode, userId]);

  const handleStartPractice = () => {
    setPracticeError(null);
    try {
      const paper = GateDaPracticeBridge.createTopicPracticePaper({
        topicId,
        trustMode,
        sourceMode,
        isUntimed,
        userId,
      });
      onStartTest(paper);
    } catch (err: any) {
      setPracticeError(err.message || 'Failed to start practice test.');
    }
  };

  const handleStartMockTest = () => {
    setPracticeError(null);
    try {
      const paper = GateDaPracticeBridge.createTopicMockTestPaper({
        topicId,
        trustMode,
        userId,
      });
      onStartTest(paper);
    } catch (err: any) {
      setPracticeError(err.message || 'Failed to start mock test.');
    }
  };

  const statusOptions: { value: StudyStatus; label: string; desc: string }[] = [
    { value: 'NOT_STARTED', label: 'Not Started', desc: 'No work has begun on this topic' },
    { value: 'IN_PROGRESS', label: 'In Progress', desc: 'Currently studying theory or watching lectures' },
    { value: 'STUDIED', label: 'Studied', desc: 'Theory covered, ready for authentic PYQ practice' },
    { value: 'PRACTICED', label: 'Practiced', desc: 'Attempted topic questions' },
    { value: 'TEST_COMPLETED', label: 'Tested', desc: 'Completed a timed topic mock test' },
    { value: 'NEEDS_REVISION', label: 'Needs Revision', desc: 'Concept was weak or multiple mistakes made' },
    { value: 'MASTERED', label: 'Mastered', desc: 'Consistent 85%+ score on authentic questions' },
  ];

  return (
    <div className="space-y-6 animate-fadeIn" data-testid="gate-da-topic-detail">
      {/* Back button and navigation */}
      <button
        onClick={onBack}
        className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 group"
      >
        <span className="group-hover:-translate-x-0.5 transition-transform">←</span>
        <span>Back to Subject Syllabus</span>
      </button>

      {/* Main Topic Header */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700">
                Topic #{topicMeta.sno}
              </span>
              <span className="text-xs font-medium text-slate-500">{topicMeta.subjectName}</span>
              <span className="text-xs text-slate-300">•</span>
              <span className="text-xs text-slate-400">{topicMeta.sectionName}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
              {topicMeta.name}
            </h1>

            {topicMeta.keywords.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap mt-2">
                <span className="text-xs font-medium text-slate-400">Keywords:</span>
                {topicMeta.keywords.map((kw, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[11px] rounded"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Question availability pill */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-right min-w-[200px]">
            <span className="text-xs text-slate-500 block mb-0.5">Authentic Question Corpus</span>
            {topicMeta.isPopulated ? (
              <div>
                <span className="text-2xl font-bold text-indigo-600">
                  {topicMeta.questionCount} {topicMeta.questionCount === 1 ? 'Question' : 'Questions'}
                </span>
                <span className="text-[11px] text-emerald-600 font-semibold block mt-1">
                  GATE 2024 / 2025 / 2026 Authentic
                </span>
              </div>
            ) : (
              <div>
                <span className="text-2xl font-bold text-slate-400">0 Questions</span>
                <span className="text-[11px] text-slate-400 block mt-1">
                  Honest Syllabus Topic (No PYQs)
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Study Status Selector */}
        <div className="mt-6 pt-5 border-t border-slate-100">
          <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2">
            My Study Status
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {statusOptions.map((opt) => {
              const isSelected = progress.studyStatus === opt.value;
              return (
                <button
                  key={opt.value}
                  onClick={() => handleStatusChange(opt.value)}
                  className={`p-2.5 rounded-lg text-xs font-semibold text-center transition-all border ${
                    isSelected
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300 hover:bg-slate-50'
                  }`}
                  title={opt.desc}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tabs navigation */}
      <div className="flex border-b border-slate-200 gap-6 text-sm font-semibold">
        <button
          onClick={() => setActiveTab('practice')}
          className={`pb-3 border-b-2 transition-colors ${
            activeTab === 'practice'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Practice & Mock Test
        </button>

        <button
          onClick={() => setActiveTab('notes')}
          className={`pb-3 border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === 'notes'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <span>Personal Notes</span>
          {progress.personalNotes && (
            <span className="w-2 h-2 rounded-full bg-indigo-600" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('resources')}
          className={`pb-3 border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === 'resources'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <span>External Resources</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-100 text-slate-600 font-bold">
            {progress.externalResources.length}
          </span>
        </button>
      </div>

      {/* Tab 1: Practice & Mock Test */}
      {activeTab === 'practice' && (
        <div className="space-y-6">
          {topicMeta.isPopulated ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Practice Configuration Card */}
              <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900">Topic Practice Session</h3>
                  <span className="px-2 py-0.5 rounded text-xs font-semibold bg-indigo-50 text-indigo-700">
                    {eligibleQuestions.length} Available
                  </span>
                </div>

                <p className="text-xs text-slate-500">
                  Practice authentic GATE questions mapped to this exact topic. Instant feedback and explanations.
                </p>

                {/* Trust Mode Selector */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Question Source / Trust Mode</label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setTrustMode('PROVISIONAL_INCLUDED')}
                      className={`p-2.5 rounded-lg text-xs font-semibold border text-left transition ${
                        trustMode === 'PROVISIONAL_INCLUDED'
                          ? 'bg-indigo-50 border-indigo-300 text-indigo-900 ring-1 ring-indigo-400 shadow-xs'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <span className="block font-bold">Verified + Provisional</span>
                      <span className="text-[11px] text-slate-500 block mt-0.5">
                        Default ({combinedPoolCount} {combinedPoolCount === 1 ? 'Q' : 'Qs'} eligible)
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTrustMode('PROVISIONAL_ONLY')}
                      className={`p-2.5 rounded-lg text-xs font-semibold border text-left transition ${
                        trustMode === 'PROVISIONAL_ONLY'
                          ? 'bg-indigo-50 border-indigo-300 text-indigo-900 ring-1 ring-indigo-400 shadow-xs'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <span className="block font-bold">Provisional Only</span>
                      <span className="text-[11px] text-slate-500 block mt-0.5">
                        Accepted provisional ({provisionalPoolCount} {provisionalPoolCount === 1 ? 'Q' : 'Qs'})
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setTrustMode('VERIFIED_ONLY')}
                      className={`p-2.5 rounded-lg text-xs font-semibold border text-left transition ${
                        trustMode === 'VERIFIED_ONLY'
                          ? 'bg-indigo-50 border-indigo-300 text-indigo-900 ring-1 ring-indigo-400 shadow-xs'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <span className="block font-bold">Verified Only</span>
                      <span className="text-[11px] text-slate-500 block mt-0.5">
                        Staff-verified only ({verifiedPoolCount} {verifiedPoolCount === 1 ? 'Q' : 'Qs'})
                      </span>
                    </button>
                  </div>
                </div>

                {/* Trust Transparency Notice */}
                {trustMode !== 'VERIFIED_ONLY' && eligibleQuestions.length > 0 && (
                  <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200" data-testid="gate-da-trust-notice">
                    <span className="text-amber-600 font-bold text-sm shrink-0">ℹ</span>
                    <span>{PROVISIONAL_TRUST_NOTICE}</span>
                  </div>
                )}

                {/* Verified Only 0-count guidance */}
                {trustMode === 'VERIFIED_ONLY' && eligibleQuestions.length === 0 && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 leading-relaxed" data-testid="gate-da-verified-empty-note">
                    <span className="font-semibold text-slate-700 block mb-0.5">0 Staff-Verified Questions</span>
                    Authentic questions for this fine-grained topic are currently mapped under accepted provisional status. Switch to <strong>Verified + Provisional</strong> (Default) to generate practice tests using authentic GATE PYQs.
                  </div>
                )}

                {/* Source Filter */}
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Question Source</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setSourceMode('ALL')}
                      className={`p-2 text-center rounded-lg text-xs font-semibold border ${
                        sourceMode === 'ALL'
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      All PYQs
                    </button>

                    <button
                      type="button"
                      onClick={() => setSourceMode('MISTAKES')}
                      className={`p-2 text-center rounded-lg text-xs font-semibold border ${
                        sourceMode === 'MISTAKES'
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      Mistakes Only
                    </button>

                    <button
                      type="button"
                      onClick={() => setSourceMode('BOOKMARKS')}
                      className={`p-2 text-center rounded-lg text-xs font-semibold border ${
                        sourceMode === 'BOOKMARKS'
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      Bookmarks Only
                    </button>
                  </div>
                </div>

                {/* Timing checkbox */}
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="untimed_cb"
                    checked={isUntimed}
                    onChange={(e) => setIsUntimed(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <label htmlFor="untimed_cb" className="text-xs font-medium text-slate-700 cursor-pointer">
                    Untimed mode (relax and solve without timer pressure)
                  </label>
                </div>

                {practiceError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">
                    {practiceError}
                  </div>
                )}

                <button
                  onClick={handleStartPractice}
                  disabled={eligibleQuestions.length === 0}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm rounded-lg shadow-sm transition"
                >
                  Start Topic Practice ({eligibleQuestions.length} Questions) →
                </button>
              </div>

              {/* Timed Mock Test Card */}
              <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-base font-bold text-slate-900">Timed Topic Mock Test</h3>
                    <span className="px-2 py-0.5 rounded text-xs font-semibold bg-amber-50 text-amber-800">
                      Exam Conditions
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 mb-4">
                    Strict timed examination environment. Evaluates topic mastery under authentic GATE constraints.
                  </p>

                  <div className="space-y-2.5 text-xs text-slate-600 bg-slate-50 p-4 rounded-lg border border-slate-200">
                    <div className="flex justify-between">
                      <span className="font-medium">Eligible Questions:</span>
                      <span className="font-bold text-indigo-700">{eligibleQuestions.length} Questions ({trustMode === 'VERIFIED_ONLY' ? 'Verified Only' : trustMode === 'PROVISIONAL_ONLY' ? 'Provisional Only' : 'Verified + Provisional'})</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium">Time Allowance:</span>
                      <span className="font-bold">{Math.max(5, eligibleQuestions.length * 3)} Minutes (3 min/question)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium">Marking Scheme:</span>
                      <span className="font-bold">+1 / -0.33, +2 / -0.66 (MSQ/NAT 0 neg)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium">Passing / Mastery:</span>
                      <span className="font-bold text-emerald-600">85%+ score</span>
                    </div>
                  </div>

                  {/* Past Mock Test Performance */}
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2">
                      Topic Performance
                    </span>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                        <span className="text-[11px] text-slate-500 block">Tests Attempted</span>
                        <span className="text-base font-bold text-slate-800">
                          {progress.mockTestStats.testsCount}
                        </span>
                      </div>
                      <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                        <span className="text-[11px] text-slate-500 block">Best Score</span>
                        <span className="text-base font-bold text-emerald-600">
                          {progress.mockTestStats.bestScore.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleStartMockTest}
                  disabled={eligibleQuestions.length === 0}
                  className="w-full py-3 bg-amber-600 hover:bg-amber-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm rounded-lg shadow-sm transition"
                >
                  Launch Timed Mock Test ({eligibleQuestions.length} Questions • {Math.max(5, eligibleQuestions.length * 3)} mins) ⏱️
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl p-8 border border-slate-200 text-center space-y-3">
              <span className="text-4xl block">📖</span>
              <h3 className="text-lg font-bold text-slate-800">Honest Syllabus Topic</h3>
              <p className="text-xs text-slate-500 max-w-lg mx-auto">
                This topic is part of the official GATE DA syllabus, but no direct questions were featured in the 2024 or 2025 papers. Mock.AI does not invent synthetic questions. You can track your study notes and external resources here.
              </p>
              <div className="flex justify-center gap-3 pt-2">
                <button
                  onClick={() => setActiveTab('resources')}
                  className="px-4 py-2 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-lg hover:bg-indigo-100"
                >
                  Add Learning Resources →
                </button>
                <button
                  onClick={() => setActiveTab('notes')}
                  className="px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-lg hover:bg-indigo-700"
                >
                  Take Study Notes →
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Personal Notes */}
      {activeTab === 'notes' && (
        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Personal Markdown Study Notes</h3>
              <p className="text-xs text-slate-500">
                Write formulas, derivations, key invariants, and reminders. Notes are saved automatically.
              </p>
            </div>
            {notesSaved && (
              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full animate-fadeIn">
                ✓ Saved successfully
              </span>
            )}
          </div>

          <textarea
            rows={12}
            value={notesText}
            onChange={(e) => setNotesText(e.target.value)}
            placeholder="# Key Formulas & Theorems\n- Invariant 1: ...\n- Watch out for edge cases in ..."
            className="w-full p-4 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed"
          />

          <div className="flex justify-between items-center pt-2">
            <span className="text-xs text-slate-400">
              {progress.notesUpdatedAt ? `Last saved: ${new Date(progress.notesUpdatedAt).toLocaleString()}` : 'Not saved yet'}
            </span>
            <button
              onClick={handleSaveNotes}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-sm transition"
            >
              Save Notes
            </button>
          </div>
        </div>
      )}

      {/* Tab 3: External Resources */}
      {activeTab === 'resources' && (
        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">External Learning Resources</h3>
              <p className="text-xs text-slate-500">
                Curate textbook chapters, MIT OCW/NPTEL lectures, YouTube playlists, or reference articles.
              </p>
            </div>
            <button
              onClick={() => setShowAddResForm(!showAddResForm)}
              className="px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-bold rounded-lg transition"
            >
              {showAddResForm ? 'Cancel' : '+ Add Resource'}
            </button>
          </div>

          {showAddResForm && (
            <form onSubmit={handleAddResource} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Resource Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Gilbert Strang MIT 18.06 Lecture 21"
                    value={newResTitle}
                    onChange={(e) => setNewResTitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Resource Type</label>
                  <select
                    value={newResType}
                    onChange={(e) => setNewResType(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    <option value="YOUTUBE">YouTube Video / Playlist</option>
                    <option value="BOOK">Textbook / Chapter</option>
                    <option value="COURSE">Online Course / NPTEL</option>
                    <option value="OFFICIAL_DOC">Official Documentation</option>
                    <option value="NOTES">PDF / Study Notes</option>
                    <option value="OTHER">Other Reference</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">URL or Book Reference</label>
                <input
                  type="text"
                  required
                  placeholder="https://... or 'Chapter 4, Section 4.2'"
                  value={newResUrl}
                  onChange={(e) => setNewResUrl(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddResForm(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-lg hover:bg-indigo-700"
                >
                  Add Resource
                </button>
              </div>
            </form>
          )}

          {/* Resources List */}
          {progress.externalResources.length > 0 ? (
            <div className="space-y-2">
              {progress.externalResources.map((res) => (
                <div
                  key={res.id}
                  className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-lg">
                      {res.type === 'YOUTUBE' ? '📺' : res.type === 'BOOK' ? '📖' : res.type === 'COURSE' ? '🎓' : '📄'}
                    </span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">{res.title}</h4>
                      <p className="text-[11px] text-indigo-600 truncate max-w-md">
                        {res.urlOrRef.startsWith('http') ? (
                          <a href={res.urlOrRef} target="_blank" rel="noreferrer" className="underline">
                            {res.urlOrRef}
                          </a>
                        ) : (
                          res.urlOrRef
                        )}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleDeleteResource(res.id)}
                    className="text-xs text-slate-400 hover:text-rose-600 p-1"
                    title="Remove resource"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-4 text-center">
              No external resources added yet. Add your favorite videos and reference textbooks above!
            </p>
          )}
        </div>
      )}
    </div>
  );
};
