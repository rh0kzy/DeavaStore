import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { notifyNewOrder } from "@/lib/orderNotify";

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("notifyNewOrder", () => {
  it("posts the order id to the notification route", async () => {
    fetchMock.mockResolvedValue({ ok: true });
    await notifyNewOrder("order-12345678");
    expect(fetchMock).toHaveBeenCalledWith("/api/orders/notify", expect.objectContaining({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: "order-12345678" }),
    }));
  });

  it("never throws when the notification request fails", async () => {
    fetchMock.mockRejectedValue(new Error("network down"));
    await expect(notifyNewOrder("order-12345678")).resolves.toBeUndefined();
  });
});
