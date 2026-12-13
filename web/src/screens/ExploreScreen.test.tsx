/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ExploreScreen } from './ExploreScreen';

describe('ExploreScreen clean layout & focus goal', () => {
  afterEach(() => {
    cleanup();
  });

  it('hides Coming Soon exams and banner clutter by default until Show Upcoming is clicked', () => {
    render(<ExploreScreen onSelectExam={vi.fn()} />);

    expect(screen.getByText('SSC CHSL')).toBeTruthy();
    expect(screen.getByText('GATE')).toBeTruthy();
    expect(screen.queryByText('Coming Soon')).toBeNull();
    expect(screen.queryByText(/explore_banner/i)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Show Upcoming/i }));
    expect(screen.getAllByText('Coming Soon').length).toBeGreaterThan(0);
  });

  it('displays active GATE DA focus bar with shortcut when examFocus is gate-da', () => {
    const onOpenGateDaPrep = vi.fn();
    render(
      <ExploreScreen
        onSelectExam={vi.fn()}
        examFocus="gate-da"
        onOpenGateDaPrep={onOpenGateDaPrep}
      />
    );

    expect(screen.getByText(/Goal: GATE DA/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Open GATE DA Hub/i }));
    expect(onOpenGateDaPrep).toHaveBeenCalledTimes(1);
  });
});
