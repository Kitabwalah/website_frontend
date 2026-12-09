import type { Metadata } from "next";
import { PrintStore } from "@/components/services/print/PrintStore";

export const metadata: Metadata = {
  title: "Print documents online: PDF and Word printing with delivery",
  description: "Upload PDF or DOCX files, choose colour or black and white, paper size, sides and binding, see the price at once and get your prints delivered by Kitabwalah.",
  alternates: { canonical: "/print" },
};

export default function PrintPage() {
  return (
    <div className="pb-12">
      <PrintStore />
    </div>
  );
}
