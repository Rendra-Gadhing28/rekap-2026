"use client";

import type { Ref } from "react";
import Image from "next/image";
import { PHOTO_CARD_ASPECT } from "@/lib/photoAspect";
import type { PhotoItem } from "@/types/memory";

export type BentoCardSpan = "featured" | "wide" | "tall" | "standard";

export type BentoSpacing = "compact" | "comfortable" | "spacious";

export type BentoAspectOption = "7:5" | "4:3";

export interface BentoGridTemplateProps {
  /** Dynamic photo collection (compatible with PhotoItem[] manifests). */
  photos: readonly PhotoItem[];
  /** Optional per-photo span overrides keyed by photo.id. */
  arrangement?: Partial<Record<string, BentoCardSpan>>;
  /** Optional featured photo ID; defaults to the first photo when highlightFeatured is true. */
  featuredPhotoId?: string;
  /** Enables a 2x2 featured card when at least 4 photos are present. */
  highlightFeatured?: boolean;
  /** Aspect ratio standard for standard cards: 7:5 (primary) or 4:3 (alternative). */
  aspectRatio?: BentoAspectOption;
  /** Configurable grid gap scale. */
  spacing?: BentoSpacing;
  /** Displays subtle photo captions below/inside cards when provided. */
  showCaptions?: boolean;
  /** Optional proportional max-width class to preserve surrounding whitespace. */
  maxWidthClassName?: string;
  /** Optional extra classes on the grid container. */
  className?: string;
  /** Optional ref for parent scroll/timeline choreography (e.g. GSAP). */
  gridRef?: Ref<HTMLDivElement>;
}

const SPACING_CLASSES: Record<BentoSpacing, string> = {
  compact: "gap-2.5 md:gap-3",
  comfortable: "gap-3.5 md:gap-4",
  spacious: "gap-4 md:gap-6",
};

const SPAN_CLASSES: Record<BentoCardSpan, string> = {
  featured: "col-span-2 row-span-1 sm:col-span-2 sm:row-span-2",
  wide: "col-span-2 row-span-1",
  tall: "col-span-1 row-span-2",
  standard: "col-span-1 row-span-1",
};

function resolveCardSpan(
  photo: PhotoItem,
  index: number,
  total: number,
  arrangement?: Partial<Record<string, BentoCardSpan>>,
  featuredPhotoId?: string,
  highlightFeatured = true
): BentoCardSpan {
  const explicit = arrangement?.[photo.id];
  if (explicit) return explicit;

  if (total <= 3) {
    return "standard";
  }

  const isFeatured =
    highlightFeatured &&
    total >= 4 &&
    (featuredPhotoId ? photo.id === featuredPhotoId : index === 0);

  if (isFeatured) {
    return "featured";
  }

  const ratio = photo.width / Math.max(photo.height, 1);
  if (ratio >= 1.35) return "wide";
  if (ratio <= 0.78) return "tall";

  return "standard";
}

export default function BentoGridTemplate({
  photos,
  arrangement,
  featuredPhotoId,
  highlightFeatured = true,
  aspectRatio = "7:5",
  spacing = "comfortable",
  showCaptions = false,
  maxWidthClassName = "max-w-[min(92vw,1040px)]",
  className = "",
  gridRef,
}: BentoGridTemplateProps) {
  if (photos.length === 0) {
    return null;
  }

  const baseAspectClass =
    aspectRatio === "4:3"
      ? PHOTO_CARD_ASPECT.polaroid
      : PHOTO_CARD_ASPECT.primary;

  const isSmallCollection = photos.length <= 3;

  return (
    <div
      ref={gridRef}
      className={`mx-auto grid w-full ${maxWidthClassName} grid-flow-dense grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 ${
        isSmallCollection
          ? "auto-rows-auto"
          : "auto-rows-[minmax(120px,18dvh)] md:auto-rows-[minmax(136px,20dvh)]"
      } ${SPACING_CLASSES[spacing]} ${className}`}
    >
      {photos.map((photo, index) => {
        const span = resolveCardSpan(
          photo,
          index,
          photos.length,
          arrangement,
          featuredPhotoId,
          highlightFeatured
        );
        const spanClass = SPAN_CLASSES[span];
        const useFixedAspect = isSmallCollection || span === "standard";
        const captionText = photo.caption ?? photo.title;

        return (
          <figure
            key={photo.id}
            className={`group flex flex-col overflow-hidden rounded-[10px] bg-white p-1.5 shadow-sm ${spanClass}`}
          >
            <div
              className={`relative w-full overflow-hidden rounded-[6px] bg-paper ${
                useFixedAspect ? baseAspectClass : "h-full min-h-[120px] flex-1"
              }`}
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                priority={index === 0}
                style={{
                  objectPosition: photo.focalPoint ?? "50% 35%",
                }}
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
            </div>

            {showCaptions && captionText && (
              <figcaption className="mt-1.5 truncate px-1 font-sans text-xs text-slate">
                {captionText}
              </figcaption>
            )}
          </figure>
        );
      })}
    </div>
  );
}
