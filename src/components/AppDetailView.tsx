import React, { useEffect, useState } from 'react';
import {
  ChevronRight,
  Download,
  Eye,
  Heart,
  Share2,
  Star,
} from 'lucide-react';
import { AppItem, Category } from '../types/app';
import { AppCard } from './AppCard';
import { AppIcon } from './AppIcon';

interface AppDetailViewProps {
  app: AppItem;
  category?: Category;
  relatedApps: AppItem[];
  recommendedApps: AppItem[];
  onGoHome: () => void;
  onSelectCategory: (slug: string) => void;
  onSelectApp: (slug: string) => void;
  onIncrementView: (app: AppItem) => void;
  onDownload: (app: AppItem) => Promise<void>;
  onToggleLike: (app: AppItem, nextLiked: boolean) => Promise<void>;
  onSubmitRating: (app: AppItem, stars: number) => Promise<void>;
  onSeeAllRecommended: () => void;
}

type DetailTab = 'description' | 'whatsNew' | 'help';

export const AppDetailView: React.FC<AppDetailViewProps> = ({
  app,
  category,
  relatedApps,
  recommendedApps,
  onGoHome,
  onSelectCategory,
  onSelectApp,
  onIncrementView,
  onDownload,
  onToggleLike,
  onSubmitRating,
  onSeeAllRecommended,
}) => {
  const [activeTab, setActiveTab] = useState<DetailTab>('description');
  const [liked, setLiked] = useState(false);
  const [userStars, setUserStars] = useState(0);
  const [hoverStars, setHoverStars] = useState(0);
  const [toast, setToast] = useState('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    setActiveTab('description');
    const likedKey = `apknest_like_${app.id}`;
    const ratedKey = `apknest_rate_${app.id}`;
    setLiked(localStorage.getItem(likedKey) === '1');
    setUserStars(Number(localStorage.getItem(ratedKey) || 0));
    onIncrementView(app);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app.id]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2600);
  };

  const handleLikeClick = async () => {
    const next = !liked;
    setLiked(next);
    localStorage.setItem(`apknest_like_${app.id}`, next ? '1' : '0');
    await onToggleLike(app, next);
  };

  const handleRate = async (stars: number) => {
    if (userStars > 0) {
      showToast('You already rated this app.');
      return;
    }
    setUserStars(stars);
    localStorage.setItem(`apknest_rate_${app.id}`, String(stars));
    await onSubmitRating(app, stars);
    showToast(`Thanks for rating ${stars} stars!`);
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/app/${app.slug}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: app.title, url: shareUrl });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        showToast('Link copied to clipboard');
      }
    } catch {
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast('Link copied to clipboard');
      } catch {
        showToast('Copy the browser address to share');
      }
    }
  };

  const handleDownloadClick = async () => {
    setDownloading(true);
    try {
      await onDownload(app);
      if (app.downloadUrl && /^https?:\/\//i.test(app.downloadUrl)) {
        const a = document.createElement('a');
        a.href = app.downloadUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        a.remove();
        showToast('Download started');
      } else {
        showToast('Download recorded (no external APK link set yet)');
      }
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 pt-4 pb-6 space-y-6">
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold shadow-xl animate-fade-in whitespace-nowrap"
        >
          {toast}
        </div>
      )}

      {/* Breadcrumb bar matching video */}
      <nav
        aria-label="Breadcrumb"
        className="w-full px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-xs font-semibold flex items-center gap-1.5 overflow-x-auto no-scrollbar shadow-sm"
      >
        <button
          type="button"
          onClick={onGoHome}
          className="hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          Home
        </button>
        <span aria-hidden="true" className="opacity-75">
          /
        </span>
        {category && (
          <>
            <button
              type="button"
              onClick={() => onSelectCategory(category.slug)}
              className="hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {category.name}
            </button>
            <span aria-hidden="true" className="opacity-75">
              /
            </span>
          </>
        )}
        <span className="truncate opacity-95">{app.title}</span>
      </nav>

      {/* Main app card */}
      <section className="bg-white dark:bg-[#111a2e] rounded-3xl p-5 sm:p-8 border border-slate-100 dark:border-slate-800 shadow-[0_6px_26px_rgba(15,23,42,0.05)]">
        <div className="flex flex-col items-center text-center">
          <h1 className="font-display text-xl sm:text-3xl font-bold text-slate-900 dark:text-white leading-snug max-w-2xl [text-wrap:balance] mb-5">
            {app.title}
          </h1>

          <AppIcon
            title={app.title}
            iconUrl={app.iconUrl}
            iconKey={app.iconKey}
            iconBg={app.iconBg}
            size="xl"
            className="mb-6 shadow-md"
          />

          {/* 4-column stats row */}
          <div className="w-full max-w-xl grid grid-cols-4 gap-2 sm:gap-4 py-4 border-y border-slate-100 dark:border-slate-800 mb-5 tabular-nums">
            <div className="flex flex-col items-center gap-1">
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
              <span className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-none">
                {Number(app.rating || 0).toFixed(1)}
              </span>
              <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Rating
              </span>
            </div>

            <div className="flex flex-col items-center gap-1">
              <Download className="w-4 h-4 text-rose-500" />
              <span className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-none">
                {Number(app.downloads || 0).toLocaleString()}
              </span>
              <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Downloads
              </span>
            </div>

            <div className="flex flex-col items-center gap-1">
              <Eye className="w-4 h-4 text-violet-500" />
              <span className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-none">
                {Number(app.views || 0).toLocaleString()}
              </span>
              <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Views
              </span>
            </div>

            <div className="flex flex-col items-center gap-1">
              <span className="text-sky-500 text-sm font-bold leading-4">v</span>
              <span className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-none truncate max-w-full">
                {app.version || 'Latest'}
              </span>
              <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Version
              </span>
            </div>
          </div>

          {/* Interactive Rate / Like / Share row */}
          <div className="w-full max-w-xl flex flex-wrap items-center justify-between gap-3 mb-6">
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = (hoverStars || userStars) >= star;
                return (
                  <button
                    key={star}
                    type="button"
                    aria-label={`Rate ${star} stars`}
                    onMouseEnter={() => setHoverStars(star)}
                    onMouseLeave={() => setHoverStars(0)}
                    onClick={() => handleRate(star)}
                    className="p-1 cursor-pointer focus:outline-none"
                  >
                    <Star
                      className={`w-5 h-5 transition-colors ${
                        active
                          ? 'text-amber-400 fill-amber-400'
                          : 'text-slate-300 dark:text-slate-600'
                      }`}
                    />
                  </button>
                );
              })}
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 ml-1">
                {userStars > 0 ? `Rated ${userStars}` : 'Rate'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleLikeClick}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums ${
                  liked
                    ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                <Heart className={`w-4 h-4 ${liked ? 'fill-rose-500 text-rose-500' : ''}`} />
                {Number(app.likes || 0).toLocaleString()}
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                Share
              </button>
            </div>
          </div>

          {/* Wide Download APK Button matching video */}
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadClick}
            className="w-full max-w-xl h-14 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500 hover:from-emerald-600 hover:to-sky-600 text-white font-display font-bold text-lg inline-flex items-center justify-center gap-2.5 shadow-lg shadow-teal-500/25 active:scale-[0.985] transition-all cursor-pointer disabled:opacity-70"
          >
            <Download className="w-5 h-5" strokeWidth={2.5} />
            {downloading ? 'Preparing...' : 'Download APK'}
          </button>

          {(app.fileSize || app.androidReq) && (
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              {[app.fileSize, `Android ${app.androidReq}`].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>
      </section>

      {/* Tabs Card: Description / What's New / Help */}
      <section className="bg-white dark:bg-[#111a2e] rounded-3xl border border-slate-100 dark:border-slate-800 shadow-[0_6px_26px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="flex border-b border-slate-100 dark:border-slate-800">
          {(
            [
              { id: 'description', label: 'Description' },
              { id: 'whatsNew', label: 'Whats News' },
              { id: 'help', label: 'Help' },
            ] as { id: DetailTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 min-h-[48px] px-3 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer border-b-2 ${
                activeTab === tab.id
                  ? 'border-sky-500 text-slate-900 dark:text-white bg-sky-50/40 dark:bg-sky-950/20'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-5 sm:p-7 text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-300 space-y-3">
          {activeTab === 'description' && (
            <>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                App Description
              </h2>
              <p className="whitespace-pre-line">{app.description || 'No description provided yet.'}</p>
            </>
          )}
          {activeTab === 'whatsNew' && (
            <>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Update Future News
              </h2>
              <p className="whitespace-pre-line">
                {app.whatsNew || 'No update notes available.'}
              </p>
            </>
          )}
          {activeTab === 'help' && (
            <>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Installation Help
              </h2>
              <p className="whitespace-pre-line">{app.installHelp}</p>
            </>
          )}
        </div>
      </section>

      {/* Related Apps Carousel */}
      {relatedApps.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white pl-1">
            Related Apps
          </h2>
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4">
            {relatedApps.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectApp(item.slug)}
                className="w-32 shrink-0 bg-white dark:bg-[#111a2e] rounded-2xl p-3 border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-all flex flex-col items-center text-center cursor-pointer"
              >
                <AppIcon
                  title={item.title}
                  iconUrl={item.iconUrl}
                  iconKey={item.iconKey}
                  iconBg={item.iconBg}
                  size="md"
                  className="mb-2"
                />
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 line-clamp-1 w-full mb-1">
                  {item.title}
                </span>
                <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                  <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                  {Number(item.rating || 0).toFixed(1)}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Recommended for you grid */}
      {recommendedApps.length > 0 && (
        <section className="space-y-3 pt-2">
          <div className="flex items-center justify-between pl-1">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Recommended for you
            </h2>
            <button
              type="button"
              onClick={onSeeAllRecommended}
              className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
            >
              See All
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
            {recommendedApps.slice(0, 8).map((item) => (
              <AppCard key={item.id} app={item} onSelect={onSelectApp} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
