"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useLenis } from "@/components/LenisProvider";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useAppStore } from "@/store/useAppStore";

const COUNTDOWN_STEPS = [3, 2, 1] as const;
const STEP_DURATION_MS = 800;
const BASE_SCROLL_PX_PER_SEC = 165;
const DECEL_DISTANCE_PX = 320;

const INTERRUPT_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  " ",
]);

export default function CinematicAutoplay() {
  const overlayRef = useRef<HTMLDivElement>(null);
  const numberStageRef = useRef<HTMLDivElement>(null);
  const { lenis } = useLenis();
  const reducedMotion = useReducedMotion();

  const autoplayStatus = useAppStore((s) => s.autoplayStatus);
  const setAutoplayStatus = useAppStore((s) => s.setAutoplayStatus);
  const pauseAutoplay = useAppStore((s) => s.pauseAutoplay);
  const startAutoplay = useAppStore((s) => s.startAutoplay);
  const stopAutoplay = useAppStore((s) => s.stopAutoplay);
  const completeAutoplay = useAppStore((s) => s.completeAutoplay);
  const recordingState = useAppStore((s) => s.recordingState);

  const [countdownValue, setCountdownValue] = useState<number>(3);
  const virtualScrollRef = useRef<number>(0);

  const isOverlayVisible =
    autoplayStatus === "preparing" || autoplayStatus === "countdown";

  // Preparing phase: darken + blur backdrop, reset to top if already at end, then start countdown
  useEffect(() => {
    if (autoplayStatus !== "preparing") return;

    const maxScroll = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight
    );
    const currentY = lenis ? lenis.scroll : window.scrollY;
    if (maxScroll > 0 && currentY >= maxScroll - 24) {
      if (lenis) {
        lenis.scrollTo(0, { immediate: true });
      } else {
        window.scrollTo(0, 0);
      }
    }

    const prepTimer = window.setTimeout(
      () => {
        setCountdownValue(3);
        setAutoplayStatus("countdown");
      },
      reducedMotion ? 120 : 380
    );

    return () => {
      window.clearTimeout(prepTimer);
    };
  }, [autoplayStatus, lenis, reducedMotion, setAutoplayStatus]);

  // Overlay opacity/backdrop transition
  useGSAP(
    () => {
      const overlay = overlayRef.current;
      if (!overlay) return;

      if (isOverlayVisible) {
        gsap.to(overlay, {
          opacity: 1,
          duration: reducedMotion ? 0.05 : 0.38,
          ease: "power2.out",
          overwrite: "auto",
        });
      } else {
        gsap.to(overlay, {
          opacity: 0,
          duration: reducedMotion ? 0.05 : 0.55,
          ease: "power2.out",
          overwrite: "auto",
        });
      }
    },
    { scope: overlayRef, dependencies: [isOverlayVisible, reducedMotion] }
  );

  // Countdown sequence: 3 -> 2 -> 1 (800ms per step)
  useEffect(() => {
    if (autoplayStatus !== "countdown") return;

    const timers: number[] = [];
    COUNTDOWN_STEPS.forEach((value, idx) => {
      const t = window.setTimeout(() => {
        setCountdownValue(value);
      }, idx * STEP_DURATION_MS);
      timers.push(t);
    });

    const finishTimer = window.setTimeout(() => {
      setAutoplayStatus("playing");
    }, COUNTDOWN_STEPS.length * STEP_DURATION_MS);
    timers.push(finishTimer);

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [autoplayStatus, setAutoplayStatus]);

  // Per-number echo + scale typography animation
  useGSAP(
    () => {
      if (autoplayStatus !== "countdown") return;
      const stage = numberStageRef.current;
      if (!stage) return;

      const mainNum = stage.querySelector<HTMLElement>("[data-countdown-main]");
      const echoes = gsap.utils.toArray<HTMLElement>(
        "[data-countdown-echo]",
        stage
      );
      if (!mainNum) return;

      if (reducedMotion) {
        gsap.fromTo(
          mainNum,
          { opacity: 0 },
          { opacity: 1, duration: 0.2, ease: "power1.out" }
        );
        return;
      }

      const tl = gsap.timeline();
      tl.fromTo(
        mainNum,
        { scale: 0.86, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.28, ease: "power2.out" },
        0
      ).to(
        mainNum,
        { scale: 1.04, opacity: 0, duration: 0.22, ease: "power2.in" },
        0.56
      );

      echoes.forEach((echo, idx) => {
        const targetScale = 1.16 + idx * 0.14;
        tl.fromTo(
          echo,
          { scale: 0.94, opacity: 0.34 - idx * 0.08 },
          {
            scale: targetScale,
            opacity: 0,
            duration: 0.68,
            ease: "power2.out",
          },
          0.04 + idx * 0.05
        );
      });
    },
    {
      scope: numberStageRef,
      dependencies: [autoplayStatus, countdownValue, reducedMotion],
      revertOnUpdate: true,
    }
  );

  // Automatic scroll controller synced on GSAP's shared ticker + Lenis
  useEffect(() => {
    if (autoplayStatus !== "playing") return;

    virtualScrollRef.current = lenis ? lenis.scroll : window.scrollY;
    let lastTimeSec = performance.now() / 1000;

    const onTick = () => {
      const nowSec = performance.now() / 1000;
      const dt = Math.min(Math.max(0, nowSec - lastTimeSec), 0.05);
      lastTimeSec = nowSec;

      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const currentY = virtualScrollRef.current;

      if (maxScroll <= 0 || currentY >= maxScroll - 2) {
        completeAutoplay();
        return;
      }

      const remaining = maxScroll - currentY;
      const speedFactor =
        remaining < DECEL_DISTANCE_PX
          ? Math.max(0.22, remaining / DECEL_DISTANCE_PX)
          : 1;
      const speedPx =
        (reducedMotion ? BASE_SCROLL_PX_PER_SEC * 0.85 : BASE_SCROLL_PX_PER_SEC) *
        speedFactor;

      const nextY = Math.min(maxScroll, currentY + speedPx * dt);
      virtualScrollRef.current = nextY;

      if (lenis && !reducedMotion) {
        lenis.scrollTo(nextY, { immediate: true });
      } else {
        window.scrollTo(0, nextY);
      }

      if (nextY >= maxScroll - 2) {
        completeAutoplay();
      }
    };

    gsap.ticker.add(onTick);

    return () => {
      gsap.ticker.remove(onTick);
    };
  }, [autoplayStatus, lenis, reducedMotion, completeAutoplay]);

  // Manual interruption, Escape key, and tab visibility safety
  useEffect(() => {
    const isActiveSequence =
      autoplayStatus === "preparing" ||
      autoplayStatus === "countdown" ||
      autoplayStatus === "playing";

    if (!isActiveSequence) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        stopAutoplay();
        return;
      }
      if (autoplayStatus === "playing" && INTERRUPT_KEYS.has(e.key)) {
        stopAutoplay();
      }
    };

    const onManualPointerScroll = () => {
      if (autoplayStatus === "playing") {
        stopAutoplay();
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden && autoplayStatus === "playing") {
        pauseAutoplay();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("wheel", onManualPointerScroll, { passive: true });
    window.addEventListener("touchstart", onManualPointerScroll, {
      passive: true,
    });
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("wheel", onManualPointerScroll);
      window.removeEventListener("touchstart", onManualPointerScroll);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [autoplayStatus, stopAutoplay, pauseAutoplay]);

  const isRecordingSession =
    recordingState === "recording" ||
    recordingState === "paused" ||
    recordingState === "finalizing";

  const showPlaybackControls =
    !isRecordingSession &&
    (autoplayStatus === "playing" || autoplayStatus === "paused");

  return (
    <>
      {/* Cinematic darkened & blurred backdrop + centered 3-2-1 countdown */}
      <div
        ref={overlayRef}
        aria-live="polite"
        aria-hidden={!isOverlayVisible}
        className={`fixed inset-0 z-50 flex items-center justify-center bg-[#141518]/75 opacity-0 backdrop-blur-md ${
          isOverlayVisible ? "pointer-events-auto" : "pointer-events-none"
        }`}
      >
        {autoplayStatus === "countdown" && (
          <div
            ref={numberStageRef}
            className="relative flex items-center justify-center select-none"
          >
            {[0, 1, 2].map((echoIdx) => (
              <span
                key={echoIdx}
                data-countdown-echo
                aria-hidden="true"
                className="pointer-events-none absolute font-display text-[112px] font-bold leading-none text-white/30 md:text-[168px]"
                style={{
                  textShadow: "0 12px 36px rgba(0, 0, 0, 0.55)",
                }}
              >
                {countdownValue}
              </span>
            ))}
            <span
              data-countdown-main
              className="relative font-display text-[112px] font-bold leading-none text-white md:text-[168px]"
              style={{
                textShadow:
                  "0 4px 16px rgba(0, 0, 0, 0.45), 0 16px 40px rgba(0, 0, 0, 0.5)",
              }}
            >
              {countdownValue}
            </span>
          </div>
        )}
      </div>

      {/* Minimal playback control pill for pausing or stopping automation */}
      {showPlaybackControls && (
        <div
          role="region"
          aria-label="Kontrol pemutaran otomatis"
          className="fixed inset-x-0 bottom-5 z-50 flex justify-center px-4 pointer-events-none"
        >
          <div className="pointer-events-auto flex items-center gap-2 rounded-[999px] border border-white/15 bg-ink/90 p-1.5 text-white shadow-lg">
            {autoplayStatus === "playing" ? (
              <button
                type="button"
                onClick={pauseAutoplay}
                aria-label="Jeda pemutaran otomatis"
                className="inline-flex min-h-[44px] items-center justify-center rounded-[999px] px-4 py-2 font-sans text-xs font-semibold text-white transition-colors hover:bg-white/15 md:min-h-[36px]"
              >
                Jeda
              </button>
            ) : (
              <button
                type="button"
                onClick={startAutoplay}
                aria-label="Lanjutkan pemutaran otomatis"
                className="inline-flex min-h-[44px] items-center justify-center rounded-[999px] bg-white px-4 py-2 font-sans text-xs font-semibold text-ink transition-opacity hover:opacity-90 md:min-h-[36px]"
              >
                Lanjutkan
              </button>
            )}
            <button
              type="button"
              onClick={stopAutoplay}
              aria-label="Hentikan pemutaran otomatis"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[999px] px-4 py-2 font-sans text-xs font-semibold text-white/80 transition-colors hover:bg-white/15 hover:text-white md:min-h-[36px]"
            >
              Berhenti
            </button>
          </div>
        </div>
      )}
    </>
  );
}
