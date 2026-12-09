import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/primitives";
import { PageTitle } from "@/components/services/ui";
import { PrintStore } from "@/components/services/print/PrintStore";

export const metadata: Metadata = {
  title: "Print documents online: PDF and Word printing with delivery",
  description: "Upload PDF or DOCX files, choose colour or black and white, paper size, sides and binding, see the price at once and get your prints delivered by Kitabwalah.",
  alternates: { canonical: "/print" },
};

export default function PrintPage() {
  return (
    <Container className="py-6">
      <PageTitle
        title="Print documents"
        intro="Upload your notes, assignments or project files. We print them and deliver to your door."
        action={
          <Link href="/print/orders" className="text-sm font-semibold text-ink-2 underline underline-offset-2">
            My print orders
          </Link>
        }
      />
      <PrintStore />
    </Container>
  );
}
