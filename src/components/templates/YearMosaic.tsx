"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useAppStore } from "@/store/useAppStore";
import BentoGridTemplate from "@/components/templates/BentoGridTemplate";
import type { MonthConfig } from "@/types/memory";

interface YearMosaicProps {
  month: MonthConfig;
  registerTimeline?: (build: () => gsap.core.Timeline) => void;
}

function getInitialScaleForWidth(width: number): number {
  if (width >= 1024) return 1.22; // ~91.5vw -> scales down to 75vw
  if (width >= 640) return 1.12; // ~95vw -> scales down to 85vw
  return 1.04; // gentle on mobile to prevent horizontal overflow
}

export default function YearMosaic({
  month,
  registerTimeline,
}: YearMosaicProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const activeMonth = useAppStore((s) => s.activeMonth);
  const isPageActive = activeMonth === month.id;
  const [hasRevealed, setHasRevealed] = useState(false);

  // Stage 1: Initial reveal at ~50% visibility (play-once, never hides again)
  useEffect(() => {
    if (reducedMotion || hasRevealed || !isPageActive) return;
    const section = sectionRef.current;
    if (!section) return;

    const checkVisibility = (entry?: IntersectionObserverEntry) => {
      const rect = entry?.boundingClientRect ?? section.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const visiblePx = Math.min(rect.bottom, vh) - Math.max(rect.top, 0);
      const containerRatio = rect.height > 0 ? visiblePx / rect.height : 0;
      const viewportRatio = vh > 0 ? visiblePx / vh : 0;

      if (visiblePx > 0 && (containerRatio >= 0.5 || viewportRatio >= 0.5)) {
        setHasRevealed(true);
        return true;
      }
      return false;
    };

    if (checkVisibility()) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0] && checkVisibility(entries[0])) {
          observer.disconnect();
        }
      },
      { threshold: [0, 0.15, 0.3, 0.5, 0.75] }
    );
    observer.observe(section);

    return () => {
      observer.disconnect();
    };
  }, [reducedMotion, hasRevealed, isPageActive]);

  // Stage 2: Scroll-driven scale down from large initial presentation to 75vw
  useGSAP(
    () => {
      const grid = gridRef.current;
      if (!grid) return;

      if (reducedMotion) {
        gsap.set(grid, { scale: 1, opacity: 1, clearProps: "transform" });
        return;
      }

      const initialScale = getInitialScaleForWidth(window.innerWidth);

      if (registerTimeline) {
        registerTimeline(() => {
          const tl = gsap.timeline();
          tl.fromTo(
            grid,
            { scale: initialScale, transformOrigin: "50% 0%" },
            { scale: 1, ease: "none", duration: 1 },
            0
          );
          return tl;
        });
        return;
      }

      const mm = gsap.matchMedia();
      mm.add(
        {
          isDesktop: "(min-width: 1024px)",
          isTablet: "(min-width: 640px) and (max-width: 1023px)",
          isMobile: "(max-width: 639px)",
        },
        (context) => {
          const { isDesktop, isTablet } = context.conditions ?? {};
          const startScale = isDesktop ? 1.22 : isTablet ? 1.12 : 1.04;

          gsap.fromTo(
            grid,
            { scale: startScale, transformOrigin: "50% 0%" },
            {
              scale: 1,
              ease: "none",
              scrollTrigger: {
                trigger: sectionRef.current,
                start: "top top",
                end: "+=700",
                scrub: 0.6,
                invalidateOnRefresh: true,
              },
            }
          );
        }
      );

      return () => {
        mm.revert();
      };
    },
    { scope: sectionRef, dependencies: [reducedMotion, registerTimeline] }
  );

  const isVisible = reducedMotion || hasRevealed;

  return (
    <section
      ref={sectionRef}
      className="relative flex min-h-[100dvh] w-full flex-col justify-start overflow-x-clip pt-28 pb-16 md:pt-24"
    >
      <div className="mx-auto w-full max-w-[92vw] sm:max-w-[85vw] lg:max-w-[75vw]">
        <header className="relative z-20 max-w-2xl">
          <h1 className="font-display text-[40px] font-semibold leading-[1.05] text-ink md:text-[64px]">
            {month.title}
          </h1>
          <p className="mt-3 max-w-xl font-sans text-sm leading-relaxed text-slate md:text-base">
            {month.story}
          </p>
        </header>

        <BentoGridTemplate
          gridRef={gridRef}
          photos={month.photos}
          highlightFeatured
          aspectRatio="7:5"
          spacing="comfortable"
          maxWidthClassName="max-w-full"
          className={`relative z-10 mt-8 origin-top transition-opacity duration-500 ease-out ${
            isVisible ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>
    </section>
  );
}
