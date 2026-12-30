"use client";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { isAdmin } from "@/lib/admin";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import PasswordField from "@/components/PasswordField";

export default function Login() {
  const { login } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  return (
    <main className="wrap"><form className="panel" onSubmit={async e => {
      e.preventDefault(); setError("");
      try {
        await login(email, password);
      } catch { setError(t("login.error")); return; }
      let admin = false;
      try {
        const uid = auth().currentUser?.uid;
        if (!uid) throw new Error("No signed-in user");
        admin = await isAdmin(uid);
      } catch { setError(t("login.roleCheckError")); return; }
      if (!admin) {
        try {
          await signOut(auth());
        } catch {
          // The account is still not an admin; never redirect it to /admin.
        }
        setError(t("login.adminOnly"));
        return;
      }
      router.push("/admin");
    }}>
      <Image src="/images/deava-logo.png" alt="Deava" width={190} height={52} style={{ display: "block", width: "min(190px,60%)", height: "auto", margin: "0 auto 18px" }} />
      <h1 className="serif center" style={{ fontSize: 38 }}>{t("login.title")}</h1>
      <p className="muted center" style={{ margin: "4px 0 12px", fontSize: 13 }}>{t("login.adminHint")}</p>
      <label htmlFor="email">{t("login.email")}</label><input id="email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
      <PasswordField id="password" value={password} onChange={setPassword} autoComplete="current-password" />
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn red" style={{ marginTop: 20 }} type="submit">{t("nav.login")}</button>
    </form></main>
  );
}
