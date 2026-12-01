"use client";
import { useEffect } from "react";

export default function PwaRegistrar() {
  useEffect(() => {
    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Offline support is best-effort; the store stays usable online.
      });
    }
  }, []);
  return null;
}
