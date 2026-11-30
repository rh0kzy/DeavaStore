"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/context/AuthContext";
import { isAdmin } from "@/lib/admin";

type AdminShellProps = {
  title: string;
  description: string;
  children: ReactNode;
};

const LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/products", label: "Products" },
];

const AdminAccessContext = createContext(false);

/** True only inside an authorised AdminShell; children use it to gate their data loading. */
export function useAdminAccess(): boolean { return useContext(AdminAccessContext); }

/** Shared guard and layout for every admin screen. */
export default function AdminShell({ title, description, children }: AdminShellProps) {
  const { user, loading, logout } = useAuth();
  const [allowed, setAllowed] = useState(false);
  const [checking, setChecking] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;
    if (!user) { setAllowed(false); setChecking(false); return; }
    let cancelled = false;
    setChecking(true);
    isAdmin(user.uid)
      .then(admin => { if (!cancelled) { setAllowed(admin); setChecking(false); } })
      .catch(() => { if (!cancelled) { setAllowed(false); setChecking(false); } });
    return () => { cancelled = true; };
  }, [user, loading]);

  const pending = loading || (Boolean(user) && checking);
  if (pending) {
    return <main className="wrap admin-gate"><p className="muted">Loading admin area…</p></main>;
  }
  if (!allowed) {
    return (
      <main className="wrap admin-gate">
        <div className="admin-state">
          <span className="script" style={{ color: "var(--garnet2)", fontSize: 24 }}>Deava studio</span>
          <h1 className="serif" style={{ fontSize: 40, marginTop: 8 }}>Admin area</h1>
          <p className="muted" style={{ margin: "10px 0 20px" }}>
            Access denied. Sign in with an admin account to manage orders and products.
          </p>
          <Link className="btn red" href="/login">Sign in</Link>
        </div>
      </main>
    );
  }

  const section = pathname === "/admin" ? "Overview" : LINKS.find(l => l.href === pathname)?.label ?? "Admin";

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar" aria-label="Admin sidebar">
        <Link href="/admin" className="admin-brand" aria-label="Deava admin home">
          <img src="/images/deava-logo.png" alt="Deava" />
          <span className="script">studio · admin</span>
        </Link>

        <nav className="admin-nav" aria-label="Admin navigation">
          {LINKS.map(link => {
            const active = pathname === link.href;
            return (
              <Link key={link.href} href={link.href}
                className={"admin-nav-link" + (active ? " active" : "")}
                aria-current={active ? "page" : undefined}>
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="admin-sidebar-foot">
          <span className="admin-email" title={user?.email ?? undefined}>{user?.email ?? "Admin account"}</span>
          <button type="button" className="btn ghost admin-logout" onClick={() => void logout()}>Log out</button>
        </div>
      </aside>

      <main className="admin-main">
        <div className="admin-topbar">
          <nav className="admin-breadcrumb" aria-label="Breadcrumb">
            <Link href="/admin">Admin</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{section}</span>
          </nav>
          <h1 className="serif admin-title">{title}</h1>
          <p className="muted admin-description">{description}</p>
        </div>
        <div className="admin-content"><AdminAccessContext.Provider value={true}>{children}</AdminAccessContext.Provider></div>
      </main>
    </div>
  );
}
