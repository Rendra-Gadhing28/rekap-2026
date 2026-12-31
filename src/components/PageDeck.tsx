"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useAppStore } from "@/store/useAppStore";
import { usePageTransition } from "@/components/PageTransitionContext";
import { useLenis } from "@/components/LenisProvider";
import { ENDING_PAGE, MONTHS } from "@/data/months";
import type { DeckPageConfig, MonthId } from "@/types/memory";
import {
  buildDynamicDeckSegments,
  computeContentGateStatus,
} from "@/lib/contentGate";
import {
  detectBoundaryOvershoot,
  resolveScrollPosition,
} from "@/lib/scrollBoundary";
import {
  createVerticalCardFlipTimeline,
  getResponsivePerspective,
  initVerticalCardStack,
} from "@/lib/pageFlip";
import PageCard from "@/components/PageCard";
import MemoryWheel from "@/components/MemoryWheel";
import ParallaxPhotostrip from "@/components/templates/ParallaxPhotostrip";
import StackedCards from "@/components/templates/StackedCards";
import MemoryTable from "@/components/templates/MemoryTable";
import FilmRoll from "@/components/templates/FilmRoll";
import YearMosaic from "@/components/templates/YearMosaic";
import DecemberEnding from "@/components/templates/DecemberEnding";

const DECK_PAGES: DeckPageConfig[] = [...MONTHS, ENDING_PAGE];

interface MountedSubTimeline {
  tl: gsap.core.Timeline;
  startNorm: number;
  durationNorm: number;
}

function getSubTimelineWindow(
  seg: ReturnType<typeof buildDynamicDeckSegments>[number],
  totalDistance: number
): { startNorm: number; durationNorm: number } {
  const startNorm = seg.startPx / totalDistance;
  const internalNorm = seg.internalPx / totalDistance;
  const overflowRatio = seg.overflowY > 0 ? seg.overflowY / seg.internalPx : 0;
  const overflowNorm = internalNorm * overflowRatio;
  const interactionNorm = internalNorm - overflowNorm;
  const startAtBeginning =
    seg.month.template === "parallax" || seg.month.template === "table";

  return {
    startNorm: startAtBeginning ? startNorm : startNorm + overflowNorm,
    durationNorm: startAtBeginning ? internalNorm : interactionNorm,
  };
}

export default function PageDeck({
  initialMonthId = 1,
}: {
  initialMonthId?: number;
}) {
  const deckRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const timelineBuildersRef = useRef<
    Record<string, () => gsap.core.Timeline>
  >({});
  const mountedTimelinesRef = useRef<Record<string, MountedSubTimeline>>({});
  const masterRef = useRef<gsap.core.Timeline | null>(null);

  const reducedMotion = useReducedMotion();
  const { lenis } = useLenis();
  const setActiveMonth = useAppStore((s) => s.setActiveMonth);
  const setActiveDeckId = useAppStore((s) => s.setActiveDeckId);
  const setContentGateStatus = useAppStore((s) => s.setContentGateStatus);
  const setIsTransitioning = useAppStore((s) => s.setIsTransitioning);
  const setIsPendantLight = useAppStore((s) => s.setIsPendantLight);
  const { registerMonthScrollTarget } = usePageTransition();

  const [activePageIndex, setActivePageIndex] = useState<number>(() =>
    Math.min(DECK_PAGES.length - 1, Math.max(0, initialMonthId - 1))
  );

  const lastScrollPxRef = useRef<number>(0);
  const cooldownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const preservedPositionRef = useRef<{
    pageId: string;
    ratio: number;
  } | null>(null);

  const [overflowMap, setOverflowMap] = useState<Record<string, number>>({});
  const [viewportWidth, setViewportWidth] = useState<number>(1280);

  const measureCards = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const nextWidth = window.innerWidth;
    const measuredMap: Record<string, number> = {};

    cardRefs.current.forEach((card, index) => {
      const page = DECK_PAGES[index];
      const contentEl = card?.querySelector<HTMLElement>("[data-card-content]");
      const frameEl = contentEl?.parentElement;
      if (!page || !contentEl || !frameEl) return;
      if (contentEl.childElementCount === 0) return;

      const frameHeight =
        frameEl.clientHeight || stage.clientHeight || window.innerHeight;
      const contentHeight = contentEl.scrollHeight;
      measuredMap[String(page.id)] = Math.max(
        0,
        Math.ceil(contentHeight - frameHeight)
      );
    });

    setViewportWidth((prev) => (prev === nextWidth ? prev : nextWidth));
    setOverflowMap((prev) => {
      const changed = Object.entries(measuredMap).some(
        ([id, val]) => Math.abs((prev[id] ?? 0) - val) > 4
      );
      return changed ? { ...prev, ...measuredMap } : prev;
    });
  }, []);

  useEffect(() => {
    if (reducedMotion) return;

    let rafId = requestAnimationFrame(measureCards);
    const scheduleMeasure = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(measureCards);
    };

    const observer = new ResizeObserver(scheduleMeasure);

    if (stageRef.current) {
      observer.observe(stageRef.current);
    }
    cardRefs.current.forEach((card) => {
      const contentEl = card?.querySelector<HTMLElement>("[data-card-content]");
      if (contentEl) observer.observe(contentEl);
    });

    const deckEl = deckRef.current;
    if (deckEl) {
      deckEl.addEventListener("load", scheduleMeasure, true);
    }

    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(scheduleMeasure);
    }

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      if (deckEl) {
        deckEl.removeEventListener("load", scheduleMeasure, true);
      }
    };
  }, [reducedMotion, measureCards]);

  const segments = useMemo(
    () => buildDynamicDeckSegments(DECK_PAGES, overflowMap, viewportWidth),
    [overflowMap, viewportWidth]
  );

  const totalDistance = segments[segments.length - 1]?.endPx ?? 0;
  const segmentsRef = useRef(segments);
  const totalDistanceRef = useRef(totalDistance);
  useEffect(() => {
    segmentsRef.current = segments;
    totalDistanceRef.current = totalDistance;
  }, [segments, totalDistance]);

  // Preserve relative scroll position inside active page when dynamic heights recalculate
  useEffect(() => {
    const saved = preservedPositionRef.current;
    if (!saved || totalDistance <= 0) return;

    const seg = segments.find((s) => String(s.month.id) === saved.pageId);
    if (seg) {
      const span = Math.max(1, seg.endPx - seg.startPx);
      const targetY = Math.round(seg.startPx + saved.ratio * span);
      preservedPositionRef.current = null;
      if (Math.abs(window.scrollY - targetY) > 4) {
        if (lenis) {
          lenis.scrollTo(targetY, { immediate: true });
        } else {
          window.scrollTo(0, targetY);
        }
      }
    }
  }, [segments, totalDistance, lenis]);

  useEffect(() => {
    if (reducedMotion || totalDistance <= 0) return;
    const currentPx = window.scrollY;
    const resolved = resolveScrollPosition(segments, currentPx);
    if (resolved) {
      const span = Math.max(
        1,
        resolved.segment.endPx - resolved.segment.startPx
      );
      preservedPositionRef.current = {
        pageId: String(resolved.segment.month.id),
        ratio: Math.min(
          1,
          Math.max(0, (currentPx - resolved.segment.startPx) / span)
        ),
      };
    }
  }, [overflowMap, viewportWidth, reducedMotion, segments, totalDistance]);

  const registerTimelineForPage = useCallback(
    (pageId: string) => (build: () => gsap.core.Timeline) => {
      timelineBuildersRef.current[pageId] = build;

      const master = masterRef.current;
      const totalDist = totalDistanceRef.current;
      if (!master || totalDist <= 0) return;

      const seg = segmentsRef.current.find(
        (s) => String(s.month.id) === pageId
      );
      if (!seg) return;

      mountedTimelinesRef.current[pageId]?.tl.kill();
      const { startNorm, durationNorm } = getSubTimelineWindow(seg, totalDist);
      if (durationNorm <= 0) return;

      const subTl = build();
      subTl.pause();
      const progress = master.progress();
      const localP = Math.min(
        1,
        Math.max(0, (progress - startNorm) / durationNorm)
      );
      subTl.progress(localP);
      mountedTimelinesRef.current[pageId] = {
        tl: subTl,
        startNorm,
        durationNorm,
      };
    },
    []
  );

  // Dispose sub-timelines for pages outside the active ±1 window
  useEffect(() => {
    const nearIds = new Set<string>();
    for (
      let i = Math.max(0, activePageIndex - 1);
      i <= Math.min(DECK_PAGES.length - 1, activePageIndex + 1);
      i++
    ) {
      nearIds.add(String(DECK_PAGES[i].id));
    }
    Object.keys(mountedTimelinesRef.current).forEach((pageId) => {
      if (!nearIds.has(pageId)) {
        mountedTimelinesRef.current[pageId].tl.kill();
        delete mountedTimelinesRef.current[pageId];
        delete timelineBuildersRef.current[pageId];
      }
    });
  }, [activePageIndex]);

  // Register scroll positions for Navbar jump-scroll
  useEffect(() => {
    segments.forEach((seg) => {
      if (seg.month.id !== "ending") {
        registerMonthScrollTarget(seg.month.id as number, seg.startPx);
      }
    });
  }, [segments, registerMonthScrollTarget]);

      // Support deep-link ?bulan=N
  useEffect(() => {
    if (initialMonthId > 1 && initialMonthId <= 12) {
      const seg = segments.find(
        (s) => (s.month.id as number) === initialMonthId
      );
      if (seg) {
        setActiveMonth(initialMonthId);
        requestAnimationFrame(() => {
          window.scrollTo(0, seg.startPx);
        });
      }
    }
  }, [initialMonthId, segments, setActiveMonth]);

  useGSAP(
    () => {
      if (reducedMotion || totalDistance <= 0) {
        setIsPendantLight(false);
        setContentGateStatus("content-complete");
        return;
      }

      const deck = deckRef.current;
      if (!deck) return;

      // Reset inner content scroll positions and vertical stack resting state
      cardRefs.current.forEach((card) => {
        const contentEl = card?.querySelector<HTMLElement>("[data-card-content]");
        if (contentEl) {
          gsap.set(contentEl, { y: 0 });
        }
      });
      initVerticalCardStack(cardRefs.current, viewportWidth);

      const syncMountedSubTimelines = (progress: number) => {
        Object.values(mountedTimelinesRef.current).forEach(
          ({ tl, startNorm, durationNorm }) => {
            if (durationNorm <= 0) return;
            const localP = Math.min(
              1,
              Math.max(0, (progress - startNorm) / durationNorm)
            );
            tl.progress(localP);
          }
        );
      };

      const master = gsap.timeline({
        onUpdate: () => {
          syncMountedSubTimelines(master.progress());
        },
        scrollTrigger: {
          trigger: deck,
          start: "top top",
          end: `+=${totalDistance}`,
          scrub: 0.6,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const currentPx = self.progress * totalDistance;

            const isJumping = useAppStore.getState().isProgrammaticJump;
            const clampedOvershoot = isJumping
              ? null
              : detectBoundaryOvershoot(
                  segments,
                  lastScrollPxRef.current,
                  currentPx
                );
            if (clampedOvershoot !== null) {
              lastScrollPxRef.current = clampedOvershoot;
              if (lenis) {
                lenis.stop();
                lenis.scrollTo(clampedOvershoot, { immediate: true });
                if (cooldownTimerRef.current) {
                  clearTimeout(cooldownTimerRef.current);
                }
                cooldownTimerRef.current = setTimeout(() => {
                  lenis.start();
                }, 160);
              } else {
                window.scrollTo(0, clampedOvershoot);
              }
              return;
            }
            lastScrollPxRef.current = currentPx;

            const resolved = resolveScrollPosition(segments, currentPx);
            if (!resolved) return;

            const {
              segment: currentSeg,
              localPx,
              isInFlipPhase,
            } = resolved;
            let desiredLight = false;
            if (currentSeg.month.template === "wheel") {
              const localProgress =
                localPx / Math.max(1, currentSeg.internalPx);
              const lightThreshold =
                currentSeg.month.id === 1 ? 0.5 : 0.18;
              desiredLight =
                localProgress >= lightThreshold && localProgress <= 1.05;
            }

            const nextIndex = DECK_PAGES.findIndex(
              (p) => p.id === currentSeg.month.id
            );
            if (nextIndex !== -1) {
              setActivePageIndex((prev) =>
                prev === nextIndex ? prev : nextIndex
              );
            }

            const st = useAppStore.getState();
            const gateStatus = computeContentGateStatus(
              localPx,
              currentSeg.internalPx,
              currentSeg.month.id === "ending"
            );
            const nextDeckId =
              currentSeg.month.id === "ending"
                ? "ending"
                : (currentSeg.month.id as MonthId);
            if (st.activeDeckId !== nextDeckId) {
              setActiveDeckId(nextDeckId);
            }
            if (st.isTransitioning !== isInFlipPhase) setIsTransitioning(isInFlipPhase);
            if (st.contentGateStatus !== gateStatus) setContentGateStatus(gateStatus);
            if (st.isPendantLight !== desiredLight) setIsPendantLight(desiredLight);
          },
        },
      });
      masterRef.current = master;

      // Rebuild mounted sub-timelines against the fresh master
      Object.values(mountedTimelinesRef.current).forEach(({ tl }) => tl.kill());
      mountedTimelinesRef.current = {};

      segments.forEach((seg, index) => {
        const startNorm = seg.startPx / totalDistance;
        const internalNorm = seg.internalPx / totalDistance;
        const flipStartNorm = seg.flipStartPx / totalDistance;
        const flipNorm = seg.flipPx / totalDistance;

        const currentCard = cardRefs.current[index];
        const nextCard = cardRefs.current[index + 1];
        const contentEl = currentCard?.querySelector<HTMLElement>(
          "[data-card-content]"
        );

        // Phase A: internal reading scroll (overflowY) + template animation
        const overflowRatio =
          seg.overflowY > 0 ? seg.overflowY / seg.internalPx : 0;
        const overflowNorm = internalNorm * overflowRatio;

        if (contentEl && seg.overflowY > 0 && overflowNorm > 0) {
          master.fromTo(
            contentEl,
            { y: 0 },
            { y: -seg.overflowY, ease: "none", duration: overflowNorm },
            startNorm
          );
        }

        const pageId = String(seg.month.id);
        const buildTimeline = timelineBuildersRef.current[pageId];
        if (buildTimeline) {
          const { startNorm: subStartNorm, durationNorm: subDurationNorm } =
            getSubTimelineWindow(seg, totalDistance);
          if (subDurationNorm > 0) {
            const subTl = buildTimeline();
            subTl.pause();
            mountedTimelinesRef.current[pageId] = {
              tl: subTl,
              startNorm: subStartNorm,
              durationNorm: subDurationNorm,
            };
          }
        }

        // Phase B: flip AFTER internal reading & template animation finish
        if (currentCard && nextCard && flipNorm > 0) {
          const outgoingShade = currentCard.querySelector<HTMLElement>(
            "[data-card-shade]"
          );
          const flipTl = createVerticalCardFlipTimeline({
            incomingCard: nextCard,
            outgoingCard: currentCard,
            outgoingShade,
          });
          flipTl.duration(flipNorm);
          master.add(flipTl, flipStartNorm);
        }
      });

      ScrollTrigger.refresh();
      syncMountedSubTimelines(master.progress());

      return () => {
        masterRef.current = null;
        Object.values(mountedTimelinesRef.current).forEach(({ tl }) =>
          tl.kill()
        );
        mountedTimelinesRef.current = {};
        if (cooldownTimerRef.current) {
          clearTimeout(cooldownTimerRef.current);
          cooldownTimerRef.current = null;
        }
        setIsTransitioning(false);
        setIsPendantLight(false);
      };
    },
    {
      scope: deckRef,
      dependencies: [reducedMotion, segments, totalDistance, lenis],
      revertOnUpdate: true,
    }
  );

  const renderPageTemplate = (page: DeckPageConfig) => {
    const reg = registerTimelineForPage(String(page.id));
    switch (page.template) {
      case "wheel":
        return (
          <MemoryWheel
            month={page}
            direction={page.direction === "ccw" ? "ccw" : "cw"}
            align={page.align ?? "left"}
            registerTimeline={reg}
          />
        );
      case "parallax":
        return (
          <ParallaxPhotostrip
            month={page}
            rows={page.rows ?? 3}
            registerTimeline={reg}
          />
        );
      case "stack":
        return (
          <StackedCards
            month={page}
            angled={page.angled ?? false}
            registerTimeline={reg}
          />
        );
      case "table":
        return (
          <MemoryTable
            month={page}
            textured={page.textured ?? false}
            registerTimeline={reg}
          />
        );
      case "film":
        return (
          <FilmRoll
            month={page}
            direction={page.direction === "rtl" ? "rtl" : "ltr"}
            registerTimeline={reg}
          />
        );
      case "mosaic":
        return <YearMosaic month={page} registerTimeline={reg} />;
      case "ending":
      default:
        return <DecemberEnding month={page} registerTimeline={reg} />;
    }
  };

  if (reducedMotion) {
    return (
      <div className="flex w-full flex-col gap-8">
        {DECK_PAGES.map((page) => (
          <div
            key={page.id}
            id={page.id === "ending" ? "penutup" : `bulan-${page.id}`}
            style={{ background: page.background }}
          >
            {renderPageTemplate(page)}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      ref={deckRef}
      className="relative w-full"
      style={{ height: `calc(100dvh + ${totalDistance}px)` }}
    >
      <div
        ref={stageRef}
        className="sticky top-0 h-[100dvh] w-full overflow-hidden p-2 sm:p-3 md:p-4"
        style={{ perspective: `${getResponsivePerspective(viewportWidth)}px` }}
      >
        <div role="status" aria-live="polite" className="sr-only">
          {DECK_PAGES[activePageIndex]?.id === "ending"
            ? "Penutup 2026"
            : `${DECK_PAGES[activePageIndex]?.name} 2026`}
        </div>
        <div className="relative h-full w-full">
          {DECK_PAGES.map((page, index) => {
            const isNear = Math.abs(index - activePageIndex) <= 1;
            const isActive = index === activePageIndex;
            return (
              <PageCard
                key={page.id}
                ref={(el) => {
                  cardRefs.current[index] = el;
                }}
                month={page}
                zIndex={index + 1}
                isActive={isActive}
                isNearActive={isNear}
              >
                {isNear ? renderPageTemplate(page) : null}
              </PageCard>
            );
          })}
        </div>
      </div>
    </div>
  );
}
