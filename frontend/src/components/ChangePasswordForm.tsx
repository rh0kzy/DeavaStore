"use client";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import type { TranslationKey } from "@/lib/i18n";
import PasswordField from "./PasswordField";

function errorKey(err: unknown): TranslationKey {
  const code = err && typeof err === "object" && "code" in err
    ? String((err as { code: unknown }).code)
    : "";
  if (code === "auth/wrong-password" || code === "auth/invalid-credential" || code === "auth/invalid-login-credentials") {
    return "settings.errorCurrent";
  }
  if (code === "auth/weak-password") return "settings.errorWeak";
  if (code === "auth/too-many-requests") return "settings.errorTooMany";
  return "settings.errorGeneric";
}

export default function ChangePasswordForm() {
  const { changePassword } = useAuth();
  const { t } = useLanguage();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!current || !next) { setError(t("settings.errorRequired")); return; }
    if (next.length < 6) { setError(t("settings.errorWeak")); return; }
    if (next !== confirm) { setError(t("settings.errorMismatch")); return; }
    if (next === current) { setError(t("settings.errorSame")); return; }
    setBusy(true);
    try {
      await changePassword(current, next);
      setCurrent("");
      setNext("");
      setConfirm("");
      setSuccess(t("settings.success"));
    } catch (err) {
      setError(t(errorKey(err)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="panel" onSubmit={onSubmit}>
      <PasswordField id="current-password" label={t("settings.currentPassword")} value={current}
        onChange={setCurrent} autoComplete="current-password" />
      <PasswordField id="new-password" label={t("settings.newPassword")} value={next}
        onChange={setNext} autoComplete="new-password" minLength={6} />
      <PasswordField id="confirm-password" label={t("settings.confirmPassword")} value={confirm}
        onChange={setConfirm} autoComplete="new-password" minLength={6} />
      {error && <p className="error" role="alert">{error}</p>}
      {success && <p className="success" role="status">{success}</p>}
      <button className="btn red" style={{ marginTop: 20 }} type="submit" disabled={busy}>
        {busy ? t("settings.saving") : t("settings.submit")}
      </button>
    </form>
  );
}
