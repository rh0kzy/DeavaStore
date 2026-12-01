/**
 * French-render helpers for the bilingual EN/FR test suite.
 *
 * NOTE (2026-12-01): the scan test (`no-hardcoded-english.test.ts`) and the FR
 * rendering tests for checkout/admin-products are intentionally RED until
 * Pixel's source translation lands on main. Do not skip them — they are the
 * proof that the remaining English strings must be migrated to `t()`.
 */
import { render } from "@testing-library/react";
import { LanguageProvider } from "@/context/LanguageContext";

/** Render a component with the real LanguageProvider forced to French. */
export function renderFr(ui: React.ReactNode) {
  localStorage.setItem("deava-lang", "fr");
  return render(<LanguageProvider>{ui}</LanguageProvider>);
}

/** Known English UI strings that must never appear in a French render. */
export const ENGLISH_MARKERS = [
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
  "Create new product",
  "No products yet",
  "Try again",
  "Overview",
  "Admin area",
  "Sign in",
  "Password",
  "What our customers say",
  "Jewelry for every version of you.",
  "Add to cart",
  "Buy now",
  "Place order",
  "Continue shopping",
];

export function expectNoEnglish(container: HTMLElement, extra: string[] = []) {
  const text = container.textContent ?? "";
  const found = [...ENGLISH_MARKERS, ...extra].filter(phrase => text.includes(phrase));
  if (found.length) throw new Error(`French render still contains English: ${found.join(", ")}`);
}
