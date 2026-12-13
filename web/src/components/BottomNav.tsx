import React, { useState } from 'react';
import { Home, School, LineChart, Compass, MessageSquare, ShieldCheck, MoreHorizontal, User, Settings, X } from 'lucide-react';
import { AppRoute } from '../types';

interface BottomNavProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  isStaff?: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({ currentRoute, onNavigate, isStaff = false }) => {
  const [moreOpen, setMoreOpen] = useState(false);

  const items: { label: string; route: AppRoute; icon: React.ComponentType<{ className?: string }> }[] = [
    { label: 'Home', route: 'home', icon: Home },
    { label: 'Explore', route: 'explore', icon: Compass },
    { label: 'Analytics', route: 'analytics', icon: LineChart },
  ];

  const isMoreRoute =
    currentRoute === 'community' ||
    currentRoute === 'classroom' ||
    currentRoute === 'profile' ||
    currentRoute === 'settings' ||
    currentRoute === 'staff';

  const handleMoreSelect = (route: AppRoute) => {
    setMoreOpen(false);
    onNavigate(route);
  };

  return (
    <>
      {moreOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/30 backdrop-blur-[1px]"
          onClick={() => setMoreOpen(false)}
          aria-hidden="true"
        />
      )}

      {moreOpen && (
        <div
          role="menu"
          aria-label="More destinations"
          className="md:hidden fixed bottom-20 right-3 z-50 w-56 rounded-2xl bg-white dark:bg-darkSurface-elev2 border border-surface-border dark:border-darkSurface-border shadow-2xl p-2 space-y-1 animate-in fade-in slide-in-from-bottom-2 duration-150"
        >
          <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-surface-border dark:border-darkSurface-border mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-surface-muted dark:text-darkSurface-muted">
              More Tools
            </span>
            <button
              type="button"
              onClick={() => setMoreOpen(false)}
              aria-label="Close more menu"
              className="p-1 rounded-lg text-surface-muted hover:text-surface-text dark:hover:text-darkSurface-text"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => handleMoreSelect('community')}
            className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold flex items-center gap-2.5 text-surface-text dark:text-darkSurface-text hover:bg-surface-elev2 dark:hover:bg-darkSurface-elev3"
          >
            <MessageSquare className="w-4 h-4 text-brand-primary" />
            <span>Community</span>
          </button>
          <button
            type="button"
            onClick={() => handleMoreSelect('classroom')}
            className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold flex items-center gap-2.5 text-surface-text dark:text-darkSurface-text hover:bg-surface-elev2 dark:hover:bg-darkSurface-elev3"
          >
            <School className="w-4 h-4 text-brand-variant" />
            <span>Classroom</span>
          </button>
          <button
            type="button"
            onClick={() => handleMoreSelect('profile')}
            className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold flex items-center gap-2.5 text-surface-text dark:text-darkSurface-text hover:bg-surface-elev2 dark:hover:bg-darkSurface-elev3"
          >
            <User className="w-4 h-4 text-brand-primary" />
            <span>Profile</span>
          </button>
          <button
            type="button"
            onClick={() => handleMoreSelect('settings')}
            className="w-full px-3 py-2 rounded-xl text-left text-xs font-semibold flex items-center gap-2.5 text-surface-text dark:text-darkSurface-text hover:bg-surface-elev2 dark:hover:bg-darkSurface-elev3"
          >
            <Settings className="w-4 h-4 text-surface-muted" />
            <span>Settings</span>
          </button>
          {isStaff && (
            <button
              type="button"
              onClick={() => handleMoreSelect('staff')}
              className="w-full px-3 py-2 rounded-xl text-left text-xs font-bold flex items-center gap-2.5 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>Staff Portal</span>
            </button>
          )}
        </div>
      )}

      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-darkSurface-elev1/95 backdrop-blur-lg border-t border-surface-border dark:border-darkSurface-border safe-area-bottom shadow-2xl transition-all">
        <div className="flex items-center justify-around h-16 px-2">
          {items.map((item) => {
            const Icon = item.icon;
            const isSelected =
              currentRoute === item.route ||
              (item.route === 'explore' &&
                (currentRoute === 'explore_exam' ||
                  currentRoute === 'exam_results' ||
                  currentRoute === 'topic_practice' ||
                  currentRoute === 'gate_da_prep'));

            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onNavigate(item.route);
                }}
                className="flex flex-col items-center justify-center flex-1 py-1 group transition-all"
              >
                <div
                  className={`flex items-center justify-center transition-all duration-200 ${
                    isSelected
                      ? 'w-12 h-8 rounded-xl bg-gradient-to-r from-brand-primary to-brand-variant text-white shadow-md scale-105'
                      : 'w-10 h-7 text-surface-muted dark:text-darkSurface-muted group-hover:text-brand-primary'
                  }`}
                >
                  <Icon className={`w-5 h-5 transition-transform duration-200 ${isSelected ? 'scale-110' : ''}`} />
                </div>
                <span
                  className={`text-[10px] mt-1 transition-colors ${
                    isSelected
                      ? 'font-bold text-brand-primary'
                      : 'font-medium text-surface-muted dark:text-darkSurface-muted'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((prev) => !prev)}
            className="flex flex-col items-center justify-center flex-1 py-1 group transition-all"
          >
            <div
              className={`flex items-center justify-center transition-all duration-200 ${
                isMoreRoute || moreOpen
                  ? 'w-12 h-8 rounded-xl bg-gradient-to-r from-brand-primary to-brand-variant text-white shadow-md scale-105'
                  : 'w-10 h-7 text-surface-muted dark:text-darkSurface-muted group-hover:text-brand-primary'
              }`}
            >
              <MoreHorizontal className="w-5 h-5" />
            </div>
            <span
              className={`text-[10px] mt-1 transition-colors ${
                isMoreRoute || moreOpen
                  ? 'font-bold text-brand-primary'
                  : 'font-medium text-surface-muted dark:text-darkSurface-muted'
              }`}
            >
              More
            </span>
          </button>
        </div>
      </nav>
    </>
  );
};
