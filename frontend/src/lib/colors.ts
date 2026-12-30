import type { ProductColor } from "./types";

/** Maximum number of colors a single product may offer. */
export const MAX_COLORS = 20;
/** Maximum length of a color name. */
export const MAX_COLOR_NAME_LENGTH = 40;

export type ColorParseError = "nameRequired" | "nameTooLong" | "hexInvalid" | "duplicate" | "tooMany";

export interface ParseColorsResult {
  colors: ProductColor[];
  error?: ColorParseError;
}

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

/** Parse the admin "one color per line" textarea (`Name` or `Name #hex`). */
export function parseColors(text: string): ParseColorsResult {
  const colors: ProductColor[] = [];
  const seen = new Set<string>();
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    let name = line;
    let hex: string | undefined;
    const parts = line.split(/\s+/);
    const last = parts[parts.length - 1];
    if (last.startsWith("#")) {
      const normalized = normalizeHex(last);
      if (!normalized) return { colors, error: "hexInvalid" };
      hex = normalized;
      name = line.slice(0, line.length - last.length).trim();
    }
    if (!name) return { colors, error: "nameRequired" };
    if (name.length > MAX_COLOR_NAME_LENGTH) return { colors, error: "nameTooLong" };
    const key = name.toLowerCase();
    if (seen.has(key)) return { colors, error: "duplicate" };
    if (colors.length >= MAX_COLORS) return { colors, error: "tooMany" };
    seen.add(key);
    colors.push(hex ? { name, hex } : { name });
  }
  return { colors };
}

/** Render saved colors back into the admin textarea format. */
export function formatColors(colors?: ProductColor[]): string {
  return (colors ?? []).map(color => (color.hex ? `${color.name} ${color.hex}` : color.name)).join("\n");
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
