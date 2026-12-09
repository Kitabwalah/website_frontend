import type { Metadata } from "next";
import { Reviews } from "@/components/account/Lists";

export const metadata: Metadata = { title: "My reviews" };

export default function Page() {
  return <Reviews />;
}
