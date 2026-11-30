"use client";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";

export default function Header() {
  const { user, isAdmin, logout } = useAuth();
  const { count } = useCart();
  return (
    <header><div className="wrap bar">
      <Link href="/" className="script" style={{fontSize:28}}>Deava</Link>
      <nav>
        <Link href="/shop">Shop</Link>
        <Link href="/#instagram">Instagram</Link>
        {isAdmin && <Link href="/admin">Admin</Link>}
        {user ? <><Link href="/orders">Orders</Link><button onClick={() => logout()}>Log out</button></> : <><Link href="/login">Log in</Link><Link href="/register">Sign up</Link></>}
        <Link href="/checkout">Cart ({count})</Link>
      </nav>
    </div></header>
  );
}
