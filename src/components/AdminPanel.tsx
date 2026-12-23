import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Database,
  Edit3,
  Eye,
  FolderPlus,
  LayoutDashboard,
  Lock,
  LogOut,
  Plus,
  Save,
  Search,
  Settings,
  ShieldAlert,
  Smartphone,
  Trash2,
  Download,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  AppItem,
  Category,
  CategoryColorTheme,
  CategoryIconName,
  SiteSettings,
} from '../types/app';
import { DEFAULT_INSTALL_HELP } from '../data/seedData';
import {
  removeAppItem,
  removeCategoryItem,
  saveAppItem,
  saveCategoryItem,
  saveSiteSettings,
  seedStarterCatalog,
  slugify,
} from '../lib/firestoreService';
import { signInWithGoogle, signOutUser } from '../lib/firebase';
import { AppIcon } from './AppIcon';
import { CATEGORY_THEME_STYLES, CategoryIcon } from './CategoryVisuals';

interface AdminPanelProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  checkingAdmin: boolean;
  isLiveFirestore: boolean;
  apps: AppItem[];
  categories: Category[];
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
  onGoHome: () => void;
}

type AdminTab = 'overview' | 'apps' | 'categories' | 'settings';

const ICON_OPTIONS = [
  'launcher',
  'chat',
  'scissors',
  'clapper',
  'aperture',
  'orbit',
  'play-red',
  'tones',
  'download-gold',
  'sports',
];

const CAT_ICONS: CategoryIconName[] = [
  'video',
  'camera',
  'tv',
  'share',
  'trophy',
  'play',
  'sparkles',
  'wrench',
];

const CAT_COLORS: CategoryColorTheme[] = [
  'yellow',
  'purple',
  'blue',
  'pink',
  'red',
  'green',
  'teal',
  'indigo',
];

function createEmptyApp(defaultCatId: string): AppItem {
  return {
    id: '',
    title: '',
    slug: '',
    categoryId: defaultCatId,
    badge: 'Mods',
    isNew: true,
    isRecommended: false,
    isPopular: true,
    iconUrl: '',
    iconKey: 'launcher',
    iconBg: '#0ea5e9',
    bannerUrl: '',
    downloadUrl: '',
    version: 'Latest',
    androidReq: '5.0 and up',
    fileSize: '32 MB',
    rating: 4.5,
    ratingCount: 10,
    downloads: 0,
    views: 0,
    likes: 0,
    description: '',
    whatsNew: 'Latest version improvements and bug fixes.',
    installHelp: DEFAULT_INSTALL_HELP,
  };
}

function createEmptyCategory(nextOrder: number): Category {
  return {
    id: '',
    name: '',
    slug: '',
    icon: 'sparkles',
    colorTheme: 'blue',
    sortOrder: nextOrder,
  };
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  user,
  authReady,
  isAdmin,
  checkingAdmin,
  isLiveFirestore,
  apps,
  categories,
  settings,
  onRefresh,
  onGoHome,
}) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [searchTerm, setSearchTerm] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [editingApp, setEditingApp] = useState<AppItem | null>(null);
  const [isNewApp, setIsNewApp] = useState(false);

  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [isNewCat, setIsNewCat] = useState(false);

  const [draftSettings, setDraftSettings] = useState<SiteSettings>(settings);

  const flash = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => setNotice(null), 3500);
  };

  const totals = useMemo(() => {
    const downloads = apps.reduce((sum, a) => sum + Number(a.downloads || 0), 0);
    const views = apps.reduce((sum, a) => sum + Number(a.views || 0), 0);
    return { downloads, views };
  }, [apps]);

  const filteredApps = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return apps;
    return apps.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.slug.toLowerCase().includes(q) ||
        a.categoryId.toLowerCase().includes(q),
    );
  }, [apps, searchTerm]);

  const handleSeed = async () => {
    setBusy(true);
    try {
      await seedStarterCatalog();
      await onRefresh();
      flash('ok', 'Starter catalog imported to Firestore.');
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Failed to import catalog.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingApp || !editingApp.title.trim()) {
      flash('err', 'App title is required.');
      return;
    }
    setBusy(true);
    try {
      await saveAppItem(editingApp, isNewApp);
      setEditingApp(null);
      await onRefresh();
      flash('ok', isNewApp ? 'App created successfully.' : 'App updated successfully.');
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Failed to save app.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteApp = async (app: AppItem) => {
    if (!isLiveFirestore) {
      flash('err', 'Import the starter catalog to the database first.');
      return;
    }
    setBusy(true);
    try {
      await removeAppItem(app.id);
      await onRefresh();
      flash('ok', `Deleted "${app.title}".`);
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleQuickToggle = async (
    app: AppItem,
    field: 'isNew' | 'isRecommended' | 'isPopular',
  ) => {
    if (!isLiveFirestore) {
      flash('err', 'Import starter catalog first to toggle live database items.');
      return;
    }
    setBusy(true);
    try {
      await saveAppItem({ ...app, [field]: !app[field] }, false);
      await onRefresh();
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCat || !editingCat.name.trim()) {
      flash('err', 'Category name is required.');
      return;
    }
    setBusy(true);
    try {
      await saveCategoryItem(editingCat, isNewCat);
      setEditingCat(null);
      await onRefresh();
      flash('ok', isNewCat ? 'Category added.' : 'Category updated.');
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Failed to save category.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    if (!isLiveFirestore) {
      flash('err', 'Import starter catalog first.');
      return;
    }
    setBusy(true);
    try {
      await removeCategoryItem(cat.id);
      await onRefresh();
      flash('ok', `Deleted category "${cat.name}".`);
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Failed to delete category.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await saveSiteSettings(draftSettings);
      await onRefresh();
      flash('ok', 'Site settings saved.');
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setBusy(false);
    }
  };

  if (!authReady || checkingAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0b1120] p-6">
        <div className="text-sm font-semibold text-slate-500 dark:text-slate-400">
          Verifying access...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0b1120] p-6">
        <div className="max-w-sm w-full bg-white dark:bg-[#111a2e] rounded-3xl p-8 border border-slate-200 dark:border-slate-800 shadow-lg text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-900 dark:bg-emerald-600 text-white flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Control Access
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Sign in with an authorized account to continue.
            </p>
          </div>
          <button
            type="button"
            onClick={() => signInWithGoogle()}
            className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Sign in with Google
          </button>
          <button
            type="button"
            onClick={onGoHome}
            className="text-xs font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            Return to Storefront
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0b1120] p-6">
        <div className="max-w-sm w-full bg-white dark:bg-[#111a2e] rounded-3xl p-8 border border-rose-200 dark:border-rose-900/60 shadow-lg text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400 flex items-center justify-center">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Access Denied
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            This account does not have management permission for this console.
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <button
              type="button"
              onClick={() => signOutUser()}
              className="w-full h-11 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-sm font-semibold cursor-pointer"
            >
              Sign out
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="w-full h-11 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-semibold cursor-pointer"
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0b1120] text-slate-900 dark:text-slate-100">
      {/* Admin Top Bar */}
      <header className="sticky top-0 z-30 bg-white dark:bg-[#0f172a] border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onGoHome}
              aria-label="Open storefront"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="truncate">
              <h1 className="font-display font-bold text-base sm:text-lg leading-tight truncate">
                {settings.siteName} Console
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => signOutUser()}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {notice && (
          <div
            role="status"
            className={`px-4 py-3 rounded-2xl text-sm font-semibold border ${
              notice.type === 'ok'
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
            }`}
          >
            {notice.text}
          </div>
        )}

        {!isLiveFirestore && (
          <div className="p-5 rounded-3xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Database className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                  Initialize Cloud Database
                </h2>
                <p className="text-xs text-amber-800/80 dark:text-amber-300/80 mt-0.5">
                  The storefront is showing starter preview apps. Import them once to Firestore to edit, delete, or save changes persistently.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={handleSeed}
              className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0 cursor-pointer disabled:opacity-60"
            >
              {busy ? 'Importing...' : 'Import Starter Catalog'}
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-2xl w-full sm:w-fit overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'overview', label: 'Overview', icon: LayoutDashboard },
              { id: 'apps', label: 'Apps', icon: Smartphone },
              { id: 'categories', label: 'Categories', icon: FolderPlus },
              { id: 'settings', label: 'Settings', icon: Settings },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  if (item.id === 'settings') setDraftSettings(settings);
                }}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
                  tab === item.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Overview Tab */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
              <div className="p-5 rounded-3xl bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 flex items-center justify-between">
                  Total Apps
                  <Smartphone className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="font-display text-3xl font-bold">{apps.length}</div>
              </div>
              <div className="p-5 rounded-3xl bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 flex items-center justify-between">
                  Total Downloads
                  <Download className="w-4 h-4 text-sky-500" />
                </div>
                <div className="font-display text-3xl font-bold">
                  {totals.downloads.toLocaleString()}
                </div>
              </div>
              <div className="p-5 rounded-3xl bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 flex items-center justify-between">
                  Total Views
                  <Eye className="w-4 h-4 text-violet-500" />
                </div>
                <div className="font-display text-3xl font-bold">
                  {totals.views.toLocaleString()}
                </div>
              </div>
              <div className="p-5 rounded-3xl bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 flex items-center justify-between">
                  Categories
                  <FolderPlus className="w-4 h-4 text-amber-500" />
                </div>
                <div className="font-display text-3xl font-bold">{categories.length}</div>
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold">Quick Actions</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Publish new APKs, organize categories, or edit site policies.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTab('apps');
                    setIsNewApp(true);
                    setEditingApp(createEmptyApp(categories[0]?.id || 'entertainment'));
                  }}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add New App
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('categories');
                    setIsNewCat(true);
                    setEditingCat(createEmptyCategory(categories.length + 1));
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-700 hover:opacity-90 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FolderPlus className="w-4 h-4" />
                  Add Category
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Apps Manager Tab */}
        {tab === 'apps' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search apps..."
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsNewApp(true);
                  setEditingApp(createEmptyApp(categories[0]?.id || 'entertainment'));
                }}
                className="h-11 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add App
              </button>
            </div>

            <div className="bg-white dark:bg-[#111a2e] rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      <th className="py-3.5 px-4">App</th>
                      <th className="py-3.5 px-3">Category</th>
                      <th className="py-3.5 px-3">Flags</th>
                      <th className="py-3.5 px-3 text-right">Downloads</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredApps.map((app) => {
                      const cat = categories.find((c) => c.id === app.categoryId);
                      return (
                        <tr key={app.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3 min-w-[200px]">
                              <AppIcon
                                title={app.title}
                                iconUrl={app.iconUrl}
                                iconKey={app.iconKey}
                                iconBg={app.iconBg}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <div className="font-semibold text-slate-900 dark:text-white truncate max-w-[220px]">
                                  {app.title}
                                </div>
                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                  {app.version} · {app.rating.toFixed(1)} ★
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            {cat?.name || app.categoryId}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleQuickToggle(app, 'isNew')}
                                className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                                  app.isNew
                                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                                    : 'bg-slate-100 text-slate-400 dark:bg-slate-800'
                                }`}
                              >
                                NEW
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleQuickToggle(app, 'isRecommended')}
                                className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                                  app.isRecommended
                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                    : 'bg-slate-100 text-slate-400 dark:bg-slate-800'
                                }`}
                              >
                                REC
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleQuickToggle(app, 'isPopular')}
                                className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                                  app.isPopular
                                    ? 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300'
                                    : 'bg-slate-100 text-slate-400 dark:bg-slate-800'
                                }`}
                              >
                                POP
                              </button>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums text-xs font-semibold text-slate-700 dark:text-slate-200">
                            {Number(app.downloads || 0).toLocaleString()}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setIsNewApp(false);
                                  setEditingApp({ ...app });
                                }}
                                aria-label={`Edit ${app.title}`}
                                className="w-9 h-9 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-sky-600 dark:text-sky-400 flex items-center justify-center cursor-pointer"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleDeleteApp(app)}
                                aria-label={`Delete ${app.title}`}
                                className="w-9 h-9 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredApps.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-sm text-slate-500">
                          No matching apps found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Categories Tab */}
        {tab === 'categories' && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setIsNewCat(true);
                  setEditingCat(createEmptyCategory(categories.length + 1));
                }}
                className="h-11 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Category
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((cat) => {
                const style = CATEGORY_THEME_STYLES[cat.colorTheme] || CATEGORY_THEME_STYLES.blue;
                return (
                  <div
                    key={cat.id}
                    className="p-4 rounded-2xl bg-white dark:bg-[#111a2e] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${style.tile}`}
                      >
                        <CategoryIcon icon={cat.icon} className={`w-6 h-6 ${style.iconColor}`} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-sm truncate">{cat.name}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          /{cat.slug} · Order {cat.sortOrder}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setIsNewCat(false);
                          setEditingCat({ ...cat });
                        }}
                        className="w-9 h-9 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-sky-600 flex items-center justify-center cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDeleteCategory(cat)}
                        className="w-9 h-9 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/60 text-rose-600 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Settings Tab */}
        {tab === 'settings' && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-white dark:bg-[#111a2e] rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 space-y-6"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Site Name
                <input
                  type="text"
                  value={draftSettings.siteName}
                  onChange={(e) => setDraftSettings({ ...draftSettings, siteName: e.target.value })}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </label>
              <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Header Domain Label
                <input
                  type="text"
                  value={draftSettings.domainLabel}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, domainLabel: e.target.value })
                  }
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </label>
              <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Footer Copyright
                <input
                  type="text"
                  value={draftSettings.copyrightText}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, copyrightText: e.target.value })
                  }
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </label>
              <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Developer Credit
                <input
                  type="text"
                  value={draftSettings.developerCredit}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, developerCredit: e.target.value })
                  }
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {(
                [
                  ['tiktokUrl', 'TikTok URL'],
                  ['telegramUrl', 'Telegram URL'],
                  ['instagramUrl', 'Instagram URL'],
                  ['youtubeUrl', 'YouTube URL'],
                  ['facebookUrl', 'Facebook URL'],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  {label}
                  <input
                    type="text"
                    value={draftSettings[key]}
                    onChange={(e) => setDraftSettings({ ...draftSettings, [key]: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </label>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4">
              <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Terms of Use
                <textarea
                  rows={3}
                  value={draftSettings.termsText}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, termsText: e.target.value })
                  }
                  className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </label>
              <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Privacy Policy
                <textarea
                  rows={3}
                  value={draftSettings.privacyText}
                  onChange={(e) =>
                    setDraftSettings({ ...draftSettings, privacyText: e.target.value })
                  }
                  className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </label>
              <label className="space-y-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                DMCA Notice
                <textarea
                  rows={3}
                  value={draftSettings.dmcaText}
                  onChange={(e) => setDraftSettings({ ...draftSettings, dmcaText: e.target.value })}
                  className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="h-12 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {busy ? 'Saving...' : 'Save Settings'}
            </button>
          </form>
        )}
      </div>

      {/* App Editor Modal */}
      {editingApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/55 backdrop-blur-[2px]"
            onClick={() => setEditingApp(null)}
          />
          <form
            onSubmit={handleSaveApp}
            className="relative z-10 w-full max-w-2xl max-h-[90vh] bg-white dark:bg-[#111a2e] rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">
                {isNewApp ? 'Add New App' : 'Edit App'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingApp(null)}
                className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  App Title *
                  <input
                    required
                    type="text"
                    value={editingApp.title}
                    onChange={(e) => {
                      const title = e.target.value;
                      setEditingApp({
                        ...editingApp,
                        title,
                        slug: isNewApp ? slugify(title) : editingApp.slug,
                      });
                    }}
                    className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </label>

                <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  URL Slug
                  <input
                    type="text"
                    value={editingApp.slug}
                    onChange={(e) =>
                      setEditingApp({ ...editingApp, slug: slugify(e.target.value) })
                    }
                    className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </label>

                <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Category
                  <select
                    value={editingApp.categoryId}
                    onChange={(e) => setEditingApp({ ...editingApp, categoryId: e.target.value })}
                    className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Badge Label (e.g. Mods, Pro)
                  <input
                    type="text"
                    value={editingApp.badge}
                    onChange={(e) => setEditingApp({ ...editingApp, badge: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </label>

                <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300 sm:col-span-2">
                  Download APK Link (https://...)
                  <input
                    type="url"
                    placeholder="https://example.com/your-app.apk"
                    value={editingApp.downloadUrl}
                    onChange={(e) => setEditingApp({ ...editingApp, downloadUrl: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </label>

                <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Icon Image URL (optional)
                  <input
                    type="text"
                    placeholder="https://..."
                    value={editingApp.iconUrl}
                    onChange={(e) => setEditingApp({ ...editingApp, iconUrl: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </label>

                <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Recommend Banner URL (optional)
                  <input
                    type="text"
                    placeholder="https://..."
                    value={editingApp.bannerUrl}
                    onChange={(e) => setEditingApp({ ...editingApp, bannerUrl: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </label>

                <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Fallback Icon Style
                  <select
                    value={editingApp.iconKey}
                    onChange={(e) => setEditingApp({ ...editingApp, iconKey: e.target.value })}
                    className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  >
                    {ICON_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Fallback Icon Color
                  <input
                    type="color"
                    value={editingApp.iconBg || '#0ea5e9'}
                    onChange={(e) => setEditingApp({ ...editingApp, iconBg: e.target.value })}
                    className="w-full h-11 px-1.5 py-1 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer"
                  />
                </label>

                <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Version
                  <input
                    type="text"
                    value={editingApp.version}
                    onChange={(e) => setEditingApp({ ...editingApp, version: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </label>

                <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Android Req (e.g. 4.6 and up)
                  <input
                    type="text"
                    value={editingApp.androidReq}
                    onChange={(e) => setEditingApp({ ...editingApp, androidReq: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </label>

                <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  File Size (e.g. 48 MB)
                  <input
                    type="text"
                    value={editingApp.fileSize}
                    onChange={(e) => setEditingApp({ ...editingApp, fileSize: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </label>

                <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Rating (0 - 5)
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="5"
                    value={editingApp.rating}
                    onChange={(e) =>
                      setEditingApp({ ...editingApp, rating: Number(e.target.value) })
                    }
                    className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-4 pt-1">
                {(
                  [
                    ['isNew', 'Show NEW badge'],
                    ['isRecommended', 'Show in Recommend'],
                    ['isPopular', 'Show in Popular Apps'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingApp[key]}
                      onChange={(e) => setEditingApp({ ...editingApp, [key]: e.target.checked })}
                      className="w-4 h-4 accent-emerald-600 rounded"
                    />
                    {label}
                  </label>
                ))}
              </div>

              <label className="block space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                App Description
                <textarea
                  rows={3}
                  value={editingApp.description}
                  onChange={(e) => setEditingApp({ ...editingApp, description: e.target.value })}
                  className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </label>

              <label className="block space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                What&apos;s New
                <textarea
                  rows={2}
                  value={editingApp.whatsNew}
                  onChange={(e) => setEditingApp({ ...editingApp, whatsNew: e.target.value })}
                  className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </label>

              <label className="block space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Installation Help Steps
                <textarea
                  rows={3}
                  value={editingApp.installHelp}
                  onChange={(e) => setEditingApp({ ...editingApp, installHelp: e.target.value })}
                  className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </label>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingApp(null)}
                className="h-11 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="h-11 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Saving...' : isNewApp ? 'Publish App' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Category Editor Modal */}
      {editingCat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/55 backdrop-blur-[2px]"
            onClick={() => setEditingCat(null)}
          />
          <form
            onSubmit={handleSaveCategory}
            className="relative z-10 w-full max-w-md bg-white dark:bg-[#111a2e] rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">
                {isNewCat ? 'Add Category' : 'Edit Category'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingCat(null)}
                className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <label className="block space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Category Name *
                <input
                  required
                  type="text"
                  value={editingCat.name}
                  onChange={(e) =>
                    setEditingCat({
                      ...editingCat,
                      name: e.target.value,
                      slug: isNewCat ? slugify(e.target.value) : editingCat.slug,
                    })
                  }
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </label>

              <label className="block space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Slug
                <input
                  type="text"
                  value={editingCat.slug}
                  onChange={(e) => setEditingCat({ ...editingCat, slug: slugify(e.target.value) })}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Icon
                  <select
                    value={editingCat.icon}
                    onChange={(e) =>
                      setEditingCat({ ...editingCat, icon: e.target.value as CategoryIconName })
                    }
                    className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  >
                    {CAT_ICONS.map((icon) => (
                      <option key={icon} value={icon}>
                        {icon}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Color Theme
                  <select
                    value={editingCat.colorTheme}
                    onChange={(e) =>
                      setEditingCat({
                        ...editingCat,
                        colorTheme: e.target.value as CategoryColorTheme,
                      })
                    }
                    className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  >
                    {CAT_COLORS.map((color) => (
                      <option key={color} value={color}>
                        {color}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Sort Order
                <input
                  type="number"
                  value={editingCat.sortOrder}
                  onChange={(e) =>
                    setEditingCat({ ...editingCat, sortOrder: Number(e.target.value) })
                  }
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </label>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingCat(null)}
                className="h-11 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="h-11 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
