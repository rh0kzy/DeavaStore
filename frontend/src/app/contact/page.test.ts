import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("contact page", () => {
  const source = readFileSync(new URL("./page.tsx", import.meta.url), "utf8");

  it("shows the shop's WhatsApp number", () => {
    expect(source).toContain("+213775291025");
  });

  it("links to the prefilled WhatsApp conversation", () => {
    expect(source).toContain("https://wa.me/213775291025");
    expect(source).toContain("href={WHATSAPP_URL}");
  });

  it("lets mobile visitors call the shop directly", () => {
    expect(source).toContain("tel:+213775291025");
    expect(source).toContain("href={TEL_URL}");
  });

  it("opens the chat link safely in a new tab", () => {
    expect(source).toContain('target="_blank"');
    expect(source).toContain('rel="noopener noreferrer"');
  });

  it("offers a clearly labelled WhatsApp CTA", () => {
    expect(source).toContain("Chat on WhatsApp");
    expect(source).toContain('aria-label="Chat on WhatsApp with Deava');
  });
});
