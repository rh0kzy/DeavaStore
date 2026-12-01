"use client";
import { useLanguage } from "@/context/LanguageContext";
import { LANGUAGES } from "@/lib/i18n";

export default function LanguageSwitcher() {
  const { lang, setLang, t } = useLanguage();
  return (
    <div className="lang-switcher" role="group" aria-label={t("lang.label")}>
      {LANGUAGES.map(({ code, label }) => (
        <button
          key={code}
          type="button"
          className="lang-option"
          aria-pressed={lang === code}
          aria-label={code === "en" ? "English" : "Français"}
          onClick={() => setLang(code)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
