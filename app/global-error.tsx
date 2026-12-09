"use client";
/** Last-resort error screen (errors in the root layout itself). Same stale-build reload rule as app/error.tsx. */
import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
    const stale = /ChunkLoadError|Loading chunk|Failed to load chunk|Failed to fetch dynamically imported module|Importing a module script failed|module factory is not available|was instantiated because it was required/i.test(`${error?.name} ${error?.message}`);
    const last = Number(sessionStorage.getItem("kw-chunk-reload") || 0);
    if (stale && Date.now() - last > 30_000) {
      sessionStorage.setItem("kw-chunk-reload", String(Date.now()));
      window.location.reload();
    }
  }, [error]);
  return (
    <html lang="en-IN">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#f4f6fb", color: "#1a1a1a", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0 }}>
        <div style={{ background: "#fff", borderRadius: 20, padding: 32, maxWidth: 420, textAlign: "center" }}>
          <h1 style={{ fontSize: 24, margin: "0 0 8px" }}>This page did not load</h1>
          <p style={{ color: "#475569", margin: "0 0 20px" }}>Please try again.</p>
          <button onClick={reset} style={{ background: "#fed11c", border: 0, borderRadius: 12, padding: "12px 20px", fontWeight: 700, cursor: "pointer" }}>Try again</button>
        </div>
      </body>
    </html>
  );
}
