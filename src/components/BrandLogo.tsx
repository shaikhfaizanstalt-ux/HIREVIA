import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md' }) => {
  const iconDim = size === 'sm' ? 24 : size === 'lg' ? 32 : 28;
  const textClass =
    size === 'sm'
      ? 'text-base font-bold'
      : size === 'lg'
      ? 'text-xl font-extrabold'
      : 'text-lg font-bold';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="28"
          height="28"
          rx="7"
          fill="var(--accent-primary)"
        />
        <path
          d="M9.5 21.5V10.5M9.5 16H16.5M16.5 10.5V21.5"
          stroke="var(--accent-contrast)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M19.5 17L22.5 14L25 16.5"
          stroke="var(--accent-contrast)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M22.5 14V21.5"
          stroke="var(--accent-contrast)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={`font-display tracking-tight ${textClass}`}
        style={{ color: 'var(--text-primary)' }}
      >
        HireReady
      </span>
    </span>
  );
};
