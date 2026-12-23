import React from 'react';
import { Smartphone, Zap } from 'lucide-react';
import { AppItem } from '../types/app';
import { AppIcon } from './AppIcon';

interface AppCardProps {
  app: AppItem;
  onSelect: (slug: string) => void;
}

export const AppCard: React.FC<AppCardProps> = ({ app, onSelect }) => {
  return (
    <button
      type="button"
      onClick={() => onSelect(app.slug)}
      className="group relative w-full text-left bg-white dark:bg-[#111a2e] rounded-2xl p-3.5 sm:p-4 border border-slate-100 dark:border-slate-800 shadow-[0_4px_18px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_28px_rgba(15,23,42,0.09)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col items-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
    >
      {app.isNew && (
        <span className="self-start text-[11px] font-bold tracking-wide text-rose-500 dark:text-rose-400 mb-2 leading-none">
          NEW
        </span>
      )}
      {!app.isNew && <span className="h-[11px] mb-2" aria-hidden="true" />}

      <div className="mb-3 group-hover:scale-[1.04] transition-transform duration-200">
        <AppIcon
          title={app.title}
          iconUrl={app.iconUrl}
          iconKey={app.iconKey}
          iconBg={app.iconBg}
          size="lg"
        />
      </div>

      <span className="text-[11px] font-semibold text-sky-600 dark:text-sky-400 mb-1.5 leading-none h-[14px]">
        {app.badge || ''}
      </span>

      <h3 className="w-full text-[13.5px] sm:text-sm font-bold text-slate-800 dark:text-slate-100 text-center leading-snug line-clamp-2 min-h-[38px] mb-3">
        {app.title}
      </h3>

      <div className="w-full mt-auto pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
        <span className="inline-flex items-center gap-1 truncate">
          <Smartphone className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span className="truncate">{app.androidReq || `${app.rating.toFixed(1)}`}</span>
        </span>
        <span className="inline-flex items-center gap-0.5 shrink-0">
          <Zap className="w-3.5 h-3.5 text-teal-500 shrink-0" />
          {app.version || 'Latest'}
        </span>
      </div>
    </button>
  );
};
