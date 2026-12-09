import type { Metadata } from "next";
import { Returns } from "@/components/account/Lists";

export const metadata: Metadata = { title: "Returns" };

export default function Page() {
  return <Returns />;
}
