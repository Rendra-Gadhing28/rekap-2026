"use client";

import { useRef } from "react";
import { gsap, MOTION_EASE, MOTION_TIMING, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useAppStore } from "@/store/useAppStore";

export default function YearPendant() {
  const containerRef = useRef<HTMLDivElement>(null);
  const leftDigitRef = useRef<HTMLDivElement>(null);
  const rightDigitRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const isPendantLight = useAppStore((s) => s.isPendantLight);

  useGSAP(
    () => {
      if (reducedMotion) return;

      const left = leftDigitRef.current;
      const right = rightDigitRef.current;
      if (!left || !right) return;

      gsap.fromTo(
        left,
        { y: -140, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: MOTION_TIMING.pendantDropDuration,
          delay: 1.75,
          ease: MOTION_EASE.pendantDrop,
        }
      );

      gsap.fromTo(
        right,
        { y: -140, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: MOTION_TIMING.pendantDropDuration,
          delay: 1.9,
          ease: MOTION_EASE.pendantDrop,
        }
      );

      gsap.to(left, {
        rotation: 2.5,
        duration: MOTION_TIMING.pendantSwingDuration,
        repeat: -1,
        yoyo: true,
        ease: MOTION_EASE.pendantSwing,
        transformOrigin: "50% 0%",
        delay: 3.15,
      });

      gsap.to(right, {
        rotation: -2.5,
        duration: MOTION_TIMING.pendantSwingDuration,
        repeat: -1,
        yoyo: true,
        ease: MOTION_EASE.pendantSwing,
        transformOrigin: "50% 0%",
        delay: 3.55,
      });
    },
    { scope: containerRef, dependencies: [reducedMotion] }
  );

  const textColor = isPendantLight ? "text-white" : "text-ink";
  const lineColor = isPendantLight ? "bg-white/60" : "bg-ink/35";

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none fixed right-4 top-0 z-30 flex select-none items-start gap-2 transition-colors duration-300 md:right-8 ${textColor}`}
    >
      <div
        ref={leftDigitRef}
        className="flex flex-col items-center"
      >
        <span className={`block h-16 w-px md:h-20 ${lineColor}`} />
        <span className="font-display text-[40px] font-semibold leading-[1.05] tracking-tight md:text-[64px] lg:text-[80px]">
          20
        </span>
      </div>

      <div
        ref={rightDigitRef}
        className="flex flex-col items-center"
      >
        <span className={`block h-20 w-px md:h-24 ${lineColor}`} />
        <span className="font-display text-[40px] font-semibold leading-[1.05] tracking-tight md:text-[64px] lg:text-[80px]">
          26
        </span>
      </div>
    </div>
  );
}
