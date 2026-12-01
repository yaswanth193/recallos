import React from 'react';
import { useRecallStore } from '../../store/useRecallStore';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../common/Button';
import { SearchInput } from '../common/SearchInput';
import {
  Brain,
  PlusCircle,
  Code2,
  Flame,
  Database,
  User,
  LogIn,
  Sun,
  Moon,
} from 'lucide-react';

export const Header = () => {
  const {
    searchQuery,
    setSearchQuery,
    setCaptureModalOpen,
    setSyllabusModalOpen,
    setDatabaseModalOpen,
    setAuthModalOpen,
    userStats,
    theme,
    toggleTheme,
  } = useRecallStore();

  const { user, isAuthenticated } = useAuth();

  return (
    <header className="sticky top-0 z-30 w-full glass-panel border-b border-slate-200 dark:border-slate-800/60 px-4 sm:px-6 py-3.5 backdrop-blur-xl bg-white/90 dark:bg-[#0C1017]/90 transition-colors duration-200">
      <div className="flex items-center justify-between gap-4">
        {/* Brand identity - Peaceful & Modern */}
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-teal-500/10 dark:bg-teal-500/20 border border-teal-500/30 text-teal-600 dark:text-teal-400 shadow-sm">
            <Brain className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 font-sans">
                Recall<span className="text-teal-600 dark:text-teal-400">OS</span>
              </h1>
              <span className="hidden md:inline-flex px-2 py-0.5 text-[10px] uppercase font-bold tracking-wider rounded-md bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-300 border border-teal-200 dark:border-teal-500/20">
                Learning Intelligence
              </span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 hidden lg:block font-medium">
              Your learning is scattered. Your knowledge shouldn't be.
            </p>
          </div>
        </div>

        {/* Global Search */}
        <div className="hidden sm:block flex-1 max-w-md mx-2">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            onClear={() => setSearchQuery('')}
            placeholder="Search vault, concepts, notes, citations..."
          />
        </div>

        {/* Action Controls, Database & Auth */}
        <div className="flex items-center gap-2.5">
          {/* Bright / Dark Mode Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to Bright mode' : 'Switch to Dark mode'}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all shadow-sm bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-900/90 dark:text-amber-300 dark:border-slate-700/80 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400 animate-spin-slow" />
                <span className="hidden sm:inline font-bold">Bright</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-indigo-600" />
                <span className="hidden sm:inline font-bold">Dark</span>
              </>
            )}
          </button>

          {/* Supabase Database Button */}
          <button
            type="button"
            onClick={() => setDatabaseModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-300 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/25 hover:opacity-90 transition shadow-sm"
          >
            <Database className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className="hidden sm:inline">Database:</span> Supabase
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          </button>

          {/* User Auth Profile / Sign In Button */}
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition shadow-sm ${
              isAuthenticated
                ? 'bg-teal-50 text-teal-800 border-teal-300 dark:bg-teal-500/10 dark:text-teal-300 dark:border-teal-500/30 hover:opacity-90'
                : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50 dark:bg-slate-900/90 dark:text-slate-300 dark:border-slate-700/80 dark:hover:text-white dark:hover:bg-slate-800'
            }`}
          >
            {isAuthenticated ? (
              <>
                <User className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                <span className="max-w-[100px] truncate">
                  {user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Yaswanth'}
                </span>
              </>
            ) : (
              <>
                <LogIn className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
                <span>Sign In</span>
              </>
            )}
          </button>

          {/* Learning Streak */}
          <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-xs shadow-sm">
            <Flame className="w-4 h-4 text-amber-500" />
            <span className="font-bold text-slate-800 dark:text-slate-200">{userStats.streakDays}d Streak</span>
          </div>

          {/* Quick Capture Button */}
          <Button
            variant="primary"
            size="sm"
            icon={PlusCircle}
            onClick={() => setCaptureModalOpen(true)}
          >
            <span className="hidden xs:inline">Capture</span> Resource
          </Button>
        </div>
      </div>
    </header>
  );
};
