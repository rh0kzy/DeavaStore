import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * Non-regression guard for the bilingual EN/FR plan: once the source files
 * are migrated to `t()`, none of the known hard-coded English UI strings may
 * reappear. The dictionary and tests are excluded by construction (only the
 * explicit source list below is scanned).
 */
const SOURCE_FILES = [
  "app/page.tsx",
  "app/checkout/page.tsx",
  "app/contact/page.tsx",
  "app/login/page.tsx",
  "app/admin/page.tsx",
  "app/admin/orders/page.tsx",
  "app/admin/products/page.tsx",
  "components/AdminShell.tsx",
  "components/CustomerReviews.tsx",
  "components/Header.tsx",
  "components/PasswordField.tsx",
];

// 'WhatsApp' is deliberately absent: it is a proper noun kept in every language.
const KNOWN_ENGLISH = [
  "Handmade and curated",
  "Cash on delivery",
  "Order confirmed by phone",
  "Exchanges within 48h",
  "Made for the ones who wear black on purpose",
  "Admin log in",
  "Contact us",
  "No account needed",
  "Dashboard unavailable",
  "Quick actions",
  "Review orders",
  "Manage products",
  "Recent orders",
  "Total orders",
  "Total revenue",
  "Create new product",
  "No products yet",
  "Try again",
  "Close",
  "Cancel",
  "Edit",
  "Delete",
  "Overview",
  "Admin area",
  "Sign in",
  "Password",
  "What our customers say",
  "Jewelry for every version of you.",
  "Access denied",
  "Loading…",
  "Product not found",
  "Add to cart",
  "Buy now",
  "Place order",
  "Continue shopping",
  "Algerian number",
  "Search products",
  "Filter by category",
];

/** Strip line and block comments so commented-out text is not flagged. */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
}

/** Remove t("key") / t('key') arguments: dictionary keys are not UI copy. */
function stripTranslationCalls(source: string): string {
  return source.replace(/\bt\(\s*(["'`])[^"'`]*\1/g, "t(KEY)");
}

/**
 * Extract only user-visible literal text: JSX text nodes and quoted string
 * literals. Identifiers (`setPassword`, `PasswordField`) and URLs
 * (`https://wa.me/...`) are intentionally excluded — they are not UI copy.
 */
function visibleLiterals(source: string): string[] {
  const clean = stripTranslationCalls(stripComments(source));
  const out: string[] = [];
  // JSX text between tags (skip expressions inside braces).
  for (const match of clean.matchAll(/>([^<>{}]*)</g)) {
    const text = match[1].trim();
    if (text) out.push(text.replace(/&amp;/g, "&").replace(/&apos;/g, "'"));
  }
  // Quoted string literals in props and expressions, excluding non-copy
  // attributes (ids, class names, URLs, tech values such as autoComplete).
  for (const match of clean.matchAll(/(["'`])((?:(?!\1).)*)\1/g)) {
    const text = match[2].trim();
    if (!text) continue;
    if (/^https?:\/\//.test(text) || /^tel:/.test(text)) continue;
    if (/^(password|current-password|email|text|tel|submit|button)$/i.test(text)) continue;
    // Dictionary keys such as "admin.overview" are not UI copy.
    if (/^[a-z]+(\.[a-zA-Z][a-zA-Z]*)?$/.test(text)) continue;
    if (/^[a-z-]+$/.test(text) && !/\s/.test(text) && text === text.toLowerCase()) continue;
    out.push(text);
  }
  return out;
}

describe("no hard-coded English UI strings in source", () => {
  it("none of the known English strings remain in the migrated components", () => {
    const offenders: string[] = [];
    for (const file of SOURCE_FILES) {
      const literals = visibleLiterals(
        readFileSync(fileURLToPath(new URL(`../${file}`, import.meta.url)), "utf8"),
      );
      for (const phrase of KNOWN_ENGLISH) {
        const re = new RegExp(`(^|[^A-Za-z])${phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^A-Za-z]|$)`, "i");
        // A match counts only when the literal is the UI string itself (or
        // begins with it), not when it appears mid-sentence in an error text.
        if (literals.some(literal => re.test(literal) && literal.toLowerCase().startsWith(phrase.toLowerCase()))) {
          offenders.push(`${file}: "${phrase}"`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
