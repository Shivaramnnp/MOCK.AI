import { describe, it, expect, beforeEach } from 'vitest';
import {
  GateDaPreparationStore,
  OFFICIAL_SUBJECTS,
  SECTION_TO_SUBJECT_MAP,
} from './gateDaPreparationStore';

describe('GateDaPreparationStore Unit Tests', () => {
  let store: GateDaPreparationStore;

  beforeEach(() => {
    store = GateDaPreparationStore.getInstance();
    store.setUserId(`test_user_${Date.now()}_${Math.random()}`);
    store.resetProgress();
  });

  it('correctly initializes the 196 canonical topics across 8 official subjects', () => {
    const topics = store.getAllTopics();
    expect(topics.length).toBe(196);

    const subjects = OFFICIAL_SUBJECTS;
    expect(subjects.length).toBe(8);

    const metrics = store.getOverallMetrics();
    expect(metrics.totalTopics).toBe(196);
    expect(metrics.populatedTopics).toBe(105);
    expect(metrics.emptyTopics).toBe(91);
    expect(metrics.totalAuthenticQuestions).toBe(195);
    expect(metrics.eligibleQuestions).toBe(194);
    expect(metrics.quarantinedQuestions).toBe(1);
  });

  it('correctly maps all 8 official sections to their respective subjects', () => {
    for (let i = 1; i <= 8; i++) {
      const secKey = `gate_da_sec_${i}`;
      expect(SECTION_TO_SUBJECT_MAP[secKey]).toBeDefined();
      expect(SECTION_TO_SUBJECT_MAP[secKey].subjectId).toBeTruthy();
      expect(SECTION_TO_SUBJECT_MAP[secKey].subjectName).toBeTruthy();
    }
  });

  it('tracks study status progression for a topic', () => {
    const topicId = 'gate_da_t001_counting';
    let progress = store.getTopicProgress(topicId);
    expect(progress.studyStatus).toBe('NOT_STARTED');

    store.updateStudyStatus(topicId, 'IN_PROGRESS');
    progress = store.getTopicProgress(topicId);
    expect(progress.studyStatus).toBe('IN_PROGRESS');

    store.updateStudyStatus(topicId, 'STUDIED');
    progress = store.getTopicProgress(topicId);
    expect(progress.studyStatus).toBe('STUDIED');
  });

  it('manages external learning resources per topic', () => {
    const topicId = 'gate_da_t022_matrices_and_matrix_operations';
    const res = store.addExternalResource(topicId, {
      title: 'Gilbert Strang MIT 18.06 Linear Algebra',
      type: 'YOUTUBE',
      urlOrRef: 'https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/',
    });

    expect(res.id).toBeTruthy();
    expect(res.title).toBe('Gilbert Strang MIT 18.06 Linear Algebra');

    let progress = store.getTopicProgress(topicId);
    expect(progress.externalResources.length).toBe(1);
    expect(progress.externalResources[0].type).toBe('YOUTUBE');

    // Add second resource
    store.addExternalResource(topicId, {
      title: 'Introduction to Linear Algebra 5th Ed.',
      type: 'BOOK',
      urlOrRef: 'Chapter 2: Elimination & Matrix Ops',
    });

    progress = store.getTopicProgress(topicId);
    expect(progress.externalResources.length).toBe(2);

    // Delete first resource
    store.deleteExternalResource(topicId, res.id);
    progress = store.getTopicProgress(topicId);
    expect(progress.externalResources.length).toBe(1);
    expect(progress.externalResources[0].type).toBe('BOOK');
  });

  it('manages personal markdown study notes per topic', () => {
    const topicId = 'gate_da_t056_eigenvalues';
    store.updatePersonalNotes(
      topicId,
      '# Key Invariant:\nTrace = sum of eigenvalues, Det = product of eigenvalues.'
    );

    const progress = store.getTopicProgress(topicId);
    expect(progress.personalNotes).toContain('Trace = sum of eigenvalues');
    expect(progress.notesUpdatedAt).toBeDefined();
  });

  it('records practice attempts and updates accuracy and stats', () => {
    const topicId = 'gate_da_t056_eigenvalues';
    store.recordPracticeAttempt(topicId, true, 45);
    store.recordPracticeAttempt(topicId, false, 60);

    const progress = store.getTopicProgress(topicId);
    expect(progress.practiceStats.attemptsCount).toBe(2);
    expect(progress.practiceStats.correctCount).toBe(1);
    expect(progress.practiceStats.incorrectCount).toBe(1);
    expect(progress.practiceStats.totalTimeSeconds).toBe(105);
    expect(progress.studyStatus).toBe('PRACTICED');
  });

  it('records mock test results and updates status to TEST_COMPLETED or MASTERED', () => {
    const topicId = 'gate_da_t056_eigenvalues';
    store.recordMockTestResult(topicId, 8.67, 10, 9); // 90% accuracy

    const progress = store.getTopicProgress(topicId);
    expect(progress.mockTestStats.testsCount).toBe(1);
    expect(progress.mockTestStats.bestScore).toBe(8.67);
    expect(progress.studyStatus).toBe('MASTERED');
  });

  it('manages the Mistake Notebook and tracks unresolved items', () => {
    const entry = store.addMistake({
      questionId: 'gate-2024-da-q1',
      topicId: 'gate_da_t156_words_idioms_and_phrases_in_context',
      subjectId: 'general_aptitude',
      questionStatementPreview: 'The patient was sick...',
      userMistakeNotes: 'Confused infirm with moribund',
      conceptMisunderstood: 'Vocabulary gradation: sick -> infirm -> moribund',
    });

    expect(entry.id).toBeTruthy();
    expect(entry.resolved).toBe(false);

    let mistakes = store.getMistakes();
    expect(mistakes.length).toBe(1);
    expect(store.getOverallMetrics().unresolvedMistakesCount).toBe(1);

    // Resolve mistake
    store.resolveMistake(entry.id, true);
    mistakes = store.getMistakes();
    expect(mistakes[0].resolved).toBe(true);
    expect(store.getOverallMetrics().unresolvedMistakesCount).toBe(0);
  });

  it('toggles bookmarks for specific questions', () => {
    const qId = 'gate-2025-da-q5';
    expect(store.isBookmarked(qId)).toBe(false);

    const res1 = store.toggleBookmark(qId);
    expect(res1).toBe(true);
    expect(store.isBookmarked(qId)).toBe(true);

    const res2 = store.toggleBookmark(qId);
    expect(res2).toBe(false);
    expect(store.isBookmarked(qId)).toBe(false);
  });

  it('recommends the next topic intelligently', () => {
    // By default, recommends first populated unstarted topic
    const next1 = store.getRecommendedNextTopic();
    expect(next1).toBeDefined();
    expect(next1?.isPopulated).toBe(true);

    // When a topic needs revision, that topic takes top priority
    const revTopicId = 'gate_da_t095_normal_forms';
    store.updateStudyStatus(revTopicId, 'NEEDS_REVISION');
    const next2 = store.getRecommendedNextTopic();
    expect(next2?.id).toBe(revTopicId);
  });

  it('supports exporting and importing state backup', () => {
    store.updateStudyStatus('gate_da_t001_counting', 'MASTERED');
    const exported = store.exportData();
    expect(exported).toContain('gate_da_t001_counting');
    expect(exported).toContain('MASTERED');

    // Switch user and verify fresh state
    store.setUserId('new_user_backup');
    expect(store.getTopicProgress('gate_da_t001_counting').studyStatus).toBe('NOT_STARTED');

    // Restore exported backup
    const success = store.importData(exported);
    expect(success).toBe(true);
    expect(store.getTopicProgress('gate_da_t001_counting').studyStatus).toBe('MASTERED');
  });

  it('safely recovers from malformed, corrupted, or non-object LocalStorage state without crashing', () => {
    // 1. Invalid JSON syntax
    const user1 = `corrupt_user_1_${Date.now()}`;
    localStorage.setItem(`mockai_gate_da_prep_v1_${user1}`, '{"invalid_json: 123');
    store.setUserId(user1);
    expect(store.getState().topicProgress).toBeDefined();
    expect(store.getAllTopics().length).toBe(196);

    // 2. Parsed value is an array instead of object
    const user2 = `corrupt_user_2_${Date.now()}`;
    localStorage.setItem(`mockai_gate_da_prep_v1_${user2}`, JSON.stringify([1, 2, 3]));
    store.setUserId(user2);
    expect(store.getState().topicProgress).toBeDefined();

    // 3. topicProgress is missing or corrupted
    const user3 = `corrupt_user_3_${Date.now()}`;
    localStorage.setItem(`mockai_gate_da_prep_v1_${user3}`, JSON.stringify({ version: '1.0.0', topicProgress: 'not_an_object' }));
    store.setUserId(user3);
    expect(store.getState().topicProgress).toBeDefined();
    expect(store.getTopicProgress('gate_da_t001_counting').studyStatus).toBe('NOT_STARTED');

    // 4. Individual topic progress has missing fields
    const user4 = `corrupt_user_4_${Date.now()}`;
    localStorage.setItem(
      `mockai_gate_da_prep_v1_${user4}`,
      JSON.stringify({
        version: '1.0.0',
        topicProgress: {
          gate_da_t001_counting: {
            studyStatus: 'STUDIED',
            // missing practiceStats, mockTestStats, externalResources
          },
        },
      })
    );
    store.setUserId(user4);
    const rec = store.getTopicProgress('gate_da_t001_counting');
    expect(rec.studyStatus).toBe('STUDIED');
    expect(rec.practiceStats.attemptsCount).toBe(0);
    expect(rec.externalResources).toEqual([]);
    expect(rec.personalNotes).toBe('');
  });

  it('strictly isolates progress between different authenticated user IDs', () => {
    const userA = `user_a_${Date.now()}`;
    const userB = `user_b_${Date.now()}`;

    // Step 1: User A saves progress and notes
    store.setUserId(userA);
    store.updateStudyStatus('gate_da_t056_eigenvalues', 'MASTERED');
    store.updatePersonalNotes('gate_da_t056_eigenvalues', 'Private notes of User A');
    store.addMistake({
      questionId: 'gate-2024-da-q13',
      topicId: 'gate_da_t056_eigenvalues',
      subjectId: 'linear_algebra',
      questionStatementPreview: 'Matrix eigenvalues...',
      userMistakeNotes: 'User A mistake',
      conceptMisunderstood: 'Characteristic equation',
    });
    store.toggleBookmark('gate-2024-da-q13');

    expect(store.getTopicProgress('gate_da_t056_eigenvalues').studyStatus).toBe('MASTERED');
    expect(store.getTopicProgress('gate_da_t056_eigenvalues').personalNotes).toBe('Private notes of User A');
    expect(store.getMistakes().length).toBe(1);
    expect(store.isBookmarked('gate-2024-da-q13')).toBe(true);

    // Step 2: Switch to User B (simulating sign out / sign in)
    store.setUserId(userB);
    expect(store.getTopicProgress('gate_da_t056_eigenvalues').studyStatus).toBe('NOT_STARTED');
    expect(store.getTopicProgress('gate_da_t056_eigenvalues').personalNotes).toBe('');
    expect(store.getMistakes().length).toBe(0);
    expect(store.isBookmarked('gate-2024-da-q13')).toBe(false);

    // User B saves their own distinct data
    store.updateStudyStatus('gate_da_t056_eigenvalues', 'IN_PROGRESS');
    store.updatePersonalNotes('gate_da_t056_eigenvalues', 'User B notes');
    expect(store.getTopicProgress('gate_da_t056_eigenvalues').studyStatus).toBe('IN_PROGRESS');

    // Step 3: Switch back to User A
    store.setUserId(userA);
    expect(store.getTopicProgress('gate_da_t056_eigenvalues').studyStatus).toBe('MASTERED');
    expect(store.getTopicProgress('gate_da_t056_eigenvalues').personalNotes).toBe('Private notes of User A');
    expect(store.getMistakes().length).toBe(1);
    expect(store.isBookmarked('gate-2024-da-q13')).toBe(true);
  });

  it('rejects invalid or corrupted backups during import without destroying current progress', () => {
    store.updateStudyStatus('gate_da_t001_counting', 'MASTERED');

    // 1. Invalid JSON
    expect(store.importData('not valid json {[[')).toBe(false);
    expect(store.getTopicProgress('gate_da_t001_counting').studyStatus).toBe('MASTERED');

    // 2. Missing topicProgress
    expect(store.importData(JSON.stringify({ version: '1.0.0', foo: 'bar' }))).toBe(false);
    expect(store.getTopicProgress('gate_da_t001_counting').studyStatus).toBe('MASTERED');

    // 3. Array instead of object
    expect(store.importData(JSON.stringify([1, 2, 3]))).toBe(false);
    expect(store.getTopicProgress('gate_da_t001_counting').studyStatus).toBe('MASTERED');

    // 4. Older backup with partial topics safely fills missing topics from canonical list
    const olderBackup = {
      version: '0.9.0',
      topicProgress: {
        gate_da_t001_counting: {
          topicId: 'gate_da_t001_counting',
          subjectId: 'probability_and_statistics',
          studyStatus: 'STUDIED',
        },
      },
      mistakeNotebook: [],
      bookmarkedQuestionIds: [],
    };
    expect(store.importData(JSON.stringify(olderBackup))).toBe(true);
    expect(store.getTopicProgress('gate_da_t001_counting').studyStatus).toBe('STUDIED');
    // Ensure missing topics were populated with default structure
    expect(store.getTopicProgress('gate_da_t056_eigenvalues').studyStatus).toBe('NOT_STARTED');
    expect(store.getTopicProgress('gate_da_t056_eigenvalues').practiceStats.attemptsCount).toBe(0);
  });
});
