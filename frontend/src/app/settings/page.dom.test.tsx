// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { translate, type TranslationKey } from "@/lib/i18n";

const mocks = vi.hoisted(() => ({
  auth: {
    user: null as null | { email: string },
    loading: false,
    changePassword: vi.fn(),
  },
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode; [key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => mocks.auth }));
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

import SettingsPage from "./page";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.auth.user = null;
  mocks.auth.loading = false;
  mocks.auth.changePassword.mockResolvedValue(undefined);
});

describe("SettingsPage", () => {
  it("asks signed-out visitors to log in", () => {
    render(<SettingsPage />);
    expect(screen.getByText("Log in to change your password.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Log in" }).getAttribute("href")).toBe("/login");
    expect(screen.queryByLabelText("Current password")).toBeNull();
  });

  it("shows a loading message while auth resolves", () => {
    mocks.auth.loading = true;
    render(<SettingsPage />);
    expect(screen.getByText("Loading…")).toBeTruthy();
  });

  it("shows the password form for a signed-in user with their email", () => {
    mocks.auth.user = { email: "amina@example.com" };
    render(<SettingsPage />);
    expect(screen.getByRole("heading", { name: "Account settings" })).toBeTruthy();
    expect(screen.getByText("Signed in as amina@example.com")).toBeTruthy();
    expect(screen.getByLabelText("Current password")).toBeTruthy();
    expect(screen.getByLabelText("New password")).toBeTruthy();
    expect(screen.getByLabelText("Confirm new password")).toBeTruthy();
  });
});
