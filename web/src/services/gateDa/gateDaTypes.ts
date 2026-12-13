/**
 * GATE DA Personal Preparation System — Core Types
 * Official 196-topic syllabus, study progression, external resources,
 * notes, practice records, mock test stats, and mistake notebook.
 */

export type StudyStatus =
  | 'NOT_STARTED'
  | 'IN_PROGRESS'
  | 'STUDIED'
  | 'PRACTICED'
  | 'TEST_COMPLETED'
  | 'NEEDS_REVISION'
  | 'MASTERED';

export type ExternalResourceType =
  | 'BOOK'
  | 'YOUTUBE'
  | 'COURSE'
  | 'NOTES'
  | 'OFFICIAL_DOC'
  | 'OTHER';

export interface ExternalResource {
  id: string;
  title: string;
  type: ExternalResourceType;
  urlOrRef: string;
  addedAt: string;
}

export interface PracticeStats {
  attemptsCount: number;
  correctCount: number;
  incorrectCount: number;
  totalTimeSeconds: number;
  lastPracticedAt?: string;
}

export interface MockTestStats {
  testsCount: number;
  bestScore: number;
  latestScore: number;
  totalQuestionsAttempted: number;
  totalQuestionsCorrect: number;
  lastTestedAt?: string;
}

export interface TopicProgressRecord {
  topicId: string;
  subjectId: string;
  studyStatus: StudyStatus;
  externalResources: ExternalResource[];
  personalNotes: string;
  notesUpdatedAt?: string;
  practiceStats: PracticeStats;
  mockTestStats: MockTestStats;
  lastStatusUpdatedAt: string;
}

export interface MistakeNotebookEntry {
  id: string;
  questionId: string;
  topicId: string;
  subjectId: string;
  questionStatementPreview?: string;
  userMistakeNotes: string;
  conceptMisunderstood: string;
  addedAt: string;
  resolved: boolean;
  resolvedAt?: string;
  attemptsAfterMistake: number;
}

export interface GateDaPreparationState {
  version: string;
  lastUpdated: string;
  topicProgress: Record<string, TopicProgressRecord>;
  mistakeNotebook: MistakeNotebookEntry[];
  bookmarkedQuestionIds: string[];
  lastStudiedTopicId?: string;
  lastPracticedTopicId?: string;
  lastTestedTopicId?: string;
}

export interface SubjectProgressSummary {
  subjectId: string;
  subjectName: string;
  sectionId: string;
  totalTopics: number;
  populatedTopics: number;
  emptyTopics: number;
  studiedTopics: number;
  practicedTopics: number;
  testedTopics: number;
  needsRevisionTopics: number;
  masteredTopics: number;
  completionPercentage: number;
  accuracyPercentage: number;
}

export interface OverallPrepMetrics {
  totalTopics: number;
  populatedTopics: number;
  emptyTopics: number;
  totalAuthenticQuestions: number;
  eligibleQuestions: number;
  quarantinedQuestions: number;
  studiedCount: number;
  practicedCount: number;
  testedCount: number;
  needsRevisionCount: number;
  masteredCount: number;
  totalMistakesCount: number;
  unresolvedMistakesCount: number;
  bookmarksCount: number;
  overallCompletionPct: number;
  overallAccuracyPct: number;
}

export interface TopicDetailMetadata {
  sno: number;
  id: string;
  name: string;
  canonicalName: string;
  canonicalConceptId: string;
  sectionId: string;
  sectionName: string;
  subjectId: string;
  subjectName: string;
  subSection: string;
  keywords: string[];
  aliases: string[];
  questionCount: number;
  verifiedCount: number;
  provisionalCount: number;
  isPopulated: boolean;
}
