/**
 * Module 4: Interactive Knowledge Graph
 * Visually connects related concepts, architectural relationships, and mastery levels.
 * Demonstrates:
 * - Interactive SVG/Canvas node-link graph with physics layout
 * - Node selection & state inspection
 * - Color-coded mastery radar integration
 * - Reactive auto-update upon resource capture
 * - Full light/bright & dark theme support
 */
import React, { useState, useMemo, useEffect } from 'react';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { ProgressBar } from '../../components/common/ProgressBar';
import { GRAPH_NODES, GRAPH_EDGES } from '../../services/mockData';
import { apiService } from '../../services/apiService';
import { useRecallStore } from '../../store/useRecallStore';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Network,
  Sparkles,
  HelpCircle,
  BookOpen,
  Info,
  Maximize2,
  RefreshCw,
  Zap,
} from 'lucide-react';

export const GraphView = () => {
  const navigate = useNavigate();
  const { theme } = useRecallStore();

  const { data: graphData = { nodes: GRAPH_NODES, edges: GRAPH_EDGES }, refetch } = useQuery({
    queryKey: ['graphData'],
    queryFn: () => apiService.getGraphData(),
  });

  const [selectedNodeId, setSelectedNodeId] = useState('c-2');
  const [hoveredNodeId, setHoveredNodeId] = useState(null);
  const [newCaptureAlert, setNewCaptureAlert] = useState(null);

  useEffect(() => {
    const handleSync = async (e) => {
      const res = await refetch();
      const updated = res.data;
      if (e.detail?.resource && updated?.nodes?.length) {
        setNewCaptureAlert(`Captured: "${e.detail.resource.title}" synced to Knowledge Graph!`);
        const latestNode = updated.nodes[updated.nodes.length - 1];
        if (latestNode) {
          setSelectedNodeId(latestNode.id);
        }
        setTimeout(() => setNewCaptureAlert(null), 5000);
      }
    };

    window.addEventListener('recallos-sync-event', handleSync);
    return () => window.removeEventListener('recallos-sync-event', handleSync);
  }, [refetch]);

  const nodes = graphData?.nodes || [];
  const edges = graphData?.edges || [];

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) || nodes[0] || {},
    [nodes, selectedNodeId]
  );

  // Connected neighbors for active node
  const connectedEdges = useMemo(() => {
    return edges.filter(
      (e) => e.source === selectedNodeId || e.target === selectedNodeId
    );
  }, [edges, selectedNodeId]);

  const connectedNodeIds = useMemo(() => {
    const ids = new Set();
    connectedEdges.forEach((e) => {
      ids.add(e.source);
      ids.add(e.target);
    });
    return ids;
  }, [connectedEdges]);

  // Node position helper lookup
  const nodeMap = useMemo(() => {
    const map = {};
    nodes.forEach((n) => {
      map[n.id] = n;
    });
    return map;
  }, [nodes]);

  const getNodeColor = (mastery) => {
    if (mastery >= 80) return '#10B981'; // Emerald
    if (mastery >= 60) return '#6366F1'; // Indigo
    return '#F43F5E'; // Rose (Gap)
  };

  const isDark = theme === 'dark';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Dynamic Sync Banner */}
      {newCaptureAlert && (
        <div className="p-4 rounded-2xl bg-teal-500/15 border border-teal-500/40 text-teal-800 dark:text-teal-200 flex items-center justify-between shadow-md animate-bounce-subtle">
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            <Zap className="w-5 h-5 text-teal-600 dark:text-teal-400 animate-pulse" />
            <span>{newCaptureAlert}</span>
          </div>
          <span className="text-xs bg-teal-600 text-white dark:bg-teal-400 dark:text-slate-900 font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">
            Live Synced
          </span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 glass-panel p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/60 shadow-sm transition-colors">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-teal-500/10 text-teal-600 dark:bg-teal-500/20 dark:text-teal-300 border border-teal-500/30">
              <Network className="w-5 h-5" />
            </span>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Interactive Knowledge Graph</h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 max-w-2xl leading-relaxed font-medium">
            Your mind isn’t a list of folders — it’s a network of concepts. Automatically connects every resource you capture into relational concept nodes with mastery tracking.
          </p>
        </div>

        {/* Legend & Action */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 bg-slate-100 dark:bg-slate-900/80 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold shadow-sm">
            <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Mastered (&gt;80%)
            </span>
            <span className="flex items-center gap-1.5 text-indigo-700 dark:text-indigo-400">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span> Solid (60-80%)
            </span>
            <span className="flex items-center gap-1.5 text-rose-700 dark:text-rose-400">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse"></span> Active Gap (&lt;60%)
            </span>
          </div>

          <Button
            variant="ghost"
            size="sm"
            icon={RefreshCw}
            onClick={async () => {
              await apiService.resetGraphData();
              refetch();
            }}
            title="Reset Knowledge Graph to default template"
          >
            Reset
          </Button>
        </div>
      </div>

      {/* Main Graph Canvas & Inspector Side Pane */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* SVG Interactive Canvas */}
        <div className="lg:col-span-2 glass-panel rounded-2xl border border-slate-200 dark:border-slate-800 p-4 relative overflow-hidden flex flex-col justify-between min-h-[520px] bg-slate-50/80 dark:bg-[#070A10] shadow-sm transition-colors">
          <div className="absolute top-4 left-4 z-10 flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 bg-white/90 dark:bg-slate-950/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 font-medium shadow-sm">
            <Info className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span>Click any node to inspect relationships, mastery, and adaptive drills</span>
          </div>

          <svg
            className="w-full h-[520px] select-none"
            viewBox="0 0 980 520"
            preserveAspectRatio="xMidYMid meet"
          >
            {/* Background Grid Pattern */}
            <defs>
              <pattern id="graph-grid" width="30" height="30" patternUnits="userSpaceOnUse">
                <path
                  d="M 30 0 L 0 0 0 30"
                  fill="none"
                  stroke={isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.05)'}
                  strokeWidth="1"
                />
              </pattern>
            </defs>

            <rect width="100%" height="100%" fill="url(#graph-grid)" />

            {/* Render Edges */}
            {edges.map((edge, idx) => {
              const src = nodeMap[edge.source];
              const tgt = nodeMap[edge.target];
              if (!src || !tgt) return null;

              const isConnected =
                edge.source === selectedNodeId || edge.target === selectedNodeId;

              const midX = (src.x + tgt.x) / 2;
              const midY = (src.y + tgt.y) / 2;

              const lineStroke = isConnected
                ? (isDark ? '#818CF8' : '#4F46E5')
                : (isDark ? '#1E293B' : '#CBD5E1');

              const pillFill = isDark ? '#070A10' : '#FFFFFF';
              const pillStroke = isConnected
                ? (isDark ? '#6366F1' : '#4F46E5')
                : (isDark ? '#1E293B' : '#E2E8F0');
              const textFill = isConnected
                ? (isDark ? '#C7D2FE' : '#312E81')
                : (isDark ? '#94A3B8' : '#64748B');

              return (
                <g key={`edge-${idx}`}>
                  <line
                    x1={src.x}
                    y1={src.y}
                    x2={tgt.x}
                    y2={tgt.y}
                    stroke={lineStroke}
                    strokeWidth={isConnected ? 2.5 : 1.2}
                    strokeDasharray={isConnected ? 'none' : '4,4'}
                    opacity={isConnected ? 1 : 0.7}
                  />
                  {/* Clean Pill Backdrop on Edge Label */}
                  <g transform={`translate(${midX}, ${midY})`}>
                    <rect
                      x="-44"
                      y="-9"
                      width="88"
                      height="18"
                      rx="9"
                      fill={pillFill}
                      stroke={pillStroke}
                      strokeWidth="1"
                      opacity="0.95"
                    />
                    <text
                      y="3.5"
                      fill={textFill}
                      fontSize="9"
                      fontWeight="600"
                      fontFamily="monospace"
                      textAnchor="middle"
                      className="select-none pointer-events-none"
                    >
                      {edge.label}
                    </text>
                  </g>
                </g>
              );
            })}

            {/* Render Nodes */}
            {nodes.map((node) => {
              const isSelected = node.id === selectedNodeId;
              const isNeighbor = connectedNodeIds.has(node.id);
              const nodeColor = getNodeColor(node.mastery);

              const circleFill = isDark ? '#0F1626' : '#FFFFFF';
              const pillFill = isDark ? '#070A10' : '#FFFFFF';
              const pillStroke = isSelected
                ? (isDark ? '#6366F1' : '#4F46E5')
                : (isDark ? 'rgba(255, 255, 255, 0.12)' : '#CBD5E1');
              const pillTextFill = isSelected
                ? (isDark ? '#FFFFFF' : '#0F172A')
                : (isDark ? '#CBD5E1' : '#334155');

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  onClick={() => setSelectedNodeId(node.id)}
                  onMouseEnter={() => setHoveredNodeId(node.id)}
                  onMouseLeave={() => setHoveredNodeId(null)}
                  className="cursor-pointer transition-transform duration-200"
                >
                  {/* Pulsing ring for gaps */}
                  {node.mastery < 60 && (
                    <circle
                      r={node.size + 8}
                      fill="none"
                      stroke="#EF4444"
                      strokeWidth="1.5"
                      opacity="0.6"
                      className="animate-ping"
                    />
                  )}

                  {/* Pulsing ring for newly captured nodes */}
                  {node.isNewlyCaptured && (
                    <circle
                      r={node.size + 10}
                      fill="none"
                      stroke="#14B8A6"
                      strokeWidth="2"
                      opacity="0.75"
                      className="animate-ping"
                    />
                  )}

                  {/* Outer selection ring */}
                  {isSelected && (
                    <circle
                      r={node.size + 6}
                      fill="none"
                      stroke={isDark ? '#6366F1' : '#4F46E5'}
                      strokeWidth="2.5"
                      strokeDasharray="4,4"
                      className="animate-spin-slow"
                    />
                  )}

                  {/* Main Node Bubble */}
                  <circle
                    r={node.size}
                    fill={circleFill}
                    stroke={nodeColor}
                    strokeWidth={isSelected ? 3.5 : 2.5}
                    className="transition-all hover:scale-110"
                    style={{
                      filter: `drop-shadow(0 0 10px ${nodeColor}40)`,
                    }}
                  />

                  {/* Mastery Percentage inside Node */}
                  <text
                    dy="-2"
                    textAnchor="middle"
                    fill={isDark ? '#F8FAFC' : '#0F172A'}
                    fontSize="11"
                    fontWeight="bold"
                    fontFamily="monospace"
                  >
                    {node.mastery}%
                  </text>

                  {/* Group Label */}
                  <text
                    dy="10"
                    textAnchor="middle"
                    fill={nodeColor}
                    fontSize="8"
                    fontWeight="700"
                    textTransform="uppercase"
                  >
                    {node.group ? node.group.substring(0, 3) : 'CON'}
                  </text>

                  {/* Node Name pill with background so it NEVER overlaps lines */}
                  <g transform={`translate(0, ${node.size + 15})`}>
                    <rect
                      x="-56"
                      y="-9"
                      width="112"
                      height="18"
                      rx="9"
                      fill={pillFill}
                      stroke={pillStroke}
                      strokeWidth="1.2"
                      opacity="0.97"
                    />
                    <text
                      y="3.5"
                      textAnchor="middle"
                      fill={pillTextFill}
                      fontSize="10"
                      fontWeight={isSelected ? 'bold' : '600'}
                      className="select-none pointer-events-none font-sans"
                    >
                      {node.label}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Concept Deep-Dive Inspector */}
        <Card className="flex flex-col justify-between space-y-4">
          <div>
            <Card.Header>
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Concept Inspector
                  </span>
                </div>
                <Badge variant={selectedNode.mastery < 60 ? 'danger' : 'success'}>
                  {selectedNode.mastery < 60 ? 'Gap Detected' : 'Mastered'}
                </Badge>
              </div>
            </Card.Header>

            <Card.Body className="space-y-4">
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {selectedNode.label || 'Select a Concept'}
                </h3>
                <span className="text-xs text-teal-700 dark:text-teal-300 font-mono font-semibold">
                  Domain: {selectedNode.group || 'General'}
                </span>
              </div>

              <ProgressBar
                value={selectedNode.mastery || 50}
                label="Topic Mastery Level"
                color={selectedNode.mastery < 60 ? 'rose' : 'emerald'}
              />

              {/* Gap Warning Banner if < 60 */}
              {selectedNode.mastery < 60 && (
                <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-800 dark:text-rose-300 space-y-1 font-medium shadow-sm">
                  <span className="font-bold block">Action Recommended:</span>
                  <p>
                    Performance diagnostic indicates low retention on dependency semantics and effect cleanups. Practice with adaptive quiz.
                  </p>
                </div>
              )}

              {/* Connected Relationships */}
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 block mb-2">
                  Active Knowledge Links ({connectedEdges.length}):
                </span>
                <div className="space-y-2">
                  {connectedEdges.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400 italic">No connected nodes yet.</p>
                  ) : (
                    connectedEdges.map((edge, idx) => {
                      const targetId = edge.source === selectedNodeId ? edge.target : edge.source;
                      const targetNode = nodeMap[targetId];
                      return (
                        <div
                          key={idx}
                          className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs shadow-sm"
                        >
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            {targetNode?.label || targetId}
                          </span>
                          <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-teal-800 dark:text-teal-300">
                            {edge.label}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </Card.Body>
          </div>

          <Card.Footer>
            <div className="w-full flex items-center gap-2">
              <Button
                variant="primary"
                className="w-full text-xs"
                icon={HelpCircle}
                onClick={() => navigate('/quiz')}
              >
                Launch Adaptive Drill
              </Button>
            </div>
          </Card.Footer>
        </Card>
      </div>
    </div>
  );
};
