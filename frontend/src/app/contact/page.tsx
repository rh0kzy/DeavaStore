"use client";
import { useLanguage } from "@/context/LanguageContext";

// Deava's WhatsApp contact line (Algeria).
const WHATSAPP_URL =
  "https://wa.me/213775291025?text=Hello%20Deava%2C%20I%20have%20a%20question...";
const TEL_URL = "tel:+213775291025";

export default function Contact() {
  const { t } = useLanguage();
  return (
    <main className="wrap">
      <h1 className="serif" style={{ fontSize: 40 }}>{t("contact.title")}</h1>
      <section className="panel center">
        <p className="muted" style={{ marginBottom: 14 }}>{t("contact.intro")}</p>
        <p>
          <a className="serif" href={TEL_URL} aria-label={"+213 7 75 29 10 25 " + t("contact.call")}
            style={{ fontSize: 28, textDecoration: "none" }}>+213 7 75 29 10 25</a>
        </p>
        <p className="muted" style={{ fontSize: 13 }}>{t("contact.tap")}</p>
        <a className="btn red" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer"
          aria-label={t("contact.ctaLabel")}
          style={{ display: "inline-flex", alignItems: "center", gap: 8, marginTop: 20 }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20.5 11.6a8.5 8.5 0 0 1-12.4 7.6L3.5 20.5l1.4-4.4a8.5 8.5 0 1 1 15.6-4.5Z" />
            <path d="M9 9.2c.2-.5.4-.5.7-.5h.5c.2 0 .4 0 .6.5l.7 1.6c.1.3 0 .5-.1.6l-.4.5c.2.4.5.8.9 1.1.3.3.7.6 1.1.8l.5-.4c.2-.2.4-.2.6-.1l1.6.7c.3.1.4.3.4.6v.5c0 .4-.2.7-.6.9-.5.2-1.1.3-1.7.1a7 7 0 0 1-3.4-3c-.9-1.5-1.1-3.4-.6-5Z" />
          </svg>
          {t("contact.cta")}
        </a>
      </section>
    </main>
  );
}
