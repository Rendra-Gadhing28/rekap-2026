"use client";

import Link from "next/link";
import { getAllMonthNavItems } from "@/data/months";
import { usePageTransition } from "@/components/PageTransitionContext";
import { useAppStore } from "@/store/useAppStore";

const navItems = getAllMonthNavItems();

export default function Navbar() {
  const { navigateTo } = usePageTransition();
  const activeMonth = useAppStore((s) => s.activeMonth);
  const isEndingActive = useAppStore((s) => s.activeDeckId === "ending");

  return (
    <header className="pointer-events-none fixed inset-x-0 top-3 z-40 flex justify-center px-3">
      <nav
        aria-label="Navigasi bulan 2026"
        className="pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-[999px] border border-ink/10 bg-paper/85 p-2 shadow-sm backdrop-blur-md"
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
      </nav>
    </header>
  );
}
