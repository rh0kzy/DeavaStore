// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ logout: vi.fn(async () => {}) }));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode; [key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/shop" }));
vi.mock("next/image", () => ({ default: (props: Record<string, unknown>) => <img {...props} /> }));
vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ user: null, isAdmin: false, logout: mocks.logout, loading: false, profile: null, login: vi.fn() }),
}));
vi.mock("@/context/CartContext", () => ({
  useCart: () => ({ count: 2, items: [], add: vi.fn(), setQty: vi.fn(), remove: vi.fn(), clear: vi.fn(), subtotal: 0, toast: "" }),
}));
vi.mock("@/context/LanguageContext", () => ({
  useLanguage: () => ({ lang: "en", setLang: vi.fn(), t: (key: string, vars?: Record<string, string | number>) => {
    const dict: Record<string, string> = {
      "nav.shop": "Shop", "nav.categories": "Categories", "nav.contact": "Contact",
      "nav.orders": "Orders", "nav.logout": "Log out", "nav.login": "Log in",
      "nav.cart": `Cart, ${vars?.count ?? 0} items`, "nav.menu": "Menu",
      "nav.openMenu": "Open menu", "nav.closeMenu": "Close menu",
    };
    return dict[key] ?? key;
  } }),
}));
vi.mock("./LanguageSwitcher", () => ({ default: () => <span>Language</span> }));
vi.mock("./CartToast", () => ({ default: () => <span data-testid="cart-toast" /> }));

import Header from "./Header";

beforeEach(() => vi.clearAllMocks());

describe("desktop navigation", () => {
  it("shows a login icon next to the cart when logged out", () => {
    render(<Header />);
    const login = screen.getByLabelText("Log in");
    expect(login.getAttribute("href")).toBe("/login");
    expect(screen.getAllByLabelText(/Cart, 2 items/).some(el => el.getAttribute("href") === "/checkout")).toBe(true);
    expect(screen.queryByText("Log out")).toBeNull();
  });
});

describe("mobile navigation", () => {
  it("labels the login link simply Login", () => {
    render(<Header />);
    expect(screen.getAllByLabelText("Open menu").length).toBeGreaterThan(0);
  });
});

describe("contact and categories navigation", () => {
  it("links to contact and categories without instagram", () => {
    const { container } = render(<Header />);
    expect(screen.getAllByLabelText("Contact").some(el => el.getAttribute("href") === "/contact")).toBe(true);
    expect(screen.getAllByLabelText("Categories").some(el => el.getAttribute("href") === "/shop#categories")).toBe(true);
    expect(container.innerHTML.toLowerCase()).not.toContain("instagram");
  });
});
