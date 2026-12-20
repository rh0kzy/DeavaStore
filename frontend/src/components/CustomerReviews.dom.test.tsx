// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: ({ fill: _fill, ...props }: Record<string, unknown>) => <img {...props} />,
}));

import { LanguageProvider } from "@/context/LanguageContext";
import CustomerReviews from "./CustomerReviews";

beforeEach(() => {
  localStorage.clear();
});

describe("CustomerReviews", () => {
  it("shows the six customer photos and their real reviews", () => {
    render(<LanguageProvider><CustomerReviews /></LanguageProvider>);
    const images = screen.getAllByRole("img");
    expect(images).toHaveLength(6);
    expect(images[0].getAttribute("src")).toBe("/images/reviews/customer-jewelry.jpg");
    expect(screen.getByText(/commande bien reçuuu/i)).toBeTruthy();
    expect(screen.getByText(/i love it smm/i)).toBeTruthy();
    expect(screen.getByText(/y3tik sa7a/i)).toBeTruthy();
  });

  it("uses French alt text when the language is French", () => {
    localStorage.setItem("deava-lang", "fr");
    render(<LanguageProvider><CustomerReviews /></LanguageProvider>);
    expect(screen.getByAltText("Photo cliente du sac noir Deava")).toBeTruthy();
    expect(screen.getByText("Ce que disent nos clientes")).toBeTruthy();
  });
});
