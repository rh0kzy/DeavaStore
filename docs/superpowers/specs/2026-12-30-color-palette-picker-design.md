# Product colors — admin palette picker — design

2026-12-30

## Intent

Replace the admin "Colors" textarea with a simple control the store owner asked for: a "Colors available" checkbox, then 12 preset color circles to tap; only selected colors appear to customers.

## Design

- `lib/colors.ts`: `COLOR_PALETTE` of 12 preset colors (English + French label + hex): Black/Noir, White/Blanc, Ivory/Ivoire, Silver/Argent, Gold/Or, Grey/Gris, Red/Rouge, Burgundy/Bordeaux, Pink/Rose, Lilac/Lilas, Blue/Bleu, Green/Vert. Helpers `paletteColor`, `colorLabel(lang, name)`, `paletteSelection(names)`; keep `readColors` / `normalizeHex`.
- Product storage stays `colors: { name, hex }[]` with canonical English palette names (no Firestore rules change). Products without colors behave as before.
- Admin product form: checkbox `admin.colorsAvailable` ("Colors available" / "Couleurs disponibles"). When checked, shows 12 circular buttons (`aria-pressed`) using localized palette names; tapping toggles selection. If checked with no selection, saving shows `admin.colorsRequired`. Unchecking hides the palette and clears saved colors on save.
- Customer-facing labels are localized via `colorLabel`: card swatch titles, product page color picker, checkout cart line, admin order detail. Stored cart/order color remains the canonical name.

## Verification

- Updated `colors.test.ts` (palette, labels, selection, readColors) and `admin/products/page.colors.dom.test.tsx` (checkbox, 12 circles, toggle, save, empty-selection error, disabled state).
- Full frontend tests, `tsc --noEmit`, `next build`; commit + push main.
