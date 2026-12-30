// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  login: vi.fn(async () => {}),
  signup: vi.fn(async () => {}),
  push: vi.fn(),
  getDoc: vi.fn(),
  doc: vi.fn((_db: unknown, ...segments: string[]) => ({ path: segments.join("/") })),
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
vi.mock("@/lib/firebase", () => ({ auth: () => ({ currentUser: { uid: "test-uid" } }), db: () => ({}), firebaseConfigured: true }));
vi.mock("firebase/firestore", () => ({ doc: mocks.doc, getDoc: mocks.getDoc }));
vi.mock("@/components/PasswordField", () => ({ default: (props: Record<string, unknown>) => <input id={props.id as string} value={props.value as string} onChange={(e: React.ChangeEvent<HTMLInputElement>) => (props.onChange as (v: string) => void)(e.target.value)} /> }));

import Login from "./page";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.login.mockResolvedValue(undefined);
});

describe("Login redirect by role", () => {
  it("redirects an admin to /admin", async () => {
    mocks.getDoc.mockResolvedValue({ exists: () => true, data: () => ({}) });
    const { container } = render(<Login />);
    fireEvent.change(screen.getByLabelText("login.email"), { target: { value: "admin@x.com" } });
    fireEvent.change(container.querySelector("#password")!, { target: { value: "secret" } });
    fireEvent.submit(screen.getByRole("button").closest("form")!);
    await vi.waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/admin"));
  });

  it("redirects a customer to /", async () => {
    mocks.getDoc.mockResolvedValue({ exists: () => false, data: () => ({}) });
    const { container } = render(<Login />);
    fireEvent.change(screen.getByLabelText("login.email"), { target: { value: "cust@x.com" } });
    fireEvent.change(container.querySelector("#password")!, { target: { value: "secret" } });
    fireEvent.submit(screen.getByRole("button").closest("form")!);
    await vi.waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/"));
  });

  it("shows an error instead of redirecting home when the admin check fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.getDoc.mockRejectedValue(new Error("permission-denied"));
    const { container } = render(<Login />);
    fireEvent.change(screen.getByLabelText("login.email"), { target: { value: "admin@x.com" } });
    fireEvent.change(container.querySelector("#password")!, { target: { value: "secret" } });
    fireEvent.submit(screen.getByRole("button").closest("form")!);
    await vi.waitFor(() => expect(screen.getByText("login.roleCheckError")).toBeTruthy());
    expect(mocks.push).not.toHaveBeenCalled();
  });
});
