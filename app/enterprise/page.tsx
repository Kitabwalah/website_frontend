import { permanentRedirect } from "next/navigation";

export default function EnterpriseRedirect() {
  permanentRedirect("/business/enterprise");
}
