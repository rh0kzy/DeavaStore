"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { isAdmin } from "@/lib/admin";

export default function AdminHome() {
  const { user, loading } = useAuth();
  const [allowed, setAllowed] = useState(false);
  useEffect(() => { if (user) isAdmin(user.uid).then(setAllowed).catch(() => setAllowed(false)); }, [user]);
  if (loading) return <main className="wrap"><p className="muted">Loading…</p></main>;
  if (!allowed) return <main className="wrap panel center"><h1 className="serif">Admin area</h1><p className="muted">Access denied. Sign in with an admin account.</p></main>;
  return <main className="wrap"><h1 className="serif" style={{fontSize:44}}>Admin</h1><div className="panel"><p><Link href="/admin/orders">Orders →</Link></p><p><Link href="/admin/products">Products →</Link></p></div></main>;
}
