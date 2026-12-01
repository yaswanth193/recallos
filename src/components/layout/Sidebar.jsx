import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarCheck2,
  Compass,
  Cpu,
  FolderLock,
  Network,
  BotMessageSquare,
  Radar,
  HelpCircle,
  Brain,
  Sparkles,
} from 'lucide-react';

const NAV_ITEMS = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/today', label: 'Learnt Today', icon: CalendarCheck2, badge: 'Daily' },
  { path: '/tracker', label: 'Smart Tracker', icon: Compass, badge: 'Capture' },
  { path: '/builder', label: 'AI Knowledge Builder', icon: Cpu, badge: 'AI' },
  { path: '/vault', label: 'Knowledge Vault', icon: FolderLock },
  { path: '/graph', label: 'Knowledge Graph', icon: Network, badge: 'Graph' },
  { path: '/brain', label: 'Ask Your Brain', icon: BotMessageSquare, badge: 'RAG' },
  { path: '/radar', label: 'Knowledge Gap Radar', icon: Radar, badge: 'Insights' },
  { path: '/quiz', label: 'Adaptive Quiz & Revision', icon: HelpCircle },
];

export const Sidebar = () => {
  return (
    <aside className="w-64 glass-panel border-r border-slate-200 dark:border-slate-800/80 p-4 flex flex-col justify-between shrink-0 h-[calc(100vh-65px)] sticky top-[65px] overflow-y-auto hidden md:flex bg-white/70 dark:bg-[#0C1017]/50 backdrop-blur-md transition-colors duration-200">
      <div className="space-y-6">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-3">
            Navigation
          </span>
          <nav className="mt-2 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/'}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                      isActive
                        ? 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/40 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-900/60 border border-transparent'
                    }`
                  }
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 dark:bg-slate-900 dark:text-teal-300 border border-teal-300 dark:border-teal-500/20 font-bold">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Feature Highlights Card */}
        <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 space-y-1.5 shadow-sm">
          <div className="flex items-center gap-1.5 text-teal-600 dark:text-teal-400 font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Learning Intelligence</span>
          </div>
          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
            Tracks real study sessions, maps concept relationships, detects retention gaps, and synthesizes quizzes.
          </p>
        </div>
      </div>

      {/* Footer Branding & Team Credits */}
      <div className="pt-3 border-t border-slate-200 dark:border-slate-800/60 text-[11px] text-slate-500 dark:text-slate-400 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
            <Brain className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span>RecallOS v1.2</span>
          </span>
          <span className="text-teal-600 dark:text-teal-400 font-mono text-[10px] font-bold">React 19</span>
        </div>
        <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200 dark:border-slate-800/40 font-medium">
          <span className="text-slate-500">Team:</span>
          <span className="text-slate-800 dark:text-slate-200 font-semibold">Yaswanth &amp; Surendra</span>
        </div>
      </div>
    </aside>
  );
};
