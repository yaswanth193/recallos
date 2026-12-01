/**
 * Dashboard Overview: Central Command Center for RecallOS
 * Demonstrates:
 * - Unit I: Array transformation & aggregation with reduce
 * - Unit II: Component composition with Card, Badge, and Stat widgets
 * - Unit III: Derived state & local/global sync
 * - Unit V: React Query client-server data synchronization
 */
import React, { useMemo, useEffect, useState } from 'react';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { ProgressBar } from '../../components/common/ProgressBar';
import { useRecallStore } from '../../store/useRecallStore';
import { apiService, getLocalDateKey } from '../../services/apiService';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNotification } from '../../context/NotificationContext';
import { useNavigate } from 'react-router-dom';
import {
  Compass,
  Cpu,
  FolderLock,
  Network,
  BotMessageSquare,
  Radar,
  HelpCircle,
  Clock,
  Flame,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  BookOpen,
  CalendarCheck2,
  Lightbulb,
  PlusCircle,
} from 'lucide-react';

export const DashboardView = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { addNotification } = useNotification();
  const { userStats, setCaptureModalOpen, incrementLearningTime } = useRecallStore();

  const [quickTilTitle, setQuickTilTitle] = useState('');
  const [quickTilTakeaway, setQuickTilTakeaway] = useState('');

  const { data: resources = [], refetch: refetchResources } = useQuery({
    queryKey: ['resources'],
    queryFn: apiService.getResources,
  });

  const { data: concepts = [], refetch: refetchConcepts } = useQuery({
    queryKey: ['concepts'],
    queryFn: apiService.getConcepts,
  });

  const todayKey = useMemo(() => getLocalDateKey(), []);
  const { data: todayData, refetch: refetchToday } = useQuery({
    queryKey: ['dailyLearnings', todayKey],
    queryFn: () => apiService.getDailyLearnings(todayKey),
  });

  const quickTilMutation = useMutation({
    mutationFn: (payload) => apiService.addDailyLearning(payload),
    onSuccess: (entry) => {
      queryClient.invalidateQueries({ queryKey: ['dailyLearnings'] });
      queryClient.invalidateQueries({ queryKey: ['dailyHistory'] });
      queryClient.invalidateQueries({ queryKey: ['graphData'] });
      queryClient.invalidateQueries({ queryKey: ['quizzes'] });
      queryClient.invalidateQueries({ queryKey: ['concepts'] });
      incrementLearningTime(entry.timeSpentMins);
      addNotification(`Logged "${entry.title}" to Today's Learnings!`, 'success');
      setQuickTilTitle('');
      setQuickTilTakeaway('');
    },
  });

  useEffect(() => {
    const handleSync = () => {
      refetchResources();
      refetchConcepts();
      refetchToday();
    };
    window.addEventListener('recallos-sync-event', handleSync);
    return () => window.removeEventListener('recallos-sync-event', handleSync);
  }, [refetchResources, refetchConcepts, refetchToday]);

  // Derived revision items due for review
  const revisionDueItems = useMemo(() => {
    return resources.filter((r) => r.status === 'Needs Revision' || r.masteryScore < 60);
  }, [resources]);

  // Overall average mastery
  const averageMastery = useMemo(() => {
    if (!concepts.length) return 72;
    const total = concepts.reduce((acc, c) => acc + c.masteryScore, 0);
    return Math.round(total / concepts.length);
  }, [concepts]);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Hero Welcome Banner */}
      <div className="relative overflow-hidden glass-panel rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-gradient-to-r dark:from-slate-900/90 dark:via-indigo-950/30 dark:to-slate-900/90 shadow-sm transition-colors">
        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 dark:bg-indigo-500/10 border border-teal-200 dark:border-indigo-500/30 text-xs font-bold text-teal-800 dark:text-indigo-300">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI-Powered Personal Learning Intelligence System</span>
          </div>

          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Your learning is scattered. <br className="hidden sm:inline" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-600 via-indigo-600 to-emerald-600 dark:from-indigo-400 dark:via-cyan-400 dark:to-emerald-400">
              Your knowledge shouldn't be.
            </span>
          </h2>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl font-medium">
            RecallOS connects your scattered tutorials, articles, and documentation into a single
            intelligent graph. It diagnoses what you actually understand and recommends what to revise next.
          </p>

          <div className="flex flex-wrap gap-3 pt-3">
            <Button
              variant="primary"
              icon={Compass}
              onClick={() => setCaptureModalOpen(true)}
            >
              Capture New Learning
            </Button>
            <Button
              variant="secondary"
              icon={HelpCircle}
              onClick={() => navigate('/quiz')}
            >
              Start Adaptive Quiz
            </Button>
            <Button
              variant="ghost"
              icon={BotMessageSquare}
              onClick={() => navigate('/brain')}
            >
              Ask Your Brain
            </Button>
          </div>
        </div>

        {/* Decorative background glow */}
        <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-teal-500/10 dark:bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Gamified Metric Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs uppercase tracking-wider font-bold">Active Streak</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-3xl font-extrabold font-mono text-slate-900 dark:text-white mt-2">
            {userStats.streakDays} <span className="text-sm font-sans font-medium text-slate-500 dark:text-slate-400">days</span>
          </div>
          <div className="text-[11px] text-amber-600 dark:text-amber-400/90 mt-1 flex items-center gap-1 font-semibold">
            <span>🔥 Daily habit maintained</span>
          </div>
        </Card>

        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs uppercase tracking-wider font-bold">Study Duration</span>
            <Clock className="w-4 h-4 text-teal-600 dark:text-cyan-400" />
          </div>
          <div className="text-3xl font-extrabold font-mono text-slate-900 dark:text-white mt-2">
            {userStats.totalMinutesLearned}{' '}
            <span className="text-sm font-sans font-medium text-slate-500 dark:text-slate-400">mins</span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-medium">
            +{userStats.todayMinutes} mins logged today
          </div>
        </Card>

        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs uppercase tracking-wider font-bold">Overall Mastery</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-3xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400 mt-2">
            {averageMastery}%
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-medium">
            Across {concepts.length} indexed topics
          </div>
        </Card>

        <Card className="flex flex-col justify-between border-rose-300 dark:border-rose-500/30">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs uppercase tracking-wider font-bold text-rose-600 dark:text-rose-400">
              Knowledge Gaps
            </span>
            <AlertTriangle className="w-4 h-4 text-rose-500 animate-pulse" />
          </div>
          <div className="text-3xl font-extrabold font-mono text-rose-600 dark:text-rose-400 mt-2">
            {revisionDueItems.length}
          </div>
          <div className="text-[11px] text-rose-700 dark:text-rose-300 mt-1 font-bold">
            Topics needing active revision
          </div>
        </Card>
      </div>

      {/* What We Learnt Today — Quick Daily Recall Widget */}
      <Card className="p-5 sm:p-6 border-teal-300/80 dark:border-teal-500/30 bg-gradient-to-r from-teal-50/80 via-white to-indigo-50/50 dark:from-slate-900/90 dark:via-slate-900/80 dark:to-teal-950/20">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="lg:w-5/12 space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-teal-600/10 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300 border border-teal-500/30">
                <CalendarCheck2 className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  What We Learnt Today
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                  {todayData?.notes?.length || 0} takeaways • {todayData?.resources?.length || 0} tracked sessions • {todayData?.totalMinutes || 0}m today
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
              Jot down 1 key takeaway before the day ends so RecallOS saves it by date and syncs it into your Graph &amp; Quizzes.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                variant="secondary"
                size="sm"
                icon={BookOpen}
                onClick={() => navigate('/today')}
                className="text-xs"
              >
                Open Daily Journal
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={HelpCircle}
                onClick={() => navigate('/quiz/today')}
                className="text-xs"
              >
                Quiz Today
              </Button>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!quickTilTitle.trim() || !quickTilTakeaway.trim()) {
                addNotification('Enter both a topic and what you learnt today.', 'error');
                return;
              }
              quickTilMutation.mutate({
                title: quickTilTitle,
                takeaway: quickTilTakeaway,
                domain: 'General',
                date: todayKey,
              });
            }}
            className="lg:w-7/12 space-y-2.5"
          >
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={quickTilTitle}
                onChange={(e) => setQuickTilTitle(e.target.value)}
                placeholder="Topic learnt today (e.g. Binary Search Overflow Fix)..."
                className="flex-1 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-teal-500"
              />
              <Button
                type="submit"
                variant="emerald"
                size="sm"
                icon={PlusCircle}
                isLoading={quickTilMutation.isPending}
                className="shrink-0"
              >
                Save Today&apos;s Learning
              </Button>
            </div>
            <input
              type="text"
              value={quickTilTakeaway}
              onChange={(e) => setQuickTilTakeaway(e.target.value)}
              placeholder="Write 1 sentence takeaway + description in your own words to lock it in..."
              className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-teal-500"
            />
          </form>
        </div>

        {/* Today's Timeline Preview Strip */}
        {todayData?.timeline?.length > 0 && (
          <div className="mt-4 pt-4 border-t border-teal-200/70 dark:border-slate-800 space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              Today&apos;s Learning Timeline ({todayData.timeline.length} entries):
            </span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {todayData.timeline.slice(0, 2).map((ev) => (
                <div
                  key={ev.id}
                  onClick={() => navigate('/today')}
                  className="p-3 rounded-xl bg-white/90 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 hover:border-teal-400 cursor-pointer transition space-y-1 shadow-sm"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="font-bold text-teal-700 dark:text-teal-300">
                      {ev.timeLabel} • {ev.timePeriod}
                    </span>
                    <span className="text-slate-500">{ev.domain} ({ev.timeSpentMins || 20}m)</span>
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                    {ev.title}
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2 leading-snug">
                    {ev.descriptionText}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* 2-Column Section: Revision Queue & Knowledge Map Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Revision Queue (Spaced Repetition) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Due for Revision Today (Spaced Repetition)
              </h3>
            </div>
            <span className="text-xs text-slate-500 font-mono font-semibold">
              {revisionDueItems.length} Pending
            </span>
          </div>

          <div className="space-y-3">
            {revisionDueItems.map((item) => (
              <Card key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <Badge platform={item.platform}>{item.platform}</Badge>
                    <Badge variant="danger">Gap: {item.masteryScore}%</Badge>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white hover:text-teal-600 dark:hover:text-indigo-300 transition line-clamp-1">
                    {item.title}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1 font-medium">{item.summary}</p>
                </div>

                <div className="shrink-0 flex items-center gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    className="text-xs"
                    icon={HelpCircle}
                    onClick={() => navigate('/quiz')}
                  >
                    Quick Drill
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Quick Launchpad to 7 Core Modules */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-teal-600 dark:text-indigo-400" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              RecallOS Module Launchpad
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            <button
              onClick={() => navigate('/tracker')}
              className="p-3.5 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 hover:border-teal-500/50 hover:bg-slate-50 dark:hover:bg-slate-900/90 text-left transition flex items-center justify-between group shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-teal-50 text-teal-700 dark:bg-indigo-600/20 dark:text-indigo-400">
                  <Compass className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-teal-700 dark:group-hover:text-indigo-300 transition">
                    1. Smart Learning Tracker
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Capture browser &amp; video tutorials</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-teal-600 dark:group-hover:text-indigo-400 group-hover:translate-x-1 transition" />
            </button>

            <button
              onClick={() => navigate('/builder')}
              className="p-3.5 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 hover:border-purple-500/50 hover:bg-slate-50 dark:hover:bg-slate-900/90 text-left transition flex items-center justify-between group shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-purple-50 text-purple-700 dark:bg-purple-600/20 dark:text-purple-400">
                  <Cpu className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-purple-700 dark:group-hover:text-purple-300 transition">
                    2. AI Knowledge Builder
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Extract concepts from raw notes &amp; PDFs</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-purple-600 dark:group-hover:text-purple-400 group-hover:translate-x-1 transition" />
            </button>

            <button
              onClick={() => navigate('/vault')}
              className="p-3.5 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 hover:border-cyan-500/50 hover:bg-slate-50 dark:hover:bg-slate-900/90 text-left transition flex items-center justify-between group shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-cyan-50 text-cyan-700 dark:bg-cyan-600/20 dark:text-cyan-400">
                  <FolderLock className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-cyan-700 dark:group-hover:text-cyan-300 transition">
                    3. Personal Knowledge Vault
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Centralized search &amp; retention index</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-cyan-600 dark:group-hover:text-cyan-400 group-hover:translate-x-1 transition" />
            </button>

            <button
              onClick={() => navigate('/graph')}
              className="p-3.5 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/50 hover:bg-slate-50 dark:hover:bg-slate-900/90 text-left transition flex items-center justify-between group shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-600/20 dark:text-emerald-400">
                  <Network className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-300 transition">
                    4. Interactive Knowledge Graph
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Explore concept relationships visually</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 group-hover:translate-x-1 transition" />
            </button>

            <button
              onClick={() => navigate('/radar')}
              className="p-3.5 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 hover:border-rose-500/50 hover:bg-slate-50 dark:hover:bg-slate-900/90 text-left transition flex items-center justify-between group shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-rose-50 text-rose-700 dark:bg-rose-600/20 dark:text-rose-400">
                  <Radar className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-rose-700 dark:group-hover:text-rose-300 transition">
                    6. Knowledge Gap Radar
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Detect diagnostic weak spots</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-rose-600 dark:group-hover:text-rose-400 group-hover:translate-x-1 transition" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
