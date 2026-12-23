import React from 'react';
import { ChevronsUp, Facebook, Instagram, Music2, Send, Youtube } from 'lucide-react';
import { SiteSettings } from '../types/app';

interface FooterProps {
  settings: SiteSettings;
}

export const Footer: React.FC<FooterProps> = ({ settings }) => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const socialItems = [
    { href: settings.tiktokUrl, label: 'TikTok', icon: <Music2 className="w-5 h-5" /> },
    { href: settings.telegramUrl, label: 'Telegram', icon: <Send className="w-5 h-5" /> },
    { href: settings.instagramUrl, label: 'Instagram', icon: <Instagram className="w-5 h-5" /> },
    { href: settings.youtubeUrl, label: 'YouTube', icon: <Youtube className="w-5 h-5" /> },
    { href: settings.facebookUrl, label: 'Facebook', icon: <Facebook className="w-5 h-5" /> },
  ].filter((item) => item.href && item.href.trim().length > 0);

  return (
    <footer className="mt-14 bg-[#111827] text-slate-300 border-t border-slate-800">
      <div className="max-w-6xl mx-auto px-4 pt-8 pb-10 flex flex-col items-center text-center gap-4">
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Scroll to top"
          className="w-11 h-11 rounded-full bg-slate-800/80 hover:bg-slate-700 text-emerald-400 flex items-center justify-center transition-colors cursor-pointer"
        >
          <ChevronsUp className="w-6 h-6" strokeWidth={2.5} />
        </button>

        <div className="space-y-1">
          <p className="text-sm text-slate-300 font-medium">{settings.copyrightText}</p>
          {settings.developerCredit && (
            <p className="text-xs text-slate-400">{settings.developerCredit}</p>
          )}
        </div>

        {socialItems.length > 0 && (
          <div className="flex items-center justify-center gap-4 pt-1">
            {socialItems.map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={social.label}
                className="w-10 h-10 rounded-full text-slate-300 hover:text-white hover:bg-slate-800 flex items-center justify-center transition-colors"
              >
                {social.icon}
              </a>
            ))}
          </div>
        )}
      </div>
    </footer>
  );
};
