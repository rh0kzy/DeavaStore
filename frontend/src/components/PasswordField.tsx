"use client";
import { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";

type Props = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  minLength?: number;
  label?: string;
};

export default function PasswordField({ id, value, onChange, autoComplete, minLength, label }: Props) {
  const [show, setShow] = useState(false);
  const { t } = useLanguage();
  return (
    <div className="password-field">
      <label htmlFor={id}>{label ?? t("password.label")}</label>
      <div className="password-wrap">
        <input id={id} type={show ? "text" : "password"} autoComplete={autoComplete}
          required minLength={minLength} value={value} onChange={e => onChange(e.target.value)} />
        <button type="button" aria-label={show ? t("password.hideLabel") : t("password.showLabel")} aria-pressed={show}
          onClick={() => setShow(v => !v)}>{show ? t("password.hide") : t("password.show")}</button>
      </div>
    </div>
  );
}
