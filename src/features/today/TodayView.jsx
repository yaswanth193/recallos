/**
 * Module: What We Learnt Today (Daily Learning Journal & Active Recall)
 * Allows students to capture daily takeaways ("TIL"), view auto-captured study sessions
 * grouped by calendar date, practice active flashcard recall, and launch today-only quizzes.
 */
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import confetti from 'canvas-confetti';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { useRecallStore } from '../../store/useRecallStore';
import { useNotification } from '../../context/NotificationContext';
import { apiService, getLocalDateKey } from '../../services/apiService';
import {
  CalendarCheck2,
  Sparkles,
  Clock,
  CheckCircle2,
  HelpCircle,
  BookOpen,
  Lightbulb,
  Brain,
  RotateCcw,
  Trash2,
  Eye,
  EyeOff,
  PlusCircle,
  ExternalLink,
  Calendar,
  Flame,
  PenLine,
} from 'lucide-react';

const CONFIDENCE_OPTIONS = [
  { id: 'confident', label: '🧠 Confident', badge: 'success' },
  { id: 'clicked', label: '💡 Just Clicked', badge: 'primary' },
  { id: 'revise', label: '🔁 Needs Revision', badge: 'danger' },
];

const QUICK_PROMPTS = [
  {
    title: 'Two Sum Hash Map Complement',
    domain: 'Data Structures',
    tags: 'arrays, hash-map, complexity',
    takeaway: 'Store seen numbers in a Map so lookup of (target - num) runs in O(1), reducing overall time from O(N^2) to O(N).',
  },
  {
    title: 'React Reconciliation & Keys',
    domain: 'Frontend',
    tags: 'react, virtual-dom, keys',
    takeaway: 'Stable keys let React match fiber nodes across renders instead of unmounting and remounting DOM subtrees.',
  },
  {
    title: 'HTTP PUT vs POST Idempotency',
    domain: 'Backend',
    tags: 'http, rest, idempotency',
    takeaway: 'Repeating the same PUT request produces the exact same resource state, whereas repeating POST creates multiple resources.',
  },
];

export const TodayView = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { addNotification } = useNotification();
  const { incrementLearningTime, userStats } = useRecallStore();

  const todayKey = useMemo(() => getLocalDateKey(), []);
  const [selectedDate, setSelectedDate] = useState(todayKey);

  // Composer form state
  const [title, setTitle] = useState('');
  const [takeaway, setTakeaway] = useState('');
  const [domain, setDomain] = useState('Frontend');
  const [tags, setTags] = useState('');
  const [timeSpentMins, setTimeSpentMins] = useState(20);
  const [confidence, setConfidence] = useState('confident');

  // Nightly 2-minute active recall card state
  const [recallIndex, setRecallIndex] = useState(0);
  const [isAnswerRevealed, setIsAnswerRevealed] = useState(false);

  const { data: dailyData, isLoading, refetch } = useQuery({
    queryKey: ['dailyLearnings', selectedDate],
    queryFn: () => apiService.getDailyLearnings(selectedDate),
  });

  const { data: historyDates = [], refetch: refetchHistory } = useQuery({
    queryKey: ['dailyHistory'],
    queryFn: apiService.getDailyHistorySummary,
  });

  // Listen to global capture sync events
  useEffect(() => {
    const handleSync = () => {
      refetch();
      refetchHistory();
    };
    window.addEventListener('recallos-sync-event', handleSync);
    return () => window.removeEventListener('recallos-sync-event', handleSync);
  }, [refetch, refetchHistory]);

  const addNoteMutation = useMutation({
    mutationFn: (payload) => apiService.addDailyLearning(payload),
    onSuccess: (entry) => {
      queryClient.invalidateQueries({ queryKey: ['dailyLearnings'] });
      queryClient.invalidateQueries({ queryKey: ['dailyHistory'] });
      queryClient.invalidateQueries({ queryKey: ['graphData'] });
      queryClient.invalidateQueries({ queryKey: ['quizzes'] });
      queryClient.invalidateQueries({ queryKey: ['concepts'] });
      incrementLearningTime(entry.timeSpentMins);
      addNotification(`Saved "${entry.title}" to Daily Recall, Graph & Quizzes!`, 'success');
      setTitle('');
      setTakeaway('');
      setTags('');
      setTimeSpentMins(20);
    },
    onError: (err) => addNotification('Failed to save daily learning: ' + err.message, 'error'),
  });

  const toggleRecallMutation = useMutation({
    mutationFn: (id) => apiService.toggleDailyNoteRecalled(id),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['dailyLearnings'] });
      queryClient.invalidateQueries({ queryKey: ['dailyHistory'] });
      if (updated?.recalled) {
        addNotification(`Recalled "${updated.title}"! Locked into memory.`, 'success');
      }
    },
  });

  const deleteNoteMutation = useMutation({
    mutationFn: (id) => apiService.deleteDailyLearning(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dailyLearnings'] });
      queryClient.invalidateQueries({ queryKey: ['dailyHistory'] });
      addNotification('Daily takeaway removed.', 'info');
    },
  });

  const handleSave = (e) => {
    e.preventDefault();
    if (!title.trim() || !takeaway.trim()) {
      addNotification('Enter both a topic title and what you learnt today.', 'error');
      return;
    }
    addNoteMutation.mutate({
      title,
      takeaway,
      domain,
      tags,
      confidence,
      timeSpentMins,
      date: selectedDate,
    });
  };

  const handlePrefillFromSession = (resource) => {
    setTitle(resource.title || '');
    setDomain(resource.domain || 'Frontend');
    setTags((resource.tags || []).join(', '));
    setTakeaway(resource.summary || '');
    setTimeSpentMins(resource.timeSpentMins || 20);
    addNotification('Loaded session into Daily Takeaway composer — edit in your own words!', 'info');
  };

  const notes = dailyData?.notes || [];
  const resources = dailyData?.resources || [];
  const totalMinutes = dailyData?.totalMinutes || 0;
  const recalledCount = dailyData?.recalledCount || 0;
  const concepts = dailyData?.concepts || [];

  const activeRecallCard = notes.length > 0 ? notes[recallIndex % notes.length] : null;

  const handleNextRecallCard = (markRecalled = false) => {
    if (markRecalled && activeRecallCard && !activeRecallCard.recalled) {
      toggleRecallMutation.mutate(activeRecallCard.id);
      if (recalledCount + 1 >= notes.length) {
        confetti({ particleCount: 70, spread: 60, origin: { y: 0.65 } });
      }
    }
    setIsAnswerRevealed(false);
    setRecallIndex((prev) => (notes.length > 0 ? (prev + 1) % notes.length : 0));
  };

  const formattedSelectedDate = new Date(selectedDate + 'T00:00:00').toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="space-y-6 animate-fade-in max-w-7xl mx-auto">
      {/* Hero Banner */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/70 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-sm transition-colors">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="p-2 rounded-xl bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-500/30">
              <CalendarCheck2 className="w-5 h-5" />
            </span>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              What We Learnt Today
            </h2>
            <Badge variant="primary">Daily Recall</Badge>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/25">
              <Flame className="w-3 h-3 text-amber-500" /> {userStats.streakDays}d Streak
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed font-medium">
            Store your daily insights in your own words alongside auto-captured study sessions for{' '}
            <span className="font-bold text-slate-900 dark:text-slate-200">{formattedSelectedDate}</span>.
            Every takeaway updates your Knowledge Graph, Quizzes, and AI Brain.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="date"
            value={selectedDate}
            max={todayKey}
            onChange={(e) => {
              if (e.target.value) {
                setSelectedDate(e.target.value);
                setRecallIndex(0);
                setIsAnswerRevealed(false);
              }
            }}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-teal-500"
          />
          <Button
            variant="primary"
            icon={HelpCircle}
            onClick={() => navigate('/quiz/today')}
          >
            Quiz Today&apos;s Learnings
          </Button>
        </div>
      </div>

      {/* Date History Timeline Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 shrink-0 flex items-center gap-1 mr-1">
          <Calendar className="w-3.5 h-3.5" /> History:
        </span>
        {historyDates.map((d) => {
          const isSelected = d.date === selectedDate;
          const totalItems = d.notesCount + d.resourcesCount;
          return (
            <button
              key={d.date}
              type="button"
              onClick={() => {
                setSelectedDate(d.date);
                setRecallIndex(0);
                setIsAnswerRevealed(false);
              }}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-2 shadow-sm ${
                isSelected
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-white dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-teal-400'
              }`}
            >
              <span>{d.label}</span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                  isSelected
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                {totalItems}
              </span>
            </button>
          );
        })}
      </div>

      {/* Daily Metric Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
            <span>Time Learnt</span>
            <Clock className="w-4 h-4 text-teal-600 dark:text-teal-400" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white mt-1.5">
            {totalMinutes} <span className="text-xs font-sans font-medium text-slate-500">mins</span>
          </div>
          <div className="text-[11px] text-slate-500 font-medium mt-1">Logged on this date</div>
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
            <span>TIL Takeaways</span>
            <PenLine className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white mt-1.5">
            {notes.length}
          </div>
          <div className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold mt-1">
            Written in your own words
          </div>
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
            <span>Sessions Tracked</span>
            <BookOpen className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white mt-1.5">
            {resources.length}
          </div>
          <div className="text-[11px] text-slate-500 font-medium mt-1">
            {concepts.length} concepts indexed
          </div>
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
            <span>Recalled Check</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400 mt-1.5">
            {recalledCount} / {notes.length}
          </div>
          <div className="text-[11px] text-emerald-700 dark:text-emerald-400/90 font-semibold mt-1">
            Active memory verification
          </div>
        </Card>
      </div>

      {/* Main Workspace: Composer (Left) + Active Recall & Daily Stream (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Log What I Learnt Composer */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="space-y-4">
            <Card.Header>
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-amber-500" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Log What You Learnt
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-teal-700 dark:text-teal-300 font-bold">
                  {selectedDate === todayKey ? 'Today' : selectedDate}
                </span>
              </div>
            </Card.Header>

            <Card.Body>
              {/* Quick Template Pills */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Quick Fill Example:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.map((p, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setTitle(p.title);
                        setDomain(p.domain);
                        setTags(p.tags);
                        setTakeaway(p.takeaway);
                      }}
                      className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-teal-500/20 hover:text-teal-700 dark:hover:text-teal-200 border border-slate-200 dark:border-slate-700 transition"
                    >
                      + {p.title.split(' ').slice(0, 3).join(' ')}
                    </button>
                  ))}
                </div>
              </div>

              <form onSubmit={handleSave} className="space-y-3.5 pt-1">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Topic / Concept Learnt *
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Binary Search Midpoint Overflow Fix"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700/80 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Domain
                    </label>
                    <select
                      value={domain}
                      onChange={(e) => setDomain(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700/80 rounded-xl text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-teal-500"
                    >
                      <option value="Frontend">Frontend</option>
                      <option value="Data Structures">Data Structures &amp; Algo</option>
                      <option value="Backend">Backend &amp; APIs</option>
                      <option value="System Design">System Design</option>
                      <option value="AI & ML">AI &amp; Machine Learning</option>
                      <option value="General">General Study</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Time Spent (mins)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="600"
                      value={timeSpentMins}
                      onChange={(e) => setTimeSpentMins(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700/80 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-teal-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Key Takeaway (in your own words) *
                  </label>
                  <textarea
                    rows="4"
                    value={takeaway}
                    onChange={(e) => setTakeaway(e.target.value)}
                    placeholder="Write the core idea, formula, or insight you want your future self to remember..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700/80 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-teal-500 leading-relaxed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Tags (comma separated)
                  </label>
                  <input
                    type="text"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    placeholder="react, hooks, algorithms"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700/80 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div>
                  <span className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Recall Confidence
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {CONFIDENCE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setConfidence(opt.id)}
                        className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition text-center ${
                          confidence === opt.id
                            ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                            : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-teal-400'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  icon={PlusCircle}
                  isLoading={addNoteMutation.isPending}
                  className="w-full"
                >
                  Save &amp; Sync to Graph + Quiz
                </Button>
              </form>
            </Card.Body>
          </Card>
        </div>

        {/* Right: Nightly Active Recall Flashcard + Daily Timeline */}
        <div className="lg:col-span-7 space-y-6">
          {/* Nightly 2-Minute Active Recall Flashcard */}
          <Card className="border-teal-300/70 dark:border-teal-500/30 bg-gradient-to-br from-teal-50/70 via-white to-indigo-50/40 dark:from-slate-900 dark:via-slate-900/90 dark:to-teal-950/20">
            <Card.Header>
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-2">
                  <Brain className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    2-Minute Active Recall Flashcard
                  </h3>
                </div>
                {notes.length > 0 && (
                  <span className="text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400">
                    Card {(recallIndex % notes.length) + 1} of {notes.length}
                  </span>
                )}
              </div>
            </Card.Header>

            <Card.Body>
              {!activeRecallCard ? (
                <div className="p-6 text-center text-xs text-slate-600 dark:text-slate-400 font-medium">
                  Log at least one takeaway on the left to test yourself with instant active-recall flashcards!
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-white dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-2 shadow-sm">
                    <div className="flex items-center justify-between">
                      <Badge variant="primary">{activeRecallCard.domain}</Badge>
                      {activeRecallCard.recalled && <Badge variant="success">Recalled ✓</Badge>}
                    </div>
                    <h4 className="text-base font-bold text-slate-900 dark:text-white">
                      Can you recall the key insight for: &ldquo;{activeRecallCard.title}&rdquo;?
                    </h4>

                    {isAnswerRevealed ? (
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed font-medium animate-fade-in">
                        {activeRecallCard.takeaway}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 dark:text-slate-400 italic">
                        Try explaining it out loud in your head first, then reveal your note to verify!
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={isAnswerRevealed ? EyeOff : Eye}
                      onClick={() => setIsAnswerRevealed((prev) => !prev)}
                    >
                      {isAnswerRevealed ? 'Hide Takeaway' : 'Reveal Takeaway'}
                    </Button>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={RotateCcw}
                        onClick={() => handleNextRecallCard(false)}
                      >
                        Skip
                      </Button>
                      <Button
                        variant="emerald"
                        size="sm"
                        icon={CheckCircle2}
                        onClick={() => handleNextRecallCard(true)}
                      >
                        I Recalled It!
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </Card.Body>
          </Card>

          {/* Daily Takeaways Feed */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>Saved Daily Takeaways ({notes.length})</span>
              </h3>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                {selectedDate}
              </span>
            </div>

            {isLoading ? (
              <div className="p-10 text-center text-xs text-slate-500">Loading daily learnings...</div>
            ) : notes.length === 0 ? (
              <Card className="p-8 text-center space-y-2">
                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  No written takeaways for {selectedDate === todayKey ? 'today' : selectedDate} yet
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Use the composer on the left (or click &ldquo;Reflect&rdquo; on any session below) to store what stuck today.
                </p>
              </Card>
            ) : (
              <div className="space-y-3">
                {notes.map((note) => {
                  const confObj =
                    CONFIDENCE_OPTIONS.find((c) => c.id === note.confidence) || CONFIDENCE_OPTIONS[0];
                  return (
                    <Card key={note.id} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="primary">{note.domain}</Badge>
                          <Badge variant={confObj.badge}>{confObj.label}</Badge>
                          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {note.timeSpentMins}m
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => toggleRecallMutation.mutate(note.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition flex items-center gap-1 ${
                              note.recalled
                                ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/40'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{note.recalled ? 'Recalled' : 'Mark Recalled'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteNoteMutation.mutate(note.id)}
                            aria-label="Delete daily takeaway"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <h4 className="text-base font-bold text-slate-900 dark:text-white">{note.title}</h4>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                        {note.takeaway}
                      </p>

                      {note.extractedConcepts && note.extractedConcepts.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {note.extractedConcepts.map((c, idx) => (
                            <span
                              key={idx}
                              className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-900 text-teal-800 dark:text-teal-300 border border-slate-200 dark:border-slate-800"
                            >
                              {c}
                            </span>
                          ))}
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          {/* Auto-Captured Study Sessions on This Date */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Auto-Captured Study Sessions ({resources.length})</span>
            </h3>

            {resources.length === 0 ? (
              <div className="p-5 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500 dark:text-slate-400 font-medium">
                No tracked browser/video sessions recorded on this date yet. Sessions captured in Smart Tracker or the Chrome Extension will show up here automatically.
              </div>
            ) : (
              <div className="space-y-2.5">
                {resources.map((res) => (
                  <Card key={res.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge platform={res.platform}>{res.platform}</Badge>
                        <Badge variant="primary">{res.domain}</Badge>
                        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          {res.timeSpentMins || 20}m
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <a
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-teal-600 dark:hover:text-teal-300 inline-flex items-center gap-1"
                        >
                          <span>{res.title}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1 font-medium">
                        {res.summary || res.notes}
                      </p>
                    </div>

                    <Button
                      variant="secondary"
                      size="sm"
                      icon={PenLine}
                      onClick={() => handlePrefillFromSession(res)}
                      className="shrink-0 text-xs"
                    >
                      Reflect
                    </Button>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
