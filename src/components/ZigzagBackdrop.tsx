"use client";

import { getMonthById } from "@/data/months";
import { useAppStore } from "@/store/useAppStore";

/**
 * Continuous connected zigzag strip placed behind page components.
 * Renders the active month's background color with a subtle zigzag strip
 * so photographs remain the primary visual focus.
 */
export default function ZigzagBackdrop() {
  const activeMonth = useAppStore((s) => s.activeMonth);
  const isPendantLight = useAppStore((s) => s.isPendantLight);
  const month = getMonthById(activeMonth);
  const background = month?.background ?? "var(--bg-jan)";

  return (
    <div
      aria-hidden="true"
      style={{ background }}
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden transition-colors duration-500 ${
        isPendantLight ? "text-white/[0.08]" : "text-ink/[0.06]"
      }`}
    >
      <svg
        className="h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
      >
        <defs>
          <pattern
            id="zigzag-strip-pattern"
            width="160"
            height="160"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 0 0 L 160 80 L 0 160"
              fill="none"
              stroke="currentColor"
              strokeWidth="24"
              strokeLinejoin="miter"
            />
            <path
              d="M 80 0 L 240 80 L 80 160"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="miter"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#zigzag-strip-pattern)" />
      </svg>
    </div>
  );
}
