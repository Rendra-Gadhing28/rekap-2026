"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { usePageTransition } from "@/components/PageTransitionContext";
import { MONTHS } from "@/data/months";
import { PHOTO_CARD_ASPECT } from "@/lib/photoAspect";
import type { DeckPageConfig } from "@/types/memory";

interface DecemberEndingProps {
  month: DeckPageConfig;
  registerTimeline?: (build: () => gsap.core.Timeline) => void;
}

export default function DecemberEnding({
  month,
  registerTimeline,
}: DecemberEndingProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const { navigateTo } = usePageTransition();

  useGSAP(
    () => {
      if (reducedMotion) return;

      if (registerTimeline) {
        const section = sectionRef.current;
        const tiles = gsap.utils.toArray<HTMLElement>(".ending-tile", section);
        const message = section?.querySelector<HTMLElement>(".ending-message");

        registerTimeline(() => {
          const tl = gsap.timeline();
          if (tiles.length > 0) {
            tl.fromTo(
              tiles,
              { y: 16, opacity: 0.92 },
              {
                y: 0,
                opacity: 1,
                duration: 0.6,
                stagger: 0.04,
                ease: "power2.out",
                immediateRender: false,
              }
            );
          }
          if (message) {
            tl.fromTo(
              message,
              { y: 20, opacity: 0.92 },
              {
                y: 0,
                opacity: 1,
                duration: 0.6,
                ease: "power2.out",
                immediateRender: false,
              },
              "-=0.2"
            );
          }
          return tl;
        });
        return;
      }

      gsap.from(".ending-tile", {
        y: 24,
        opacity: 0,
        duration: 0.7,
        stagger: 0.05,
        ease: "power2.out",
        scrollTrigger: {
          trigger: ".ending-mosaic",
          start: "top 80%",
          once: true,
        },
      });

      gsap.from(".ending-message", {
        y: 28,
        opacity: 0,
        duration: 0.9,
        ease: "power2.out",
        scrollTrigger: {
          trigger: ".ending-message",
          start: "top 85%",
          once: true,
        },
      });
    },
    { scope: sectionRef, dependencies: [reducedMotion, registerTimeline] }
  );

  return (
    <section
      ref={sectionRef}
      className="min-h-screen w-full px-6 pt-[192px] pb-24 md:px-12 md:pt-[96px]"
    >
      <div className="mx-auto max-w-5xl">
        <p className="font-sans text-xs font-semibold uppercase tracking-widest text-slate">
          {month.id === "ending"
            ? "Penutup · 2026"
            : `${String(month.id).padStart(2, "0")} · ${month.name} 2026`}
        </p>
        <h1 className="mt-3 font-display text-[48px] font-semibold leading-[1.05] text-ink md:text-[80px]">
          {month.title}
        </h1>
        <p className="mt-4 max-w-xl font-sans text-base leading-relaxed text-slate">
          {month.subtitle}
        </p>

        {/* Full-year 12-month mosaic */}
        <div className="ending-mosaic mt-12 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 md:gap-4">
          {MONTHS.map((m) => {
            const cover = m.photos[0];
            return (
              <Link
                key={m.id}
                href={m.route}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  navigateTo(m.route, m.id);
                }}
                aria-label={`Buka kembali bulan ${m.name} 2026`}
                className="ending-tile group flex flex-col overflow-hidden rounded-[12px] bg-paper p-2 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="overflow-hidden rounded-[8px]">
                  <Image
                    src={cover.src}
                    alt={cover.alt}
                    width={cover.width}
                    height={cover.height}
                    sizes="(max-width: 639px) 30vw, (max-width: 767px) 23vw, 150px"
                    className={`${PHOTO_CARD_ASPECT.primary} h-auto w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110`}
                  />
                </div>
                <span className="mt-2 font-sans text-xs font-semibold text-ink">
                  {String(m.id).padStart(2, "0")} · {m.shortName}
                </span>
              </Link>
            );
          })}
        </div>

        {/* Calm closing personal message card */}
        <div className="ending-message mt-16 rounded-[16px] border border-ink/10 bg-paper p-8 md:p-12">
          <p className="font-sans text-xs font-semibold uppercase tracking-widest text-slate">
            Catatan Akhir Tahun
          </p>
          <p className="mt-4 max-w-2xl font-sans text-lg leading-relaxed text-ink">
            {month.story}
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/"
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                navigateTo("/", 1);
              }}
              className="inline-flex min-h-[44px] items-center justify-center rounded-[999px] bg-ink px-6 py-3 font-sans text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              Kembali ke Januari
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
