import type { Metadata } from "next";
import { Addresses } from "@/components/account/Lists";

export const metadata: Metadata = { title: "Addresses" };

export default function Page() {
  return <Addresses />;
}
