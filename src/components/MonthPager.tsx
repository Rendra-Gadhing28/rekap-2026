"use client";

import Link from "next/link";
import { getMonthById } from "@/data/months";
import { usePageTransition } from "@/components/PageTransitionContext";

interface MonthPagerProps {
  currentMonthId: number;
}

export default function MonthPager({ currentMonthId }: MonthPagerProps) {
  const { navigateTo } = usePageTransition();
  const prevMonth = currentMonthId > 1 ? getMonthById(currentMonthId - 1) : undefined;
  const nextMonth = currentMonthId < 12 ? getMonthById(currentMonthId + 1) : undefined;

  if (!prevMonth && !nextMonth) return null;

  return (
    <nav
      aria-label="Navigasi antar bulan"
      className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 pb-16 md:px-12"
    >
      {prevMonth ? (
        <Link
          href={prevMonth.route}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            navigateTo(prevMonth.route, prevMonth.id);
          }}
          className="inline-flex min-h-[44px] items-center rounded-[999px] border border-ink/15 bg-paper/80 px-5 py-2 font-sans text-sm font-semibold text-ink transition-colors hover:bg-paper"
        >
          Sebelumnya: {prevMonth.name}
        </Link>
      ) : (
        <span />
      )}

      {nextMonth && (
        <Link
          href={nextMonth.route}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            navigateTo(nextMonth.route, nextMonth.id);
          }}
          className="inline-flex min-h-[44px] items-center rounded-[999px] bg-ink px-5 py-2 font-sans text-sm font-semibold text-white transition-opacity hover:opacity-90"
        >
          Berikutnya: {nextMonth.name}
        </Link>
      )}
    </nav>
  );
}
