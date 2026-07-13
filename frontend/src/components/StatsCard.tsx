import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface StatsCardProps {
  title: string;
  value: string | number;
  subtext?: string;
  icon: LucideIcon;
  color?: 'indigo' | 'emerald' | 'orange' | 'red' | 'blue';
  progress?: number;
}

export const StatsCard: React.FC<StatsCardProps> = ({
  title,
  value,
  subtext,
  icon: Icon,
  color = 'indigo',
  progress,
}) => {
  const colorMap = {
    indigo: {
      bg: 'bg-indigo-500/10 dark:bg-indigo-500/5',
      text: 'text-indigo-600 dark:text-indigo-400',
      border: 'border-indigo-500/20 dark:border-indigo-500/10',
      bar: 'bg-indigo-600 dark:bg-indigo-500',
    },
    emerald: {
      bg: 'bg-emerald-500/10 dark:bg-emerald-500/5',
      text: 'text-emerald-600 dark:text-emerald-400',
      border: 'border-emerald-500/20 dark:border-emerald-500/10',
      bar: 'bg-emerald-600 dark:bg-emerald-500',
    },
    orange: {
      bg: 'bg-orange-500/10 dark:bg-orange-500/5',
      text: 'text-orange-600 dark:text-orange-400',
      border: 'border-orange-500/20 dark:border-orange-500/10',
      bar: 'bg-orange-600 dark:bg-orange-500',
    },
    red: {
      bg: 'bg-red-500/10 dark:bg-red-500/5',
      text: 'text-red-600 dark:text-red-400',
      border: 'border-red-500/20 dark:border-red-500/10',
      bar: 'bg-red-600 dark:bg-red-500',
    },
    blue: {
      bg: 'bg-blue-500/10 dark:bg-blue-500/5',
      text: 'text-blue-600 dark:text-blue-400',
      border: 'border-blue-500/20 dark:border-blue-500/10',
      bar: 'bg-blue-600 dark:bg-blue-500',
    },
  };

  const currentTheme = colorMap[color] || colorMap.indigo;

  return (
    <div className="glass-card p-6 flex flex-col justify-between h-full relative overflow-hidden group">
      {/* Decorative Gradient Glow */}
      <div className="absolute -top-10 -right-10 w-24 h-24 bg-gradient-to-br from-indigo-500/5 to-transparent rounded-full blur-xl group-hover:scale-150 transition-all duration-500" />
      
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            {title}
          </p>
          <h3 className="text-3xl font-bold font-sans tracking-tight text-slate-800 dark:text-slate-100">
            {value}
          </h3>
        </div>
        <div className={`p-2.5 rounded-xl border ${currentTheme.border} ${currentTheme.bg} ${currentTheme.text}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      {subtext && (
        <p className="text-xs font-medium text-slate-400 dark:text-slate-500 mt-4 flex items-center gap-1.5">
          {subtext}
        </p>
      )}

      {progress !== undefined && (
        <div className="w-full bg-slate-100 dark:bg-slate-800/80 h-1.5 rounded-full mt-4 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-1000 ease-out ${currentTheme.bar}`}
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>
      )}
    </div>
  );
};
