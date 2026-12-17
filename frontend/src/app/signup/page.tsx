"use client";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import PasswordField from "@/components/PasswordField";
import Link from "next/link";

export default function Signup() {
  const { signup } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  return (
    <main className="wrap"><form className="panel" onSubmit={async e => {
      e.preventDefault(); setError("");
      if (password.length < 6) { setError(t("signup.error")); return; }
      if (password !== confirm) { setError(t("signup.error")); return; }
      try { await signup(email, password); router.push("/"); } catch { setError(t("signup.error")); }
    }}>
      <Image src="/images/deava-logo.png" alt="Deava" width={190} height={52} style={{ display: "block", width: "min(190px,60%)", height: "auto", margin: "0 auto 18px" }} />
      <h1 className="serif center" style={{ fontSize: 38 }}>{t("signup.title")}</h1>
      <label htmlFor="email">{t("signup.email")}</label><input id="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
      <label htmlFor="password">{t("signup.password")}</label><PasswordField id="password" value={password} onChange={setPassword} autoComplete="new-password" />
      <label htmlFor="confirm">{t("signup.confirm")}</label><PasswordField id="confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" />
      {error && <p className="error">{error}</p>}
      <button className="btn red" style={{ marginTop: 20 }} type="submit">{t("signup.submit")}</button>
      <p className="muted center" style={{ marginTop: 16 }}>
        <Link className="inline-link" href="/login">{t("signup.haveAccount")}</Link>
      </p>
    </form></main>
  );
}
