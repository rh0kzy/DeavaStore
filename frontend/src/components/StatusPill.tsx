import type { OrderStatus } from "@/lib/types";

/** Consistent, coloured status label used across the admin order screens. */
export default function StatusPill({ status }: { status: OrderStatus }) {
  return <span className={"status-pill status-" + status}>{status}</span>;
}
