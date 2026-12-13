/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { Navbar } from './Navbar';

describe('Navbar', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders streamlined primary navigation items without a GATE DA button', () => {
    const onNavigate = vi.fn();
    render(
      <Navbar
        currentRoute="home"
        onNavigate={onNavigate}
        streakCount={3}
        userRole="TEACHER"
        isDark={false}
        onToggleTheme={vi.fn()}
        onOpenCreateModal={vi.fn()}
        isStaff={false}
      />
    );

    expect(screen.getByRole('button', { name: /^Home$/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Explore$/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Analytics$/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^More$/i })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /GATE DA/i })).toBeNull();
    // Community & Classroom live inside the More dropdown to keep the bar clean
    expect(screen.queryByRole('button', { name: /^Community$/i })).toBeNull();
  });

  it('navigates when primary tabs and More dropdown items are clicked', () => {
    const onNavigate = vi.fn();
    render(
      <Navbar
        currentRoute="explore"
        onNavigate={onNavigate}
        streakCount={1}
        userRole="LEARNER"
        isDark={false}
        onToggleTheme={vi.fn()}
        onOpenCreateModal={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /^Home$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Explore$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Analytics$/i }));

    // Open More menu to access Community & Classroom
    fireEvent.click(screen.getByRole('button', { name: /^More$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Community$/i }));

    fireEvent.click(screen.getByRole('button', { name: /^More$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Classroom$/i }));

    expect(onNavigate).toHaveBeenNthCalledWith(1, 'home');
    expect(onNavigate).toHaveBeenNthCalledWith(2, 'explore');
    expect(onNavigate).toHaveBeenNthCalledWith(3, 'analytics');
    expect(onNavigate).toHaveBeenNthCalledWith(4, 'community');
    expect(onNavigate).toHaveBeenNthCalledWith(5, 'classroom');
  });
});
