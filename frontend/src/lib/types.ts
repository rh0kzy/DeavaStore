import type { DeliveryMethod } from "./delivery";

export type Category = "Hair accessories" | "Keychains" | "Bags" | "Necklaces" | "Bracelets" | "Piercings" | "Belts" | "Fake tattoos";

export interface ProductOption {
  name: string;
  imageUrl: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  category: Category;
  price: number;
  oldPrice?: number;
  tag?: string;
  description: string;
  specs: string[];
  imageUrls: string[];
  stock: number;
  active: boolean;
  options?: ProductOption[];
  createdAt?: number;
  // Optional French variants. The English fields remain authoritative; the
  // UI falls back to them when a French field is absent or empty.
  nameFr?: string;
  descriptionFr?: string;
  specsFr?: string[];
  tagFr?: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  phone: string;
  wilaya: string;
  address: string;
  createdAt: number;
}

export interface GuestCustomer {
  name: string;
  phone: string;
  wilaya: string;
  address: string;
  deliveryMethod: DeliveryMethod;
}

export type OrderStatus = "pending" | "confirmed" | "shipped" | "delivered" | "cancelled";

export interface OrderItem { productId: string; name: string; price: number; qty: number; option?: string; color?: string; }

export interface Order {
  id: string;
  customerId: string;
  userId?: string;
  customer: { name: string; phone: string };
  items: OrderItem[];
  subtotal: number;
  delivery: number;
  total: number;
  status: OrderStatus;
  wilaya: string;
  address: string;
  deliveryMethod?: DeliveryMethod;
  createdAt: number;
  updatedAt: number;
}

export interface CartItem { product: Product; qty: number; option?: string; }
