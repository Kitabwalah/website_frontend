import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/primitives";
import { TicketThread } from "@/components/services/support/TicketThread";

export const metadata: Metadata = { title: "Support conversation", robots: { index: false, follow: false } };

export default async function TicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const n = Number(id);
  if (!Number.isInteger(n) || n < 1) notFound();
  return (
    <Container className="py-6 md:py-10">
      <TicketThread id={n} />
    </Container>
  );
}
