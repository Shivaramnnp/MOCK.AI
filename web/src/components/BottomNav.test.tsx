/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { BottomNav } from './BottomNav';

describe('BottomNav simplified 4-tab layout', () => {
  afterEach(() => {
    cleanup();
  });

  it('shows 4 primary tabs and reveals secondary tools under More', () => {
    const onNavigate = vi.fn();
    render(<BottomNav currentRoute="home" onNavigate={onNavigate} isStaff={false} />);

    expect(screen.getByRole('button', { name: /^Home$/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Explore$/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Analytics$/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^More$/i })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Community$/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Classroom$/i })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /^More$/i }));
    expect(screen.getByRole('button', { name: /^Community$/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Classroom$/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Profile$/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Settings$/i })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /^Staff Portal$/i })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /^Community$/i }));
    expect(onNavigate).toHaveBeenCalledWith('community');
  });

  it('exposes Staff Portal inside More menu only for staff', () => {
    const onNavigate = vi.fn();
    render(<BottomNav currentRoute="home" onNavigate={onNavigate} isStaff={true} />);

    fireEvent.click(screen.getByRole('button', { name: /^More$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Staff Portal$/i }));
    expect(onNavigate).toHaveBeenCalledWith('staff');
  });
});
