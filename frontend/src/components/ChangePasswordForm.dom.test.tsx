// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { translate, type TranslationKey } from "@/lib/i18n";

const mocks = vi.hoisted(() => ({ changePassword: vi.fn() }));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ changePassword: mocks.changePassword }),
}));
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

import ChangePasswordForm from "./ChangePasswordForm";

function fill(current: string, next: string, confirm: string) {
  fireEvent.change(screen.getByLabelText("Current password"), { target: { value: current } });
  fireEvent.change(screen.getByLabelText("New password"), { target: { value: next } });
  fireEvent.change(screen.getByLabelText("Confirm new password"), { target: { value: confirm } });
}

function submit() {
  fireEvent.submit(screen.getByRole("button", { name: "Update password" }).closest("form")!);
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.changePassword.mockResolvedValue(undefined);
});

describe("ChangePasswordForm", () => {
  it("renders the three password fields", () => {
    render(<ChangePasswordForm />);
    expect(screen.getByLabelText("Current password")).toBeTruthy();
    expect(screen.getByLabelText("New password")).toBeTruthy();
    expect(screen.getByLabelText("Confirm new password")).toBeTruthy();
  });

  it("rejects missing fields without calling Firebase", async () => {
    render(<ChangePasswordForm />);
    fireEvent.change(screen.getByLabelText("Current password"), { target: { value: "oldsecret" } });
    submit();
    expect((await screen.findByRole("alert")).textContent).toContain("Enter your current password");
    expect(mocks.changePassword).not.toHaveBeenCalled();
  });

  it("rejects a short new password", async () => {
    render(<ChangePasswordForm />);
    fill("oldsecret", "12345", "12345");
    submit();
    expect((await screen.findByRole("alert")).textContent).toContain("at least 6 characters");
    expect(mocks.changePassword).not.toHaveBeenCalled();
  });

  it("rejects a mismatched confirmation", async () => {
    render(<ChangePasswordForm />);
    fill("oldsecret", "newsecret", "othersecret");
    submit();
    expect((await screen.findByRole("alert")).textContent).toContain("do not match");
    expect(mocks.changePassword).not.toHaveBeenCalled();
  });

  it("rejects reusing the current password", async () => {
    render(<ChangePasswordForm />);
    fill("same-secret", "same-secret", "same-secret");
    submit();
    expect((await screen.findByRole("alert")).textContent).toContain("different from the current password");
    expect(mocks.changePassword).not.toHaveBeenCalled();
  });

  it("updates the password, clears fields and shows success", async () => {
    render(<ChangePasswordForm />);
    fill("oldsecret", "newsecret", "newsecret");
    submit();
    await waitFor(() => expect(mocks.changePassword).toHaveBeenCalledWith("oldsecret", "newsecret"));
    expect((await screen.findByRole("status")).textContent).toContain("Password updated");
    expect((screen.getByLabelText("Current password") as HTMLInputElement).value).toBe("");
    expect((screen.getByLabelText("New password") as HTMLInputElement).value).toBe("");
    expect((screen.getByLabelText("Confirm new password") as HTMLInputElement).value).toBe("");
  });

  it("shows the current-password error when reauthentication fails", async () => {
    mocks.changePassword.mockRejectedValueOnce({ code: "auth/wrong-password" });
    render(<ChangePasswordForm />);
    fill("wrong-old", "newsecret", "newsecret");
    submit();
    expect((await screen.findByRole("alert")).textContent).toContain("Current password is incorrect.");
    expect((screen.getByLabelText("Current password") as HTMLInputElement).value).toBe("wrong-old");
  });

  it("maps invalid-credential and weak-password errors", async () => {
    mocks.changePassword.mockRejectedValueOnce({ code: "auth/invalid-credential" });
    render(<ChangePasswordForm />);
    fill("wrong-old", "newsecret", "newsecret");
    submit();
    expect((await screen.findByRole("alert")).textContent).toContain("Current password is incorrect.");

    mocks.changePassword.mockRejectedValueOnce({ code: "auth/weak-password" });
    fill("oldsecret", "weakish", "weakish");
    submit();
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("at least 6 characters"));
  });

  it("shows a generic error when Firebase fails unexpectedly", async () => {
    mocks.changePassword.mockRejectedValueOnce(new Error("network down"));
    render(<ChangePasswordForm />);
    fill("oldsecret", "newsecret", "newsecret");
    submit();
    expect((await screen.findByRole("alert")).textContent).toContain("Could not update your password");
  });
});
