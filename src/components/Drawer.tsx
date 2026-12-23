import React, { useState } from 'react';
import { ChevronRight, FileText, Scale, Search, UserCheck, X } from 'lucide-react';
import { Category, LegalPageKey } from '../types/app';
import { BrandLogo } from './BrandLogo';
import { CATEGORY_THEME_STYLES, CategoryIcon } from './CategoryVisuals';

interface DrawerProps {
  open: boolean;
  domainLabel: string;
  categories: Category[];
  onClose: () => void;
  onSearch: (query: string) => void;
  onSelectCategory: (slug: string) => void;
  onOpenLegal: (key: LegalPageKey) => void;
  onGoHome: () => void;
}

export const Drawer: React.FC<DrawerProps> = ({
  open,
  domainLabel,
  categories,
  onClose,
  onSearch,
  onSelectCategory,
  onOpenLegal,
  onGoHome,
}) => {
  const [term, setTerm] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(term.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Menu">
      <div
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-[2px] animate-fade-in"
        onClick={onClose}
      />
      <aside className="relative z-10 w-[86%] max-w-[340px] h-full bg-white dark:bg-[#0f172a] shadow-2xl flex flex-col animate-drawer-in overflow-y-auto">
        <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-slate-100 dark:border-slate-800">
          <BrandLogo
            label={domainLabel}
            size="sm"
            onClick={() => {
              onGoHome();
              onClose();
            }}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="w-10 h-10 rounded-full bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center shadow-md shadow-rose-500/25 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={2.5} />
          </button>
        </div>

        <div className="p-5 space-y-7 flex-1">
          <form onSubmit={handleSubmit} className="relative">
            <input
              type="text"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="I want to find..."
              className="w-full h-12 pl-4 pr-12 rounded-2xl bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500 transition-colors"
            />
            <button
              type="submit"
              aria-label="Search apps"
              className="absolute right-1.5 top-1.5 w-9 h-9 rounded-xl flex items-center justify-center text-sky-500 hover:bg-sky-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <Search className="w-5 h-5" />
            </button>
          </form>

          <div>
            <h2 className="text-xs font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400 mb-3">
              Categories
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {categories.map((cat) => {
                const style = CATEGORY_THEME_STYLES[cat.colorTheme] || CATEGORY_THEME_STYLES.blue;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      onSelectCategory(cat.slug);
                      onClose();
                    }}
                    className={`flex flex-col items-center justify-center gap-2 py-4 px-3 rounded-2xl transition-transform active:scale-[0.97] cursor-pointer ${style.tile}`}
                  >
                    <CategoryIcon icon={cat.icon} className={`w-6 h-6 ${style.iconColor}`} />
                    <span className="text-xs font-semibold text-center leading-tight line-clamp-1">
                      {cat.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h2 className="text-xs font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400 mb-3">
              Information
            </h2>
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  onOpenLegal('terms');
                  onClose();
                }}
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
                  <FileText className="w-4 h-4 text-sky-500" />
                  Terms of Use
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenLegal('privacy');
                  onClose();
                }}
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
                  <UserCheck className="w-4 h-4 text-emerald-500" />
                  Privacy Policy
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenLegal('dmca');
                  onClose();
                }}
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 flex items-center justify-between text-left transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
                  <Scale className="w-4 h-4 text-violet-500" />
                  DMCA
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};
