"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { PHOTO_CARD_ASPECT } from "@/lib/photoAspect";
import type { MonthConfig } from "@/types/memory";

interface ParallaxPhotostripProps {
  month: MonthConfig;
  rows?: number;
  registerTimeline?: (build: () => gsap.core.Timeline) => void;
}

export default function ParallaxPhotostrip({
  month,
  rows = 3,
  registerTimeline,
}: ParallaxPhotostripProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  const rowItems = Array.from({ length: rows }, (_, rowIndex) => {
    const start = rowIndex * 6;
    const slice = month.photos.slice(start, start + 6);
    if (slice.length < 6) {
      return Array.from(
        { length: 6 },
        (__, i) => month.photos[(start + i) % month.photos.length]
      );
    }
    return slice;
  });

  useGSAP(
    () => {
      if (reducedMotion) return;
      const container = containerRef.current;
      if (!container) return;

      const strips = gsap.utils.toArray<HTMLElement>(
        ".photostrip-item",
        container
      );
      if (strips.length === 0) return;

      if (registerTimeline) {
        registerTimeline(() => {
          const tl = gsap.timeline();
          strips.forEach((strip, index) => {
            const direction = index % 2 === 0 ? -1 : 1;
            tl.fromTo(
              strip,
              { y: direction * 22 },
              { y: direction * -22, ease: "none", duration: 1 },
              0
            );
          });
          return tl;
        });
        return;
      }

      // Standalone fallback (/bulan/2 and /bulan/8): pin section so animation starts at progress 0 and completes fully
      const scrollDistance = rows === 3 ? 1200 : 900;
      const standaloneTl = gsap.timeline({
        scrollTrigger: {
          trigger: container,
          start: "top top",
          end: `+=${scrollDistance}`,
          pin: true,
          scrub: 0.6,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      strips.forEach((strip, index) => {
        const direction = index % 2 === 0 ? -1 : 1;
        standaloneTl.fromTo(
          strip,
          { y: direction * 24 },
          { y: direction * -24, ease: "none", duration: 1 },
          0
        );
      });
    },
    { scope: containerRef, dependencies: [reducedMotion, rows, registerTimeline] }
  );

  return (
    <section
      ref={containerRef}
      className="flex min-h-[100dvh] w-full flex-col justify-center px-6 pt-[120px] pb-16 md:px-12 md:pt-[96px]"
    >
      <div className="mx-auto w-full max-w-6xl">
        <p className="font-sans text-xs font-semibold uppercase tracking-widest text-slate">
          {String(month.id).padStart(2, "0")} · {month.name} 2026
        </p>
        <h1 className="mt-2 max-w-2xl font-display text-[40px] font-semibold leading-[1.05] text-ink md:text-[64px]">
          {month.title}
        </h1>
        <p className="mt-2 max-w-xl font-sans text-sm leading-relaxed text-slate md:text-base">
          {month.story}
        </p>

        <div className="mt-6 flex flex-col gap-4 md:gap-6">
          {rowItems.map((strips, rowIndex) => (
            <div
              key={rowIndex}
              className={`flex gap-3 overflow-x-auto py-2 md:grid md:grid-cols-6 md:gap-4 md:overflow-visible ${
                rowIndex % 2 === 1 ? "md:translate-x-4" : ""
              }`}
            >
              {strips.map((photo, stripIndex) => {
                const isLarger = rows === 2;
                const zigzagOffset =
                  stripIndex % 2 === 0 ? "translate-y-0" : "translate-y-3";

                return (
                  <div
                    key={`${rowIndex}-${stripIndex}`}
                    className={`photostrip-item shrink-0 ${
                      isLarger ? "w-[112px] md:w-full" : "w-[88px] md:w-full"
                    } ${zigzagOffset}`}
                  >
                    <div className="flex flex-col gap-1.5 rounded-[10px] bg-white p-1.5 shadow-sm">
                      {[0, 1, 2].map((frameIdx) => {
                        const slotIndex =
                          rowIndex * 6 * 3 + stripIndex * 3 + frameIdx;
                        const framePhoto =
                          month.photos[slotIndex % month.photos.length] ??
                          photo;
                        return (
                          <div
                            key={frameIdx}
                            className="overflow-hidden rounded-[6px] bg-paper"
                          >
                            <Image
                              src={framePhoto.src}
                              alt={framePhoto.alt}
                              width={framePhoto.width}
                              height={framePhoto.height}
                              loading="lazy"
                              sizes={
                                isLarger
                                  ? "(max-width: 767px) 100px, 180px"
                                  : "(max-width: 767px) 76px, 180px"
                              }
                              className={`${PHOTO_CARD_ASPECT.primary} h-auto w-full object-cover transition-transform duration-700 ease-out hover:scale-110`}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
