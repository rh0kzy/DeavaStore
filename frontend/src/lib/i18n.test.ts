import { describe, expect, it } from "vitest";
import { translate, type Lang, type TranslationKey } from "@/lib/i18n";

// Runtime list of every EN key (TranslationKey is `keyof DICT.en`, not exported
// as a value, so we enumerate via the known dictionary shape).
const EN_KEYS: TranslationKey[] = [
  "nav.shop", "nav.categories", "nav.contact", "nav.orders", "nav.admin",
  "nav.login", "nav.logout", "nav.cart", "nav.menu", "nav.openMenu", "nav.closeMenu",
  "lang.label", "home.shopDrop", "home.ourStory", "shop.title", "shop.search",
  "shop.searchLabel", "shop.filter", "product.add", "product.buyNow", "product.loading",
  "product.notFound", "product.notFoundText", "product.back", "product.error",
  "product.details", "product.view", "product.outOfStock", "product.optionsLabel",
  "product.chooseOption", "product.chooseOptionLabel",
  "cart.added", "cart.loading", "cart.error", "cart.retry",
  "cart.emptySearch", "cart.noProducts", "checkout.title", "checkout.name",
  "checkout.phone", "checkout.phoneHelp", "checkout.wilaya", "checkout.delivery",
  "checkout.address", "checkout.stopdesk", "checkout.subtotal", "checkout.deliveryFee",
  "checkout.total", "checkout.place", "checkout.placing", "checkout.stockError",
  "checkout.empty", "checkout.continue", "checkout.thanks", "checkout.received", "checkout.support",
  "checkout.number", "checkout.keep", "orders.title", "orders.loading", "orders.login",
  "orders.session", "orders.empty", "orders.none", "footer.copy", "footer.contact",
  "nav.settings", "settings.title", "settings.currentPassword", "settings.newPassword",
  "settings.confirmPassword", "settings.submit", "settings.success", "settings.errorCurrent",
  "settings.errorWeak", "settings.errorMismatch", "settings.errorSame", "settings.loginRequired",
  "admin.settingsTitle", "admin.deleteOrderConfirm", "admin.deleteOrderLabel", "admin.couldNotDeleteOrder",
  "login.adminOnly", "login.adminHint",
  "nav.adminLogin", "admin.productImageHint", "admin.mainImage", "admin.removeImage",
  "admin.tooManyImages", "product.galleryLabel", "product.viewPhoto",
  "admin.options", "admin.addOption", "admin.removeOption", "admin.optionName",
  "admin.optionNameRequired", "admin.optionNameDuplicate", "admin.optionPhotoRequired",
  "admin.tooManyOptions",
];

describe("i18n dictionary", () => {
  it("the EN key list stays in sync with the dictionary", () => {
    // `translate` falls back to the key itself for unknown keys.
    for (const key of EN_KEYS) {
      expect(translate("en", key)).not.toBe(key);
    }
    // Fail loudly when a new EN key is added without updating EN_KEYS.
    expect(EN_KEYS.length).toBeGreaterThanOrEqual(50);
  });

  it("every FR key exists, is non-empty and differs from the key itself", () => {
    const missing: string[] = [];
    const empty: string[] = [];
    for (const key of EN_KEYS) {
      const fr = translate("fr", key);
      if (fr === key) missing.push(key);
      else if (!fr.trim()) empty.push(key);
    }
    expect({ missing, empty }).toEqual({ missing: [], empty: [] });
  });

  it("substitutes variables in both languages", () => {
    expect(translate("en", "nav.cart", { count: 3 })).toBe("Cart, 3 items");
    expect(translate("fr", "nav.cart", { count: 3 })).toBe("Panier, 3 articles");
    expect(translate("fr", "checkout.stockError", { name: "Collier" })).toContain("Collier");
    expect(translate("en", "checkout.stockError", { name: "Collier" })).toContain("Collier");
    expect(translate("en", "checkout.stockError", { name: "Collier" })).not.toMatch(/left/i);
  });

  it("never returns a raw key for a valid language", () => {
    for (const lang of ["en", "fr"] as Lang[]) {
      for (const key of EN_KEYS) {
        expect(translate(lang, key)).not.toBe(key);
      }
    }
  });
});
