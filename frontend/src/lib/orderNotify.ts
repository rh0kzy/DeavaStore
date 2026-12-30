/**
 * Best-effort alert to the store owner after an order is saved.
 * Notification failures never affect the order itself.
 */
export async function notifyNewOrder(orderId: string): Promise<void> {
  try {
    await fetch("/api/orders/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId }),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    // Email notifications are optional; the order is already confirmed.
  }
}
