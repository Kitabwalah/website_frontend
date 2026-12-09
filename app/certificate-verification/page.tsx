import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/ui/primitives";
import { CertificateLookup } from "@/components/content/CertificateLookup";
import { ServiceHero } from "@/components/services/ui";
import { r28 } from "@/components/services/shape";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Certificate verification",
    description: "Verify a Kitabwalah internship certificate by its certificate number: student name, course, hours completed and award date.",
    alternates: { canonical: "/certificate-verification" },
  };
}

export default function CertificateVerificationPage() {
  return (
    <>
      <ServiceHero tone="brand" compact overlap title="Certificate verification" intro="Enter the certificate number printed on a Kitabwalah internship certificate to confirm it is genuine." />
      <Container className="relative -mt-20 pb-12">
        <div className="mx-auto max-w-[760px]">
        <div className={`${r28} bg-surface p-5 sm:p-7`}>
          <Suspense fallback={<div className="skeleton h-12 w-full" />}>
            <CertificateLookup />
          </Suspense>
        </div>
      </div>
      </Container>
    </>
  );
}
