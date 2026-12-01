"use client";
import { useLanguage } from "@/context/LanguageContext";
import type { OrderStatus } from "@/lib/types";

/** Consistent, coloured status label used across the admin order screens. */
export default function StatusPill({ status }: { status: OrderStatus }) {
  const { ts } = useLanguage();
  return <span className={"status-pill status-" + status}>{ts(status)}</span>;
}
