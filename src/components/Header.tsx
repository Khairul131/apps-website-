import React from 'react';
import { ArrowLeft, Menu } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  domainLabel: string;
  showBack?: boolean;
  onBack?: () => void;
  onOpenDrawer: () => void;
  onGoHome: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  domainLabel,
  showBack = false,
  onBack,
  onOpenDrawer,
  onGoHome,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0f172a]/95 backdrop-blur-md border-b border-slate-100 dark:border-slate-800/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        {showBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-6 h-6" strokeWidth={2.5} />
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Open navigation menu"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white dark:bg-slate-800 text-emerald-500 border border-slate-200/80 dark:border-slate-700 shadow-sm hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
          >
            <Menu className="w-5 h-5" strokeWidth={2.5} />
          </button>
        )}

        <div className="flex-1 flex justify-center">
          <BrandLogo label={domainLabel} onClick={onGoHome} />
        </div>

        <div className="w-[44px] h-[44px] shrink-0" aria-hidden="true" />
      </div>
    </header>
  );
};
