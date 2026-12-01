"use client";
import type { ReactNode } from "react";
import { useLanguage } from "@/context/LanguageContext";

export function CatalogLoading() {
  const { t } = useLanguage();
  return <p className="muted" role="status">{t("cart.loading")}</p>;
}

export function CatalogError({ retry }: { retry: () => void }) {
  const { t } = useLanguage();
  return (
    <div className="admin-state" role="alert">
      <p className="muted">{t("cart.error")}</p>
      <button className="btn ghost" type="button" onClick={retry} style={{ marginTop: 12 }}>{t("cart.retry")}</button>
    </div>
  );
}

export function CatalogEmpty({ message }: { message: string }) {
  return <p className="muted center">{message}</p>;
}

export function CatalogShell({ children }: { children: ReactNode }) {
  return <div className="grid">{children}</div>;
}
