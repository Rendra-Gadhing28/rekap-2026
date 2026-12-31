"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap, useGSAP } from "@/lib/gsap";
import { Draggable } from "gsap/Draggable";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useAppStore } from "@/store/useAppStore";
import { PHOTO_CARD_ASPECT } from "@/lib/photoAspect";
import type { MonthConfig } from "@/types/memory";

if (typeof window !== "undefined") {
  gsap.registerPlugin(Draggable);
}

interface MemoryTableProps {
  month: MonthConfig;
  textured?: boolean;
  registerTimeline?: (build: () => gsap.core.Timeline) => void;
}

const COLUMN_SLOTS = [
  { leftPercent: 4, yOffsetPx: 24, rotate: -4 },
  { leftPercent: 36, yOffsetPx: 8, rotate: 3 },
  { leftPercent: 66, yOffsetPx: 28, rotate: -3 },
];

const ROW_STRIDE_PX = 320;
const POLAROID_HEIGHT_PX = 264;
const ROWS_PER_BATCH = 3;
const CARDS_PER_ROW = 3;
const CARDS_PER_BATCH = ROWS_PER_BATCH * CARDS_PER_ROW;

export default function MemoryTable({
  month,
  textured = false,
}: MemoryTableProps) {
  const tableRef = useRef<HTMLDivElement>(null);
  const playedBatchesRef = useRef<Set<number>>(new Set());
  const reducedMotion = useReducedMotion();
  const isPageActive = useAppStore((s) => s.activeMonth === month.id);
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const cards = month.photos;

  const rowCount = Math.max(1, Math.ceil(cards.length / CARDS_PER_ROW));
  const tableHeightPx = Math.max(680, rowCount * ROW_STRIDE_PX + 64);
  const batchCount = Math.max(1, Math.ceil(cards.length / CARDS_PER_BATCH));

  const toggleFlip = (id: string) => {
    setFlippedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  useGSAP(
    () => {
      if (reducedMotion) return;
      const bounds = tableRef.current;
      if (!bounds) return;

      const targets = gsap.utils.toArray<HTMLElement>(
        ".polaroid-draggable",
        bounds
      );
      const instances = Draggable.create(targets, {
        bounds,
        inertia: false,
        edgeResistance: 0.65,
        onClick: function () {
          const id = (this.target as HTMLElement).dataset.photoId;
          if (id) toggleFlip(id);
        },
      });

      const placementCards = gsap.utils.toArray<HTMLElement>(
        ".polaroid-placement",
        bounds
      );

      // Prepare initial upper-right resting offsets only for batches not yet played
      placementCards.forEach((card, index) => {
        const batchIndex = Math.floor(index / CARDS_PER_BATCH);
        if (playedBatchesRef.current.has(batchIndex)) return;

        const fromX = 140 + (index % 3) * 28;
        const fromY = -(110 + (Math.floor(index / 3) % ROWS_PER_BATCH) * 24);
        const fromRot = (index % 2 === 0 ? 1 : -1) * (4 + (index % 3) * 1.5);
        gsap.set(card, {
          x: fromX,
          y: fromY,
          rotation: fromRot,
          scale: 1.03,
          opacity: 0,
        });
      });

      return () => {
        gsap.killTweensOf(placementCards);
        instances.forEach((inst) => inst.kill());
      };
    },
    { scope: tableRef, dependencies: [reducedMotion] }
  );

  useEffect(() => {
    if (reducedMotion || !isPageActive) return;
    const bounds = tableRef.current;
    if (!bounds) return;

    const placementCards = gsap.utils.toArray<HTMLElement>(
      ".polaroid-placement",
      bounds
    );
    if (placementCards.length === 0) return;

    const playBatch = (batchIndex: number) => {
      if (playedBatchesRef.current.has(batchIndex)) return;
      playedBatchesRef.current.add(batchIndex);

      const start = batchIndex * CARDS_PER_BATCH;
      const end = Math.min(placementCards.length, start + CARDS_PER_BATCH);
      for (let i = start; i < end; i++) {
        const card = placementCards[i];
        const localIdx = i - start;
        gsap.to(card, {
          x: 0,
          y: 0,
          rotation: 0,
          scale: 1,
          opacity: 1,
          duration: 0.52,
          delay: localIdx * 0.075,
          ease: "power3.out",
          overwrite: "auto",
        });
      }
    };

    const observers: IntersectionObserver[] = [];
    let rafId = 0;

    const checkAllVisibleBatches = () => {
      const vh = window.innerHeight || 900;

      // Initial batch (first 3 rows): trigger when ~50% of gallery container or viewport is visible
      if (!playedBatchesRef.current.has(0)) {
        const rect = bounds.getBoundingClientRect();
        const visiblePx = Math.min(rect.bottom, vh) - Math.max(rect.top, 0);
        const containerRatio = rect.height > 0 ? visiblePx / rect.height : 0;
        const viewportRatio = vh > 0 ? visiblePx / vh : 0;

        if (
          visiblePx > 0 &&
          (containerRatio >= 0.5 || viewportRatio >= 0.5)
        ) {
          playBatch(0);
        }
      }

      // Subsequent 3-row batches: play once when batch area approaches the viewport
      for (let batchIndex = 1; batchIndex < batchCount; batchIndex++) {
        if (playedBatchesRef.current.has(batchIndex)) continue;
        const anchorCard = placementCards[batchIndex * CARDS_PER_BATCH];
        if (!anchorCard) continue;
        const rect = anchorCard.getBoundingClientRect();
        if (rect.top <= vh + 180 && rect.bottom >= -180) {
          playBatch(batchIndex);
        }
      }
    };

    // Initial check + post-flip/scrub settle checks (PageDeck scrub is 0.6s) + guaranteed fallback
    checkAllVisibleBatches();
    const timer1 = window.setTimeout(checkAllVisibleBatches, 180);
    const timer2 = window.setTimeout(checkAllVisibleBatches, 450);
    const fallbackTimer = window.setTimeout(() => {
      if (!playedBatchesRef.current.has(0)) {
        playBatch(0);
      }
      checkAllVisibleBatches();
    }, 750);

    const onScroll = () => {
      if (playedBatchesRef.current.size >= batchCount) return;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(checkAllVisibleBatches);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    if (!playedBatchesRef.current.has(0)) {
      const initialObserver = new IntersectionObserver(
        () => {
          checkAllVisibleBatches();
          if (playedBatchesRef.current.has(0)) {
            initialObserver.disconnect();
          }
        },
        { threshold: [0, 0.15, 0.3, 0.5, 0.75] }
      );
      initialObserver.observe(bounds);
      observers.push(initialObserver);
    }

    for (let batchIndex = 1; batchIndex < batchCount; batchIndex++) {
      if (playedBatchesRef.current.has(batchIndex)) continue;
      const anchorCard = placementCards[batchIndex * CARDS_PER_BATCH];
      if (!anchorCard) continue;

      const batchObserver = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            playBatch(batchIndex);
            batchObserver.disconnect();
          }
        },
        { rootMargin: "0px 0px 180px 0px", threshold: 0.05 }
      );
      batchObserver.observe(anchorCard);
      observers.push(batchObserver);
    }

    return () => {
      window.clearTimeout(timer1);
      window.clearTimeout(timer2);
      window.clearTimeout(fallbackTimer);
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      observers.forEach((obs) => obs.disconnect());
    };
  }, [reducedMotion, isPageActive, batchCount]);

  const fabricStyle = textured
    ? {
        backgroundImage:
          "repeating-linear-gradient(45deg, rgba(31,32,35,0.03) 0px, rgba(31,32,35,0.03) 1px, transparent 1px, transparent 8px), repeating-linear-gradient(-45deg, rgba(31,32,35,0.03) 0px, rgba(31,32,35,0.03) 1px, transparent 1px, transparent 8px)",
      }
    : undefined;

  return (
    <section
      className="min-h-screen w-full px-4 pt-[192px] pb-24 sm:px-6 md:px-8 md:pt-[96px] lg:px-10"
      style={fabricStyle}
    >
      <div className="mx-auto w-full max-w-[1640px]">
        <p className="font-sans text-xs font-semibold uppercase tracking-widest text-slate">
          {String(month.id).padStart(2, "0")} · {month.name} 2026
        </p>
        <h1 className="mt-3 font-display text-[48px] font-semibold leading-[1.05] text-ink md:text-[72px]">
          {month.title}
        </h1>
        <p className="mt-3 max-w-2xl font-sans text-base leading-relaxed text-slate">
          {month.story}
        </p>

        {/* Desktop & Tablet: wide freeform draggable & flippable table */}
        <div
          ref={tableRef}
          className="relative mt-8 hidden w-full rounded-[16px] border border-ink/10 bg-white/30 md:block"
          style={{ height: `${tableHeightPx}px` }}
        >
          {cards.map((photo, index) => {
            const col = index % 3;
            const row = Math.floor(index / 3);
            const slot = COLUMN_SLOTS[col];
            const topPx = row * ROW_STRIDE_PX + (row % 2 === 1 ? slot.yOffsetPx + 8 : slot.yOffsetPx);
            const rotateDeg = row % 2 === 1 ? -slot.rotate : slot.rotate;
            const isFlipped = Boolean(flippedIds[photo.id]);

            return (
              <button
                key={photo.id}
                type="button"
                data-photo-id={photo.id}
                aria-pressed={isFlipped}
                aria-label={`Polaroid ${index + 1}, ketuk untuk membalik`}
                onClick={() => {
                  if (reducedMotion) toggleFlip(photo.id);
                }}
                className="polaroid-draggable absolute w-[192px] cursor-grab text-left active:cursor-grabbing lg:w-[232px] xl:w-[256px]"
                style={{
                  left: `${slot.leftPercent}%`,
                  top: `${topPx}px`,
                  transform: `rotate(${rotateDeg}deg)`,
                  perspective: "1000px",
                }}
              >
                <div className="polaroid-placement w-full">
                  <div
                    className="relative w-full transition-transform duration-500"
                    style={{
                      height: `${POLAROID_HEIGHT_PX}px`,
                      transformStyle: "preserve-3d",
                      transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
                    }}
                  >
                  <div
                    className="absolute inset-0 flex flex-col rounded-[8px] bg-white p-3 shadow-md"
                    style={{ backfaceVisibility: "hidden" }}
                  >
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      width={photo.width}
                      height={photo.height}
                      sizes="(min-width: 1280px) 232px, (min-width: 1024px) 208px, 168px"
                      className={`${PHOTO_CARD_ASPECT.polaroid} h-auto w-full rounded-[4px] object-cover`}
                    />
                    <span className="mt-3 font-sans text-xs text-slate">
                      {photo.date}
                    </span>
                  </div>

                  <div
                    className="absolute inset-0 flex flex-col justify-between rounded-[8px] bg-paper p-4 text-ink shadow-md"
                    style={{
                      backfaceVisibility: "hidden",
                      transform: "rotateY(180deg)",
                    }}
                  >
                    <p className="font-sans text-sm leading-relaxed">
                      {photo.note}
                    </p>
                    <span className="font-sans text-xs text-slate">
                      Ketuk untuk balik
                    </span>
                  </div>
                </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Mobile: sequential tap-to-flip stack (no drag interference with scroll) */}
        <div className="mt-8 flex flex-col gap-6 md:hidden">
          {cards.map((photo, index) => {
            const isFlipped = Boolean(flippedIds[photo.id]);
            return (
              <button
                key={photo.id}
                type="button"
                aria-pressed={isFlipped}
                aria-label={`Polaroid ${index + 1}, ketuk untuk membalik`}
                onClick={() => toggleFlip(photo.id)}
                className="w-full text-left"
                style={{ perspective: "1000px" }}
              >
                <div
                  className="relative h-[300px] w-full transition-transform duration-500"
                  style={{
                    transformStyle: "preserve-3d",
                    transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
                  }}
                >
                  <div
                    className="absolute inset-0 flex flex-col rounded-[12px] bg-white p-3 shadow-md"
                    style={{ backfaceVisibility: "hidden" }}
                  >
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      width={photo.width}
                      height={photo.height}
                      sizes="(max-width: 639px) calc(100vw - 56px), calc(100vw - 72px)"
                      className={`${PHOTO_CARD_ASPECT.polaroid} h-auto w-full rounded-[8px] object-cover`}
                    />
                    <span className="mt-3 font-sans text-xs text-slate">
                      {photo.date} · Ketuk untuk lihat catatan
                    </span>
                  </div>

                  <div
                    className="absolute inset-0 flex flex-col justify-between rounded-[12px] bg-paper p-5 text-ink shadow-md"
                    style={{
                      backfaceVisibility: "hidden",
                      transform: "rotateY(180deg)",
                    }}
                  >
                    <p className="font-sans text-base leading-relaxed">
                      {photo.note}
                    </p>
                    <span className="font-sans text-xs text-slate">
                      Ketuk untuk kembali ke foto
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
