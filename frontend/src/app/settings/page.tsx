"use client";
import Link from "next/link";
import ChangePasswordForm from "@/components/ChangePasswordForm";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";

export default function SettingsPage() {
  const { user, loading } = useAuth();
  const { t } = useLanguage();
  if (loading) {
    return <main className="wrap"><p className="muted">{t("settings.loading")}</p></main>;
  }
  if (!user) {
    return (
      <main className="wrap panel center">
        <p className="muted">{t("settings.loginRequired")}</p>
        <Link className="btn red" href="/login" style={{ marginTop: 16 }}>{t("nav.login")}</Link>
      </main>
    );
  }
  return (
    <main className="wrap">
      <h1 className="serif" style={{ fontSize: 40 }}>{t("settings.title")}</h1>
      <p className="muted">{t("settings.description")}</p>
      <p className="muted" style={{ fontSize: 13, marginTop: 4 }}>{t("settings.signedInAs", { email: user.email ?? "" })}</p>
      <ChangePasswordForm />
    </main>
  );
}
