/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { SourceSelectorModal } from './SourceSelectorModal';

describe('SourceSelectorModal progressive disclosure', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders 3 primary sources initially and expands 7 advanced formats on demand', () => {
    const onSelectSource = vi.fn();
    const onClose = vi.fn();

    render(
      <SourceSelectorModal
        isOpen={true}
        onClose={onClose}
        onSelectSource={onSelectSource}
      />
    );

    expect(screen.getByText('Topic Name')).toBeTruthy();
    expect(screen.getByText('PDF Document')).toBeTruthy();
    expect(screen.getByText('YouTube Video')).toBeTruthy();

    expect(screen.queryByText('JSON Data')).toBeNull();
    expect(screen.queryByText('Manual Entry')).toBeNull();

    const moreBtn = screen.getByRole('button', { name: /More input formats/i });
    fireEvent.click(moreBtn);

    expect(screen.getByText('Word / PPT')).toBeTruthy();
    expect(screen.getByText('Web URL')).toBeTruthy();
    expect(screen.getByText('JSON Data')).toBeTruthy();
    expect(screen.getByText('Manual Entry')).toBeTruthy();

    fireEvent.click(screen.getByText('Topic Name'));
    expect(onSelectSource).toHaveBeenCalledWith('Topic');
    expect(onClose).toHaveBeenCalled();
  });
});
