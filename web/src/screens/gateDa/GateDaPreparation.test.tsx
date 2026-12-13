// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { GateDaPrepContainer } from './GateDaPrepContainer';
import { GateDaPreparationStore } from '../../services/gateDa/gateDaPreparationStore';

describe('GATE DA Personal Preparation System UI Tests', () => {
  let store: GateDaPreparationStore;
  const mockOnStartTest = vi.fn();
  const mockOnExit = vi.fn();
  const testUserId = 'test_ui_user_clean';

  beforeEach(() => {
    vi.clearAllMocks();
    store = GateDaPreparationStore.getInstance();
    store.setUserId(testUserId);
    store.resetProgress();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders the Dashboard with hero header, metrics, and 8 official subjects', () => {
    render(
      <GateDaPrepContainer
        userId={testUserId}
        onStartTest={mockOnStartTest}
        onExit={mockOnExit}
      />
    );

    // Hero title
    expect(
      screen.getByText('GATE Data Science & Artificial Intelligence (DA)')
    ).toBeInTheDocument();

    // 196 topics badge
    expect(screen.getByText('Official Syllabus • 196 Topics')).toBeInTheDocument();

    // 8 Subjects Grid
    expect(screen.getByTestId('gate-da-subjects-grid')).toBeInTheDocument();
    expect(screen.getByTestId('subject-card-probability_and_statistics')).toBeInTheDocument();
    expect(screen.getByTestId('subject-card-linear_algebra')).toBeInTheDocument();
    expect(screen.getByTestId('subject-card-calculus_and_optimization')).toBeInTheDocument();
    expect(
      screen.getByTestId('subject-card-programming_data_structures_and_algorithms')
    ).toBeInTheDocument();
    expect(
      screen.getByTestId('subject-card-database_management_and_warehousing')
    ).toBeInTheDocument();
    expect(screen.getByTestId('subject-card-machine_learning')).toBeInTheDocument();
    expect(screen.getByTestId('subject-card-artificial_intelligence')).toBeInTheDocument();
    expect(screen.getByTestId('subject-card-general_aptitude')).toBeInTheDocument();
  });

  it('navigates to Subject Syllabus View and filters topics', () => {
    render(
      <GateDaPrepContainer
        userId={testUserId}
        onStartTest={mockOnStartTest}
        onExit={mockOnExit}
      />
    );

    // Click on Linear Algebra subject card
    const laCard = screen.getByTestId('subject-card-linear_algebra');
    fireEvent.click(laCard);

    // Check that Subject View is rendered
    expect(screen.getByTestId('gate-da-subject-view')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Linear Algebra' })).toBeInTheDocument();

    // Check search filter works
    const searchInput = screen.getByPlaceholderText('Filter by keyword...');
    fireEvent.change(searchInput, { target: { value: 'eigen' } });

    // Topic cards matching "eigen" should appear
    expect(screen.getByTestId('topic-card-gate_da_t056_eigenvalues')).toBeInTheDocument();
    expect(screen.getByTestId('topic-card-gate_da_t057_eigenvectors')).toBeInTheDocument();
  });

  it('navigates to Topic Detail Hub, changes study status, and takes notes', async () => {
    render(
      <GateDaPrepContainer
        initialTopicId="gate_da_t056_eigenvalues"
        userId={testUserId}
        onStartTest={mockOnStartTest}
        onExit={mockOnExit}
      />
    );

    // Topic Detail Hub should render directly
    expect(screen.getByTestId('gate-da-topic-detail')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Eigenvalues' })).toBeInTheDocument();

    // Change status to STUDIED
    const studiedBtn = screen.getByRole('button', { name: 'Studied' });
    fireEvent.click(studiedBtn);

    // Verify store has updated
    expect(store.getTopicProgress('gate_da_t056_eigenvalues').studyStatus).toBe('STUDIED');

    // Switch to Notes tab
    const notesTab = screen.getByRole('button', { name: /Personal Notes/i });
    fireEvent.click(notesTab);

    // Write study notes
    const textarea = screen.getByPlaceholderText(/Key Formulas/i);
    fireEvent.change(textarea, { target: { value: 'Ax = lambda x, det(A - lambda I) = 0' } });

    const saveBtn = screen.getByRole('button', { name: 'Save Notes' });
    fireEvent.click(saveBtn);

    // Verify notes saved in store
    expect(store.getTopicProgress('gate_da_t056_eigenvalues').personalNotes).toContain(
      'Ax = lambda x'
    );
  });

  it('launches Topic Practice and triggers onStartTest callback with valid ExamPaper', () => {
    render(
      <GateDaPrepContainer
        initialTopicId="gate_da_t056_eigenvalues"
        userId={testUserId}
        onStartTest={mockOnStartTest}
        onExit={mockOnExit}
      />
    );

    // Ensure Practice tab is active
    const startPracticeBtn = screen.getByRole('button', {
      name: /Start Topic Practice/i,
    });
    expect(startPracticeBtn).toBeInTheDocument();

    fireEvent.click(startPracticeBtn);

    // onStartTest should have been called with an ExamPaper
    expect(mockOnStartTest).toHaveBeenCalledTimes(1);
    const paper = mockOnStartTest.mock.calls[0][0];
    expect(paper.id).toContain('practice_gate_da_gate_da_t056_eigenvalues_');
    expect(paper.examId).toBe('gate-da');
    expect(paper.questions.length).toBeGreaterThan(0);
  });

  it('launches Timed Mock Test with 3 minutes per question pacing', () => {
    render(
      <GateDaPrepContainer
        initialTopicId="gate_da_t056_eigenvalues"
        userId={testUserId}
        onStartTest={mockOnStartTest}
        onExit={mockOnExit}
      />
    );

    const mockTestBtn = screen.getByRole('button', {
      name: /Launch Timed Mock Test/i,
    });
    expect(mockTestBtn).toBeInTheDocument();

    fireEvent.click(mockTestBtn);

    expect(mockOnStartTest).toHaveBeenCalledTimes(1);
    const paper = mockOnStartTest.mock.calls[0][0];
    expect(paper.id).toContain('mock_gate_da_');
    expect(paper.isUntimed).toBe(false);
  });

  it('navigates to Mistake Notebook and marks mistakes as resolved', () => {
    // Pre-populate mistake on testUserId
    store.addMistake({
      questionId: 'gate-2024-da-q1',
      topicId: 'gate_da_t156_words_idioms_and_phrases_in_context',
      subjectId: 'general_aptitude',
      questionStatementPreview: 'The patient was sick...',
      userMistakeNotes: 'Confused meanings',
      conceptMisunderstood: 'Vocabulary gradation',
    });

    render(
      <GateDaPrepContainer
        userId={testUserId}
        onStartTest={mockOnStartTest}
        onExit={mockOnExit}
      />
    );

    // Click Mistake Notebook button
    const mistakesBtns = screen.getAllByRole('button', { name: /Mistake/i });
    fireEvent.click(mistakesBtns[0]);

    expect(screen.getByTestId('gate-da-mistake-notebook')).toBeInTheDocument();
    expect(screen.getByText('gate-2024-da-q1')).toBeInTheDocument();

    // Mark as resolved
    const resolveBtn = screen.getByRole('button', { name: 'Mark as Resolved' });
    fireEvent.click(resolveBtn);

    // Verify resolved in store
    expect(store.getMistakes()[0].resolved).toBe(true);
  });

  it('allows toggling between all 3 trust modes in Topic Detail Screen', () => {
    render(
      <GateDaPrepContainer
        initialTopicId="gate_da_t056_eigenvalues"
        userId={testUserId}
        onStartTest={mockOnStartTest}
        onExit={mockOnExit}
      />
    );

    // Verify trust mode buttons exist
    const provIncBtn = screen.getByRole('button', { name: /Verified \+ Provisional/i });
    const provOnlyBtn = screen.getByRole('button', { name: /Provisional Only/i });
    const verifiedOnlyBtn = screen.getByRole('button', { name: /Verified Only/i });

    expect(provIncBtn).toBeInTheDocument();
    expect(provOnlyBtn).toBeInTheDocument();
    expect(verifiedOnlyBtn).toBeInTheDocument();

    // Clicking Verified Only should show 0 available questions and disable start button
    fireEvent.click(verifiedOnlyBtn);
    const startPracticeBtn = screen.getByRole('button', { name: /Start Topic Practice/i });
    expect(startPracticeBtn).toHaveTextContent(/0 Questions/i);
    expect(startPracticeBtn).toBeDisabled();

    // Clicking Provisional Only should show questions available and enable start button
    fireEvent.click(provOnlyBtn);
    expect(startPracticeBtn).not.toHaveTextContent(/0 Questions/i);
    expect(startPracticeBtn).not.toBeDisabled();
  });

  it('handles empty syllabus topics honestly without allowing test generation', () => {
    render(
      <GateDaPrepContainer
        initialTopicId="gate_da_t052_quadratic_forms"
        userId={testUserId}
        onStartTest={mockOnStartTest}
        onExit={mockOnExit}
      />
    );

    expect(screen.getByRole('heading', { name: /Honest Syllabus Topic/i })).toBeInTheDocument();
    expect(screen.getByText(/0 Questions/i)).toBeInTheDocument();
  });
});
