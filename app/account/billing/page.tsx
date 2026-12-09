import type { Metadata } from "next";
import { Billing } from "@/components/account/Lists";

export const metadata: Metadata = { title: "GST billing details" };

export default function Page() {
  return <Billing />;
}
