/**
 * GATE DA Personal Preparation System — Progress Store
 * Centralized store managing:
 * - 196 official syllabus topics across 8 official subjects
 * - Topic-level study status (NOT_STARTED, IN_PROGRESS, STUDIED, PRACTICED, TEST_COMPLETED, NEEDS_REVISION, MASTERED)
 * - External learning resources (Books, YouTube, Courses, Notes)
 * - Personal Markdown study notes per topic
 * - Practice statistics and Mock test statistics
 * - Mistake Notebook with concept tracking and resolution
 * - Question bookmarks
 * - Subject and overall readiness analytics
 */

import gateDa196Json from '../../data/topics/gate-da-196.json';
import gateDaRegistryJson from '../../data/topics/gate-da-mapping-registry.json';
import {
  StudyStatus,
  ExternalResource,
  TopicProgressRecord,
  MistakeNotebookEntry,
  GateDaPreparationState,
  SubjectProgressSummary,
  OverallPrepMetrics,
  TopicDetailMetadata,
} from './gateDaTypes';

export const SECTION_TO_SUBJECT_MAP: Record<
  string,
  { subjectId: string; subjectName: string }
> = {
  gate_da_sec_1: {
    subjectId: 'probability_and_statistics',
    subjectName: 'Probability and Statistics',
  },
  gate_da_sec_2: {
    subjectId: 'linear_algebra',
    subjectName: 'Linear Algebra',
  },
  gate_da_sec_3: {
    subjectId: 'calculus_and_optimization',
    subjectName: 'Calculus and Optimization',
  },
  gate_da_sec_4: {
    subjectId: 'programming_data_structures_and_algorithms',
    subjectName: 'Programming, Data Structures and Algorithms',
  },
  gate_da_sec_5: {
    subjectId: 'database_management_and_warehousing',
    subjectName: 'Database Management and Warehousing',
  },
  gate_da_sec_6: {
    subjectId: 'machine_learning',
    subjectName: 'Machine Learning',
  },
  gate_da_sec_7: {
    subjectId: 'artificial_intelligence',
    subjectName: 'Artificial Intelligence',
  },
  gate_da_sec_8: {
    subjectId: 'general_aptitude',
    subjectName: 'General Aptitude',
  },
};

export const OFFICIAL_SUBJECTS = [
  { id: 'probability_and_statistics', name: 'Probability and Statistics', sectionId: 'gate_da_sec_1' },
  { id: 'linear_algebra', name: 'Linear Algebra', sectionId: 'gate_da_sec_2' },
  { id: 'calculus_and_optimization', name: 'Calculus and Optimization', sectionId: 'gate_da_sec_3' },
  { id: 'programming_data_structures_and_algorithms', name: 'Programming, Data Structures and Algorithms', sectionId: 'gate_da_sec_4' },
  { id: 'database_management_and_warehousing', name: 'Database Management and Warehousing', sectionId: 'gate_da_sec_5' },
  { id: 'machine_learning', name: 'Machine Learning', sectionId: 'gate_da_sec_6' },
  { id: 'artificial_intelligence', name: 'Artificial Intelligence', sectionId: 'gate_da_sec_7' },
  { id: 'general_aptitude', name: 'General Aptitude', sectionId: 'gate_da_sec_8' },
];

// Pre-compute topic population and question mappings from registry
const TOPIC_QUESTIONS_MAP = new Map<string, string[]>();
const QUARANTINED_QUESTIONS = new Set<string>();

const TOTAL_AUTHENTIC_QUESTIONS =
  gateDaRegistryJson && Array.isArray((gateDaRegistryJson as any).mappings)
    ? (gateDaRegistryJson as any).mappings.length
    : 195;
const ELIGIBLE_QUESTIONS_COUNT =
  gateDaRegistryJson && Array.isArray((gateDaRegistryJson as any).mappings)
    ? (gateDaRegistryJson as any).mappings.filter(
        (m: any) => m.reviewStatus === 'ACCEPTED_PROVISIONAL'
      ).length
    : 194;

if (gateDaRegistryJson && Array.isArray((gateDaRegistryJson as any).mappings)) {
  for (const m of (gateDaRegistryJson as any).mappings) {
    if (m.reviewStatus === 'REVIEW_REQUIRED' || m.reviewDecision === 'AMBIGUOUS') {
      QUARANTINED_QUESTIONS.add(m.questionId);
      continue;
    }
    const topicId = m.proposedLeafTopicId;
    if (topicId) {
      const existing = TOPIC_QUESTIONS_MAP.get(topicId) || [];
      existing.push(m.questionId);
      TOPIC_QUESTIONS_MAP.set(topicId, existing);
    }
  }
}

// Build canonical metadata for all 196 topics
const CANONICAL_TOPICS_METADATA: TopicDetailMetadata[] = (gateDa196Json.topics as any[]).map((t) => {
  const secMeta = SECTION_TO_SUBJECT_MAP[t.sectionId] || {
    subjectId: 'general_aptitude',
    subjectName: 'General Aptitude',
  };
  const questions = TOPIC_QUESTIONS_MAP.get(t.id) || [];
  return {
    sno: t.sno,
    id: t.id,
    name: t.name,
    canonicalName: t.canonicalName,
    canonicalConceptId: t.canonicalConceptId,
    sectionId: t.sectionId,
    sectionName: t.sectionName,
    subjectId: secMeta.subjectId,
    subjectName: secMeta.subjectName,
    subSection: t.subSection || '',
    keywords: t.keywords || [],
    aliases: t.aliases || [],
    questionCount: questions.length,
    verifiedCount: 0, // Staff-verified strictly preserved at 0 for GATE DA fine topics
    provisionalCount: questions.length,
    isPopulated: questions.length > 0,
  };
});

const TOPICS_BY_ID = new Map<string, TopicDetailMetadata>();
for (const tm of CANONICAL_TOPICS_METADATA) {
  TOPICS_BY_ID.set(tm.id, tm);
}

const STORAGE_PREFIX = 'mockai_gate_da_prep_v1_';

export class GateDaPreparationStore {
  private static instance: GateDaPreparationStore;
  private currentUserId = 'default';
  private state: GateDaPreparationState;
  private listeners: Set<() => void> = new Set();

  private constructor() {
    this.state = this.loadState();
  }

  public static getInstance(): GateDaPreparationStore {
    if (!GateDaPreparationStore.instance) {
      GateDaPreparationStore.instance = new GateDaPreparationStore();
    }
    return GateDaPreparationStore.instance;
  }

  public setUserId(userId?: string): void {
    const nextUser = userId || 'default';
    if (this.currentUserId !== nextUser) {
      this.currentUserId = nextUser;
      this.state = this.loadState();
      this.notify();
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch (err) {
        console.error('Error in GateDaPreparationStore listener:', err);
      }
    });
  }

  private getStorageKey(): string {
    return `${STORAGE_PREFIX}${this.currentUserId}`;
  }

  private getDefaultState(): GateDaPreparationState {
    const topicProgress: Record<string, TopicProgressRecord> = {};
    const now = new Date().toISOString();

    for (const t of CANONICAL_TOPICS_METADATA) {
      topicProgress[t.id] = {
        topicId: t.id,
        subjectId: t.subjectId,
        studyStatus: 'NOT_STARTED',
        externalResources: [],
        personalNotes: '',
        practiceStats: {
          attemptsCount: 0,
          correctCount: 0,
          incorrectCount: 0,
          totalTimeSeconds: 0,
        },
        mockTestStats: {
          testsCount: 0,
          bestScore: 0,
          latestScore: 0,
          totalQuestionsAttempted: 0,
          totalQuestionsCorrect: 0,
        },
        lastStatusUpdatedAt: now,
      };
    }

    return {
      version: '1.0.0',
      lastUpdated: now,
      topicProgress,
      mistakeNotebook: [],
      bookmarkedQuestionIds: [],
    };
  }

  private sanitizeTopicProgressRecord(
    rawRec: any,
    topicMeta: TopicDetailMetadata,
    defaultRec: TopicProgressRecord
  ): TopicProgressRecord {
    if (!rawRec || typeof rawRec !== 'object') {
      return { ...defaultRec };
    }
    return {
      topicId: topicMeta.id,
      subjectId: rawRec.subjectId || topicMeta.subjectId,
      studyStatus: rawRec.studyStatus || 'NOT_STARTED',
      externalResources: Array.isArray(rawRec.externalResources)
        ? rawRec.externalResources.filter((r: any) => r && r.id && r.title)
        : [],
      personalNotes: typeof rawRec.personalNotes === 'string' ? rawRec.personalNotes : '',
      practiceStats: {
        attemptsCount: typeof rawRec.practiceStats?.attemptsCount === 'number' ? Math.max(0, rawRec.practiceStats.attemptsCount) : 0,
        correctCount: typeof rawRec.practiceStats?.correctCount === 'number' ? Math.max(0, rawRec.practiceStats.correctCount) : 0,
        incorrectCount: typeof rawRec.practiceStats?.incorrectCount === 'number' ? Math.max(0, rawRec.practiceStats.incorrectCount) : 0,
        totalTimeSeconds: typeof rawRec.practiceStats?.totalTimeSeconds === 'number' ? Math.max(0, rawRec.practiceStats.totalTimeSeconds) : 0,
        lastPracticedAt: rawRec.practiceStats?.lastPracticedAt,
      },
      mockTestStats: {
        testsCount: typeof rawRec.mockTestStats?.testsCount === 'number' ? Math.max(0, rawRec.mockTestStats.testsCount) : 0,
        bestScore: typeof rawRec.mockTestStats?.bestScore === 'number' ? rawRec.mockTestStats.bestScore : 0,
        latestScore: typeof rawRec.mockTestStats?.latestScore === 'number' ? rawRec.mockTestStats.latestScore : 0,
        totalQuestionsAttempted: typeof rawRec.mockTestStats?.totalQuestionsAttempted === 'number' ? Math.max(0, rawRec.mockTestStats.totalQuestionsAttempted) : 0,
        totalQuestionsCorrect: typeof rawRec.mockTestStats?.totalQuestionsCorrect === 'number' ? Math.max(0, rawRec.mockTestStats.totalQuestionsCorrect) : 0,
        lastTestedAt: rawRec.mockTestStats?.lastTestedAt,
      },
      lastStatusUpdatedAt: rawRec.lastStatusUpdatedAt || defaultRec.lastStatusUpdatedAt,
      notesUpdatedAt: rawRec.notesUpdatedAt,
    };
  }

  private loadState(): GateDaPreparationState {
    if (typeof localStorage === 'undefined') {
      return this.getDefaultState();
    }
    try {
      const raw = localStorage.getItem(this.getStorageKey());
      if (!raw) return this.getDefaultState();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !parsed.topicProgress || typeof parsed.topicProgress !== 'object' || Array.isArray(parsed.topicProgress)) {
        return this.getDefaultState();
      }

      // Ensure all 196 topics are present and safely initialized
      const base = this.getDefaultState();
      const sanitizedProgress: Record<string, TopicProgressRecord> = {};
      for (const t of CANONICAL_TOPICS_METADATA) {
        sanitizedProgress[t.id] = this.sanitizeTopicProgressRecord(
          parsed.topicProgress[t.id],
          t,
          base.topicProgress[t.id]
        );
      }

      return {
        version: parsed.version || '1.0.0',
        lastUpdated: parsed.lastUpdated || new Date().toISOString(),
        topicProgress: sanitizedProgress,
        mistakeNotebook: Array.isArray(parsed.mistakeNotebook)
          ? parsed.mistakeNotebook.filter((m: any) => m && m.id && m.questionId)
          : [],
        bookmarkedQuestionIds: Array.isArray(parsed.bookmarkedQuestionIds)
          ? parsed.bookmarkedQuestionIds.filter((b: any) => typeof b === 'string')
          : [],
        lastStudiedTopicId: typeof parsed.lastStudiedTopicId === 'string' ? parsed.lastStudiedTopicId : undefined,
        lastPracticedTopicId: typeof parsed.lastPracticedTopicId === 'string' ? parsed.lastPracticedTopicId : undefined,
        lastTestedTopicId: typeof parsed.lastTestedTopicId === 'string' ? parsed.lastTestedTopicId : undefined,
      };
    } catch {
      return this.getDefaultState();
    }
  }

  private persist(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      this.state.lastUpdated = new Date().toISOString();
      localStorage.setItem(this.getStorageKey(), JSON.stringify(this.state));
    } catch (err) {
      console.error('Failed to persist GateDaPreparationState:', err);
    }
    this.notify();
  }

  public getState(): GateDaPreparationState {
    return this.state;
  }

  public getAllTopics(): TopicDetailMetadata[] {
    return CANONICAL_TOPICS_METADATA;
  }

  public getTopicById(topicId: string): TopicDetailMetadata | undefined {
    return TOPICS_BY_ID.get(topicId);
  }

  public getTopicsBySubject(subjectId: string): TopicDetailMetadata[] {
    return CANONICAL_TOPICS_METADATA.filter((t) => t.subjectId === subjectId);
  }

  public getTopicProgress(topicId: string): TopicProgressRecord {
    if (this.state.topicProgress[topicId]) {
      return this.state.topicProgress[topicId];
    }
    const topicMeta = TOPICS_BY_ID.get(topicId);
    const rec: TopicProgressRecord = {
      topicId,
      subjectId: topicMeta ? topicMeta.subjectId : 'general_aptitude',
      studyStatus: 'NOT_STARTED',
      externalResources: [],
      personalNotes: '',
      practiceStats: {
        attemptsCount: 0,
        correctCount: 0,
        incorrectCount: 0,
        totalTimeSeconds: 0,
      },
      mockTestStats: {
        testsCount: 0,
        bestScore: 0,
        latestScore: 0,
        totalQuestionsAttempted: 0,
        totalQuestionsCorrect: 0,
      },
      lastStatusUpdatedAt: new Date().toISOString(),
    };
    this.state.topicProgress[topicId] = rec;
    return rec;
  }

  public updateStudyStatus(topicId: string, status: StudyStatus): void {
    const rec = this.getTopicProgress(topicId);
    rec.studyStatus = status;
    rec.lastStatusUpdatedAt = new Date().toISOString();
    this.state.lastStudiedTopicId = topicId;
    this.persist();
  }

  public addExternalResource(
    topicId: string,
    res: Omit<ExternalResource, 'id' | 'addedAt'>
  ): ExternalResource {
    const rec = this.getTopicProgress(topicId);
    const newRes: ExternalResource = {
      id: `res_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      title: res.title.trim() || 'Untitled Resource',
      type: res.type,
      urlOrRef: res.urlOrRef.trim(),
      addedAt: new Date().toISOString(),
    };
    rec.externalResources.push(newRes);
    this.persist();
    return newRes;
  }

  public deleteExternalResource(topicId: string, resourceId: string): void {
    const rec = this.getTopicProgress(topicId);
    rec.externalResources = rec.externalResources.filter((r) => r.id !== resourceId);
    this.persist();
  }

  public updatePersonalNotes(topicId: string, notes: string): void {
    const rec = this.getTopicProgress(topicId);
    rec.personalNotes = notes;
    rec.notesUpdatedAt = new Date().toISOString();
    this.persist();
  }

  public recordPracticeAttempt(
    topicId: string,
    isCorrect: boolean,
    timeSeconds: number
  ): void {
    const rec = this.getTopicProgress(topicId);
    rec.practiceStats.attemptsCount += 1;
    if (isCorrect) {
      rec.practiceStats.correctCount += 1;
    } else {
      rec.practiceStats.incorrectCount += 1;
    }
    rec.practiceStats.totalTimeSeconds += Math.max(0, timeSeconds);
    rec.practiceStats.lastPracticedAt = new Date().toISOString();

    // Promote status to PRACTICED if it was NOT_STARTED, IN_PROGRESS, or STUDIED
    if (['NOT_STARTED', 'IN_PROGRESS', 'STUDIED'].includes(rec.studyStatus)) {
      rec.studyStatus = 'PRACTICED';
      rec.lastStatusUpdatedAt = rec.practiceStats.lastPracticedAt;
    }

    this.state.lastPracticedTopicId = topicId;
    this.persist();
  }

  public recordMockTestResult(
    topicId: string,
    score: number,
    questionsAttempted: number,
    questionsCorrect: number
  ): void {
    const rec = this.getTopicProgress(topicId);
    rec.mockTestStats.testsCount += 1;
    rec.mockTestStats.latestScore = score;
    if (score > rec.mockTestStats.bestScore) {
      rec.mockTestStats.bestScore = score;
    }
    rec.mockTestStats.totalQuestionsAttempted += questionsAttempted;
    rec.mockTestStats.totalQuestionsCorrect += questionsCorrect;
    rec.mockTestStats.lastTestedAt = new Date().toISOString();

    // Update studyStatus to TEST_COMPLETED or MASTERED
    const accuracy = questionsAttempted > 0 ? questionsCorrect / questionsAttempted : 0;
    if (accuracy >= 0.85 && score >= 0) {
      rec.studyStatus = 'MASTERED';
    } else if (accuracy < 0.5) {
      rec.studyStatus = 'NEEDS_REVISION';
    } else if (rec.studyStatus !== 'MASTERED') {
      rec.studyStatus = 'TEST_COMPLETED';
    }
    rec.lastStatusUpdatedAt = rec.mockTestStats.lastTestedAt;

    this.state.lastTestedTopicId = topicId;
    this.persist();
  }

  public addMistake(
    entry: Omit<MistakeNotebookEntry, 'id' | 'addedAt' | 'resolved' | 'attemptsAfterMistake'>
  ): MistakeNotebookEntry {
    const newEntry: MistakeNotebookEntry = {
      id: `mistake_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      questionId: entry.questionId,
      topicId: entry.topicId,
      subjectId: entry.subjectId,
      questionStatementPreview: entry.questionStatementPreview || '',
      userMistakeNotes: entry.userMistakeNotes || '',
      conceptMisunderstood: entry.conceptMisunderstood || '',
      addedAt: new Date().toISOString(),
      resolved: false,
      attemptsAfterMistake: 0,
    };

    // Avoid duplicate unresolved entries for the exact same question
    const existingIdx = this.state.mistakeNotebook.findIndex(
      (m) => m.questionId === entry.questionId && !m.resolved
    );
    if (existingIdx >= 0) {
      this.state.mistakeNotebook[existingIdx].userMistakeNotes =
        entry.userMistakeNotes || this.state.mistakeNotebook[existingIdx].userMistakeNotes;
      this.state.mistakeNotebook[existingIdx].conceptMisunderstood =
        entry.conceptMisunderstood || this.state.mistakeNotebook[existingIdx].conceptMisunderstood;
      this.persist();
      return this.state.mistakeNotebook[existingIdx];
    }

    this.state.mistakeNotebook.unshift(newEntry);
    this.persist();
    return newEntry;
  }

  public updateMistakeNotes(id: string, notes: string, concept: string): void {
    const item = this.state.mistakeNotebook.find((m) => m.id === id);
    if (item) {
      item.userMistakeNotes = notes;
      item.conceptMisunderstood = concept;
      this.persist();
    }
  }

  public resolveMistake(id: string, resolved = true): void {
    const item = this.state.mistakeNotebook.find((m) => m.id === id);
    if (item) {
      item.resolved = resolved;
      item.resolvedAt = resolved ? new Date().toISOString() : undefined;
      this.persist();
    }
  }

  public toggleBookmark(questionId: string): boolean {
    const idx = this.state.bookmarkedQuestionIds.indexOf(questionId);
    let bookmarked = false;
    if (idx >= 0) {
      this.state.bookmarkedQuestionIds.splice(idx, 1);
      bookmarked = false;
    } else {
      this.state.bookmarkedQuestionIds.push(questionId);
      bookmarked = true;
    }
    this.persist();
    return bookmarked;
  }

  public isBookmarked(questionId: string): boolean {
    return this.state.bookmarkedQuestionIds.includes(questionId);
  }

  public getMistakes(filter?: {
    topicId?: string;
    subjectId?: string;
    resolved?: boolean;
  }): MistakeNotebookEntry[] {
    return this.state.mistakeNotebook.filter((m) => {
      if (filter?.topicId && m.topicId !== filter.topicId) return false;
      if (filter?.subjectId && m.subjectId !== filter.subjectId) return false;
      if (filter?.resolved !== undefined && m.resolved !== filter.resolved) return false;
      return true;
    });
  }

  public getBookmarkedQuestions(): string[] {
    return [...this.state.bookmarkedQuestionIds];
  }

  public getSubjectSummaries(): SubjectProgressSummary[] {
    return OFFICIAL_SUBJECTS.map((subj) => {
      const topics = this.getTopicsBySubject(subj.id);
      const totalTopics = topics.length;
      let populated = 0;
      let studied = 0;
      let practiced = 0;
      let tested = 0;
      let needsRevision = 0;
      let mastered = 0;
      let totalCorrect = 0;
      let totalAttempts = 0;

      for (const t of topics) {
        if (t.isPopulated) populated++;
        const prog = this.getTopicProgress(t.id);
        if (prog.studyStatus === 'STUDIED') studied++;
        else if (prog.studyStatus === 'PRACTICED') practiced++;
        else if (prog.studyStatus === 'TEST_COMPLETED') tested++;
        else if (prog.studyStatus === 'NEEDS_REVISION') needsRevision++;
        else if (prog.studyStatus === 'MASTERED') mastered++;

        totalAttempts += prog.practiceStats.attemptsCount + prog.mockTestStats.totalQuestionsAttempted;
        totalCorrect += prog.practiceStats.correctCount + prog.mockTestStats.totalQuestionsCorrect;
      }

      const activeTopics = studied + practiced + tested + mastered;
      const completionPercentage = totalTopics > 0 ? Math.round((activeTopics / totalTopics) * 100) : 0;
      const accuracyPercentage = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

      return {
        subjectId: subj.id,
        subjectName: subj.name,
        sectionId: subj.sectionId,
        totalTopics,
        populatedTopics: populated,
        emptyTopics: totalTopics - populated,
        studiedTopics: studied,
        practicedTopics: practiced,
        testedTopics: tested,
        needsRevisionTopics: needsRevision,
        masteredTopics: mastered,
        completionPercentage,
        accuracyPercentage,
      };
    });
  }

  public getOverallMetrics(): OverallPrepMetrics {
    const topics = CANONICAL_TOPICS_METADATA;
    const totalTopics = topics.length; // 196
    let populated = 0;
    let studied = 0;
    let practiced = 0;
    let tested = 0;
    let needsRevision = 0;
    let mastered = 0;
    let totalAttempts = 0;
    let totalCorrect = 0;

    for (const t of topics) {
      if (t.isPopulated) populated++;
      const prog = this.getTopicProgress(t.id);
      if (prog.studyStatus === 'STUDIED') studied++;
      else if (prog.studyStatus === 'PRACTICED') practiced++;
      else if (prog.studyStatus === 'TEST_COMPLETED') tested++;
      else if (prog.studyStatus === 'NEEDS_REVISION') needsRevision++;
      else if (prog.studyStatus === 'MASTERED') mastered++;

      totalAttempts += prog.practiceStats.attemptsCount + prog.mockTestStats.totalQuestionsAttempted;
      totalCorrect += prog.practiceStats.correctCount + prog.mockTestStats.totalQuestionsCorrect;
    }

    const activeTopics = studied + practiced + tested + mastered;
    const overallCompletionPct = totalTopics > 0 ? Math.round((activeTopics / totalTopics) * 100) : 0;
    const overallAccuracyPct = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

    const totalMistakesCount = this.state.mistakeNotebook.length;
    const unresolvedMistakesCount = this.state.mistakeNotebook.filter((m) => !m.resolved).length;
    const bookmarksCount = this.state.bookmarkedQuestionIds.length;

    return {
      totalTopics,
      populatedTopics: populated,
      emptyTopics: totalTopics - populated,
      totalAuthenticQuestions: TOTAL_AUTHENTIC_QUESTIONS,
      eligibleQuestions: ELIGIBLE_QUESTIONS_COUNT,
      quarantinedQuestions: QUARANTINED_QUESTIONS.size, // 1
      studiedCount: studied,
      practicedCount: practiced,
      testedCount: tested,
      needsRevisionCount: needsRevision,
      masteredCount: mastered,
      totalMistakesCount,
      unresolvedMistakesCount,
      bookmarksCount,
      overallCompletionPct,
      overallAccuracyPct,
    };
  }

  public getRecommendedNextTopic(): TopicDetailMetadata | undefined {
    // 1. If there's a topic marked NEEDS_REVISION, suggest it first
    for (const t of CANONICAL_TOPICS_METADATA) {
      const prog = this.getTopicProgress(t.id);
      if (prog.studyStatus === 'NEEDS_REVISION') {
        return t;
      }
    }

    // 2. Otherwise suggest the next populated topic that is NOT_STARTED
    for (const t of CANONICAL_TOPICS_METADATA) {
      if (t.isPopulated) {
        const prog = this.getTopicProgress(t.id);
        if (prog.studyStatus === 'NOT_STARTED') {
          return t;
        }
      }
    }

    // 3. Otherwise suggest the first populated topic
    return CANONICAL_TOPICS_METADATA.find((t) => t.isPopulated);
  }

  public exportData(): string {
    return JSON.stringify(this.state, null, 2);
  }

  public importData(jsonString: string): boolean {
    try {
      const parsed = JSON.parse(jsonString);
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        !parsed.topicProgress ||
        typeof parsed.topicProgress !== 'object' ||
        Array.isArray(parsed.topicProgress)
      ) {
        return false;
      }

      const base = this.getDefaultState();
      const sanitizedProgress: Record<string, TopicProgressRecord> = {};
      for (const t of CANONICAL_TOPICS_METADATA) {
        sanitizedProgress[t.id] = this.sanitizeTopicProgressRecord(
          parsed.topicProgress[t.id],
          t,
          base.topicProgress[t.id]
        );
      }

      this.state = {
        version: typeof parsed.version === 'string' ? parsed.version : '1.0.0',
        lastUpdated: new Date().toISOString(),
        topicProgress: sanitizedProgress,
        mistakeNotebook: Array.isArray(parsed.mistakeNotebook)
          ? parsed.mistakeNotebook.filter((m: any) => m && m.id && m.questionId)
          : [],
        bookmarkedQuestionIds: Array.isArray(parsed.bookmarkedQuestionIds)
          ? parsed.bookmarkedQuestionIds.filter((b: any) => typeof b === 'string')
          : [],
        lastStudiedTopicId: typeof parsed.lastStudiedTopicId === 'string' ? parsed.lastStudiedTopicId : undefined,
        lastPracticedTopicId: typeof parsed.lastPracticedTopicId === 'string' ? parsed.lastPracticedTopicId : undefined,
        lastTestedTopicId: typeof parsed.lastTestedTopicId === 'string' ? parsed.lastTestedTopicId : undefined,
      };
      this.persist();
      return true;
    } catch {
      return false;
    }
  }

  public resetProgress(): void {
    this.state = this.getDefaultState();
    this.persist();
  }
}
