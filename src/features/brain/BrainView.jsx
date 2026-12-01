/**
 * Module 5: Ask Your Brain (AI Learning Assistant / Second Brain RAG)
 * Allows students to query their collected learning materials and technical computer science concepts.
 */
import React, { useState, useRef, useEffect } from 'react';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { useRecallStore } from '../../store/useRecallStore';
import {
  BotMessageSquare,
  Send,
  Sparkles,
  RotateCcw,
  BookOpen,
  Link2,
  ExternalLink,
  User,
  Brain,
  Quote,
  Code,
} from 'lucide-react';

const SUGGESTED_QUERIES = [
  'What have I tracked recently in my study list?',
  'Why does useEffect need a cleanup function?',
  'How does the Two Sum hash map solution work?',
  'What are the rules of reconciliation in Virtual DOM?',
  'What are my current knowledge gaps?',
];

// Helper to format AI responses with code blocks and bold text cleanly
const FormattedMessage = ({ content }) => {
  if (!content) return null;

  // Split code blocks
  const parts = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2 text-xs sm:text-sm leading-relaxed">
      {parts.map((part, idx) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          const lines = part.slice(3, -3).trim().split('\n');
          const lang = lines[0].match(/^[a-z]+/i) ? lines[0] : '';
          const code = lang ? lines.slice(1).join('\n') : lines.join('\n');

          return (
            <div key={idx} className="my-2 rounded-xl bg-slate-950 border border-slate-800 overflow-hidden">
              {lang && (
                <div className="px-3 py-1 bg-slate-900 border-b border-slate-800 text-[10px] font-mono text-slate-400">
                  {lang}
                </div>
              )}
              <pre className="p-3 text-[11px] sm:text-xs font-mono text-teal-300 overflow-x-auto">
                <code>{code}</code>
              </pre>
            </div>
          );
        }

        // Render normal text with paragraphs and bolding
        return (
          <div key={idx} className="space-y-1.5 whitespace-pre-line">
            {part.split('\n\n').map((para, pIdx) => (
              <p key={pIdx}>
                {para.split(/(\*\*.*?\*\*)/g).map((segment, sIdx) => {
                  if (segment.startsWith('**') && segment.endsWith('**')) {
                    return (
                      <strong key={sIdx} className="font-bold text-inherit">
                        {segment.slice(2, -2)}
                      </strong>
                    );
                  }
                  return segment;
                })}
              </p>
            ))}
          </div>
        );
      })}
    </div>
  );
};

export const BrainView = () => {
  const {
    brainMessages,
    isBrainThinking,
    askBrainQuery,
    clearBrainHistory,
    theme,
  } = useRecallStore();

  const [inputQuery, setInputQuery] = useState('');
  const [selectedScope, setSelectedScope] = useState('all');
  const [recentCaptureChip, setRecentCaptureChip] = useState(null);
  const chatBottomRef = useRef(null);

  // Auto-scroll chat to bottom
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [brainMessages, isBrainThinking]);

  useEffect(() => {
    const handleSync = (e) => {
      if (e.detail?.resource) {
        setRecentCaptureChip(e.detail.resource.title);
      }
    };
    window.addEventListener('recallos-sync-event', handleSync);
    return () => window.removeEventListener('recallos-sync-event', handleSync);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!inputQuery.trim() || isBrainThinking) return;

    askBrainQuery(inputQuery.trim(), selectedScope);
    setInputQuery('');
  };

  const handlePromptClick = (prompt) => {
    askBrainQuery(prompt, selectedScope);
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
      {/* Header */}
      <div className="glass-panel p-6 rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-[#111724]/90 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm transition-colors">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-400 border border-teal-200 dark:border-teal-500/20">
              <BotMessageSquare className="w-5 h-5" />
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Ask Your Brain</h2>
            <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 dark:bg-teal-500/10 dark:text-teal-300 border border-teal-300 dark:border-teal-500/25">
              RAG Intelligence
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-2 max-w-2xl leading-relaxed font-medium">
            A conversational intelligence layer indexed over your personal learning vault. Answers questions from your real study sessions or explains any CS, React, and algorithm concepts with citations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedScope}
            onChange={(e) => setSelectedScope(e.target.value)}
            className="px-3.5 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-300 focus:outline-none focus:border-teal-500 shadow-sm"
          >
            <option value="all">Scope: Entire Vault</option>
            <option value="frontend">Frontend Notes</option>
            <option value="backend">Backend &amp; APIs</option>
            <option value="dsa">DSA &amp; Algorithms</option>
          </select>

          <Button
            variant="ghost"
            size="sm"
            icon={RotateCcw}
            onClick={clearBrainHistory}
            className="text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            Reset
          </Button>
        </div>
      </div>

      {/* Suggested Inquiries */}
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2 block">
          Suggested Technical Questions:
        </span>
        <div className="flex flex-wrap gap-2">
          {recentCaptureChip && (
            <button
              onClick={() => handlePromptClick(`What did I learn from "${recentCaptureChip}"?`)}
              className="text-xs font-bold px-3 py-1.5 rounded-xl bg-teal-50 border border-teal-400 text-teal-900 dark:bg-teal-500/20 dark:border-teal-500/50 dark:text-teal-200 transition flex items-center gap-1.5 animate-pulse shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>Ask about latest: "{recentCaptureChip}"</span>
            </button>
          )}

          {SUGGESTED_QUERIES.map((q, idx) => (
            <button
              key={idx}
              onClick={() => handlePromptClick(q)}
              className="text-xs font-medium px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-teal-500 dark:hover:border-teal-500/40 hover:text-slate-900 dark:hover:text-white transition flex items-center gap-1.5 shadow-sm"
            >
              <Sparkles className="w-3 h-3 text-teal-600 dark:text-teal-400" />
              <span>{q}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Conversation Window */}
      <Card className="min-h-[500px] flex flex-col justify-between p-0 overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#111724] shadow-sm transition-colors">
        {/* Chat History */}
        <div className="p-6 space-y-6 max-h-[520px] overflow-y-auto">
          {brainMessages.map((msg) => {
            const isUser = msg.sender === 'user';
            return (
              <div
                key={msg.id}
                className={`flex gap-3.5 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-200 dark:bg-teal-500/10 dark:border-teal-500/30 flex items-center justify-center shrink-0 mt-1 shadow-sm">
                    <Brain className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  </div>
                )}

                <div className={`space-y-2 max-w-2xl ${isUser ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`p-4 rounded-2xl shadow-sm ${
                      isUser
                        ? 'bg-teal-600 text-white rounded-br-none font-medium'
                        : 'bg-white border border-slate-200 dark:bg-slate-900/90 dark:border-slate-800/80 text-slate-800 dark:text-slate-200 rounded-bl-none'
                    }`}
                  >
                    <FormattedMessage content={msg.text} />
                  </div>

                  {/* AI Source Citations */}
                  {!isUser && msg.citations && msg.citations.length > 0 && (
                    <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800/80 space-y-1.5 shadow-sm">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        <Quote className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                        <span>Verified Citations:</span>
                      </div>
                      <div className="space-y-1">
                        {msg.citations.map((cite, cIdx) => (
                          <div
                            key={cIdx}
                            className="flex items-center justify-between text-xs text-teal-700 dark:text-teal-300 font-mono px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                          >
                            <span className="truncate font-semibold">{cite.source}</span>
                            <span className="text-[10px] text-slate-500 ml-2 shrink-0">
                              {cite.anchor}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <span className="text-[10px] text-slate-500 px-1 font-mono">
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                {isUser && (
                  <div className="w-8 h-8 rounded-xl bg-slate-200 border border-slate-300 dark:bg-slate-800 dark:border-slate-700 flex items-center justify-center shrink-0 mt-1 shadow-sm">
                    <User className="w-4 h-4 text-slate-700 dark:text-slate-300" />
                  </div>
                )}
              </div>
            );
          })}

          {/* AI Thinking Indicator */}
          {isBrainThinking && (
            <div className="flex gap-3.5">
              <div className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-200 dark:bg-teal-500/10 dark:border-teal-500/30 flex items-center justify-center shrink-0 mt-1 shadow-sm">
                <Brain className="w-4 h-4 text-teal-600 dark:text-teal-400 animate-pulse" />
              </div>
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400 rounded-bl-none flex items-center gap-2 shadow-sm">
                <span className="w-2 h-2 rounded-full bg-teal-500 animate-bounce"></span>
                <span className="w-2 h-2 rounded-full bg-teal-400 animate-bounce [animation-delay:0.2s]"></span>
                <span className="w-2 h-2 rounded-full bg-teal-300 animate-bounce [animation-delay:0.4s]"></span>
                <span className="text-xs font-mono ml-2 font-semibold">Grounded RAG synthesis in progress...</span>
              </div>
            </div>
          )}

          <div ref={chatBottomRef} />
        </div>

        {/* Input Bar */}
        <div className="p-4 bg-white dark:bg-slate-950/80 border-t border-slate-200 dark:border-slate-800/80 transition-colors">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder="Ask anything about React, DSA, Two Sum, your tracking list, or concepts..."
              className="flex-1 px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-teal-500 transition shadow-inner"
            />
            <Button
              type="submit"
              variant="primary"
              disabled={!inputQuery.trim() || isBrainThinking}
              icon={Send}
              className="bg-teal-600 hover:bg-teal-700 text-white border-transparent"
            >
              Ask
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
};
