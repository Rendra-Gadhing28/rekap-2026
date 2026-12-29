import type { ContentGateStatus, DeckPageConfig } from "@/types/memory";

export const DEFAULT_FLIP_BUDGET_PX = 780;

export interface DynamicDeckSegment {
  month: DeckPageConfig;
  overflowY: number;
  interactionPx: number;
  internalPx: number;
  flipPx: number;
  startPx: number;
  flipStartPx: number;
  endPx: number;
}

export function getTemplateInteractionPx(
  month: DeckPageConfig,
  viewportWidth = 1280
): number {
  switch (month.template) {
    case "wheel":
      return month.id === 1 ? 1500 : 1200;
    case "stack":
      return Math.max(1200, Math.max(1, month.photos.length - 1) * 280);
    case "parallax":
    case "mosaic":
      return 960;
    case "film": {
      const estimatedTrackWidth = month.photos.length * (viewportWidth >= 768 ? 364 : 276) + 96;
      return Math.max(720, estimatedTrackWidth - viewportWidth);
    }
    case "table":
      return 420;
    case "ending":
      return 360;
  }
}

/**
 * Builds deterministic scroll segments where each page's internal budget
 * equals its actual vertical overflow (scrollHeight - viewportHeight) plus
 * its template-specific scroll interaction distance.
 */
export function buildDynamicDeckSegments(
  pages: readonly DeckPageConfig[],
  overflowMap: Record<string, number>,
  viewportWidth = 1280,
  flipBudgetPx = DEFAULT_FLIP_BUDGET_PX
): DynamicDeckSegment[] {
  return pages.reduce<DynamicDeckSegment[]>((acc, month, index) => {
    const startPx = acc.length > 0 ? acc[acc.length - 1].endPx : 0;
    const overflowY = Math.max(0, overflowMap[String(month.id)] ?? 0);
    const interactionPx = getTemplateInteractionPx(month, viewportWidth);
    const internalPx = Math.max(240, overflowY + interactionPx);
    const flipPx = index < pages.length - 1 ? flipBudgetPx : 0;
    const flipStartPx = startPx + internalPx;
    const endPx = flipStartPx + flipPx;

    acc.push({
      month,
      overflowY,
      interactionPx,
      internalPx,
      flipPx,
      startPx,
      flipStartPx,
      endPx,
    });
    return acc;
  }, []);
}

/**
 * Computes the Page Content Completion Gate status for the active segment
 * based on local scroll progress vs actual measured internalPx.
 */
export function computeContentGateStatus(
  localPx: number,
  internalPx: number,
  isFinalSegment: boolean
): ContentGateStatus {
  if (localPx <= 4) {
    return "content-active";
  }
  if (localPx < internalPx - 2) {
    return "content-in-progress";
  }
  return isFinalSegment ? "content-complete" : "flip-ready";
}
