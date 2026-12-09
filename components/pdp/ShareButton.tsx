"use client";
import { toast } from "@/components/ui/Toast";
import { Icon } from "@/components/ui/Icon";
import { iconBtn } from "@/components/checkout/kit";
import { track } from "@/lib/analytics";

export function ShareButton({ title, url, material = false }: { title: string; url: string; material?: boolean }) {
  return (
    <button
      type="button"
      aria-label="Share"
      className={iconBtn(material)}
      onClick={async () => {
        track("share", { method: "web", content_type: "product", item_id: url });
        try {
          if (navigator.share) {
            await navigator.share({ title, url });
            return;
          }
          await navigator.clipboard.writeText(url);
          toast.ok("Link copied");
        } catch {
          /* dismissed */
        }
      }}
    >
      <Icon name="share" size={18} />
    </button>
  );
}
