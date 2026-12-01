"use client";
import { useLanguage } from "@/context/LanguageContext";
import { LANGUAGES, type TranslationKey } from "@/lib/i18n";

const LABELS: Record<string, TranslationKey> = { en: "lang.en", fr: "lang.fr" };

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
          aria-label={t(LABELS[code])}
          onClick={() => setLang(code)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
