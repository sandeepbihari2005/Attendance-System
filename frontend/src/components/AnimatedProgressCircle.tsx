import React from 'react';

interface AnimatedProgressCircleProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  color?: string;
}

export const AnimatedProgressCircle: React.FC<AnimatedProgressCircleProps> = ({
  percentage,
  size = 120,
  strokeWidth = 10,
  label,
  color = 'indigo',
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (Math.min(100, Math.max(0, percentage)) / 100) * circumference;

  const colorClasses: Record<string, { stroke: string; glow: string; text: string }> = {
    indigo: {
      stroke: 'stroke-indigo-600 dark:stroke-indigo-500',
      glow: 'shadow-indigo-500/20',
      text: 'text-indigo-600 dark:text-indigo-400',
    },
    emerald: {
      stroke: 'stroke-emerald-600 dark:stroke-emerald-500',
      glow: 'shadow-emerald-500/20',
      text: 'text-emerald-600 dark:text-emerald-400',
    },
    green: {
      stroke: 'stroke-green-600 dark:stroke-green-500',
      glow: 'shadow-green-500/20',
      text: 'text-green-600 dark:text-green-400',
    },
    orange: {
      stroke: 'stroke-orange-600 dark:stroke-orange-500',
      glow: 'shadow-orange-500/20',
      text: 'text-orange-600 dark:text-orange-400',
    },
    red: {
      stroke: 'stroke-red-600 dark:stroke-red-500',
      glow: 'shadow-red-500/20',
      text: 'text-red-600 dark:text-red-400',
    },
  };

  const scheme = colorClasses[color] || colorClasses.indigo;

  return (
    <div className="flex flex-col items-center justify-center relative select-none">
      <svg width={size} height={size} className="transform -rotate-90">
        {/* Background Circle */}
        <circle
          className="stroke-slate-200 dark:stroke-slate-800"
          fill="transparent"
          strokeWidth={strokeWidth}
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
        {/* Progress Circle */}
        <circle
          className={`${scheme.stroke} transition-all duration-1000 ease-out`}
          fill="transparent"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          r={radius}
          cx={size / 2}
          cy={size / 2}
          style={{
            filter: `drop-shadow(0 0 6px rgba(${color === 'indigo' ? '99, 102, 241' : color === 'emerald' ? '52, 211, 153' : color === 'orange' ? '251, 146, 60' : '248, 113, 113'}, 0.4))`,
          }}
        />
      </svg>
      {/* Inner Label Text */}
      <div className="absolute flex flex-col items-center justify-center">
        <span className="text-2xl font-bold font-sans tracking-tight">
          {percentage}%
        </span>
        {label && (
          <span className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider">
            {label}
          </span>
        )}
      </div>
    </div>
  );
};
