import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { AppItem, Category, SiteSettings } from '../types/app';
import { DEFAULT_SETTINGS, STARTER_APPS, STARTER_CATEGORIES } from '../data/seedData';
import { db, handleFirestoreError, OperationType } from './firebase';

const MAX_STR = (value: string | undefined, max: number) => (value ?? '').trim().slice(0, max);

export function slugify(input: string): string {
  const clean = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  return clean || `app-${Date.now()}`;
}

export function sanitizeId(input: string): string {
  const clean = input
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 128);
  return clean || `id-${Date.now()}`;
}

export interface CatalogSnapshot {
  apps: AppItem[];
  categories: Category[];
  settings: SiteSettings;
  isFromFirestore: boolean;
}

export async function loadCatalog(): Promise<CatalogSnapshot> {
  try {
    const settingsSnap = await getDoc(doc(db, 'settings', 'site'));
    const hasSeededSettings = settingsSnap.exists();

    const [appsSnap, catsSnap] = await Promise.all([
      getDocs(query(collection(db, 'apps'), limit(200))),
      getDocs(query(collection(db, 'categories'), limit(100))),
    ]);

    if (!hasSeededSettings && appsSnap.empty && catsSnap.empty) {
      return {
        apps: STARTER_APPS,
        categories: STARTER_CATEGORIES,
        settings: DEFAULT_SETTINGS,
        isFromFirestore: false,
      };
    }

    const apps: AppItem[] = appsSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AppItem, 'id'>),
    }));

    const categories: Category[] = catsSnap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Category, 'id'>),
      }))
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

    const settings: SiteSettings = hasSeededSettings
      ? (settingsSnap.data() as SiteSettings)
      : DEFAULT_SETTINGS;

    return {
      apps: apps.sort((a, b) => (b.downloads ?? 0) - (a.downloads ?? 0)),
      categories,
      settings,
      isFromFirestore: true,
    };
  } catch (error) {
    console.warn('Falling back to starter catalog due to read error:', error);
    return {
      apps: STARTER_APPS,
      categories: STARTER_CATEGORIES,
      settings: DEFAULT_SETTINGS,
      isFromFirestore: false,
    };
  }
}

export async function checkIsAdmin(uid: string, email: string | null | undefined, emailVerified: boolean): Promise<boolean> {
  if (!emailVerified) return false;
  if (email?.toLowerCase() === 'ffkhairul12@gmail.com') return true;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function incrementAppView(app: AppItem, isLive: boolean): Promise<void> {
  if (!isLive) return;
  const path = `apps/${app.id}`;
  try {
    await updateDoc(doc(db, 'apps', app.id), {
      views: (app.views ?? 0) + 1,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function incrementAppDownload(app: AppItem, isLive: boolean): Promise<void> {
  if (!isLive) return;
  const path = `apps/${app.id}`;
  try {
    await updateDoc(doc(db, 'apps', app.id), {
      downloads: (app.downloads ?? 0) + 1,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleAppLike(app: AppItem, nextLiked: boolean, isLive: boolean): Promise<number> {
  const nextLikes = Math.max(0, (app.likes ?? 0) + (nextLiked ? 1 : -1));
  if (!isLive) return nextLikes;
  const path = `apps/${app.id}`;
  try {
    await updateDoc(doc(db, 'apps', app.id), {
      likes: nextLikes,
      updatedAt: serverTimestamp(),
    });
    return nextLikes;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitAppRating(
  app: AppItem,
  stars: number,
  isLive: boolean,
): Promise<{ rating: number; ratingCount: number }> {
  const clamped = Math.min(5, Math.max(1, Math.round(stars)));
  const prevCount = Math.max(0, app.ratingCount ?? 0);
  const prevAvg = Math.min(5, Math.max(0, app.rating ?? 0));
  const newCount = prevCount + 1;
  const newRating = Number(((prevAvg * prevCount + clamped) / newCount).toFixed(1));
  if (!isLive) return { rating: newRating, ratingCount: newCount };
  const path = `apps/${app.id}`;
  try {
    await updateDoc(doc(db, 'apps', app.id), {
      rating: newRating,
      ratingCount: newCount,
      updatedAt: serverTimestamp(),
    });
    return { rating: newRating, ratingCount: newCount };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveAppItem(input: AppItem, isCreate: boolean): Promise<AppItem> {
  const safeId = sanitizeId(input.id || slugify(input.title));
  const safeSlug = slugify(input.slug || input.title);
  const payload = {
    title: MAX_STR(input.title, 120) || 'Untitled App',
    slug: safeSlug,
    categoryId: sanitizeId(input.categoryId || 'entertainment'),
    badge: MAX_STR(input.badge, 24),
    isNew: Boolean(input.isNew),
    isRecommended: Boolean(input.isRecommended),
    isPopular: Boolean(input.isPopular),
    iconUrl: MAX_STR(input.iconUrl, 500),
    iconKey: MAX_STR(input.iconKey, 48) || 'launcher',
    iconBg: MAX_STR(input.iconBg, 24) || '#0ea5e9',
    bannerUrl: MAX_STR(input.bannerUrl, 500),
    downloadUrl: MAX_STR(input.downloadUrl, 1000),
    version: MAX_STR(input.version, 40) || 'Latest',
    androidReq: MAX_STR(input.androidReq, 40) || '5.0 and up',
    fileSize: MAX_STR(input.fileSize, 32),
    rating: Math.min(5, Math.max(0, Number(input.rating) || 0)),
    ratingCount: Math.max(0, Math.floor(Number(input.ratingCount) || 0)),
    downloads: Math.max(0, Math.floor(Number(input.downloads) || 0)),
    views: Math.max(0, Math.floor(Number(input.views) || 0)),
    likes: Math.max(0, Math.floor(Number(input.likes) || 0)),
    description: MAX_STR(input.description, 5000),
    whatsNew: MAX_STR(input.whatsNew, 3000),
    installHelp: MAX_STR(input.installHelp, 3000),
    updatedAt: serverTimestamp(),
  };

  const ref = doc(db, 'apps', safeId);
  try {
    if (isCreate) {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    } else {
      await updateDoc(ref, payload);
    }
    return { ...input, ...payload, id: safeId };
  } catch (error) {
    handleFirestoreError(error, isCreate ? OperationType.CREATE : OperationType.UPDATE, `apps/${safeId}`);
  }
}

export async function removeAppItem(appId: string): Promise<void> {
  const path = `apps/${appId}`;
  try {
    await deleteDoc(doc(db, 'apps', appId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCategoryItem(input: Category, isCreate: boolean): Promise<Category> {
  const safeId = sanitizeId(input.id || slugify(input.name));
  const payload = {
    name: MAX_STR(input.name, 60) || 'Category',
    slug: slugify(input.slug || input.name).slice(0, 60),
    icon: MAX_STR(input.icon, 32) || 'sparkles',
    colorTheme: MAX_STR(input.colorTheme, 24) || 'blue',
    sortOrder: Math.min(1000, Math.max(0, Math.floor(Number(input.sortOrder) || 0))),
    updatedAt: serverTimestamp(),
  };

  const ref = doc(db, 'categories', safeId);
  try {
    if (isCreate) {
      await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
    } else {
      await updateDoc(ref, payload);
    }
    return { ...input, ...payload, id: safeId } as Category;
  } catch (error) {
    handleFirestoreError(
      error,
      isCreate ? OperationType.CREATE : OperationType.UPDATE,
      `categories/${safeId}`,
    );
  }
}

export async function removeCategoryItem(categoryId: string): Promise<void> {
  const path = `categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveSiteSettings(settings: SiteSettings): Promise<SiteSettings> {
  const payload = {
    siteName: MAX_STR(settings.siteName, 40) || 'ApkNest',
    domainLabel: MAX_STR(settings.domainLabel, 60) || 'APKNEST.COM',
    copyrightText: MAX_STR(settings.copyrightText, 160) || 'ApkNest © 2026 All rights reserved',
    developerCredit: MAX_STR(settings.developerCredit, 120),
    tiktokUrl: MAX_STR(settings.tiktokUrl, 300),
    telegramUrl: MAX_STR(settings.telegramUrl, 300),
    instagramUrl: MAX_STR(settings.instagramUrl, 300),
    youtubeUrl: MAX_STR(settings.youtubeUrl, 300),
    facebookUrl: MAX_STR(settings.facebookUrl, 300),
    termsText: MAX_STR(settings.termsText, 8000),
    privacyText: MAX_STR(settings.privacyText, 8000),
    dmcaText: MAX_STR(settings.dmcaText, 8000),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'settings', 'site'), payload);
    return { ...settings, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/site');
  }
}

export async function seedStarterCatalog(): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(db, 'settings', 'site'), {
    ...DEFAULT_SETTINGS,
    updatedAt: serverTimestamp(),
  });

  STARTER_CATEGORIES.forEach((cat) => {
    batch.set(doc(db, 'categories', cat.id), {
      name: cat.name,
      slug: cat.slug,
      icon: cat.icon,
      colorTheme: cat.colorTheme,
      sortOrder: cat.sortOrder,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  STARTER_APPS.slice(0, 10).forEach((app) => {
    batch.set(doc(db, 'apps', app.id), {
      title: app.title,
      slug: app.slug,
      categoryId: app.categoryId,
      badge: app.badge,
      isNew: app.isNew,
      isRecommended: app.isRecommended,
      isPopular: app.isPopular,
      iconUrl: app.iconUrl,
      iconKey: app.iconKey,
      iconBg: app.iconBg,
      bannerUrl: app.bannerUrl,
      downloadUrl: app.downloadUrl,
      version: app.version,
      androidReq: app.androidReq,
      fileSize: app.fileSize,
      rating: app.rating,
      ratingCount: app.ratingCount,
      downloads: app.downloads,
      views: app.views,
      likes: app.likes,
      description: app.description,
      whatsNew: app.whatsNew,
      installHelp: app.installHelp,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedStarterCatalog');
  }
}
