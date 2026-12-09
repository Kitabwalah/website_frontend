"use client";
import Link from "next/link";
import { useEffect } from "react";
import { Container } from "@/components/ui/primitives";
import { Button, buttonClass } from "@/components/checkout/kit";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
    // After a new deploy, an open tab asks for old JS chunks that no longer exist.
    // Reload once to pick up the new build instead of showing an error.
    const stale = /ChunkLoadError|Loading chunk|Failed to load chunk|Failed to fetch dynamically imported module|Importing a module script failed|module factory is not available|was instantiated because it was required/i.test(`${error?.name} ${error?.message}`);
    // At most one automatic reload every 30 s, so a real bug can never loop.
    const last = typeof window !== "undefined" ? Number(sessionStorage.getItem("kw-chunk-reload") || 0) : 0;
    if (stale && typeof window !== "undefined" && Date.now() - last > 30_000) {
      sessionStorage.setItem("kw-chunk-reload", String(Date.now()));
      window.location.reload();
    }
  }, [error]);
  return (
    <Container className="py-10">
      {/* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */}
      <div className="mx-auto max-w-xl rounded-2xl bg-surface p-6 text-center sm:p-12">
      <h1 className="text-[28px] font-bold leading-[34px] tracking-[-0.008em] text-ink">This page did not load</h1>
      <p className="mx-auto mt-2 max-w-md text-[15px] text-ink-2">Something went wrong on our side. Try again, or go back to the shop.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button size="lg" onClick={reset}>Try again</Button>
        <Link href="/" className={buttonClass("outline", "lg")}>Go to the shop</Link>
      </div>
      <p className="mt-6 break-words text-[12px] text-ink-3">{error?.digest ? `Error ${error.digest}` : error?.message ? `Details: ${error.message.slice(0, 160)}` : null}</p>
      </div>
    </Container>
  );
}
