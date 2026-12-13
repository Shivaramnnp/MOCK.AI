// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { StaffPaperTestingCentre } from './StaffPaperTestingCentre';
import { SuperAdminDashboardScreen } from '../../screens/SuperAdminDashboardScreen';
import { staffService, canResetAllPaperTesting, OWNER_RESET_EMAIL } from '../../services/staffService';
import { superAdminService } from '../../services/superAdminService';
import { supabaseService } from '../../services/supabase';
import { communityService } from '../../services/communityService';
import { UserProfile } from '../../types';
import { handleAdminDeployTriggerRequest } from '../../../../supabase/functions/admin-deploy-trigger/index';

describe('Owner-Only Reset All Papers & Super Admin Cloud Deploy Controls', () => {
  const ownerUser: UserProfile = {
    uid: 'owner-uid-1',
    fullName: 'NUNUGONDA SHIVARAM',
    email: OWNER_RESET_EMAIL,
    role: 'TEACHER',
    createdAt: Date.now(),
  };

  const otherSuperAdmin: UserProfile = {
    uid: 'other-super-uid-2',
    fullName: 'MOCK.AI TEAM',
    email: 'team@mockai.org',
    role: 'TEACHER',
    createdAt: Date.now(),
  };

  const envSnapshot: Record<string, string | undefined> = {};

  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    vi.spyOn(supabaseService, 'getClient').mockReturnValue(null);
    for (const key of [
      'SUPABASE_URL',
      'SUPABASE_SERVICE_ROLE_KEY',
      'VERCEL_DEPLOY_HOOK_URL',
      'GITHUB_DEPLOY_TOKEN',
      'GITHUB_REPO',
      'GITHUB_WORKFLOW_ID',
      'GITHUB_REF',
      'DEPLOY_ALLOWED_EMAILS',
    ]) {
      envSnapshot[key] = process.env[key];
    }
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    for (const [key, val] of Object.entries(envSnapshot)) {
      if (val === undefined) delete process.env[key];
      else process.env[key] = val;
    }
  });

  describe('1. Reset All Papers Owner-Only Restriction', () => {
    it('enforces shivaramnnp@gmail.com only check in helper and clearAllTestingSessionsAndDefects', () => {
      expect(canResetAllPaperTesting('shivaramnnp@gmail.com')).toBe(true);
      expect(canResetAllPaperTesting('  Shivaramnnp@gmail.com  ')).toBe(true);
      expect(canResetAllPaperTesting('team@mockai.org')).toBe(false);
      expect(canResetAllPaperTesting('themockai.official@gmail.com')).toBe(false);
      expect(canResetAllPaperTesting(null)).toBe(false);

      localStorage.setItem('mockai_staff_testing_sessions_index', '["p1"]');
      localStorage.setItem('mockai_staff_question_defects', '[{"defectId":"d1"}]');

      // Other staff/super-admin email fails closed
      expect(staffService.clearAllTestingSessionsAndDefects('team@mockai.org')).toBe(false);
      expect(localStorage.getItem('mockai_staff_question_defects')).toBe('[{"defectId":"d1"}]');

      // Owner email succeeds cleanly
      expect(staffService.clearAllTestingSessionsAndDefects('shivaramnnp@gmail.com')).toBe(true);
      expect(localStorage.getItem('mockai_staff_question_defects')).toBeNull();
      expect(localStorage.getItem('mockai_staff_testing_sessions_index')).toBeNull();
    });

    it('hides Reset All Papers button for non-owner staff and shows it only for shivaramnnp@gmail.com', async () => {
      vi.spyOn(staffService, 'getStaffAuthStatus').mockResolvedValue({
        isStaff: true,
        role: 'SUPER_ADMIN',
        permissions: ['ALL'],
      });

      const { unmount } = render(<StaffPaperTestingCentre user={otherSuperAdmin} />);
      await waitFor(() => {
        expect(screen.getByPlaceholderText(/search papers by name/i)).toBeDefined();
      });
      expect(screen.queryByTestId('reset-all-paper-testing-btn')).toBeNull();
      unmount();

      render(<StaffPaperTestingCentre user={ownerUser} />);
      await waitFor(() => {
        expect(screen.getByTestId('reset-all-paper-testing-btn')).toBeDefined();
      });
    });
  });

  describe('2. Super Admin GitHub & Vercel Deploy Controls', () => {
    it('opens Deploy modal from SuperAdminDashboardScreen and triggers Vercel & GitHub deployments', async () => {
      vi.spyOn(staffService, 'getStaffAuthStatus').mockResolvedValue({
        isStaff: true,
        role: 'SUPER_ADMIN',
        permissions: ['ALL'],
      });
      vi.spyOn(communityService, 'getPosts').mockResolvedValue({ posts: [], total: 0 });
      vi.spyOn(staffService, 'getStaffTestingSummaries').mockResolvedValue([]);
      vi.spyOn(staffService, 'getAuditLogs').mockResolvedValue([]);
      vi.spyOn(superAdminService, 'listStaffRoster').mockResolvedValue({ success: true, data: [] });
      vi.spyOn(superAdminService, 'listAllUsers').mockResolvedValue({ success: true, data: [] });
      vi.spyOn(superAdminService, 'listAllWorkAssignments').mockResolvedValue({ success: true, data: [] });

      vi.spyOn(superAdminService, 'getDeployStatus').mockResolvedValue({
        success: true,
        data: {
          vercelConfigured: true,
          githubConfigured: true,
          githubRepo: 'Shivaramnnp/MOCK.AI',
          githubWorkflowId: 'deploy-web.yml',
          defaultBranch: 'main',
        },
      });
      const triggerSpy = vi.spyOn(superAdminService, 'triggerDeploy').mockResolvedValue({
        success: true,
        data: {
          action: 'DEPLOY_BOTH',
          branch: 'main',
          results: {
            github: { ok: true, repo: 'Shivaramnnp/MOCK.AI', workflowId: 'deploy-web.yml', ref: 'main' },
            vercel: { ok: true, jobId: 'job_vercel_123', state: 'PENDING' },
          },
        },
      });

      render(<SuperAdminDashboardScreen user={ownerUser} onNavigate={vi.fn()} />);

      const deployBtn = await screen.findByTestId('super-admin-deploy-btn');
      fireEvent.click(deployBtn);

      await waitFor(() => {
        expect(screen.getByText(/GitHub & Vercel Deploy/i)).toBeDefined();
        expect(screen.getByText(/Vercel Deploy Hook:/i)).toBeDefined();
      });

      fireEvent.click(screen.getByTestId('trigger-both-deploy-btn'));

      await waitFor(() => {
        expect(triggerSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            actorUserId: ownerUser.uid,
            target: 'BOTH',
            branch: 'main',
          })
        );
        expect(screen.getByTestId('deploy-success-alert').textContent).toContain('job_vercel_123');
      });
    });

    it('Edge Function handler enforces SUPER_ADMIN, rejects client secret overrides, validates hooks, and dispatches securely', async () => {
      process.env.SUPABASE_URL = 'https://oczbznehlsdmgjdzdeax.supabase.co';
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-secret-test';
      process.env.VERCEL_DEPLOY_HOOK_URL = 'https://api.vercel.com/v1/integrations/deploy/prj_123/hook_abc';
      process.env.GITHUB_DEPLOY_TOKEN = 'ghp_secret_pat_for_test_only';
      process.env.GITHUB_REPO = 'Shivaramnnp/MOCK.AI';
      process.env.GITHUB_WORKFLOW_ID = 'deploy-web.yml';

      const calledUrls: string[] = [];
      const auditBodies: string[] = [];

      const mockFetch = vi.fn(async (url: string, init?: RequestInit) => {
        const u = String(url);
        calledUrls.push(u);
        if (u.endsWith('/auth/v1/user')) {
          const auth = String((init?.headers as any)?.Authorization || '');
          if (auth.includes('non-admin-jwt')) {
            return new Response(JSON.stringify({ id: 'staff-1', email: 'staff@mock.ai' }), { status: 200 });
          }
          if (auth.includes('super-admin-jwt')) {
            return new Response(
              JSON.stringify({ id: 'super-1', email: 'shivaramnnp@gmail.com', user_metadata: { full_name: 'Shivaram' } }),
              { status: 200 }
            );
          }
          return new Response('{}', { status: 401 });
        }
        if (u.includes('/rest/v1/staff_roles?user_id=eq.staff-1')) {
          return new Response(JSON.stringify([{ role: 'ADMIN' }]), { status: 200 });
        }
        if (u.includes('/rest/v1/staff_roles?user_id=eq.super-1')) {
          return new Response(JSON.stringify([{ role: 'SUPER_ADMIN' }]), { status: 200 });
        }
        if (u.startsWith('https://api.vercel.com/v1/integrations/deploy/')) {
          return new Response(JSON.stringify({ job: { id: 'dpl_999', state: 'PENDING' } }), { status: 201 });
        }
        if (u.startsWith('https://api.github.com/repos/Shivaramnnp/MOCK.AI/actions/workflows/')) {
          return new Response(null, { status: 204 });
        }
        if (u.includes('/rest/v1/community_audit_logs')) {
          auditBodies.push(String(init?.body || ''));
          return new Response(JSON.stringify([{ id: 'audit-deploy-1' }]), { status: 201 });
        }
        return new Response('{}', { status: 404 });
      });

      // 1. Non-SUPER_ADMIN blocked (403)
      const nonAdminRes = await handleAdminDeployTriggerRequest(
        new Request('https://example.com/functions/v1/admin-deploy-trigger', {
          method: 'POST',
          headers: { Authorization: 'Bearer non-admin-jwt', 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'DEPLOY_VERCEL' }),
        }),
        mockFetch as any
      );
      expect(nonAdminRes.status).toBe(403);

      // 2. Client-supplied credential override blocked (403)
      const spoofRes = await handleAdminDeployTriggerRequest(
        new Request('https://example.com/functions/v1/admin-deploy-trigger', {
          method: 'POST',
          headers: { Authorization: 'Bearer super-admin-jwt', 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'DEPLOY_VERCEL', vercelHookUrl: 'https://evil.example.com' }),
        }),
        mockFetch as any
      );
      expect(spoofRes.status).toBe(403);

      // 3. Invalid branch rejected (400)
      const badBranchRes = await handleAdminDeployTriggerRequest(
        new Request('https://example.com/functions/v1/admin-deploy-trigger', {
          method: 'POST',
          headers: { Authorization: 'Bearer super-admin-jwt', 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'DISPATCH_GITHUB_WORKFLOW', branch: '../evil branch' }),
        }),
        mockFetch as any
      );
      expect(badBranchRes.status).toBe(400);

      // 4. GET_STATUS never leaks raw secrets
      const statusRes = await handleAdminDeployTriggerRequest(
        new Request('https://example.com/functions/v1/admin-deploy-trigger', {
          method: 'POST',
          headers: { Authorization: 'Bearer super-admin-jwt', 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'GET_STATUS' }),
        }),
        mockFetch as any
      );
      expect(statusRes.status).toBe(200);
      const statusText = await statusRes.text();
      expect(statusText).not.toContain('ghp_secret_pat_for_test_only');
      expect(statusText).not.toContain('hook_abc');
      expect(JSON.parse(statusText).status.vercelConfigured).toBe(true);
      expect(JSON.parse(statusText).status.githubConfigured).toBe(true);

      // 5. DEPLOY_BOTH executes GitHub + Vercel + logs audit without leaking secrets
      const bothRes = await handleAdminDeployTriggerRequest(
        new Request('https://example.com/functions/v1/admin-deploy-trigger', {
          method: 'POST',
          headers: { Authorization: 'Bearer super-admin-jwt', 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'DEPLOY_BOTH', branch: 'main', reason: 'Smoke deploy test' }),
        }),
        mockFetch as any
      );
      expect(bothRes.status).toBe(200);
      const bothJson = await bothRes.json();
      expect(bothJson.results.vercel.ok).toBe(true);
      expect(bothJson.results.github.ok).toBe(true);
      expect(auditBodies).toHaveLength(1);
      expect(auditBodies[0]).toContain('PRODUCTION_DEPLOY_TRIGGERED');
      expect(auditBodies[0]).not.toContain('ghp_secret_pat_for_test_only');
      expect(auditBodies[0]).not.toContain('hook_abc');
    });
  });
});
