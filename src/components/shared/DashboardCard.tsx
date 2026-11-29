import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface DashboardCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  tone?: 'default' | 'gold' | 'success' | 'warning' | 'danger';
  onClick?: () => void;
}

const toneIconStyles: Record<NonNullable<DashboardCardProps['tone']>, string> = {
  default: 'bg-[#0F1D3A]/6 text-[#0F1D3A]',
  gold: 'bg-[#B8860B]/10 text-[#9C7216]',
  success: 'bg-emerald-50 text-emerald-700',
  warning: 'bg-amber-50 text-amber-700',
  danger: 'bg-red-50 text-red-700',
};

const toneValueStyles: Record<NonNullable<DashboardCardProps['tone']>, string> = {
  default: 'text-[#0F1D3A]',
  gold: 'text-[#9C7216]',
  success: 'text-emerald-700',
  warning: 'text-amber-700',
  danger: 'text-red-700',
};

export function DashboardCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'default',
  onClick,
}: DashboardCardProps) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full text-left bg-white border border-slate-200 rounded-xl p-4 sm:p-5 transition-colors duration-150 ${
        onClick
          ? 'hover:border-[#C99A2E] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C99A2E]'
          : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500 truncate">{title}</p>
          <p
            className={`mt-1.5 text-xl sm:text-2xl font-semibold tracking-tight tabular-nums ${toneValueStyles[tone]}`}
          >
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-slate-500 truncate">{subtitle}</p>
          )}
        </div>
        <div
          className={`shrink-0 w-9 h-9 rounded-lg flex items-center justify-center ${toneIconStyles[tone]}`}
          aria-hidden="true"
        >
          <Icon className="w-4 h-4" />
        </div>
      </div>
    </Tag>
  );
}
