"use client";
import Link from "next/link";
import { useEffect } from "react";
import { Container } from "@/components/ui/primitives";
import { Button, buttonClass } from "@/components/checkout/kit";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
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
      </div>
    </Container>
  );
}
