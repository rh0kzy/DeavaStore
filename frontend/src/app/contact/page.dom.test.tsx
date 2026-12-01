// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { translate, type TranslationKey } from "@/lib/i18n";

vi.mock("@/context/LanguageContext", () => ({
  useLanguage: () => ({
    lang: "en",
    setLang: vi.fn(),
    t: (key: string, vars?: Record<string, string | number>) =>
      translate("en", key as TranslationKey, vars),
    tp: <T,>(p: T) => p,
    tc: <T,>(c: T) => c,
  }),
}));

import Contact from "./page";

function links() {
  return Array.from(document.querySelectorAll("a"));
}

describe("contact page", () => {
  it("shows the shop's WhatsApp number as a tel: link", () => {
    render(<Contact />);
    const tel = links().find(a => a.getAttribute("href") === "tel:+213775291025");
    expect(tel).toBeTruthy();
    expect(tel?.textContent).toContain("+213 7 75 29 10 25");
  });

  it("links to the prefilled WhatsApp conversation", () => {
    render(<Contact />);
    const wa = links().find(a => a.getAttribute("href")?.startsWith("https://wa.me/213775291025"));
    expect(wa).toBeTruthy();
  });

  it("opens the chat link safely in a new tab", () => {
    render(<Contact />);
    const wa = links().find(a => a.getAttribute("href")?.startsWith("https://wa.me/"));
    expect(wa?.getAttribute("target")).toBe("_blank");
    expect(wa?.getAttribute("rel")).toContain("noopener");
    expect(wa?.getAttribute("rel")).toContain("noreferrer");
  });

  it("offers a clearly labelled WhatsApp CTA", () => {
    render(<Contact />);
    const cta = screen.getAllByLabelText(/Chat on WhatsApp with Deava/)[0];
    expect(cta.textContent).toContain("Chat on WhatsApp");
  });
});
