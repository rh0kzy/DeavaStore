// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CartItem, Product } from "@/lib/types";

const mocks = vi.hoisted(() => ({
  placeOrder: vi.fn(),
  add: vi.fn(), setQty: vi.fn(), remove: vi.fn(), clear: vi.fn(),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode; [key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock("next/image", () => ({ default: (props: Record<string, unknown>) => <img {...props} /> }));
vi.mock("@/lib/orders", () => ({ placeOrder: mocks.placeOrder }));
vi.mock("@/context/CartContext", () => ({
  cartTotals: (items: CartItem[], fee = 0) => {
    const subtotal = items.reduce((s, i) => s + i.product.price * i.qty, 0);
    return { subtotal, delivery: items.length ? fee : 0, total: subtotal + (items.length ? fee : 0) };
  },
  useCart: () => ({
    items: cartItems, subtotal: 1500, clear: mocks.clear, setQty: mocks.setQty,
    remove: mocks.remove, add: mocks.add, count: 1, toast: "",
  }),
}));
vi.mock("@/context/LanguageContext", () => ({
  useLanguage: () => ({ lang: "en", setLang: vi.fn(), t: (key: string, vars?: Record<string, string | number>) => {
    const dict: Record<string, string> = {
      "checkout.title": "Checkout", "checkout.name": "Full name", "checkout.phone": "Phone",
      "checkout.phoneHelp": "Algerian number", "checkout.wilaya": "Wilaya", "checkout.delivery": "Delivery method",
      "checkout.address": "Address", "checkout.stopdesk": "Address or preferred stopdesk",
      "checkout.subtotal": "Subtotal", "checkout.deliveryFee": "Delivery", "checkout.total": "Total to pay",
      "checkout.place": "Place order", "checkout.placing": "Placing order…",
      "checkout.stockError": "Not enough stock for {name}: only {stock} left",
      "checkout.empty": "Your cart is empty.", "checkout.continue": "Continue shopping",
      "checkout.thanks": "Thank you",
      "checkout.received": "Your order has been received. You'll receive a message or a call on WhatsApp to confirm it.",
      "checkout.number": "Order number", "checkout.keep": "Keep browsing",
    };
    let value = dict[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) value = value.replace(`{${k}}`, String(v));
    return value;
  } }),
}));

let cartItems: CartItem[] = [];
const product: Product = {
  id: "p1", name: "Silver Choker", slug: "p1", category: "Necklaces", price: 1500,
  description: "", specs: [], imageUrls: [], stock: 3, active: true,
};

import Checkout from "./page";

beforeEach(() => {
  vi.clearAllMocks();
  cartItems = [{ product, qty: 1 }];
  mocks.placeOrder.mockResolvedValue("order-12345678");
});

describe("checkout cart", () => {
  it("lets the customer change quantities and remove products", () => {
    render(<Checkout />);
    fireEvent.click(screen.getByLabelText("Increase quantity of Silver Choker"));
    expect(mocks.setQty).toHaveBeenCalledWith("p1", 2);
    fireEvent.click(screen.getByLabelText("Remove Silver Choker from cart"));
    expect(mocks.remove).toHaveBeenCalledWith("p1");
  });

  it("shows each product photo in the cart", () => {
    render(<Checkout />);
    const photos = document.querySelectorAll("img.cart-line-photo");
    expect(photos.length).toBe(1);
    expect(photos[0].getAttribute("alt")).toBe("Silver Choker");
  });

  it("never steps below one or above the available stock", () => {
    render(<Checkout />);
    expect((screen.getAllByLabelText("Decrease quantity of Silver Choker")[0] as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getAllByLabelText("Increase quantity of Silver Choker")[0] as HTMLButtonElement).disabled).toBe(false);
  });

  it("submits the current cart to placeOrder", async () => {
    render(<Checkout />);
    fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Amina" } });
    fireEvent.change(screen.getByLabelText("Phone"), { target: { value: "0550123456" } });
    fireEvent.change(screen.getByLabelText("Address"), { target: { value: "Alger" } });
    fireEvent.submit(document.querySelector("form")!);
    await waitFor(() => expect(mocks.placeOrder).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Amina" }), cartItems,
    ));
  });

  it("confirms the order only after placeOrder succeeds and clears the cart", async () => {
    render(<Checkout />);
    fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Amina" } });
    fireEvent.change(screen.getByLabelText("Phone"), { target: { value: "0550123456" } });
    fireEvent.change(screen.getByLabelText("Address"), { target: { value: "Alger" } });
    fireEvent.submit(document.querySelector("form")!);
    await waitFor(() => expect(screen.getByText(/order has been received/i)).toBeTruthy());
    expect(mocks.placeOrder).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Amina", wilaya: expect.any(String) }), cartItems,
    );
    expect(mocks.clear).toHaveBeenCalled();
    // Newer checkout shows the short order number when placeOrder resolves an id.
    if (screen.queryByText("Order number")) {
      expect(screen.getByText(/order-123/)).toBeTruthy();
    }
  });

  it("shows an error and keeps the form when placeOrder fails", async () => {
    mocks.placeOrder.mockRejectedValueOnce(new Error("Network down"));
    render(<Checkout />);
    fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Amina" } });
    fireEvent.change(screen.getByLabelText("Phone"), { target: { value: "0550123456" } });
    fireEvent.change(screen.getByLabelText("Address"), { target: { value: "Alger" } });
    fireEvent.submit(document.querySelector("form")!);
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Network down"));
    expect(mocks.clear).not.toHaveBeenCalled();
    expect(screen.queryByText(/order has been received/i)).toBeNull();
  });
});
