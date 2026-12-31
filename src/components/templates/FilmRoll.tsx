"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { PHOTO_CARD_ASPECT } from "@/lib/photoAspect";
import type { MonthConfig } from "@/types/memory";

interface FilmRollProps {
  month: MonthConfig;
  direction?: "ltr" | "rtl";
  registerTimeline?: (build: () => gsap.core.Timeline) => void;
}

export default function FilmRoll({
  month,
  direction = "ltr",
  registerTimeline,
}: FilmRollProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useGSAP(
    () => {
      if (reducedMotion) return;

      const section = sectionRef.current;
      const track = trackRef.current;
      if (!section || !track) return;

      if (registerTimeline) {
        registerTimeline(() => {
          const distance = Math.max(
            0,
            track.scrollWidth - window.innerWidth + 96
          );
          const tl = gsap.timeline();
          if (distance > 0) {
            const fromX = direction === "rtl" ? -distance : 0;
            const toX = direction === "rtl" ? 0 : -distance;
            tl.fromTo(
              track,
              { x: fromX },
              { x: toX, ease: "none", duration: 1 },
              0
            );
          }
          return tl;
        });
        return;
      }

      const mm = gsap.matchMedia();
      mm.add("(min-width: 768px)", () => {
        const distance = track.scrollWidth - window.innerWidth + 96;
        if (distance <= 0) return;

        const fromX = direction === "rtl" ? -distance : 0;
        const toX = direction === "rtl" ? 0 : -distance;

        gsap.fromTo(
          track,
          { x: fromX },
          {
            x: toX,
            ease: "none",
            scrollTrigger: {
              trigger: section,
              start: "top top",
              end: () => `+=${distance}`,
              pin: true,
              scrub: 0.6,
              anticipatePin: 1,
            },
          }
        );
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [reducedMotion, direction, registerTimeline] }
  );

  return (
    <section
      ref={sectionRef}
      className="flex h-full min-h-[100dvh] w-full flex-col justify-center overflow-hidden pt-[120px] pb-12 md:pt-[96px]"
    >
      <div className="mx-auto w-full max-w-6xl px-6 md:px-12">
        <p className="font-sans text-xs font-semibold uppercase tracking-widest text-slate">
          {String(month.id).padStart(2, "0")} · {month.name} 2026
        </p>
        <h1 className="mt-2 font-display text-[40px] font-semibold leading-[1.05] text-ink md:text-[64px]">
          {month.title}
        </h1>
        <p className="mt-2 max-w-xl font-sans text-sm leading-relaxed text-slate md:text-base">
          {month.story}
        </p>
      </div>

      <div
        ref={trackRef}
        className="mt-8 flex w-max flex-row items-center gap-4 px-6 md:gap-6 md:px-12"
      >
        {month.photos.map((photo, index) => (
          <figure
            key={photo.id}
            className="flex w-[260px] shrink-0 flex-col rounded-[12px] bg-ink p-3 text-white shadow-md md:w-[340px] md:p-4"
          >
            <div className="mb-2 flex items-center justify-between font-sans text-xs tracking-widest text-white/70">
              <span>FRAME {String(index + 1).padStart(2, "0")}</span>
              <span>{photo.date}</span>
            </div>
            <div className="overflow-hidden rounded-[6px] bg-slate">
              <Image
                src={photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                sizes="(max-width: 767px) 236px, 308px"
                className={`${PHOTO_CARD_ASPECT.primary} h-auto w-full object-cover transition-transform duration-700 ease-out hover:scale-110`}
              />
            </div>
            {photo.caption && (
              <figcaption className="mt-2 truncate font-sans text-xs text-white/85">
                {photo.caption}
              </figcaption>
            )}
          </figure>
        ))}
      </div>
    </section>
  );
}
