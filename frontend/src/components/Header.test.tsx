// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  logout: vi.fn(async () => {}),
  auth: { isAdmin: false, user: null as { email: string } | null },
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode; [key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/shop" }));
vi.mock("next/image", () => ({ default: (props: Record<string, unknown>) => <img {...props} /> }));
vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ user: mocks.auth.user, isAdmin: mocks.auth.isAdmin, logout: mocks.logout, loading: false, login: vi.fn(), changePassword: vi.fn() }),
}));
vi.mock("@/context/CartContext", () => ({
  useCart: () => ({ count: 2, items: [], add: vi.fn(), setQty: vi.fn(), remove: vi.fn(), clear: vi.fn(), subtotal: 0, toast: "" }),
}));
import { translate, type TranslationKey } from "@/lib/i18n";

vi.mock("@/context/LanguageContext", () => ({
  useLanguage: () => ({
    lang: "en",
    setLang: vi.fn(),
    t: (key: string, vars?: Record<string, string | number>) =>
      translate("en", key as TranslationKey, vars),
    tp: <T,>(p: T) => p,
    tc: <T,>(c: T) => c,
    ts: <T,>(s: T) => s,
  }),
}));
vi.mock("./LanguageSwitcher", () => ({ default: () => <span>Language</span> }));
vi.mock("./CartToast", () => ({ default: () => <span data-testid="cart-toast" /> }));

import Header from "./Header";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth.isAdmin = false;
  mocks.auth.user = null;
});

describe("desktop navigation", () => {
  it("shows shopping links and the cart for visitors without any account links", () => {
    const { container } = render(<Header />);
    const desktop = container.querySelector(".desktop-nav")!;
    expect(screen.getAllByLabelText("Shop").length).toBeGreaterThan(0);
    expect(desktop.querySelector("a[href='/'], a[href='/shop']")).not.toBeNull();
    expect(screen.getAllByLabelText(/Cart, 2 items/).some(el => el.getAttribute("href") === "/checkout")).toBe(true);
    expect(container.querySelector("a[href='/login']")).toBeNull();
    expect(container.querySelector("a[href='/signup']")).toBeNull();
    expect(container.querySelector("a[href='/orders']")).toBeNull();
    expect(container.querySelector("a[href='/settings']")).toBeNull();
    expect(container.textContent).not.toContain("Log out");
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

describe("mobile menu", () => {
  it("keeps only shopping links for visitors, with no account links", () => {
    const { container } = render(<Header />);
    fireEvent.click(container.querySelector<HTMLButtonElement>(".menu-toggle")!);
    const sheet = container.querySelector(".mobile-menu")!;
    const hrefs = Array.from(sheet.querySelectorAll("a")).map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("/shop");
    expect(hrefs).toContain("/shop#categories");
    expect(hrefs).toContain("/contact");
    expect(hrefs).toContain("/checkout");
    expect(hrefs).not.toContain("/orders");
    expect(hrefs).not.toContain("/settings");
    expect(hrefs).not.toContain("/admin");
    expect(hrefs).not.toContain("/login");
    expect(hrefs).not.toContain("/signup");
    expect(sheet.querySelector("a.login-mini")).toBeNull();
    expect(Array.from(sheet.querySelectorAll("button")).some((b) => b.textContent === "Log out")).toBe(false);
  });

  it("shows the cart in the mobile bar and no orders shortcut", () => {
    const { container } = render(<Header />);
    const bar = container.querySelector(".mobile-actions")!;
    expect(bar.querySelector("a.orders-mini")).toBeNull();
    expect(bar.querySelector("a.cart-mini")).not.toBeNull();
  });
});

describe("admin navigation", () => {
  it("shows the admin link and logout on desktop for admins, without customer links", () => {
    mocks.auth.isAdmin = true;
    mocks.auth.user = { email: "admin@example.com" };
    const { container } = render(<Header />);
    const desktop = container.querySelector(".desktop-nav")!;
    expect(desktop.querySelector("a[href='/admin']")).not.toBeNull();
    expect(desktop.querySelector("a[href='/orders']")).toBeNull();
    expect(desktop.querySelector("a[href='/settings']")).toBeNull();
    expect(Array.from(desktop.querySelectorAll("button")).some((b) => b.textContent === "Log out")).toBe(true);
    expect(container.querySelector("a[href='/login']")).toBeNull();
  });

  it("keeps admin links out of the mobile sheet nav but offers logout in the footer", () => {
    mocks.auth.isAdmin = true;
    mocks.auth.user = { email: "admin@example.com" };
    const { container } = render(<Header />);
    fireEvent.click(container.querySelector<HTMLButtonElement>(".menu-toggle")!);
    const sheet = container.querySelector(".mobile-menu")!;
    const sheetNavHrefs = Array.from(sheet.querySelectorAll("nav a")).map((a) => a.getAttribute("href"));
    expect(sheetNavHrefs).not.toContain("/admin");
    expect(sheetNavHrefs).not.toContain("/orders");
    expect(sheet.querySelector("button[aria-label='Log out']")).not.toBeNull();
  });

  it("does not show admin links for a non-admin signed-in user", () => {
    mocks.auth.user = { email: "someone@example.com" };
    const { container } = render(<Header />);
    expect(container.querySelector(".desktop-nav a[href='/admin']")).toBeNull();
    expect(container.querySelector("a[href='/orders']")).toBeNull();
    expect(container.querySelector("a[href='/settings']")).toBeNull();
  });
});
