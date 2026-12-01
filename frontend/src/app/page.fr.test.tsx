// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoEnglish, renderFr } from "@/test/frRender";

vi.mock("next/image", () => ({ default: (props: Record<string, unknown>) => <img {...props} /> }));
vi.mock("@/components/CustomerReviews", () => ({ default: () => <div data-testid="reviews" /> }));
vi.mock("@/components/FeaturedProducts", () => ({ default: () => <div data-testid="featured" /> }));

import Home from "./page";

beforeEach(() => localStorage.clear());

describe("home page in French", () => {
  it("renders with no known English marketing strings", () => {
    const { container } = renderFr(<Home />);
    expect(container.querySelector("[data-testid='featured']")).toBeTruthy();
    expectNoEnglish(container);
  });

  it("uses the French dictionary for the hero CTA", () => {
    const { container } = renderFr(<Home />);
    expect(container.textContent).toContain("Voir la collection");
    expect(container.textContent).toContain("Notre histoire");
  });
});
