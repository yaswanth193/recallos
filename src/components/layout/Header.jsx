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
  } = useRecallStore();

  const { user, isAuthenticated } = useAuth();

  return (
    <header className="sticky top-0 z-30 w-full glass-panel border-b border-slate-800/60 px-4 sm:px-6 py-3.5 backdrop-blur-xl bg-[#0C1017]/90">
      <div className="flex items-center justify-between gap-4">
        {/* Brand identity - Peaceful & Minimalist */}
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-teal-500/10 border border-teal-500/30 text-teal-400">
            <Brain className="w-5 h-5 text-teal-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-slate-100 font-sans">
                Recall<span className="text-teal-400">OS</span>
              </h1>
              <span className="hidden md:inline-flex px-2 py-0.5 text-[10px] uppercase font-semibold tracking-wider rounded-md bg-teal-500/10 text-teal-300 border border-teal-500/20">
                Learning Intelligence
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden lg:block">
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
          {/* Supabase Database Button */}
          <button
            type="button"
            onClick={() => setDatabaseModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 hover:bg-emerald-500/15 transition"
          >
            <Database className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Database:</span> Supabase
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
          </button>

          {/* User Auth Profile / Sign In Button */}
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
              isAuthenticated
                ? 'bg-teal-500/10 text-teal-300 border-teal-500/30 hover:bg-teal-500/20'
                : 'bg-slate-900/90 text-slate-300 border-slate-700/80 hover:text-white hover:bg-slate-800'
            }`}
          >
            {isAuthenticated ? (
              <>
                <User className="w-3.5 h-3.5 text-teal-400" />
                <span className="max-w-[100px] truncate">
                  {user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Yaswanth'}
                </span>
              </>
            ) : (
              <>
                <LogIn className="w-3.5 h-3.5 text-slate-400" />
                <span>Sign In</span>
              </>
            )}
          </button>

          {/* Learning Streak */}
          <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs">
            <Flame className="w-4 h-4 text-amber-400" />
            <span className="font-semibold text-slate-200">{userStats.streakDays}d Streak</span>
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
