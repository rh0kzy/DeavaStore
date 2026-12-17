"use client";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import PasswordField from "@/components/PasswordField";
import Link from "next/link";

export default function Login() {
  const { login } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [error, setError] = useState("");
  return (
    <main className="wrap"><form className="panel" onSubmit={async e => {
      e.preventDefault(); setError("");
      try {
        await login(email, password);
        const uid = auth().currentUser?.uid;
        let isAdmin = false;
        if (uid) {
          try { const snap = await getDoc(doc(db(), "admins", uid)); isAdmin = snap.exists(); } catch { isAdmin = false; }
        }
        router.push(isAdmin ? "/admin" : "/");
      } catch { setError(t("login.error")); }
    }}>
      <Image src="/images/deava-logo.png" alt="Deava" width={190} height={52} style={{ display: "block", width: "min(190px,60%)", height: "auto", margin: "0 auto 18px" }} />
      <h1 className="serif center" style={{ fontSize: 38 }}>{t("login.title")}</h1>
      <label htmlFor="email">{t("login.email")}</label><input id="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
      <PasswordField id="password" value={password} onChange={setPassword} autoComplete="current-password" />
      {error && <p className="error">{error}</p>}
      <button className="btn red" style={{ marginTop: 20 }} type="submit">{t("nav.login")}</button>
      <p className="muted center" style={{ marginTop: 16 }}>
        <Link className="inline-link" href="/signup">{t("login.signup")}</Link>
      </p>
    </form></main>
  );
}
