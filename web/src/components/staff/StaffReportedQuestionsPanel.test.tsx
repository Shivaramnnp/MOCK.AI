// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { StaffDashboardScreen } from '../../screens/StaffDashboardScreen';
import { StaffReportedQuestionsPanel } from './StaffReportedQuestionsPanel';
import { staffService } from '../../services/staffService';
import { supabaseService } from '../../services/supabase';
import { superAdminService } from '../../services/superAdminService';
import { communityService } from '../../services/communityService';
import { StaffQuestionDefect, UserProfile } from '../../types';

describe('Staff Reported Questions Section & Service Integration', () => {
  const verifiedStaffUser: UserProfile = {
    uid: 'staff_reviewer_1',
    fullName: 'Staff Reviewer',
    email: 'staff@mock.ai',
    role: 'ADMIN' as any,
    createdAt: Date.now(),
  };

  const remoteDefectRow = {
    defect_id: 'defect_gate-2023-ae_q15_remote1',
    paper_id: 'gate-2023-ae',
    question_id: 'gate-2023-ae-q15',
    question_number: 15,
    reporting_staff_id: 'staff_reviewer_1',
    reporting_staff_email: 'staff@mock.ai',
    defect_category: 'RENDERING_OR_NAVIGATION_PROBLEM',
    defect_description: 'problem with ui math rendering',
    evidence_reference: 'IIT Kanpur Key',
    staff_notes: null,
    question_snapshot: {
      questionText: 'Consider the Blasius solution for the incompressible laminar flat plate boundary layer.',
    },
    question_fingerprint: 'fp_123',
    status: 'reported',
    repair_history: [],
    created_at: '2026-10-18T12:49:39.000Z',
    updated_at: '2026-10-18T12:49:39.000Z',
  };

  const localUnsyncedDefect: StaffQuestionDefect = {
    defectId: 'defect_gate-2024-da_q3_local1',
    paperId: 'gate-2024-da',
    questionId: 'gate-2024-da-q3',
    questionNumber: 3,
    reportingStaffId: 'staff_reviewer_1',
    reportingStaffEmail: 'staff@mock.ai',
    defectCategory: 'INCORRECT_ANSWER_KEY',
    defectDescription: 'Answer key says B instead of C',
    questionSnapshot: {
      questionText: 'Compute the eigenvalues of the covariance matrix.',
    },
    questionFingerprint: 'fp_456',
    status: 'reported',
    storageBackend: 'local_only',
    isPendingSync: true,
    createdAt: '2026-10-19T08:00:00.000Z',
    updatedAt: '2026-10-19T08:00:00.000Z',
  };

  beforeEach(() => {
    localStorage.clear();
    window.location.hash = '';
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
    window.location.hash = '';
  });

  it('merges Supabase Shared DB defects with unsynced local drafts cleanly in getAllStaffDefects', async () => {
    localStorage.setItem('mockai_staff_question_defects', JSON.stringify([localUnsyncedDefect]));

    const mockLimit = vi.fn().mockResolvedValue({ data: [remoteDefectRow], error: null });
    const mockOrder = vi.fn().mockReturnValue({ limit: mockLimit });
    const mockSelect = vi.fn().mockReturnValue({ order: mockOrder });
    const mockFrom = vi.fn().mockReturnValue({ select: mockSelect });
    vi.spyOn(supabaseService, 'getClient').mockReturnValue({ from: mockFrom } as any);

    const allDefects = await staffService.getAllStaffDefects();
    expect(allDefects).toHaveLength(2);
    expect(allDefects.map((d) => d.defectId)).toContain('defect_gate-2023-ae_q15_remote1');
    expect(allDefects.map((d) => d.defectId)).toContain('defect_gate-2024-da_q3_local1');

    const remoteItem = allDefects.find((d) => d.defectId === 'defect_gate-2023-ae_q15_remote1');
    expect(remoteItem?.storageBackend).toBe('remote_db');

    const filtered = await staffService.getAllStaffDefects({ search: 'Blasius' });
    expect(filtered).toHaveLength(1);
    expect(filtered[0].questionId).toBe('gate-2023-ae-q15');
  });

  it('updates remote-only defect status in Supabase when not present in localStorage and fails closed for non-staff', async () => {
    const authSpy = vi.spyOn(staffService, 'getStaffAuthStatus');
    authSpy.mockResolvedValueOnce({ isStaff: false, role: null, permissions: [] });

    const denied = await staffService.updateDefectStatus('defect_gate-2023-ae_q15_remote1', 'approved', 'student_1');
    expect(denied).toBe(false);

    authSpy.mockResolvedValue({ isStaff: true, role: 'ADMIN', permissions: ['can_manage_content'] });

    const mockUpdateEq = vi.fn().mockResolvedValue({ error: null });
    const mockUpdate = vi.fn().mockReturnValue({ eq: mockUpdateEq });
    const mockMaybeSingle = vi.fn().mockResolvedValue({ data: remoteDefectRow, error: null });
    const mockSelectEq = vi.fn().mockReturnValue({ maybeSingle: mockMaybeSingle });
    const mockSelect = vi.fn().mockReturnValue({ eq: mockSelectEq });
    const mockFrom = vi.fn().mockReturnValue({ select: mockSelect, update: mockUpdate });
    vi.spyOn(supabaseService, 'getClient').mockReturnValue({ from: mockFrom } as any);

    const updated = await staffService.updateDefectStatus(
      'defect_gate-2023-ae_q15_remote1',
      'queued_for_repair',
      'staff_reviewer_1'
    );
    expect(updated).toBe(true);
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'queued_for_repair' })
    );
    expect(mockUpdateEq).toHaveBeenCalledWith('defect_id', 'defect_gate-2023-ae_q15_remote1');
  });

  it('renders Staff Reported Questions tab in StaffDashboardScreen and jumps to Paper Testing', async () => {
    vi.spyOn(supabaseService, 'getClient').mockReturnValue(null);
    vi.spyOn(staffService, 'getStaffAuthStatus').mockResolvedValue({
      isStaff: true,
      role: 'SUPER_ADMIN',
      permissions: ['can_manage_content'],
    });
    vi.spyOn(communityService, 'getPosts').mockResolvedValue({ posts: [], total: 0 } as any);
    vi.spyOn(superAdminService, 'listMyWorkAssignments').mockResolvedValue({ success: true, data: [] });
    vi.spyOn(staffService, 'getAllStaffDefects').mockResolvedValue([
      {
        ...localUnsyncedDefect,
        defectId: remoteDefectRow.defect_id,
        paperId: remoteDefectRow.paper_id,
        questionId: remoteDefectRow.question_id,
        questionNumber: remoteDefectRow.question_number,
        defectCategory: 'RENDERING_OR_NAVIGATION_PROBLEM',
        defectDescription: remoteDefectRow.defect_description,
        questionSnapshot: remoteDefectRow.question_snapshot,
        storageBackend: 'remote_db',
      },
    ]);

    render(<StaffDashboardScreen user={verifiedStaffUser} onNavigate={vi.fn()} />);

    const tabBtn = await screen.findByTestId('staff-portal-tab-staff-defects');
    await waitFor(() => {
      expect(tabBtn.textContent).toContain('Staff Reported Questions (1)');
    });
    fireEvent.click(tabBtn);

    await waitFor(() => {
      expect(screen.getByTestId('staff-reported-questions-panel')).toBeDefined();
      expect(screen.getByText('problem with ui math rendering')).toBeDefined();
      expect(screen.getByText('gate-2023-ae-q15')).toBeDefined();
      expect(screen.getByText('Shared DB')).toBeDefined();
    });

    fireEvent.click(screen.getByRole('button', { name: /Open in Paper Testing/i }));
    await waitFor(() => {
      expect(window.location.hash).toContain('paper-testing#gate-2023-ae');
    });
  });

  it('filters defects cleanly inside StaffReportedQuestionsPanel and triggers triage callbacks', async () => {
    const onUpdateStatus = vi.fn().mockResolvedValue(undefined);
    const onOpenInPaperTesting = vi.fn();

    render(
      <StaffReportedQuestionsPanel
        defects={[
          localUnsyncedDefect,
          {
            ...localUnsyncedDefect,
            defectId: 'defect_approved_1',
            paperId: 'gate-2023-ae',
            questionId: 'gate-2023-ae-q1',
            questionNumber: 1,
            defectCategory: 'RENDERING_OR_NAVIGATION_PROBLEM',
            defectDescription: 'Fixed formatting bug',
            status: 'approved',
            storageBackend: 'remote_db',
          },
        ]}
        isLoading={false}
        error={null}
        updatingDefectId={null}
        onRefresh={vi.fn()}
        onUpdateStatus={onUpdateStatus}
        onOpenInPaperTesting={onOpenInPaperTesting}
      />
    );

    expect(screen.getByTestId('staff-defects-total-count').textContent).toBe('2');
    expect(screen.getByTestId('staff-defects-unresolved-count').textContent).toBe('1');

    fireEvent.change(screen.getByLabelText('Filter defects by status'), { target: { value: 'reported' } });
    expect(screen.queryByText('Fixed formatting bug')).toBeNull();
    expect(screen.getByText('Answer key says B instead of C')).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: /Queue Repair/i }));
    await waitFor(() => {
      expect(onUpdateStatus).toHaveBeenCalledWith('defect_gate-2024-da_q3_local1', 'queued_for_repair');
    });
  });
});
