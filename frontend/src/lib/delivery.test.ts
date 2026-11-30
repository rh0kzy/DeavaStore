import { describe, it, expect } from "vitest";
import { DELIVERY_METHODS, WILAYAS, deliveryFee, deliveryFeeFor, getWilaya, isWilayaServed } from "@/lib/delivery";

describe("delivery tariffs", () => {
  it("lists all 58 wilayas with unique codes 1-58", () => {
    expect(WILAYAS).toHaveLength(58);
    expect(new Set(WILAYAS.map(w => w.code)).size).toBe(58);
    expect(Math.min(...WILAYAS.map(w => w.code))).toBe(1);
    expect(Math.max(...WILAYAS.map(w => w.code))).toBe(58);
  });

  it("has unique wilaya names", () => {
    expect(new Set(WILAYAS.map(w => w.name)).size).toBe(58);
  });

  it("matches the carrier tariff for Algiers, Adrar and Illizi", () => {
    expect(deliveryFeeFor("Alger", "domicile")).toBe(400);
    expect(deliveryFeeFor("Alger", "stopdesk")).toBe(250);
    expect(deliveryFeeFor("Adrar", "domicile")).toBe(1100);
    expect(deliveryFeeFor("Adrar", "stopdesk")).toBe(850);
    expect(deliveryFeeFor("Illizi", "domicile")).toBe(1200);
    expect(deliveryFeeFor("Illizi", "stopdesk")).toBe(1100);
  });

  it("marks wilayas without a carrier tariff as unserved", () => {
    for (const name of ["Bordj Badji Mokhtar", "In Guezzam", "Djanet"]) {
      const w = getWilaya(name);
      expect(w).toBeDefined();
      expect(isWilayaServed(w)).toBe(false);
      expect(deliveryFee(w, "domicile")).toBeNull();
      expect(deliveryFee(w, "stopdesk")).toBeNull();
    }
  });

  it("allows home delivery but no stopdesk in El M'Ghair", () => {
    const w = getWilaya("El M'Ghair");
    expect(isWilayaServed(w)).toBe(true);
    expect(deliveryFee(w, "domicile")).toBe(800);
    expect(deliveryFee(w, "stopdesk")).toBeNull();
  });

  it("returns null for an unknown wilaya", () => {
    expect(deliveryFeeFor("Nowhere", "domicile")).toBeNull();
    expect(deliveryFee(undefined, "stopdesk")).toBeNull();
  });

  it("exposes both delivery methods", () => {
    expect(DELIVERY_METHODS.map(m => m.value)).toEqual(["domicile", "stopdesk"]);
  });
});
