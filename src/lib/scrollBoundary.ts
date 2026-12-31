import type { DynamicDeckSegment } from "@/lib/contentGate";

export const SCROLL_BOUNDARY_EPSILON_PX = 2;
export const MAX_SINGLE_TICK_OVERSHOOT_PX = 240;

export interface ScrollResolution {
  segment: DynamicDeckSegment;
  segmentIndex: number;
  localPx: number;
  isAtStartBoundary: boolean;
  isAtContentEndBoundary: boolean;
  isInFlipPhase: boolean;
}

/**
 * Resolves the active segment, local scroll offset, and boundary flags
 * with floating-point tolerance and January/December clamping.
 */
export function resolveScrollPosition(
  segments: readonly DynamicDeckSegment[],
  rawScrollPx: number
): ScrollResolution | null {
  if (segments.length === 0) return null;

  const maxScroll = segments[segments.length - 1].endPx;
  const clampedPx = Math.max(0, Math.min(rawScrollPx, maxScroll));

  let segmentIndex = 0;
  for (let i = 0; i < segments.length; i++) {
    if (clampedPx >= segments[i].startPx - SCROLL_BOUNDARY_EPSILON_PX) {
      segmentIndex = i;
    }
  }

  const segment = segments[segmentIndex];
  const localPx = Math.max(0, clampedPx - segment.startPx);
  const isAtStartBoundary = localPx <= SCROLL_BOUNDARY_EPSILON_PX;
  const isAtContentEndBoundary =
    localPx >= segment.internalPx - SCROLL_BOUNDARY_EPSILON_PX;
  const isInFlipPhase =
    segment.flipPx > 0 &&
    localPx > segment.internalPx + SCROLL_BOUNDARY_EPSILON_PX &&
    clampedPx < segment.endPx - SCROLL_BOUNDARY_EPSILON_PX;

  return {
    segment,
    segmentIndex,
    localPx,
    isAtStartBoundary,
    isAtContentEndBoundary,
    isInFlipPhase,
  };
}

/**
 * Prevents fast momentum/flick scroll from skipping an entire page or
 * overshooting past a month boundary into the next month's content.
 * Returns the clamped target scrollY if an overshoot occurred, or null.
 */
export function detectBoundaryOvershoot(
  segments: readonly DynamicDeckSegment[],
  prevScrollPx: number,
  nextScrollPx: number
): number | null {
  if (segments.length === 0) return null;

  const prev = resolveScrollPosition(segments, prevScrollPx);
  const next = resolveScrollPosition(segments, nextScrollPx);
  if (!prev || !next) return null;

  // Forward overshoot: jumped across a month boundary by more than tolerance
  if (next.segmentIndex > prev.segmentIndex) {
    const targetSeg = segments[prev.segmentIndex + 1];
    if (nextScrollPx - targetSeg.startPx > MAX_SINGLE_TICK_OVERSHOOT_PX) {
      return targetSeg.startPx;
    }
  }

  // Backward overshoot: only clamp if a fast flick skipped more than one segment
  if (prev.segmentIndex - next.segmentIndex > 1) {
    const targetSeg = segments[prev.segmentIndex - 1];
    if (targetSeg.flipStartPx - nextScrollPx > MAX_SINGLE_TICK_OVERSHOOT_PX) {
      return targetSeg.flipStartPx;
    }
  }

  return null;
}
