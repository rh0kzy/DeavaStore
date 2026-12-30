import type { ProductColor } from "./types";

export interface PaletteColor {
  /** Canonical (English) name stored on products, carts and orders. */
  name: string;
  nameFr: string;
  hex: string;
}

/** Preset colors the admin can enable on a product. */
export const COLOR_PALETTE: PaletteColor[] = [
  { name: "Black", nameFr: "Noir", hex: "#111111" },
  { name: "White", nameFr: "Blanc", hex: "#f4f1ea" },
  { name: "Ivory", nameFr: "Ivoire", hex: "#e9dfcc" },
  { name: "Silver", nameFr: "Argent", hex: "#c0c0c0" },
  { name: "Gold", nameFr: "Or", hex: "#d4af37" },
  { name: "Grey", nameFr: "Gris", hex: "#7a7a7a" },
  { name: "Red", nameFr: "Rouge", hex: "#b3261e" },
  { name: "Burgundy", nameFr: "Bordeaux", hex: "#6d1f2c" },
  { name: "Pink", nameFr: "Rose", hex: "#e8a0b4" },
  { name: "Lilac", nameFr: "Lilas", hex: "#b79fd0" },
  { name: "Blue", nameFr: "Bleu", hex: "#3b5b8c" },
  { name: "Green", nameFr: "Vert", hex: "#3f6f4e" },
];

/** Normalize a `#rgb` or `#rrggbb` string to lowercase `#rrggbb`; null when invalid. */
export function normalizeHex(raw: string): string | null {
  const match = raw.trim().match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (!match) return null;
  const digits = match[1].toLowerCase();
  const full = digits.length === 3
    ? digits.split("").map(digit => digit + digit).join("")
    : digits;
  return "#" + full;
}

/** Read the stored Firestore `colors` field defensively. */
export function readColors(value: unknown): ProductColor[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const colors: ProductColor[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== "object") continue;
    const rawName = (entry as { name?: unknown }).name;
    if (typeof rawName !== "string") continue;
    const name = rawName.trim();
    if (!name) continue;
    const rawHex = (entry as { hex?: unknown }).hex;
    const hex = typeof rawHex === "string" ? normalizeHex(rawHex) ?? undefined : undefined;
    colors.push(hex ? { name, hex } : { name });
  }
  return colors.length ? colors : undefined;
}

/** Match a palette entry by its English or French name (case-insensitive). */
export function paletteColor(name: string): PaletteColor | undefined {
  const key = name.trim().toLowerCase();
  return COLOR_PALETTE.find(c => c.name.toLowerCase() === key || c.nameFr.toLowerCase() === key);
}

/** Localized display label for a color stored on a product, cart line or order. */
export function colorLabel(lang: "en" | "fr", name: string): string {
  const color = paletteColor(name);
  if (!color) return name;
  return lang === "fr" ? color.nameFr : color.name;
}

/** Resolve selected color names (canonical or French) to stored product colors, in palette order. */
export function paletteSelection(names: string[]): ProductColor[] {
  const wanted = new Set<string>();
  for (const raw of names) {
    const match = paletteColor(raw);
    wanted.add(match ? match.name : raw);
  }
  return COLOR_PALETTE
    .filter(color => wanted.has(color.name))
    .map(color => ({ name: color.name, hex: color.hex }));
}
