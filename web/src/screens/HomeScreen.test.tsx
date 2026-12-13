import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { HomeScreen } from './HomeScreen';
import { UserProfile, DailyInsight } from '../types';
import * as statsService from '../services/platformStatsService';

const mockProfile: UserProfile = {
  uid: 'user-123',
  fullName: 'Arjun Sharma',
  email: 'arjun@example.com',
  phoneNumber: '9876543210',
  role: 'STUDENT',
  createdAt: 1700000000000,
};

const mockDailyInsight: DailyInsight = {
  title: 'Optimize Time Management',
  summary: 'Practice Section B to improve speed on mathematical questions.',
  dateStr: 'Sep 26, 2026',
  focusArea: 'Engineering Mathematics',
};

describe('HomeScreen Component', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('shows calm guided HomeScreen by default and reveals live platform statistics and Daily Insight on expand', () => {
    vi.spyOn(statsService, 'usePlatformStats').mockReturnValue({
      stats: {
        registeredStudents: 12500,
        testsTaken: 89400,
        availablePapers: 285,
      },
      isLoading: false,
      error: null,
      refresh: vi.fn(),
    });

    render(
      <HomeScreen
        tests={[]}
        profile={mockProfile}
        streakCount={5}
        dailyTasks={[]}
        dailyInsight={mockDailyInsight}
        onToggleTask={vi.fn()}
        onOpenCreateModal={vi.fn()}
        onStartTest={vi.fn()}
        onEditTest={vi.fn()}
        onDeleteTest={vi.fn()}
      />
    );

    // Verify Welcome header and streamlined two-action layout
    expect(screen.getByText(/Welcome back, Arjun Sharma/i)).toBeDefined();
    expect(screen.getByText('Practice by Exam or Topic')).toBeDefined();
    expect(screen.getByText('Create Test from Notes')).toBeDefined();

    // Insights, checklist & platform stats start collapsed to keep Home uncluttered
    expect(screen.queryByText('Platform Statistics')).toBeNull();
    const toggleBtn = screen.getByRole('button', { name: /Daily Coach, Checklist & Platform Stats/i });
    fireEvent.click(toggleBtn);

    // Verify Platform Statistics Strip is present once expanded
    expect(screen.getByText('Platform Statistics')).toBeDefined();
    expect(screen.getByTestId('stat-registered-students').textContent).toBe('12,500');
    expect(screen.getByTestId('stat-tests-taken').textContent).toBe('89,400');
    expect(screen.getByTestId('stat-available-papers').textContent).toBe('285');

    // Verify Daily Insight card is rendered
    expect(screen.getByText('Optimize Time Management')).toBeDefined();
  });

  it('switches to focused GATE DA preparation card when selecting GATE DA goal', () => {
    const onChangeExamFocus = vi.fn();
    const onGateDaPrep = vi.fn();

    render(
      <HomeScreen
        tests={[]}
        profile={mockProfile}
        streakCount={5}
        dailyTasks={[]}
        dailyInsight={mockDailyInsight}
        onToggleTask={vi.fn()}
        onOpenCreateModal={vi.fn()}
        onStartTest={vi.fn()}
        onEditTest={vi.fn()}
        onDeleteTest={vi.fn()}
        onGateDaPrep={onGateDaPrep}
        onChangeExamFocus={onChangeExamFocus}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'GATE DA' }));
    expect(onChangeExamFocus).toHaveBeenCalledWith('gate-da');
    expect(screen.getByText('Continue GATE DA Prep')).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: /Open GATE DA Hub/i }));
    expect(onGateDaPrep).toHaveBeenCalledTimes(1);
  });
});
