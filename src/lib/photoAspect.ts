/**
 * Centralized aspect-ratio classes for photo cards across monthly templates.
 * Primary standard is 7:5; 4:3 is used where a taller frame fits the layout
 * better (e.g. Polaroid cards on MemoryTable).
 */
export const PHOTO_CARD_ASPECT = {
  primary: "aspect-[7/5]",
  polaroid: "aspect-[4/3]",
} as const;
