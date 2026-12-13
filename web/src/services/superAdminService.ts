/**
 * MOCK.AI — Super Admin Control Center & Work Assignment Service
 *
 * Dedicated service strictly scoped to verified SUPER_ADMIN operations:
 * - Roster listing, role assignment, permission management, and revocation
 * - Provisioning existing registered accounts via audited PostgreSQL RPC
 * - Provisioning brand-new email/password staff accounts via Edge Function
 * - Assigning exam paper verification, topic classification, moderation, or custom tasks
 * - Staff-side retrieval & status progression for assigned work
 *
 * Security Invariant: Never trusts client-side state alone; authorization is verified
 * via staffService / Supabase RPCs / Edge Function JWT validation (fail-closed 42501).
 */

import { supabaseService } from './supabase';
import { staffService } from './staffService';
import {
  StaffRole,
  StaffDirectoryMember,
  StaffWorkAssignment,
  WorkAssignmentTaskType,
  WorkAssignmentPriority,
  WorkAssignmentStatus,
  CommunityAuditLog,
  PlatformUserDirectoryEntry,
  SuperAdminUserFilter,
} from '../types';

export type DeployTarget = 'VERCEL' | 'GITHUB' | 'BOTH';

export interface DeployConfigStatus {
  vercelConfigured: boolean;
  githubConfigured: boolean;
  githubRepo: string;
  githubWorkflowId: string;
  defaultBranch: string;
}

export interface DeployTriggerResponse {
  action: string;
  branch: string;
  results?: {
    vercel?: { ok: boolean; code?: string; message?: string; jobId?: string | null; state?: string };
    github?: { ok: boolean; code?: string; message?: string; repo?: string; workflowId?: string; ref?: string };
  };
}

export const ASSIGNABLE_STAFF_ROLES: ReadonlyArray<{
  value: StaffRole;
  label: string;
  description: string;
}> = [
  {
    value: 'STAFF',
    label: 'Staff',
    description: 'Paper testing, question verification, and manual syllabus classification.',
  },
  {
    value: 'CONTENT_REVIEWER',
    label: 'Content Reviewer',
    description: 'Topic classification queue verification and syllabus accuracy audits.',
  },
  {
    value: 'MODERATOR',
    label: 'Moderator',
    description: 'Community queue moderation, official replies, and user restrictions.',
  },
  {
    value: 'SUPPORT',
    label: 'Support',
    description: 'User reports triage and bug/paper request handling.',
  },
  {
    value: 'ADMIN',
    label: 'Admin',
    description: 'Full operational review across moderation, papers, and classification queues.',
  },
  {
    value: 'SUPER_ADMIN',
    label: 'Super Admin',
    description: 'Unrestricted access plus staff provisioning, role control, and work assignment.',
  },
];

export const STAFF_PERMISSION_OPTIONS: ReadonlyArray<{
  key: string;
  label: string;
  description: string;
}> = [
  {
    key: 'ALL',
    label: 'All Permissions (ALL)',
    description: 'Grants all staff operational permissions.',
  },
  {
    key: 'can_classify_questions',
    label: 'Classify Questions',
    description: 'Manually map unclassified or mis-mapped questions to canonical syllabus topics.',
  },
  {
    key: 'can_manage_content',
    label: 'Manage Content & Papers',
    description: 'Run Paper Testing Centre audits, defect reports, and topic approvals.',
  },
  {
    key: 'can_moderate_community',
    label: 'Moderate Community',
    description: 'Pin/hide posts, post official team replies, and manage user restrictions.',
  },
  {
    key: 'can_review_uadue',
    label: 'Review UADUE Queue',
    description: 'Inspect and resolve 1% automated ingestion anomaly items.',
  },
];

export const WORK_TASK_TYPE_OPTIONS: ReadonlyArray<{
  value: WorkAssignmentTaskType;
  label: string;
}> = [
  { value: 'PAPER_VERIFICATION', label: 'Paper Verification' },
  { value: 'TOPIC_CLASSIFICATION', label: 'Topic Classification' },
  { value: 'MODERATION_TICKET', label: 'Moderation / Triage' },
  { value: 'CUSTOM_TASK', label: 'Custom Task' },
];

export const WORK_PRIORITY_OPTIONS: ReadonlyArray<{
  value: WorkAssignmentPriority;
  label: string;
}> = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'URGENT', label: 'Urgent' },
];

export interface SuperAdminActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  errorCode?: string;
}

function formatSuperAdminError(err: any, fallback: string): { error: string; errorCode?: string } {
  const code = err?.code ? String(err.code) : undefined;
  const raw = err?.message ? String(err.message) : fallback;

  if (code === '42501' || /FORBIDDEN|UNAUTHORIZED/i.test(raw)) {
    return {
      error: 'Forbidden: Exclusively verified SUPER_ADMIN accounts may perform this action.',
      errorCode: '42501',
    };
  }
  if (
    code === 'PGRST202' ||
    code === '42883' ||
    code === '42P01' ||
    /schema cache|Could not find the function/i.test(raw)
  ) {
    return {
      error:
        'Database migration required (PGRST202): Run supabase/migrations/20261212_super_admin_dashboard.sql in Supabase Dashboard -> SQL Editor and retry.',
      errorCode: code || 'PGRST202',
    };
  }
  return { error: raw, errorCode: code };
}

function mapRosterRow(row: any): StaffDirectoryMember {
  return {
    userId: String(row.user_id),
    email: String(row.email || ''),
    fullName: String(row.full_name || row.email || 'Staff Member'),
    role: (row.role || 'STAFF') as StaffRole,
    permissions: Array.isArray(row.permissions) ? row.permissions.map(String) : [],
    grantedBy: row.granted_by || null,
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || undefined,
    lastSignInAt: row.last_sign_in_at || null,
    assignedCount: Number(row.assigned_count || 0),
    inProgressCount: Number(row.in_progress_count || 0),
    completedCount: Number(row.completed_count || 0),
  };
}

function mapAssignmentRow(row: any): StaffWorkAssignment {
  return {
    id: String(row.id),
    assigneeUserId: String(row.assignee_user_id),
    assigneeEmail: row.assignee_email ? String(row.assignee_email) : undefined,
    assigneeName: row.assignee_name ? String(row.assignee_name) : undefined,
    assigneeRole: row.assignee_role ? String(row.assignee_role) : undefined,
    assignedBy: String(row.assigned_by),
    assignedByName: row.assigned_by_name ? String(row.assigned_by_name) : undefined,
    taskType: (row.task_type || 'CUSTOM_TASK') as WorkAssignmentTaskType,
    title: String(row.title || ''),
    description: row.description ?? null,
    targetPaperId: row.target_paper_id ?? null,
    targetQuestionId: row.target_question_id ?? null,
    targetExamId: row.target_exam_id ?? null,
    priority: (row.priority || 'MEDIUM') as WorkAssignmentPriority,
    status: (row.status || 'ASSIGNED') as WorkAssignmentStatus,
    dueAt: row.due_at ?? null,
    staffNotes: row.staff_notes ?? null,
    startedAt: row.started_at ?? null,
    completedAt: row.completed_at ?? null,
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || row.created_at || new Date().toISOString(),
  };
}

function mapPlatformUserRow(row: any): PlatformUserDirectoryEntry {
  return {
    userId: String(row.user_id),
    email: String(row.email || ''),
    fullName: String(row.full_name || row.email || 'User'),
    phoneNumber: row.phone_number ? String(row.phone_number) : undefined,
    accountType: String(row.account_type || 'LEARNER').toUpperCase(),
    staffRole: row.staff_role ? (String(row.staff_role) as StaffRole) : null,
    staffPermissions: Array.isArray(row.staff_permissions) ? row.staff_permissions.map(String) : [],
    restrictionStatus: String(row.restriction_status || 'ACTIVE').toUpperCase(),
    restrictionReason: row.restriction_reason ?? null,
    emailConfirmed: Boolean(row.email_confirmed),
    createdAt: row.created_at || new Date().toISOString(),
    lastSignInAt: row.last_sign_in_at || null,
    totalCount: row.total_count != null ? Number(row.total_count) : undefined,
  };
}

class SuperAdminService {
  /**
   * Verify strictly that a user holds the verified SUPER_ADMIN role.
   * Never grants access to ADMIN, MODERATOR, STAFF, TEACHER, or STUDENT accounts.
   */
  async checkIsSuperAdmin(userId?: string | null): Promise<boolean> {
    if (!userId) return false;
    const status = await staffService.getStaffAuthStatus(userId);
    return Boolean(status.isStaff && status.role === 'SUPER_ADMIN');
  }

  private async requireSuperAdmin(
    actorUserId?: string | null
  ): Promise<{ ok: boolean; error?: string; errorCode?: string }> {
    const allowed = await this.checkIsSuperAdmin(actorUserId);
    if (!allowed) {
      return {
        ok: false,
        error: 'Forbidden: Only verified SUPER_ADMIN accounts can access the Super Admin Control Center.',
        errorCode: '42501',
      };
    }
    return { ok: true };
  }

  async listStaffRoster(
    actorUserId?: string | null
  ): Promise<SuperAdminActionResult<StaffDirectoryMember[]>> {
    const gate = await this.requireSuperAdmin(actorUserId);
    if (!gate.ok) return { success: false, error: gate.error, errorCode: gate.errorCode };

    const client = supabaseService.getClient();
    if (!client) {
      return { success: false, error: 'Database client is unavailable.', errorCode: 'CLIENT_UNAVAILABLE' };
    }

    try {
      const { data, error } = await client.rpc('super_admin_list_staff_roster');
      if (error) {
        const formatted = formatSuperAdminError(error, 'Failed to fetch staff roster.');
        return { success: false, ...formatted };
      }
      const rows = Array.isArray(data) ? data.map(mapRosterRow) : [];
      return { success: true, data: rows };
    } catch (err: any) {
      const formatted = formatSuperAdminError(err, 'Failed to load staff roster.');
      return { success: false, ...formatted };
    }
  }

  async upsertExistingStaffMember(params: {
    actorUserId: string;
    email?: string;
    userId?: string;
    role: StaffRole;
    permissions: string[];
    reason?: string;
  }): Promise<SuperAdminActionResult<StaffDirectoryMember>> {
    const gate = await this.requireSuperAdmin(params.actorUserId);
    if (!gate.ok) return { success: false, error: gate.error, errorCode: gate.errorCode };

    if (!params.email?.trim() && !params.userId?.trim()) {
      return {
        success: false,
        error: 'Please enter a registered account email or User UID.',
        errorCode: '22023',
      };
    }

    const client = supabaseService.getClient();
    if (!client) {
      return { success: false, error: 'Database client is unavailable.', errorCode: 'CLIENT_UNAVAILABLE' };
    }

    try {
      const { data, error } = await client.rpc('super_admin_upsert_staff_member', {
        p_email: params.email?.trim().toLowerCase() || null,
        p_user_id: params.userId?.trim() || null,
        p_role: params.role,
        p_permissions: params.permissions,
        p_reason: params.reason?.trim() || 'Super Admin staff role update',
      });

      if (error) {
        const formatted = formatSuperAdminError(error, 'Failed to update staff role.');
        return { success: false, ...formatted };
      }

      if (data?.user_id) {
        staffService.clearAuthCache(String(data.user_id));
      } else {
        staffService.clearAuthCache();
      }

      return {
        success: true,
        data: data ? mapRosterRow(data) : undefined,
      };
    } catch (err: any) {
      const formatted = formatSuperAdminError(err, 'Network error saving staff member.');
      return { success: false, ...formatted };
    }
  }

  private async invokeSuperAdminEdgeFunction(
    functionName: string,
    body: Record<string, unknown>,
    fallbackError: string,
    notDeployedHint?: string
  ): Promise<SuperAdminActionResult<any>> {
    const client = supabaseService.getClient();
    if (!client) {
      return { success: false, error: 'Database client is unavailable.', errorCode: 'CLIENT_UNAVAILABLE' };
    }

    try {
      const { data, error } = await client.functions.invoke(functionName, { body });

      if (error) {
        const msg = String((error as any)?.message || '');
        if (/404|Failed to send a request|FunctionsFetchError|not found/i.test(msg)) {
          return {
            success: false,
            errorCode: 'EDGE_FUNCTION_NOT_DEPLOYED',
            error:
              notDeployedHint ||
              `Edge Function ${functionName} is not deployed on this Supabase project yet. Deploy supabase/functions/${functionName}.`,
          };
        }
        return {
          success: false,
          error: (data as any)?.message || msg || fallbackError,
          errorCode: (data as any)?.code || 'EDGE_FUNCTION_ERROR',
        };
      }

      if (!data?.success) {
        return {
          success: false,
          error: data?.message || fallbackError,
          errorCode: data?.code || 'EDGE_FUNCTION_ERROR',
        };
      }

      return { success: true, data };
    } catch (err: any) {
      return {
        success: false,
        error: err?.message || fallbackError,
        errorCode: 'EDGE_FUNCTION_ERROR',
      };
    }
  }

  private async invokeAdminStaffEdgeFunction(
    body: Record<string, unknown>,
    fallbackError: string
  ): Promise<SuperAdminActionResult<any>> {
    return this.invokeSuperAdminEdgeFunction(
      'admin-provision-staff',
      body,
      fallbackError,
      'Edge Function admin-provision-staff is not deployed on this Supabase project yet. Deploy supabase/functions/admin-provision-staff (or use "Send Recovery Email" for password resets).'
    );
  }

  /**
   * Provision a brand-new Auth user (email + password) and assign staff role via
   * the `admin-provision-staff` Supabase Edge Function.
   */
  async createBrandNewStaffAccount(params: {
    actorUserId: string;
    email: string;
    password: string;
    fullName: string;
    role: StaffRole;
    permissions: string[];
    reason?: string;
  }): Promise<SuperAdminActionResult<StaffDirectoryMember>> {
    const gate = await this.requireSuperAdmin(params.actorUserId);
    if (!gate.ok) return { success: false, error: gate.error, errorCode: gate.errorCode };

    const cleanEmail = params.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { success: false, error: 'Please enter a valid email address.', errorCode: '22023' };
    }
    if (!params.password || params.password.length < 8) {
      return {
        success: false,
        error: 'Initial staff password must be at least 8 characters long.',
        errorCode: '22023',
      };
    }

    const res = await this.invokeAdminStaffEdgeFunction(
      {
        action: 'CREATE_STAFF',
        email: cleanEmail,
        password: params.password,
        fullName: params.fullName.trim() || cleanEmail.split('@')[0],
        role: params.role,
        permissions: params.permissions,
        reason: params.reason?.trim() || 'Created new staff account in Super Admin dashboard',
      },
      'Failed to provision new staff account.'
    );
    if (!res.success) return res;
    return { success: true, data: mapRosterRow(res.data) };
  }

  /**
   * Directly set a new password for a staff member.
   * For own account, updates via Supabase Auth session if Edge Function isn't deployed;
   * for other staff members, requires the `admin-provision-staff` Edge Function (RESET_PASSWORD).
   */
  async changeStaffPassword(params: {
    actorUserId: string;
    targetUserId: string;
    newPassword: string;
    reason?: string;
  }): Promise<SuperAdminActionResult<{ method: 'edge_function' | 'self_session' }>> {
    const gate = await this.requireSuperAdmin(params.actorUserId);
    if (!gate.ok) return { success: false, error: gate.error, errorCode: gate.errorCode };

    if (!params.targetUserId?.trim()) {
      return { success: false, error: 'Target staff User UID is required.', errorCode: '22023' };
    }
    if (!params.newPassword || params.newPassword.length < 8) {
      return {
        success: false,
        error: 'New password must be at least 8 characters long.',
        errorCode: '22023',
      };
    }

    const edgeRes = await this.invokeAdminStaffEdgeFunction(
      {
        action: 'RESET_PASSWORD',
        targetUserId: params.targetUserId,
        newPassword: params.newPassword,
        reason: params.reason?.trim() || 'Password updated by Super Admin',
      },
      'Failed to change staff password.'
    );

    if (edgeRes.success) {
      return { success: true, data: { method: 'edge_function' } };
    }

    // If changing SUPER_ADMIN's own password and Edge Function isn't deployed yet, update active session directly
    if (
      params.targetUserId === params.actorUserId &&
      edgeRes.errorCode === 'EDGE_FUNCTION_NOT_DEPLOYED'
    ) {
      try {
        const res = await supabaseService.updatePassword(params.newPassword);
        if (res.success) {
          return { success: true, data: { method: 'self_session' } };
        }
      } catch (err: any) {
        return {
          success: false,
          error: err?.message || 'Could not update your password.',
          errorCode: 'AUTH_UPDATE_FAILED',
        };
      }
    }

    return edgeRes;
  }

  async sendStaffPasswordResetEmail(params: {
    actorUserId: string;
    email: string;
  }): Promise<SuperAdminActionResult<{ message: string }>> {
    const gate = await this.requireSuperAdmin(params.actorUserId);
    if (!gate.ok) return { success: false, error: gate.error, errorCode: gate.errorCode };

    const cleanEmail = params.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { success: false, error: 'A valid staff email address is required.', errorCode: '22023' };
    }

    try {
      const res = await supabaseService.resetPassword(cleanEmail);
      return { success: true, data: { message: res.message } };
    } catch (err: any) {
      return {
        success: false,
        error: err?.message || 'Failed to send password recovery email.',
        errorCode: 'RESET_EMAIL_FAILED',
      };
    }
  }

  async revokeStaffAccess(params: {
    actorUserId: string;
    targetUserId: string;
    reason?: string;
  }): Promise<SuperAdminActionResult> {
    const gate = await this.requireSuperAdmin(params.actorUserId);
    if (!gate.ok) return { success: false, error: gate.error, errorCode: gate.errorCode };

    if (params.targetUserId === params.actorUserId) {
      return {
        success: false,
        error: 'You cannot revoke your own SUPER_ADMIN access.',
        errorCode: 'P0001',
      };
    }

    const client = supabaseService.getClient();
    if (!client) {
      return { success: false, error: 'Database client is unavailable.', errorCode: 'CLIENT_UNAVAILABLE' };
    }

    try {
      const { error } = await client.rpc('super_admin_remove_staff_member', {
        p_user_id: params.targetUserId,
        p_reason: params.reason?.trim() || 'Revoked via Super Admin dashboard',
      });
      if (error) {
        const formatted = formatSuperAdminError(error, 'Failed to revoke staff access.');
        return { success: false, ...formatted };
      }
      staffService.clearAuthCache(params.targetUserId);
      return { success: true };
    } catch (err: any) {
      const formatted = formatSuperAdminError(err, 'Failed to revoke staff access.');
      return { success: false, ...formatted };
    }
  }

  async assignWork(params: {
    actorUserId: string;
    assigneeUserId: string;
    taskType: WorkAssignmentTaskType;
    title: string;
    description?: string;
    targetPaperId?: string | null;
    targetQuestionId?: string | null;
    targetExamId?: string | null;
    priority: WorkAssignmentPriority;
    dueAt?: string | null;
  }): Promise<SuperAdminActionResult<StaffWorkAssignment>> {
    const gate = await this.requireSuperAdmin(params.actorUserId);
    if (!gate.ok) return { success: false, error: gate.error, errorCode: gate.errorCode };

    if (!params.assigneeUserId?.trim()) {
      return { success: false, error: 'Please select a staff assignee.', errorCode: '22023' };
    }
    if (!params.title || params.title.trim().length < 3) {
      return {
        success: false,
        error: 'Assignment title must be at least 3 characters long.',
        errorCode: '22023',
      };
    }

    const client = supabaseService.getClient();
    if (!client) {
      return { success: false, error: 'Database client is unavailable.', errorCode: 'CLIENT_UNAVAILABLE' };
    }

    try {
      const { data, error } = await client.rpc('super_admin_create_work_assignment', {
        p_assignee_user_id: params.assigneeUserId,
        p_task_type: params.taskType,
        p_title: params.title.trim(),
        p_description: params.description?.trim() || null,
        p_target_paper_id: params.targetPaperId || null,
        p_target_question_id: params.targetQuestionId?.trim() || null,
        p_target_exam_id: params.targetExamId || null,
        p_priority: params.priority,
        p_due_at: params.dueAt ? new Date(params.dueAt).toISOString() : null,
      });

      if (error) {
        const formatted = formatSuperAdminError(error, 'Failed to create work assignment.');
        return { success: false, ...formatted };
      }
      return { success: true, data: data ? mapAssignmentRow(data) : undefined };
    } catch (err: any) {
      const formatted = formatSuperAdminError(err, 'Failed to create work assignment.');
      return { success: false, ...formatted };
    }
  }

  async listAllWorkAssignments(
    actorUserId?: string | null,
    filters?: { status?: WorkAssignmentStatus | null; assigneeUserId?: string | null }
  ): Promise<SuperAdminActionResult<StaffWorkAssignment[]>> {
    const gate = await this.requireSuperAdmin(actorUserId);
    if (!gate.ok) return { success: false, error: gate.error, errorCode: gate.errorCode };

    const client = supabaseService.getClient();
    if (!client) {
      return { success: false, error: 'Database client is unavailable.', errorCode: 'CLIENT_UNAVAILABLE' };
    }

    try {
      const { data, error } = await client.rpc('super_admin_list_work_assignments', {
        p_status: filters?.status || null,
        p_assignee_user_id: filters?.assigneeUserId || null,
      });
      if (error) {
        const formatted = formatSuperAdminError(error, 'Failed to fetch work assignments.');
        return { success: false, ...formatted };
      }
      return { success: true, data: Array.isArray(data) ? data.map(mapAssignmentRow) : [] };
    } catch (err: any) {
      const formatted = formatSuperAdminError(err, 'Failed to fetch work assignments.');
      return { success: false, ...formatted };
    }
  }

  async listMyWorkAssignments(
    staffUserId?: string | null
  ): Promise<SuperAdminActionResult<StaffWorkAssignment[]>> {
    if (!staffUserId) {
      return { success: false, error: 'Authentication required.', errorCode: '42501' };
    }
    const isStaff = await staffService.checkIsStaff(staffUserId);
    if (!isStaff) {
      return { success: false, error: 'Verified staff access required.', errorCode: '42501' };
    }

    const client = supabaseService.getClient();
    if (!client) {
      return { success: false, error: 'Database client is unavailable.', errorCode: 'CLIENT_UNAVAILABLE' };
    }

    try {
      const { data, error } = await client.rpc('staff_list_my_work_assignments');
      if (error) {
        const formatted = formatSuperAdminError(error, 'Failed to fetch your assigned work.');
        return { success: false, ...formatted };
      }
      return { success: true, data: Array.isArray(data) ? data.map(mapAssignmentRow) : [] };
    } catch (err: any) {
      const formatted = formatSuperAdminError(err, 'Failed to fetch your assigned work.');
      return { success: false, ...formatted };
    }
  }

  async updateWorkAssignmentStatus(params: {
    actorUserId: string;
    assignmentId: string;
    status: WorkAssignmentStatus;
    staffNotes?: string;
  }): Promise<SuperAdminActionResult> {
    if (!params.actorUserId) {
      return { success: false, error: 'Authentication required.', errorCode: '42501' };
    }
    const isStaff = await staffService.checkIsStaff(params.actorUserId);
    if (!isStaff) {
      return { success: false, error: 'Verified staff access required.', errorCode: '42501' };
    }

    const client = supabaseService.getClient();
    if (!client) {
      return { success: false, error: 'Database client is unavailable.', errorCode: 'CLIENT_UNAVAILABLE' };
    }

    try {
      const { error } = await client.rpc('staff_update_work_assignment_status', {
        p_assignment_id: params.assignmentId,
        p_status: params.status,
        p_staff_notes: params.staffNotes?.trim() || null,
      });
      if (error) {
        const formatted = formatSuperAdminError(error, 'Failed to update assignment status.');
        return { success: false, ...formatted };
      }
      return { success: true };
    } catch (err: any) {
      const formatted = formatSuperAdminError(err, 'Failed to update assignment status.');
      return { success: false, ...formatted };
    }
  }

  async listAdminAuditLogs(actorUserId?: string | null, limit = 60): Promise<CommunityAuditLog[]> {
    const gate = await this.requireSuperAdmin(actorUserId);
    if (!gate.ok) return [];
    const logs = await staffService.getAuditLogs(limit);
    return logs.filter(
      (l) => l.targetType === 'ROLE' || l.targetType === 'WORK_ASSIGNMENT' || l.targetType === 'USER'
    );
  }

  async listAllUsers(
    actorUserId?: string | null,
    options?: {
      search?: string;
      filter?: SuperAdminUserFilter;
      limit?: number;
      offset?: number;
    }
  ): Promise<SuperAdminActionResult<PlatformUserDirectoryEntry[]>> {
    const gate = await this.requireSuperAdmin(actorUserId);
    if (!gate.ok) return { success: false, error: gate.error, errorCode: gate.errorCode };

    const client = supabaseService.getClient();
    if (!client) {
      return { success: false, error: 'Database client is unavailable.', errorCode: 'CLIENT_UNAVAILABLE' };
    }

    try {
      const { data, error } = await client.rpc('super_admin_list_all_users', {
        p_search: options?.search?.trim() || null,
        p_account_filter: options?.filter || 'ALL',
        p_limit: options?.limit ?? 200,
        p_offset: options?.offset ?? 0,
      });

      if (error) {
        const formatted = formatSuperAdminError(error, 'Failed to fetch platform users.');
        return { success: false, ...formatted };
      }

      const rows = Array.isArray(data) ? data.map(mapPlatformUserRow) : [];
      return { success: true, data: rows };
    } catch (err: any) {
      const formatted = formatSuperAdminError(err, 'Failed to fetch platform users.');
      return { success: false, ...formatted };
    }
  }

  async updateUserAccountType(params: {
    actorUserId: string;
    targetUserId: string;
    accountType: 'LEARNER' | 'STUDENT' | 'TEACHER';
    reason?: string;
  }): Promise<SuperAdminActionResult> {
    const gate = await this.requireSuperAdmin(params.actorUserId);
    if (!gate.ok) return { success: false, error: gate.error, errorCode: gate.errorCode };

    const client = supabaseService.getClient();
    if (!client) {
      return { success: false, error: 'Database client is unavailable.', errorCode: 'CLIENT_UNAVAILABLE' };
    }

    try {
      const { error } = await client.rpc('super_admin_update_user_account_type', {
        p_user_id: params.targetUserId,
        p_account_type: params.accountType,
        p_reason: params.reason?.trim() || 'Updated via Super Admin dashboard',
      });
      if (error) {
        const formatted = formatSuperAdminError(error, 'Failed to update user account type.');
        return { success: false, ...formatted };
      }
      return { success: true };
    } catch (err: any) {
      const formatted = formatSuperAdminError(err, 'Failed to update user account type.');
      return { success: false, ...formatted };
    }
  }

  /**
   * Check whether cloud deployment secrets (Vercel Deploy Hook & GitHub PAT)
   * are configured inside the `admin-deploy-trigger` Edge Function.
   */
  async getDeployStatus(actorUserId?: string | null): Promise<SuperAdminActionResult<DeployConfigStatus>> {
    const gate = await this.requireSuperAdmin(actorUserId);
    if (!gate.ok) return { success: false, error: gate.error, errorCode: gate.errorCode };

    const res = await this.invokeSuperAdminEdgeFunction(
      'admin-deploy-trigger',
      { action: 'GET_STATUS' },
      'Unable to query cloud deployment configuration.',
      'Edge Function admin-deploy-trigger is not deployed on this Supabase project yet. Deploy supabase/functions/admin-deploy-trigger and configure VERCEL_DEPLOY_HOOK_URL / GITHUB_DEPLOY_TOKEN secrets.'
    );
    if (!res.success) return res;
    return { success: true, data: res.data?.status as DeployConfigStatus };
  }

  /**
   * Trigger GitHub Actions CI/CD workflow and/or Vercel production deploy hook
   * strictly through the SUPER_ADMIN-verified Edge Function.
   */
  async triggerDeploy(params: {
    actorUserId: string;
    target: DeployTarget;
    branch?: string;
    reason?: string;
  }): Promise<SuperAdminActionResult<DeployTriggerResponse>> {
    const gate = await this.requireSuperAdmin(params.actorUserId);
    if (!gate.ok) return { success: false, error: gate.error, errorCode: gate.errorCode };

    const action =
      params.target === 'VERCEL'
        ? 'DEPLOY_VERCEL'
        : params.target === 'GITHUB'
        ? 'DISPATCH_GITHUB_WORKFLOW'
        : 'DEPLOY_BOTH';

    const res = await this.invokeSuperAdminEdgeFunction(
      'admin-deploy-trigger',
      {
        action,
        branch: params.branch?.trim() || 'main',
        reason: params.reason?.trim() || 'Triggered from Super Admin dashboard',
      },
      'Deployment trigger failed.',
      'Edge Function admin-deploy-trigger is not deployed on this Supabase project yet. Deploy supabase/functions/admin-deploy-trigger and configure VERCEL_DEPLOY_HOOK_URL / GITHUB_DEPLOY_TOKEN secrets.'
    );
    if (!res.success) return res;
    return {
      success: true,
      data: {
        action: res.data?.action || action,
        branch: res.data?.branch || params.branch || 'main',
        results: res.data?.results,
      },
    };
  }
}

export const superAdminService = new SuperAdminService();
