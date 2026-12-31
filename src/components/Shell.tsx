"use client";

import dynamic from "next/dynamic";
import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Navbar from "@/components/Navbar";
import YearPendant from "@/components/YearPendant";
import ZigzagBackdrop from "@/components/ZigzagBackdrop";

const CinematicAutoplay = dynamic(
  () => import("@/components/CinematicAutoplay"),
  { ssr: false },
);
const RecordingStudio = dynamic(
  () => import("@/components/RecordingStudio"),
  { ssr: false },
);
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
  const shouldMountAutoplay = useAppStore((s) => s.autoplayStatus !== "idle");
  const shouldMountStudio = useAppStore(
    (s) => s.isStudioOpen || s.recordingState !== "idle"
  );

  useEffect(() => {
    setActiveMonth(resolveMonthFromPath(pathname));
  }, [pathname, setActiveMonth]);

  return (
    <PageTransitionProvider>
      <ZigzagBackdrop />
      <Navbar />
      <YearPendant />
      {shouldMountAutoplay && <CinematicAutoplay />}
      {shouldMountStudio && <RecordingStudio />}
      <main id="main-content" className="relative z-10 flex flex-1 flex-col">
        {children}
      </main>
    </PageTransitionProvider>
  );
}
