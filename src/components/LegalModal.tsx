import React from 'react';
import { X } from 'lucide-react';
import { LegalPageKey, SiteSettings } from '../types/app';

interface LegalModalProps {
  page: LegalPageKey | null;
  settings: SiteSettings;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ page, settings, onClose }) => {
  if (!page) return null;

  const contentMap: Record<LegalPageKey, { title: string; body: string }> = {
    terms: { title: 'Terms of Use', body: settings.termsText },
    privacy: { title: 'Privacy Policy', body: settings.privacyText },
    dmca: { title: 'DMCA Notice', body: settings.dmcaText },
  };

  const current = contentMap[page];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={current.title}
    >
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px] animate-fade-in"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-lg max-h-[85vh] bg-white dark:bg-[#111a2e] rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {current.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto text-sm leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-line">
          {current.body}
        </div>
      </div>
    </div>
  );
};
