"use client";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";

export default function CartToast() {
  const { toast } = useCart();
  const { t } = useLanguage();
  if (!toast) return null;
  return (
    <div className="cart-toast" role="status" aria-live="polite">
      {t("cart.added")}
    </div>
  );
}
