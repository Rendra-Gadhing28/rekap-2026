"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { gsap, useGSAP } from "@/lib/gsap";
import { Draggable } from "gsap/Draggable";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { MonthConfig } from "@/types/memory";

if (typeof window !== "undefined") {
  gsap.registerPlugin(Draggable);
}

interface MemoryTableProps {
  month: MonthConfig;
  textured?: boolean;
}

const COLUMN_SLOTS = [
  { leftPercent: 4, yOffsetPx: 24, rotate: -4 },
  { leftPercent: 36, yOffsetPx: 8, rotate: 3 },
  { leftPercent: 66, yOffsetPx: 28, rotate: -3 },
];

const ROW_STRIDE_PX = 320;
const POLAROID_HEIGHT_PX = 264;

export default function MemoryTable({
  month,
  textured = false,
}: MemoryTableProps) {
  const tableRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const cards = month.photos;

  const rowCount = Math.max(1, Math.ceil(cards.length / 3));
  const tableHeightPx = Math.max(680, rowCount * ROW_STRIDE_PX + 64);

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

      return () => {
        instances.forEach((inst) => inst.kill());
      };
    },
    { scope: tableRef, dependencies: [reducedMotion] }
  );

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
                      className="aspect-[6/5] h-auto w-full rounded-[4px] object-cover"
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
                      className="aspect-[6/5] h-auto w-full rounded-[8px] object-cover"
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
