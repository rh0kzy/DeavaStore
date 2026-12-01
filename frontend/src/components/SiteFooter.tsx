"use client";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";

export default function SiteFooter() {
  const { t } = useLanguage();
  return (
    <footer>
      <div className="wrap">
        © Deava · {t("footer.copy")} · <Link href="/contact">{t("footer.contact")}</Link>
      </div>
    </footer>
  );
}
