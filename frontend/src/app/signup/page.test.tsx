// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  login: vi.fn(async () => {}),
  signup: vi.fn(async () => {}),
  push: vi.fn(),
}));

vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("next/image", () => ({ default: (props: Record<string, unknown>) => <img {...props} /> }));
vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ login: mocks.login, signup: mocks.signup, user: null, isAdmin: false, loading: false, profile: null, logout: vi.fn() }),
}));
vi.mock("@/context/LanguageContext", () => ({
  useLanguage: () => ({ t: (k: string) => k, ts: (s: string) => s, tp: <T,>(p: T) => p, tc: <T,>(c: T) => c, lang: "en", setLang: vi.fn() }),
}));
vi.mock("@/components/PasswordField", () => ({ default: (props: Record<string, unknown>) => <input id={props.id as string} value={props.value as string} onChange={(e: React.ChangeEvent<HTMLInputElement>) => (props.onChange as (v: string) => void)(e.target.value)} /> }));

import Signup from "./page";

beforeEach(() => vi.clearAllMocks());

describe("Signup", () => {
  it("renders email, password and confirm fields", () => {
    const { container } = render(<Signup />);
    expect(container.querySelector("#email")).toBeTruthy();
    expect(container.querySelector("#password")).toBeTruthy();
    expect(container.querySelector("#confirm")).toBeTruthy();
  });

  it("calls signup on valid submit", async () => {
    const { container } = render(<Signup />);
    fireEvent.change(container.querySelector("#email")!, { target: { value: "a@b.com" } });
    fireEvent.change(container.querySelector("#password")!, { target: { value: "secret" } });
    fireEvent.change(container.querySelector("#confirm")!, { target: { value: "secret" } });
    fireEvent.submit(container.querySelector("form")!);
    await vi.waitFor(() => expect(mocks.signup).toHaveBeenCalledWith("a@b.com", "secret"));
  });
});
