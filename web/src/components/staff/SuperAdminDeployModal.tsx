import React, { useEffect, useState } from 'react';
import {
  Rocket,
  GitBranch,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  X,
  Loader2,
  Info,
} from 'lucide-react';
import {
  superAdminService,
  DeployConfigStatus,
  DeployTarget,
} from '../../services/superAdminService';

interface SuperAdminDeployModalProps {
  isOpen: boolean;
  actorUserId: string;
  onClose: () => void;
  onDeploySuccess?: (summary: string) => void;
}

export const SuperAdminDeployModal: React.FC<SuperAdminDeployModalProps> = ({
  isOpen,
  actorUserId,
  onClose,
  onDeploySuccess,
}) => {
  const [statusLoading, setStatusLoading] = useState(false);
  const [deployStatus, setDeployStatus] = useState<DeployConfigStatus | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [branch, setBranch] = useState('main');
  const [reason, setReason] = useState('');
  const [triggeringTarget, setTriggeringTarget] = useState<DeployTarget | null>(null);
  const [resultError, setResultError] = useState<string | null>(null);
  const [resultSuccess, setResultSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setResultError(null);
    setResultSuccess(null);
    setStatusError(null);
    setStatusLoading(true);
    superAdminService
      .getDeployStatus(actorUserId)
      .then((res) => {
        if (!active) return;
        if (res.success && res.data) {
          setDeployStatus(res.data);
          if (res.data.defaultBranch) setBranch(res.data.defaultBranch);
        } else {
          setDeployStatus(null);
          setStatusError(res.error || 'Could not load cloud deploy status.');
        }
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, actorUserId]);

  if (!isOpen) return null;

  const handleTrigger = async (target: DeployTarget) => {
    setResultError(null);
    setResultSuccess(null);
    setTriggeringTarget(target);
    try {
      const res = await superAdminService.triggerDeploy({
        actorUserId,
        target,
        branch,
        reason,
      });
      if (!res.success) {
        setResultError(res.error || 'Deployment trigger failed.');
        return;
      }

      const vercelInfo = res.data?.results?.vercel;
      const ghInfo = res.data?.results?.github;
      const parts: string[] = [];
      if (ghInfo?.ok) {
        parts.push(`GitHub Actions workflow (${ghInfo.workflowId || 'deploy-web.yml'} on ${branch}) dispatched`);
      } else if (ghInfo && !ghInfo.ok) {
        parts.push(`GitHub skipped: ${ghInfo.message}`);
      }
      if (vercelInfo?.ok) {
        parts.push(`Vercel deploy queued${vercelInfo.jobId ? ` (Job ${vercelInfo.jobId})` : ''}`);
      } else if (vercelInfo && !vercelInfo.ok) {
        parts.push(`Vercel skipped: ${vercelInfo.message}`);
      }
      const msg = parts.join(' • ') || `Deployment trigger accepted for branch ${branch}.`;
      setResultSuccess(msg);
      onDeploySuccess?.(msg);
    } finally {
      setTriggeringTarget(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Deploy to GitHub and Vercel"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 dark:bg-black/70 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !triggeringTarget) onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-3xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border shadow-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display font-black text-lg text-surface-text dark:text-darkSurface-text flex items-center gap-2">
              <Rocket className="w-5 h-5 text-brand-primary" />
              <span>GitHub &amp; Vercel Deploy</span>
            </h2>
            <p className="text-xs text-surface-muted dark:text-darkSurface-muted">
              Trigger cloud CI verification and production builds via Supabase Edge Function (<code className="font-mono">admin-deploy-trigger</code>).
            </p>
          </div>
          <button
            type="button"
            disabled={Boolean(triggeringTarget)}
            onClick={onClose}
            aria-label="Close deploy modal"
            className="p-1.5 rounded-xl text-surface-muted hover:text-surface-text dark:hover:text-darkSurface-text hover:bg-surface-elev2 dark:hover:bg-darkSurface-elev2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scope Honesty Banner */}
        <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-sky-500/10 border border-sky-500/25 text-xs text-sky-800 dark:text-sky-200 leading-relaxed">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-sky-500" />
          <div>
            <strong>How this works:</strong> Triggers GitHub Actions / Vercel builds using the latest commit already pushed to GitHub (<code className="font-mono">{deployStatus?.githubRepo || 'Shivaramnnp/MOCK.AI'}</code>). A browser button cannot upload unsaved local files from your computer — run <code className="font-mono">git push</code> first for new local edits.
          </div>
        </div>

        {/* Cloud Configuration Status */}
        <div className="p-4 rounded-2xl bg-surface-elev2/50 dark:bg-darkSurface-elev2/50 border border-surface-border dark:border-darkSurface-border space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-surface-muted dark:text-darkSurface-muted">
              Server-Side Connector Status
            </span>
            {statusLoading && (
              <span className="inline-flex items-center gap-1 text-[11px] text-brand-primary font-semibold">
                <Loader2 className="w-3 h-3 animate-spin" />
                <span>Checking...</span>
              </span>
            )}
          </div>

          {statusError ? (
            <p className="text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
              {statusError}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-semibold ${
                  deployStatus?.vercelConfigured
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                    : 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25'
                }`}
              >
                <span>Vercel Deploy Hook:</span>
                <strong>{deployStatus?.vercelConfigured ? 'Configured' : 'Missing Secret (VERCEL_DEPLOY_HOOK_URL)'}</strong>
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-semibold ${
                  deployStatus?.githubConfigured
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                    : 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25'
                }`}
              >
                <span>GitHub Workflow Token:</span>
                <strong>{deployStatus?.githubConfigured ? 'Configured' : 'Missing Secret (GITHUB_DEPLOY_TOKEN)'}</strong>
              </span>
            </div>
          )}
        </div>

        {/* Branch & Audit Note */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-surface-muted dark:text-darkSurface-muted mb-1">
              Target GitHub Branch
            </label>
            <div className="relative">
              <GitBranch className="w-3.5 h-3.5 text-surface-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="main"
                aria-label="Target GitHub branch"
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs font-mono text-surface-text dark:text-darkSurface-text"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-surface-muted dark:text-darkSurface-muted mb-1">
              Deploy Audit Reason (Optional)
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Release verified paper fixes"
              aria-label="Deploy audit reason"
              className="w-full px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs text-surface-text dark:text-darkSurface-text"
            />
          </div>
        </div>

        {resultError && (
          <div
            role="alert"
            data-testid="deploy-error-alert"
            className="flex items-start gap-2 p-3 rounded-2xl bg-red-500/10 border border-red-500/30 text-xs text-red-700 dark:text-red-300"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{resultError}</span>
          </div>
        )}

        {resultSuccess && (
          <div
            data-testid="deploy-success-alert"
            className="flex items-start gap-2 p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300 font-semibold"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{resultSuccess}</span>
          </div>
        )}

        {/* Trigger Buttons */}
        <div className="space-y-2.5 pt-2 border-t border-surface-border dark:border-darkSurface-border">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              data-testid="trigger-vercel-deploy-btn"
              disabled={Boolean(triggeringTarget)}
              onClick={() => handleTrigger('VERCEL')}
              className="px-3 py-2.5 rounded-xl bg-black dark:bg-white text-white dark:text-black text-xs font-bold hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              {triggeringTarget === 'VERCEL' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Deploy on Vercel</span>
            </button>

            <button
              type="button"
              data-testid="trigger-github-deploy-btn"
              disabled={Boolean(triggeringTarget)}
              onClick={() => handleTrigger('GITHUB')}
              className="px-3 py-2.5 rounded-xl bg-surface-elev2 dark:bg-darkSurface-elev2 hover:bg-surface-elev3 text-surface-text dark:text-darkSurface-text border border-surface-border dark:border-darkSurface-border text-xs font-bold disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              {triggeringTarget === 'GITHUB' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Run GitHub CI</span>
            </button>

            <button
              type="button"
              data-testid="trigger-both-deploy-btn"
              disabled={Boolean(triggeringTarget)}
              onClick={() => handleTrigger('BOTH')}
              className="px-3 py-2.5 rounded-xl bg-gradient-to-r from-brand-primary to-brand-variant text-white text-xs font-bold shadow-md hover:brightness-110 disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              {triggeringTarget === 'BOTH' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>GitHub + Vercel</span>
            </button>
          </div>

          <div className="flex items-center justify-between pt-1 text-[11px] text-surface-muted dark:text-darkSurface-muted">
            <a
              href={`https://github.com/${deployStatus?.githubRepo || 'Shivaramnnp/MOCK.AI'}/actions`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-brand-primary hover:underline font-semibold"
            >
              <span>Open GitHub Actions</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              disabled={Boolean(triggeringTarget)}
              onClick={onClose}
              className="font-bold text-surface-muted hover:text-surface-text dark:hover:text-darkSurface-text"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
