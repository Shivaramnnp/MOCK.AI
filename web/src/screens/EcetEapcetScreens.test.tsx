import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { ExploreScreen } from './ExploreScreen';
import { ExamDetailScreen } from './ExamDetailScreen';
import { TopicPracticeScreen } from './TopicPracticeScreen';

describe('AP/TG ECET & AP/TG EAPCET UI Surfaces', () => {
  afterEach(() => {
    cleanup();
  });

  it('displays 4 separate cards (AP ECET, TG ECET, AP EAPCET, TG EAPCET) in ExploreScreen under State Entrance', () => {
    const onSelectExam = vi.fn();
    render(<ExploreScreen onSelectExam={onSelectExam} />);

    fireEvent.click(screen.getByRole('button', { name: 'State Entrance' }));

    expect(screen.getByText('AP ECET')).toBeTruthy();
    expect(screen.getByText('TG ECET')).toBeTruthy();
    expect(screen.getByText('AP EAPCET')).toBeTruthy();
    expect(screen.getByText('TG EAPCET')).toBeTruthy();

    fireEvent.click(screen.getByText('AP EAPCET'));
    expect(onSelectExam).toHaveBeenCalledWith('ap-eapcet');
  });

  it('shows accurate ECET/EAPCET pattern specs (+1 / 0 negative marking) and import notice in ExamDetailScreen', () => {
    render(
      <ExamDetailScreen
        examId="tg-ecet"
        onBack={vi.fn()}
        onStartPaper={vi.fn()}
      />
    );

    expect(
      screen.getByRole('heading', { name: /Telangana Engineering Common Entrance Test.*TG ECET/i })
    ).toBeTruthy();
    expect(screen.getByText('200 MCQs')).toBeTruthy();
    expect(screen.getByText('180 Minutes')).toBeTruthy();
    expect(screen.getByText('+1 / 0 Marks')).toBeTruthy();
    expect(screen.getByText(/Previous-Year Papers \(11\)/i)).toBeTruthy();

    cleanup();
    render(
      <ExamDetailScreen
        examId="ap-eapcet"
        onBack={vi.fn()}
        onStartPaper={vi.fn()}
      />
    );
    expect(
      screen.getByRole('heading', { name: /Andhra Pradesh Engineering, Agriculture & Pharmacy.*AP EAPCET/i })
    ).toBeTruthy();
    expect(screen.getByText('160 MCQs')).toBeTruthy();
    expect(screen.getByText('180 Minutes')).toBeTruthy();
    expect(screen.getByText('+1 / 0 Marks')).toBeTruthy();
    expect(screen.getByText(/No papers imported yet for AP EAPCET/i)).toBeTruthy();
  });

  it('renders ECET engineering branch selector (CSE, ECE, EEE, MECH, CIVIL) in TopicPracticeScreen', () => {
    render(
      <TopicPracticeScreen
        initialExamId="ap-ecet"
        onBack={vi.fn()}
        onStartTest={vi.fn()}
      />
    );

    expect(screen.getByText(/ECET Diploma Engineering Branch/i)).toBeTruthy();
    expect(screen.getByText(/CSE — Computer Science & Engineering/i)).toBeTruthy();
    expect(screen.getByText(/ECE — Electronics & Communication Engineering/i)).toBeTruthy();
    expect(screen.getByText(/EEE — Electrical & Electronics Engineering/i)).toBeTruthy();
    expect(screen.getByText(/MECH — Mechanical Engineering/i)).toBeTruthy();
    expect(screen.getByText(/CIVIL — Civil Engineering/i)).toBeTruthy();
  });
});
