/**
 * Unit II: Reusable Badge Component
 * Demonstrates props-driven reusability, conditional styling, and Tailwind utility maps
 */
import React from 'react';

const VARIANT_MAP = {
  default: 'bg-slate-900 text-slate-300 border-slate-800',
  primary: 'bg-teal-500/10 text-teal-300 border-teal-500/25',
  success: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
  warning: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
  danger: 'bg-rose-500/10 text-rose-300 border-rose-500/25',
  cyan: 'bg-sky-500/10 text-sky-300 border-sky-500/25',
  purple: 'bg-slate-800 text-slate-200 border-slate-700',
};

const PLATFORM_MAP = {
  YouTube: 'bg-red-500/15 text-red-400 border-red-500/30',
  Medium: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Coursera: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  LeetCode: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  'MDN Docs': 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  'Dev.to': 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  GitHub: 'bg-slate-700/50 text-slate-200 border-slate-600',
  'PDF / Document': 'bg-pink-500/15 text-pink-400 border-pink-500/30',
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
