"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { PHOTO_CARD_ASPECT } from "@/lib/photoAspect";
import type { MonthConfig } from "@/types/memory";

interface StackedCardsProps {
  month: MonthConfig;
  angled?: boolean;
  registerTimeline?: (build: () => gsap.core.Timeline) => void;
}

export default function StackedCards({
  month,
  angled = false,
  registerTimeline,
}: StackedCardsProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const cards = month.photos;

  if (!cards || cards.length === 0) {
    return (
      <section className="w-full">
        <div className="rounded-lg bg-mist/50 p-8 text-center text-slate">
          Belum ada foto untuk bulan ini.
        </div>
      </section>
    );
  }

  useGSAP(
    () => {
      if (reducedMotion) return;
      const container = containerRef.current;
      if (!container) return;

      if (registerTimeline) {
        const cardEls = gsap.utils.toArray<HTMLElement>(
          ".stack-card-deck-item",
          container
        );
        if (cardEls.length <= 1) return;

        registerTimeline(() => {
          const tl = gsap.timeline();
          gsap.set(cardEls[0], { yPercent: 0, opacity: 1, scale: 1 });

          cardEls.forEach((card, index) => {
            if (index === 0) return;
            const stepStart = (index - 1) / Math.max(1, cardEls.length - 1);
            const stepDur = 1 / Math.max(1, cardEls.length - 1);
            const moveDur = stepDur * 0.72;

            tl.fromTo(
              card,
              { yPercent: 110, opacity: 0, scale: 1 },
              {
                yPercent: 0,
                opacity: 1,
                scale: 1,
                duration: moveDur,
                ease: "power2.out",
              },
              stepStart
            );

            for (let prev = 0; prev < index; prev++) {
              const prevDepth = index - 1 - prev;
              const nextDepth = index - prev;
              const fromScale = Math.max(0.84, 1 - prevDepth * 0.04);
              const toScale = Math.max(0.84, 1 - nextDepth * 0.04);
              tl.fromTo(
                cardEls[prev],
                { scale: fromScale },
                {
                  scale: toScale,
                  duration: moveDur,
                  ease: "none",
                },
                stepStart
              );
            }
          });
          return tl;
        });
        return;
      }

      // Standalone fallback (/bulan/3 and /bulan/9)
      const standaloneCards = gsap.utils.toArray<HTMLElement>(
        ".stack-card-inner",
        container
      );
      if (standaloneCards.length <= 1) return;

      standaloneCards.forEach((card, index) => {
        if (index === standaloneCards.length - 1) return;
        const targetScale = Math.max(
          0.84,
          1 - (standaloneCards.length - 1 - index) * 0.04
        );
        gsap.fromTo(
          card,
          { scale: 1 },
          {
            scale: targetScale,
            ease: "none",
            scrollTrigger: {
              trigger: card,
              start: "top 20%",
              end: "bottom top",
              scrub: 0.6,
              invalidateOnRefresh: true,
            },
          }
        );
      });
    },
    { scope: containerRef, dependencies: [reducedMotion, registerTimeline] }
  );

  return (
    <section
      ref={containerRef}
      className="flex h-full min-h-[100dvh] w-full flex-col justify-center overflow-hidden px-6 pt-[120px] pb-12 md:px-12 md:pt-[96px]"
    >
      <div className="mx-auto w-full max-w-3xl">
        <p className="font-sans text-xs font-semibold uppercase tracking-widest text-slate">
          {String(month.id).padStart(2, "0")} · {month.name} 2026
        </p>
        <h1 className="mt-2 font-display text-[40px] font-semibold leading-[1.05] text-ink md:text-[64px]">
          {month.title}
        </h1>
        <p className="mt-2 max-w-xl font-sans text-sm leading-relaxed text-slate md:text-base">
          {month.story}
        </p>

        {registerTimeline && !reducedMotion ? (
          <div className="relative mt-6 h-[420px] w-full md:h-[480px]">
            {cards.map((photo, index) => {
              const tiltClass = angled
                ? index % 2 === 0
                  ? "-rotate-1"
                  : "rotate-1"
                : "";
              return (
                <article
                  key={photo.id}
                  className="stack-card-deck-item absolute inset-x-0 origin-top"
                  style={{
                    top: `${Math.min(index, 6) * 8}px`,
                    zIndex: index + 1,
                  }}
                >
                  <div
                    className={`rounded-[16px] border border-ink/10 bg-paper p-4 shadow-md md:p-5 ${tiltClass}`}
                  >
                    <div
                      className={`mx-auto w-full max-w-[490px] overflow-hidden rounded-[12px] ${PHOTO_CARD_ASPECT.primary}`}
                    >
                      <Image
                        src={photo.src}
                        alt={photo.alt}
                        width={photo.width}
                        height={photo.height}
                        sizes="(max-width: 767px) calc(100vw - 80px), 490px"
                        style={{
                          objectPosition: photo.focalPoint ?? "50% 35%",
                        }}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="mt-3 flex flex-col gap-1 md:flex-row md:items-baseline md:justify-between">
                      <p className="font-sans text-sm font-medium leading-relaxed text-ink md:text-base">
                        &ldquo;{photo.caption}&rdquo;
                      </p>
                      {photo.date && (
                        <span className="shrink-0 font-sans text-xs text-slate">
                          {photo.date}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-8 flex flex-col gap-6">
            {cards.map((photo, index) => {
              const tiltClass = angled
                ? index % 2 === 0
                  ? "-rotate-1"
                  : "rotate-1"
                : "";
              return (
                <article key={photo.id}>
                  <div
                    className={`stack-card-inner origin-top rounded-[16px] border border-ink/10 bg-paper p-4 shadow-md md:p-6 ${tiltClass}`}
                  >
                    <div
                      className={`mx-auto w-full max-w-[520px] overflow-hidden rounded-[12px] ${PHOTO_CARD_ASPECT.primary}`}
                    >
                      <Image
                        src={photo.src}
                        alt={photo.alt}
                        width={photo.width}
                        height={photo.height}
                        sizes="(max-width: 767px) calc(100vw - 80px), 520px"
                        style={{
                          objectPosition: photo.focalPoint ?? "50% 35%",
                        }}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="mt-4 flex flex-col gap-1 md:flex-row md:items-baseline md:justify-between">
                      <p className="font-sans text-base font-medium leading-relaxed text-ink">
                        &ldquo;{photo.caption}&rdquo;
                      </p>
                      {photo.date && (
                        <span className="shrink-0 font-sans text-xs text-slate">
                          {photo.date}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
