"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [error, setError] = useState("");
  return (
    <main className="wrap"><form className="panel" onSubmit={async e => {
      e.preventDefault(); setError("");
      try { await login(email, password); router.push("/orders"); } catch { setError("Invalid email or password."); }
    }}>
      <h1 className="serif" style={{fontSize:38}}>Log in</h1>
      <label htmlFor="email">Email</label><input id="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
      <label htmlFor="password">Password</label><input id="password" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
      {error && <p className="error">{error}</p>}
      <button className="btn red" style={{marginTop:20}} type="submit">Log in</button>
    </form></main>
  );
}
