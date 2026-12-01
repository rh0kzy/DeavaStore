"use client";
import Link from "next/link";

export default function OfflinePage() {
  return (
    <main className="wrap" style={{ maxWidth: 560, margin: "0 auto", padding: "80px 20px" }}>
      <h1 className="serif" style={{ fontSize: 44, lineHeight: 1 }}>You&apos;re offline.</h1>
      <p className="muted" style={{ margin: "16px 0 24px" }}>
        Deava needs a connection to load the catalogue and place orders. Check your connection and try again.
      </p>
      <button
        className="btn red"
        type="button"
        onClick={() => {
          if (typeof navigator !== "undefined" && navigator.onLine) window.location.reload();
          else window.location.href = "/";
        }}
      >
        Retry
      </button>
      <p style={{ marginTop: 16 }}>
        <Link href="/" className="muted">Back to home →</Link>
      </p>
    </main>
  );
}
