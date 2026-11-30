"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import PasswordField from "@/components/PasswordField";

export default function Register() {
  const { register } = useAuth();
  const router = useRouter();
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [error, setError] = useState("");
  return (
    <main className="wrap"><form className="panel" onSubmit={async e => {
      e.preventDefault(); setError("");
      try { await register(email, password, name); router.push("/checkout"); } catch { setError("Could not create account. Use a valid email and 6+ character password."); }
    }}>
      <h1 className="serif" style={{fontSize:38}}>Create your account</h1>
      <label htmlFor="name">Full name</label><input id="name" autoComplete="name" required value={name} onChange={e => setName(e.target.value)} />
      <label htmlFor="email">Email</label><input id="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
      <PasswordField id="password" value={password} onChange={setPassword} autoComplete="new-password" minLength={6} />
      {error && <p className="error">{error}</p>}
      <button className="btn red" style={{marginTop:20}} type="submit">Sign up</button>
    </form></main>
  );
}
