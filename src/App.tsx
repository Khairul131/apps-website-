import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { ChevronRight, Flame, Moon, Search, Smartphone, Sun, X } from 'lucide-react';
import { AppItem, Category, LegalPageKey, SiteSettings } from './types/app';
import { DEFAULT_SETTINGS, STARTER_APPS, STARTER_CATEGORIES } from './data/seedData';
import { auth, testConnection } from './lib/firebase';
import {
  checkIsAdmin,
  incrementAppDownload,
  incrementAppView,
  loadCatalog,
  submitAppRating,
  toggleAppLike,
} from './lib/firestoreService';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { Drawer } from './components/Drawer';
import { Footer } from './components/Footer';
import { AppCard } from './components/AppCard';
import { AppIcon } from './components/AppIcon';
import { AppDetailView } from './components/AppDetailView';
import { LegalModal } from './components/LegalModal';
import { AdminPanel } from './components/AdminPanel';
import { CATEGORY_THEME_STYLES, CategoryIcon } from './components/CategoryVisuals';

function normalizePath(rawPath: string): string {
  const decoded = decodeURIComponent(rawPath || '/');
  const trimmed = decoded.replace(/\/+$/, '');
  return trimmed || '/';
}

type RouteMatch =
  | { type: 'admin' }
  | { type: 'home' }
  | { type: 'popular' }
  | { type: 'recommended' }
  | { type: 'category'; slug: string }
  | { type: 'app'; slug: string };

function parseRoute(pathname: string): RouteMatch {
  const clean = normalizePath(pathname);
  // Accept both normalized /assets/excess/admin and accidental spaced variations
  if (clean.replace(/\s+/g, '') === '/assets/excess/admin') {
    return { type: 'admin' };
  }
  if (clean === '/popular') return { type: 'popular' };
  if (clean === '/recommended') return { type: 'recommended' };
  if (clean.startsWith('/category/')) {
    return { type: 'category', slug: clean.slice('/category/'.length) };
  }
  if (clean.startsWith('/app/')) {
    return { type: 'app', slug: clean.slice('/app/'.length) };
  }
  return { type: 'home' };
}

function RecommendCard({ app, onSelect }: { app: AppItem; onSelect: (slug: string) => void }) {
  const [bannerFailed, setBannerFailed] = useState(false);

  return (
    <button
      type="button"
      onClick={() => onSelect(app.slug)}
      className="group w-[238px] sm:w-[270px] shrink-0 bg-white dark:bg-[#111a2e] rounded-2xl p-2.5 border border-slate-100 dark:border-slate-800 shadow-[0_4px_18px_rgba(15,23,42,0.05)] hover:shadow-[0_10px_28px_rgba(15,23,42,0.1)] transition-all text-left cursor-pointer"
    >
      <div className="relative h-32 sm:h-36 rounded-xl overflow-hidden bg-gradient-to-br from-sky-100 via-cyan-50 to-emerald-100 dark:from-slate-800 dark:to-slate-900 mb-2.5 flex items-center justify-center">
        {app.bannerUrl && !bannerFailed ? (
          <img
            src={app.bannerUrl}
            alt={app.title}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setBannerFailed(true)}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        ) : (
          <AppIcon
            title={app.title}
            iconUrl={app.iconUrl}
            iconKey={app.iconKey}
            iconBg={app.iconBg}
            size="lg"
          />
        )}

        <span className="absolute top-2 right-2 px-2 py-1 rounded-lg bg-white/95 dark:bg-slate-900/90 text-slate-900 dark:text-white text-xs font-bold inline-flex items-center gap-1 shadow-sm tabular-nums">
          <Smartphone className="w-3.5 h-3.5 text-emerald-500" />
          {Number(app.rating || 0).toFixed(1)}
        </span>
      </div>

      <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white truncate px-0.5 pb-0.5">
        {app.title}
      </h3>
    </button>
  );
}

function StorefrontApp() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('apknest_theme');
    return saved === 'dark';
  });

  const [apps, setApps] = useState<AppItem[]>(STARTER_APPS);
  const [categories, setCategories] = useState<Category[]>(STARTER_CATEGORIES);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [isLiveFirestore, setIsLiveFirestore] = useState(false);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [legalPage, setLegalPage] = useState<LegalPageKey | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);

  const route = useMemo(() => parseRoute(pathname), [pathname]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('apknest_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const navigate = useCallback((to: string) => {
    window.history.pushState({}, '', to);
    setPathname(to);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const refreshCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const snap = await loadCatalog();
      setApps(snap.apps);
      setCategories(snap.categories);
      setSettings(snap.settings);
      setIsLiveFirestore(snap.isFromFirestore);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    testConnection();
    refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        setCheckingAdmin(true);
        const ok = await checkIsAdmin(nextUser.uid, nextUser.email, nextUser.emailVerified);
        setIsAdmin(ok);
        setCheckingAdmin(false);
      } else {
        setIsAdmin(false);
        setCheckingAdmin(false);
      }
    });
    return unsubscribe;
  }, []);

  // Secret admin route — isolated from public storefront shell
  if (route.type === 'admin') {
    return (
      <AdminPanel
        user={user}
        authReady={authReady}
        isAdmin={isAdmin}
        checkingAdmin={checkingAdmin}
        isLiveFirestore={isLiveFirestore}
        apps={apps}
        categories={categories}
        settings={settings}
        onRefresh={refreshCatalog}
        onGoHome={() => navigate('/')}
      />
    );
  }

  const handleGoHome = () => {
    setSearchInput('');
    setActiveSearch('');
    navigate('/');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveSearch(searchInput.trim());
    if (route.type !== 'home') {
      navigate('/');
    }
  };

  const handleDrawerSearch = (queryText: string) => {
    setSearchInput(queryText);
    setActiveSearch(queryText);
    navigate('/');
  };

  const handleSelectApp = (slug: string) => {
    navigate(`/app/${slug}`);
  };

  const handleSelectCategory = (slug: string) => {
    setActiveSearch('');
    navigate(`/category/${slug}`);
  };

  const handleIncrementView = async (app: AppItem) => {
    setApps((prev) =>
      prev.map((item) => (item.id === app.id ? { ...item, views: (item.views || 0) + 1 } : item)),
    );
    try {
      await incrementAppView(app, isLiveFirestore);
    } catch {
      // Counter write failures should never break browsing
    }
  };

  const handleDownload = async (app: AppItem) => {
    setApps((prev) =>
      prev.map((item) =>
        item.id === app.id ? { ...item, downloads: (item.downloads || 0) + 1 } : item,
      ),
    );
    try {
      await incrementAppDownload(app, isLiveFirestore);
    } catch {
      // Allow download attempt to proceed gracefully
    }
  };

  const handleToggleLike = async (app: AppItem, nextLiked: boolean) => {
    const optimistic = Math.max(0, (app.likes || 0) + (nextLiked ? 1 : -1));
    setApps((prev) => prev.map((item) => (item.id === app.id ? { ...item, likes: optimistic } : item)));
    try {
      const updated = await toggleAppLike(app, nextLiked, isLiveFirestore);
      setApps((prev) => prev.map((item) => (item.id === app.id ? { ...item, likes: updated } : item)));
    } catch {
      // Ignore counter sync errors for guest visitors
    }
  };

  const handleSubmitRating = async (app: AppItem, stars: number) => {
    const prevCount = Math.max(0, app.ratingCount || 0);
    const prevAvg = Math.min(5, Math.max(0, app.rating || 0));
    const newCount = prevCount + 1;
    const newRating = Number(((prevAvg * prevCount + stars) / newCount).toFixed(1));
    setApps((prev) =>
      prev.map((item) =>
        item.id === app.id ? { ...item, rating: newRating, ratingCount: newCount } : item,
      ),
    );
    try {
      const res = await submitAppRating(app, stars, isLiveFirestore);
      setApps((prev) =>
        prev.map((item) =>
          item.id === app.id
            ? { ...item, rating: res.rating, ratingCount: res.ratingCount }
            : item,
        ),
      );
    } catch {
      // Ignore rating sync error for guest visitors
    }
  };

  const recommendedApps = apps.filter((a) => a.isRecommended);
  const popularApps = apps.filter((a) => a.isPopular);
  const searchResults = activeSearch
    ? apps.filter((a) => {
        const q = activeSearch.toLowerCase();
        return (
          a.title.toLowerCase().includes(q) ||
          a.description.toLowerCase().includes(q) ||
          a.badge.toLowerCase().includes(q) ||
          a.categoryId.toLowerCase().includes(q)
        );
      })
    : [];

  const activeApp = route.type === 'app' ? apps.find((a) => a.slug === route.slug) : undefined;
  const activeCategory =
    route.type === 'category'
      ? categories.find((c) => c.slug === route.slug)
      : activeApp
        ? categories.find((c) => c.id === activeApp.categoryId)
        : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f8fb] dark:bg-[#0b1120] text-slate-900 dark:text-slate-100 transition-colors">
      <Header
        domainLabel={settings.domainLabel}
        showBack={route.type !== 'home'}
        onBack={handleGoHome}
        onOpenDrawer={() => setDrawerOpen(true)}
        onGoHome={handleGoHome}
      />

      <main className="flex-1">
        {/* App Detail Route */}
        {route.type === 'app' && activeApp && (
          <AppDetailView
            app={activeApp}
            category={activeCategory}
            relatedApps={apps.filter(
              (a) => a.id !== activeApp.id && a.categoryId === activeApp.categoryId,
            )}
            recommendedApps={recommendedApps.filter((a) => a.id !== activeApp.id)}
            onGoHome={handleGoHome}
            onSelectCategory={handleSelectCategory}
            onSelectApp={handleSelectApp}
            onIncrementView={handleIncrementView}
            onDownload={handleDownload}
            onToggleLike={handleToggleLike}
            onSubmitRating={handleSubmitRating}
            onSeeAllRecommended={() => navigate('/recommended')}
          />
        )}

        {route.type === 'app' && !activeApp && (
          <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
            <h1 className="font-display text-2xl font-bold">App not found</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              This listing may have been removed or renamed.
            </p>
            <button
              type="button"
              onClick={handleGoHome}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold cursor-pointer"
            >
              Browse All Apps
            </button>
          </div>
        )}

        {/* Category / Popular / Recommended Filtered Grid */}
        {(route.type === 'category' || route.type === 'popular' || route.type === 'recommended') && (
          <div className="max-w-6xl mx-auto px-4 pt-6 pb-4 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 text-white flex items-center justify-center shadow-sm">
                  {route.type === 'category' && activeCategory ? (
                    <CategoryIcon icon={activeCategory.icon} className="w-5 h-5" />
                  ) : (
                    <Flame className="w-5 h-5" />
                  )}
                </div>
                <h1 className="font-display text-2xl font-bold">
                  {route.type === 'category'
                    ? activeCategory?.name || 'Category'
                    : route.type === 'popular'
                      ? 'Popular Apps'
                      : 'Recommended Apps'}
                </h1>
              </div>
            </div>

            {(() => {
              const list =
                route.type === 'category'
                  ? apps.filter((a) => a.categoryId === activeCategory?.id)
                  : route.type === 'popular'
                    ? popularApps
                    : recommendedApps;

              if (list.length === 0) {
                return (
                  <div className="p-10 rounded-3xl bg-white dark:bg-[#111a2e] border border-slate-100 dark:border-slate-800 text-center text-sm text-slate-500">
                    No apps listed in this section yet.
                  </div>
                );
              }
              return (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
                  {list.map((app) => (
                    <AppCard key={app.id} app={app} onSelect={handleSelectApp} />
                  ))}
                </div>
              );
            })()}
          </div>
        )}

        {/* Home Storefront */}
        {route.type === 'home' && (
          <div className="max-w-6xl mx-auto px-4 pt-5 pb-4 space-y-8">
            {/* Search Pill Bar matching video */}
            <form
              onSubmit={handleSearchSubmit}
              className="max-w-2xl mx-auto relative flex items-center"
            >
              <input
                type="text"
                value={searchInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchInput(val);
                  if (!val.trim()) setActiveSearch('');
                }}
                placeholder="Search Anyapp..."
                aria-label="Search apps"
                className="w-full h-14 pl-5 pr-16 rounded-full bg-white dark:bg-[#111a2e] border-2 border-teal-400/70 dark:border-teal-500/50 text-[15px] text-slate-900 dark:text-white placeholder:text-slate-400 shadow-[0_6px_22px_rgba(20,184,166,0.12)] focus:outline-none focus:border-teal-500 transition-colors"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setActiveSearch('');
                  }}
                  aria-label="Clear search"
                  className="absolute right-14 w-8 h-8 rounded-full text-slate-400 hover:text-slate-600 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="submit"
                aria-label="Submit search"
                className="absolute right-1.5 w-11 h-11 rounded-full bg-gradient-to-br from-emerald-500 to-sky-500 hover:from-emerald-600 hover:to-sky-600 text-white flex items-center justify-center shadow-md shadow-teal-500/30 transition-transform active:scale-95 cursor-pointer"
              >
                <Search className="w-5 h-5" strokeWidth={2.5} />
              </button>
            </form>

            {/* Search Results State */}
            {activeSearch ? (
              <section className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-xl font-bold">
                    Results for &ldquo;{activeSearch}&rdquo; ({searchResults.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput('');
                      setActiveSearch('');
                    }}
                    className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>

                {searchResults.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
                    {searchResults.map((app) => (
                      <AppCard key={app.id} app={app} onSelect={handleSelectApp} />
                    ))}
                  </div>
                ) : (
                  <div className="p-10 rounded-3xl bg-white dark:bg-[#111a2e] border border-slate-100 dark:border-slate-800 text-center text-sm text-slate-500">
                    No apps matched your search. Try another keyword.
                  </div>
                )}
              </section>
            ) : loadingCatalog ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-52 rounded-2xl bg-white/80 dark:bg-slate-800/60 animate-pulse border border-slate-100 dark:border-slate-800"
                  />
                ))}
              </div>
            ) : (
              <>
                {/* Recommend Carousel */}
                {recommendedApps.length > 0 && (
                  <section className="space-y-3.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="w-9 h-9 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-sm">
                          <Flame className="w-5 h-5 fill-white" />
                        </span>
                        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                          Recommend
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('/recommended')}
                        aria-label="View all recommended apps"
                        className="w-9 h-9 rounded-full bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-sky-500 flex items-center justify-center hover:bg-sky-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4">
                      {recommendedApps.map((app) => (
                        <RecommendCard key={app.id} app={app} onSelect={handleSelectApp} />
                      ))}
                    </div>
                  </section>
                )}

                {/* Popular Apps Grid */}
                {popularApps.length > 0 && (
                  <section className="space-y-3.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="w-9 h-9 rounded-full bg-sky-500 text-white flex items-center justify-center shadow-sm">
                          <Flame className="w-5 h-5 fill-white" />
                        </span>
                        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                          Popular Apps
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('/popular')}
                        aria-label="View all popular apps"
                        className="w-9 h-9 rounded-full bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-sky-500 flex items-center justify-center hover:bg-sky-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
                      {popularApps.map((app) => (
                        <AppCard key={app.id} app={app} onSelect={handleSelectApp} />
                      ))}
                    </div>
                  </section>
                )}

                {/* Per-Category Sections matching Video */}
                {categories.map((cat) => {
                  const catApps = apps.filter((a) => a.categoryId === cat.id);
                  if (catApps.length === 0) return null;
                  const style = CATEGORY_THEME_STYLES[cat.colorTheme] || CATEGORY_THEME_STYLES.blue;
                  return (
                    <section key={cat.id} className="space-y-3.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-9 h-9 rounded-full flex items-center justify-center shadow-sm ${style.sectionCircle}`}
                          >
                            <CategoryIcon icon={cat.icon} className="w-4 h-4" />
                          </span>
                          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                            {cat.name}
                          </h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSelectCategory(cat.slug)}
                          aria-label={`View all ${cat.name}`}
                          className="w-9 h-9 rounded-full bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-sky-500 flex items-center justify-center hover:bg-sky-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
                        {catApps.slice(0, 6).map((app) => (
                          <AppCard key={app.id} app={app} onSelect={handleSelectApp} />
                        ))}
                      </div>
                    </section>
                  );
                })}
              </>
            )}
          </div>
        )}
      </main>

      <Footer settings={settings} />

      {/* Floating Dark/Light Theme Toggle matching video */}
      <button
        type="button"
        onClick={() => setDarkMode((prev) => !prev)}
        aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
        className="fixed bottom-5 right-4 z-40 w-12 h-12 rounded-full bg-[#1e293b] dark:bg-white text-white dark:text-slate-900 shadow-lg shadow-slate-900/25 flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
      >
        {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
      </button>

      <Drawer
        open={drawerOpen}
        domainLabel={settings.domainLabel}
        categories={categories}
        onClose={() => setDrawerOpen(false)}
        onSearch={handleDrawerSearch}
        onSelectCategory={handleSelectCategory}
        onOpenLegal={(key) => setLegalPage(key)}
        onGoHome={handleGoHome}
      />

      <LegalModal page={legalPage} settings={settings} onClose={() => setLegalPage(null)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StorefrontApp />
    </ErrorBoundary>
  );
}
