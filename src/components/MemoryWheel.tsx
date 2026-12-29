"use client";

import { useMemo, useRef, useState } from "react";
import { gsap, MOTION_EASE, MOTION_TIMING, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useAppStore } from "@/store/useAppStore";
import TypewriterTitle from "@/components/TypewriterTitle";
import type { MonthConfig } from "@/types/memory";

interface MemoryWheelProps {
  month: MonthConfig;
  direction?: "cw" | "ccw";
  align?: "left" | "right";
  /**
   * Optional callback to register a timeline factory with the parent master timeline.
   */
  registerTimeline?: (build: () => gsap.core.Timeline) => void;
}

const INNER_R = 155;
const OUTER_R = 365;

export const JANUARY_SPIN_CONFIG = {
  spinPhaseDuration: 0.36,
  layoutReleaseThreshold: 0.36,
  initialSpinDegrees: 140,
  totalRotationDegrees: 420,
  accelerationEase: "power2.in",
  layoutMovementDuration: 0.34,
} as const;

function polarToCartesian(radius: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: Number((radius * Math.cos(rad)).toFixed(2)),
    y: Number((radius * Math.sin(rad)).toFixed(2)),
  };
}

function buildSectorPath(index: number, sectorCount: number): string {
  if (sectorCount <= 1) {
    // Full ring composed of two 180-degree arcs so SVG renders a complete circle cleanly
    return [
      `M 0 ${-OUTER_R}`,
      `A ${OUTER_R} ${OUTER_R} 0 1 1 0 ${OUTER_R}`,
      `A ${OUTER_R} ${OUTER_R} 0 1 1 0 ${-OUTER_R}`,
      `M 0 ${-INNER_R}`,
      `A ${INNER_R} ${INNER_R} 0 1 0 0 ${INNER_R}`,
      `A ${INNER_R} ${INNER_R} 0 1 0 0 ${-INNER_R}`,
      "Z",
    ].join(" ");
  }

  const sectorAngle = 360 / sectorCount;
  const startAngle = index * sectorAngle - sectorAngle / 2;
  const endAngle = startAngle + sectorAngle;
  const largeArc = sectorAngle > 180 ? 1 : 0;
  const p1 = polarToCartesian(OUTER_R, startAngle);
  const p2 = polarToCartesian(OUTER_R, endAngle);
  const p3 = polarToCartesian(INNER_R, endAngle);
  const p4 = polarToCartesian(INNER_R, startAngle);

  return [
    `M ${p1.x} ${p1.y}`,
    `A ${OUTER_R} ${OUTER_R} 0 ${largeArc} 1 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${INNER_R} ${INNER_R} 0 ${largeArc} 0 ${p4.x} ${p4.y}`,
    "Z",
  ].join(" ");
}

export default function MemoryWheel({
  month,
  direction = "cw",
  align = "left",
  registerTimeline,
}: MemoryWheelProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const maskCircleRef = useRef<HTMLDivElement>(null);
  const wheelWrapperRef = useRef<HTMLDivElement>(null);
  const wheelRotorRef = useRef<SVGGElement>(null);
  const centerStoryRef = useRef<HTMLDivElement>(null);

  const reducedMotion = useReducedMotion();
  const setIsPendantLight = useAppStore((s) => s.setIsPendantLight);

  const [activeIndex, setActiveIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const sectorCount = month.photos.length;
  const sectorAngle = sectorCount > 0 ? 360 / sectorCount : 360;

  const sectors = useMemo(
    () =>
      month.photos.map((photo, i) => {
        const angle = i * sectorAngle;
        const midRadius = (INNER_R + OUTER_R) / 2;
        const center = polarToCartesian(midRadius, angle);
        return {
          index: i,
          angle,
          path: buildSectorPath(i, sectorCount),
          center,
          photo,
        };
      }),
    [month.photos, sectorAngle, sectorCount]
  );

  const displayedIndex =
    sectorCount > 0 ? (hoveredIndex ?? activeIndex) % sectorCount : 0;
  const displayedPhoto = month.photos[displayedIndex];

  useGSAP(
    () => {
      if (reducedMotion) {
        setIsPendantLight(false);
        return;
      }

      const section = sectionRef.current;
      const intro = introRef.current;
      const maskCircle = maskCircleRef.current;
      const wheelWrapper = wheelWrapperRef.current;
      const wheelRotor = wheelRotorRef.current;
      const centerStory = centerStoryRef.current;

      if (
        !section ||
        !intro ||
        !maskCircle ||
        !wheelWrapper ||
        !wheelRotor ||
        !centerStory
      ) {
        return;
      }

      // Entry animations on first load
      gsap.fromTo(
        intro,
        { y: -32, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: MOTION_TIMING.enterDuration,
          ease: MOTION_EASE.enter,
        }
      );

      gsap.fromTo(
        wheelWrapper,
        { opacity: 0 },
        {
          opacity: 1,
          duration: MOTION_TIMING.wheelEnterDuration,
          delay: 0.25,
          ease: MOTION_EASE.enter,
        }
      );

      // Initial state: half-circle flush on the left (or right for July), full-height & centered vertically
      const startLeft = align === "left" ? "0%" : "100%";
      gsap.set(wheelWrapper, {
        left: startLeft,
        top: "50%",
        xPercent: -50,
        yPercent: -50,
        scale: 1,
      });

      gsap.set(maskCircle, {
        opacity: 0,
      });

      gsap.set(centerStory, {
        opacity: 0,
        scale: 0.94,
      });

      const buildScrollTimeline = () => {
        const tl = gsap.timeline();
        const dirSign = direction === "cw" ? 1 : -1;
        const startLeft = align === "left" ? "0%" : "100%";
        const photoImgs = gsap.utils.toArray<SVGImageElement>(
          ".wheel-photo-img",
          section
        );

        const updateActiveSector = () => {
          if (sectorCount <= 0) return;
          const rot = Number(gsap.getProperty(wheelRotor, "rotation")) || 0;
          const normalized = ((-rot % 360) + 360) % 360;
          const idx = Math.round(normalized / sectorAngle) % sectorCount;
          setActiveIndex(idx);
        };

        if (month.id === 1) {
          const {
            layoutReleaseThreshold,
            initialSpinDegrees,
            totalRotationDegrees,
            accelerationEase,
            layoutMovementDuration,
          } = JANUARY_SPIN_CONFIG;

          // Phase 1 (0 -> layoutReleaseThreshold): Spin-only with gradual acceleration; layout stays completely still
          tl.fromTo(
            wheelRotor,
            { rotation: 0 },
            {
              rotation: dirSign * initialSpinDegrees,
              svgOrigin: "0 0",
              duration: layoutReleaseThreshold,
              ease: accelerationEase,
              onUpdate: updateActiveSector,
            },
            0
          );

          // Phase 2 (layoutReleaseThreshold -> 1.0): Wheel continues spinning while layout releases
          tl.fromTo(
            wheelRotor,
            { rotation: dirSign * initialSpinDegrees },
            {
              rotation: dirSign * totalRotationDegrees,
              svgOrigin: "0 0",
              duration: 1 - layoutReleaseThreshold,
              ease: "power1.out",
              onUpdate: updateActiveSector,
            },
            layoutReleaseThreshold
          );

          // Delayed Layout Release: intro fades out upward
          tl.fromTo(
            intro,
            { y: 0, opacity: 1 },
            {
              y: -48,
              opacity: 0,
              duration: 0.2,
              ease: "power1.in",
            },
            layoutReleaseThreshold
          );

          // Delayed Layout Release: circular mask expands from left edge
          tl.fromTo(
            maskCircle,
            {
              clipPath:
                align === "left"
                  ? "circle(18% at 0% 50%)"
                  : "circle(18% at 100% 50%)",
              opacity: 0.9,
            },
            {
              clipPath:
                align === "left"
                  ? "circle(145% at 0% 50%)"
                  : "circle(145% at 100% 50%)",
              opacity: 1,
              duration: layoutMovementDuration,
              ease: "power2.inOut",
            },
            layoutReleaseThreshold
          );

          if (photoImgs.length > 0) {
            tl.fromTo(
              photoImgs,
              { y: (i) => (i % 2 === 0 ? -18 : 18) },
              { y: 0, duration: layoutMovementDuration, ease: "power1.out" },
              layoutReleaseThreshold
            );
          }

          // Wheel wrapper moves smoothly to center and scales down after spin threshold
          tl.fromTo(
            wheelWrapper,
            {
              left: startLeft,
              top: "50%",
              xPercent: -50,
              yPercent: -50,
              scale: 1,
            },
            {
              left: "50%",
              top: "52%",
              xPercent: -50,
              yPercent: -50,
              scale: 0.68,
              duration: layoutMovementDuration,
              ease: "power1.inOut",
            },
            layoutReleaseThreshold
          );

          // Center story fades in after wheel reaches center
          tl.fromTo(
            centerStory,
            { opacity: 0, scale: 0.94 },
            {
              opacity: 1,
              scale: 1,
              duration: 0.12,
              ease: "power1.out",
            },
            layoutReleaseThreshold + layoutMovementDuration * 0.65
          );

          return tl;
        }

        // Default Wheel behavior (July): stop on last sector instead of looping back to photo 0
        const targetDegrees = sectorCount > 1 ? 360 - sectorAngle : 0;

        tl.fromTo(
          intro,
          { y: 0, opacity: 1 },
          {
            y: -48,
            opacity: 0,
            duration: 0.18,
            ease: "none",
          },
          0
        );

        tl.fromTo(
          maskCircle,
          {
            clipPath:
              align === "left"
                ? "circle(18% at 0% 50%)"
                : "circle(18% at 100% 50%)",
            opacity: 0.9,
          },
          {
            clipPath:
              align === "left"
                ? "circle(145% at 0% 50%)"
                : "circle(145% at 100% 50%)",
            opacity: 1,
            duration: 0.34,
            ease: "power2.inOut",
          },
          0
        );

        if (photoImgs.length > 0) {
          tl.fromTo(
            photoImgs,
            { y: (i) => (i % 2 === 0 ? -18 : 18) },
            { y: 0, duration: 0.34, ease: "power1.out" },
            0
          );
        }

        tl.fromTo(
          wheelWrapper,
          {
            left: startLeft,
            top: "50%",
            xPercent: -50,
            yPercent: -50,
            scale: 1,
          },
          {
            left: "50%",
            top: "52%",
            xPercent: -50,
            yPercent: -50,
            scale: 0.68,
            duration: 0.32,
            ease: "power1.inOut",
          },
          0
        );

        tl.fromTo(
          centerStory,
          { opacity: 0, scale: 0.94 },
          {
            opacity: 1,
            scale: 1,
            duration: 0.1,
            ease: "power1.out",
          },
          0.26
        );

        tl.fromTo(
          wheelRotor,
          { rotation: 0 },
          {
            rotation: dirSign * targetDegrees,
            svgOrigin: "0 0",
            duration: 0.68,
            ease: "none",
            onUpdate: updateActiveSector,
          },
          0.32
        );

        return tl;
      };

      if (registerTimeline) {
        registerTimeline(buildScrollTimeline);
        return;
      }

      // Standalone fallback when accessed directly via /bulan/7
      const standaloneTl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "+=1600",
          pin: true,
          scrub: 0.6,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            setIsPendantLight(self.progress >= 0.2);
          },
          onLeaveBack: () => {
            setIsPendantLight(false);
          },
        },
      });
      standaloneTl.add(buildScrollTimeline(), 0);

      return () => {
        setIsPendantLight(false);
      };
    },
    { scope: sectionRef, dependencies: [reducedMotion, direction, align, registerTimeline, sectorCount, sectorAngle, month.id] }
  );

  return (
    <div
      ref={sectionRef}
      className="relative flex h-full min-h-[100dvh] w-full flex-col overflow-hidden"
    >
      {/* Layer 2: Abstract complementary wave background (bottom-left to past center, behind wheel) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-0 z-0 overflow-hidden ${
          align === "left"
            ? "left-0 w-[88vw] h-[34vh] md:w-[72vw] md:h-[42vh] lg:w-[62vw] lg:max-w-[920px] lg:h-[48vh]"
            : "right-0 w-[88vw] h-[34vh] md:w-[72vw] md:h-[42vh] lg:w-[62vw] lg:max-w-[920px] lg:h-[48vh] -scale-x-100"
        }`}
      >
        <svg
          viewBox="0 0 900 460"
          preserveAspectRatio="none"
          className="h-full w-full"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Back wave layer: soft cool mist complementary to warm neutral (#F2F1EE / #D6D5D1) */}
          <path
            d="M 0 110 C 160 65, 290 175, 470 155 C 630 138, 745 235, 900 340 L 900 460 L 0 460 Z"
            fill="#9DA8B4"
            fillOpacity="0.22"
          />
          {/* Mid wave layer: muted slate-blue */}
          <path
            d="M 0 195 C 145 145, 270 250, 440 235 C 585 222, 690 315, 825 460 L 0 460 Z"
            fill="#7E8B98"
            fillOpacity="0.26"
          />
          {/* Foreground subtle accent wave (hidden on very small mobile to keep space calm) */}
          <path
            className="hidden sm:block"
            d="M 0 285 C 130 255, 250 325, 395 315 C 515 307, 610 375, 700 460 L 0 460 Z"
            fill="#A5A39D"
            fillOpacity="0.22"
          />
        </svg>
      </div>

      {/* Circular mask reveal layer (clip-path expands from left/right edge on scroll) */}
      {!reducedMotion && (
        <div
          ref={maskCircleRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] bg-slate"
        />
      )}

      {/* Intro text positioned opposite the half-circle and clear of the fixed YearPendant */}
      <div
        ref={introRef}
        className={`relative z-20 px-6 pt-[192px] pr-28 md:pt-[120px] landscape:pt-[88px] ${
          align === "left"
            ? "md:ml-auto md:mr-[184px] lg:mr-[224px] md:max-w-lg md:pr-0 md:text-right"
            : "md:mr-auto md:ml-12 md:max-w-lg md:pr-0 md:text-left"
        }`}
      >
        <p className="font-sans text-xs font-semibold uppercase tracking-widest text-[#777775]">
          {month.id === 1
            ? "THE DAYS WE KEEP · 2026"
            : `${String(month.id).padStart(2, "0")} · ${month.name} 2026`}
        </p>
        <TypewriterTitle
          text={month.title}
          className="mt-2 font-display text-[48px] font-semibold leading-[1.05] text-[#393938] md:text-[84px] lg:text-[104px] landscape:text-[48px]"
        />
        <p
          className={`mt-3 max-w-md font-sans text-base leading-relaxed text-[#777775] ${
            align === "left" ? "md:ml-auto" : ""
          }`}
        >
          {month.subtitle}
        </p>
      </div>

      {/* Wheel container: floating above background & wave */}
      <div
        ref={wheelWrapperRef}
        className={`z-10 flex aspect-square items-center justify-center ${
          reducedMotion
            ? "relative mx-auto my-auto w-[min(96vw,700px)]"
            : "absolute w-[min(117.5vh,117.5vw)] md:w-[min(120vh,1200px)]"
        }`}
      >
        {/* Subtle ambient contact light behind wheel for natural separation */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[10%] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(242, 241, 238, 0.55) 0%, rgba(242, 241, 238, 0) 70%)",
          }}
        />
        <svg
          viewBox="-380 -380 760 760"
          className="relative h-full w-full overflow-visible"
          style={{
            filter:
              "drop-shadow(0 20px 38px rgba(57, 57, 56, 0.12)) drop-shadow(0 6px 14px rgba(57, 57, 56, 0.06))",
          }}
          role="region"
          aria-label={`Roda kenangan ${month.name} 2026`}
        >
          <defs>
            {sectors.map((s) => (
              <clipPath
                key={`clip-${s.index}`}
                id={`wheel-clip-${month.id}-${s.index}`}
              >
                <path d={s.path} />
              </clipPath>
            ))}
          </defs>

          <g ref={wheelRotorRef}>
            {sectors.length === 0 ? (
              <circle
                cx="0"
                cy="0"
                r={(INNER_R + OUTER_R) / 2}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth={OUTER_R - INNER_R}
                strokeOpacity="0.45"
              />
            ) : (
              sectors.map((s) => {
                const isActive = displayedIndex === s.index;
                return (
                  <g
                    key={s.photo.id}
                    clipPath={`url(#wheel-clip-${month.id}-${s.index})`}
                  >
                    <g
                      role="button"
                      tabIndex={0}
                      aria-label={s.photo.alt || `Foto ${s.index + 1} ${month.name} 2026`}
                      onMouseEnter={() => setHoveredIndex(s.index)}
                      onMouseLeave={() => setHoveredIndex(null)}
                      onFocus={() => setHoveredIndex(s.index)}
                      onBlur={() => setHoveredIndex(null)}
                      onClick={() => setActiveIndex(s.index)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setActiveIndex(s.index);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      <image
                        className="wheel-photo-img"
                        href={s.photo.src}
                        x={s.center.x - 200}
                        y={s.center.y - 170}
                        width={400}
                        height={340}
                        preserveAspectRatio="xMidYMid slice"
                        style={{
                          transformOrigin: `${s.center.x}px ${s.center.y}px`,
                          transform: isActive ? "scale(1.16)" : "scale(1)",
                          filter: isActive ? "grayscale(0)" : "grayscale(1)",
                          transition:
                            "transform 0.8s cubic-bezier(.22,.61,.36,1), filter 0.6s ease",
                        }}
                      />
                    </g>
                  </g>
                );
              })
            )}

            {/* White frame dividers */}
            {sectors.length > 1 &&
              sectors.map((s) => (
                <path
                  key={`frame-${s.index}`}
                  d={s.path}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="3"
                  className="pointer-events-none"
                />
              ))}
          </g>
        </svg>

        {/* Center month & story overlay (strictly bound to active month) */}
        <div
          ref={centerStoryRef}
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <div
            className={`flex max-w-[34%] flex-col items-center text-center ${
              reducedMotion
                ? "rounded-full bg-paper/90 p-4 text-ink shadow-sm"
                : "text-white"
            }`}
          >
            <span className="font-display text-2xl font-semibold leading-[1.05] md:text-4xl">
              {month.name}
            </span>
            <p
              className={`mt-2 line-clamp-3 font-sans text-xs leading-relaxed md:text-sm ${
                reducedMotion ? "text-slate" : "text-white/85"
              }`}
            >
              {displayedPhoto?.caption ?? month.story}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
