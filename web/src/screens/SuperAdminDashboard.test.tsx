// @vitest-environment jsdom
import React from 'react';
import * as fs from 'fs';
import * as path from 'path';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { SuperAdminDashboardScreen } from './SuperAdminDashboardScreen';
import { StaffDashboardScreen } from './StaffDashboardScreen';
import { Navbar } from '../components/Navbar';
import { staffService } from '../services/staffService';
import { superAdminService } from '../services/superAdminService';
import { communityService } from '../services/communityService';
import { supabaseService } from '../services/supabase';
import { UserProfile } from '../types';
import { handleAdminProvisionStaffRequest } from '../../../supabase/functions/admin-provision-staff/index';

const SUPER_ADMIN_UUID = '11111111-1111-4111-8111-111111111111';
const ADMIN_UUID = '22222222-2222-4222-8222-222222222222';
const STAFF_UUID = '33333333-3333-4333-8333-333333333333';

const superAdminUser: UserProfile = {
  uid: SUPER_ADMIN_UUID,
  fullName: 'Chief Super Admin',
  email: 'founder@mock.ai',
  role: 'TEACHER',
  createdAt: Date.now(),
};

const regularAdminUser: UserProfile = {
  uid: ADMIN_UUID,
  fullName: 'Operations Admin',
  email: 'ops@mock.ai',
  role: 'TEACHER',
  createdAt: Date.now(),
};

const regularStaffUser: UserProfile = {
  uid: STAFF_UUID,
  fullName: 'Content Reviewer',
  email: 'reviewer@mock.ai',
  role: 'TEACHER',
  createdAt: Date.now(),
};

const studentUser: UserProfile = {
  uid: 'student-uid-999',
  fullName: 'Ordinary Student',
  email: 'student@mock.ai',
  role: 'STUDENT',
  createdAt: Date.now(),
};

describe('Super Admin Control Center — Exclusivity, Staff Provisioning & Work Assignment', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    vi.spyOn(communityService, 'getPosts').mockResolvedValue({ posts: [], total: 0 });
    vi.spyOn(staffService, 'getStaffTestingSummaries').mockResolvedValue([
      {
        paperId: 'gate-2023-ce-1',
        paperName: 'GATE 2023 — Civil Engineering (CE-1)',
        examId: 'gate',
        examName: 'GATE',
        totalQuestions: 65,
        testedQuestions: 0,
        reportedDefects: 0,
        unresolvedDefects: 0,
        unclassifiedQuestions: 1,
        status: 'NOT_STARTED',
      },
    ]);
    vi.spyOn(staffService, 'getAuditLogs').mockResolvedValue([]);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('blocks STUDENT, STAFF, and even ADMIN accounts with 403 Forbidden and hides Navbar Super Admin button', async () => {
    // 1. Navbar hides Super Admin button for ordinary staff (isStaff=true, isSuperAdmin=false)
    const { rerender } = render(
      <Navbar
        currentRoute="home"
        onNavigate={() => {}}
        streakCount={2}
        userRole="TEACHER"
        isDark={false}
        onToggleTheme={() => {}}
        onOpenCreateModal={() => {}}
        isStaff={true}
        isSuperAdmin={false}
      />
    );
    expect(screen.getByRole('button', { name: /Staff Portal/i })).toBeInTheDocument();
    expect(screen.queryByTestId('navbar-super-admin-btn')).toBeNull();

    // Navbar renders Super Admin button strictly when isSuperAdmin=true
    rerender(
      <Navbar
        currentRoute="home"
        onNavigate={() => {}}
        streakCount={2}
        userRole="TEACHER"
        isDark={false}
        onToggleTheme={() => {}}
        onOpenCreateModal={() => {}}
        isStaff={true}
        isSuperAdmin={true}
      />
    );
    expect(screen.getByTestId('navbar-super-admin-btn')).toBeInTheDocument();

    // 2. SuperAdminDashboardScreen blocks ADMIN (non-SUPER_ADMIN) with 403 Forbidden
    vi.spyOn(staffService, 'getStaffAuthStatus').mockResolvedValue({
      isStaff: true,
      role: 'ADMIN',
      permissions: ['can_manage_content'],
    });
    const listRosterSpy = vi.fn();
    vi.spyOn(supabaseService, 'getClient').mockReturnValue({ rpc: listRosterSpy } as any);

    render(
      <SuperAdminDashboardScreen user={regularAdminUser} onNavigate={() => {}} />
    );

    expect(await screen.findByText('403 Forbidden — Super Admin Only')).toBeInTheDocument();
    expect(screen.queryByTestId('super-admin-add-staff-btn')).toBeNull();
    expect(listRosterSpy).not.toHaveBeenCalled();

    // 3. Service layer rejects unauthorized student/admin mutations cleanly
    vi.spyOn(staffService, 'getStaffAuthStatus').mockResolvedValue({
      isStaff: false,
      role: null,
      permissions: [],
    });
    const studentAttempt = await superAdminService.upsertExistingStaffMember({
      actorUserId: studentUser.uid,
      email: 'attacker@mock.ai',
      role: 'SUPER_ADMIN',
      permissions: ['ALL'],
    });
    expect(studentAttempt.success).toBe(false);
    expect(studentAttempt.errorCode).toBe('42501');
  });

  it('allows SUPER_ADMIN to add existing staff by email, provision brand-new accounts, and assign/track work', async () => {
    vi.spyOn(staffService, 'getStaffAuthStatus').mockImplementation(async (uid) => {
      if (uid === SUPER_ADMIN_UUID) {
        return { isStaff: true, role: 'SUPER_ADMIN', permissions: ['ALL'] };
      }
      if (uid === STAFF_UUID) {
        return { isStaff: true, role: 'CONTENT_REVIEWER', permissions: ['can_classify_questions'] };
      }
      return { isStaff: false, role: null, permissions: [] };
    });

    const rosterRows: any[] = [
      {
        user_id: SUPER_ADMIN_UUID,
        email: 'founder@mock.ai',
        full_name: 'Chief Super Admin',
        role: 'SUPER_ADMIN',
        permissions: ['ALL'],
        created_at: new Date().toISOString(),
        assigned_count: 0,
        in_progress_count: 0,
        completed_count: 0,
      },
    ];
    const assignmentRows: any[] = [];

    const rpcMock = vi.fn(async (fnName: string, args: any = {}) => {
      if (fnName === 'super_admin_list_staff_roster') {
        return { data: [...rosterRows], error: null };
      }
      if (fnName === 'super_admin_list_all_users') {
        return {
          data: [
            {
              user_id: SUPER_ADMIN_UUID,
              email: 'founder@mock.ai',
              full_name: 'Chief Super Admin',
              phone_number: '',
              account_type: 'TEACHER',
              staff_role: 'SUPER_ADMIN',
              staff_permissions: ['ALL'],
              restriction_status: 'ACTIVE',
              restriction_reason: null,
              email_confirmed: true,
              created_at: new Date().toISOString(),
              last_sign_in_at: new Date().toISOString(),
              total_count: 2,
            },
            {
              user_id: studentUser.uid,
              email: studentUser.email,
              full_name: studentUser.fullName,
              phone_number: '+919999999999',
              account_type: 'STUDENT',
              staff_role: null,
              staff_permissions: [],
              restriction_status: 'ACTIVE',
              restriction_reason: null,
              email_confirmed: true,
              created_at: new Date().toISOString(),
              last_sign_in_at: null,
              total_count: 2,
            },
          ],
          error: null,
        };
      }
      if (fnName === 'super_admin_update_user_account_type') {
        return { data: { success: true, user_id: args.p_user_id, account_type: args.p_account_type }, error: null };
      }
      if (fnName === 'super_admin_upsert_staff_member') {
        const added = {
          user_id: STAFF_UUID,
          email: args.p_email || 'reviewer@mock.ai',
          full_name: 'Content Reviewer',
          role: args.p_role,
          permissions: args.p_permissions,
          created_at: new Date().toISOString(),
          assigned_count: 0,
          in_progress_count: 0,
          completed_count: 0,
        };
        const idx = rosterRows.findIndex((r) => r.user_id === STAFF_UUID);
        if (idx >= 0) rosterRows[idx] = added;
        else rosterRows.push(added);
        return { data: added, error: null };
      }
      if (fnName === 'super_admin_create_work_assignment') {
        const assignee = rosterRows.find((r) => r.user_id === args.p_assignee_user_id);
        const row = {
          id: 'task-uuid-001',
          assignee_user_id: args.p_assignee_user_id,
          assignee_email: assignee?.email,
          assignee_name: assignee?.full_name,
          assignee_role: assignee?.role,
          assigned_by: SUPER_ADMIN_UUID,
          assigned_by_name: 'Chief Super Admin',
          task_type: args.p_task_type,
          title: args.p_title,
          description: args.p_description,
          target_paper_id: args.p_target_paper_id,
          target_question_id: args.p_target_question_id,
          target_exam_id: args.p_target_exam_id,
          priority: args.p_priority,
          status: 'ASSIGNED',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        assignmentRows.unshift(row);
        if (assignee) assignee.assigned_count += 1;
        return { data: row, error: null };
      }
      if (fnName === 'super_admin_list_work_assignments') {
        return { data: [...assignmentRows], error: null };
      }
      if (fnName === 'staff_list_my_work_assignments') {
        return {
          data: assignmentRows.filter((a) => a.assignee_user_id === STAFF_UUID),
          error: null,
        };
      }
      if (fnName === 'staff_update_work_assignment_status') {
        const target = assignmentRows.find((a) => a.id === args.p_assignment_id);
        if (target) target.status = args.p_status;
        return { data: target, error: null };
      }
      return { data: null, error: null };
    });

    const functionsInvokeMock = vi.fn(async (_fn: string, opts: any) => {
      if (opts?.body?.action === 'RESET_PASSWORD') {
        return {
          data: {
            success: true,
            user_id: opts.body.targetUserId,
          },
          error: null,
        };
      }
      return {
        data: {
          success: true,
          user_id: '44444444-4444-4444-8444-444444444444',
          email: opts.body.email,
          full_name: opts.body.fullName,
          role: opts.body.role,
          permissions: opts.body.permissions,
        },
        error: null,
      };
    });

    vi.spyOn(supabaseService, 'getClient').mockReturnValue({
      rpc: rpcMock,
      functions: { invoke: functionsInvokeMock },
    } as any);

    const openPaperSpy = vi.fn();
    const superRender = render(
      <SuperAdminDashboardScreen
        user={superAdminUser}
        onNavigate={() => {}}
        onOpenPaperInTestingCentre={openPaperSpy}
      />
    );

    expect(await screen.findByText('Staff Governance & Work Dispatch')).toBeInTheDocument();

    // 1. Add existing registered user as CONTENT_REVIEWER
    fireEvent.click(screen.getByTestId('super-admin-add-staff-btn'));
    fireEvent.change(screen.getByTestId('staff-email-input'), {
      target: { value: 'reviewer@mock.ai' },
    });
    fireEvent.change(screen.getByTestId('staff-role-select'), {
      target: { value: 'CONTENT_REVIEWER' },
    });
    fireEvent.click(screen.getByTestId('save-staff-member-btn'));

    await waitFor(() => {
      expect(screen.getByText('Content Reviewer')).toBeInTheDocument();
      expect(screen.getByText('reviewer@mock.ai')).toBeInTheDocument();
    });

    // 2. Test new email + password account creation mode via Edge Function
    fireEvent.click(screen.getByTestId('super-admin-add-staff-btn'));
    fireEvent.click(screen.getByTestId('provision-mode-new-btn'));
    fireEvent.change(screen.getByPlaceholderText(/Priya Nair/i), {
      target: { value: 'New Staff Auditor' },
    });
    fireEvent.change(screen.getByTestId('staff-email-input'), {
      target: { value: 'newauditor@mock.ai' },
    });
    fireEvent.change(screen.getByTestId('staff-password-input'), {
      target: { value: 'StrongPass123!' },
    });
    fireEvent.click(screen.getByTestId('save-staff-member-btn'));

    await waitFor(() => {
      expect(functionsInvokeMock).toHaveBeenCalledWith(
        'admin-provision-staff',
        expect.objectContaining({
          body: expect.objectContaining({
            email: 'newauditor@mock.ai',
            password: 'StrongPass123!',
          }),
        })
      );
    });

    // 3. Assign paper classification work to Content Reviewer
    fireEvent.click(screen.getByTestId('super-admin-tab-work'));
    fireEvent.change(screen.getByTestId('assign-work-assignee-select'), {
      target: { value: STAFF_UUID },
    });
    fireEvent.change(screen.getByTestId('assign-work-paper-select'), {
      target: { value: 'gate-2023-ce-1' },
    });
    fireEvent.change(screen.getByTestId('assign-work-priority-select'), {
      target: { value: 'HIGH' },
    });
    fireEvent.click(screen.getByTestId('assign-work-submit-btn'));

    await waitFor(() => {
      expect(
        screen.getByText(/Classify & resolve topics: GATE 2023 — Civil Engineering \(CE-1\)/i)
      ).toBeInTheDocument();
    });

    // 3b. Open All Users tab -> inspect ordinary user -> 1-click Make Staff pre-fills email
    fireEvent.click(screen.getByTestId('super-admin-tab-users'));
    expect(await screen.findByText('Ordinary Student')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(`Account type for ${studentUser.email}`), {
      target: { value: 'TEACHER' },
    });
    await waitFor(() => {
      expect(rpcMock).toHaveBeenCalledWith('super_admin_update_user_account_type', {
        p_user_id: studentUser.uid,
        p_account_type: 'TEACHER',
        p_reason: 'Updated via Super Admin dashboard',
      });
    });

    fireEvent.click(screen.getByTestId(`make-staff-btn-${studentUser.uid}`));
    expect(screen.getByTestId('staff-email-input')).toHaveValue(studentUser.email);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    // 3c. Change Password of a staff member from Staff Roster
    fireEvent.click(screen.getByTestId('super-admin-tab-roster'));
    fireEvent.click(await screen.findByTestId(`change-password-btn-${STAFF_UUID}`));
    fireEvent.change(screen.getByTestId('new-staff-password-input'), {
      target: { value: 'NewStaffPass!2026' },
    });
    fireEvent.change(screen.getByTestId('confirm-staff-password-input'), {
      target: { value: 'Mismatch!2026' },
    });
    fireEvent.click(screen.getByTestId('submit-change-password-btn'));
    expect(await screen.findByTestId('change-password-modal-error')).toHaveTextContent(
      /do not match/i
    );

    fireEvent.change(screen.getByTestId('confirm-staff-password-input'), {
      target: { value: 'NewStaffPass!2026' },
    });
    fireEvent.click(screen.getByTestId('submit-change-password-btn'));

    await waitFor(() => {
      expect(functionsInvokeMock).toHaveBeenCalledWith(
        'admin-provision-staff',
        expect.objectContaining({
          body: expect.objectContaining({
            action: 'RESET_PASSWORD',
            targetUserId: STAFF_UUID,
            newPassword: 'NewStaffPass!2026',
          }),
        })
      );
      expect(screen.getByTestId('super-admin-success-banner')).toHaveTextContent(
        /Updated login password for reviewer@mock\.ai/i
      );
    });

    superRender.unmount();

    // 4. Assigned staff member opens StaffDashboardScreen -> Assigned to Me -> Start Work -> Mark Completed
    render(<StaffDashboardScreen user={regularStaffUser} onNavigate={() => {}} />);

    fireEvent.click(await screen.findByTestId('staff-portal-tab-assigned-work'));
    expect(
      await screen.findByText(/Classify & resolve topics: GATE 2023 — Civil Engineering \(CE-1\)/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Start Work/i }));
    await waitFor(() => {
      expect(rpcMock).toHaveBeenCalledWith('staff_update_work_assignment_status', {
        p_assignment_id: 'task-uuid-001',
        p_status: 'IN_PROGRESS',
        p_staff_notes: null,
      });
    });

    fireEvent.click(screen.getByRole('button', { name: /Mark Completed/i }));
    await waitFor(() => {
      expect(rpcMock).toHaveBeenCalledWith('staff_update_work_assignment_status', {
        p_assignment_id: 'task-uuid-001',
        p_status: 'COMPLETED',
        p_staff_notes: null,
      });
    });
  });

  it('prevents self-revocation and enforces Edge Function + SQL migration SUPER_ADMIN guarantees', async () => {
    vi.spyOn(staffService, 'getStaffAuthStatus').mockResolvedValue({
      isStaff: true,
      role: 'SUPER_ADMIN',
      permissions: ['ALL'],
    });
    vi.spyOn(supabaseService, 'getClient').mockReturnValue({ rpc: vi.fn() } as any);

    const selfRevoke = await superAdminService.revokeStaffAccess({
      actorUserId: SUPER_ADMIN_UUID,
      targetUserId: SUPER_ADMIN_UUID,
    });
    expect(selfRevoke.success).toBe(false);
    expect(selfRevoke.errorCode).toBe('P0001');

    // Edge Function security tests
    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'mock_service_role_key';

    const unauthRes = await handleAdminProvisionStaffRequest(
      new Request('https://example.com/functions/v1/admin-provision-staff', {
        method: 'POST',
        body: JSON.stringify({}),
      })
    );
    expect(unauthRes.status).toBe(401);

    const nonSuperAdminFetch = vi.fn(async (url: RequestInfo | URL) => {
      if (String(url).includes('/auth/v1/user')) {
        return new Response(JSON.stringify({ id: ADMIN_UUID, email: 'ops@mock.ai' }), { status: 200 });
      }
      return new Response(JSON.stringify([{ role: 'ADMIN' }]), { status: 200 });
    });

    const forbiddenRes = await handleAdminProvisionStaffRequest(
      new Request('https://example.com/functions/v1/admin-provision-staff', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer valid-admin-jwt',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'new@mock.ai',
          password: 'Password123!',
          role: 'STAFF',
        }),
      }),
      nonSuperAdminFetch as any
    );
    expect(forbiddenRes.status).toBe(403);

    // Edge Function RESET_PASSWORD succeeds for SUPER_ADMIN on staff_roles target without logging plaintext password
    const resetAuditPayloads: string[] = [];
    const superAdminResetFetch = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
      const urlStr = String(url);
      if (urlStr.includes('/auth/v1/user')) {
        return new Response(JSON.stringify({ id: SUPER_ADMIN_UUID, email: 'founder@mock.ai' }), {
          status: 200,
        });
      }
      if (urlStr.includes(`/rest/v1/staff_roles?user_id=eq.${SUPER_ADMIN_UUID}`)) {
        return new Response(JSON.stringify([{ role: 'SUPER_ADMIN' }]), { status: 200 });
      }
      if (urlStr.includes(`/rest/v1/staff_roles?user_id=eq.${STAFF_UUID}`)) {
        return new Response(JSON.stringify([{ role: 'CONTENT_REVIEWER' }]), { status: 200 });
      }
      if (urlStr.includes(`/auth/v1/admin/users/${STAFF_UUID}`) && init?.method === 'PUT') {
        return new Response(JSON.stringify({ id: STAFF_UUID }), { status: 200 });
      }
      if (urlStr.includes('/rest/v1/community_audit_logs')) {
        resetAuditPayloads.push(String(init?.body || ''));
        return new Response(JSON.stringify([{ id: 'audit-1' }]), { status: 201 });
      }
      return new Response('{}', { status: 404 });
    });

    const resetSuccessRes = await handleAdminProvisionStaffRequest(
      new Request('https://example.com/functions/v1/admin-provision-staff', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer valid-super-admin-jwt',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'RESET_PASSWORD',
          targetUserId: STAFF_UUID,
          newPassword: 'ResetSecretPassword#99',
        }),
      }),
      superAdminResetFetch as any
    );
    expect(resetSuccessRes.status).toBe(200);
    expect(resetAuditPayloads).toHaveLength(1);
    expect(resetAuditPayloads[0]).toContain('STAFF_PASSWORD_RESET');
    expect(resetAuditPayloads[0]).not.toContain('ResetSecretPassword#99');

    // SQL Migration contract checks
    const migPath = path.resolve(
      __dirname,
      '../../../supabase/migrations/20261212_super_admin_dashboard.sql'
    );
    const sql = fs.readFileSync(migPath, 'utf8');
    expect(sql).toContain('CREATE OR REPLACE FUNCTION public.is_super_admin');
    expect(sql).toContain('CREATE OR REPLACE FUNCTION public.super_admin_list_staff_roster');
    expect(sql).toContain('CREATE OR REPLACE FUNCTION public.super_admin_upsert_staff_member');
    expect(sql).toContain('CREATE OR REPLACE FUNCTION public.super_admin_remove_staff_member');
    expect(sql).toContain('CREATE OR REPLACE FUNCTION public.super_admin_create_work_assignment');
    expect(sql).toContain('CREATE OR REPLACE FUNCTION public.super_admin_list_all_users');
    expect(sql).toContain('CREATE OR REPLACE FUNCTION public.super_admin_update_user_account_type');
    expect(sql).toContain('SELF_REVOCATION_FORBIDDEN');
    expect(sql).toContain('LOCKOUT_PREVENTED');
    expect(sql).toContain("NOTIFY pgrst, 'reload schema'");
  });
});
