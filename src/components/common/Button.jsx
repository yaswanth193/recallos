/**
 * Unit II: Reusable Button Component
 * Demonstrates:
 * - Props interface (variant, size, disabled, loading, icon)
 * - Accessibility (role, aria-busy, focus rings)
 * - Component composition
 */
import React from 'react';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-teal-600 hover:bg-teal-700 dark:bg-teal-600 dark:hover:bg-teal-500 text-white border border-teal-600/40 focus:ring-teal-500 shadow-sm',
  secondary:
    'bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-200 dark:border-slate-700/80 focus:ring-slate-500 shadow-sm',
  emerald:
    'bg-emerald-600 hover:bg-emerald-700 dark:hover:bg-emerald-500 text-white border border-emerald-500/40 focus:ring-emerald-500 shadow-sm',
  danger:
    'bg-rose-600 hover:bg-rose-700 dark:hover:bg-rose-500 text-white border border-rose-500/40 focus:ring-rose-500 shadow-sm',
  ghost:
    'bg-transparent hover:bg-slate-100 text-slate-700 hover:text-slate-900 dark:hover:bg-slate-800 dark:text-slate-300 dark:hover:text-white border-transparent focus:ring-slate-500',
  outline:
    'bg-transparent border border-slate-300 hover:border-slate-400 text-slate-700 hover:text-slate-900 dark:border-slate-700 dark:hover:border-slate-500 dark:text-slate-300 dark:hover:text-white focus:ring-slate-500',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
  md: 'px-4 py-2 text-sm rounded-xl gap-2',
  lg: 'px-5 py-2.5 text-base rounded-xl gap-2.5',
};

export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  icon: Icon,
  iconPosition = 'left',
  onClick,
  type = 'button',
  className = '',
  ...props
}) => {
  const baseClasses =
    'inline-flex items-center justify-center font-semibold transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-[#0B0F19] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-[0.98]';

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading}
      onClick={onClick}
      className={`${baseClasses} ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin text-current" />
      ) : (
        <>
          {Icon && iconPosition === 'left' && <Icon className="w-4 h-4 shrink-0" />}
          {children}
          {Icon && iconPosition === 'right' && <Icon className="w-4 h-4 shrink-0" />}
        </>
      )}
    </button>
  );
};
