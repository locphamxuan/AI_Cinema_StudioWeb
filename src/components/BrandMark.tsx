import { useId } from 'react';

/**
 * The AI Cinema mark, drawn as src/app/icon.svg (the browser tab icon): a dark rounded square, a gradient play triangle
 * and a white sparkle. Decorative next to the brand name; pass a title when it stands alone.
 */
export function BrandMark({ className = 'size-8', title }: { className?: string; title?: string }) {
  // Each mark on a page needs its own gradient id, or a hidden copy would take the fill away from the others.
  const gradient = `brand-mark-${useId()}`;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      className={`shrink-0 ${className}`}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id={gradient} x1="8" y1="6" x2="26" y2="26" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FBBF24" />
          <stop offset=".55" stopColor="#F43F5E" />
          <stop offset="1" stopColor="#A855F7" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="#0F0F17" />
      <path
        d="M11 9.2c0-1.4 1.5-2.2 2.7-1.5l10.6 6.8c1.1.7 1.1 2.3 0 3l-10.6 6.8c-1.2.7-2.7-.1-2.7-1.5z"
        fill={`url(#${gradient})`}
      />
      <path d="M24.5 4.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" fill="#fff" />
    </svg>
  );
}
