import React, { useState, useMemo } from 'react';
import { GateDaPreparationStore } from '../../services/gateDa/gateDaPreparationStore';

interface GateDaAnalyticsViewProps {
  onBack: () => void;
  userId?: string;
  refreshTick?: number;
}

export const GateDaAnalyticsView: React.FC<GateDaAnalyticsViewProps> = ({
  onBack,
  userId,
  refreshTick = 0,
}) => {
  const store = GateDaPreparationStore.getInstance();
  const metrics = useMemo(() => store.getOverallMetrics(), [store, userId, refreshTick]);
  const subjectSummaries = useMemo(() => store.getSubjectSummaries(), [store, userId, refreshTick]);

  const [importJsonText, setImportJsonText] = useState('');
  const [showImportModal, setShowImportModal] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const handleExport = () => {
    const jsonStr = store.exportData();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mockai_gate_da_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    if (!importJsonText.trim()) return;
    const success = store.importData(importJsonText.trim());
    if (success) {
      setImportStatus('Backup restored successfully!');
      setTimeout(() => {
        setImportStatus(null);
        setShowImportModal(false);
      }, 1500);
    } else {
      setImportStatus('Invalid backup JSON format. Please verify the file.');
    }
  };

  const handleReset = () => {
    if (window.confirm('Are you sure you want to reset all your GATE DA progress? This cannot be undone.')) {
      store.resetProgress();
      window.location.reload();
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn" data-testid="gate-da-analytics-view">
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
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-sky-50 text-sky-700">
                Data-Driven Preparation
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Preparation Analytics & Readiness
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Detailed audit of syllabus coverage, accuracy trends across the 8 subjects, and progress backup tools.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExport}
              className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-lg border border-indigo-200 transition"
            >
              Export Backup (JSON)
            </button>
            <button
              onClick={() => setShowImportModal(true)}
              className="px-3.5 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-lg border border-slate-200 transition"
            >
              Restore Backup
            </button>
          </div>
        </div>
      </div>

      {/* High-Level Metrics Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-500 block">Syllabus Coverage</span>
          <span className="text-2xl font-extrabold text-emerald-600">{metrics.overallCompletionPct}%</span>
          <span className="text-[11px] text-slate-400 block mt-1">
            {metrics.studiedCount + metrics.practicedCount + metrics.testedCount + metrics.masteredCount} of 196 topics
          </span>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-500 block">Practice Accuracy</span>
          <span className="text-2xl font-extrabold text-indigo-600">{metrics.overallAccuracyPct}%</span>
          <span className="text-[11px] text-slate-400 block mt-1">
            Based on completed practice sessions
          </span>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-500 block">Mastered Topics</span>
          <span className="text-2xl font-extrabold text-purple-600">{metrics.masteredCount}</span>
          <span className="text-[11px] text-slate-400 block mt-1">
            Score ≥ 85% in mock tests
          </span>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-500 block">Unresolved Mistakes</span>
          <span className="text-2xl font-extrabold text-rose-600">{metrics.unresolvedMistakesCount}</span>
          <span className="text-[11px] text-slate-400 block mt-1">
            {metrics.totalMistakesCount} total logged mistakes
          </span>
        </div>
      </div>

      {/* Subject-Wise Breakdown Table */}
      <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Subject-by-Subject Syllabus Breakdown</h2>
          <p className="text-xs text-slate-500">
            Official progress tracking across all 8 subjects and 196 canonical topics.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                <th className="p-3">Subject / Section</th>
                <th className="p-3 text-center">Topics</th>
                <th className="p-3 text-center">Populated</th>
                <th className="p-3 text-center">Studied</th>
                <th className="p-3 text-center">Tested</th>
                <th className="p-3 text-center">Mastered</th>
                <th className="p-3 text-right">Completion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {subjectSummaries.map((s, idx) => (
                <tr key={s.subjectId} className="hover:bg-slate-50/60">
                  <td className="p-3">
                    <span className="font-bold text-slate-800 block">{s.subjectName}</span>
                    <span className="text-[11px] text-slate-400">Section {idx + 1}</span>
                  </td>
                  <td className="p-3 text-center font-semibold text-slate-700">{s.totalTopics}</td>
                  <td className="p-3 text-center font-semibold text-indigo-600">{s.populatedTopics}</td>
                  <td className="p-3 text-center text-slate-600">{s.studiedTopics}</td>
                  <td className="p-3 text-center text-slate-600">{s.testedTopics}</td>
                  <td className="p-3 text-center text-emerald-600 font-bold">{s.masteredTopics}</td>
                  <td className="p-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <span className="font-bold text-slate-800">{s.completionPercentage}%</span>
                      <div className="w-16 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-indigo-600 h-1.5 rounded-full"
                          style={{ width: `${s.completionPercentage}%` }}
                        />
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Danger Zone: Reset */}
      <div className="bg-rose-50/40 rounded-xl p-5 border border-rose-200 flex items-center justify-between">
        <div>
          <h4 className="text-xs font-bold text-rose-800">Reset Local Preparation Progress</h4>
          <p className="text-[11px] text-rose-600 mt-0.5">
            Clears your local notes, practice records, and mistake notebook back to baseline.
          </p>
        </div>
        <button
          onClick={handleReset}
          className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg transition"
        >
          Reset All Data
        </button>
      </div>

      {/* Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 space-y-4 border border-slate-200 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900">Restore Preparation Backup</h3>
            <p className="text-xs text-slate-500">
              Paste the JSON backup string previously exported from your GATE DA preparation platform.
            </p>

            <textarea
              rows={8}
              value={importJsonText}
              onChange={(e) => setImportJsonText(e.target.value)}
              placeholder="Paste backup JSON here..."
              className="w-full p-3 font-mono text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            />

            {importStatus && (
              <p
                className={`text-xs font-semibold ${
                  importStatus.includes('success') ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {importStatus}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowImportModal(false)}
                className="px-4 py-2 text-xs text-slate-600 hover:text-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleImport}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-sm"
              >
                Restore Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
