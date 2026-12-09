"use client";
import Link from "next/link";
import { useEffect } from "react";
import { Container } from "@/components/ui/primitives";
import { Button, buttonClass } from "@/components/ui/Button";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <Container className="py-16 text-center">
      <h1 className="text-2xl font-bold text-ink">This page did not load</h1>
      <p className="mx-auto mt-2 max-w-md text-ink-3">Something went wrong on our side. Try again, or go back to the shop.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Button onClick={reset}>Try again</Button>
        <Link href="/" className={buttonClass("secondary")}>Go to the shop</Link>
        <Link href="/search" className={buttonClass("ghost")}>Search books</Link>
      </div>
    </Container>
  );
}
