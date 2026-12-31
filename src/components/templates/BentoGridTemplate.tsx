"use client";

import { useEffect, useMemo, useRef, useState, type Ref } from "react";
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
  /** Enables a featured hierarchy on the primary card when at least 4 photos are present. */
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

const COLUMN_GRID_CLASSES: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-4",
};

function resolveCardVariant(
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

function getCardAspectClass(
  variant: BentoCardSpan,
  baseAspectClass: string
): string {
  switch (variant) {
    case "featured":
      return "aspect-[4/5]";
    case "tall":
      return "aspect-[5/6]";
    case "wide":
    case "standard":
    default:
      return baseAspectClass;
  }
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
  const firstOddCardRef = useRef<HTMLElement>(null);
  const [columnCount, setColumnCount] = useState<number>(4);
  const [evenOffsetPx, setEvenOffsetPx] = useState<number | null>(null);

  const baseAspectClass =
    aspectRatio === "4:3"
      ? PHOTO_CARD_ASPECT.polaroid
      : PHOTO_CARD_ASPECT.primary;

  // Responsive column count: 4 on desktop, 3 on tablet, 2 on mobile
  useEffect(() => {
    const updateColumns = () => {
      const w = window.innerWidth;
      const target = w >= 1024 ? 4 : w >= 640 ? 3 : 2;
      const clamped = Math.max(1, Math.min(target, photos.length || 1));
      setColumnCount((prev) => (prev === clamped ? prev : clamped));
    };

    const rafId = requestAnimationFrame(updateColumns);
    window.addEventListener("resize", updateColumns, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", updateColumns);
    };
  }, [photos.length]);

  // Measure actual first-row card height in column 1 so even-indexed columns
  // align to ~50% of the preceding odd column's first card height.
  useEffect(() => {
    const firstCard = firstOddCardRef.current;
    if (!firstCard || columnCount < 2) return;

    const measureOffset = () => {
      const height = firstCard.getBoundingClientRect().height;
      if (height > 0) {
        const nextOffset = Math.round(height * 0.5);
        setEvenOffsetPx((prev) => (prev === nextOffset ? prev : nextOffset));
      }
    };

    const rafId = requestAnimationFrame(measureOffset);
    const observer = new ResizeObserver(measureOffset);
    observer.observe(firstCard);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [columnCount, photos.length, aspectRatio, highlightFeatured]);

  const columns = useMemo(() => {
    const cols: { photo: PhotoItem; index: number }[][] = Array.from(
      { length: columnCount },
      () => []
    );
    photos.forEach((photo, index) => {
      cols[index % columnCount].push({ photo, index });
    });
    return cols;
  }, [photos, columnCount]);

  if (photos.length === 0) {
    return null;
  }

  const gapClass = SPACING_CLASSES[spacing];
  const gridColsClass = COLUMN_GRID_CLASSES[columnCount] ?? "grid-cols-4";

  return (
    <div
      ref={gridRef}
      className={`mx-auto grid w-full items-start ${maxWidthClassName} ${gridColsClass} ${gapClass} ${className}`}
    >
      {columns.map((colItems, colIndex) => {
        // 1-based column number: 2, 4, 6... are even-indexed columns (colIndex 1, 3, 5...)
        const isEvenColumn = (colIndex + 1) % 2 === 0;
        const evenStyle =
          isEvenColumn && columnCount >= 2
            ? {
                paddingTop:
                  evenOffsetPx !== null
                    ? `${evenOffsetPx}px`
                    : "clamp(64px, 11vw, 136px)",
              }
            : undefined;

        return (
          <div
            key={colIndex}
            style={evenStyle}
            className={`flex min-w-0 flex-col ${gapClass}`}
          >
            {colItems.map(({ photo, index }) => {
              const variant = resolveCardVariant(
                photo,
                index,
                photos.length,
                arrangement,
                featuredPhotoId,
                highlightFeatured
              );
              const aspectClass = getCardAspectClass(variant, baseAspectClass);
              const captionText = photo.caption ?? photo.title;
              const isFirstOddCard = colIndex === 0 && index === 0;

              return (
                <figure
                  key={photo.id}
                  ref={isFirstOddCard ? firstOddCardRef : undefined}
                  className="group flex flex-col overflow-hidden rounded-[10px] bg-white p-1.5 shadow-sm"
                >
                  <div
                    className={`relative w-full overflow-hidden rounded-[6px] bg-paper ${aspectClass}`}
                  >
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      width={photo.width}
                      height={photo.height}
                      priority={index === 0}
                      sizes="(max-width: 639px) 44vw, (max-width: 1023px) 27vw, 18vw"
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
      })}
    </div>
  );
}
