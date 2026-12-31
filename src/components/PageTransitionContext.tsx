"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { useLenis } from "@/components/LenisProvider";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useAppStore } from "@/store/useAppStore";

interface PageTransitionContextValue {
  navigateTo: (route: string, targetMonthId: number) => void;
  registerMonthScrollTarget: (monthId: number, scrollY: number) => void;
}

const PageTransitionContext = createContext<PageTransitionContextValue>({
  navigateTo: () => {},
  registerMonthScrollTarget: () => {},
});

export function usePageTransition() {
  return useContext(PageTransitionContext);
}

/**
 * Coordinates smooth scroll-based navigation across the 12-month stacked deck.
 * No overlay or decoy cards are used: each page itself is the flip card.
 */
export function PageTransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { lenis } = useLenis();
  const reducedMotion = useReducedMotion();
  const setActiveMonth = useAppStore((s) => s.setActiveMonth);
  const setIsProgrammaticJump = useAppStore((s) => s.setIsProgrammaticJump);
  const scrollTargetsRef = useRef<Record<number, number>>({});

  const registerMonthScrollTarget = useCallback(
    (monthId: number, scrollY: number) => {
      scrollTargetsRef.current[monthId] = scrollY;
    },
    []
  );

  const navigateTo = useCallback(
    (route: string, targetMonthId: number) => {
      if (pathname !== "/") {
        setActiveMonth(targetMonthId);
        router.push(`/?bulan=${targetMonthId}`);
        return;
      }

      const targetY = scrollTargetsRef.current[targetMonthId];
      if (typeof targetY === "number") {
        setIsProgrammaticJump(true);
        if (lenis && !reducedMotion) {
          lenis.scrollTo(targetY, {
            duration: 1.1,
            onComplete: () => setIsProgrammaticJump(false),
          });
        } else {
          window.scrollTo({
            top: targetY,
            behavior: reducedMotion ? "auto" : "smooth",
          });
          window.setTimeout(
            () => setIsProgrammaticJump(false),
            reducedMotion ? 50 : 700
          );
        }
        return;
      }

      router.push(route);
    },
    [lenis, pathname, reducedMotion, router, setActiveMonth, setIsProgrammaticJump]
  );

  return (
    <PageTransitionContext.Provider
      value={{ navigateTo, registerMonthScrollTarget }}
    >
      {children}
    </PageTransitionContext.Provider>
  );
}
