"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { MonthConfig } from "@/types/memory";

interface YearMosaicProps {
  month: MonthConfig;
  registerTimeline?: (build: () => gsap.core.Timeline) => void;
}

export default function YearMosaic({
  month,
  registerTimeline,
}: YearMosaicProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useGSAP(
    () => {
      if (reducedMotion) return;

      const grid = gridRef.current;
      if (!grid) return;

      if (registerTimeline) {
        registerTimeline(() => {
          const tl = gsap.timeline();
          tl.fromTo(
            grid,
            { scale: 2.0, transformOrigin: "50% 25%" },
            { scale: 1, ease: "none", duration: 1 },
            0
          );
          return tl;
        });
        return;
      }

      gsap.fromTo(
        grid,
        { scale: 2.1, transformOrigin: "50% 25%" },
        {
          scale: 1,
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top top",
            end: "+=900",
            pin: true,
            scrub: 0.6,
            anticipatePin: 1,
          },
        }
      );
    },
    { scope: sectionRef, dependencies: [reducedMotion, registerTimeline] }
  );

  return (
    <section
      ref={sectionRef}
      className="flex h-full min-h-[100dvh] w-full flex-col justify-center overflow-hidden px-6 pt-[120px] pb-12 md:px-12 md:pt-[96px]"
    >
      <div className="mx-auto w-full max-w-6xl">
        <p className="font-sans text-xs font-semibold uppercase tracking-widest text-slate">
          {String(month.id).padStart(2, "0")} · {month.name} 2026
        </p>
        <h1 className="mt-2 font-display text-[40px] font-semibold leading-[1.05] text-ink md:text-[64px]">
          {month.title}
        </h1>
        <p className="mt-2 max-w-xl font-sans text-sm leading-relaxed text-slate md:text-base">
          {month.story}
        </p>

        <div
          ref={gridRef}
          className="mt-8 grid grid-cols-4 gap-2 md:grid-cols-6 md:gap-4"
        >
          {month.photos.map((photo) => (
            <div
              key={photo.id}
              className="overflow-hidden rounded-[8px] bg-white p-1 shadow-sm"
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                className="aspect-[6/5] h-auto w-full rounded-[6px] object-cover transition-transform duration-700 ease-out hover:scale-110"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
