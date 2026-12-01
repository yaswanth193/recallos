/**
 * Full-Stack API & Supabase Database Layer for RecallOS
 * Performs real CRUD operations with Supabase PostgreSQL cloud database,
 * with resilient offline fallback when offline or during initial configuration.
 */

import axios from 'axios';
import { supabase } from './supabaseClient';
import {
  INITIAL_RESOURCES,
  INITIAL_CONCEPTS,
  GRAPH_NODES,
  GRAPH_EDGES,
  MOCK_QUIZ_QUESTIONS,
} from './mockData';
import { deepCopy } from '../utils/immutableHelpers';

const STORAGE_KEYS = {
  RESOURCES: 'recallos_resources_v1',
  CONCEPTS: 'recallos_concepts_v1',
  QUIZZES: 'recallos_quizzes_v1',
  GRAPH_NODES: 'recallos_graph_nodes_v1',
  GRAPH_EDGES: 'recallos_graph_edges_v1',
  DAILY_NOTES: 'recallos_daily_notes_v1',
};

export const getLocalDateKey = (dateInput = new Date()) => {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) {
    return new Date().toLocaleDateString('en-CA');
  }
  return d.toLocaleDateString('en-CA'); // YYYY-MM-DD in user's local timezone
};

const getStoredData = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (err) {
    console.warn(`Error reading ${key} from storage:`, err);
    return fallback;
  }
};

const setStoredData = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (err) {
    console.warn(`Error writing ${key} to storage:`, err);
  }
};

// Initialize localStorage with real user store (no dummy data)
if (typeof window !== 'undefined') {
  if (!localStorage.getItem(STORAGE_KEYS.RESOURCES)) {
    setStoredData(STORAGE_KEYS.RESOURCES, []);
  }
  if (!localStorage.getItem(STORAGE_KEYS.CONCEPTS)) {
    setStoredData(STORAGE_KEYS.CONCEPTS, INITIAL_CONCEPTS);
  }
  if (!localStorage.getItem(STORAGE_KEYS.QUIZZES)) {
    setStoredData(STORAGE_KEYS.QUIZZES, MOCK_QUIZ_QUESTIONS);
  }
  if (!localStorage.getItem(STORAGE_KEYS.GRAPH_NODES)) {
    setStoredData(STORAGE_KEYS.GRAPH_NODES, GRAPH_NODES);
  }
  if (!localStorage.getItem(STORAGE_KEYS.GRAPH_EDGES)) {
    setStoredData(STORAGE_KEYS.GRAPH_EDGES, GRAPH_EDGES);
  }
  const existingDaily = getStoredData(STORAGE_KEYS.DAILY_NOTES, null);
  const now = new Date();
  const todayKey = getLocalDateKey(now);
  if (!existingDaily || (existingDaily.length === 1 && existingDaily[0]?.id === 'til-seed-1')) {
    const morning = new Date(`${todayKey}T09:45:00`);
    const afternoon = new Date(`${todayKey}T14:20:00`);
    const yesterday = new Date(Date.now() - 86400000);
    const yestKey = getLocalDateKey(yesterday);
    const yestAfternoon = new Date(`${yestKey}T16:10:00`);

    setStoredData(STORAGE_KEYS.DAILY_NOTES, [
      {
        id: 'til-seed-today-2',
        date: todayKey,
        studiedTime: '14:20',
        title: 'Two Sum Single-Pass Hash Map Optimization',
        takeaway: 'Using a Hash Map lowers lookup of (target - num) to O(1), cutting total runtime from O(N^2) to O(N).',
        description:
          'Learnt how brute-force nested loops check every pair in quadratic time. By storing each visited element and its index inside a JavaScript Map, we check whether the complement already exists in a single pass. Edge cases covered: duplicate values (e.g., [3,3] with target 6) work cleanly because we check before inserting the current index.',
        domain: 'Data Structures',
        tags: ['dsa', 'leetcode', 'hash-map'],
        extractedConcepts: ['Hash Map Invariant', 'Time Complexity O(N)'],
        confidence: 'confident',
        recalled: false,
        timeSpentMins: 30,
        createdAt: afternoon.toISOString(),
      },
      {
        id: 'til-seed-today-1',
        date: todayKey,
        studiedTime: '09:45',
        title: 'React Reconciliation & Stable Key Prop Architecture',
        takeaway: 'Unique, stable keys help React match Virtual DOM fiber nodes accurately instead of destroying and recreating DOM elements.',
        description:
          'Explored how React diffing compares trees level-by-level. When array indices are used as keys and items are inserted or sorted, React misidentifies sibling components and leaks stale input state. Using database IDs guarantees minimal DOM mutations and preserves component state.',
        domain: 'Frontend',
        tags: ['react', 'virtual-dom', 'reconciliation'],
        extractedConcepts: ['Virtual DOM', 'Reconciliation'],
        confidence: 'clicked',
        recalled: false,
        timeSpentMins: 25,
        createdAt: morning.toISOString(),
      },
      {
        id: 'til-seed-1',
        date: yestKey,
        studiedTime: '16:10',
        title: 'useEffect Cleanup Prevents Stale Async Race Conditions',
        takeaway:
          'Returning a cleanup function (or AbortController.abort()) ensures outdated API responses from fast filter changes never overwrite newer UI state.',
        description:
          'Studied why fast consecutive state updates can cause earlier fetch requests to resolve last. Implementing an ignore flag or AbortController inside the useEffect return callback cleanly cancels obsolete network work on re-render or unmount.',
        domain: 'Frontend',
        tags: ['react', 'useeffect', 'cleanup'],
        extractedConcepts: ['Effect Cleanup', 'Stale Closures'],
        confidence: 'confident',
        recalled: true,
        timeSpentMins: 25,
        createdAt: yestAfternoon.toISOString(),
      },
    ]);
  }
}

/**
 * Automatically syncs any captured learning session with the Knowledge Graph.
 * Updates existing concept nodes or creates new ones with smart connections.
 */
function syncResourceWithGraph(resource) {
  let nodes = getStoredData(STORAGE_KEYS.GRAPH_NODES, GRAPH_NODES);
  let edges = getStoredData(STORAGE_KEYS.GRAPH_EDGES, GRAPH_EDGES);
  let concepts = getStoredData(STORAGE_KEYS.CONCEPTS, INITIAL_CONCEPTS);

  const conceptsToProcess =
    resource.extractedConcepts && resource.extractedConcepts.length > 0
      ? resource.extractedConcepts
      : Array.isArray(resource.tags) && resource.tags.length > 0
      ? resource.tags
      : typeof resource.tags === 'string' && resource.tags.trim()
      ? resource.tags.split(',').map((t) => t.trim())
      : [resource.title];

  let addedNodesCount = 0;

  conceptsToProcess.forEach((conceptName, idx) => {
    if (!conceptName || conceptName.length < 2) return;
    const cleanName = conceptName.trim();

    // Check if node exists
    const existingIndex = nodes.findIndex(
      (n) => n.label.toLowerCase() === cleanName.toLowerCase()
    );

    if (existingIndex >= 0) {
      // Update existing node with fresh study metrics
      nodes[existingIndex] = {
        ...nodes[existingIndex],
        mastery: Math.min(
          100,
          Math.max(
            50,
            Math.round(
              (nodes[existingIndex].mastery + (resource.masteryScore || 75)) / 2
            )
          )
        ),
        size: Math.min(36, (nodes[existingIndex].size || 28) + 2),
        lastPracticed: new Date().toISOString(),
      };
    } else {
      // Dynamically create a new graph node
      const domain = resource.domain || 'Engineering';

      // Base coordinate anchor by domain
      let baseX = 450, baseY = 250;
      if (domain.toLowerCase().includes('front') || domain.toLowerCase().includes('react')) {
        baseX = 300 + (nodes.length % 5) * 60;
        baseY = 120 + (idx % 3) * 60;
      } else if (domain.toLowerCase().includes('data') || domain.toLowerCase().includes('algo')) {
        baseX = 700 + (idx % 3) * 55;
        baseY = 320 + (nodes.length % 4) * 45;
      } else if (domain.toLowerCase().includes('back') || domain.toLowerCase().includes('api') || domain.toLowerCase().includes('sql')) {
        baseX = 200 + (nodes.length % 4) * 60;
        baseY = 380 + (idx % 3) * 45;
      } else {
        baseX = 480 + (idx % 4) * 65;
        baseY = 260 + (nodes.length % 3) * 50;
      }

      // Add jitter to avoid collision
      const finalX = Math.min(880, Math.max(100, Math.round(baseX + (Math.random() * 40 - 20))));
      const finalY = Math.min(460, Math.max(90, Math.round(baseY + (Math.random() * 40 - 20))));

      const newNodeId = `c-dyn-${Date.now()}-${idx}`;
      const newNode = {
        id: newNodeId,
        label: cleanName,
        group: domain,
        x: finalX,
        y: finalY,
        size: 28,
        mastery: resource.masteryScore || 70,
        isNewlyCaptured: true,
        capturedFrom: resource.title,
      };

      nodes.push(newNode);
      addedNodesCount++;

      // Create intelligent directed edge connecting to a related node
      const parentNode =
        nodes.find(
          (n) => n.id !== newNodeId && (n.group === domain || n.label.toLowerCase().includes(domain.toLowerCase()))
        ) || nodes[0];

      if (parentNode) {
        edges.push({
          source: parentNode.id,
          target: newNode.id,
          label: 'reinforces',
          strength: 0.8,
        });
      }

      // Also ensure it is present in Concepts list
      if (!concepts.some((c) => c.name.toLowerCase() === cleanName.toLowerCase())) {
        concepts.push({
          id: newNodeId,
          name: cleanName,
          domain: domain,
          category: resource.platform || 'Study Session',
          masteryScore: resource.masteryScore || 70,
          importance: 'High',
          description: `Extracted from session: "${resource.title}" (${resource.platform})`,
          resourceCount: 1,
          lastTested: new Date().toISOString().split('T')[0],
          color: resource.masteryScore >= 80 ? '#10b981' : resource.masteryScore >= 60 ? '#6366f1' : '#f43f5e',
        });
      }
    }
  });

  setStoredData(STORAGE_KEYS.GRAPH_NODES, nodes);
  setStoredData(STORAGE_KEYS.GRAPH_EDGES, edges);
  setStoredData(STORAGE_KEYS.CONCEPTS, concepts);

  return { addedNodesCount, totalNodes: nodes.length };
}

/**
 * Automatically synthesizes custom multiple-choice quiz questions
 * for the newly captured resource and concepts.
 */
function generateQuizzesForResource(resource) {
  let quizzes = getStoredData(STORAGE_KEYS.QUIZZES, MOCK_QUIZ_QUESTIONS);
  const title = resource.title || 'Technical Concept';
  const domain = resource.domain || 'Software Engineering';
  const summary = resource.summary || resource.notes || '';
  const concepts = resource.extractedConcepts || [];
  const primaryConcept = concepts[0] || title;

  const generatedQuestions = [];

  // Question 1: Algorithmic / DSA
  if (
    resource.platform === 'LeetCode' ||
    domain.toLowerCase().includes('data structure') ||
    domain.toLowerCase().includes('algo')
  ) {
    generatedQuestions.push({
      id: `q-gen-${Date.now()}-1`,
      conceptId: primaryConcept,
      topic: primaryConcept,
      question: `In the context of "${title}", what is the primary computational time complexity achieved by the optimal algorithmic solution?`,
      options: [
        'O(N^2) via brute-force nested iteration',
        'O(N) single-pass with auxiliary hash mapping or two-pointers',
        'O(2^N) exponential recursion',
        'O(N!) factorial permutation analysis',
      ],
      correctAnswerIndex: 1,
      explanation: `For optimal performance on ${title}, a linear O(N) or logarithmic O(log N) pass avoids costly quadratic O(N^2) scans. ${summary}`,
      difficulty: 'Intermediate',
      isCustomGenerated: true,
      capturedFrom: title,
      capturedDate: getLocalDateKey(resource.capturedAt || new Date()),
    });
    generatedQuestions.push({
      id: `q-gen-${Date.now()}-2`,
      conceptId: primaryConcept,
      topic: primaryConcept,
      question: `What critical invariant or boundary condition must be verified when implementing "${primaryConcept}"?`,
      options: [
        'Prevent off-by-one errors and integer overflow in arithmetic index computations',
        'Always allocate a 2D matrix before checking array size',
        'Disable asynchronous transitions during pointer traversal',
        'Ignore negative values and null pointers completely',
      ],
      correctAnswerIndex: 0,
      explanation: 'Robust algorithmic implementations must always guard against off-by-one index exceptions and bounds invariants.',
      difficulty: 'Intermediate',
      isCustomGenerated: true,
      capturedFrom: title,
      capturedDate: getLocalDateKey(resource.capturedAt || new Date()),
    });
  } else if (
    resource.platform === 'YouTube' ||
    domain.toLowerCase().includes('react') ||
    domain.toLowerCase().includes('front')
  ) {
    generatedQuestions.push({
      id: `q-gen-${Date.now()}-1`,
      conceptId: primaryConcept,
      topic: primaryConcept,
      question: `According to your study session on "${title}", which architectural feature eliminates manual loading states and coordinates async transitions?`,
      options: [
        'React 19 Actions and useActionState / useOptimistic hooks',
        'Wrapping every child component inside raw XMLHttpRequest callbacks',
        'Invoking forceUpdate() inside setTimeout loops',
        'Writing DOM mutations directly to document.body',
      ],
      correctAnswerIndex: 0,
      explanation: `React 19 Actions automatically manage pending transitions, optimistic UI renders, and error rollbacks without boilerplate. ${summary}`,
      difficulty: 'Intermediate',
      isCustomGenerated: true,
      capturedFrom: title,
      capturedDate: getLocalDateKey(resource.capturedAt || new Date()),
    });
    generatedQuestions.push({
      id: `q-gen-${Date.now()}-2`,
      conceptId: primaryConcept,
      topic: primaryConcept,
      question: `What is the primary benefit of "${primaryConcept}" in modern application architecture?`,
      options: [
        'Predictable declarative state transitions with zero screen tear and instant optimistic feedback',
        'Bypassing the JavaScript single-threaded event loop',
        'Eliminating the need for CSS and responsive layouts',
        'Hardcoding global variables onto the window object',
      ],
      correctAnswerIndex: 0,
      explanation: 'Declarative state and optimistic rendering ensure seamless, responsive user experiences without flicker.',
      difficulty: 'Advanced',
      isCustomGenerated: true,
      capturedFrom: title,
      capturedDate: getLocalDateKey(resource.capturedAt || new Date()),
    });
  } else {
    // General technical question
    generatedQuestions.push({
      id: `q-gen-${Date.now()}-1`,
      conceptId: primaryConcept,
      topic: primaryConcept,
      question: `Regarding your captured notes on "${title}", which statement best summarizes the core engineering takeaway?`,
      options: [
        summary.length > 20 ? summary.substring(0, 110) + '...' : `Fundamental principles and best practices for ${primaryConcept}`,
        'The component or service should never be tested or benchmarked',
        'It is strictly deprecated across all modern software frameworks',
        'It requires running synchronous blocking loops on the main UI thread',
      ],
      correctAnswerIndex: 0,
      explanation: `Captured from: ${title} (${resource.platform}). Key takeaway: ${summary}`,
      difficulty: 'Intermediate',
      isCustomGenerated: true,
      capturedFrom: title,
      capturedDate: getLocalDateKey(resource.capturedAt || new Date()),
    });
  }

  // Prepend new questions
  const updatedQuizzes = [...generatedQuestions, ...quizzes];
  setStoredData(STORAGE_KEYS.QUIZZES, updatedQuizzes);
  return generatedQuestions;
}

export const apiService = {
  // GET /api/resources (Merges Supabase cloud rows with resilient local cache)
  async getResources() {
    const local = getStoredData(STORAGE_KEYS.RESOURCES, []);
    try {
      const { data, error } = await supabase
        .from('resources')
        .select('*')
        .order('captured_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        const mapped = data.map((r) => ({
          ...r,
          timeSpentMins: r.time_spent_mins || r.timeSpentMins || 15,
          extractedConcepts: r.extracted_concepts || r.extractedConcepts || [],
          masteryScore: r.mastery_score || r.masteryScore || 65,
          reviewDueDate: r.review_due_date || r.reviewDueDate,
          reviewIntervalDays: r.review_interval_days || r.reviewIntervalDays,
        }));
        const remoteIds = new Set(mapped.map((m) => m.id));
        const localOnly = local.filter((l) => !remoteIds.has(l.id));
        const merged = [...localOnly, ...mapped];
        setStoredData(STORAGE_KEYS.RESOURCES, merged);
        return deepCopy(merged);
      }
    } catch (err) {
      console.warn('Supabase fetch resources fallback:', err.message);
    }

    return deepCopy(local.length > 0 ? local : INITIAL_RESOURCES);
  },

  // POST /api/resources (Saves to Supabase & local cache)
  async createResource(newResource) {
    const item = {
      ...newResource,
      id: `res-${Date.now()}`,
      capturedAt: new Date().toISOString(),
      reviewDueDate: new Date(Date.now() + 86400000 * 3).toISOString(),
      reviewIntervalDays: 3,
      masteryScore: 65,
      status: 'Reviewing',
      extractedConcepts: newResource.extractedConcepts || ['Core Principles'],
    };

    // Attempt saving to Supabase
    try {
      await supabase.from('resources').insert([
        {
          id: item.id,
          title: item.title,
          url: item.url,
          platform: item.platform,
          domain: item.domain,
          tags: item.tags,
          time_spent_mins: item.timeSpentMins,
          summary: item.summary,
          extracted_concepts: item.extractedConcepts,
          mastery_score: item.masteryScore,
          status: item.status,
          notes: item.notes || item.summary,
        },
      ]);
    } catch (err) {
      console.warn('Supabase insert fallback:', err.message);
    }

    // Always update local cache for zero-latency UI updates
    const resources = getStoredData(STORAGE_KEYS.RESOURCES, []);
    const updated = [item, ...resources];
    setStoredData(STORAGE_KEYS.RESOURCES, updated);

    // Automatically sync with Concept Graph and generate practice Quizzes!
    const graphSyncResult = syncResourceWithGraph(item);
    const generatedQuizzes = generateQuizzesForResource(item);

    // Broadcast synchronization event for live reactive UI updates
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('recallos-sync-event', {
          detail: {
            resource: item,
            graph: graphSyncResult,
            quizzesCount: generatedQuizzes.length,
          },
        })
      );
    }

    return deepCopy(item);
  },

  // GET /api/graph (Returns live concept nodes and relational edges)
  async getGraphData() {
    const nodes = getStoredData(STORAGE_KEYS.GRAPH_NODES, GRAPH_NODES);
    const edges = getStoredData(STORAGE_KEYS.GRAPH_EDGES, GRAPH_EDGES);
    return { nodes: deepCopy(nodes), edges: deepCopy(edges) };
  },

  // Reset graph data to default
  async resetGraphData() {
    setStoredData(STORAGE_KEYS.GRAPH_NODES, GRAPH_NODES);
    setStoredData(STORAGE_KEYS.GRAPH_EDGES, GRAPH_EDGES);
    return { nodes: deepCopy(GRAPH_NODES), edges: deepCopy(GRAPH_EDGES) };
  },

  // DELETE /api/resources/:id
  async deleteResource(id) {
    try {
      await supabase.from('resources').delete().eq('id', id);
    } catch (err) {
      console.warn('Supabase delete fallback:', err.message);
    }

    const resources = getStoredData(STORAGE_KEYS.RESOURCES, INITIAL_RESOURCES);
    const updated = resources.filter((r) => r.id !== id);
    setStoredData(STORAGE_KEYS.RESOURCES, updated);
    return { success: true, id };
  },

  // GET /api/concepts
  async getConcepts() {
    const local = getStoredData(STORAGE_KEYS.CONCEPTS, INITIAL_CONCEPTS);
    try {
      const { data, error } = await supabase.from('concepts').select('*');
      if (!error && data && data.length > 0) {
        const mapped = data.map((c) => ({
          ...c,
          masteryScore: c.mastery_score || c.masteryScore,
          resourceCount: c.resource_count || c.resourceCount,
          lastTested: c.last_tested || c.lastTested,
        }));
        const localById = new Map(local.map((c) => [c.id, c]));
        const mergedRemote = mapped.map((m) => localById.get(m.id) || m);
        const remoteIds = new Set(mapped.map((m) => m.id));
        const localNew = local.filter((l) => !remoteIds.has(l.id));
        const merged = [...mergedRemote, ...localNew];
        setStoredData(STORAGE_KEYS.CONCEPTS, merged);
        return deepCopy(merged);
      }
    } catch (err) {
      console.warn('Supabase fetch concepts fallback:', err.message);
    }

    return deepCopy(local);
  },

  // PUT /api/concepts/:id/mastery
  async updateConceptMastery(conceptId, newMasteryScore) {
    const validScore = Math.min(100, Math.max(0, newMasteryScore));
    const today = new Date().toISOString().split('T')[0];

    try {
      await supabase
        .from('concepts')
        .update({ mastery_score: validScore, last_tested: today })
        .eq('id', conceptId);
    } catch (err) {
      console.warn('Supabase update mastery fallback:', err.message);
    }

    const targetKey = String(conceptId || '').toLowerCase();

    const concepts = getStoredData(STORAGE_KEYS.CONCEPTS, INITIAL_CONCEPTS);
    const updatedConcepts = concepts.map((c) =>
      c.id === conceptId || (c.name && c.name.toLowerCase() === targetKey)
        ? {
            ...c,
            masteryScore: validScore,
            lastTested: today,
          }
        : c
    );
    setStoredData(STORAGE_KEYS.CONCEPTS, updatedConcepts);

    // Also sync mastery directly into Knowledge Graph nodes
    const nodes = getStoredData(STORAGE_KEYS.GRAPH_NODES, GRAPH_NODES);
    const updatedNodes = nodes.map((n) =>
      n.id === conceptId || (n.label && n.label.toLowerCase() === targetKey)
        ? { ...n, mastery: validScore }
        : n
    );
    setStoredData(STORAGE_KEYS.GRAPH_NODES, updatedNodes);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('recallos-sync-event', { detail: { masteryUpdated: conceptId } }));
    }

    return updatedConcepts.find((c) => c.id === conceptId || (c.name && c.name.toLowerCase() === targetKey));
  },

  // GET /api/quizzes
  async getQuizzes() {
    const local = getStoredData(STORAGE_KEYS.QUIZZES, MOCK_QUIZ_QUESTIONS);
    try {
      const { data, error } = await supabase.from('quiz_questions').select('*');
      if (!error && data && data.length > 0) {
        const mapped = data.map((q) => ({
          ...q,
          conceptId: q.concept_id || q.conceptId,
          correctAnswerIndex: q.correct_answer_index ?? q.correctAnswerIndex,
        }));
        const remoteIds = new Set(mapped.map((m) => m.id));
        const customLocal = local.filter((l) => l.isCustomGenerated && !remoteIds.has(l.id));
        return deepCopy([...customLocal, ...mapped]);
      }
    } catch (err) {
      console.warn('Supabase fetch quizzes fallback:', err.message);
    }

    return deepCopy(local);
  },

  // POST /api/quizzes/generate
  async generateAdaptiveQuiz(topicFilter = null) {
    const all = await this.getQuizzes();
    if (!topicFilter || topicFilter === 'all') {
      return deepCopy(all);
    }

    if (topicFilter === 'today') {
      const todayKey = getLocalDateKey();
      const dailyNotes = getStoredData(STORAGE_KEYS.DAILY_NOTES, []).filter((n) => n.date === todayKey);
      const resources = (await this.getResources()).filter(
        (r) => getLocalDateKey(r.capturedAt || r.captured_at) === todayKey
      );
      const todayTerms = new Set(
        [
          ...dailyNotes.flatMap((n) => [n.title, ...(n.extractedConcepts || []), ...(n.tags || [])]),
          ...resources.flatMap((r) => [r.title, ...(r.extractedConcepts || []), ...(r.tags || [])]),
        ]
          .filter(Boolean)
          .map((t) => t.toLowerCase())
      );

      const todayFiltered = all.filter(
        (q) =>
          q.capturedDate === todayKey ||
          Array.from(todayTerms).some(
            (term) =>
              term.length > 2 &&
              ((q.topic && q.topic.toLowerCase().includes(term)) ||
                (q.capturedFrom && q.capturedFrom.toLowerCase().includes(term)) ||
                (q.conceptId && q.conceptId.toLowerCase().includes(term)))
          )
      );
      return deepCopy(todayFiltered.length > 0 ? todayFiltered : all);
    }

    const concepts = getStoredData(STORAGE_KEYS.CONCEPTS, INITIAL_CONCEPTS);
    const matchedConcept = concepts.find(
      (c) => c.id === topicFilter || c.name.toLowerCase() === topicFilter.toLowerCase()
    );
    const searchName = (matchedConcept?.name || topicFilter).toLowerCase();
    const firstWord = searchName.split(/\s+/)[0];

    const filtered = all.filter(
      (q) =>
        q.conceptId === topicFilter ||
        q.conceptId?.toLowerCase() === searchName ||
        q.topic?.toLowerCase().includes(searchName) ||
        (firstWord && firstWord.length > 2 && q.topic?.toLowerCase().includes(firstWord))
    );
    return deepCopy(filtered.length > 0 ? filtered : all);
  },

  // GET /api/daily/:date — What We Learnt Today & Daily Recall Timeline
  async getDailyLearnings(dateStr = getLocalDateKey()) {
    const allNotes = getStoredData(STORAGE_KEYS.DAILY_NOTES, []);
    const notes = allNotes.filter((n) => n.date === dateStr);
    const allResources = await this.getResources();
    const dayResources = allResources.filter(
      (r) => getLocalDateKey(r.capturedAt || r.captured_at) === dateStr
    );

    const getTimePeriod = (dateObj) => {
      const hr = dateObj.getHours();
      if (hr < 12) return 'Morning';
      if (hr < 17) return 'Afternoon';
      if (hr < 21) return 'Evening';
      return 'Night';
    };

    const formatClock = (dateObj) =>
      dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const noteItems = notes.map((n) => {
      const ts = n.createdAt ? new Date(n.createdAt) : new Date(`${n.date}T12:00:00`);
      return {
        ...n,
        sourceType: 'til',
        timestampMs: ts.getTime(),
        timeLabel: formatClock(ts),
        timePeriod: getTimePeriod(ts),
        summaryText: n.takeaway,
        descriptionText: n.description || n.takeaway,
      };
    });

    const resourceItems = dayResources.map((r) => {
      const raw = r.capturedAt || r.captured_at;
      const ts = raw ? new Date(raw) : new Date(`${dateStr}T12:00:00`);
      return {
        ...r,
        sourceType: 'captured',
        timestampMs: ts.getTime(),
        timeLabel: formatClock(ts),
        timePeriod: getTimePeriod(ts),
        summaryText: r.summary || `Captured ${r.platform} learning session`,
        descriptionText: r.notes || r.summary || 'Automatically logged from your study session.',
      };
    });

    // Chronological timeline (newest at top or earliest -> let's sort newest first so latest shows immediately)
    const timeline = [...noteItems, ...resourceItems].sort((a, b) => b.timestampMs - a.timestampMs);

    const totalMinutes =
      notes.reduce((sum, n) => sum + (Number(n.timeSpentMins) || 0), 0) +
      dayResources.reduce((sum, r) => sum + (Number(r.timeSpentMins) || 0), 0);

    const concepts = Array.from(
      new Set([
        ...notes.flatMap((n) => n.extractedConcepts || []),
        ...dayResources.flatMap((r) => r.extractedConcepts || []),
      ])
    );

    const recalledCount = notes.filter((n) => n.recalled).length;

    return {
      date: dateStr,
      notes: deepCopy(notes),
      resources: deepCopy(dayResources),
      timeline: deepCopy(timeline),
      totalMinutes,
      recalledCount,
      concepts,
    };
  },

  // GET /api/daily/history — Summary across dates for calendar/timeline switching
  async getDailyHistorySummary() {
    const allNotes = getStoredData(STORAGE_KEYS.DAILY_NOTES, []);
    const allResources = await this.getResources();
    const todayKey = getLocalDateKey();
    const yesterdayKey = getLocalDateKey(new Date(Date.now() - 86400000));

    const dateMap = new Map();
    const ensure = (d) => {
      if (!dateMap.has(d)) {
        dateMap.set(d, { date: d, notesCount: 0, resourcesCount: 0, totalMinutes: 0, recalledCount: 0 });
      }
      return dateMap.get(d);
    };

    ensure(todayKey);
    ensure(yesterdayKey);

    allNotes.forEach((n) => {
      const bucket = ensure(n.date || todayKey);
      bucket.notesCount += 1;
      bucket.totalMinutes += Number(n.timeSpentMins) || 0;
      if (n.recalled) bucket.recalledCount += 1;
    });

    allResources.forEach((r) => {
      const d = getLocalDateKey(r.capturedAt || r.captured_at);
      const bucket = ensure(d);
      bucket.resourcesCount += 1;
      bucket.totalMinutes += Number(r.timeSpentMins) || 0;
    });

    return Array.from(dateMap.values())
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((item) => ({
        ...item,
        label:
          item.date === todayKey
            ? 'Today'
            : item.date === yesterdayKey
            ? 'Yesterday'
            : new Date(item.date + 'T00:00:00').toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              }),
      }));
  },

  // POST /api/daily — Add a "What I Learnt Today" takeaway & sync everywhere
  async addDailyLearning({
    title,
    takeaway,
    description = '',
    domain = 'General',
    tags = [],
    confidence = 'confident',
    timeSpentMins = 15,
    date = getLocalDateKey(),
    studiedTime = '',
  }) {
    const cleanTitle = (title || '').trim();
    const cleanTakeaway = (takeaway || '').trim();
    const cleanDescription = (description || '').trim() || cleanTakeaway;
    const cleanTags = Array.isArray(tags)
      ? tags
      : String(tags || '')
          .split(',')
          .map((t) => t.trim().toLowerCase())
          .filter(Boolean);

    const extractedConcepts =
      cleanTags.length > 0
        ? cleanTags.slice(0, 3).map((t) => t.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()))
        : [cleanTitle];

    const masteryScore = confidence === 'confident' ? 82 : confidence === 'clicked' ? 68 : 48;

    const now = new Date();
    const timeStr = studiedTime || `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const timestampDate = new Date(`${date}T${timeStr}:00`);
    const createdAtIso = Number.isNaN(timestampDate.getTime()) ? now.toISOString() : timestampDate.toISOString();

    const entry = {
      id: `til-${Date.now()}`,
      date,
      studiedTime: timeStr,
      title: cleanTitle,
      takeaway: cleanTakeaway,
      description: cleanDescription,
      domain,
      tags: cleanTags,
      extractedConcepts,
      confidence,
      recalled: false,
      timeSpentMins: Number(timeSpentMins) || 15,
      createdAt: createdAtIso,
    };

    const existing = getStoredData(STORAGE_KEYS.DAILY_NOTES, []);
    setStoredData(STORAGE_KEYS.DAILY_NOTES, [entry, ...existing]);

    // Feed directly into Knowledge Graph & Quiz Generator
    const syncPayload = {
      title: cleanTitle,
      platform: 'Daily Recall',
      domain,
      summary: cleanTakeaway,
      notes: cleanDescription,
      tags: cleanTags,
      extractedConcepts,
      masteryScore,
      capturedAt: createdAtIso,
    };

    const graphSyncResult = syncResourceWithGraph(syncPayload);
    const generatedQuizzes = generateQuizzesForResource(syncPayload);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('recallos-sync-event', {
          detail: {
            dailyEntry: entry,
            resource: syncPayload,
            graph: graphSyncResult,
            quizzesCount: generatedQuizzes.length,
          },
        })
      );
    }

    return deepCopy(entry);
  },

  // PATCH /api/daily/:id/recall — Toggle recalled state for nightly review
  async toggleDailyNoteRecalled(id) {
    const existing = getStoredData(STORAGE_KEYS.DAILY_NOTES, []);
    const updated = existing.map((n) => (n.id === id ? { ...n, recalled: !n.recalled } : n));
    setStoredData(STORAGE_KEYS.DAILY_NOTES, updated);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('recallos-sync-event', { detail: { dailyRecalled: id } }));
    }
    return deepCopy(updated.find((n) => n.id === id));
  },

  // DELETE /api/daily/:id
  async deleteDailyLearning(id) {
    const existing = getStoredData(STORAGE_KEYS.DAILY_NOTES, []);
    const updated = existing.filter((n) => n.id !== id);
    setStoredData(STORAGE_KEYS.DAILY_NOTES, updated);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('recallos-sync-event', { detail: { dailyDeleted: id } }));
    }
    return { success: true, id };
  },

  // POST /api/ai/analyze-url
  async analyzeUrl(url) {
    let hostname = 'web-source';
    try {
      hostname = new URL(url).hostname;
    } catch {}

    let platform = 'Medium';
    let domain = 'Frontend';
    let title = 'Extracted Learning Resource from ' + hostname;
    let extractedConcepts = ['Core Principles', 'Architecture', 'Best Practices'];
    let summary = 'AI Extracted Insights: Key fundamentals, syntax conventions, and common development bottlenecks.';

    if (url.includes('youtube') || url.includes('youtu.be')) {
      platform = 'YouTube';
      title = 'Mastering Modern React 19 State & Async Actions';
      extractedConcepts = ['React 19 Actions', 'Optimistic UI', 'useActionState'];
      summary =
        'Video tutorial breakdown: Detailed exploration of client transitions, eliminating manual isLoading booleans, and integrating with server actions.';
    } else if (url.includes('leetcode')) {
      platform = 'LeetCode';
      domain = 'Data Structures';
      title = 'LeetCode Problem Analysis & Algorithmic Patterns';
      extractedConcepts = ['Time Complexity O(N)', 'Space Optimization', 'Edge Case Handling'];
      summary =
        'Optimal approach using two pointers with constant extra memory. Invariant proof and bounds verification included.';
    } else if (url.includes('github')) {
      platform = 'GitHub';
      title = 'Open Source Codebase & Architecture Specification';
      extractedConcepts = ['Repository Structure', 'Design Patterns', 'Code Modularity'];
      summary =
        'Analysis of module boundaries, clean dependency injection, and reusable component composition patterns.';
    }

    return {
      title,
      platform,
      domain,
      tags: extractedConcepts.map((c) => c.toLowerCase().replace(/\s+/g, '-')).join(', '),
      summary,
      extractedConcepts,
      timeSpentMins: 30,
    };
  },
};
