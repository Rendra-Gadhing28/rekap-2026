"use client";

import { gsap } from "@/lib/gsap";

export interface VerticalFlipTargets {
  incomingCard: HTMLElement;
  outgoingCard: HTMLElement;
  incomingShadow?: HTMLElement | null;
  outgoingShade?: HTMLElement | null;
}

export const FLIP_3D_CONFIG = {
  perspectivePx: 1800,
  incomingStartYPercent: 104,
  incomingStartRotateX: -28,
  incomingStartRotateXMobile: -18,
  incomingStartScale: 0.96,
  outgoingEndScale: 0.965,
  outgoingEndY: -10,
} as const;

export function getResponsivePerspective(viewportWidth: number): number {
  if (viewportWidth < 768) return 1000;
  if (viewportWidth < 1024) return 1400;
  return FLIP_3D_CONFIG.perspectivePx;
}

/**
 * Sets the initial resting state of all cards in the vertical stack.
 * Card 0 starts flat and active; cards 1..N start parked below the viewport.
 */
export function initVerticalCardStack(
  cards: (HTMLElement | null)[],
  viewportWidth = 1280
) {
  const startRotateX =
    viewportWidth < 768
      ? FLIP_3D_CONFIG.incomingStartRotateXMobile
      : FLIP_3D_CONFIG.incomingStartRotateX;

  cards.forEach((card, index) => {
    if (!card) return;
    if (index === 0) {
      gsap.set(card, {
        yPercent: 0,
        y: 0,
        rotateX: 0,
        scale: 1,
        transformOrigin: "center bottom",
      });
    } else {
      gsap.set(card, {
        yPercent: FLIP_3D_CONFIG.incomingStartYPercent,
        y: 0,
        rotateX: startRotateX,
        scale: FLIP_3D_CONFIG.incomingStartScale,
        transformOrigin: "center bottom",
      });
    }
  });
}

/**
 * Creates a single controllable 0..1 GSAP timeline for flipping the incoming card
 * vertically from the bottom and stacking it on top of the outgoing card.
 * Supports both forward (0 -> 1) and backward (1 -> 0) scrubbing without fading out.
 */
export function createVerticalCardFlipTimeline(
  targets: VerticalFlipTargets
): gsap.core.Timeline {
  const { incomingCard, outgoingCard, incomingShadow, outgoingShade } = targets;
  const tl = gsap.timeline();

  tl.to(
    incomingCard,
    {
      yPercent: 0,
      rotateX: 0,
      scale: 1,
      duration: 1,
      ease: "power2.inOut",
    },
    0
  );

  tl.to(
    outgoingCard,
    {
      scale: FLIP_3D_CONFIG.outgoingEndScale,
      y: FLIP_3D_CONFIG.outgoingEndY,
      duration: 1,
      ease: "power2.inOut",
    },
    0
  );

  if (incomingShadow) {
    tl.fromTo(
      incomingShadow,
      { opacity: 0.25 },
      { opacity: 0.08, duration: 1, ease: "power2.out" },
      0
    );
  }

  if (outgoingShade) {
    tl.fromTo(
      outgoingShade,
      { opacity: 0 },
      { opacity: 0.14, duration: 1, ease: "power2.inOut" },
      0
    );
  }

  return tl;
}
