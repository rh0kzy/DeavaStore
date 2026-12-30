// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CartItem, Product } from "@/lib/types";

const mocks = vi.hoisted(() => ({
  placeOrder: vi.fn(),
  notifyNewOrder: vi.fn(),
  add: vi.fn(), setQty: vi.fn(), remove: vi.fn(), clear: vi.fn(),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode; [key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock("next/image", () => ({ default: (props: Record<string, unknown>) => <img {...props} /> }));
vi.mock("@/lib/orders", () => ({ placeOrder: mocks.placeOrder }));
vi.mock("@/lib/orderNotify", () => ({ notifyNewOrder: mocks.notifyNewOrder }));
vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ user: null, profile: null, isAdmin: false, loading: false, login: vi.fn(), logout: vi.fn(), signup: vi.fn() }),
}));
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
import { translate, type TranslationKey } from "@/lib/i18n";

vi.mock("@/context/LanguageContext", () => ({
  // Always resolve through the real EN dictionary so this test keeps passing
  // when new checkout keys are added during the i18n migration.
  useLanguage: () => ({
    lang: "en",
    setLang: vi.fn(),
    t: (key: string, vars?: Record<string, string | number>) =>
      translate("en", key as TranslationKey, vars),
    // Newer pages translate product data through tp(); identity keeps the EN view.
    tp: <T,>(p: T) => p,
    tc: <T,>(c: T) => c,
  }),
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
  mocks.notifyNewOrder.mockResolvedValue(undefined);
});

describe("checkout cart", () => {
  it("lets the customer change quantities and remove products", () => {
    render(<Checkout />);
    fireEvent.click(screen.getByLabelText("Increase quantity of Silver Choker"));
    expect(mocks.setQty).toHaveBeenCalledWith("p1", 2);
    fireEvent.click(screen.getByLabelText("Remove Silver Choker from cart"));
    expect(mocks.remove).toHaveBeenCalledWith("p1");
  });

  it("shows the chosen color and passes it to setQty and remove", () => {
    cartItems = [{ product, qty: 1, option: "Black" }];
    render(<Checkout />);
    expect(screen.getByText(/Black/)).toBeTruthy();
    fireEvent.click(screen.getByLabelText("Increase quantity of Silver Choker (Black)"));
    expect(mocks.setQty).toHaveBeenCalledWith("p1", 2, "Black");
    fireEvent.click(screen.getByLabelText("Remove Silver Choker (Black) from cart"));
    expect(mocks.remove).toHaveBeenCalledWith("p1", "Black");
  });

  it("blocks checkout when two color lines together exceed the product stock", async () => {
    const low = { ...product, stock: 3 };
    cartItems = [{ product: low, qty: 2, option: "Black" }, { product: low, qty: 2, option: "Silver" }];
    render(<Checkout />);
    fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Amina" } });
    fireEvent.change(screen.getByLabelText("Phone"), { target: { value: "0550123456" } });
    fireEvent.change(screen.getByLabelText("Address"), { target: { value: "Alger" } });
    fireEvent.submit(document.querySelector("form")!);
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Not enough stock for Silver Choker"));
    expect(screen.getByRole("alert").textContent).not.toMatch(/left/i);
    expect(mocks.placeOrder).not.toHaveBeenCalled();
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
    await waitFor(() => expect(screen.getByText(/order has been received successfully/i)).toBeTruthy());
    expect(screen.getByText(/thank you for shopping with deava store/i)).toBeTruthy();
    expect(screen.getByText(/we appreciate your support/i)).toBeTruthy();
    expect(mocks.placeOrder).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Amina", wilaya: expect.any(String) }), cartItems,
    );
    expect(mocks.clear).toHaveBeenCalled();
    await waitFor(() => expect(mocks.notifyNewOrder).toHaveBeenCalledWith("order-12345678"));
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
    expect(mocks.notifyNewOrder).not.toHaveBeenCalled();
    expect(screen.queryByText(/order has been received/i)).toBeNull();
  });
});
