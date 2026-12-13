import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { TestPlayerScreen } from './TestPlayerScreen';
import { Question } from '../types';

const sampleQuestions: Question[] = [
  {
    id: 'q1',
    questionText: 'What is 2 + 2?',
    options: ['1', '2', '3', '4'],
    correctAnswerIndex: 3,
    explanation: '2 + 2 = 4',
    verificationStatus: 'VERIFIED',
  },
  {
    id: 'q2',
    questionText: 'What is 3 + 3?',
    options: ['5', '6', '7', '8'],
    correctAnswerIndex: 1,
    explanation: '3 + 3 = 6',
    verificationStatus: 'VERIFIED',
  },
];

describe('TestPlayerScreen regressions', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('preserves selected answers when timer expires and auto-submits once', () => {
    const onSubmit = vi.fn();
    render(
      <TestPlayerScreen
        testId="test_timer_1"
        title="Timer Test"
        category="Math"
        questions={sampleQuestions}
        timerDurationSeconds={3}
        onExit={vi.fn()}
        onSubmit={onSubmit}
      />
    );

    fireEvent.click(screen.getByText('4'));
    fireEvent.click(screen.getByText('Next Question'));
    fireEvent.click(screen.getByText('6'));

    act(() => {
      vi.advanceTimersByTime(3500);
    });

    expect(onSubmit).toHaveBeenCalledTimes(1);
    const submitted = onSubmit.mock.calls[0][0];
    expect(submitted.userAnswers).toEqual({ 0: 3, 1: 1 });
    expect(submitted.currentIndex).toBe(1);
    expect(submitted.timeRemainingSeconds).toBe(0);
    expect(submitted.elapsedSeconds).toBe(3);
  });

  it('displays [M] bookmark shortcut hint matching keydown handler and ignores keys during modals', () => {
    render(
      <TestPlayerScreen
        testId="test_kb_1"
        title="Keyboard Test"
        category="Math"
        questions={sampleQuestions}
        timerDurationSeconds={0}
        onExit={vi.fn()}
        onSubmit={vi.fn()}
      />
    );

    expect(screen.getByText(/\[M\] to bookmark/i)).toBeTruthy();
    expect(screen.queryByText(/\[B\] to bookmark/i)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Report Question 1/i }));
    fireEvent.keyDown(window, { key: 'a' });

    const cancelBtn = screen.queryByRole('button', { name: /Cancel/i });
    if (cancelBtn) fireEvent.click(cancelBtn);
    expect(document.body.textContent).toContain('0 / 2 Answered');
  });
});
