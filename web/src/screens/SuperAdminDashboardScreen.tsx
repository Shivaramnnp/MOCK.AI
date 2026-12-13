import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Crown,
  Lock,
  ArrowLeft,
  RefreshCw,
  UserPlus,
  Users,
  Briefcase,
  History,
  Search,
  Edit3,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  KeyRound,
  Mail,
  ShieldCheck,
  X,
  Clock,
  UserCheck,
  UserX,
  Rocket,
} from 'lucide-react';
import {
  AppRoute,
  UserProfile,
  StaffAuthStatus,
  StaffRole,
  StaffDirectoryMember,
  StaffWorkAssignment,
  StaffPaperTestingSummary,
  WorkAssignmentTaskType,
  WorkAssignmentPriority,
  WorkAssignmentStatus,
  CommunityAuditLog,
  PlatformUserDirectoryEntry,
  SuperAdminUserFilter,
  CommunityUserRestrictionStatus,
} from '../types';
import { staffService } from '../services/staffService';
import {
  superAdminService,
  ASSIGNABLE_STAFF_ROLES,
  STAFF_PERMISSION_OPTIONS,
  WORK_TASK_TYPE_OPTIONS,
  WORK_PRIORITY_OPTIONS,
} from '../services/superAdminService';
import { SuperAdminDeployModal } from '../components/staff/SuperAdminDeployModal';

interface SuperAdminDashboardScreenProps {
  user: UserProfile | null;
  onNavigate: (route: AppRoute) => void;
  onOpenPaperInTestingCentre?: (paperId: string) => void;
}

const ROLE_BADGE_CLASS: Record<string, string> = {
  SUPER_ADMIN: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  ADMIN: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
  MODERATOR: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  CONTENT_REVIEWER: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
  SUPPORT: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  STAFF: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
};

const PRIORITY_BADGE_CLASS: Record<WorkAssignmentPriority, string> = {
  URGENT: 'bg-red-500/15 text-red-400 border-red-500/30',
  HIGH: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  MEDIUM: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
  LOW: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
};

const STATUS_BADGE_CLASS: Record<WorkAssignmentStatus, string> = {
  ASSIGNED: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  IN_PROGRESS: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  COMPLETED: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  CANCELLED: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
};

export const SuperAdminDashboardScreen: React.FC<SuperAdminDashboardScreenProps> = ({
  user,
  onNavigate,
  onOpenPaperInTestingCentre,
}) => {
  const [authStatus, setAuthStatus] = useState<StaffAuthStatus | null>(null);
  const [isVerifyingAuth, setIsVerifyingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<'roster' | 'users' | 'work' | 'audit'>('roster');

  const [roster, setRoster] = useState<StaffDirectoryMember[]>([]);
  const [allUsers, setAllUsers] = useState<PlatformUserDirectoryEntry[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState<SuperAdminUserFilter>('ALL');
  const [restrictTarget, setRestrictTarget] = useState<PlatformUserDirectoryEntry | null>(null);
  const [restrictStatusInput, setRestrictStatusInput] = useState<CommunityUserRestrictionStatus>('POSTING_RESTRICTED');
  const [restrictReasonInput, setRestrictReasonInput] = useState('');
  const [restrictHoursInput, setRestrictHoursInput] = useState<number>(24);
  const [isSavingRestriction, setIsSavingRestriction] = useState(false);
  const [passwordTarget, setPasswordTarget] = useState<{
    userId: string;
    email: string;
    fullName: string;
    role: string;
  } | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [passwordReasonInput, setPasswordReasonInput] = useState('');
  const [passwordModalError, setPasswordModalError] = useState<string | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [assignments, setAssignments] = useState<StaffWorkAssignment[]>([]);
  const [auditLogs, setAuditLogs] = useState<CommunityAuditLog[]>([]);
  const [paperSummaries, setPaperSummaries] = useState<StaffPaperTestingSummary[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);

  // Roster filters & modal state
  const [rosterSearch, setRosterSearch] = useState('');
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [provisionMode, setProvisionMode] = useState<'existing' | 'new_account'>('existing');
  const [staffEmailInput, setStaffEmailInput] = useState('');
  const [staffUidInput, setStaffUidInput] = useState('');
  const [staffFullNameInput, setStaffFullNameInput] = useState('');
  const [staffPasswordInput, setStaffPasswordInput] = useState('');
  const [staffRoleInput, setStaffRoleInput] = useState<StaffRole>('STAFF');
  const [staffPermsInput, setStaffPermsInput] = useState<string[]>([
    'can_classify_questions',
    'can_manage_content',
  ]);
  const [staffReasonInput, setStaffReasonInput] = useState('');
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [isSavingStaff, setIsSavingStaff] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Revoke confirmation modal
  const [revokeTarget, setRevokeTarget] = useState<StaffDirectoryMember | null>(null);
  const [revokeReason, setRevokeReason] = useState('');
  const [isRevoking, setIsRevoking] = useState(false);

  // Work assignment form & filters
  const [assigneeId, setAssigneeId] = useState('');
  const [taskType, setTaskType] = useState<WorkAssignmentTaskType>('TOPIC_CLASSIFICATION');
  const [selectedPaperId, setSelectedPaperId] = useState('');
  const [targetQuestionId, setTargetQuestionId] = useState('');
  const [assignmentPriority, setAssignmentPriority] = useState<WorkAssignmentPriority>('MEDIUM');
  const [assignmentDueDate, setAssignmentDueDate] = useState('');
  const [assignmentTitle, setAssignmentTitle] = useState('');
  const [assignmentDescription, setAssignmentDescription] = useState('');
  const [isAssigningWork, setIsAssigningWork] = useState(false);
  const [workStatusFilter, setWorkStatusFilter] = useState<'ALL' | WorkAssignmentStatus>('ALL');
  const [workAssigneeFilter, setWorkAssigneeFilter] = useState<string>('ALL');
  const [showDeployModal, setShowDeployModal] = useState(false);

  const isSuperAdmin = Boolean(authStatus?.isStaff && authStatus.role === 'SUPER_ADMIN');

  // 1. Strict server-backed verification of SUPER_ADMIN role
  useEffect(() => {
    let mounted = true;
    const verify = async () => {
      setIsVerifyingAuth(true);
      try {
        const res = await staffService.getStaffAuthStatus(user?.uid);
        if (mounted) {
          setAuthStatus(res);
        }
      } finally {
        if (mounted) setIsVerifyingAuth(false);
      }
    };
    verify();
    return () => {
      mounted = false;
    };
  }, [user?.uid]);

  const loadAllUsers = useCallback(async () => {
    if (!user?.uid || !isSuperAdmin) return;
    const usersRes = await superAdminService.listAllUsers(user.uid, {
      search: userSearch,
      filter: userFilter,
      limit: 200,
      offset: 0,
    });
    if (usersRes.success) {
      setAllUsers(usersRes.data || []);
    } else if (activeTab === 'users' && usersRes.error) {
      setBannerError(usersRes.error);
    }
  }, [user?.uid, isSuperAdmin, userSearch, userFilter, activeTab]);

  const loadControlCenterData = useCallback(async () => {
    if (!user?.uid || !isSuperAdmin) return;
    setIsLoadingData(true);
    setBannerError(null);
    try {
      const [rosterRes, assignRes, usersRes, summaries, logs] = await Promise.all([
        superAdminService.listStaffRoster(user.uid),
        superAdminService.listAllWorkAssignments(user.uid),
        superAdminService.listAllUsers(user.uid, { search: userSearch, filter: userFilter }),
        staffService.getStaffTestingSummaries(),
        superAdminService.listAdminAuditLogs(user.uid, 80),
      ]);

      if (!rosterRes.success) {
        setBannerError(rosterRes.error || 'Failed to load staff roster.');
      } else {
        const rows = rosterRes.data || [];
        setRoster(rows);
        if (!assigneeId && rows.length > 0) {
          const nonSelf = rows.find((r) => r.userId !== user.uid) || rows[0];
          setAssigneeId(nonSelf.userId);
        }
      }

      if (!assignRes.success && rosterRes.success) {
        setBannerError(assignRes.error || 'Failed to load work assignments.');
      } else if (assignRes.success) {
        setAssignments(assignRes.data || []);
      }

      if (usersRes.success) {
        setAllUsers(usersRes.data || []);
      } else if (rosterRes.success && assignRes.success && usersRes.error) {
        setBannerError(usersRes.error);
      }

      setPaperSummaries(
        [...summaries].sort(
          (a, b) => (b.unclassifiedQuestions || 0) - (a.unclassifiedQuestions || 0)
        )
      );
      setAuditLogs(logs);
    } finally {
      setIsLoadingData(false);
    }
  }, [user?.uid, isSuperAdmin, assigneeId, userSearch, userFilter]);

  useEffect(() => {
    if (isSuperAdmin) {
      loadControlCenterData();
    }
  }, [isSuperAdmin, loadControlCenterData]);

  const openPromoteUserModal = (targetUser: PlatformUserDirectoryEntry) => {
    setEditingMemberId(targetUser.staffRole ? targetUser.userId : null);
    setProvisionMode('existing');
    setStaffEmailInput(targetUser.email);
    setStaffUidInput(targetUser.userId);
    setStaffFullNameInput(targetUser.fullName);
    setStaffPasswordInput('');
    setStaffRoleInput(targetUser.staffRole || 'STAFF');
    setStaffPermsInput(
      targetUser.staffPermissions?.length
        ? [...targetUser.staffPermissions]
        : ['can_classify_questions', 'can_manage_content']
    );
    setStaffReasonInput('');
    setModalError(null);
    setShowAddStaffModal(true);
  };

  const handleUpdateAccountType = async (
    targetUser: PlatformUserDirectoryEntry,
    nextType: 'LEARNER' | 'STUDENT' | 'TEACHER'
  ) => {
    if (!user?.uid) return;
    setBannerError(null);
    setBannerSuccess(null);
    const res = await superAdminService.updateUserAccountType({
      actorUserId: user.uid,
      targetUserId: targetUser.userId,
      accountType: nextType,
    });
    if (!res.success) {
      setBannerError(res.error || 'Could not update account type.');
    } else {
      setBannerSuccess(`Updated ${targetUser.email || targetUser.fullName} account type to ${nextType}.`);
      await loadAllUsers();
    }
  };

  const handleSaveUserRestriction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid || !restrictTarget) return;
    setIsSavingRestriction(true);
    setBannerError(null);
    setBannerSuccess(null);
    try {
      await staffService.staffRestrictUser({
        targetUserId: restrictTarget.userId,
        status: restrictStatusInput,
        reason: restrictReasonInput || 'Updated by Super Admin',
        durationHours: restrictHoursInput > 0 ? restrictHoursInput : undefined,
      });
      setBannerSuccess(
        `Updated community status for ${restrictTarget.email || restrictTarget.fullName} to ${restrictStatusInput}.`
      );
      setRestrictTarget(null);
      setRestrictReasonInput('');
      await loadControlCenterData();
    } catch (err: any) {
      setBannerError(err?.message || 'Failed to update user restriction.');
    } finally {
      setIsSavingRestriction(false);
    }
  };

  const openChangePasswordModal = (target: {
    userId: string;
    email: string;
    fullName: string;
    role: string;
  }) => {
    setPasswordTarget(target);
    setNewPasswordInput('');
    setConfirmPasswordInput('');
    setPasswordReasonInput('');
    setPasswordModalError(null);
  };

  const handleSaveStaffPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid || !passwordTarget) return;
    setPasswordModalError(null);
    setBannerSuccess(null);

    if (newPasswordInput.length < 8) {
      setPasswordModalError('New password must be at least 8 characters long.');
      return;
    }
    if (newPasswordInput !== confirmPasswordInput) {
      setPasswordModalError('New password and confirmation do not match.');
      return;
    }

    setIsChangingPassword(true);
    try {
      const res = await superAdminService.changeStaffPassword({
        actorUserId: user.uid,
        targetUserId: passwordTarget.userId,
        newPassword: newPasswordInput,
        reason: passwordReasonInput || `Password reset for ${passwordTarget.email}`,
      });
      if (!res.success) {
        setPasswordModalError(res.error || 'Failed to update staff password.');
        return;
      }
      const targetEmail = passwordTarget.email || passwordTarget.fullName;
      setPasswordTarget(null);
      setNewPasswordInput('');
      setConfirmPasswordInput('');
      setPasswordReasonInput('');
      setBannerSuccess(`Updated login password for ${targetEmail}.`);
      await loadControlCenterData();
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleSendPasswordResetEmail = async () => {
    if (!user?.uid || !passwordTarget?.email) return;
    setPasswordModalError(null);
    setBannerSuccess(null);
    setIsChangingPassword(true);
    try {
      const res = await superAdminService.sendStaffPasswordResetEmail({
        actorUserId: user.uid,
        email: passwordTarget.email,
      });
      if (!res.success) {
        setPasswordModalError(res.error || 'Could not send password recovery email.');
        return;
      }
      const msg = res.data?.message || `Recovery email sent to ${passwordTarget.email}.`;
      setPasswordTarget(null);
      setBannerSuccess(msg);
    } finally {
      setIsChangingPassword(false);
    }
  };

  const togglePermission = (permKey: string) => {
    setStaffPermsInput((prev) =>
      prev.includes(permKey) ? prev.filter((p) => p !== permKey) : [...prev, permKey]
    );
  };

  const openAddStaffModal = () => {
    setEditingMemberId(null);
    setProvisionMode('existing');
    setStaffEmailInput('');
    setStaffUidInput('');
    setStaffFullNameInput('');
    setStaffPasswordInput('');
    setStaffRoleInput('STAFF');
    setStaffPermsInput(['can_classify_questions', 'can_manage_content']);
    setStaffReasonInput('');
    setModalError(null);
    setShowAddStaffModal(true);
  };

  const openEditMemberModal = (member: StaffDirectoryMember) => {
    setEditingMemberId(member.userId);
    setProvisionMode('existing');
    setStaffEmailInput(member.email);
    setStaffUidInput(member.userId);
    setStaffFullNameInput(member.fullName);
    setStaffPasswordInput('');
    setStaffRoleInput(member.role);
    setStaffPermsInput([...member.permissions]);
    setStaffReasonInput('');
    setModalError(null);
    setShowAddStaffModal(true);
  };

  const handleSaveStaffMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;
    setModalError(null);
    setBannerSuccess(null);
    setIsSavingStaff(true);

    try {
      const res =
        provisionMode === 'new_account' && !editingMemberId
          ? await superAdminService.createBrandNewStaffAccount({
              actorUserId: user.uid,
              email: staffEmailInput,
              password: staffPasswordInput,
              fullName: staffFullNameInput,
              role: staffRoleInput,
              permissions: staffPermsInput,
              reason: staffReasonInput,
            })
          : await superAdminService.upsertExistingStaffMember({
              actorUserId: user.uid,
              email: staffEmailInput || undefined,
              userId: staffUidInput || undefined,
              role: staffRoleInput,
              permissions: staffPermsInput,
              reason: staffReasonInput,
            });

      if (!res.success) {
        setModalError(res.error || 'Could not save staff member.');
        return;
      }

      setShowAddStaffModal(false);
      setBannerSuccess(
        editingMemberId
          ? `Updated role & permissions for ${staffEmailInput || staffUidInput}.`
          : `Added ${staffEmailInput || staffUidInput} as ${staffRoleInput}.`
      );
      await loadControlCenterData();
    } finally {
      setIsSavingStaff(false);
    }
  };

  const handleConfirmRevoke = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid || !revokeTarget) return;
    setIsRevoking(true);
    setBannerError(null);
    setBannerSuccess(null);
    try {
      const res = await superAdminService.revokeStaffAccess({
        actorUserId: user.uid,
        targetUserId: revokeTarget.userId,
        reason: revokeReason || `Revoked access for ${revokeTarget.email}`,
      });
      if (!res.success) {
        setBannerError(res.error || 'Could not revoke staff access.');
      } else {
        setBannerSuccess(`Revoked staff access for ${revokeTarget.email || revokeTarget.fullName}.`);
        setRevokeTarget(null);
        setRevokeReason('');
        await loadControlCenterData();
      }
    } finally {
      setIsRevoking(false);
    }
  };

  const handleSelectPaperForWork = (paperId: string) => {
    setSelectedPaperId(paperId);
    const summary = paperSummaries.find((p) => p.paperId === paperId);
    if (summary && !assignmentTitle.trim()) {
      const suffix =
        taskType === 'TOPIC_CLASSIFICATION'
          ? 'Classify & resolve topics'
          : 'Verify paper questions';
      setAssignmentTitle(`${suffix}: ${summary.paperName}`);
    }
  };

  const handleAssignWork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;
    setBannerError(null);
    setBannerSuccess(null);
    setIsAssigningWork(true);

    try {
      const paperSummary = paperSummaries.find((p) => p.paperId === selectedPaperId);
      const res = await superAdminService.assignWork({
        actorUserId: user.uid,
        assigneeUserId: assigneeId,
        taskType,
        title: assignmentTitle,
        description: assignmentDescription,
        targetPaperId: selectedPaperId || null,
        targetQuestionId: targetQuestionId || null,
        targetExamId: paperSummary?.examId || null,
        priority: assignmentPriority,
        dueAt: assignmentDueDate || null,
      });

      if (!res.success) {
        setBannerError(res.error || 'Could not assign work.');
        return;
      }

      setAssignmentTitle('');
      setAssignmentDescription('');
      setSelectedPaperId('');
      setTargetQuestionId('');
      setAssignmentDueDate('');
      setBannerSuccess('Work assignment created and added to assignee queue.');
      await loadControlCenterData();
    } finally {
      setIsAssigningWork(false);
    }
  };

  const handleUpdateAssignmentStatus = async (
    assignmentId: string,
    status: WorkAssignmentStatus
  ) => {
    if (!user?.uid) return;
    setBannerError(null);
    const res = await superAdminService.updateWorkAssignmentStatus({
      actorUserId: user.uid,
      assignmentId,
      status,
    });
    if (!res.success) {
      setBannerError(res.error || 'Could not update assignment status.');
    } else {
      await loadControlCenterData();
    }
  };

  const filteredRoster = useMemo(() => {
    if (!rosterSearch.trim()) return roster;
    const q = rosterSearch.toLowerCase();
    return roster.filter(
      (m) =>
        m.fullName.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q) ||
        m.userId.toLowerCase().includes(q)
    );
  }, [roster, rosterSearch]);

  const filteredAssignments = useMemo(() => {
    return assignments.filter((a) => {
      if (workStatusFilter !== 'ALL' && a.status !== workStatusFilter) return false;
      if (workAssigneeFilter !== 'ALL' && a.assigneeUserId !== workAssigneeFilter) return false;
      return true;
    });
  }, [assignments, workStatusFilter, workAssigneeFilter]);

  const totalUnclassifiedPapers = useMemo(
    () => paperSummaries.reduce((sum, p) => sum + (p.unclassifiedQuestions || 0), 0),
    [paperSummaries]
  );

  const openAssignmentsCount = assignments.filter(
    (a) => a.status === 'ASSIGNED' || a.status === 'IN_PROGRESS'
  ).length;
  const completedAssignmentsCount = assignments.filter((a) => a.status === 'COMPLETED').length;

  if (isVerifyingAuth) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center mx-auto animate-pulse">
          <Crown className="w-6 h-6 text-amber-500" />
        </div>
        <p className="text-sm font-bold text-surface-muted dark:text-darkSurface-muted">
          Verifying Super Admin authorization...
        </p>
      </div>
    );
  }

  // Strict 403 Gate — blocks STUDENT, TEACHER, STAFF, MODERATOR, CONTENT_REVIEWER, SUPPORT, and ADMIN
  if (!user || !isSuperAdmin) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-6 animate-in fade-in duration-300">
        <div className="w-16 h-16 rounded-3xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto text-red-500 shadow-lg shadow-red-500/10">
          <Lock className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-display font-black text-surface-text dark:text-darkSurface-text">
            403 Forbidden — Super Admin Only
          </h1>
          <p className="text-sm text-surface-muted dark:text-darkSurface-muted max-w-md mx-auto">
            This Control Center is restricted exclusively to verified <code className="font-mono">SUPER_ADMIN</code> accounts for staff provisioning, role governance, and work assignment.
          </p>
        </div>
        <div className="flex items-center justify-center gap-3">
          {authStatus?.isStaff && (
            <button
              type="button"
              onClick={() => onNavigate('staff')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Open Staff Portal</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-brand-primary to-brand-variant text-white font-bold text-xs hover:brightness-110 transition-all shadow-glow"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Home</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 space-y-6 animate-in fade-in duration-300">
      {/* ── Top Exclusive Super Admin Banner ──────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-amber-500/15 via-purple-500/10 to-transparent border border-amber-500/30">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-bold uppercase tracking-wider">
              <Crown className="w-3.5 h-3.5" />
              <span>Super Admin Command Center</span>
            </span>
            <span className="px-2.5 py-0.5 rounded-md bg-surface-elev2 dark:bg-darkSurface-elev2 border border-surface-border dark:border-darkSurface-border text-[10px] font-mono text-surface-muted dark:text-darkSurface-muted">
              Role: SUPER_ADMIN
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-black text-surface-text dark:text-darkSurface-text">
            Staff Governance & Work Dispatch
          </h1>
          <p className="text-sm text-surface-muted dark:text-darkSurface-muted mt-1">
            Add staff members, manage roles and permissions, assign verification or classification work, and audit team progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('staff')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-bold transition-all"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Open Staff Portal</span>
          </button>
          <button
            type="button"
            onClick={() => setShowDeployModal(true)}
            data-testid="super-admin-deploy-btn"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-brand-primary to-brand-variant hover:brightness-110 text-white font-bold text-xs shadow-md transition-all"
          >
            <Rocket className="w-4 h-4" />
            <span>Deploy</span>
          </button>
          <button
            type="button"
            onClick={openAddStaffModal}
            data-testid="super-admin-add-staff-btn"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-white font-bold text-xs shadow-md transition-all"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Staff</span>
          </button>
          <button
            type="button"
            onClick={loadControlCenterData}
            disabled={isLoadingData}
            className="p-2.5 rounded-xl bg-surface-elev2 dark:bg-darkSurface-elev2 hover:bg-surface-elev3 border border-surface-border dark:border-darkSurface-border text-surface-text dark:text-darkSurface-text transition-all"
            title="Refresh dashboard"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingData ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* ── Feedback Banners ──────────────────────────────────────────── */}
      {bannerError && (
        <div
          role="alert"
          data-testid="super-admin-error-banner"
          className="flex items-start justify-between gap-3 p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 text-xs font-medium"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{bannerError}</span>
          </div>
          <button type="button" onClick={() => setBannerError(null)} className="p-1 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {bannerSuccess && (
        <div
          data-testid="super-admin-success-banner"
          className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{bannerSuccess}</span>
          </div>
          <button type="button" onClick={() => setBannerSuccess(null)} className="p-1 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── Overview KPI Cards ────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border shadow-sm">
          <p className="text-xs font-bold text-indigo-500">All Registered Users</p>
          <p className="text-2xl font-black font-display text-surface-text dark:text-darkSurface-text mt-1">
            {allUsers[0]?.totalCount ?? allUsers.length}
          </p>
          <p className="text-[11px] text-surface-muted dark:text-darkSurface-muted mt-0.5">
            Students, teachers &amp; staff
          </p>
        </div>
        <div className="p-5 rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border shadow-sm">
          <p className="text-xs font-bold text-amber-500">Staff Team Members</p>
          <p className="text-2xl font-black font-display text-surface-text dark:text-darkSurface-text mt-1">
            {roster.length}
          </p>
          <p className="text-[11px] text-surface-muted dark:text-darkSurface-muted mt-0.5">
            {roster.filter((r) => r.role === 'SUPER_ADMIN').length} Super Admin(s)
          </p>
        </div>
        <div className="p-5 rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border shadow-sm">
          <p className="text-xs font-bold text-blue-500">Open Assigned Work</p>
          <p className="text-2xl font-black font-display text-surface-text dark:text-darkSurface-text mt-1">
            {openAssignmentsCount}
          </p>
          <p className="text-[11px] text-surface-muted dark:text-darkSurface-muted mt-0.5">
            Active &amp; In Progress
          </p>
        </div>
        <div className="p-5 rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border shadow-sm">
          <p className="text-xs font-bold text-emerald-500">Completed Assignments</p>
          <p className="text-2xl font-black font-display text-surface-text dark:text-darkSurface-text mt-1">
            {completedAssignmentsCount}
          </p>
          <p className="text-[11px] text-surface-muted dark:text-darkSurface-muted mt-0.5">
            Tracked in audit log
          </p>
        </div>
        <div className="p-5 rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border shadow-sm">
          <p className="text-xs font-bold text-purple-500">Unclassified Backlog</p>
          <p className="text-2xl font-black font-display text-surface-text dark:text-darkSurface-text mt-1">
            {totalUnclassifiedPapers}
          </p>
          <p className="text-[11px] text-surface-muted dark:text-darkSurface-muted mt-0.5">
            Needs staff classification
          </p>
        </div>
      </div>

      {/* ── Navigation Tabs ───────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-2 border-b border-surface-border dark:border-darkSurface-border pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('roster')}
          data-testid="super-admin-tab-roster"
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'roster'
              ? 'bg-amber-500 text-white shadow-sm'
              : 'text-surface-muted dark:text-darkSurface-muted hover:text-surface-text hover:bg-surface-elev2 dark:hover:bg-darkSurface-elev2'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Staff Roster &amp; Roles ({roster.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('users')}
          data-testid="super-admin-tab-users"
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'users'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-surface-muted dark:text-darkSurface-muted hover:text-surface-text hover:bg-surface-elev2 dark:hover:bg-darkSurface-elev2'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>All Users ({allUsers[0]?.totalCount ?? allUsers.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('work')}
          data-testid="super-admin-tab-work"
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'work'
              ? 'bg-brand-primary text-white shadow-sm'
              : 'text-surface-muted dark:text-darkSurface-muted hover:text-surface-text hover:bg-surface-elev2 dark:hover:bg-darkSurface-elev2'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span>Assign Work &amp; Workload ({assignments.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('audit')}
          data-testid="super-admin-tab-audit"
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'audit'
              ? 'bg-slate-700 text-white shadow-sm'
              : 'text-surface-muted dark:text-darkSurface-muted hover:text-surface-text hover:bg-surface-elev2 dark:hover:bg-darkSurface-elev2'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Governance Audit Log ({auditLogs.length})</span>
        </button>
      </div>

      {/* ── Tab 1: Staff Roster & Role Governance ─────────────────────── */}
      {activeTab === 'roster' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-surface-muted" />
              <input
                type="text"
                value={rosterSearch}
                onChange={(e) => setRosterSearch(e.target.value)}
                placeholder="Search staff by name, email, role, or UID..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs text-surface-text dark:text-darkSurface-text focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              />
            </div>
            <button
              type="button"
              onClick={openAddStaffModal}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs transition-all"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add / Provision Staff</span>
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-surface-border dark:border-darkSurface-border text-[11px] font-bold uppercase tracking-wider text-surface-muted dark:text-darkSurface-muted">
                  <th className="py-3.5 px-4">Staff Member</th>
                  <th className="py-3.5 px-4">Role &amp; Permissions</th>
                  <th className="py-3.5 px-4">Workload</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border dark:divide-darkSurface-border text-xs">
                {filteredRoster.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-surface-muted dark:text-darkSurface-muted">
                      {isLoadingData
                        ? 'Loading staff roster...'
                        : 'No matching staff members found.'}
                    </td>
                  </tr>
                ) : (
                  filteredRoster.map((member) => {
                    const isSelf = member.userId === user.uid;
                    return (
                      <tr key={member.userId} className="hover:bg-surface-elev2/50 dark:hover:bg-darkSurface-elev2/50">
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-surface-text dark:text-darkSurface-text flex items-center gap-2">
                            <span>{member.fullName}</span>
                            {isSelf && (
                              <span className="px-1.5 py-0.5 rounded bg-brand-primary/15 text-brand-primary text-[10px] font-bold">
                                You
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-surface-muted dark:text-darkSurface-muted">
                            {member.email || 'No email'}
                          </div>
                          <div className="text-[10px] font-mono text-surface-muted/80 dark:text-darkSurface-muted/80 mt-0.5">
                            {member.userId}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 space-y-1.5">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold uppercase tracking-wider ${
                              ROLE_BADGE_CLASS[member.role] || ROLE_BADGE_CLASS.STAFF
                            }`}
                          >
                            {member.role}
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {member.permissions.length === 0 ? (
                              <span className="text-[10px] text-surface-muted">Default role permissions</span>
                            ) : (
                              member.permissions.map((perm) => (
                                <span
                                  key={perm}
                                  className="px-1.5 py-0.5 rounded bg-surface-elev2 dark:bg-darkSurface-elev2 text-[10px] font-mono text-surface-muted dark:text-darkSurface-muted"
                                >
                                  {perm}
                                </span>
                              ))
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2 text-[11px]">
                            <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 font-bold">
                              {member.assignedCount} Assigned
                            </span>
                            <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-500 font-bold">
                              {member.inProgressCount} Active
                            </span>
                            <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 font-bold">
                              {member.completedCount} Done
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setAssigneeId(member.userId);
                                setActiveTab('work');
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-brand-primary/10 hover:bg-brand-primary/20 text-brand-primary font-bold text-[11px] transition-all"
                            >
                              Assign Work
                            </button>
                            <button
                              type="button"
                              data-testid={`change-password-btn-${member.userId}`}
                              onClick={() =>
                                openChangePasswordModal({
                                  userId: member.userId,
                                  email: member.email,
                                  fullName: member.fullName,
                                  role: member.role,
                                })
                              }
                              className="p-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-500 transition-all"
                              title="Change staff password"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditMemberModal(member)}
                              className="p-1.5 rounded-lg bg-surface-elev2 dark:bg-darkSurface-elev2 hover:bg-surface-elev3 text-surface-text dark:text-darkSurface-text transition-all"
                              title="Edit role & permissions"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => setRevokeTarget(member)}
                              className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-500 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                              title={isSelf ? 'Cannot revoke own Super Admin access' : 'Revoke staff access'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Tab 1b: All Platform Users Directory ─────────────────────── */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-surface-muted" />
              <input
                type="text"
                data-testid="all-users-search-input"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search all users by name, email, phone, or UID..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs text-surface-text dark:text-darkSurface-text focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                data-testid="all-users-filter-select"
                value={userFilter}
                onChange={(e) => setUserFilter(e.target.value as SuperAdminUserFilter)}
                className="px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs font-semibold text-surface-text dark:text-darkSurface-text"
              >
                <option value="ALL">All Registered Users</option>
                <option value="NON_STAFF">Non-Staff Users Only</option>
                <option value="STAFF_ONLY">Staff Only</option>
                <option value="LEARNER">Learners</option>
                <option value="STUDENT">Students</option>
                <option value="TEACHER">Teachers</option>
                <option value="RESTRICTED">Restricted / Banned</option>
              </select>
              <button
                type="button"
                onClick={loadAllUsers}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-all"
              >
                Search
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-surface-border dark:border-darkSurface-border text-[11px] font-bold uppercase tracking-wider text-surface-muted dark:text-darkSurface-muted">
                  <th className="py-3.5 px-4">User Identity</th>
                  <th className="py-3.5 px-4">Account Type</th>
                  <th className="py-3.5 px-4">Staff Role &amp; Community Status</th>
                  <th className="py-3.5 px-4">Joined / Last Sign-In</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border dark:divide-darkSurface-border text-xs">
                {allUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-surface-muted dark:text-darkSurface-muted">
                      {isLoadingData ? 'Loading all registered users...' : 'No registered users matched this filter.'}
                    </td>
                  </tr>
                ) : (
                  allUsers.map((u) => {
                    const isSelf = u.userId === user.uid;
                    return (
                      <tr key={u.userId} className="hover:bg-surface-elev2/50 dark:hover:bg-darkSurface-elev2/50">
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-surface-text dark:text-darkSurface-text flex items-center gap-2">
                            <span>{u.fullName}</span>
                            {isSelf && (
                              <span className="px-1.5 py-0.5 rounded bg-brand-primary/15 text-brand-primary text-[10px] font-bold">
                                You
                              </span>
                            )}
                            {u.emailConfirmed ? (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-500 text-[10px] font-semibold">
                                Verified Email
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-500 text-[10px] font-semibold">
                                Unconfirmed
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-surface-muted dark:text-darkSurface-muted">
                            {u.email || 'No email'}
                            {u.phoneNumber ? ` · ${u.phoneNumber}` : ''}
                          </div>
                          <div className="text-[10px] font-mono text-surface-muted/80 mt-0.5">
                            {u.userId}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            aria-label={`Account type for ${u.email || u.fullName}`}
                            value={u.accountType}
                            onChange={(e) =>
                              handleUpdateAccountType(u, e.target.value as 'LEARNER' | 'STUDENT' | 'TEACHER')
                            }
                            className="px-2.5 py-1 rounded-lg border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-[11px] font-bold text-surface-text dark:text-darkSurface-text"
                          >
                            <option value="LEARNER">LEARNER</option>
                            <option value="STUDENT">STUDENT</option>
                            <option value="TEACHER">TEACHER</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {u.staffRole ? (
                              <span
                                className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold uppercase ${
                                  ROLE_BADGE_CLASS[u.staffRole] || ROLE_BADGE_CLASS.STAFF
                                }`}
                              >
                                {u.staffRole}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-surface-elev2 dark:bg-darkSurface-elev2 text-[10px] font-semibold text-surface-muted">
                                Standard User
                              </span>
                            )}
                            <span
                              title={u.restrictionReason || undefined}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                u.restrictionStatus === 'ACTIVE'
                                  ? 'bg-emerald-500/10 text-emerald-500'
                                  : 'bg-red-500/15 text-red-500'
                              }`}
                            >
                              {u.restrictionStatus}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-[11px] text-surface-muted dark:text-darkSurface-muted">
                          <div>Joined {new Date(u.createdAt).toLocaleDateString()}</div>
                          <div>
                            {u.lastSignInAt
                              ? `Active ${new Date(u.lastSignInAt).toLocaleDateString()}`
                              : 'Never signed in'}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              data-testid={`make-staff-btn-${u.userId}`}
                              onClick={() => openPromoteUserModal(u)}
                              className={`px-2.5 py-1.5 rounded-lg font-bold text-[11px] transition-all ${
                                u.staffRole
                                  ? 'bg-surface-elev2 dark:bg-darkSurface-elev2 hover:bg-surface-elev3 text-surface-text dark:text-darkSurface-text'
                                  : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-500'
                              }`}
                            >
                              {u.staffRole ? 'Edit Staff' : 'Make Staff'}
                            </button>
                            {u.staffRole && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAssigneeId(u.userId);
                                    setActiveTab('work');
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-brand-primary/10 hover:bg-brand-primary/20 text-brand-primary font-bold text-[11px]"
                                >
                                  Assign Work
                                </button>
                                <button
                                  type="button"
                                  data-testid={`all-users-change-password-btn-${u.userId}`}
                                  onClick={() =>
                                    openChangePasswordModal({
                                      userId: u.userId,
                                      email: u.email,
                                      fullName: u.fullName,
                                      role: u.staffRole!,
                                    })
                                  }
                                  className="p-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-500"
                                  title="Change staff password"
                                >
                                  <KeyRound className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              disabled={isSelf}
                              data-testid={`restrict-user-btn-${u.userId}`}
                              onClick={() => {
                                setRestrictTarget(u);
                                setRestrictStatusInput(
                                  u.restrictionStatus === 'ACTIVE'
                                    ? 'POSTING_RESTRICTED'
                                    : 'ACTIVE'
                                );
                                setRestrictReasonInput('');
                              }}
                              className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-500 disabled:opacity-30 disabled:cursor-not-allowed"
                              title={isSelf ? 'Cannot restrict own account' : 'Manage community access'}
                            >
                              <UserX className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Tab 2: Assign Work & Team Workload ────────────────────────── */}
      {activeTab === 'work' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Assign Work Form */}
          <form
            onSubmit={handleAssignWork}
            data-testid="assign-work-form"
            className="lg:col-span-5 p-6 rounded-3xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border shadow-sm space-y-4 h-fit"
          >
            <h2 className="font-display font-black text-base text-surface-text dark:text-darkSurface-text flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-brand-primary" />
              <span>Assign New Work Task</span>
            </h2>

            <div>
              <label className="block text-[11px] font-bold text-surface-muted dark:text-darkSurface-muted mb-1">
                Assign To Staff Member *
              </label>
              <select
                data-testid="assign-work-assignee-select"
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs text-surface-text dark:text-darkSurface-text font-semibold"
              >
                <option value="">Select staff member...</option>
                {roster.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.fullName} ({m.role}) — {m.assignedCount + m.inProgressCount} open
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-surface-muted dark:text-darkSurface-muted mb-1">
                  Task Type *
                </label>
                <select
                  data-testid="assign-work-type-select"
                  value={taskType}
                  onChange={(e) => setTaskType(e.target.value as WorkAssignmentTaskType)}
                  className="w-full px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs text-surface-text dark:text-darkSurface-text font-semibold"
                >
                  {WORK_TASK_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-surface-muted dark:text-darkSurface-muted mb-1">
                  Priority *
                </label>
                <select
                  data-testid="assign-work-priority-select"
                  value={assignmentPriority}
                  onChange={(e) => setAssignmentPriority(e.target.value as WorkAssignmentPriority)}
                  className="w-full px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs text-surface-text dark:text-darkSurface-text font-semibold"
                >
                  {WORK_PRIORITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-surface-muted dark:text-darkSurface-muted mb-1">
                Target Exam Paper (Optional — Unclassified Backlog First)
              </label>
              <select
                data-testid="assign-work-paper-select"
                value={selectedPaperId}
                onChange={(e) => handleSelectPaperForWork(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs text-surface-text dark:text-darkSurface-text"
              >
                <option value="">No specific paper (general task)</option>
                {paperSummaries.map((p) => (
                  <option key={p.paperId} value={p.paperId}>
                    {p.paperName}
                    {p.unclassifiedQuestions ? ` (${p.unclassifiedQuestions} unclassified)` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-surface-muted dark:text-darkSurface-muted mb-1">
                  Target Question ID (Optional)
                </label>
                <input
                  type="text"
                  value={targetQuestionId}
                  onChange={(e) => setTargetQuestionId(e.target.value)}
                  placeholder="e.g. gate-2023-ce-1-q26"
                  className="w-full px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs font-mono text-surface-text dark:text-darkSurface-text"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-surface-muted dark:text-darkSurface-muted mb-1">
                  Due Date (Optional)
                </label>
                <input
                  type="date"
                  value={assignmentDueDate}
                  onChange={(e) => setAssignmentDueDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs text-surface-text dark:text-darkSurface-text"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-surface-muted dark:text-darkSurface-muted mb-1">
                Task Title *
              </label>
              <input
                type="text"
                data-testid="assign-work-title-input"
                value={assignmentTitle}
                onChange={(e) => setAssignmentTitle(e.target.value)}
                placeholder="e.g. Classify remaining CE-1 questions"
                required
                minLength={3}
                className="w-full px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs text-surface-text dark:text-darkSurface-text"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-surface-muted dark:text-darkSurface-muted mb-1">
                Instructions / Notes
              </label>
              <textarea
                rows={3}
                value={assignmentDescription}
                onChange={(e) => setAssignmentDescription(e.target.value)}
                placeholder="Context, expected verification standard, or syllabus scope..."
                className="w-full px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs text-surface-text dark:text-darkSurface-text"
              />
            </div>

            <button
              type="submit"
              data-testid="assign-work-submit-btn"
              disabled={isAssigningWork || roster.length === 0}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-brand-primary to-brand-variant text-white font-bold text-xs shadow-glow hover:brightness-110 disabled:opacity-50 transition-all"
            >
              {isAssigningWork ? 'Assigning...' : 'Assign Work'}
            </button>
          </form>

          {/* Team Workload & Queue */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 p-4 rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={workAssigneeFilter}
                  onChange={(e) => setWorkAssigneeFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs font-semibold text-surface-text dark:text-darkSurface-text"
                >
                  <option value="ALL">All Assignees</option>
                  {roster.map((m) => (
                    <option key={m.userId} value={m.userId}>
                      {m.fullName}
                    </option>
                  ))}
                </select>
                <select
                  value={workStatusFilter}
                  onChange={(e) => setWorkStatusFilter(e.target.value as any)}
                  className="px-3 py-1.5 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs font-semibold text-surface-text dark:text-darkSurface-text"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="ASSIGNED">Assigned</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>
              <span className="text-[11px] font-bold text-surface-muted dark:text-darkSurface-muted">
                {filteredAssignments.length} task(s)
              </span>
            </div>

            {filteredAssignments.length === 0 ? (
              <div className="p-10 rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border text-center text-xs text-surface-muted dark:text-darkSurface-muted">
                No work assignments match the active filter.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredAssignments.map((task) => (
                  <div
                    key={task.id}
                    className="p-4 rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border shadow-sm space-y-2"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span
                            className={`px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase ${
                              STATUS_BADGE_CLASS[task.status]
                            }`}
                          >
                            {task.status.replace('_', ' ')}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase ${
                              PRIORITY_BADGE_CLASS[task.priority]
                            }`}
                          >
                            {task.priority}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-surface-elev2 dark:bg-darkSurface-elev2 text-[10px] font-mono text-surface-muted">
                            {task.taskType}
                          </span>
                        </div>
                        <h3 className="font-bold text-sm text-surface-text dark:text-darkSurface-text">
                          {task.title}
                        </h3>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {task.targetPaperId && onOpenPaperInTestingCentre && (
                          <button
                            type="button"
                            onClick={() => onOpenPaperInTestingCentre(task.targetPaperId!)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-500 text-[11px] font-bold"
                          >
                            <span>Open Paper</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        )}
                        {task.status !== 'COMPLETED' && task.status !== 'CANCELLED' && (
                          <button
                            type="button"
                            onClick={() => handleUpdateAssignmentStatus(task.id, 'CANCELLED')}
                            className="px-2.5 py-1 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-500 text-[11px] font-bold"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>

                    {task.description && (
                      <p className="text-xs text-surface-muted dark:text-darkSurface-muted">
                        {task.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-surface-muted dark:text-darkSurface-muted pt-1">
                      <span>
                        Assignee:{' '}
                        <strong className="text-surface-text dark:text-darkSurface-text">
                          {task.assigneeName || task.assigneeEmail || task.assigneeUserId}
                        </strong>
                      </span>
                      {task.targetPaperId && (
                        <span className="font-mono">Paper: {task.targetPaperId}</span>
                      )}
                      {task.targetQuestionId && (
                        <span className="font-mono">Question: {task.targetQuestionId}</span>
                      )}
                      {task.dueAt && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Due {new Date(task.dueAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Tab 3: Super Admin Role & Assignment Audit Trail ──────────── */}
      {activeTab === 'audit' && (
        <div className="rounded-2xl bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border shadow-sm divide-y divide-surface-border dark:divide-darkSurface-border">
          {auditLogs.length === 0 ? (
            <div className="p-10 text-center text-xs text-surface-muted dark:text-darkSurface-muted">
              No role or work assignment audit events recorded yet.
            </div>
          ) : (
            auditLogs.map((log) => (
              <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-500 font-bold text-[10px]">
                      {log.action}
                    </span>
                    <span className="font-bold text-surface-text dark:text-darkSurface-text">
                      {log.staffUserName}
                    </span>
                    <span className="font-mono text-[11px] text-surface-muted">
                      Target: {log.targetType} ({log.targetId})
                    </span>
                  </div>
                  <p className="text-surface-muted dark:text-darkSurface-muted">{log.reason}</p>
                </div>
                <span className="text-[11px] text-surface-muted shrink-0">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── Add / Edit Staff Modal ────────────────────────────────────── */}
      {showAddStaffModal && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="add-staff-modal"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddStaffModal(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-black text-base text-surface-text dark:text-darkSurface-text flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-amber-500" />
                <span>
                  {editingMemberId ? 'Update Staff Role & Permissions' : 'Add Staff Member'}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setShowAddStaffModal(false)}
                className="p-1.5 rounded-lg hover:bg-surface-elev2 dark:hover:bg-darkSurface-elev2"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!editingMemberId && (
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-surface-elev2 dark:bg-darkSurface-elev2">
                <button
                  type="button"
                  onClick={() => setProvisionMode('existing')}
                  data-testid="provision-mode-existing-btn"
                  className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    provisionMode === 'existing'
                      ? 'bg-amber-500 text-white shadow-sm'
                      : 'text-surface-muted hover:text-surface-text'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Existing User (RPC)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setProvisionMode('new_account')}
                  data-testid="provision-mode-new-btn"
                  className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    provisionMode === 'new_account'
                      ? 'bg-brand-primary text-white shadow-sm'
                      : 'text-surface-muted hover:text-surface-text'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>New Email + Password</span>
                </button>
              </div>
            )}

            {modalError && (
              <div
                data-testid="add-staff-modal-error"
                className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-300 text-xs"
              >
                {modalError}
              </div>
            )}

            <form onSubmit={handleSaveStaffMember} className="space-y-3">
              {provisionMode === 'new_account' && !editingMemberId ? (
                <>
                  <div>
                    <label className="block text-[11px] font-bold text-surface-muted mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={staffFullNameInput}
                      onChange={(e) => setStaffFullNameInput(e.target.value)}
                      placeholder="e.g. Priya Nair"
                      required
                      className="w-full px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs text-surface-text dark:text-darkSurface-text"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-surface-muted mb-1">
                      Staff Email *
                    </label>
                    <input
                      type="email"
                      data-testid="staff-email-input"
                      value={staffEmailInput}
                      onChange={(e) => setStaffEmailInput(e.target.value)}
                      placeholder="staff@mock.ai"
                      required
                      className="w-full px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs text-surface-text dark:text-darkSurface-text"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-surface-muted mb-1">
                      Initial Password (min 8 chars) *
                    </label>
                    <input
                      type="password"
                      data-testid="staff-password-input"
                      value={staffPasswordInput}
                      onChange={(e) => setStaffPasswordInput(e.target.value)}
                      minLength={8}
                      required
                      placeholder="Temporary strong password"
                      className="w-full px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs text-surface-text dark:text-darkSurface-text"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-[11px] font-bold text-surface-muted mb-1">
                      Registered Account Email {editingMemberId ? '' : '(or enter UID below)'}
                    </label>
                    <input
                      type="email"
                      data-testid="staff-email-input"
                      value={staffEmailInput}
                      onChange={(e) => setStaffEmailInput(e.target.value)}
                      disabled={Boolean(editingMemberId)}
                      placeholder="user@example.com"
                      className="w-full px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs text-surface-text dark:text-darkSurface-text disabled:opacity-60"
                    />
                  </div>
                  {!editingMemberId && (
                    <div>
                      <label className="block text-[11px] font-bold text-surface-muted mb-1">
                        Or User UID (Optional)
                      </label>
                      <input
                        type="text"
                        value={staffUidInput}
                        onChange={(e) => setStaffUidInput(e.target.value)}
                        placeholder="Supabase Auth UUID"
                        className="w-full px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs font-mono text-surface-text dark:text-darkSurface-text"
                      />
                    </div>
                  )}
                </>
              )}

              <div>
                <label className="block text-[11px] font-bold text-surface-muted mb-1">
                  Staff Role *
                </label>
                <select
                  data-testid="staff-role-select"
                  value={staffRoleInput}
                  onChange={(e) => setStaffRoleInput(e.target.value as StaffRole)}
                  className="w-full px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs font-semibold text-surface-text dark:text-darkSurface-text"
                >
                  {ASSIGNABLE_STAFF_ROLES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label} ({r.value})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-surface-muted mb-1.5">
                  Granular Permissions
                </label>
                <div className="space-y-1.5">
                  {STAFF_PERMISSION_OPTIONS.map((perm) => {
                    const checked = staffPermsInput.includes(perm.key);
                    return (
                      <label
                        key={perm.key}
                        className="flex items-start gap-2.5 p-2 rounded-xl border border-surface-border dark:border-darkSurface-border hover:bg-surface-elev2/60 dark:hover:bg-darkSurface-elev2/60 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePermission(perm.key)}
                          className="mt-0.5 rounded border-surface-border text-amber-500"
                        />
                        <div>
                          <div className="text-xs font-bold text-surface-text dark:text-darkSurface-text">
                            {perm.label}
                          </div>
                          <div className="text-[10px] text-surface-muted dark:text-darkSurface-muted">
                            {perm.description}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-surface-muted mb-1">
                  Audit Note / Reason
                </label>
                <input
                  type="text"
                  value={staffReasonInput}
                  onChange={(e) => setStaffReasonInput(e.target.value)}
                  placeholder="e.g. Onboarding GATE Civil content reviewer"
                  className="w-full px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs text-surface-text dark:text-darkSurface-text"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddStaffModal(false)}
                  className="px-4 py-2 rounded-xl bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs font-bold text-surface-text dark:text-darkSurface-text"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  data-testid="save-staff-member-btn"
                  disabled={isSavingStaff}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-bold shadow-md disabled:opacity-50"
                >
                  {isSavingStaff
                    ? 'Saving...'
                    : editingMemberId
                    ? 'Update Staff Member'
                    : provisionMode === 'new_account'
                    ? 'Create Staff Account'
                    : 'Grant Staff Access'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Revoke Staff Confirmation Modal ───────────────────────────── */}
      {revokeTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRevokeTarget(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        >
          <form
            onSubmit={handleConfirmRevoke}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-bold text-base text-red-500 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              <span>Revoke Staff Access</span>
            </h3>
            <p className="text-xs text-surface-muted dark:text-darkSurface-muted">
              Remove staff privileges for{' '}
              <strong className="text-surface-text dark:text-darkSurface-text">
                {revokeTarget.fullName} ({revokeTarget.email})
              </strong>
              ? Their Auth account stays intact as a regular user, and this change is audit logged.
            </p>
            <input
              type="text"
              value={revokeReason}
              onChange={(e) => setRevokeReason(e.target.value)}
              placeholder="Audit reason (e.g. Role completed / team change)"
              className="w-full px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs text-surface-text dark:text-darkSurface-text"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRevokeTarget(null)}
                className="px-4 py-2 rounded-xl bg-surface-elev2 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isRevoking}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-50"
              >
                {isRevoking ? 'Revoking...' : 'Confirm Revoke'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── User Community Restriction Modal ──────────────────────────── */}
      {restrictTarget && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRestrictTarget(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSaveUserRestriction}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-bold text-base text-surface-text dark:text-darkSurface-text flex items-center gap-2">
              <UserX className="w-5 h-5 text-red-500" />
              <span>Manage User Community Status</span>
            </h3>
            <p className="text-xs text-surface-muted dark:text-darkSurface-muted">
              User: <strong>{restrictTarget.fullName}</strong> ({restrictTarget.email})
            </p>
            <div>
              <label className="block text-[11px] font-bold text-surface-muted mb-1">
                Community Access Status
              </label>
              <select
                value={restrictStatusInput}
                onChange={(e) => setRestrictStatusInput(e.target.value as CommunityUserRestrictionStatus)}
                className="w-full px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs font-semibold text-surface-text dark:text-darkSurface-text"
              >
                <option value="ACTIVE">Active (Restore Full Community Access)</option>
                <option value="POSTING_RESTRICTED">Posting Restricted (Read-Only)</option>
                <option value="SUSPENDED">Suspended (Temporary Ban)</option>
                <option value="BANNED">Banned (Permanent Ban)</option>
              </select>
            </div>
            {restrictStatusInput !== 'ACTIVE' && (
              <div>
                <label className="block text-[11px] font-bold text-surface-muted mb-1">
                  Duration in Hours (0 = Permanent)
                </label>
                <input
                  type="number"
                  min={0}
                  value={restrictHoursInput}
                  onChange={(e) => setRestrictHoursInput(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs text-surface-text dark:text-darkSurface-text"
                />
              </div>
            )}
            <div>
              <label className="block text-[11px] font-bold text-surface-muted mb-1">
                Audit Reason *
              </label>
              <input
                type="text"
                required
                value={restrictReasonInput}
                onChange={(e) => setRestrictReasonInput(e.target.value)}
                placeholder="Reason for community restriction or restoration..."
                className="w-full px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs text-surface-text dark:text-darkSurface-text"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRestrictTarget(null)}
                className="px-4 py-2 rounded-xl bg-surface-elev2 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingRestriction}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-50"
              >
                {isSavingRestriction ? 'Saving...' : 'Save Status'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Change Staff Password Modal ───────────────────────────────── */}
      {passwordTarget && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="change-staff-password-modal"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPasswordTarget(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSaveStaffPassword}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-darkSurface-elev1 border border-surface-border dark:border-darkSurface-border rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-surface-text dark:text-darkSurface-text flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-indigo-500" />
                <span>Change Staff Password</span>
              </h3>
              <button
                type="button"
                onClick={() => setPasswordTarget(null)}
                className="p-1.5 rounded-lg hover:bg-surface-elev2 dark:hover:bg-darkSurface-elev2"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs space-y-0.5">
              <div className="font-bold text-surface-text dark:text-darkSurface-text">
                {passwordTarget.fullName} ({passwordTarget.role})
              </div>
              <div className="text-surface-muted dark:text-darkSurface-muted">
                {passwordTarget.email}
              </div>
              <div className="font-mono text-[10px] text-surface-muted/80">
                {passwordTarget.userId}
              </div>
            </div>

            {passwordModalError && (
              <div
                data-testid="change-password-modal-error"
                className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-600 dark:text-red-300"
              >
                {passwordModalError}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-surface-muted mb-1">
                New Password (min 8 chars) *
              </label>
              <input
                type="password"
                data-testid="new-staff-password-input"
                value={newPasswordInput}
                onChange={(e) => setNewPasswordInput(e.target.value)}
                minLength={8}
                required
                placeholder="Enter strong password"
                className="w-full px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs text-surface-text dark:text-darkSurface-text"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-surface-muted mb-1">
                Confirm New Password *
              </label>
              <input
                type="password"
                data-testid="confirm-staff-password-input"
                value={confirmPasswordInput}
                onChange={(e) => setConfirmPasswordInput(e.target.value)}
                minLength={8}
                required
                placeholder="Re-enter new password"
                className="w-full px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs text-surface-text dark:text-darkSurface-text"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-surface-muted mb-1">
                Audit Note (Optional)
              </label>
              <input
                type="text"
                value={passwordReasonInput}
                onChange={(e) => setPasswordReasonInput(e.target.value)}
                placeholder="e.g. Scheduled rotation or forgotten staff password"
                className="w-full px-3 py-2 rounded-xl border border-surface-border dark:border-darkSurface-border bg-surface-elev2 dark:bg-darkSurface-elev2 text-xs text-surface-text dark:text-darkSurface-text"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-surface-border dark:border-darkSurface-border">
              {passwordTarget.email && (
                <button
                  type="button"
                  data-testid="send-reset-email-btn"
                  disabled={isChangingPassword}
                  onClick={handleSendPasswordResetEmail}
                  className="px-3 py-2 rounded-xl bg-surface-elev2 dark:bg-darkSurface-elev2 hover:bg-surface-elev3 text-[11px] font-bold text-surface-text dark:text-darkSurface-text disabled:opacity-50"
                >
                  Send Recovery Email
                </button>
              )}
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setPasswordTarget(null)}
                  className="px-4 py-2 rounded-xl bg-surface-elev2 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  data-testid="submit-change-password-btn"
                  disabled={isChangingPassword}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-50"
                >
                  {isChangingPassword ? 'Updating...' : 'Set New Password'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      <SuperAdminDeployModal
        isOpen={showDeployModal}
        actorUserId={user.uid}
        onClose={() => setShowDeployModal(false)}
        onDeploySuccess={(summary) => {
          setBannerSuccess(summary);
          loadControlCenterData();
        }}
      />
    </div>
  );
};
