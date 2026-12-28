"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
  // ponytail: exposed for scroll-length diagnostics (window.ScrollTrigger.getAll());
  // harmless on a personal site, drop if you ever mind it
  Object.assign(window, { gsap, ScrollTrigger });
}

export const MOTION_TIMING = {
  enterDuration: 0.9,
  wheelEnterDuration: 1.1,
  pendantDropDuration: 1.4,
  pendantSwingDuration: 4,
  photoZoomDuration: 0.8,
  cardShuffleDuration: 1.6,
  pageOpenDuration: 0.7,
} as const;

export const MOTION_EASE = {
  enter: "power2.out",
  pendantDrop: "bounce.out",
  pendantSwing: "sine.inOut",
  photoZoom: "cubic-bezier(.22,.61,.36,1)",
  cardShuffle: "power3.out",
  cardFlip: "back.out(1.2)",
  pageOpen: "power2.in",
} as const;

export { gsap, ScrollTrigger, useGSAP };
