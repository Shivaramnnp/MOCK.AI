/**
 * MOCK.AI — Staff Paper Testing Centre Contracts & Types
 * Stage 1: Staff Testing, Anomaly Logging, and Defect Reporting
 */

export type StaffQuestionVerdict = 'PASS' | 'WRONG' | 'NEEDS_REVIEW';

export type StaffDefectCategory =
  | 'INCORRECT_OR_INCOMPLETE_QUESTION'
  | 'MISSING_OR_INCORRECT_OPTION'
  | 'INCORRECT_ANSWER_KEY'
  | 'INCORRECT_EXPLANATION'
  | 'MATHEMATICAL_OR_FORMULA_ERROR'
  | 'CORRUPTED_LANGUAGE_OR_TEXT'
  | 'MISSING_OR_INCORRECT_IMAGE_DIAGRAM'
  | 'DUPLICATE_QUESTION'
  | 'SOURCE_MISMATCH'
  | 'RENDERING_OR_NAVIGATION_PROBLEM'
  | 'OTHER';

export const STAFF_DEFECT_CATEGORY_LABELS: Record<StaffDefectCategory, string> = {
  INCORRECT_OR_INCOMPLETE_QUESTION: 'Incorrect or incomplete question',
  MISSING_OR_INCORRECT_OPTION: 'Missing or incorrect option',
  INCORRECT_ANSWER_KEY: 'Incorrect answer key',
  INCORRECT_EXPLANATION: 'Incorrect explanation',
  MATHEMATICAL_OR_FORMULA_ERROR: 'Mathematical or formula error',
  CORRUPTED_LANGUAGE_OR_TEXT: 'Corrupted language or text',
  MISSING_OR_INCORRECT_IMAGE_DIAGRAM: 'Missing or incorrect image/diagram',
  DUPLICATE_QUESTION: 'Duplicate question',
  SOURCE_MISMATCH: 'Source mismatch',
  RENDERING_OR_NAVIGATION_PROBLEM: 'Rendering/navigation problem',
  OTHER: 'Other',
};

export type StaffDefectStatus =
  | 'reported'
  | 'queued_for_repair'
  | 'repair_in_progress'
  | 'fix_prepared'
  | 'validation_failed'
  | 'ready_for_staff_review'
  | 'approved'
  | 'rejected'
  | 'repair_blocked';

export interface StaffQuestionDefect {
  defectId: string;
  paperId: string;
  questionId: string;
  questionNumber: number;
  reportingStaffId: string;
  reportingStaffEmail?: string;
  defectCategory: StaffDefectCategory;
  defectDescription: string;
  evidenceReference?: string;
  staffNotes?: string;
  questionSnapshot: any;
  questionFingerprint: string;
  status: StaffDefectStatus;
  repairHistory?: Array<{
    timestamp: string;
    action: string;
    staffId: string;
    notes?: string;
  }>;
  storageBackend?: 'remote_db' | 'local_only';
  isPendingSync?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StaffQuestionReview {
  verdict: StaffQuestionVerdict;
  notes?: string;
  defectId?: string;
  reviewedBy: string;
  reviewedAt: string;
}

export type StaffPaperTestingStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'HAS_DEFECTS';

export interface StaffPaperTestingSession {
  sessionId: string;
  paperId: string;
  paperName: string;
  examId: string;
  staffId: string;
  currentQuestionIndex: number;
  testedQuestionIds: string[];
  questionReviews: Record<string, StaffQuestionReview>;
  totalQuestions: number;
  testedCount: number;
  defectsCount: number;
  status: StaffPaperTestingStatus;
  createdAt: string;
  updatedAt: string;
}

export interface StaffPaperTestingSummary {
  paperId: string;
  paperName: string;
  examId: string;
  examName: string;
  totalQuestions: number;
  testedQuestions: number;
  reportedDefects: number;
  unresolvedDefects: number;
  unclassifiedQuestions?: number;
  status: StaffPaperTestingStatus;
  lastTestedAt?: string;
}

export interface ReportDefectParams {
  paperId: string;
  questionId: string;
  questionNumber: number;
  staffId: string;
  staffEmail?: string;
  defectCategory: StaffDefectCategory;
  defectDescription: string;
  evidenceReference?: string;
  staffNotes?: string;
  questionSnapshot: any;
}

// ── Super Admin Control Center & Work Assignment Contracts ─────────────────

export type WorkAssignmentTaskType =
  | 'PAPER_VERIFICATION'
  | 'TOPIC_CLASSIFICATION'
  | 'MODERATION_TICKET'
  | 'CUSTOM_TASK';

export type WorkAssignmentPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export type WorkAssignmentStatus = 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface StaffDirectoryMember {
  userId: string;
  email: string;
  fullName: string;
  role: 'STAFF' | 'MODERATOR' | 'CONTENT_REVIEWER' | 'SUPPORT' | 'ADMIN' | 'SUPER_ADMIN';
  permissions: string[];
  grantedBy?: string | null;
  createdAt: string;
  updatedAt?: string;
  lastSignInAt?: string | null;
  assignedCount: number;
  inProgressCount: number;
  completedCount: number;
}

export interface StaffWorkAssignment {
  id: string;
  assigneeUserId: string;
  assigneeEmail?: string;
  assigneeName?: string;
  assigneeRole?: string;
  assignedBy: string;
  assignedByName?: string;
  taskType: WorkAssignmentTaskType;
  title: string;
  description?: string | null;
  targetPaperId?: string | null;
  targetQuestionId?: string | null;
  targetExamId?: string | null;
  priority: WorkAssignmentPriority;
  status: WorkAssignmentStatus;
  dueAt?: string | null;
  staffNotes?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type SuperAdminUserFilter =
  | 'ALL'
  | 'STAFF_ONLY'
  | 'NON_STAFF'
  | 'RESTRICTED'
  | 'TEACHER'
  | 'STUDENT'
  | 'LEARNER';

export interface PlatformUserDirectoryEntry {
  userId: string;
  email: string;
  fullName: string;
  phoneNumber?: string;
  accountType: 'TEACHER' | 'STUDENT' | 'LEARNER' | string;
  staffRole?: 'STAFF' | 'MODERATOR' | 'CONTENT_REVIEWER' | 'SUPPORT' | 'ADMIN' | 'SUPER_ADMIN' | null;
  staffPermissions: string[];
  restrictionStatus: 'ACTIVE' | 'POSTING_RESTRICTED' | 'SUSPENDED' | 'BANNED' | string;
  restrictionReason?: string | null;
  emailConfirmed: boolean;
  createdAt: string;
  lastSignInAt?: string | null;
  totalCount?: number;
}
