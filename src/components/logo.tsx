import { useId } from "react";
import { cn } from "cn";

/** Equa mark: an integral swash beside an equals sign. Mirrors `src/app/icon.svg`. */
export function LogoMark({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn("size-7 shrink-0", className)}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8b5cf6" />
          <stop offset="1" stopColor="#3b82f6" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${id})`} />
      <path
        d="M35 14.5c-1.5-1-3.2-1.3-4.8-.8-2.8.8-4.2 3.4-4.4 7.2l-1.1 22.2c-.2 3.8-1.7 6.4-4.5 7.2-1.6.5-3.3.2-4.8-.8"
        fill="none"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M37 29h11M37 37.5h11"
        fill="none"
        stroke="#fff"
        strokeOpacity=".8"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
