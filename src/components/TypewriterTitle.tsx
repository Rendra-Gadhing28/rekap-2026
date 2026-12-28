"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";

interface TypewriterTitleProps {
  text: string;
  startDelayMs?: number;
  className?: string;
}

export default function TypewriterTitle({
  text,
  startDelayMs = 900,
  className = "",
}: TypewriterTitleProps) {
  const reducedMotion = useReducedMotion();
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    if (reducedMotion) return;

    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout>;

    const typeNext = (index: number) => {
      if (cancelled || index > text.length) return;
      setVisibleCount(index);
      if (index < text.length) {
        const delay = 70 + Math.floor(Math.random() * 80);
        timeoutId = setTimeout(() => typeNext(index + 1), delay);
      }
    };

    timeoutId = setTimeout(() => typeNext(1), startDelayMs);

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [text, startDelayMs, reducedMotion]);

  const shownText = reducedMotion ? text : text.slice(0, visibleCount);

  return (
    <h1 className={className} aria-label={text}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{shownText}</span>
      {!reducedMotion && visibleCount < text.length && (
        <span
          aria-hidden="true"
          className="ml-1 inline-block h-[0.85em] w-[3px] animate-pulse bg-current align-baseline"
        />
      )}
    </h1>
  );
}
