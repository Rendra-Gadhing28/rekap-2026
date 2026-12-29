"use client";

import { useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { gsap, useGSAP } from "@/lib/gsap";
import { getAllMonthNavItems } from "@/data/months";
import { usePageTransition } from "@/components/PageTransitionContext";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useAppStore } from "@/store/useAppStore";

const navItems = getAllMonthNavItems();

export default function Navbar() {
  const headerRef = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const { navigateTo } = usePageTransition();
  const activeMonth = useAppStore((s) => s.activeMonth);
  const isEndingActive = useAppStore((s) => s.activeDeckId === "ending");
  const autoplayStatus = useAppStore((s) => s.autoplayStatus);
  const startAutoplay = useAppStore((s) => s.startAutoplay);
  const setIsStudioOpen = useAppStore((s) => s.setIsStudioOpen);
  const recordingState = useAppStore((s) => s.recordingState);

  const isNavbarHidden =
    autoplayStatus === "preparing" ||
    autoplayStatus === "countdown" ||
    autoplayStatus === "playing" ||
    recordingState === "countdown" ||
    recordingState === "recording";

  const isAutoplayLocked = isNavbarHidden;

  useGSAP(
    () => {
      const header = headerRef.current;
      if (!header) return;

      if (reducedMotion) {
        gsap.set(header, {
          yPercent: isNavbarHidden ? -100 : 0,
          y: isNavbarHidden ? -16 : 0,
          opacity: isNavbarHidden ? 0 : 1,
        });
        return;
      }

      gsap.to(header, {
        yPercent: isNavbarHidden ? -100 : 0,
        y: isNavbarHidden ? -16 : 0,
        opacity: isNavbarHidden ? 0 : 1,
        duration: 0.45,
        ease: isNavbarHidden ? "power2.in" : "power2.out",
        overwrite: "auto",
      });
    },
    { scope: headerRef, dependencies: [isNavbarHidden, reducedMotion] }
  );

  const handleActivateAutoplay = () => {
    if (isAutoplayLocked) return;
    if (pathname !== "/") {
      router.push("/");
      window.setTimeout(() => {
        startAutoplay();
      }, 150);
      return;
    }
    startAutoplay();
  };

  const buttonLabel =
    autoplayStatus === "paused"
      ? "Lanjutkan"
      : autoplayStatus === "completed"
        ? "Putar Ulang"
        : "Putar";

  return (
    <header
      ref={headerRef}
      inert={isNavbarHidden}
      className="pointer-events-none fixed inset-x-0 top-3 z-40 flex justify-center px-3"
    >
      <nav
        aria-label="Navigasi bulan 2026"
        className={`flex max-w-full items-center gap-1 overflow-x-auto rounded-[999px] border border-ink/10 bg-paper/85 p-2 shadow-sm backdrop-blur-md ${
          isNavbarHidden ? "pointer-events-none" : "pointer-events-auto"
        }`}
      >
        {navItems.map((item) => {
          const isActive = !isEndingActive && activeMonth === item.id;

          return (
            <Link
              key={item.id}
              href={item.route}
              aria-current={isActive ? "page" : undefined}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
                  return;
                }
                e.preventDefault();
                navigateTo(item.route, item.id);
              }}
              className={`inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-[999px] px-3 py-2 font-sans text-xs font-semibold transition-colors md:min-h-[36px] ${
                isActive
                  ? "bg-ink text-white"
                  : "text-ink hover:bg-ink/8"
              }`}
            >
              {item.shortName}
            </Link>
          );
        })}

        <span
          aria-hidden="true"
          className="mx-1 h-4 w-px shrink-0 bg-ink/15"
        />

        <button
          type="button"
          disabled={isAutoplayLocked}
          onClick={handleActivateAutoplay}
          aria-label="Putar rekap kenangan 2026 secara otomatis"
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-[999px] bg-ink px-3.5 py-2 font-sans text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50 md:min-h-[36px]"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className="h-3.5 w-3.5 fill-current"
          >
            <path d="M4.2 2.8a.6.6 0 0 1 .9-.52l8.4 5.2a.6.6 0 0 1 0 1.04l-8.4 5.2a.6.6 0 0 1-.9-.52V2.8Z" />
          </svg>
          <span>{buttonLabel}</span>
        </button>

        <button
          type="button"
          disabled={isAutoplayLocked}
          onClick={() => setIsStudioOpen(true)}
          aria-label="Buka Recording Studio"
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-[999px] border border-ink/15 bg-white px-3 py-2 font-sans text-xs font-semibold text-ink transition-colors hover:bg-ink/5 disabled:opacity-50 md:min-h-[36px]"
        >
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full bg-[#B9382C]"
          />
          <span>Rekam</span>
        </button>
      </nav>
    </header>
  );
}
