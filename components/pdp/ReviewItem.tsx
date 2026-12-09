import { formatDate } from "@/lib/format";
import type { Review } from "@/lib/types";
import { Icon } from "@/components/ui/Icon";

export function RatingChip({ value, size = "md" }: { value: number; size?: "sm" | "md" }) {
  return (
    <span className={size === "sm" ? "inline-flex items-center gap-0.5 rounded-xs bg-ok px-1 text-[11px] font-bold leading-[18px] text-surface" : "inline-flex h-6 items-center gap-1 rounded-xs bg-ok px-2 text-[13px] font-semibold text-surface"}>
      {value.toFixed(1)}
      <Icon name="star" size={size === "sm" ? 10 : 12} strokeWidth={2.5} fill="currentColor" />
    </span>
  );
}

export function ReviewItem({ r }: { r: Review }) {
  const name = (r.reviewerName as string | undefined) ?? r.userName ?? "Customer";
  const body = (r.content as string | undefined) ?? r.comment ?? "";
  const reply = r.vendorReply as string | null | undefined;
  return (
    <li className="py-5 first:pt-0">
      <div className="flex items-center gap-2">
        <RatingChip value={r.rating} size="sm" />
        {r.title ? <span className="text-[16px] font-semibold text-ink">{r.title}</span> : null}
      </div>
      {body ? <p className="mt-2 whitespace-pre-line text-[15px] leading-[22px] text-ink-2">{body}</p> : null}
      <p className="mt-2 flex flex-wrap items-center gap-x-2 text-[12px] text-ink-3">
        <span className="font-semibold text-ink-2">{name}</span>
        {r.isVerifiedPurchase ? (
          <span className="inline-flex items-center gap-0.5 text-ok">
            <Icon name="check" size={12} strokeWidth={2.5} />
            Verified purchase
          </span>
        ) : null}
        <span>{formatDate(r.createdAt)}</span>
      </p>
      {reply ? (
        /* slop-ok[rounded]: brief v3 §6.1 iOS radius scale */
        <div className="mt-2 rounded-md bg-surface-2 p-2.5 text-[13px] text-ink-2">
          <span className="font-bold text-ink">Seller reply: </span>
          {reply}
        </div>
      ) : null}
    </li>
  );
}
