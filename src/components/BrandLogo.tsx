import React from 'react';

interface BrandLogoProps {
  label: string;
  onClick?: () => void;
  size?: 'sm' | 'md';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ label, onClick, size = 'md' }) => {
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex flex-col items-center justify-center leading-none whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg px-1"
    >
      <svg
        width="30"
        height="18"
        viewBox="0 0 36 22"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="mb-0.5"
        aria-hidden="true"
      >
        <line x1="11" y1="6" x2="7.5" y2="1.5" stroke="#f59e0b" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="25" y1="6" x2="28.5" y2="1.5" stroke="#f59e0b" strokeWidth="2.4" strokeLinecap="round" />
        <path
          d="M4 19C4 11.268 10.268 5 18 5C25.732 5 32 11.268 32 19H4Z"
          fill="url(#brandHeadGrad)"
        />
        <circle cx="13" cy="13.5" r="1.8" fill="#ffffff" />
        <circle cx="23" cy="13.5" r="1.8" fill="#ffffff" />
        <defs>
          <linearGradient id="brandHeadGrad" x1="4" y1="5" x2="32" y2="19" gradientUnits="userSpaceOnUse">
            <stop stopColor="#f59e0b" />
            <stop offset="1" stopColor="#ea580c" />
          </linearGradient>
        </defs>
      </svg>
      <span
        className={`font-display font-extrabold tracking-tight ${textSize} bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500 bg-clip-text text-transparent`}
      >
        {label}
      </span>
    </button>
  );
};
