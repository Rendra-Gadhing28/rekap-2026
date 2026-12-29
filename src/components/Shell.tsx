"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Navbar from "@/components/Navbar";
import YearPendant from "@/components/YearPendant";
import ZigzagBackdrop from "@/components/ZigzagBackdrop";
import CinematicAutoplay from "@/components/CinematicAutoplay";
import RecordingStudio from "@/components/RecordingStudio";
import { PageTransitionProvider } from "@/components/PageTransitionContext";
import { useAppStore } from "@/store/useAppStore";

function resolveMonthFromPath(pathname: string): number {
  if (pathname === "/") return 1;
  const match = pathname.match(/^\/bulan\/(\d+)$/);
  if (!match) return 1;
  const parsed = Number(match[1]);
  return parsed >= 1 && parsed <= 12 ? parsed : 1;
}

export default function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const setActiveMonth = useAppStore((s) => s.setActiveMonth);

  useEffect(() => {
    if (pathname !== "/") {
      setActiveMonth(resolveMonthFromPath(pathname));
    }
  }, [pathname, setActiveMonth]);

  return (
    <PageTransitionProvider>
      <ZigzagBackdrop />
      <Navbar />
      <YearPendant />
      <CinematicAutoplay />
      <RecordingStudio />
      <main id="main-content" className="relative z-10 flex flex-1 flex-col">
        {children}
      </main>
    </PageTransitionProvider>
  );
}
