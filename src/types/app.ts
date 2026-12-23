export type CategoryColorTheme =
  | 'yellow'
  | 'purple'
  | 'blue'
  | 'pink'
  | 'red'
  | 'green'
  | 'teal'
  | 'indigo';

export type CategoryIconName =
  | 'video'
  | 'camera'
  | 'tv'
  | 'share'
  | 'trophy'
  | 'play'
  | 'sparkles'
  | 'wrench';

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: CategoryIconName;
  colorTheme: CategoryColorTheme;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AppItem {
  id: string;
  title: string;
  slug: string;
  categoryId: string;
  badge: string;
  isNew: boolean;
  isRecommended: boolean;
  isPopular: boolean;
  iconUrl: string;
  iconKey: string;
  iconBg: string;
  bannerUrl: string;
  downloadUrl: string;
  version: string;
  androidReq: string;
  fileSize: string;
  rating: number;
  ratingCount: number;
  downloads: number;
  views: number;
  likes: number;
  description: string;
  whatsNew: string;
  installHelp: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SiteSettings {
  siteName: string;
  domainLabel: string;
  copyrightText: string;
  developerCredit: string;
  tiktokUrl: string;
  telegramUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
  facebookUrl: string;
  termsText: string;
  privacyText: string;
  dmcaText: string;
  updatedAt?: unknown;
}

export type LegalPageKey = 'terms' | 'privacy' | 'dmca';
