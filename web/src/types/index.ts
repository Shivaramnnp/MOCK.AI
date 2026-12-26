import type {
  TopicClassificationStatus,
  TopicClassificationSource,
  QuestionTopicMetadata,
} from './canonicalQuestion';

export type {
  TopicClassificationStatus,
  TopicClassificationSource,
  QuestionTopicMetadata,
};

export type VerificationStatus = 'VERIFIED' | 'PARTIAL' | 'UNVERIFIED' | 'FAILED';

export interface Citation {
  pageNumber?: number | null;
  youtubeTimestamp?: string | null;
  sourceExactText: string;
}

export interface Question {
  id?: string;
  questionText: string;
  options: string[]; // exactly 4 items always
  correctAnswerIndex: number; // 0-3, or -1 if not set
  topic?: string | QuestionTopicMetadata;
  topicMetadata?: QuestionTopicMetadata;
  subtopic?: string;
  explanation?: string;
  citation?: Citation;
  verificationStatus?: VerificationStatus;
  trustScore?: number;
  verifiedAt?: number;
}

export type InputSourceType =
  | 'PDF'
  | 'Docx'
  | 'WebUrl'
  | 'YouTube'
  | 'Topic'
  | 'Image'
  | 'Camera'
  | 'Audio'
  | 'Manual'
  | 'Json';

export type UserRole = 'TEACHER' | 'STUDENT' | 'LEARNER';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  role: UserRole;
  createdAt: number;
  displayName?: string;
  avatarUrl?: string;
}

export interface TestHistory {
  id: string;
  title: string;
  category: string;
  questions: Question[];
  createdAt: number;
  lastTakenAt: number | null;
  bestScore: number | null;
  bestScorePercent: number | null;
  bestTotal: number;
  lastTimeSpentSeconds?: number;
  wrongCount?: number;
  isBookmarked?: boolean;
  userAnswers?: Record<number, number>;
}

export interface TestSessionState {
  testId: string;
  title: string;
  category: string;
  questions: Question[];
  currentIndex: number;
  userAnswers: Record<number, number>; // questionIndex -> optionIndex
  bookmarkedIndices: number[];
  isSubmitted: boolean;
  timeRemainingSeconds: number;
  elapsedSeconds: number;
  timerDurationSeconds: number;
  assignmentId?: string;
}

export interface ReviewItem {
  index: number;
  question: Question;
  userAnswerIndex: number | null;
  isCorrect: boolean;
}

export interface DailyInsight {
  title: string;
  summary: string;
  focusArea: string;
  dateStr: string;
}

export interface DailyTask {
  id: string;
  title: string;
  description: string;
  targetCount: number;
  completedCount: number;
  isDone: boolean;
  type: 'PRACTICE' | 'REVISION' | 'STREAK';
}

export interface StudyStreak {
  currentStreak: number;
  bestStreak: number;
  lastStudyDate: string; // YYYY-MM-DD
}

export interface ClassModel {
  classId: string;
  name: string;
  teacherId: string;
  teacherName: string;
  joinCode: string;
  studentIds: string[];
  studentNames: Record<string, string>;
  createdAt: number;
}

export interface SubmissionData {
  status: 'PENDING' | 'SUBMITTED';
  score?: number;
  total?: number;
  scorePercent?: number;
  submittedAt?: number;
  studentName?: string;
}

export interface AssignmentModel {
  assignmentId: string;
  classId: string;
  className: string;
  testTitle: string;
  assignedBy: string;
  assignedByName: string;
  dueDate: number | null;
  assignedAt: number;
  questions: Question[];
  studentSubmissions: Record<string, SubmissionData>; // studentUid -> SubmissionData
}

export interface PublishedExam {
  id: string;
  title: string;
  subject: string;
  description: string;
  creatorId: string;
  creatorName: string;
  price: number; // 0 for free
  rating: number;
  totalSales: number;
  questions: Question[];
  publishedAt: number;
}

export type AppRoute =
  | 'home'
  | 'explore'
  | 'explore_exam'
  | 'topic_practice'
  | 'exam_player'
  | 'exam_results'
  | 'exam_review'
  | 'processing'
  | 'editor'
  | 'test_player'
  | 'results'
  | 'review'
  | 'analytics'
  | 'classroom'
  | 'marketplace'
  | 'community'
  | 'staff'
  | 'super_admin'
  | 'profile'
  | 'settings'
  | 'source_review'
  | 'gate_da_prep';

// ── Competitive Exams & PYP Architecture ──────────────────────────────────────────

export interface MarkingScheme {
  marksPerCorrect: number;
  negativeMarks: number;
  unansweredMarks?: number;
}

export interface ExamPattern {
  durationMinutes: number;
  totalQuestions: number;
  totalMarks: number;
  markingScheme: MarkingScheme;
  sections: string[];
}

export interface SyllabusTopic {
  name: string;
  subtopics?: string[];
}

export interface SyllabusSection {
  title: string;
  description?: string;
  topics: (string | SyllabusTopic)[];
}

export interface ExamSyllabus {
  lastUpdated?: string;
  sourceUrl?: string;
  officialNoticeRef?: string;
  sections: SyllabusSection[];
}

export interface CompetitiveExam {
  id: string;
  name: string;
  fullName: string;
  organization: string;
  category: string;
  description: string;
  status: 'AVAILABLE' | 'COMING_SOON';
  availableYears: number[];
  paperCount: number;
  tier?: string;
  defaultPattern: ExamPattern;
  highlights?: string[];
  syllabus?: ExamSyllabus;
}

export interface ExamSection {
  id: string;
  name: string;
  questionCount: number;
  maxMarks: number;
  startIndex: number;
  endIndex: number;
}

export interface ExamQuestionAsset {
  type: 'image' | 'table' | 'diagram';
  url: string;
  caption?: string;
  width?: number;
  height?: number;
}

export type ContentBlockType =
  | 'text'
  | 'math'
  | 'inline_math'
  | 'relational_algebra'
  | 'code'
  | 'pseudocode'
  | 'table'
  | 'image'
  | 'diagram'
  | 'graph'
  | 'mixed'
  | 'list'
  | 'equation'
  | 'matrix'
  | 'figure'
  | 'chart';

export type BlockConfidence = 'VERIFIED' | 'HIGH_CONFIDENCE' | 'NEEDS_REVIEW' | 'FAILED';

export type DisplayMode =
  | 'TEXT_ONLY'
  | 'IMAGE_ONLY'
  | 'IMAGE_WITH_ACCESSIBILITY_TEXT'
  | 'TEXT_AND_IMAGE';

export interface ContentBlock {
  blockId?: string;
  type: ContentBlockType;
  content?: string;
  latex?: string;
  language?: string;
  headers?: string[];
  rows?: string[][];
  assetUrl?: string;
  altText?: string;
  ocrText?: string;
  caption?: string;
  displayMode?: DisplayMode;
  confidence?: BlockConfidence;
  blocks?: ContentBlock[];
}

export interface ExamQuestionOption {
  id: string; // 'A', 'B', 'C', 'D'
  text?: string;
  imageUrl?: string | null;
  displayMode?: DisplayMode;
  altText?: string;
  ocrText?: string;
  contentBlocks?: ContentBlock[];
  contentTypes?: ContentBlockType[];
}

export interface CompetitiveQuestion {
  id: string;
  questionNumber: number;
  sectionId: string;
  sectionName: string;
  questionText: string;
  contentBlocks?: ContentBlock[];
  contentTypes?: ContentBlockType[];
  confidence?: BlockConfidence;
  questionType?: 'MCQ' | 'MSQ' | 'NAT' | 'DESCRIPTIVE';
  options: string[]; // options list (empty for NAT)
  optionImages?: (string | null)[]; // optional image URLs for visual options
  richOptions?: ExamQuestionOption[];
  correctAnswer: string; // 'A' | 'B' | 'C' | 'D' or multiple like 'A;B' or numeric range representation
  correctAnswerIndex: number; // 0-3 for MCQ (-1 if NAT/MSQ)
  correctAnswerSet?: string[]; // for MSQ: e.g. ['A', 'C']
  correctAnswerSets?: string[][]; // for MSQ with OR alternatives: e.g. [['A', 'D'], ['C', 'D']]
  correctAnswerIndices?: number[]; // for MSQ: e.g. [0, 2]
  answerRange?: { min: number; max: number }; // for NAT: e.g. { min: 0.16, max: 0.17 }
  answerRanges?: { min: number; max: number }[]; // for NAT with OR alternatives
  isMta?: boolean; // Marks To All
  explanation: string;
  topic?: string | QuestionTopicMetadata;
  topicMetadata?: QuestionTopicMetadata;
  subtopic?: string;
  diagramUrl?: string | null;
  diagramUrls?: string[];
  diagramOcrText?: string;
  questionAssets?: ExamQuestionAsset[];
  marks: number;
  negativeMarks: number;
  examId: string;
  year: number;
  date: string;
  shift: string;
  tier: string;
  language: string;
  paperCode?: string;
  discipline?: string;
  wordLimit?: string;
  modelSolution?: string;
  rubrics?: string[];
  verificationStatus?: VerificationStatus | 'REVIEW_REQUIRED';
  isQuarantined?: boolean;
}

/**
 * Quarantined question schema strictly containing presentation data (R1).
 * Strips correctAnswer, correctAnswerIndex, explanations, and solution keys
 * to prevent answer leakage to active exam players, client memory, or network payloads.
 */
export type ExamPresentationQuestion = Omit<
  CompetitiveQuestion,
  | 'correctAnswer'
  | 'correctAnswerIndex'
  | 'correctAnswerSet'
  | 'correctAnswerSets'
  | 'correctAnswerIndices'
  | 'answerRange'
  | 'answerRanges'
  | 'isMta'
  | 'explanation'
  | 'modelSolution'
> & {
  isPresentationOnly?: boolean;
};

export type PaperPublicationStatus =
  | 'DRAFT'
  | 'PROCESSING'
  | 'REVIEW_REQUIRED'
  | 'PARTIALLY_PUBLISHABLE'
  | 'PUBLISHED'
  | 'BLOCKED';

export type ScoreStatus = 'CALCULATED' | 'NOT_CALCULATED' | 'PENDING_ANSWER_KEY';

export interface ExamPaper {
  id: string;
  examId: string;
  examName: string;
  editionYear: number;
  title: string;
  subTitle: string;
  date: string;
  shift: string;
  tier: string;
  paperType?: 'CBE_OBJECTIVE' | 'DESCRIPTIVE';
  paperCode?: string;
  discipline?: string;
  language: string;
  durationMinutes: number;
  totalMarks: number;
  totalQuestions: number;
  isComplete?: boolean;
  markingScheme: MarkingScheme;
  sections: ExamSection[];
  questions: CompetitiveQuestion[];
  /** Whether official answers are available for scoring ('AVAILABLE', 'UNAVAILABLE', 'PARTIAL') */
  answerKeyStatus?: 'AVAILABLE' | 'UNAVAILABLE' | 'PARTIAL';
  /** Whether this paper is configured for authoritative scoring */
  isScored?: boolean;
  /** Lifecycle publication status of paper */
  publicationStatus?: PaperPublicationStatus;
  /** Version of active answer key attached (e.g. 'v1_provisional', 'v2_final') */
  answerKeyVersion?: string;
  /** Version of scoring configuration applied */
  scoringConfigVersion?: string;
  /** Testing mode for simulation vs practice (strictly two official product modes) */
  testingMode?: 'FULL_LENGTH' | 'TOPIC_PRACTICE';
  /** Whether the test has no countdown timer */
  isUntimed?: boolean;
  /** Identifies generated topic practice papers */
  isTopicPractice?: boolean;
  /** Whether this practice paper explicitly opted into provisional (rule-based) questions */
  isProvisionalPractice?: boolean;
  /** Topics selected for this test */
  selectedTopics?: string[];
  /** Subject selected for this test */
  selectedSubject?: string;
}

/**
 * Quarantined paper schema for active test sessions (R1).
 * Questions contain only presentation data.
 */
export interface ExamPresentationPaper extends Omit<ExamPaper, 'questions'> {
  questions: ExamPresentationQuestion[];
  isPresentationOnly: true;
}

/**
 * Discrete item in an isolated solution manifest used for post-test evaluation.
 */
export interface ExamSolutionItem {
  questionId: string;
  questionNumber: number;
  questionType?: 'MCQ' | 'MSQ' | 'NAT' | 'DESCRIPTIVE';
  correctAnswer: string;
  correctAnswerIndex: number;
  correctAnswerSet?: string[];
  correctAnswerSets?: string[][];
  correctAnswerIndices?: number[];
  answerRange?: { min: number; max: number };
  answerRanges?: { min: number; max: number }[];
  isMta?: boolean;
  explanation?: string;
  modelSolution?: string;
}

/**
 * Isolated solution manifest kept quarantined from active test clients (R1).
 */
export interface ExamSolutionManifest {
  paperId: string;
  examId: string;
  editionYear: number;
  answerKeyVersion?: string;
  solutions: ExamSolutionItem[];
}

export type QuestionAttemptStatus =
  | 'NOT_VISITED'
  | 'NOT_ANSWERED'
  | 'ANSWERED'
  | 'MARKED_FOR_REVIEW'
  | 'ANSWERED_AND_MARKED_FOR_REVIEW';

export interface SectionResultSummary {
  sectionId: string;
  sectionName: string;
  totalQuestions: number;
  maxMarks: number;
  attempted: number;
  correct: number;
  wrong: number;
  skipped: number;
  score: number;
  accuracy: number; // percentage
  timeSpentSeconds: number;
}

export interface TopicResultSummary {
  topicId: string;
  topicName: string;
  totalQuestions: number;
  maxMarks: number;
  attempted: number;
  correct: number;
  wrong: number;
  skipped: number;
  score: number;
  accuracy: number; // percentage
}

export interface DifficultyResultSummary {
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  totalQuestions: number;
  attempted: number;
  correct: number;
  wrong: number;
  score: number;
  accuracy: number; // percentage
}

export interface ExamResultSummary {
  sessionId: string;
  paperId: string;
  examId: string;
  paperTitle: string;
  totalQuestions: number;
  maxMarks: number;
  totalScore: number | null;
  percentage: number | null;
  accuracy: number | null;
  correctCount: number | null;
  wrongCount: number | null;
  attemptedCount?: number;
  unansweredCount: number;
  timeSpentSeconds: number;
  submittedAt: number;
  sectionResults: Record<string, SectionResultSummary>;
  /** Topic-wise breakdown for active test evaluation */
  topicResults?: Record<string, TopicResultSummary>;
  /** Difficulty-wise breakdown (1-mark vs 2-mark in GATE) */
  difficultyResults?: Record<string, DifficultyResultSummary>;
  /** Indicates whether score calculation was possible (false if paper has no answer key) */
  isScoreCalculated?: boolean;
  /** Formal semantic status of score calculation */
  scoreStatus?: ScoreStatus;
  /** Status of answer key used for evaluation */
  answerKeyStatus?: 'AVAILABLE' | 'UNAVAILABLE' | 'PARTIAL';
  /** Version of answer key used to produce this result snapshot */
  answerKeyVersion?: string;
  /** Version of scoring configuration used to produce this result snapshot */
  scoringConfigVersion?: string;
  /** Authoritative server evaluation indicators */
  isAuthoritative?: boolean;
  evaluationRunId?: string;
  attempted?: number;
  correct?: number;
  incorrect?: number;
  unanswered?: number;
  totalRawScore?: number | null;
  totalNormalizedScore?: number | null;
  itemScores?: Record<
    string,
    {
      isCorrect: boolean;
      marksAwarded: number;
      penaltyDeducted: number;
      netScore: number;
    }
  >;
}

export type ExamSessionStatus =
  | 'IN_PROGRESS'
  | 'PAUSED'
  | 'SUBMITTED'
  | 'COMPLETED'
  | 'EXPIRED'
  | 'ABANDONED';

export interface ExamTestSession {
  sessionId: string;
  paperId: string;
  examId: string;
  paperTitle: string;
  editionYear?: number;
  tier?: string;
  shift?: string;
  examDate?: string;
  userId: string;
  startedAt: number;
  lastSavedAt: number;
  expiresAt: number;
  completedAt: number | null;
  status: ExamSessionStatus;
  durationSeconds: number;
  timeRemainingSeconds: number;
  elapsedSeconds: number;
  isUntimed?: boolean;
  /** Sectional timer policy state (SSC CHSL 2026-pattern locked sections) */
  timerMode?: 'standard' | 'scribe_eligible';
  sectionalTimerEnabled?: boolean;
  activeSectionIndex?: number;
  lockedSectionIds?: string[];
  sectionStartedAt?: number;
  sectionExpiresAt?: number;
  sectionDurationSeconds?: number;
  sectionTimeRemainingSeconds?: number;
  userAnswers: Record<number, number>; // questionIndex (0-99) -> optionIndex (0-3)
  userMsqAnswers?: Record<number, number[]>; // questionIndex -> list of selected option indices
  userNatAnswers?: Record<number, string>; // questionIndex -> entered numeric string value
  userDescriptiveAnswers?: Record<number, string>; // questionIndex -> written text for descriptive tests
  questionStatuses: Record<number, QuestionAttemptStatus>; // questionIndex -> QuestionAttemptStatus
  currentQuestionIndex: number;
  currentSectionId: string;
  canonicalAnswers?: Record<string, any>; // canonical questionId -> student answer response
  canonicalQuestionStatuses?: Record<string, QuestionAttemptStatus>; // canonical questionId -> QuestionAttemptStatus
  version: number; // Revision counter for concurrent multi-device sync
  deliveryMode?: 'AUTHORITATIVE' | 'CLIENT';
  result?: ExamResultSummary;
}

// ── Community & Feedback Hub Architecture ──────────────────────────────────────

export type CommunityPostType =
  | 'PAPER_REQUEST'
  | 'QUESTION_REPORT'
  | 'BUG_REPORT'
  | 'FEATURE_REQUEST'
  | 'DISCUSSION';

export type CommunityPostStatus =
  | 'OPEN'
  | 'INVESTIGATING'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'REJECTED'
  | 'DUPLICATE'
  | 'NEEDS_INFORMATION';

export type CommunityPostPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'CRITICAL';

export type QuestionReportCategory =
  | 'incorrect_question'
  | 'incorrect_option'
  | 'incorrect_answer'
  | 'incorrect_key'
  | 'ambiguous_question'
  | 'missing_image'
  | 'wrong_image'
  | 'broken_diagram'
  | 'incorrect_formula'
  | 'formatting_rendering'
  | 'duplicate_question'
  | 'marking_issue'
  | 'missing_content'
  | 'other';

export type BugReportCategory =
  | 'login'
  | 'test_engine'
  | 'question_rendering'
  | 'timer'
  | 'results'
  | 'explore'
  | 'community'
  | 'performance'
  | 'ui'
  | 'other';

export type FeatureRequestCategory =
  | 'new_exams'
  | 'new_features'
  | 'study_tools'
  | 'analytics'
  | 'question_types'
  | 'accessibility'
  | 'other';

export type DiscussionCategory =
  | 'exam_prep'
  | 'doubt_clarification'
  | 'strategy'
  | 'study_resources'
  | 'general';

export interface CommunityPostMetadata {
  // Paper Request metadata
  examId?: string;
  editionYear?: number;
  tier?: string;
  shift?: string;
  examDate?: string;
  sourceUrl?: string;

  // Custom Exam & Year support
  isCustomExam?: boolean;
  customExamName?: string;
  customExamNormalized?: string;
  customExamAuthority?: string;
  isCustomYear?: boolean;
  customYear?: number;
  customStage?: string;
  customSession?: string;
  canonicalExamId?: string; // If mapped to canonical exam later by staff

  // Question Report metadata
  paperId?: string;
  paperTitle?: string;
  questionId?: string;
  questionNumber?: number;
  questionCategory?: QuestionReportCategory;
  reportReason?: string;
  questionReason?: string;
  sessionId?: string;
  examName?: string;
  supportingSource?: string;

  // Bug Report metadata
  bugCategory?: BugReportCategory;
  expectedBehavior?: string;
  actualBehavior?: string;
  diagnostics?: {
    route?: string;
    browser?: string;
    os?: string;
    viewport?: string;
    appVersion?: string;
    sessionId?: string;
    userAgent?: string;
  };

  // Feature Request metadata
  featureCategory?: FeatureRequestCategory;

  // Discussion metadata
  discussionCategory?: DiscussionCategory;

  // General attachment / screenshot
  attachmentUrl?: string;
  attachmentName?: string;
}

export interface CommunityPost {
  id: string;
  type: CommunityPostType;
  title: string;
  description: string;
  authorId: string | null;
  authorName: string;
  authorRole: UserRole | 'STAFF' | 'ADMIN';
  authorAvatarUrl?: string | null;
  status: CommunityPostStatus;
  priority: CommunityPostPriority;
  supportCount: number;
  commentCount: number;
  metadata: CommunityPostMetadata;
  customExamName?: string | null;
  customExamNormalized?: string | null;
  customExamAuthority?: string | null;
  customYear?: number | null;
  customStage?: string | null;
  customSession?: string | null;
  duplicateOfId?: string | null;
  resolutionNotes?: string | null;
  resolvedByName?: string | null;
  resolvedAt?: string | null;
  isPinned: boolean;
  isHidden: boolean;
  isEdited?: boolean;
  editedAt?: string | null;
  isDeleted?: boolean;
  deletedAt?: string | null;
  deletedBy?: string | null;
  createdAt: string; // ISO timestamp
  updatedAt: string;
  hasUserSupported?: boolean; // Client-side augmented
}

export interface CommunityComment {
  id: string;
  postId: string;
  parentCommentId?: string | null;
  authorId: string | null;
  authorName: string;
  authorRole: UserRole | 'STAFF' | 'ADMIN';
  isOfficialResponse: boolean;
  content: string;
  isHidden: boolean;
  createdAt: string;
  updatedAt: string;
  replies?: CommunityComment[]; // Client-side nested
}

export interface CommunityReport {
  id: string;
  targetType: 'POST' | 'COMMENT';
  targetId: string;
  reporterId?: string | null;
  reason: 'SPAM' | 'ABUSE' | 'INAPPROPRIATE' | 'SCAM' | 'INCORRECT' | 'OTHER';
  details?: string;
  status: 'PENDING' | 'REVIEWED' | 'DISMISSED' | 'ACTIONED';
  createdAt: string;
}

// ── Staff Moderation & Operations System ───────────────────────────────────

export type StaffRole =
  | 'STAFF'
  | 'MODERATOR'
  | 'CONTENT_REVIEWER'
  | 'SUPPORT'
  | 'ADMIN'
  | 'SUPER_ADMIN';

export interface StaffAuthStatus {
  isStaff: boolean;
  role: StaffRole | null;
  permissions: string[];
}

export type CommunityUserRestrictionStatus =
  | 'ACTIVE'
  | 'POSTING_RESTRICTED'
  | 'SUSPENDED'
  | 'BANNED';

export interface CommunityUserRestriction {
  id: string;
  userId: string;
  status: CommunityUserRestrictionStatus;
  reason: string;
  restrictedBy?: string;
  expiresAt?: string | null;
  createdAt: string;
}

export interface UserRestrictionCheckResult {
  restricted: boolean;
  status?: CommunityUserRestrictionStatus;
  reason?: string;
  expiresAt?: string | null;
}

export interface StaffNote {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  note: string;
  createdAt: string;
}

export interface CommunityAuditLog {
  id: string;
  staffUserId?: string | null;
  staffUserName: string;
  action: string;
  targetType: 'POST' | 'COMMENT' | 'USER' | 'REPORT' | 'ROLE' | 'WORK_ASSIGNMENT';
  targetId: string;
  previousState?: Record<string, any> | null;
  newState?: Record<string, any> | null;
  reason: string;
  createdAt: string;
}

export interface StaffQueueFilter {
  type?: 'ALL' | CommunityPostType | 'REPORT';
  status?: 'ALL' | CommunityPostStatus;
  searchQuery?: string;
  dateRange?: 'all' | 'today' | 'week' | 'month';
}

export type NotificationType =
  | 'POST_STATUS_CHANGED'
  | 'POST_RESOLVED'
  | 'POST_REOPENED'
  | 'POST_COMMENTED'
  | 'POST_REPLY'
  | 'POST_PINNED'
  | 'POST_UPDATED_BY_STAFF'
  | 'SYSTEM_ANNOUNCEMENT'
  | 'STATUS_UPDATE';

export interface NotificationMetadata {
  postId?: string;
  postType?: string;
  postTitle?: string;
  oldStatus?: CommunityPostStatus | string;
  newStatus?: CommunityPostStatus | string;
  actorType?: 'STAFF' | 'USER' | 'SYSTEM';
  actorId?: string;
  actorName?: string;
  resolutionNotes?: string;
  [key: string]: any;
}

export interface CommunityNotification {
  id: string;
  recipientUserId: string;
  userId: string; // alias
  postId: string;
  type: NotificationType;
  title: string;
  body: string;
  message?: string; // alias for backwards compatibility
  entityType?: 'community_post' | 'system';
  entityId?: string;
  metadata?: NotificationMetadata;
  oldStatus?: CommunityPostStatus;
  newStatus?: CommunityPostStatus;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}
export * from './staffTesting';
