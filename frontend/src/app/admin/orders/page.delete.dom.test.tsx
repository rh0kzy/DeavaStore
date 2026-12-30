// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { translate, type TranslationKey } from "@/lib/i18n";
import type { Order } from "@/lib/types";

const mocks = vi.hoisted(() => ({
  subscribeAllOrders: vi.fn(),
  setOrderStatus: vi.fn(),
  deleteOrder: vi.fn(),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode; [key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock("@/components/AdminShell", () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  useAdminAccess: () => true,
}));
vi.mock("@/lib/orders", () => ({
  subscribeAllOrders: mocks.subscribeAllOrders,
  setOrderStatus: mocks.setOrderStatus,
  deleteOrder: mocks.deleteOrder,
}));
vi.mock("@/context/LanguageContext", () => {
  // Stable t/ts references: the page's data-loading effect depends on t, so a
  // fresh function per render would reload the mocked order list after delete.
  const t = (key: string, vars?: Record<string, string | number>) =>
    translate("en", key as TranslationKey, vars);
  const ts = (status: string) => status;
  const tp = <T,>(p: T) => p;
  const tc = <T,>(c: T) => c;
  const language = { lang: "en", setLang: vi.fn(), t, ts, tp, tc };
  return { useLanguage: () => language };
});

import AdminOrders from "./page";

const order: Order = {
  id: "order-12345678", customerId: "guest", customer: { name: "Amina", phone: "0550123456" },
  items: [{ productId: "p1", name: "Collier", price: 1500, qty: 1 }],
  subtotal: 1500, delivery: 400, total: 1900, status: "pending",
  wilaya: "Alger", address: "Rue 1", deliveryMethod: "domicile", createdAt: 1000, updatedAt: 1000,
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.subscribeAllOrders.mockImplementation((callback: (orders: Order[]) => void) => {
    callback([order]);
    return () => {};
  });
  mocks.deleteOrder.mockResolvedValue(undefined);
});

async function renderOrders() {
  render(<AdminOrders />);
  await waitFor(() => expect(screen.getByText("Amina")).toBeTruthy());
}

describe("admin order deletion", () => {
  it("deletes an order after confirmation and removes it from the list", async () => {
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    await renderOrders();
    fireEvent.click(screen.getByRole("button", { name: "Delete order #order-12" }));
    await waitFor(() => expect(mocks.deleteOrder).toHaveBeenCalledWith("order-12345678"));
    expect(confirmSpy).toHaveBeenCalledWith("Delete order #order-12? Product stock will be restored. This cannot be undone.");
    await waitFor(() => expect(screen.queryByText("Amina")).toBeNull());
    expect(screen.getByText("No orders yet")).toBeTruthy();
  });

  it("does nothing when the confirmation is cancelled", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(false);
    await renderOrders();
    fireEvent.click(screen.getByRole("button", { name: "Delete order #order-12" }));
    expect(mocks.deleteOrder).not.toHaveBeenCalled();
    expect(screen.getByText("Amina")).toBeTruthy();
  });

  it("shows an error and keeps the order when deletion fails", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    mocks.deleteOrder.mockRejectedValueOnce(new Error("permission-denied"));
    await renderOrders();
    fireEvent.click(screen.getByRole("button", { name: "Delete order #order-12" }));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Could not delete order #order-12: permission-denied"));
    expect(screen.getByText("Amina")).toBeTruthy();
  });
});
