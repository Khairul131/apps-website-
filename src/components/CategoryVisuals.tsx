import React from 'react';
import {
  Camera,
  PlaySquare,
  Share2,
  Sparkles,
  Trophy,
  Tv,
  Video,
  Wrench,
} from 'lucide-react';
import { CategoryColorTheme, CategoryIconName } from '../types/app';

export const CATEGORY_THEME_STYLES: Record<
  CategoryColorTheme,
  { tile: string; badge: string; iconColor: string; sectionCircle: string }
> = {
  yellow: {
    tile: 'bg-amber-50 hover:bg-amber-100/80 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 text-amber-700 dark:text-amber-300',
    badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300',
    iconColor: 'text-amber-500 dark:text-amber-400',
    sectionCircle: 'bg-violet-500 text-white',
  },
  purple: {
    tile: 'bg-violet-50 hover:bg-violet-100/80 dark:bg-violet-950/40 dark:hover:bg-violet-900/50 text-violet-700 dark:text-violet-300',
    badge: 'bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300',
    iconColor: 'text-violet-500 dark:text-violet-400',
    sectionCircle: 'bg-rose-500 text-white',
  },
  blue: {
    tile: 'bg-sky-50 hover:bg-sky-100/80 dark:bg-sky-950/40 dark:hover:bg-sky-900/50 text-sky-700 dark:text-sky-300',
    badge: 'bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300',
    iconColor: 'text-sky-500 dark:text-sky-400',
    sectionCircle: 'bg-sky-500 text-white',
  },
  pink: {
    tile: 'bg-pink-50 hover:bg-pink-100/80 dark:bg-pink-950/40 dark:hover:bg-pink-900/50 text-pink-700 dark:text-pink-300',
    badge: 'bg-pink-100 text-pink-700 dark:bg-pink-900/50 dark:text-pink-300',
    iconColor: 'text-pink-500 dark:text-pink-400',
    sectionCircle: 'bg-blue-500 text-white',
  },
  red: {
    tile: 'bg-rose-50 hover:bg-rose-100/80 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300',
    badge: 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300',
    iconColor: 'text-rose-500 dark:text-rose-400',
    sectionCircle: 'bg-rose-500 text-white',
  },
  green: {
    tile: 'bg-emerald-50 hover:bg-emerald-100/80 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300',
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300',
    iconColor: 'text-emerald-500 dark:text-emerald-400',
    sectionCircle: 'bg-emerald-500 text-white',
  },
  teal: {
    tile: 'bg-teal-50 hover:bg-teal-100/80 dark:bg-teal-950/40 dark:hover:bg-teal-900/50 text-teal-700 dark:text-teal-300',
    badge: 'bg-teal-100 text-teal-700 dark:bg-teal-900/50 dark:text-teal-300',
    iconColor: 'text-teal-500 dark:text-teal-400',
    sectionCircle: 'bg-teal-500 text-white',
  },
  indigo: {
    tile: 'bg-indigo-50 hover:bg-indigo-100/80 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300',
    badge: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300',
    iconColor: 'text-indigo-500 dark:text-indigo-400',
    sectionCircle: 'bg-indigo-500 text-white',
  },
};

export const CategoryIcon: React.FC<{ icon: CategoryIconName; className?: string }> = ({
  icon,
  className = 'w-5 h-5',
}) => {
  switch (icon) {
    case 'video':
      return <Video className={className} />;
    case 'camera':
      return <Camera className={className} />;
    case 'tv':
      return <Tv className={className} />;
    case 'share':
      return <Share2 className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    case 'play':
      return <PlaySquare className={className} />;
    case 'wrench':
      return <Wrench className={className} />;
    default:
      return <Sparkles className={className} />;
  }
};
