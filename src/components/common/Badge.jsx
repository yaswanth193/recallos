/**
 * Unit II: Reusable Badge Component
 * Demonstrates props-driven reusability, conditional styling, and Tailwind utility maps
 */
import React from 'react';

const VARIANT_MAP = {
  default: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800',
  primary: 'bg-teal-50 text-teal-800 border-teal-300 dark:bg-teal-500/10 dark:text-teal-300 dark:border-teal-500/25',
  success: 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/25',
  warning: 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/25',
  danger: 'bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/25',
  cyan: 'bg-sky-50 text-sky-800 border-sky-300 dark:bg-sky-500/10 dark:text-sky-300 dark:border-sky-500/25',
  purple: 'bg-purple-50 text-purple-800 border-purple-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
};

const PLATFORM_MAP = {
  YouTube: 'bg-red-50 text-red-700 border-red-300 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30',
  Medium: 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  Coursera: 'bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30',
  LeetCode: 'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30',
  'MDN Docs': 'bg-cyan-50 text-cyan-700 border-cyan-300 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/30',
  'Dev.to': 'bg-violet-50 text-violet-700 border-violet-300 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30',
  GitHub: 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-700/50 dark:text-slate-200 dark:border-slate-600',
  'PDF / Document': 'bg-pink-50 text-pink-700 border-pink-300 dark:bg-pink-500/15 dark:text-pink-400 dark:border-pink-500/30',
};

export const Badge = ({
  children,
  variant = 'default',
  platform,
  size = 'md',
  className = '',
}) => {
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs';
  const colorClass = platform && PLATFORM_MAP[platform] ? PLATFORM_MAP[platform] : VARIANT_MAP[variant] || VARIANT_MAP.default;

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium rounded-full border ${sizeClasses} ${colorClass} ${className}`}
    >
      {children}
    </span>
  );
};
