"use client";

import { forwardRef, type ReactNode } from "react";
import type { DeckPageConfig } from "@/types/memory";

interface PageCardProps {
  month: DeckPageConfig;
  zIndex: number;
  isActive: boolean;
  isNearActive: boolean;
  children: ReactNode;
}

const PageCard = forwardRef<HTMLDivElement, PageCardProps>(
  function PageCard({ month, zIndex, isActive, isNearActive, children }, ref) {
    const isEnding = month.id === "ending";
    const ariaLabel = isEnding
      ? "Penutup 2026, halaman akhir"
      : `${month.name} 2026, halaman ${month.id} dari 12`;

    return (
      <div
        ref={ref}
        role="region"
        aria-roledescription="halaman kenangan"
        aria-label={ariaLabel}
        data-month-card={month.id}
        data-active={isActive}
        inert={!isActive}
        className="absolute inset-0 h-full w-full touch-pan-y"
        style={{
          zIndex,
          transformStyle: "preserve-3d",
          transformOrigin: "center bottom",
          pointerEvents: isActive ? "auto" : "none",
          visibility: isNearActive ? "visible" : "hidden",
          willChange: isNearActive ? "transform" : "auto",
        }}
      >
        {/* Front face: actual monthly page content + card surface */}
        <div
          className="relative h-full w-full overflow-hidden rounded-[12px] border border-ink/15 shadow-2xl md:rounded-[16px]"
          style={{
            background: month.background,
            backfaceVisibility: "hidden",
          }}
        >
          {/* Subtle connected zigzag strip behind card content */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 h-full w-full text-ink/[0.05]"
            xmlns="http://www.w3.org/2000/svg"
            preserveAspectRatio="none"
          >
            <defs>
              <pattern
                id={`card-zigzag-${month.id}`}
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
              </pattern>
            </defs>
            <rect
              width="100%"
              height="100%"
              fill={`url(#card-zigzag-${month.id})`}
            />
          </svg>

          <div
            data-card-content
            className="relative z-10 min-h-full w-full"
            style={{ willChange: isActive ? "transform" : "auto" }}
          >
            {children}
          </div>

          {/* Subtle depth shade when card sits underneath newer stacked cards */}
          <div
            data-card-shade
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30 bg-ink opacity-0"
          />
        </div>

        {/* Back face: light Slate surface for 3D vertical flip integrity */}
        <div
          aria-hidden="true"
          className="absolute inset-0 flex flex-col items-center justify-center rounded-[12px] bg-slate text-white shadow-xl md:rounded-[16px]"
          style={{
            backfaceVisibility: "hidden",
            transform: "rotateX(180deg)",
          }}
        >
          <span className="font-display text-5xl font-semibold tracking-tight opacity-85">
            {isEnding ? "2026" : String(month.id).padStart(2, "0")}
          </span>
          <span className="mt-2 font-sans text-xs font-semibold uppercase tracking-widest text-white/70">
            {isEnding ? "Penutup · 2026" : `${month.name} · 2026`}
          </span>
        </div>
      </div>
    );
  }
);

export default PageCard;
