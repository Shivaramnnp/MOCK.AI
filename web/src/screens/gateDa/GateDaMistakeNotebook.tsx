import React, { useState, useMemo, useEffect } from 'react';
import { GateDaPreparationStore } from '../../services/gateDa/gateDaPreparationStore';
import { MistakeNotebookEntry } from '../../services/gateDa/gateDaTypes';

interface GateDaMistakeNotebookProps {
  onBack: () => void;
  onOpenTopic: (topicId: string) => void;
  userId?: string;
  refreshTick?: number;
}

export const GateDaMistakeNotebook: React.FC<GateDaMistakeNotebookProps> = ({
  onBack,
  onOpenTopic,
  userId,
  refreshTick = 0,
}) => {
  const store = GateDaPreparationStore.getInstance();
  const [mistakes, setMistakes] = useState(() => store.getMistakes());

  useEffect(() => {
    setMistakes([...store.getMistakes()]);
  }, [store, userId, refreshTick]);
  const [filterResolved, setFilterResolved] = useState<'ALL' | 'UNRESOLVED' | 'RESOLVED'>('UNRESOLVED');
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editNotes, setEditNotes] = useState('');
  const [editConcept, setEditConcept] = useState('');

  const filteredMistakes = useMemo(() => {
    return mistakes.filter((m) => {
      if (filterResolved === 'UNRESOLVED' && m.resolved) return false;
      if (filterResolved === 'RESOLVED' && !m.resolved) return false;
      return true;
    });
  }, [mistakes, filterResolved]);

  const handleToggleResolve = (id: string, currentResolved: boolean) => {
    store.resolveMistake(id, !currentResolved);
    setMistakes([...store.getMistakes()]);
  };

  const handleStartEdit = (entry: MistakeNotebookEntry) => {
    setEditingEntryId(entry.id);
    setEditNotes(entry.userMistakeNotes);
    setEditConcept(entry.conceptMisunderstood);
  };

  const handleSaveEdit = (id: string) => {
    store.updateMistakeNotes(id, editNotes, editConcept);
    setEditingEntryId(null);
    setMistakes([...store.getMistakes()]);
  };

  return (
    <div className="space-y-6 animate-fadeIn" data-testid="gate-da-mistake-notebook">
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
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700">
                Personal Weakness Elimination
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Mistake Notebook</h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Every incorrect answer from topic practice and mock tests is captured here. Review why the mistake happened and mark items resolved once mastered.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-lg border border-slate-200">
            <button
              onClick={() => setFilterResolved('UNRESOLVED')}
              className={`px-3 py-1.5 rounded text-xs font-bold transition ${
                filterResolved === 'UNRESOLVED'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Unresolved ({mistakes.filter((m) => !m.resolved).length})
            </button>
            <button
              onClick={() => setFilterResolved('RESOLVED')}
              className={`px-3 py-1.5 rounded text-xs font-bold transition ${
                filterResolved === 'RESOLVED'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Resolved ({mistakes.filter((m) => m.resolved).length})
            </button>
            <button
              onClick={() => setFilterResolved('ALL')}
              className={`px-3 py-1.5 rounded text-xs font-bold transition ${
                filterResolved === 'ALL'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({mistakes.length})
            </button>
          </div>
        </div>
      </div>

      {/* Mistake Entries List */}
      {filteredMistakes.length > 0 ? (
        <div className="space-y-3" data-testid="mistakes-list">
          {filteredMistakes.map((entry) => {
            const topicMeta = store.getTopicById(entry.topicId);
            const isEditing = editingEntryId === entry.id;

            return (
              <div
                key={entry.id}
                className={`bg-white rounded-xl p-5 border transition-all ${
                  entry.resolved
                    ? 'border-emerald-200 bg-emerald-50/20'
                    : 'border-slate-200 hover:border-rose-300'
                }`}
                data-testid={`mistake-item-${entry.questionId}`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        {entry.questionId}
                      </span>
                      {topicMeta && (
                        <button
                          onClick={() => onOpenTopic(entry.topicId)}
                          className="text-xs font-semibold text-indigo-600 hover:underline"
                        >
                          {topicMeta.name} ({topicMeta.subjectName})
                        </button>
                      )}
                      <span className="text-[11px] text-slate-400">
                        Logged on {new Date(entry.addedAt).toLocaleDateString()}
                      </span>
                    </div>

                    {entry.questionStatementPreview && (
                      <p className="text-xs text-slate-600 italic bg-slate-50 p-2.5 rounded border border-slate-100 mt-2">
                        "{entry.questionStatementPreview}..."
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 self-start">
                    <button
                      onClick={() => handleToggleResolve(entry.id, entry.resolved)}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition ${
                        entry.resolved
                          ? 'border-emerald-500 text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                          : 'border-slate-300 text-slate-700 bg-white hover:bg-slate-50'
                      }`}
                    >
                      {entry.resolved ? '✓ Resolved' : 'Mark as Resolved'}
                    </button>
                    {!isEditing && (
                      <button
                        onClick={() => handleStartEdit(entry)}
                        className="px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 border border-slate-200 rounded-lg"
                      >
                        Edit
                      </button>
                    )}
                  </div>
                </div>

                {/* Concept and Notes */}
                {isEditing ? (
                  <div className="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-3">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        Concept Misunderstood
                      </label>
                      <input
                        type="text"
                        value={editConcept}
                        onChange={(e) => setEditConcept(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        Personal Explanation & Solution Note
                      </label>
                      <textarea
                        rows={3}
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setEditingEntryId(null)}
                        className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-800"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleSaveEdit(entry.id)}
                        className="px-4 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded hover:bg-indigo-700"
                      >
                        Save Changes
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="font-bold text-slate-700 block">Concept Misunderstood:</span>
                      <p className="text-slate-600 mt-0.5">{entry.conceptMisunderstood || 'Not specified'}</p>
                    </div>
                    <div>
                      <span className="font-bold text-slate-700 block">My Notes & Fix:</span>
                      <p className="text-slate-600 mt-0.5">{entry.userMistakeNotes || 'No notes added yet'}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-xl p-12 border border-slate-200 text-center space-y-3">
          <span className="text-4xl block">🎯</span>
          <h3 className="text-lg font-bold text-slate-800">
            {filterResolved === 'UNRESOLVED' ? 'No Unresolved Mistakes!' : 'No Mistakes Recorded'}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {filterResolved === 'UNRESOLVED'
              ? 'Great work! You have either resolved all logged mistakes or have not encountered errors in practice yet.'
              : 'Mistakes made during topic practice and mock tests will automatically appear here.'}
          </p>
        </div>
      )}
    </div>
  );
};
