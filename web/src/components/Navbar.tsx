import React, { useState } from 'react';
import {
  Flame,
  Sun,
  Moon,
  Plus,
  User,
  Settings,
  LogOut,
  School,
  MessageSquare,
  ChevronDown,
  ShieldCheck,
  FileCheck,
  Crown,
} from 'lucide-react';
import { AppRoute, UserRole, UserProfile } from '../types';
import { NotificationBell } from './NotificationBell';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  streakCount: number;
  userRole: UserRole;
  onRoleChange?: (role: UserRole) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenCreateModal: () => void;
  userName?: string;
  onSignOut?: () => void;
  isStaff?: boolean;
  isSuperAdmin?: boolean;
  user?: UserProfile | null;
  onNavigateToCommunityPost?: (postId: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRoute,
  onNavigate,
  streakCount,
  userRole,
  onRoleChange,
  isDark,
  onToggleTheme,
  onOpenCreateModal,
  userName = 'Scholar',
  onSignOut,
  isStaff = false,
  isSuperAdmin = false,
  user = null,
  onNavigateToCommunityPost,
}) => {
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [moreDropdownOpen, setMoreDropdownOpen] = useState(false);

  const getInitials = (name?: string) => {
    if (!name) return 'SC';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const initials = getInitials(userName);

  const getRoleBadge = () => {
    switch (userRole) {
      case 'TEACHER':
        return { label: 'Teacher', emoji: '👨‍🏫', color: 'text-purple-400 bg-purple-500/10 border-purple-500/20' };
      case 'STUDENT':
        return { label: 'Student', emoji: '🎓', color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' };
      default:
        return { label: 'Learner', emoji: '📖', color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' };
    }
  };

  const badge = getRoleBadge();

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-white/85 dark:bg-darkSurface-elev1/90 border-b border-surface-border dark:border-darkSurface-border transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <div className="flex items-center gap-3 cursor-pointer select-none" onClick={() => onNavigate('home')}>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-primary to-brand-variant flex items-center justify-center shadow-glow text-white font-bold text-xl">
            M
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display font-extrabold text-xl tracking-tight bg-gradient-to-r from-brand-primary to-brand-variant bg-clip-text text-transparent">
                MOCK.AI
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-brand-primary/10 text-brand-primary border border-brand-primary/20">
                PRO
              </span>
            </div>
            <p className="text-[10px] text-surface-muted dark:text-darkSurface-muted hidden sm:block">
              AI Exam Engine
            </p>
          </div>
        </div>

        {/* Desktop Primary Navigation Links */}
        <nav className="hidden md:flex items-center gap-1">
          <button
            onClick={() => {
              setMoreDropdownOpen(false);
              setProfileDropdownOpen(false);
              onNavigate('home');
            }}
            className={`px-3.5 py-1.5 rounded-xl text-sm font-semibold transition-all ${
              currentRoute === 'home'
                ? 'bg-brand-primary/10 text-brand-primary shadow-sm'
                : 'text-surface-muted dark:text-darkSurface-muted hover:text-surface-text dark:hover:text-darkSurface-text hover:bg-surface-elev2/60 dark:hover:bg-darkSurface-elev2/60'
            }`}
          >
            Home
          </button>

          <button
            onClick={() => {
              setMoreDropdownOpen(false);
              setProfileDropdownOpen(false);
              onNavigate('explore');
            }}
            className={`px-3.5 py-1.5 rounded-xl text-sm font-semibold transition-all ${
              currentRoute === 'explore' ||
              currentRoute === 'explore_exam' ||
              currentRoute === 'exam_results' ||
              currentRoute === 'topic_practice' ||
              currentRoute === 'gate_da_prep'
                ? 'bg-brand-primary/10 text-brand-primary shadow-sm'
                : 'text-surface-muted dark:text-darkSurface-muted hover:text-surface-text dark:hover:text-darkSurface-text hover:bg-surface-elev2/60 dark:hover:bg-darkSurface-elev2/60'
            }`}
          >
            Explore
          </button>

          <button
            onClick={() => {
              setMoreDropdownOpen(false);
              setProfileDropdownOpen(false);
              onNavigate('analytics');
            }}
            className={`px-3.5 py-1.5 rounded-xl text-sm font-semibold transition-all ${
              currentRoute === 'analytics'
                ? 'bg-brand-primary/10 text-brand-primary shadow-sm'
                : 'text-surface-muted dark:text-darkSurface-muted hover:text-surface-text dark:hover:text-darkSurface-text hover:bg-surface-elev2/60 dark:hover:bg-darkSurface-elev2/60'
            }`}
          >
            Analytics
          </button>

          {/* Compact "More" dropdown for Community & Classroom */}
          <div className="relative">
            <button
              type="button"
              aria-expanded={moreDropdownOpen}
              aria-haspopup="menu"
              onClick={() => {
                setProfileDropdownOpen(false);
                setMoreDropdownOpen((prev) => !prev);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-sm font-semibold flex items-center gap-1 transition-all ${
                currentRoute === 'community' || currentRoute === 'classroom' || moreDropdownOpen
                  ? 'bg-brand-primary/10 text-brand-primary shadow-sm'
                  : 'text-surface-muted dark:text-darkSurface-muted hover:text-surface-text dark:hover:text-darkSurface-text hover:bg-surface-elev2/60 dark:hover:bg-darkSurface-elev2/60'
              }`}
            >
              <span>More</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${moreDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {moreDropdownOpen && (
              <div
                role="menu"
                className="absolute left-0 mt-2 w-48 rounded-2xl bg-white dark:bg-darkSurface-elev2 shadow-xl border border-surface-border dark:border-darkSurface-border py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150"
              >
                <button
                  type="button"
                  onClick={() => {
                    setMoreDropdownOpen(false);
                    onNavigate('community');
                  }}
                  className={`w-full px-4 py-2 text-left text-xs font-semibold flex items-center gap-2.5 transition-colors ${
                    currentRoute === 'community'
                      ? 'text-brand-primary bg-brand-primary/10'
                      : 'text-surface-text dark:text-darkSurface-text hover:bg-surface-elev2 dark:hover:bg-darkSurface-elev3'
                  }`}
                >
                  <MessageSquare className="w-4 h-4 text-brand-primary" />
                  <span>Community</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMoreDropdownOpen(false);
                    onNavigate('classroom');
                  }}
                  className={`w-full px-4 py-2 text-left text-xs font-semibold flex items-center gap-2.5 transition-colors ${
                    currentRoute === 'classroom'
                      ? 'text-brand-primary bg-brand-primary/10'
                      : 'text-surface-text dark:text-darkSurface-text hover:bg-surface-elev2 dark:hover:bg-darkSurface-elev3'
                  }`}
                >
                  <School className="w-4 h-4 text-brand-variant" />
                  <span>Classroom</span>
                </button>
              </div>
            )}
          </div>

          {isStaff && (
            <button
              onClick={() => {
                setMoreDropdownOpen(false);
                setProfileDropdownOpen(false);
                onNavigate('staff');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                currentRoute === 'staff'
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 shadow-sm'
                  : 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 border border-emerald-500/20'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Staff Portal</span>
            </button>
          )}

          {isSuperAdmin && (
            <button
              onClick={() => {
                setMoreDropdownOpen(false);
                setProfileDropdownOpen(false);
                onNavigate('super_admin');
              }}
              data-testid="navbar-super-admin-btn"
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                currentRoute === 'super_admin'
                  ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-amber-500/40 shadow-sm'
                  : 'text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 border border-amber-500/25'
              }`}
            >
              <Crown className="w-3.5 h-3.5 text-amber-500" />
              <span>Super Admin</span>
            </button>
          )}
        </nav>

        {/* Right Side Actions */}
        <div className="flex items-center gap-2">
          {/* Create Test CTA Button */}
          <button
            onClick={() => {
              setMoreDropdownOpen(false);
              setProfileDropdownOpen(false);
              onOpenCreateModal();
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-brand-primary to-brand-variant text-white text-xs sm:text-sm font-bold shadow-md hover:brightness-110 active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Create Test</span>
          </button>

          {/* Study Streak Badge */}
          <div
            title="Active Study Streak"
            className="flex items-center gap-1 px-2 py-1 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-500 font-bold text-xs select-none"
          >
            <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
            <span>{streakCount}d</span>
          </div>

          {/* User Notification Bell */}
          <NotificationBell user={user || null} onNavigateToPost={onNavigateToCommunityPost} />

          {/* Theme Toggle */}
          <button
            onClick={onToggleTheme}
            aria-label="Toggle theme"
            className="p-2 rounded-xl text-surface-muted dark:text-darkSurface-muted hover:bg-surface-elev2 dark:hover:bg-darkSurface-elev2 transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
          </button>

          {/* User Profile Avatar Dropdown */}
          <div className="relative">
            <button
              onClick={() => {
                setMoreDropdownOpen(false);
                setProfileDropdownOpen(!profileDropdownOpen);
              }}
              className="p-1 rounded-full border border-surface-border dark:border-darkSurface-border hover:border-brand-primary transition-all active:scale-95"
              aria-label="User menu"
            >
              <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-brand-primary to-brand-variant flex items-center justify-center text-white text-xs font-bold shadow-sm">
                {initials}
              </div>
            </button>

            {profileDropdownOpen && (
              <div
                className="absolute right-0 mt-2 w-56 rounded-2xl bg-white dark:bg-darkSurface-elev2 shadow-xl border border-surface-border dark:border-darkSurface-border py-2 z-50 animate-in fade-in zoom-in-95 duration-150"
                onClick={() => setProfileDropdownOpen(false)}
              >
                <div className="px-4 py-2 border-b border-surface-border dark:border-darkSurface-border flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-xs text-surface-text dark:text-darkSurface-text truncate">
                      {userName}
                    </p>
                    <p className="text-[11px] text-surface-muted dark:text-darkSurface-muted truncate">{userRole} Account</p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-semibold shrink-0 ${badge.color}`}
                  >
                    <span>{badge.emoji}</span>
                    <span>{badge.label}</span>
                  </span>
                </div>

                <button
                  onClick={() => onNavigate('profile')}
                  className="w-full px-4 py-2 text-left text-xs font-medium text-surface-text dark:text-darkSurface-text flex items-center gap-2.5 hover:bg-surface-elev2 dark:hover:bg-darkSurface-elev3 transition-colors"
                >
                  <User className="w-4 h-4 text-brand-primary" />
                  <span>Profile Overview</span>
                </button>

                <button
                  onClick={() => onNavigate('settings')}
                  className="w-full px-4 py-2 text-left text-xs font-medium text-surface-text dark:text-darkSurface-text flex items-center gap-2.5 hover:bg-surface-elev2 dark:hover:bg-darkSurface-elev3 transition-colors"
                >
                  <Settings className="w-4 h-4 text-brand-variant" />
                  <span>Settings & Preferences</span>
                </button>

                {isStaff && (
                  <div className="py-1 border-t border-b border-surface-border dark:border-darkSurface-border my-1 bg-emerald-500/5">
                    <p className="px-4 py-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      Staff Operations
                    </p>
                    <button
                      onClick={() => onNavigate('staff')}
                      className="w-full px-4 py-1.5 text-left text-xs font-semibold text-surface-text dark:text-darkSurface-text flex items-center gap-2.5 hover:bg-emerald-500/10 transition-colors"
                    >
                      <ShieldCheck className="w-4 h-4 text-emerald-500" />
                      <span>Moderation Queue</span>
                    </button>
                    <button
                      onClick={() => {
                        window.location.hash = 'staff#paper-testing';
                        onNavigate('staff');
                      }}
                      className="w-full px-4 py-1.5 text-left text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2.5 hover:bg-emerald-500/10 transition-colors"
                    >
                      <FileCheck className="w-4 h-4 text-emerald-500" />
                      <span>Paper Testing Centre</span>
                    </button>
                    {isSuperAdmin && (
                      <button
                        onClick={() => onNavigate('super_admin')}
                        className="w-full px-4 py-1.5 text-left text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-2.5 hover:bg-amber-500/10 transition-colors"
                      >
                        <Crown className="w-4 h-4 text-amber-500" />
                        <span>Super Admin Center</span>
                      </button>
                    )}
                  </div>
                )}

                {onSignOut && (
                  <div className="pt-1 mt-1 border-t border-surface-border dark:border-darkSurface-border">
                    <button
                      onClick={onSignOut}
                      className="w-full px-4 py-2 text-left text-xs font-bold text-red-600 dark:text-red-400 flex items-center gap-2.5 hover:bg-red-500/10 transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
