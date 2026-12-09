import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/ui/primitives";
import { CertificateLookup } from "@/components/content/CertificateLookup";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Certificate verification",
    description: "Verify a Kitabwalah internship certificate by its certificate number: student name, course, hours completed and award date.",
    alternates: { canonical: "/certificate-verification" },
  };
}

export default function CertificateVerificationPage() {
  return (
    <Container className="max-w-[760px] py-8">
      <h1 className="text-2xl font-extrabold text-ink sm:text-[28px]">Certificate verification</h1>
      <p className="mt-1.5 text-[15px] text-ink-3">Enter the certificate number printed on a Kitabwalah internship certificate to confirm it is genuine.</p>
      <div className="mt-5 rounded-sm border border-line bg-surface p-5 sm:p-6">
        <Suspense fallback={<div className="skeleton h-12 w-full" />}>
          <CertificateLookup />
        </Suspense>
      </div>
    </Container>
  );
}
