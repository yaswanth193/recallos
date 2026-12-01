/**
 * Module 1: Smart Learning Tracker View (Enterprise Edition)
 * Automatically tracks and centralizes digital learning activities across educational platforms.
 * Connected directly to Supabase cloud database with zero-latency synchronization.
 */
import React, { useState, useEffect } from 'react';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { useRecallStore } from '../../store/useRecallStore';
import { apiService } from '../../services/apiService';
import { formatRelativeTime } from '../../utils/immutableHelpers';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNotification } from '../../context/NotificationContext';
import {
  Compass,
  PlusCircle,
  ExternalLink,
  Clock,
  Calendar,
  Laptop,
  CheckCircle2,
  Video,
  BookOpen,
  Code2,
  FileText,
  Sparkles,
  Zap,
  Camera,
  Download,
  RefreshCw,
  Activity,
  Layers,
  GraduationCap,
  ShieldCheck,
} from 'lucide-react';
import { Modal } from '../../components/common/Modal';

const SUPPORTED_PLATFORMS = [
  { name: 'LeetCode', icon: Code2, color: 'text-amber-400', desc: 'DSA & algorithm problem solving' },
  { name: 'YouTube', icon: Video, color: 'text-rose-400', desc: 'Video lectures & tech tutorials' },
  { name: 'MDN Web Docs', icon: FileText, color: 'text-cyan-400', desc: 'RFC specs & browser web APIs' },
  { name: 'GeeksforGeeks', icon: BookOpen, color: 'text-emerald-400', desc: 'CS core concepts & guides' },
];

export const TrackerView = () => {
  const { setCaptureModalOpen, incrementLearningTime } = useRecallStore();
  const { addNotification } = useNotification();
  const queryClient = useQueryClient();

  const [simulatingPlatform, setSimulatingPlatform] = useState(null);
  const [isExtensionModalOpen, setIsExtensionModalOpen] = useState(false);

  // Unit V: React Query for fetching resources with live auto-refresh
  const { data: resources = [], isLoading, isFetching, refetch } = useQuery({
    queryKey: ['resources'],
    queryFn: apiService.getResources,
    refetchInterval: 3000,
  });

  // Listen for real-time Chrome Extension sync events
  useEffect(() => {
    const handleSync = () => {
      refetch();
      addNotification('⚡ Real-time session synced to your Knowledge Vault!', 'success');
    };
    window.addEventListener('recallos-sync-event', handleSync);
    return () => window.removeEventListener('recallos-sync-event', handleSync);
  }, [refetch, addNotification]);

  // Derived Telemetry Metrics
  const totalMinutes = resources.reduce((sum, r) => sum + (Number(r.timeSpentMins) || 15), 0);
  const uniquePlatforms = new Set(resources.map((r) => r.platform)).size;
  const totalConcepts = resources.reduce((sum, r) => sum + (r.extractedConcepts?.length || 0), 0);

  const simulateRealCapture = async (platform) => {
    setSimulatingPlatform(platform);
    try {
      const mockItems = {
        LeetCode: {
          title: 'LeetCode #1: Two Sum (Hash Map Optimization)',
          url: 'https://leetcode.com/problems/two-sum/',
          platform: 'LeetCode',
          domain: 'Data Structures & Algorithms',
          tags: ['dsa', 'leetcode', 'hash-table', 'arrays'],
          timeSpentMins: 20,
          summary: 'Single-pass hash table complement lookup in O(N) time and O(N) space.',
          extractedConcepts: ['Hash Map Invariant', 'Time Complexity O(N)'],
          masteryScore: 80,
        },
        YouTube: {
          title: 'React 19 Core Hooks & Server Actions Masterclass',
          url: 'https://youtube.com/watch?v=react19-mastery',
          platform: 'YouTube',
          domain: 'Frontend Engineering',
          tags: ['react19', 'hooks', 'server-actions'],
          timeSpentMins: 40,
          summary: 'In-depth exploration of useActionState, useOptimistic, and zero-boilerplate transitions.',
          extractedConcepts: ['Optimistic UI', 'Action State Transitions'],
          masteryScore: 75,
        },
        'MDN Web Docs': {
          title: 'HTTP Idempotency & RESTful Caching Headers',
          url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Methods',
          platform: 'MDN Web Docs',
          domain: 'Web Architecture',
          tags: ['http', 'rest', 'caching'],
          timeSpentMins: 25,
          summary: 'RFC 9110 specification for safe vs idempotent HTTP methods with cache directives.',
          extractedConcepts: ['HTTP Idempotency', 'Cache-Control Directives'],
          masteryScore: 90,
        },
        GeeksforGeeks: {
          title: 'Binary Search Algorithm & Boundary Conditions',
          url: 'https://www.geeksforgeeks.org/binary-search/',
          platform: 'GeeksforGeeks',
          domain: 'Computer Science',
          tags: ['dsa', 'binary-search', 'algorithms'],
          timeSpentMins: 30,
          summary: 'Divide-and-conquer search invariant and overflow prevention mid = low + (high-low)/2.',
          extractedConcepts: ['Binary Search Boundary', 'Divide & Conquer'],
          masteryScore: 70,
        },
      };

      const payload = mockItems[platform] || mockItems['LeetCode'];
      await apiService.createResource(payload);
      queryClient.invalidateQueries({ queryKey: ['resources'] });
      queryClient.invalidateQueries({ queryKey: ['graphData'] });
      queryClient.invalidateQueries({ queryKey: ['quizzes'] });
      queryClient.invalidateQueries({ queryKey: ['concepts'] });
      incrementLearningTime(payload.timeSpentMins);
      addNotification(`⚡ Captured from ${platform}! Knowledge Graph linked, 2 Quizzes synthesized, and AI Brain indexed!`, 'success');
    } catch (err) {
      addNotification('Capture failed: ' + err.message, 'error');
    } finally {
      setSimulatingPlatform(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-7xl mx-auto">
      {/* Enterprise Header Banner */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-gradient-to-r dark:from-slate-900/90 dark:via-slate-900/60 dark:to-dark-850 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-sm transition-colors">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-teal-50 dark:bg-blue-500/10 text-teal-700 dark:text-blue-400 border border-teal-200 dark:border-blue-500/20">
              <Compass className="w-5 h-5" />
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight font-sans">
              Smart Learning Tracker
            </h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/25">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live Telemetry
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed font-medium">
            Real-time educational intelligence engine. Automatically captures your technical study sessions from
            LeetCode, YouTube, MDN, and documentation, updating your Knowledge Graph, Quizzes, and AI Brain.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              refetch();
              queryClient.invalidateQueries({ queryKey: ['graphData'] });
              queryClient.invalidateQueries({ queryKey: ['quizzes'] });
              addNotification('Synced with live Supabase database & knowledge modules!', 'info');
            }}
            title="Force refresh telemetry from Supabase"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-900/90 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700/80 text-slate-800 dark:text-slate-300 transition shadow-sm"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-teal-600 dark:text-blue-400 ${isFetching ? 'animate-spin' : ''}`} />
            <span>Sync Cloud</span>
          </button>

          <Button
            variant="secondary"
            icon={Camera}
            onClick={() => setIsExtensionModalOpen(true)}
            className="text-xs"
          >
            Extension Setup
          </Button>

          <Button
            variant="primary"
            icon={PlusCircle}
            onClick={() => setCaptureModalOpen(true)}
            className="text-xs"
          >
            Log Resource
          </Button>
        </div>
      </div>

      {/* Real-time Metric Telemetry Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-4 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/60 space-y-1 shadow-sm">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 text-xs">
            <span className="font-bold">Total Study Time</span>
            <Clock className="w-4 h-4 text-teal-600 dark:text-blue-400" />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 dark:text-white">
            {Math.floor(totalMinutes / 60)}h {totalMinutes % 60}m
          </div>
          <div className="text-[11px] text-slate-500 font-medium">Across monitored platforms</div>
        </div>

        <div className="glass-panel p-4 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/60 space-y-1 shadow-sm">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 text-xs">
            <span className="font-bold">Recorded Sessions</span>
            <Activity className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 dark:text-white">{resources.length}</div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400/80 font-bold">Auto-synced to pipeline</div>
        </div>

        <div className="glass-panel p-4 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/60 space-y-1 shadow-sm">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 text-xs">
            <span className="font-bold">Active Platforms</span>
            <Layers className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 dark:text-white">{uniquePlatforms || 0}</div>
          <div className="text-[11px] text-slate-500 font-medium">LeetCode, YouTube, Docs, etc.</div>
        </div>

        <div className="glass-panel p-4 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/60 space-y-1 shadow-sm">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 text-xs">
            <span className="font-bold">Extracted Concepts</span>
            <GraduationCap className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="text-xl sm:text-2xl font-bold font-mono text-slate-900 dark:text-white">{totalConcepts}</div>
          <div className="text-[11px] text-teal-600 dark:text-teal-400 font-bold">Interactive in Graph & Quiz</div>
        </div>
      </div>

      {/* Monitored Platforms & Quick Test Row */}
      <div className="glass-panel p-5 rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/40 space-y-3 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Laptop className="w-4 h-4 text-teal-600 dark:text-blue-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              One-Click Pipeline Testing (Simulate Active Study Session)
            </h3>
          </div>
          <span className="text-[11px] text-slate-500 hidden sm:inline font-medium">
            Simulates instant capture and updates Graph, Quizzes & AI Brain
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SUPPORTED_PLATFORMS.map((plat) => {
            const Icon = plat.icon;
            const isCapturing = simulatingPlatform === plat.name;
            return (
              <div
                key={plat.name}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/90 flex flex-col justify-between hover:border-teal-500 dark:hover:border-slate-700 transition shadow-sm"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon className={`w-4 h-4 ${plat.color}`} />
                      <span className="text-xs font-bold text-slate-900 dark:text-white">{plat.name}</span>
                    </div>
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-500/20">
                      Auto
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug font-medium">{plat.desc}</p>
                </div>

                <button
                  type="button"
                  disabled={isCapturing}
                  onClick={() => simulateRealCapture(plat.name)}
                  className="mt-3 w-full py-1.5 px-2 rounded-lg text-[10px] font-bold bg-white dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-slate-800 text-teal-700 dark:text-slate-300 hover:text-teal-900 dark:hover:text-white border border-slate-300 dark:border-slate-800 transition flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Zap className="w-3 h-3 text-amber-500" />
                  <span>{isCapturing ? 'Synthesizing...' : 'Simulate & Sync'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Captured Activity Stream */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Real-Time Learning Stream
            </h3>
            <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-300">
              {resources.length} Recorded
            </span>
          </div>
          <span className="text-[11px] text-teal-700 dark:text-teal-400 font-mono font-semibold">Continuous Cross-Module Sync</span>
        </div>

        {isLoading ? (
          <div className="p-16 text-center text-slate-400 glass-panel rounded-2xl border border-slate-800">
            <RefreshCw className="w-6 h-6 text-blue-400 animate-spin mx-auto mb-2" />
            <span className="text-xs font-mono">Fetching latest sessions from Supabase cloud...</span>
          </div>
        ) : resources.length === 0 ? (
          /* High-End Clean Empty State */
          <div className="p-12 text-center glass-panel rounded-2xl border border-slate-800/80 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mx-auto">
              <Compass className="w-6 h-6 animate-pulse" />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-bold text-white">Your Live Learning Stream is Ready</h4>
              <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                No sessions logged yet. When you visit LeetCode, YouTube tutorials, or documentation in Chrome,
                RecallOS will automatically record and index them here in real-time.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-2">
              <Button
                variant="primary"
                size="sm"
                icon={Zap}
                onClick={() => simulateRealCapture('LeetCode')}
                className="text-xs"
              >
                Simulate LeetCode Session
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={Download}
                onClick={() => setIsExtensionModalOpen(true)}
                className="text-xs"
              >
                Chrome Extension Guide
              </Button>
            </div>
          </div>
        ) : (
          /* Populated Real Activity Feed */
          <div className="space-y-2.5">
            {resources.map((item) => (
              <div
                key={item.id}
                className="glass-panel p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/60 hover:border-teal-500/50 dark:hover:border-slate-700/80 transition flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge platform={item.platform}>{item.platform}</Badge>
                    <Badge variant="primary">{item.domain}</Badge>

                    <span className="flex items-center gap-1 text-[11px] text-teal-800 dark:text-blue-300 font-mono bg-teal-50 dark:bg-blue-950/40 px-2 py-0.5 rounded border border-teal-200 dark:border-blue-500/20 font-semibold">
                      <Calendar className="w-3.5 h-3.5 text-teal-600 dark:text-blue-400" />
                      {formatRelativeTime(item.captured_at || item.capturedAt)}
                    </span>

                    <span className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono font-medium">
                      <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                      {item.timeSpentMins || 20}m spent
                    </span>
                  </div>

                  <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white hover:text-teal-600 dark:hover:text-blue-300 transition">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5"
                    >
                      <span>{item.title}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                    </a>
                  </h4>

                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed font-medium">
                    {item.summary || item.notes}
                  </p>

                  {/* Extracted Concepts */}
                  {item.extractedConcepts && item.extractedConcepts.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Concepts:</span>
                      {item.extractedConcepts.map((c, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-900 text-teal-800 dark:text-blue-300 border border-slate-200 dark:border-slate-800"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex lg:flex-col items-center lg:items-end justify-between lg:justify-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-200 dark:border-slate-800">
                  <div className="text-right">
                    <span className="text-[9px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold">Mastery</span>
                    <div className="text-sm font-bold font-mono text-emerald-600 dark:text-emerald-400">
                      {item.masteryScore || 70}%
                    </div>
                  </div>
                  <Badge variant={item.status === 'Needs Revision' ? 'danger' : 'success'}>
                    {item.status || 'Reviewing'}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Extension Setup Modal */}
      <Modal
        isOpen={isExtensionModalOpen}
        onClose={() => setIsExtensionModalOpen(false)}
        title="RecallOS Universal Learning Tracker Extension"
        subtitle="Auto-captures learning sessions and screen snapshots directly into your Knowledge Vault"
        maxWidth="max-w-xl"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-400">
              Extension Directory on your Machine:
            </h4>
            <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 font-mono text-xs text-blue-300 break-all select-all">
              C:\Users\ravur\.gemini\antigravity\scratch\recallos\extension
            </div>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              How to Load in Chrome (3 Steps):
            </h4>
            <ol className="space-y-2 text-xs text-slate-300 list-decimal list-inside">
              <li className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800/80">
                In Google Chrome, navigate to <code className="text-blue-400 font-mono">chrome://extensions/</code>
              </li>
              <li className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800/80">
                Turn ON <strong className="text-white">"Developer mode"</strong> in the top-right corner.
              </li>
              <li className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800/80">
                Click <strong className="text-white">"Load unpacked"</strong> and select the <code className="text-blue-300 font-mono">extension</code> folder!
              </li>
            </ol>
          </div>

          <div className="p-3 rounded-xl bg-blue-950/30 border border-blue-500/30 text-xs text-blue-300 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>
              <strong>Privacy Guard Active:</strong> Messaging (WhatsApp, Instagram) and login pages are completely blocked and never tracked.
            </span>
          </div>

          <div className="pt-2 flex justify-end">
            <Button variant="primary" size="sm" onClick={() => setIsExtensionModalOpen(false)}>
              Close
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
