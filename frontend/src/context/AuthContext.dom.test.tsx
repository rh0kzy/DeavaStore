// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "firebase/auth";

const mocks = vi.hoisted(() => ({
  onAuthStateChanged: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
  credential: vi.fn(),
  reauthenticateWithCredential: vi.fn(),
  updatePassword: vi.fn(),
  getDoc: vi.fn(),
  setDoc: vi.fn(),
  doc: vi.fn((_db: unknown, ...segments: string[]) => ({ path: segments.join("/") })),
  push: vi.fn(),
  authState: { currentUser: null as null | { uid: string; email?: string } },
}));

vi.mock("firebase/auth", () => ({
  onAuthStateChanged: mocks.onAuthStateChanged,
  signInWithEmailAndPassword: mocks.signInWithEmailAndPassword,
  createUserWithEmailAndPassword: mocks.createUserWithEmailAndPassword,
  signOut: mocks.signOut,
  EmailAuthProvider: { credential: mocks.credential },
  reauthenticateWithCredential: mocks.reauthenticateWithCredential,
  updatePassword: mocks.updatePassword,
}));
vi.mock("firebase/firestore", () => ({
  doc: mocks.doc,
  getDoc: mocks.getDoc,
  setDoc: mocks.setDoc,
}));
vi.mock("@/lib/firebase", () => ({
  auth: () => mocks.authState,
  db: () => ({}),
  firebaseConfigured: true,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));

import { AuthProvider, useAuth } from "@/context/AuthContext";

let api: ReturnType<typeof useAuth>;
function Probe() {
  api = useAuth();
  return <span data-testid="state">{String(api.loading)}:{String(api.isAdmin)}:{api.user?.uid ?? "-"}</span>;
}

function docSnap(exists: boolean, data: Record<string, unknown> = {}) {
  return { exists: () => exists, data: () => data };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.authState.currentUser = null;
  mocks.signInWithEmailAndPassword.mockResolvedValue({});
  mocks.createUserWithEmailAndPassword.mockResolvedValue({ user: { uid: "new-uid" } });
  mocks.setDoc.mockResolvedValue(undefined);
  mocks.signOut.mockResolvedValue(undefined);
});

async function emit(user: User | null) {
  await act(async () => {
    const cb = mocks.onAuthStateChanged.mock.calls[0][1];
    await cb(user);
  });
}

describe("AuthProvider", () => {
  it("starts in loading state, then resolves to signed out", async () => {
    render(<AuthProvider><Probe /></AuthProvider>);
    expect(api.loading).toBe(true);
    await emit(null);
    expect(api.loading).toBe(false);
    expect(api.user).toBeNull();
    expect(api.isAdmin).toBe(false);
  });

  it("loads the profile and admin flag for a signed-in user", async () => {
    mocks.getDoc
      .mockResolvedValueOnce(docSnap(true, { uid: "u1", name: "Amina" }))
      .mockResolvedValueOnce(docSnap(true));
    render(<AuthProvider><Probe /></AuthProvider>);
    await emit({ uid: "u1" } as User);
    expect(api.user?.uid).toBe("u1");
    expect(api.profile).toMatchObject({ name: "Amina" });
    expect(api.isAdmin).toBe(true);
    expect(mocks.doc.mock.calls.map(c => c[1])).toEqual(["users", "admins"]);
  });

  it("treats a missing admins document as a non-admin", async () => {
    mocks.getDoc
      .mockResolvedValueOnce(docSnap(false))
      .mockResolvedValueOnce(docSnap(false));
    render(<AuthProvider><Probe /></AuthProvider>);
    await emit({ uid: "customer" } as User);
    expect(api.isAdmin).toBe(false);
    expect(api.profile).toBeNull();
  });

  it("login delegates to Firebase sign-in and logout signs out then redirects home", async () => {
    render(<AuthProvider><Probe /></AuthProvider>);
    await act(async () => { await api.login("a@b.test", "pwd"); });
    expect(mocks.signInWithEmailAndPassword).toHaveBeenCalledWith(mocks.authState, "a@b.test", "pwd");
    await act(async () => { await api.logout(); });
    expect(mocks.signOut).toHaveBeenCalled();
    expect(mocks.push).toHaveBeenCalledWith("/");
  });


  it("signup creates a Firebase user and writes a users/{uid} profile", async () => {
    render(<AuthProvider><Probe /></AuthProvider>);
    await act(async () => { await api.signup("new@b.test", "secret"); });
    expect(mocks.createUserWithEmailAndPassword).toHaveBeenCalledWith(mocks.authState, "new@b.test", "secret");
    expect(mocks.setDoc).toHaveBeenCalled();
    const [ref, data] = mocks.setDoc.mock.calls[0];
    expect(ref.path).toBe("users/new-uid");
    expect(data).toMatchObject({ uid: "new-uid", email: "new@b.test", name: "", phone: "", wilaya: "", address: "" });
    expect(typeof data.createdAt).toBe("number");
  });
  it("changePassword reauthenticates with the current password then updates it", async () => {
    mocks.getDoc.mockResolvedValue(docSnap(false));
    mocks.authState.currentUser = { uid: "u1", email: "a@b.test" };
    mocks.credential.mockReturnValue({ providerId: "password" });
    mocks.reauthenticateWithCredential.mockResolvedValue({});
    mocks.updatePassword.mockResolvedValue(undefined);
    render(<AuthProvider><Probe /></AuthProvider>);
    await emit({ uid: "u1", email: "a@b.test" } as User);
    await act(async () => { await api.changePassword("old-secret", "new-secret"); });
    expect(mocks.credential).toHaveBeenCalledWith("a@b.test", "old-secret");
    expect(mocks.reauthenticateWithCredential).toHaveBeenCalledWith(
      expect.objectContaining({ uid: "u1" }),
      { providerId: "password" },
    );
    expect(mocks.updatePassword).toHaveBeenCalledWith(
      expect.objectContaining({ uid: "u1" }),
      "new-secret",
    );
    expect(mocks.reauthenticateWithCredential.mock.invocationCallOrder[0])
      .toBeLessThan(mocks.updatePassword.mock.invocationCallOrder[0]);
  });

  it("changePassword refuses when no user with an email is signed in", async () => {
    mocks.authState.currentUser = null;
    render(<AuthProvider><Probe /></AuthProvider>);
    await emit(null);
    await expect(api.changePassword("old", "new-secret")).rejects.toThrow(/not-signed-in/);
    expect(mocks.updatePassword).not.toHaveBeenCalled();
  });

  it("throws when hooks are used without the provider", () => {
    expect(() => render(<Probe />)).toThrow(/must be used inside AuthProvider/);
  });
});
