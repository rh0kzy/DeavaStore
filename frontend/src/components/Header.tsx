"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";
import LanguageSwitcher from "./LanguageSwitcher";
import CartToast from "./CartToast";

export default function Header() {
  const { user, isAdmin, logout } = useAuth();
  const { count } = useCart();
  const { t } = useLanguage();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusables = () => Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])',
      ) ?? [],
    );
    focusables()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      toggleRef.current?.focus();
    };
  }, [open]);

  return (
    <>
      <header><div className="wrap bar">
        <div className="bar-left">
          <button ref={toggleRef} className={"menu-toggle" + (open ? " active" : "")} type="button"
            aria-label={open ? t("nav.closeMenu") : t("nav.openMenu")} aria-expanded={open} aria-controls="mobile-menu"
            onClick={() => setOpen(v => !v)}>
            <span /><span /><span />
          </button>
        </div>
        <Link href="/" className="logo" aria-label="Deava home" onClick={() => setOpen(false)}>
          <Image src="/images/deava-logo.png" alt="" width={180} height={48} priority />
        </Link>
        <div className="bar-right">
          <nav className="desktop-nav" aria-label="Main navigation">
            <Link href="/shop" className="nav-icon" aria-label={t("nav.shop")} title={t("nav.shop")}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 10v10h16V10" />
                <path d="M3 10l1.8-5h14.4L21 10" />
                <path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
                <path d="M9 20v-5h6v5" />
              </svg>
            </Link>
            <Link href="/shop#categories" className="nav-icon" aria-label={t("nav.categories")} title={t("nav.categories")}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3.5" y="3.5" width="7" height="7" rx="1" />
                <rect x="13.5" y="3.5" width="7" height="7" rx="1" />
                <rect x="3.5" y="13.5" width="7" height="7" rx="1" />
                <rect x="13.5" y="13.5" width="7" height="7" rx="1" />
              </svg>
            </Link>
            <Link href="/contact" className="nav-icon" aria-label={t("nav.contact")} title={t("nav.contact")}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3.5" y="5" width="17" height="14" rx="1.5" />
                <path d="m4 6.5 8 6.5 8-6.5" />
              </svg>
            </Link>
            <LanguageSwitcher />
            {isAdmin && <Link href="/admin" className="nav-icon" aria-label={t("nav.admin")} title={t("nav.admin")}>{t("nav.admin")}</Link>}
            {user ? (
              <>
                <Link href="/orders" className="nav-icon" aria-label={t("nav.orders")} title={t("nav.orders")}>
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M6 4h12l-1 16H7L6 4z" />
                    <path d="M9 8h6M9 12h6M9 16h4" />
                  </svg>
                </Link>
                <Link href="/settings" className="nav-icon" aria-label={t("nav.settings")} title={t("nav.settings")}>
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                  </svg>
                </Link>
                <button onClick={() => logout()}>{t("nav.logout")}</button>
              </>
            ) : (
              <Link href="/login" className="nav-icon" aria-label={t("nav.login")} title={t("nav.login")}>
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="8" r="3.5" />
                  <path d="M5.5 20a6.5 6.5 0 0 1 13 0" />
                </svg>
              </Link>
            )}
            <Link href="/checkout" className="nav-icon" aria-label={t("nav.cart", { count })} title="Cart">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                <path d="M4 7h16l-1.3 13H5.3L4 7z" />
                <path d="M9 7V5a3 3 0 0 1 6 0v2" />
              </svg>
              <span className="nav-count">{count}</span>
            </Link>
          </nav>
          <div className="mobile-actions">
            {user && (
              <Link href="/orders" className="orders-mini" aria-label={t("nav.orders")} onClick={() => setOpen(false)}>
                <svg viewBox="0 0 24 24" aria-hidden="true" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 4h12l-1 16H7L6 4z" />
                  <path d="M9 8h6M9 12h6M9 16h4" />
                </svg>
              </Link>
            )}
            <Link href="/checkout" className="cart-mini" aria-label={t("nav.cart", { count })} onClick={() => setOpen(false)}>
              <svg viewBox="0 0 24 24" aria-hidden="true" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.4">
                <path d="M4 7h16l-1.3 13H5.3L4 7z" /><path d="M9 7V5a3 3 0 0 1 6 0v2" />
              </svg>
              <span>{count}</span>
            </Link>
          </div>
        </div>
      </div></header>

      {open && (
        <div ref={menuRef} className="mobile-menu" id="mobile-menu" role="dialog" aria-modal="true" aria-label={t("nav.menu")}>
          <div className="mobile-menu-top">
            <span className="script">{t("nav.menu")}</span>
            <button type="button" className="menu-close" aria-label={t("nav.closeMenu")} onClick={() => setOpen(false)}>×</button>
          </div>
          <nav aria-label="Mobile navigation">
            <Link href="/shop" onClick={() => setOpen(false)}>{t("nav.shop")}</Link>
            <Link href="/shop#categories" onClick={() => setOpen(false)}>{t("nav.categories")}</Link>
            <Link href="/contact" onClick={() => setOpen(false)}>{t("nav.contact")}</Link>
            <Link href="/checkout" onClick={() => setOpen(false)}>{t("nav.cart", { count })}</Link>
          </nav>
          <div className="mobile-menu-foot">
            <span>{t("home.tagline")}</span>
            <div className="mobile-menu-foot-actions">
              {user ? (
                <>
                  <Link href="/orders" className="login-mini" aria-label={t("nav.orders")} title={t("nav.orders")} onClick={() => setOpen(false)}>
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M6 4h12l-1 16H7L6 4z" />
                      <path d="M9 8h6M9 12h6M9 16h4" />
                    </svg>
                  </Link>
                  <Link href="/settings" className="login-mini" aria-label={t("nav.settings")} title={t("nav.settings")} onClick={() => setOpen(false)}>
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="3" />
                      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                    </svg>
                  </Link>
                  <button type="button" className="login-mini" aria-label={t("nav.logout")} title={t("nav.logout")} onClick={() => { logout(); setOpen(false); }}>
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <polyline points="16 17 21 12 16 7" />
                      <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                  </button>
                </>
              ) : (
                <Link href="/login" className="login-mini" aria-label={t("nav.login")} title={t("nav.login")} onClick={() => setOpen(false)}>
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="8" r="3.5" />
                    <path d="M5.5 20a6.5 6.5 0 0 1 13 0" />
                  </svg>
                </Link>
              )}
              <LanguageSwitcher />
            </div>
          </div>
        </div>
      )}
      <CartToast />
    </>
  );
}
