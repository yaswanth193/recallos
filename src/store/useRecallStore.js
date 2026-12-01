/**
 * Unit VI: Global State Management with Zustand
 * Demonstrates:
 * - Centralized store with slice-based separation of concerns
 * - Immutable state updates
 * - Action dispatchers & selector subscriptions
 * - Clear distinction: Global Client State (Zustand) vs Server State (React Query) vs Local State (useState)
 */
import { create } from 'zustand';
import { MOCK_BRAIN_KNOWLEDGE_BASE } from '../services/mockData';
import { generateBrainResponse } from '../services/aiBrainEngine';

export const useRecallStore = create((set, get) => {
  const initialTheme = typeof window !== 'undefined'
    ? localStorage.getItem('recallos_theme') || 'light'
    : 'light';

  // Apply to documentElement immediately
  if (typeof document !== 'undefined') {
    if (initialTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }

  return {
    // Theme State: 'light' (Bright) vs 'dark'
    theme: initialTheme,
    setTheme: (theme) => {
      if (typeof window !== 'undefined') {
        localStorage.setItem('recallos_theme', theme);
      }
      if (typeof document !== 'undefined') {
        if (theme === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      }
      set({ theme });
    },
    toggleTheme: () => {
      const next = get().theme === 'dark' ? 'light' : 'dark';
      get().setTheme(next);
    },

    // Filter & Search State
  searchQuery: '',
  setSearchQuery: (query) => set({ searchQuery: query }),

  selectedPlatform: 'all',
  setSelectedPlatform: (platform) => set({ selectedPlatform: platform }),

  selectedDomain: 'all',
  setSelectedDomain: (domain) => set({ selectedDomain: domain }),

  selectedStatus: 'all',
  setSelectedStatus: (status) => set({ selectedStatus: status }),

  // Graph Inspection State
  activeGraphNode: null,
  setActiveGraphNode: (node) => set({ activeGraphNode: node }),

  // UI Modals & Drawers
  isCaptureModalOpen: false,
  setCaptureModalOpen: (isOpen) => set({ isCaptureModalOpen: isOpen }),

  isDatabaseModalOpen: false,
  setDatabaseModalOpen: (isOpen) => set({ isDatabaseModalOpen: isOpen }),

  isAuthModalOpen: false,
  setAuthModalOpen: (isOpen) => set({ isAuthModalOpen: isOpen }),

  isSyllabusModalOpen: false,
  setSyllabusModalOpen: (isOpen) => set({ isSyllabusModalOpen: isOpen }),

  activeSyllabusUnit: 'Unit I',
  setActiveSyllabusUnit: (unit) => set({ activeSyllabusUnit: unit }),

  // Ask Your Brain Chat State
  brainMessages: [
    {
      id: 'msg-0',
      sender: 'assistant',
      text: 'Hello! I am your RecallOS Brain Assistant. Ask me anything about your saved notes, courses, YouTube videos, or concepts, and I will cite the exact sources from your knowledge vault.',
      timestamp: new Date().toISOString(),
      citations: [
        { source: 'RecallOS Knowledge Vault', platform: 'Vault', anchor: 'All Indexed Resources' }
      ]
    }
  ],
  isBrainThinking: false,
  askBrainQuery: (userQuery, scope = 'all') => {
    const userMsg = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: userQuery,
      timestamp: new Date().toISOString(),
    };

    set((state) => ({
      brainMessages: [...state.brainMessages, userMsg],
      isBrainThinking: true,
    }));

    // Intelligent RAG matching against indexed knowledge, daily notes & real tracking list
    setTimeout(() => {
      let storedResources = [];
      let storedDailyNotes = [];
      try {
        const raw = localStorage.getItem('recallos_resources_v1');
        if (raw) storedResources = JSON.parse(raw);
        const rawDaily = localStorage.getItem('recallos_daily_notes_v1');
        if (rawDaily) storedDailyNotes = JSON.parse(rawDaily);
      } catch (e) {
        console.warn('Error reading stored resources:', e);
      }

      const result = generateBrainResponse(userQuery, storedResources, get().userStats, storedDailyNotes);

      const assistantMsg = {
        id: `msg-${Date.now() + 1}`,
        sender: 'assistant',
        text: result.answer,
        timestamp: new Date().toISOString(),
        citations: result.citations,
      };

      set((state) => ({
        brainMessages: [...state.brainMessages, assistantMsg],
        isBrainThinking: false,
      }));
    }, 600);
  },
  clearBrainHistory: () =>
    set({
      brainMessages: [
        {
          id: `msg-${Date.now()}`,
          sender: 'assistant',
          text: 'Memory refreshed. Ask another question about your learning vault!',
          timestamp: new Date().toISOString(),
          citations: [],
        },
      ],
    }),

  // Protected Route State (Unit V Practical 13)
  isProAuthorized: true,
  toggleProAuthorization: () =>
    set((state) => ({ isProAuthorized: !state.isProAuthorized })),

  // User Profile & Gamified Stats
  userStats: {
    name: 'Yaswanth',
    streakDays: 14,
    totalMinutesLearned: 385,
    todayMinutes: 45,
    conceptsMastered: 18,
    activeGaps: 3,
    level: 'Advanced Scholar',
  },
  incrementLearningTime: (mins) =>
    set((state) => ({
      userStats: {
        ...state.userStats,
        todayMinutes: state.userStats.todayMinutes + mins,
        totalMinutesLearned: state.userStats.totalMinutesLearned + mins,
      },
    })),

  // Real-time notification when capture updates Graph, Quizzes, AI
  lastSyncDetails: null,
  setLastSyncDetails: (details) => set({ lastSyncDetails: details }),
};
});
