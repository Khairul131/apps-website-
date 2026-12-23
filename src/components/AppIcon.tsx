import React, { useState } from 'react';
import {
  Camera,
  Download,
  Film,
  MessageCircle,
  Play,
  Scissors,
  Sliders,
  Smartphone,
  Sparkles,
  Trophy,
} from 'lucide-react';

interface AppIconProps {
  title: string;
  iconUrl?: string;
  iconKey?: string;
  iconBg?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'w-12 h-12 rounded-xl',
  md: 'w-16 h-16 rounded-2xl',
  lg: 'w-20 h-20 rounded-2xl',
  xl: 'w-24 h-24 rounded-3xl',
};

const GLYPH_SIZES = {
  sm: 'w-6 h-6',
  md: 'w-8 h-8',
  lg: 'w-10 h-10',
  xl: 'w-12 h-12',
};

export const AppIcon: React.FC<AppIconProps> = ({
  title,
  iconUrl,
  iconKey,
  iconBg = '#0ea5e9',
  size = 'lg',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  const renderVectorGlyph = () => {
    const cls = `${GLYPH_SIZES[size]} text-white`;
    switch (iconKey) {
      case 'launcher':
        return <Smartphone className={cls} strokeWidth={2.2} />;
      case 'chat':
        return <MessageCircle className={cls} strokeWidth={2.2} />;
      case 'scissors':
        return <Scissors className={cls} strokeWidth={2.2} />;
      case 'clapper':
        return <Film className={cls} strokeWidth={2.2} />;
      case 'aperture':
        return <Camera className={cls} strokeWidth={2.2} />;
      case 'orbit':
        return <Sparkles className={cls} strokeWidth={2.2} />;
      case 'play-red':
        return <Play className={`${cls} fill-white`} strokeWidth={1.8} />;
      case 'tones':
        return <Sliders className={cls} strokeWidth={2.2} />;
      case 'download-gold':
        return <Download className={cls} strokeWidth={2.3} />;
      case 'sports':
        return <Trophy className={cls} strokeWidth={2.2} />;
      default:
        return (
          <span className="font-display font-bold text-white text-2xl leading-none select-none">
            {(title || 'A').charAt(0).toUpperCase()}
          </span>
        );
    }
  };

  if (iconUrl && !failed) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} overflow-hidden shrink-0 bg-white dark:bg-slate-800 ring-1 ring-slate-200/80 dark:ring-slate-700/80 shadow-sm ${className}`}
      >
        <img
          src={iconUrl}
          alt={title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${SIZE_CLASSES[size]} shrink-0 flex items-center justify-center shadow-sm ring-1 ring-black/5 ${className}`}
      style={{ backgroundColor: iconBg || '#0ea5e9' }}
      aria-label={title}
    >
      {renderVectorGlyph()}
    </div>
  );
};
