// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { expectNoEnglish, renderFr } from "@/test/frRender";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode; [key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: { email: "amina@example.com" },
    loading: false,
    changePassword: vi.fn(),
  }),
}));

import SettingsPage from "./page";

describe("settings page in French", () => {
  it("renders French labels with no English leftovers", () => {
    const { container } = renderFr(<SettingsPage />);
    const text = container.textContent ?? "";
    expect(text).toContain("Paramètres du compte");
    expect(text).toContain("Mot de passe actuel");
    expect(text).toContain("Nouveau mot de passe");
    expect(text).toContain("Confirmer le nouveau mot de passe");
    expectNoEnglish(container, ["Current password", "New password", "Update password"]);
  });
});
