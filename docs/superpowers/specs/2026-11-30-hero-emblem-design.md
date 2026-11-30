# 2026-11-30 — Animated hero necklace emblem

## Intent

Replace the hero’s script wordmark visual with a single, isolated necklace from the user’s flat-lay photo, presented as a beautiful animated emblem. The header keeps the Deava wordmark so the brand remains recognizable.

## Decisions

- Focal piece: the ornate silver bat pendant necklace supplied later as `/home/aymen/Downloads/Ornate Silver Bat Pendant Necklace.webp` (replacing the earlier heart-locket concept).
- Asset: a transparent PNG cropped from the supplied bat-pendant image, with the light background removed.
- Presentation: the necklace sits inside the existing circular wine-red radial glow, gently swaying like a hanging pendant.
- Motion: slow pendulum sway, a soft garnet glow pulse, and a few subtle floating sparkles. Motion is disabled under `prefers-reduced-motion`.
- Scope: hero artwork only; header logo, product photos, and layout structure stay unchanged.
- Technology: Next.js/React + the existing global CSS; no new dependencies.

## Approaches considered

1. **Whole photo panel** — rejected: too busy for a logo-like hero focal point.
2. **Single isolated necklace emblem** — chosen: strongest brand moment and matches the user’s request.
3. **CSS-drawn ornament** — rejected: loses the authenticity of the real product photo.

## Files expected to change

- `frontend/public/images/hero-necklace.png` (new transparent asset)
- `frontend/src/app/page.tsx`
- `frontend/src/app/globals.css`

## Non-goals

- Changing the header logo or other page sections.
- Adding product data or checkout changes.
- Adding heavy animation libraries.
