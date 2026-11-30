# Animated Hero Necklace Emblem Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the hero’s script wordmark visual with an animated, background-free necklace emblem isolated from the user’s photo.

**Architecture:** Generate a transparent PNG from the supplied flat-lay photo, swap the hero image source, and extend the existing global CSS with a pendant-specific sway, glow pulse, and sparkle layer. The header logo and all other sections remain unchanged.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, existing global CSS, image generation/editing tool.

**Spec:** `docs/superpowers/specs/2026-11-30-hero-emblem-design.md`

## Global Constraints

- Keep the header wordmark `/images/deava-logo.png` unchanged.
- Keep the existing hero grid, copy, and CTAs.
- Use only CSS animation; add no animation dependency.
- Respect `prefers-reduced-motion`.
- Keep the new asset under `frontend/public/images/`.

## Review Focus

- Transparent background around the necklace, no visible light-fabric remnants.
- Necklace remains recognizably the ornate heart locket from the source photo.
- Animation is slow and elegant, not distracting; reduced-motion disables it.
- Responsive sizing on desktop and mobile; no horizontal overflow.
- Header logo remains the Deava script, not the necklace.

---

### Task 1: Create the isolated necklace asset

**Files:**
- Create: `frontend/public/images/hero-necklace.png`
- Source: `/tmp/opencode/deava-reference.jpg`

**Interfaces:**
- Produces: a transparent PNG of the ornate silver heart locket, cropped to the chain and pendant, suitable for display at 420px width.

- [ ] **Step 1: Edit the source image**

Use the image editing tool with `/tmp/opencode/deava-reference.jpg` as the source. Prompt: isolate the ornate silver heart locket with filigree near the centre-right of the photo; keep its chain, silver metal, and fine details; remove the light fabric background completely; output a transparent PNG, centred, with generous clear margin and no other jewellery.

- [ ] **Step 2: Verify the asset**

Open the generated PNG and confirm the background is transparent, the heart locket is intact, and no other pieces are visible.

- [ ] **Step 3: Commit**

```bash
git add frontend/public/images/hero-necklace.png
git commit -m "assets: isolated hero necklace emblem"
```

### Task 2: Wire the emblem into the hero

**Files:**
- Modify: `frontend/src/app/page.tsx`

**Interfaces:**
- Consumes: `/images/hero-necklace.png`
- Produces: hero visual markup with the necklace image and decorative sparkle elements.

- [ ] **Step 1: Replace the hero image and add motion layers**

In the `.glow` block, replace `<img src="/images/deava-logo.png" alt="Deava" />` with `<img src="/images/hero-necklace.png" alt="Ornate Deava heart locket necklace" />`. Wrap the visual in `.brand` as before and add two empty decorative spans with class `sparkle sparkle-a` and `sparkle sparkle-b` inside `.glow`.

- [ ] **Step 2: Verify build**

Run: `cd frontend && npm run build`
Expected: build succeeds.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/app/page.tsx
git commit -m "feat: use necklace emblem in hero"
```

### Task 3: Animate and polish the emblem

**Files:**
- Modify: `frontend/src/app/globals.css`

**Interfaces:**
- Consumes: markup classes from Task 2: `.brand`, `.glow`, `.sparkle`, `.sparkle-a`, `.sparkle-b`.

- [ ] **Step 1: Add pendant animation CSS**

Replace the existing `.hero .brand` and `.hero .brand img` rules with pendant-specific rules: width `min(400px, 100%)`, transform origin near the top centre, sway animation `pendulum 7s ease-in-out infinite`, and a soft drop-shadow. Add a subtle radial halo behind the image via the existing `.glow` background.

- [ ] **Step 2: Add sparkle and glow-pulse CSS**

Position `.sparkle` as tiny 3px dots inside `.glow`, with `.sparkle-a` and `.sparkle-b` at different offsets and delayed `twinkle` animations. Add a `glow-pulse` animation to `.glow` that gently changes box-shadow opacity. Define `@keyframes pendulum`, `@keyframes twinkle`, and `@keyframes glow-pulse`.

- [ ] **Step 3: Verify reduced motion and responsive layout**

Ensure the existing `@media (prefers-reduced-motion: reduce)` rule disables all new animations. At 390px width, the `.glow` block remains `min(300px, 78%)`, centred, with no overflow.

- [ ] **Step 4: Verify build**

Run: `cd frontend && npm run build`
Expected: build succeeds.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/app/globals.css
git commit -m "feat: animate hero necklace emblem"
```
