import type { MonthConfig, TemplateKind } from "@/types/memory";

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

const VALID_TEMPLATES: readonly TemplateKind[] = [
  "wheel",
  "parallax",
  "stack",
  "table",
  "film",
  "mosaic",
  "ending",
];

/**
 * Lightweight compile/runtime validator for 12-month memory collections.
 */
export function validateMonths(months: readonly MonthConfig[]): ValidationResult {
  const errors: string[] = [];
  const seenMonthIds = new Set<number>();
  const seenPhotoIds = new Set<string>();

  if (months.length !== 12) {
    errors.push(`Expected 12 months, received ${months.length}.`);
  }

  months.forEach((month, index) => {
    const expectedId = index + 1;
    if (month.id !== expectedId) {
      errors.push(`Month at index ${index} has id ${month.id}, expected ${expectedId}.`);
    }

    if (seenMonthIds.has(month.id)) {
      errors.push(`Duplicate month id: ${month.id}.`);
    }
    seenMonthIds.add(month.id);

    if (!VALID_TEMPLATES.includes(month.template)) {
      errors.push(`Invalid template "${month.template}" on month ${month.id}.`);
    }

    if (month.template === "ending") {
      errors.push(`Month ${month.id} cannot use template "ending"; ending is a separate page.`);
    }

    if (month.templateConfig && month.templateConfig.kind !== month.template) {
      errors.push(
        `Template config mismatch on month ${month.id}: "${month.templateConfig.kind}" vs "${month.template}".`
      );
    }

    month.photos.forEach((photo) => {
      if (!photo.src || photo.src.trim() === "") {
        errors.push(`Photo "${photo.id}" in month ${month.id} is missing src.`);
      }
      if (seenPhotoIds.has(photo.id)) {
        errors.push(`Duplicate photo id: "${photo.id}".`);
      }
      seenPhotoIds.add(photo.id);
    });
  });

  return {
    valid: errors.length === 0,
    errors,
  };
}
