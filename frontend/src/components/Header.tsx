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
        <Link href="/" className="logo" aria-label="Deava home" onClick={() => setOpen(false)}>
          <img src="/images/deava-logo.png" alt="" />
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          <Link href="/shop">Shop</Link>
          <Link href="/#instagram">Instagram</Link>
          {isAdmin && <Link href="/admin">Admin</Link>}
          {user ? <><Link href="/orders">Orders</Link><button onClick={() => logout()}>Log out</button></> : <><Link href="/login">Log in</Link><Link href="/register">Sign up</Link></>}
          <Link href="/checkout">Cart ({count})</Link>
        </nav>
        <div className="mobile-actions">
          <Link href="/checkout" className="cart-mini" aria-label={"Cart, " + count + " items"} onClick={() => setOpen(false)}>
            <svg viewBox="0 0 24 24" aria-hidden="true" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M4 7h16l-1.3 13H5.3L4 7z" /><path d="M9 7V5a3 3 0 0 1 6 0v2" />
            </svg>
            <span>{count}</span>
          </Link>
          <button className={"menu-toggle" + (open ? " active" : "")} type="button"
            aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-menu"
            onClick={() => setOpen(v => !v)}>
            <span /><span /><span />
          </button>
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
            <Link href="/#instagram" onClick={() => setOpen(false)}>Instagram</Link>
            <Link href="/orders" onClick={() => setOpen(false)}>Orders</Link>
            {isAdmin && <Link href="/admin" onClick={() => setOpen(false)}>Admin</Link>}
            {user ? (
              <>
                <Link href="/login" onClick={() => setOpen(false)}>Account</Link>
                <button type="button" onClick={() => { logout(); setOpen(false); }}>Log out</button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setOpen(false)}>Log in</Link>
                <Link href="/register" onClick={() => setOpen(false)}>Sign up</Link>
              </>
            )}
            <Link href="/checkout" onClick={() => setOpen(false)}>Cart ({count})</Link>
          </nav>
          <p className="mobile-menu-foot">Jewelry for every version of you.</p>
        </div>
      )}
    </>
  );
}
