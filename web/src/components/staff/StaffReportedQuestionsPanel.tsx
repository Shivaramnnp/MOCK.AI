import React, { useState, useMemo } from 'react';
import {
  Bug,
  Search,
  RefreshCw,
  Download,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Wrench,
  FileText,
} from 'lucide-react';
import {
  StaffQuestionDefect,
  StaffDefectCategory,
  StaffDefectStatus,
  STAFF_DEFECT_CATEGORY_LABELS,
} from '../../types';

const DEFECT_STATUS_OPTIONS: { value: StaffDefectStatus; label: string }[] = [
  { value: 'reported', label: 'Reported' },
  { value: 'queued_for_repair', label: 'Queued for Repair' },
  { value: 'repair_in_progress', label: 'Repair In Progress' },
  { value: 'fix_prepared', label: 'Fix Prepared' },
  { value: 'validation_failed', label: 'Validation Failed' },
  { value: 'ready_for_staff_review', label: 'Ready for Staff Review' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'repair_blocked', label: 'Repair Blocked' },
];

interface StaffReportedQuestionsPanelProps {
  defects: StaffQuestionDefect[];
  isLoading: boolean;
  error: string | null;
  updatingDefectId: string | null;
  onRefresh: () => void;
  onUpdateStatus: (defectId: string, nextStatus: StaffDefectStatus) => Promise<void>;
  onOpenInPaperTesting: (paperId: string) => void;
}

export const StaffReportedQuestionsPanel: React.FC<StaffReportedQuestionsPanelProps> = ({
  defects,
  isLoading,
  error,
  updatingDefectId,
  onRefresh,
  onUpdateStatus,
  onOpenInPaperTesting,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | StaffDefectStatus>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | StaffDefectCategory>('ALL');

  const counts = useMemo(() => {
    const unresolved = defects.filter((d) => d.status !== 'approved' && d.status !== 'rejected').length;
    const resolved = defects.length - unresolved;
    const remote = defects.filter((d) => d.storageBackend === 'remote_db').length;
    return { total: defects.length, unresolved, resolved, remote };
  }, [defects]);

  const filteredDefects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return defects.filter((d) => {
      if (statusFilter !== 'ALL' && d.status !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && d.defectCategory !== categoryFilter) return false;
      if (q) {
        const hay = [
          d.defectId,
          d.paperId,
          d.questionId,
          `q${d.questionNumber}`,
          d.defectDescription,
          d.evidenceReference || '',
          d.reportingStaffEmail || '',
          d.questionSnapshot?.questionText || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [defects, searchQuery, statusFilter, categoryFilter]);

  const handleExportJson = () => {
    const payload = JSON.stringify(filteredDefects, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mockai-staff-reported-questions-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getStatusBadgeClass = (status: StaffDefectStatus) => {
    if (status === 'approved') {
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
    }
    if (status === 'rejected' || status === 'validation_failed' || status === 'repair_blocked') {
      return 'bg-surface-elev2 dark:bg-darkSurface-elev2 text-surface-muted dark:text-darkSurface-muted border-surface-border dark:border-darkSurface-border';
    }
    if (status === 'queued_for_repair' || status === 'repair_in_progress' || status === 'fix_prepared' || status === 'ready_for_staff_review') {
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
    }
    return 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30';
  };

  return (
    <div className="space-y-4" data-testid="staff-reported-questions-panel">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border shadow-sm">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Bug className="w-4 h-4 text-red-500" />
            <h2 className="font-display font-black text-base text-surface-text dark:text-darkSurface-text">
              Staff Reported Questions
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/25">
              {counts.unresolved} Active
            </span>
          </div>
          <p className="text-xs text-surface-muted dark:text-darkSurface-muted">
            All question defects logged by verified reviewers in Stage 1 Paper Testing Centre (Shared DB + unsynced local drafts).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-elev2 dark:bg-darkSurface-elev2 hover:bg-surface-elev3 text-surface-text dark:text-darkSurface-text text-xs font-bold border border-surface-border dark:border-darkSurface-border disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>{isLoading ? 'Loading...' : 'Refresh'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            disabled={filteredDefects.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-primary text-white text-xs font-bold shadow-sm hover:brightness-110 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON ({filteredDefects.length})</span>
          </button>
        </div>
      </div>

      {/* Compact Summary Counts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border">
          <span className="text-[11px] font-semibold text-surface-muted dark:text-darkSurface-muted block">Total Defects</span>
          <span className="text-xl font-black text-surface-text dark:text-darkSurface-text" data-testid="staff-defects-total-count">
            {counts.total}
          </span>
        </div>
        <div className="p-3.5 rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border">
          <span className="text-[11px] font-semibold text-red-600 dark:text-red-400 block">Unresolved</span>
          <span className="text-xl font-black text-red-600 dark:text-red-400" data-testid="staff-defects-unresolved-count">
            {counts.unresolved}
          </span>
        </div>
        <div className="p-3.5 rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border">
          <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 block">Approved / Rejected</span>
          <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">
            {counts.resolved}
          </span>
        </div>
        <div className="p-3.5 rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border">
          <span className="text-[11px] font-semibold text-brand-primary block">Synced in Shared DB</span>
          <span className="text-xl font-black text-brand-primary">
            {counts.remote}
          </span>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 p-4 rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border shadow-sm">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-surface-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by question ID, paper ID, description, or stem..."
            aria-label="Search staff reported questions"
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface-elev2/60 dark:bg-darkSurface-elev2 border border-surface-border dark:border-darkSurface-border text-xs text-surface-text dark:text-darkSurface-text focus:outline-none focus:ring-1 focus:ring-brand-primary"
          />
        </div>

        <select
          aria-label="Filter defects by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'ALL' | StaffDefectStatus)}
          className="px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs font-semibold text-surface-text dark:text-darkSurface-text focus:outline-none"
        >
          <option value="ALL">All Statuses</option>
          {DEFECT_STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter defects by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | StaffDefectCategory)}
          className="px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs font-semibold text-surface-text dark:text-darkSurface-text focus:outline-none"
        >
          <option value="ALL">All Categories</option>
          {Object.entries(STAFF_DEFECT_CATEGORY_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {/* Defect List */}
      {isLoading && defects.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border text-center text-xs text-surface-muted animate-pulse">
          Loading staff reported questions from Shared DB...
        </div>
      ) : filteredDefects.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border text-center space-y-2">
          <FileText className="w-8 h-8 text-surface-muted mx-auto opacity-60" />
          <p className="text-sm font-bold text-surface-text dark:text-darkSurface-text">
            {defects.length === 0 ? 'No staff-reported question defects yet' : 'No defects match the active filters'}
          </p>
          <p className="text-xs text-surface-muted dark:text-darkSurface-muted">
            {defects.length === 0
              ? 'Defects logged inside Paper Testing Centre will appear here automatically.'
              : 'Try clearing the search query or filter dropdowns.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredDefects.map((def) => {
            const stem = def.questionSnapshot?.questionText;
            const isUpdating = updatingDefectId === def.defectId;
            return (
              <div
                key={def.defectId}
                data-testid={`staff-defect-row-${def.defectId}`}
                className="p-5 rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-lg bg-brand-primary/10 text-brand-primary text-[11px] font-mono font-bold">
                      {def.paperId} • Q.{def.questionNumber}
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-surface-elev2 dark:bg-darkSurface-elev2 text-surface-muted dark:text-darkSurface-muted text-[11px] font-mono">
                      {def.questionId}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-500/10 text-red-700 dark:text-red-300 border border-red-500/20">
                      {STAFF_DEFECT_CATEGORY_LABELS[def.defectCategory] || def.defectCategory}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold ${
                        def.storageBackend === 'remote_db'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {def.storageBackend === 'remote_db' ? 'Shared DB' : 'Local Draft (Pending Sync)'}
                    </span>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-full border font-bold ${getStatusBadgeClass(
                        def.status
                      )}`}
                    >
                      {def.status}
                    </span>
                  </div>
                </div>

                {stem && (
                  <p className="text-xs text-surface-text dark:text-darkSurface-text bg-surface-elev2/40 dark:bg-darkSurface-elev2/40 rounded-xl p-3 border border-surface-border/60 dark:border-darkSurface-border/60 line-clamp-3">
                    {stem}
                  </p>
                )}

                <div className="space-y-1 text-xs">
                  <p className="font-semibold text-surface-text dark:text-darkSurface-text">
                    {def.defectDescription}
                  </p>
                  {def.evidenceReference && (
                    <p className="text-surface-muted dark:text-darkSurface-muted">
                      <strong>Evidence:</strong> {def.evidenceReference}
                    </p>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-surface-border/70 dark:border-darkSurface-border/70">
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-surface-muted dark:text-darkSurface-muted font-mono">
                    <span>ID: {def.defectId}</span>
                    {def.reportingStaffEmail && <span>By: {def.reportingStaffEmail}</span>}
                    <span>{new Date(def.createdAt).toLocaleDateString()}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenInPaperTesting(def.paperId)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-primary/10 hover:bg-brand-primary/20 text-brand-primary text-xs font-bold border border-brand-primary/25 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open in Paper Testing</span>
                    </button>

                    {def.status === 'reported' && (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => onUpdateStatus(def.defectId, 'queued_for_repair')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 text-xs font-bold disabled:opacity-50"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        <span>Queue Repair</span>
                      </button>
                    )}

                    {def.status !== 'approved' && (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => onUpdateStatus(def.defectId, 'approved')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve Fix</span>
                      </button>
                    )}

                    {def.status !== 'rejected' && (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => onUpdateStatus(def.defectId, 'rejected')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-surface-elev2 dark:bg-darkSurface-elev2 hover:bg-red-500/15 text-surface-muted hover:text-red-600 dark:hover:text-red-400 border border-surface-border dark:border-darkSurface-border text-xs font-bold disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
