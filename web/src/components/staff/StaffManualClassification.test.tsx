// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import fs from 'fs';
import path from 'path';
import { StaffPaperTestingCentre } from './StaffPaperTestingCentre';
import { TopicReviewQueue } from './TopicReviewQueue';
import { staffService } from '../../services/staffService';
import { supabaseService } from '../../services/supabase';
import { TopicClassificationStore } from '../../services/taxonomy/topicClassificationStore';
import {
  getQuestionTopicMetadata,
  UNCATEGORIZED_TOPIC_ID,
} from '../../services/taxonomy/topicClassifier';
import {
  TopicPracticeService,
  getClassificationTrustLevel,
} from '../../services/practice/topicPracticeService';
import { isQuestionEligibleForMode } from '../../services/practice/questionEligibilityService';
import { TopicPracticeCloudSync } from '../../services/practice/topicPracticeCloudSync';
import {
  validateManualClassificationSelection,
  getSubjectsForTaxonomy,
  getTopicsForSubject,
  getSubtopicsForTopic,
  getDisciplinesForExamination,
} from '../../services/taxonomy/manualClassificationService';
import { EXAM_PAPERS_MAP } from '../../data/exams/catalog';
import { UserProfile } from '../../types';

const STAFF_UUID = '33333333-3333-4333-8333-333333333333';
const STUDENT_UUID = '11111111-1111-4111-8111-111111111111';

const authorizedStaffUser: UserProfile = {
  uid: STAFF_UUID,
  fullName: 'Senior Staff Classifier',
  email: 'classifier@mock.ai',
  role: 'TEACHER',
  createdAt: Date.now(),
};

const supportOnlyUser: UserProfile = {
  uid: '55555555-5555-4555-8555-555555555555',
  fullName: 'Support Agent',
  email: 'support@mock.ai',
  role: 'TEACHER',
  createdAt: Date.now(),
};

const studentUser: UserProfile = {
  uid: STUDENT_UUID,
  fullName: 'Student Learner',
  email: 'student@example.com',
  role: 'STUDENT',
  createdAt: Date.now(),
};

describe('Staff Portal — Manual Question Classification Inside Question Verification Verdict', () => {
  beforeEach(() => {
    localStorage.clear();
    window.location.hash = '';
    vi.restoreAllMocks();
    TopicClassificationStore.clearCache();
    TopicPracticeService.clearIndexCache();
    staffService.clearAuthCache();
    vi.spyOn(supabaseService, 'getClient').mockReturnValue(null);
    vi.spyOn(TopicPracticeCloudSync, 'hydrateVerifiedClassificationsRemote').mockResolvedValue({
      loaded: 0,
      applied: 0,
      pagesFetched: 1,
      error: null,
    });
  });

  afterEach(() => {
    cleanup();
    window.location.hash = '';
  });

  it('1. Unclassified questions display Current Classification: Unclassified, Needs Classification status, and Classify Question option', async () => {
    vi.spyOn(staffService, 'getStaffAuthStatus').mockResolvedValue({
      isStaff: true,
      role: 'ADMIN',
      permissions: ['can_manage_content'],
    });

    render(
      <StaffPaperTestingCentre
        user={authorizedStaffUser}
        initialPaperId="gate-2023-ce-1"
      />
    );

    // Jump to Q.26 (gate-2023-ce-1-q26, authentic UNCLASSIFIED question)
    const q26Btn = await screen.findByRole('button', { name: '26' });
    fireEvent.click(q26Btn);

    await waitFor(() => {
      expect(screen.getByText(/Question 26 of 65/i)).toBeInTheDocument();
      expect(screen.getByTestId('question-classification-section')).toBeInTheDocument();
      expect(screen.getByTestId('current-classification-value')).toHaveTextContent('Unclassified');
      expect(screen.getByTestId('classification-status-value')).toHaveTextContent('Needs Classification');
      expect(screen.getByTestId('classification-trust-value')).toHaveTextContent('UNCLASSIFIED');
      expect(screen.getByTestId('classify-question-btn')).toHaveTextContent(/Classify Question/i);
    });
  });

  it('2. Authorized staff can open the inline classification interface without navigating away', async () => {
    vi.spyOn(staffService, 'getStaffAuthStatus').mockResolvedValue({
      isStaff: true,
      role: 'CONTENT_REVIEWER',
      permissions: ['can_classify_questions'],
    });

    render(
      <StaffPaperTestingCentre
        user={authorizedStaffUser}
        initialPaperId="gate-2023-ce-1"
      />
    );

    const q26Btn = await screen.findByRole('button', { name: '26' });
    fireEvent.click(q26Btn);

    const classifyBtn = await screen.findByTestId('classify-question-btn');
    fireEvent.click(classifyBtn);

    await waitFor(() => {
      expect(screen.getByTestId('manual-classification-form')).toBeInTheDocument();
      expect(screen.getByTestId('classify-exam-select')).toBeInTheDocument();
      expect(screen.getByTestId('classify-discipline-select')).toBeInTheDocument();
      expect(screen.getByTestId('classify-subject-select')).toBeInTheDocument();
      expect(screen.getByTestId('classify-topic-select')).toBeInTheDocument();
      expect(screen.getByTestId('save-classification-btn')).toBeInTheDocument();
      expect(screen.getByTestId('cancel-classification-btn')).toBeInTheDocument();
      // Remained on Q.26 in Question Verification Verdict view
      expect(screen.getByText(/Question 26 of 65/i)).toBeInTheDocument();
    });
  });

  it('3. Unauthorized users (students & SUPPORT role without permission) cannot see controls or save classifications', async () => {
    // A. UI hides Classify Question from ordinary student accounts
    vi.spyOn(staffService, 'getStaffAuthStatus').mockResolvedValue({
      isStaff: false,
      role: null,
      permissions: [],
    });

    render(
      <StaffPaperTestingCentre
        user={studentUser}
        initialPaperId="gate-2023-ce-1"
      />
    );

    const q26Btn = await screen.findByRole('button', { name: '26' });
    fireEvent.click(q26Btn);

    await waitFor(() => {
      expect(screen.getByTestId('question-classification-section')).toBeInTheDocument();
      expect(screen.queryByTestId('classify-question-btn')).toBeNull();
      expect(screen.queryByTestId('manual-classification-form')).toBeNull();
    });

    // B. Service-level rejection for student
    const studentRes = await staffService.classifyQuestionManually({
      questionId: 'gate-2023-ce-1-q26',
      paperId: 'gate-2023-ce-1',
      examId: 'gate',
      disciplineOrTierId: 'ce',
      taxonomyId: 'gate-ce',
      subjectId: 'civil_engineering',
      topicId: 'structural_engineering',
      staffId: studentUser.uid,
    });
    expect(studentRes.success).toBe(false);
    expect(studentRes.errorCode).toBe('42501');
    expect(studentRes.error).toMatch(/Unauthorized/i);
    expect(TopicClassificationStore.getOverride('gate-2023-ce-1-q26')).toBeNull();

    // C. Service-level rejection for SUPPORT role lacking classification permissions
    staffService.clearAuthCache(supportOnlyUser.uid);
    vi.spyOn(staffService, 'getStaffAuthStatus').mockResolvedValue({
      isStaff: true,
      role: 'SUPPORT',
      permissions: ['VIEW_TICKETS'],
    });
    const supportRes = await staffService.classifyQuestionManually({
      questionId: 'gate-2023-ce-1-q26',
      paperId: 'gate-2023-ce-1',
      examId: 'gate',
      disciplineOrTierId: 'ce',
      taxonomyId: 'gate-ce',
      subjectId: 'civil_engineering',
      topicId: 'structural_engineering',
      staffId: supportOnlyUser.uid,
    });
    expect(supportRes.success).toBe(false);
    expect(supportRes.errorCode).toBe('42501');

    // D. Remote RPC rejection fails closed when DB raises 42501
    vi.spyOn(staffService, 'getStaffAuthStatus').mockResolvedValue({
      isStaff: true,
      role: 'ADMIN',
      permissions: ['ALL'],
    });
    vi.spyOn(supabaseService, 'getClient').mockReturnValue({
      auth: {
        getUser: async () => ({ data: { user: { id: STAFF_UUID } }, error: null }),
      },
      rpc: vi.fn().mockResolvedValue({
        data: null,
        error: { code: '42501', message: 'FORBIDDEN: Authorized staff classification permissions required' },
      }),
    } as any);

    const rpcRejected = await staffService.classifyQuestionManually({
      questionId: 'gate-2023-ce-1-q26',
      paperId: 'gate-2023-ce-1',
      examId: 'gate',
      disciplineOrTierId: 'ce',
      taxonomyId: 'gate-ce',
      subjectId: 'civil_engineering',
      topicId: 'structural_engineering',
      staffId: STAFF_UUID,
    });
    expect(rpcRejected.success).toBe(false);
    expect(rpcRejected.errorCode).toBe('42501');
    expect(TopicClassificationStore.getOverride('gate-2023-ce-1-q26')).toBeNull();
  });

  it('4. Examination selection dynamically filters disciplines/tiers, subjects, topics, and subtopics', async () => {
    vi.spyOn(staffService, 'getStaffAuthStatus').mockResolvedValue({
      isStaff: true,
      role: 'ADMIN',
      permissions: ['can_manage_content'],
    });

    render(
      <StaffPaperTestingCentre
        user={authorizedStaffUser}
        initialPaperId="gate-2023-ce-1"
      />
    );

    fireEvent.click(await screen.findByRole('button', { name: '26' }));
    fireEvent.click(await screen.findByTestId('classify-question-btn'));

    const examSelect = screen.getByTestId('classify-exam-select') as HTMLSelectElement;
    const discSelect = screen.getByTestId('classify-discipline-select') as HTMLSelectElement;
    const subjSelect = screen.getByTestId('classify-subject-select') as HTMLSelectElement;

    // Default GATE CE has Civil Engineering subject
    expect(examSelect.value).toBe('gate');
    expect(discSelect.value).toBe('ce');
    expect(Array.from(subjSelect.options).some((o) => o.value === 'civil_engineering')).toBe(true);
    expect(Array.from(subjSelect.options).some((o) => o.value === 'english_language')).toBe(false);

    // Switch Examination to SSC CHSL -> disciplines switch to Tiers and subjects switch to SSC subjects
    fireEvent.change(examSelect, { target: { value: 'ssc-chsl' } });
    await waitFor(() => {
      const updatedDisc = screen.getByTestId('classify-discipline-select') as HTMLSelectElement;
      const updatedSubj = screen.getByTestId('classify-subject-select') as HTMLSelectElement;
      expect(Array.from(updatedDisc.options).some((o) => o.value === 'tier1')).toBe(true);
      expect(Array.from(updatedSubj.options).some((o) => o.value === 'english_language')).toBe(true);
      expect(Array.from(updatedSubj.options).some((o) => o.value === 'civil_engineering')).toBe(false);
    });

    // Select Subject -> English Language, Topic -> Grammar -> Subtopics appear
    fireEvent.change(screen.getByTestId('classify-subject-select'), {
      target: { value: 'english_language' },
    });
    await waitFor(() => {
      const topicSel = screen.getByTestId('classify-topic-select') as HTMLSelectElement;
      expect(Array.from(topicSel.options).some((o) => o.value === 'grammar')).toBe(true);
    });

    fireEvent.change(screen.getByTestId('classify-topic-select'), {
      target: { value: 'grammar' },
    });
    await waitFor(() => {
      const subSel = screen.getByTestId('classify-subtopic-select') as HTMLSelectElement;
      expect(Array.from(subSel.options).some((o) => o.value === 'error_detection')).toBe(true);
    });
  });

  it('5 & 6. Subject, topic, and subtopic selections are validated and invalid/fabricated/cross-exam topic IDs are rejected', async () => {
    vi.spyOn(staffService, 'getStaffAuthStatus').mockResolvedValue({
      isStaff: true,
      role: 'ADMIN',
      permissions: ['can_manage_content'],
    });

    // Verify canonical taxonomy helpers
    expect(getDisciplinesForExamination('ssc-cgl')).toEqual([]);
    expect(getSubjectsForTaxonomy('gate-ce').map((s) => s.id)).toContain('civil_engineering');
    expect(getTopicsForSubject('gate-ce', 'civil_engineering').map((t) => t.id)).toContain(
      'structural_engineering'
    );
    expect(getSubtopicsForTopic('ssc-chsl-tier1', 'english_language', 'grammar').map((s) => s.id)).toContain(
      'error_detection'
    );

    // Reject empty or uncategorized topic ID
    expect(
      validateManualClassificationSelection({
        examId: 'gate',
        disciplineOrTierId: 'ce',
        subjectId: 'civil_engineering',
        topicId: '',
      }).valid
    ).toBe(false);

    expect(
      validateManualClassificationSelection({
        examId: 'gate',
        disciplineOrTierId: 'ce',
        subjectId: 'civil_engineering',
        topicId: UNCATEGORIZED_TOPIC_ID,
      }).valid
    ).toBe(false);

    // Reject fabricated topic ID
    const fabricated = await staffService.classifyQuestionManually({
      questionId: 'gate-2023-ce-1-q26',
      paperId: 'gate-2023-ce-1',
      examId: 'gate',
      disciplineOrTierId: 'ce',
      taxonomyId: 'gate-ce',
      subjectId: 'civil_engineering',
      topicId: 'fabricated_nonexistent_topic',
      staffId: STAFF_UUID,
    });
    expect(fabricated.success).toBe(false);
    expect(fabricated.errorCode).toBe('22023');

    // Reject cross-exam / cross-subject topic ID (e.g. SSC 'grammar' under GATE Civil Engineering)
    const crossExam = await staffService.classifyQuestionManually({
      questionId: 'gate-2023-ce-1-q26',
      paperId: 'gate-2023-ce-1',
      examId: 'gate',
      disciplineOrTierId: 'ce',
      taxonomyId: 'gate-ce',
      subjectId: 'civil_engineering',
      topicId: 'grammar',
      staffId: STAFF_UUID,
    });
    expect(crossExam.success).toBe(false);
    expect(crossExam.error).toMatch(/does not belong/i);

    // Reject cross-topic subtopic ID
    const badSubtopic = await staffService.classifyQuestionManually({
      questionId: 'ssc-chsl-2019-02jul-s1-q62',
      paperId: 'ssc-chsl-2019-02jul-s1',
      examId: 'ssc-chsl',
      disciplineOrTierId: 'tier1',
      taxonomyId: 'ssc-chsl-tier1',
      subjectId: 'english_language',
      topicId: 'grammar',
      subtopicId: 'synonyms', // belongs to vocabulary, not grammar!
      staffId: STAFF_UUID,
    });
    expect(badSubtopic.success).toBe(false);
    expect(badSubtopic.error).toMatch(/does not belong to topic/i);
  });

  it('7, 8, 9, 10, 11. Saving classification persists canonical topic ID & audit log, NEVER marks STAFF_VERIFIED or Pass, and preserves stem/options/keys', async () => {
    vi.spyOn(staffService, 'getStaffAuthStatus').mockResolvedValue({
      isStaff: true,
      role: 'ADMIN',
      permissions: ['can_manage_content'],
    });
    const saveProgressSpy = vi.spyOn(staffService, 'savePaperTestingProgress');

    const paperBefore = EXAM_PAPERS_MAP['gate-2023-ce-1'];
    const q26Before = paperBefore.questions[25];
    const snapshotBefore = JSON.stringify({
      questionText: q26Before.questionText,
      options: q26Before.options,
      correctAnswer: q26Before.correctAnswer,
      correctAnswerSet: q26Before.correctAnswerSet,
      explanation: q26Before.explanation,
      verificationStatus: q26Before.verificationStatus,
    });

    render(
      <StaffPaperTestingCentre
        user={authorizedStaffUser}
        initialPaperId="gate-2023-ce-1"
      />
    );

    // Navigate to Q.26
    fireEvent.click(await screen.findByRole('button', { name: '26' }));
    fireEvent.click(await screen.findByTestId('classify-question-btn'));

    // Select Subject: Civil Engineering, Topic: Structural Engineering, Reason
    fireEvent.change(screen.getByTestId('classify-subject-select'), {
      target: { value: 'civil_engineering' },
    });
    fireEvent.change(screen.getByTestId('classify-topic-select'), {
      target: { value: 'structural_engineering' },
    });
    fireEvent.change(screen.getByTestId('classify-reason-input'), {
      target: { value: 'Pin-jointed truss stability diagram question' },
    });

    // Selected preview visible before saving
    expect(screen.getByTestId('selected-classification-preview')).toHaveTextContent(
      'structural_engineering'
    );

    // Save Classification
    fireEvent.click(screen.getByTestId('save-classification-btn'));

    // 7. Confirmation message + UI updated
    await waitFor(() => {
      expect(screen.getByTestId('classification-save-success')).toHaveTextContent(
        'Classification saved successfully.'
      );
      expect(screen.getByTestId('current-classification-value')).toHaveTextContent(
        /Civil Engineering → Structural Engineering/i
      );
      expect(screen.getByTestId('classification-status-value')).toHaveTextContent(
        'STAFF_CLASSIFIED'
      );
      expect(screen.getByTestId('classification-source-value')).toHaveTextContent('MANUAL_STAFF');
      expect(screen.getByTestId('canonical-topic-id-value')).toHaveTextContent(
        'structural_engineering'
      );
    });

    // 7b. Resolved metadata via getQuestionTopicMetadata (even with empty stem!)
    const resolvedMeta = getQuestionTopicMetadata(q26Before, 'gate-ce', q26Before.sectionName);
    expect(resolvedMeta.primaryTopicId).toBe('structural_engineering');
    expect(resolvedMeta.classificationStatus).toBe('STAFF_CLASSIFIED');
    expect(resolvedMeta.classificationSource).toBe('MANUAL_STAFF');

    // 8. Audit history recorded with all required fields
    const auditLog = TopicClassificationStore.getAuditLog('gate-2023-ce-1-q26', STAFF_UUID);
    expect(auditLog).toHaveLength(1);
    expect(auditLog[0]).toMatchObject({
      questionId: 'gate-2023-ce-1-q26',
      reviewedBy: STAFF_UUID,
      previousExamId: 'gate',
      examId: 'gate',
      previousTopicId: 'uncategorized',
      topicId: 'structural_engineering',
      classificationSource: 'MANUAL_STAFF',
      previousStatus: 'UNCLASSIFIED',
      status: 'STAFF_CLASSIFIED',
      correctionReason: 'Pin-jointed truss stability diagram question',
    });
    expect(typeof auditLog[0].reviewedAt).toBe('number');

    // 9. Trust status does NOT become STAFF_VERIFIED and NOT eligible for VERIFIED_ONLY practice
    const trust = getClassificationTrustLevel(resolvedMeta);
    expect(trust).toBe('RULE_BASED_PROVISIONAL');
    expect(trust).not.toBe('STAFF_VERIFIED');
    expect(
      isQuestionEligibleForMode(
        { ...q26Before, topicMetadata: resolvedMeta },
        'VERIFIED_ONLY',
        'gate-ce'
      )
    ).toBe(false);
    expect(screen.getByTestId('classification-trust-value')).toHaveTextContent(
      'RULE_BASED_PROVISIONAL'
    );

    // 10. Saving classification did NOT trigger Pass or advance away from Q.26
    expect(saveProgressSpy).not.toHaveBeenCalled();
    expect(screen.getByText(/Question 26 of 65 · 0 Tested · 0 Defects/i)).toBeInTheDocument();
    expect(screen.queryByText('PASS')).toBeNull();

    // 11. Question content, options, answer key, and explanation remain untouched
    const snapshotAfter = JSON.stringify({
      questionText: q26Before.questionText,
      options: q26Before.options,
      correctAnswer: q26Before.correctAnswer,
      correctAnswerSet: q26Before.correctAnswerSet,
      explanation: q26Before.explanation,
      verificationStatus: q26Before.verificationStatus,
    });
    expect(snapshotAfter).toBe(snapshotBefore);
  });

  it('12. Correctly classified questions disappear from the unclassified queue and update Staff Portal counts', async () => {
    vi.spyOn(staffService, 'getStaffAuthStatus').mockResolvedValue({
      isStaff: true,
      role: 'ADMIN',
      permissions: ['can_manage_content'],
    });

    // Render TopicReviewQueue on GATE -> check UNCLASSIFIED filter has gate-2023-ce-1-q26 initially
    const { unmount } = render(
      <TopicReviewQueue reviewerId={STAFF_UUID} isVerifiedStaff={true} />
    );

    fireEvent.click(screen.getByText('Unclassified'));
    await waitFor(() => {
      expect(screen.getByText('gate-2023-ce-1-q26')).toBeInTheDocument();
    });
    unmount();

    // Render StaffPaperTestingCentre and classify gate-2023-ce-1-q26
    const testingRender = render(
      <StaffPaperTestingCentre
        user={authorizedStaffUser}
        initialPaperId="gate-2023-ce-1"
      />
    );

    expect(await screen.findByTestId('palette-unclassified-filter-btn')).toHaveTextContent(
      'Unclassified (1)'
    );

    fireEvent.click(screen.getByRole('button', { name: '26' }));
    fireEvent.click(await screen.findByTestId('classify-question-btn'));
    fireEvent.change(screen.getByTestId('classify-subject-select'), {
      target: { value: 'civil_engineering' },
    });
    fireEvent.change(screen.getByTestId('classify-topic-select'), {
      target: { value: 'structural_engineering' },
    });
    fireEvent.click(screen.getByTestId('save-classification-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('classification-save-success')).toBeInTheDocument();
      // Palette unclassified filter count drops to 0 (button disappears)
      expect(screen.queryByTestId('palette-unclassified-filter-btn')).toBeNull();
    });

    testingRender.unmount();

    // Re-open TopicReviewQueue -> gate-2023-ce-1-q26 is gone from Unclassified queue!
    render(<TopicReviewQueue reviewerId={STAFF_UUID} isVerifiedStaff={true} />);
    fireEvent.click(screen.getByText('Unclassified'));

    await waitFor(() => {
      expect(screen.queryByText('gate-2023-ce-1-q26')).toBeNull();
      expect(screen.getByText(/No questions match the current filter/i)).toBeInTheDocument();
    });
  });

  it('13. Previous and Next Question navigation, Cancel, Pass, and Needs Review continue to work cleanly after classification', async () => {
    vi.spyOn(staffService, 'getStaffAuthStatus').mockResolvedValue({
      isStaff: true,
      role: 'ADMIN',
      permissions: ['can_manage_content'],
    });

    render(
      <StaffPaperTestingCentre
        user={authorizedStaffUser}
        initialPaperId="gate-2023-ce-1"
      />
    );

    // Jump to Q.26, open classify, then Cancel -> stays UNCLASSIFIED
    fireEvent.click(await screen.findByRole('button', { name: '26' }));
    fireEvent.click(await screen.findByTestId('classify-question-btn'));
    fireEvent.click(screen.getByTestId('cancel-classification-btn'));
    expect(screen.queryByTestId('manual-classification-form')).toBeNull();
    expect(screen.getByTestId('classification-status-value')).toHaveTextContent(
      'Needs Classification'
    );

    // Now classify Q.26 and save
    fireEvent.click(screen.getByTestId('classify-question-btn'));
    fireEvent.change(screen.getByTestId('classify-subject-select'), {
      target: { value: 'civil_engineering' },
    });
    fireEvent.change(screen.getByTestId('classify-topic-select'), {
      target: { value: 'structural_engineering' },
    });
    fireEvent.click(screen.getByTestId('save-classification-btn'));
    await screen.findByTestId('classification-save-success');

    // Navigate to Next Question (Q.27)
    fireEvent.click(screen.getByTestId('review-next-btn'));
    await waitFor(() => {
      expect(screen.getByText(/Question 27 of 65/i)).toBeInTheDocument();
    });

    // Navigate back with Previous Question (Q.26) -> classification still persisted!
    fireEvent.click(screen.getByTestId('review-prev-btn'));
    await waitFor(() => {
      expect(screen.getByText(/Question 26 of 65/i)).toBeInTheDocument();
      expect(screen.getByTestId('current-classification-value')).toHaveTextContent(
        /Structural Engineering/i
      );
    });

    // Separately perform verification Pass on Q.26 -> records verdict and advances to Q.27
    fireEvent.click(screen.getByRole('button', { name: /Pass/i }));
    await waitFor(() => {
      expect(screen.getByText(/Question 27 of 65 · 1 Tested/i)).toBeInTheDocument();
    });
  });

  it('14. Staff can correct an existing incorrect classification with an audit record and concurrency/idempotency protection', async () => {
    vi.spyOn(staffService, 'getStaffAuthStatus').mockResolvedValue({
      isStaff: true,
      role: 'ADMIN',
      permissions: ['can_manage_content'],
    });

    // First classify Q.27 (which currently has PROVISIONAL_RULE in gate-2023-ae) -> change to aerodynamics
    render(
      <StaffPaperTestingCentre
        user={authorizedStaffUser}
        initialPaperId="gate-2023-ae"
      />
    );

    fireEvent.click(await screen.findByRole('button', { name: '27' }));

    await waitFor(() => {
      expect(screen.getByTestId('current-classification-value')).toHaveTextContent(
        /Aircraft Structures & Vibrations/i
      );
      expect(screen.getByTestId('classify-question-btn')).toHaveTextContent(
        /Correct Classification/i
      );
    });

    fireEvent.click(screen.getByTestId('classify-question-btn'));
    fireEvent.change(screen.getByTestId('classify-topic-select'), {
      target: { value: 'aerodynamics' },
    });
    fireEvent.change(screen.getByTestId('classify-reason-input'), {
      target: { value: 'Testing correction audit entry' },
    });
    fireEvent.click(screen.getByTestId('save-classification-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('classification-save-success')).toBeInTheDocument();
      expect(screen.getByTestId('current-classification-value')).toHaveTextContent(
        /Aerodynamics & Compressible Flow/i
      );
    });

    // Second correction back to aircraft_structures with stale timestamp guard & idempotency check
    const firstLog = TopicClassificationStore.getAuditLog('gate-2023-ae-q27', STAFF_UUID);
    expect(firstLog).toHaveLength(1);
    expect(firstLog[0].previousTopicId).toBe('aircraft_structures');
    expect(firstLog[0].topicId).toBe('aerodynamics');

    const staleAttempt = await staffService.classifyQuestionManually({
      questionId: 'gate-2023-ae-q27',
      paperId: 'gate-2023-ae',
      examId: 'gate',
      disciplineOrTierId: 'ae',
      taxonomyId: 'gate-ae',
      subjectId: 'aerospace_engineering',
      topicId: 'aircraft_structures',
      expectedUpdatedAt: firstLog[0].reviewedAt - 5000, // stale timestamp!
      staffId: STAFF_UUID,
    });
    expect(staleAttempt.success).toBe(false);
    expect(staleAttempt.conflict).toBe(true);
    expect(staleAttempt.errorCode).toBe('STALE_WRITE_CONFLICT');

    // Valid correction with current timestamp succeeds and appends audit entry
    const validCorrection = await staffService.classifyQuestionManually({
      questionId: 'gate-2023-ae-q27',
      paperId: 'gate-2023-ae',
      examId: 'gate',
      disciplineOrTierId: 'ae',
      taxonomyId: 'gate-ae',
      subjectId: 'aerospace_engineering',
      topicId: 'aircraft_structures',
      correctionReason: 'Confirmed Aircraft Structures topic',
      expectedUpdatedAt: firstLog[0].reviewedAt,
      clientRequestId: 'req-idempotent-ae-27',
      staffId: STAFF_UUID,
    });
    expect(validCorrection.success).toBe(true);

    // Replay with identical clientRequestId is idempotent (no duplicate audit log entry)
    const replay = await staffService.classifyQuestionManually({
      questionId: 'gate-2023-ae-q27',
      paperId: 'gate-2023-ae',
      examId: 'gate',
      disciplineOrTierId: 'ae',
      taxonomyId: 'gate-ae',
      subjectId: 'aerospace_engineering',
      topicId: 'aircraft_structures',
      correctionReason: 'Confirmed Aircraft Structures topic',
      clientRequestId: 'req-idempotent-ae-27',
      staffId: STAFF_UUID,
    });
    expect(replay.success).toBe(true);
    expect(replay.deduplicated).toBe(true);

    const updatedLog = TopicClassificationStore.getAuditLog('gate-2023-ae-q27', STAFF_UUID);
    expect(updatedLog).toHaveLength(2);
    expect(updatedLog[0].previousTopicId).toBe('aerodynamics');
    expect(updatedLog[0].topicId).toBe('aircraft_structures');
    expect(updatedLog[0].classificationSource).toBe('MANUAL_STAFF');
  });

  it('15. Cloud hydration retains STAFF_CLASSIFIED topic mappings without promoting to STAFF_VERIFIED, and SQL migration enforces security & provenance', async () => {
    vi.mocked(TopicPracticeCloudSync.hydrateVerifiedClassificationsRemote).mockRestore();

    // Cloud hydration test
    vi.spyOn(supabaseService, 'getClient').mockReturnValue({
      rpc: async () => ({
        data: [
          {
            question_id: 'gate-2023-ce-1-q26',
            exam_id: 'gate',
            discipline_id: 'ce',
            taxonomy_id: 'gate-ce',
            source_paper_id: 'gate-2023-ce-1',
            subject_id: 'civil_engineering',
            subject_name: 'Civil Engineering',
            topic_id: 'structural_engineering',
            topic_name: 'Structural Engineering',
            subtopic_id: null,
            subtopic_name: null,
            classification_status: 'STAFF_CLASSIFIED',
            classification_source: 'MANUAL_STAFF',
            confidence: 1.0,
            verified_at: null,
            updated_at: new Date().toISOString(),
          },
        ],
        error: null,
      }),
    } as any);

    const hyd = await TopicPracticeCloudSync.hydrateVerifiedClassificationsRemote('gate');
    expect(hyd.error).toBeNull();
    expect(hyd.applied).toBe(1);

    const hydratedMeta = TopicClassificationStore.getOverride('gate-2023-ce-1-q26');
    expect(hydratedMeta?.primaryTopicId).toBe('structural_engineering');
    expect(hydratedMeta?.classificationStatus).toBe('STAFF_CLASSIFIED');
    expect(hydratedMeta?.classificationSource).toBe('MANUAL_STAFF');
    expect(getClassificationTrustLevel(hydratedMeta!)).toBe('RULE_BASED_PROVISIONAL');

    // SQL Migration contract test
    const migrationPath = path.resolve(
      __dirname,
      '../../../../supabase/migrations/20261211_manual_question_classification.sql'
    );
    const sql = fs.readFileSync(migrationPath, 'utf8');
    const executableSql = sql.replace(/--.*$/gm, '');

    expect(executableSql).toContain('CREATE OR REPLACE FUNCTION public.staff_classify_question_manual');
    expect(executableSql).toContain('public.can_staff_classify_questions(v_staff_id)');
    expect(executableSql).toContain("'STAFF_CLASSIFIED'");
    expect(executableSql).toContain("'MANUAL_STAFF'");
    expect(executableSql).toContain('AND verified_at IS NULL');
    expect(executableSql).toContain('STALE_WRITE_CONFLICT');
    expect(executableSql).toContain('previous_exam_id');
    expect(executableSql).toContain('new_exam_id');
    expect(executableSql).toContain('previous_topic_id');
    expect(executableSql).toContain('correction_reason');
    expect(executableSql).toContain('REVOKE ALL ON FUNCTION public.staff_classify_question_manual');
    expect(executableSql).toContain('TO authenticated');
    expect(executableSql).toContain("NOTIFY pgrst, 'reload schema'");
    expect(executableSql).toContain('CREATE TABLE IF NOT EXISTS public.question_topic_classifications');
    expect(executableSql).toContain('CREATE TABLE IF NOT EXISTS public.question_classification_audit_log');

    // Actionable failure when migration is missing on remote Supabase (PGRST202)
    vi.spyOn(supabaseService, 'getClient').mockReturnValue({
      auth: {
        getUser: async () => ({ data: { user: { id: STAFF_UUID } }, error: null }),
      },
      rpc: async () => ({
        data: null,
        error: {
          code: 'PGRST202',
          message:
            'Could not find the function public.staff_classify_question_manual(p_question_id) in the schema cache',
        },
      }),
    } as any);

    const missingMigrationRes = await TopicPracticeCloudSync.syncManualQuestionClassificationRemote({
      questionId: 'gate-2023-ce-1-q26',
      examId: 'gate',
      taxonomyId: 'gate-ce',
      disciplineId: 'ce',
      paperId: 'gate-2023-ce-1',
      subjectId: 'civil_engineering',
      subjectName: 'Civil Engineering',
      topicId: 'structural_engineering',
      topicName: 'Structural Engineering',
      expectedStaffUserId: STAFF_UUID,
    });
    expect(missingMigrationRes.ok).toBe(false);
    expect(missingMigrationRes.errorCode).toBe('PGRST202');
    expect(missingMigrationRes.error).toContain('20261211_manual_question_classification.sql');
  });
});
