import type { ProductOption } from "./types";

export const MAX_PRODUCT_OPTIONS = 5;
export const MAX_OPTION_NAME_LENGTH = 60;

/** Read stored Firestore product options defensively (name + photo required). */
export function readOptions(value: unknown): ProductOption[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const options: ProductOption[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== "object") continue;
    const rawName = (entry as { name?: unknown }).name;
    const rawImage = (entry as { imageUrl?: unknown; image?: unknown }).imageUrl
      ?? (entry as { image?: unknown }).image;
    if (typeof rawName !== "string" || !rawName.trim()) continue;
    if (typeof rawImage !== "string" || !rawImage.trim()) continue;
    options.push({ name: rawName.trim(), imageUrl: rawImage.trim() });
  }
  return options.length ? options : undefined;
}
