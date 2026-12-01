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
  "WhatsApp",
];

function source(file: string): string {
  return readFileSync(fileURLToPath(new URL(`../${file}`, import.meta.url)), "utf8");
}

describe("no hard-coded English UI strings in source", () => {
  it("none of the known English strings remain in the migrated components", () => {
    const offenders: string[] = [];
    for (const file of SOURCE_FILES) {
      const text = source(file);
      for (const phrase of KNOWN_ENGLISH) {
        if (text.includes(phrase)) offenders.push(`${file}: "${phrase}"`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
