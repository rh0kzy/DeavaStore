"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";

export default function Header() {
  const { user, isAdmin, logout } = useAuth();
  const { count } = useCart();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = ""; document.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <>
      <header><div className="wrap bar">
        <div className="bar-left">
          <button className={"menu-toggle" + (open ? " active" : "")} type="button"
            aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-menu"
            onClick={() => setOpen(v => !v)}>
            <span /><span /><span />
          </button>
        </div>
        <Link href="/" className="logo" aria-label="Deava home" onClick={() => setOpen(false)}>
          <img src="/images/deava-logo.png" alt="" />
        </Link>
        <div className="bar-right">
        <nav className="desktop-nav" aria-label="Main navigation">
          <Link href="/shop" className="nav-icon" aria-label="Shop" title="Shop">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 10v10h16V10" />
              <path d="M3 10l1.8-5h14.4L21 10" />
              <path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
              <path d="M9 20v-5h6v5" />
            </svg>
          </Link>
          <Link href="/shop#categories" className="nav-icon" aria-label="Categories" title="Categories">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3.5" y="3.5" width="7" height="7" rx="1" />
              <rect x="13.5" y="3.5" width="7" height="7" rx="1" />
              <rect x="3.5" y="13.5" width="7" height="7" rx="1" />
              <rect x="13.5" y="13.5" width="7" height="7" rx="1" />
            </svg>
          </Link>
          <Link href="/contact" className="nav-icon" aria-label="Contact" title="Contact">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3.5" y="5" width="17" height="14" rx="1.5" />
              <path d="m4 6.5 8 6.5 8-6.5" />
            </svg>
          </Link>
          {isAdmin && <Link href="/admin">Admin</Link>}
          {isAdmin ? <><Link href="/orders">Orders</Link><button onClick={() => logout()}>Log out</button></> : (
            <Link href="/login" className="nav-icon" aria-label="Log in" title="Log in">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="8" r="3.5" />
                <path d="M5.5 20a6.5 6.5 0 0 1 13 0" />
              </svg>
            </Link>
          )}
          <Link href="/checkout" className="nav-icon" aria-label={"Cart, " + count + " items"} title="Cart">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
              <path d="M4 7h16l-1.3 13H5.3L4 7z" />
              <path d="M9 7V5a3 3 0 0 1 6 0v2" />
            </svg>
            <span className="nav-count">{count}</span>
          </Link>
        </nav>
        <div className="mobile-actions">
          <Link href="/checkout" className="cart-mini" aria-label={"Cart, " + count + " items"} onClick={() => setOpen(false)}>
            <svg viewBox="0 0 24 24" aria-hidden="true" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M4 7h16l-1.3 13H5.3L4 7z" /><path d="M9 7V5a3 3 0 0 1 6 0v2" />
            </svg>
            <span>{count}</span>
          </Link>
        </div>
        </div>
      </div></header>

      {open && (
        <div className="mobile-menu" id="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="mobile-menu-top">
            <span className="script">Menu</span>
            <button type="button" className="menu-close" aria-label="Close menu" onClick={() => setOpen(false)}>×</button>
          </div>
          <nav aria-label="Mobile navigation">
            <Link href="/shop" onClick={() => setOpen(false)}>Shop</Link>
            <Link href="/shop#categories" onClick={() => setOpen(false)}>Categories</Link>
            <Link href="/contact" onClick={() => setOpen(false)}>Contact</Link>
            <Link href="/orders" onClick={() => setOpen(false)}>Orders</Link>
            {isAdmin && <Link href="/admin" onClick={() => setOpen(false)}>Admin</Link>}
            {isAdmin ? (
              <>
                <Link href="/orders" onClick={() => setOpen(false)}>Orders</Link>
                <button type="button" onClick={() => { logout(); setOpen(false); }}>Log out</button>
              </>
            ) : (
              <Link href="/login" onClick={() => setOpen(false)}>Login</Link>
            )}
            <Link href="/checkout" onClick={() => setOpen(false)}>Cart ({count})</Link>
          </nav>
          <p className="mobile-menu-foot">Jewelry for every version of you.</p>
        </div>
      )}
    </>
  );
}
