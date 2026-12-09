"use client";
import { toast } from "@/components/ui/Toast";
import { Icon } from "@/components/ui/Icon";
import { track } from "@/lib/analytics";

export function ShareButton({ title, url }: { title: string; url: string }) {
  return (
    <button
      type="button"
      aria-label="Share"
      className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface text-ink-2 transition-colors hover:border-line-strong"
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
