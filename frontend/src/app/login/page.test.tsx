// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  login: vi.fn(async () => {}),
  signOut: vi.fn(async () => {}),
  push: vi.fn(),
  getDoc: vi.fn(),
  doc: vi.fn((_db: unknown, ...segments: string[]) => ({ path: segments.join("/") })),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("next/image", () => ({ default: (props: Record<string, unknown>) => <img {...props} /> }));
vi.mock("firebase/auth", () => ({ signOut: mocks.signOut }));
vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ login: mocks.login, user: null, isAdmin: false, loading: false, logout: vi.fn(), changePassword: vi.fn() }),
}));
vi.mock("@/context/LanguageContext", () => ({
  useLanguage: () => ({ t: (k: string) => k, ts: (s: string) => s, tp: <T,>(p: T) => p, tc: <T,>(c: T) => c, lang: "en", setLang: vi.fn() }),
}));
vi.mock("@/lib/firebase", () => ({ auth: () => ({ currentUser: { uid: "test-uid" } }), db: () => ({}), firebaseConfigured: true }));
vi.mock("firebase/firestore", () => ({ doc: mocks.doc, getDoc: mocks.getDoc }));
vi.mock("@/components/PasswordField", () => ({ default: (props: Record<string, unknown>) => <input id={props.id as string} value={props.value as string} onChange={(e: React.ChangeEvent<HTMLInputElement>) => (props.onChange as (v: string) => void)(e.target.value)} /> }));

import Login from "./page";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.login.mockResolvedValue(undefined);
  mocks.signOut.mockResolvedValue(undefined);
});

function submitLogin(container: HTMLElement) {
  fireEvent.change(screen.getByLabelText("login.email"), { target: { value: "admin@x.com" } });
  fireEvent.change(container.querySelector("#password")!, { target: { value: "secret" } });
  fireEvent.submit(screen.getByRole("button").closest("form")!);
}

describe("Admin login", () => {
  it("redirects an admin to /admin", async () => {
    mocks.getDoc.mockResolvedValue({ exists: () => true, data: () => ({}) });
    const { container } = render(<Login />);
    submitLogin(container);
    await vi.waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/admin"));
    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it("signs out a non-admin account and shows an admin-only error", async () => {
    mocks.getDoc.mockResolvedValue({ exists: () => false, data: () => ({}) });
    const { container } = render(<Login />);
    submitLogin(container);
    await vi.waitFor(() => expect(screen.getByRole("alert").textContent).toBe("login.adminOnly"));
    expect(mocks.signOut).toHaveBeenCalled();
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("shows an error instead of redirecting when the admin check fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.getDoc.mockRejectedValue(new Error("permission-denied"));
    const { container } = render(<Login />);
    submitLogin(container);
    await vi.waitFor(() => expect(screen.getByText("login.roleCheckError")).toBeTruthy());
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("has no customer signup link", () => {
    const { container } = render(<Login />);
    expect(container.querySelector("a[href='/signup']")).toBeNull();
    expect(screen.queryByText("login.signup")).toBeNull();
  });
});
