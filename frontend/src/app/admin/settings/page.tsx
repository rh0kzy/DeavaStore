"use client";
import AdminShell from "@/components/AdminShell";
import ChangePasswordForm from "@/components/ChangePasswordForm";
import { useLanguage } from "@/context/LanguageContext";

export default function AdminSettings() {
  const { t } = useLanguage();
  return (
    <AdminShell title={t("admin.settingsTitle")} description={t("admin.settingsDescription")}>
      <ChangePasswordForm />
    </AdminShell>
  );
}
