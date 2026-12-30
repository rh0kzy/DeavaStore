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
  it("shows category, contact and cart links plus an admin login icon for visitors", () => {
    const { container } = render(<Header />);
    const desktop = container.querySelector(".desktop-nav")!;
    expect(desktop.querySelector("a[href='/shop']")).toBeNull();
    expect(screen.queryByLabelText("Shop")).toBeNull();
    expect(desktop.querySelector("a[href='/shop#categories']")).not.toBeNull();
    expect(screen.getAllByLabelText(/Cart, 2 items/).some(el => el.getAttribute("href") === "/checkout")).toBe(true);
    const adminLogin = screen.getByLabelText("Admin login");
    expect(adminLogin.getAttribute("href")).toBe("/login");
    expect(container.querySelector("a[href='/signup']")).toBeNull();
    expect(container.querySelector("a[href='/orders']")).toBeNull();
    expect(container.querySelector("a[href='/settings']")).toBeNull();
    expect(container.textContent).not.toContain("Log out");
  });
});

describe("contact and categories navigation", () => {
  it("links to contact and categories only (no duplicate shop link) without instagram", () => {
    const { container } = render(<Header />);
    expect(screen.getAllByLabelText("Contact").some(el => el.getAttribute("href") === "/contact")).toBe(true);
    expect(screen.getAllByLabelText("Categories").some(el => el.getAttribute("href") === "/shop#categories")).toBe(true);
    expect(container.querySelector("a[href='/shop']")).toBeNull();
    expect(container.innerHTML.toLowerCase()).not.toContain("instagram");
  });
});

describe("mobile menu", () => {
  it("keeps shopping links in the nav and an admin login icon in the footer", () => {
    const { container } = render(<Header />);
    fireEvent.click(container.querySelector<HTMLButtonElement>(".menu-toggle")!);
    const sheet = container.querySelector(".mobile-menu")!;
    const navHrefs = Array.from(sheet.querySelectorAll("nav a")).map((a) => a.getAttribute("href"));
    expect(navHrefs).not.toContain("/shop");
    expect(navHrefs).toContain("/shop#categories");
    expect(navHrefs).toContain("/contact");
    expect(navHrefs).toContain("/checkout");
    expect(navHrefs).not.toContain("/orders");
    expect(navHrefs).not.toContain("/settings");
    expect(navHrefs).not.toContain("/admin");
    expect(navHrefs).not.toContain("/login");
    expect(navHrefs).not.toContain("/signup");
    const login = sheet.querySelector<HTMLAnchorElement>("a.login-mini");
    expect(login).not.toBeNull();
    expect(login!.getAttribute("href")).toBe("/login");
    expect(login!.getAttribute("aria-label")).toBe("Admin login");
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
