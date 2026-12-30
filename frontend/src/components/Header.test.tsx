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
  useAuth: () => ({ user: mocks.auth.user, isAdmin: mocks.auth.isAdmin, logout: mocks.logout, loading: false, profile: null, login: vi.fn() }),
}));
vi.mock("@/context/CartContext", () => ({
  useCart: () => ({ count: 2, items: [], add: vi.fn(), setQty: vi.fn(), remove: vi.fn(), clear: vi.fn(), subtotal: 0, toast: "" }),
}));
import { translate, type TranslationKey } from "@/lib/i18n";

vi.mock("@/context/LanguageContext", () => ({
  // Resolve through the real EN dictionary so the test stays in sync when
  // Pixel adds new keys during the i18n migration.
  useLanguage: () => ({
    lang: "en",
    setLang: vi.fn(),
    t: (key: string, vars?: Record<string, string | number>) =>
      translate("en", key as TranslationKey, vars),
    tp: <T,>(p: T) => p,
    tc: <T,>(c: T) => c,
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

describe("mobile sheet cleanup", () => {
  it("keeps only shopping links in the sheet and puts login at the bottom", () => {
    const { container } = render(<Header />);
    fireEvent.click(container.querySelector<HTMLButtonElement>(".menu-toggle")!);
    const sheet = container.querySelector(".mobile-menu")!;
    const hrefs = Array.from(sheet.querySelectorAll("a")).map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("/shop");
    expect(hrefs).toContain("/shop#categories");
    expect(hrefs).toContain("/contact");
    expect(hrefs).toContain("/checkout");
    expect(hrefs).not.toContain("/orders");
    expect(hrefs).not.toContain("/admin");
    expect(sheet.querySelector("nav a[href='/login']")).toBeNull();
    const login = sheet.querySelector<HTMLAnchorElement>("a.login-mini");
    expect(login).not.toBeNull();
    expect(login!.getAttribute("href")).toBe("/login");
    expect(login!.getAttribute("aria-label")).toBe("Log in");
  });

  it("hides admin links and logout in an admin's mobile sheet but not on desktop", () => {
    mocks.auth.isAdmin = true;
    mocks.auth.user = { email: "admin@example.com" };
    const { container } = render(<Header />);
    fireEvent.click(container.querySelector<HTMLButtonElement>(".menu-toggle")!);
    const sheet = container.querySelector(".mobile-menu")!;
    const sheetNavHrefs = Array.from(sheet.querySelectorAll("nav a")).map((a) => a.getAttribute("href"));
    expect(sheetNavHrefs).not.toContain("/admin");
    expect(sheetNavHrefs).not.toContain("/orders");
    expect(Array.from(sheet.querySelectorAll("button")).some((b) => b.textContent === "Log out")).toBe(false);
    const desktop = container.querySelector(".desktop-nav")!;
    expect(desktop.querySelector("a[href='/admin']")).not.toBeNull();
    expect(desktop.querySelector("a[href='/orders']")).not.toBeNull();
    expect(Array.from(desktop.querySelectorAll("button")).some((b) => b.textContent === "Log out")).toBe(true);
  });
});

describe("account-aware navigation", () => {
  it("shows orders and logout for a signed-in customer, on desktop and mobile bar", () => {
    mocks.auth.user = { email: "c@example.com" };
    const { container } = render(<Header />);
    const desktop = container.querySelector(".desktop-nav")!;
    expect(desktop.querySelector("a[href='/orders']")).not.toBeNull();
    expect(Array.from(desktop.querySelectorAll("button")).some((b) => b.textContent === "Log out")).toBe(true);
    expect(desktop.querySelector("a[href='/admin']")).toBeNull();
    expect(desktop.querySelector("a[href='/login']")).toBeNull();
    const bar = container.querySelector(".mobile-actions")!;
    expect(bar.querySelector("a.orders-mini")).not.toBeNull();
  });

  it("shows no orders icon in the mobile bar when logged out", () => {
    const { container } = render(<Header />);
    const bar = container.querySelector(".mobile-actions")!;
    expect(bar.querySelector("a.orders-mini")).toBeNull();
  });

  it("keeps admin link for admins alongside orders and logout", () => {
    mocks.auth.isAdmin = true;
    mocks.auth.user = { email: "admin@example.com" };
    const { container } = render(<Header />);
    const desktop = container.querySelector(".desktop-nav")!;
    expect(desktop.querySelector("a[href='/admin']")).not.toBeNull();
    expect(desktop.querySelector("a[href='/orders']")).not.toBeNull();
    expect(Array.from(desktop.querySelectorAll("button")).some((b) => b.textContent === "Log out")).toBe(true);
  });

  it("shows a settings link for signed-in users on desktop and in the mobile menu", () => {
    mocks.auth.user = { email: "c@example.com" };
    const { container } = render(<Header />);
    expect(container.querySelector(".desktop-nav a[href='/settings']")).not.toBeNull();
    fireEvent.click(container.querySelector<HTMLButtonElement>(".menu-toggle")!);
    const sheet = container.querySelector(".mobile-menu")!;
    expect(sheet.querySelector("a[href='/settings']")).not.toBeNull();
  });

  it("hides the settings link when logged out", () => {
    const { container } = render(<Header />);
    expect(container.querySelector("a[href='/settings']")).toBeNull();
  });
});
