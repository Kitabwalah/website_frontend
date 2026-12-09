"use client";
/**
 * One admin banner between home sections. Banners come from
 * GET /catalog/banners?placement=<top|middle> (the same live list the admin
 * portal manages); slot N shows the Nth banner of that placement, so adding
 * banners in the admin fills more slots. Renders nothing when there is no
 * banner for the slot.
 *
 * Pass `initial` (the server's list) to render straight away with no shift.
 * Without it the list is fetched once the slot comes within 600px of the
 * viewport; the image box keeps its own height while it loads.
 * "Sponsored" shows only when the banner itself says so.
 */
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Banner } from "@/lib/types";
import { cn } from "@/lib/format";
import { actionHref } from "./links";

type Placement = "top" | "middle";

function isSponsored(b: Banner) {
  const flagged = (b as Banner & { sponsored?: unknown }).sponsored === true;
  return flagged || /^\s*(sponsored|ad|advertisement)\s*$/i.test(b.subtitle ?? "");
}

export function AdSlot({ placement = "middle", slot = 0, initial, className }: { placement?: Placement; slot?: number; initial?: Banner[]; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    if (initial) return;
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setNear(true), io.disconnect()), { rootMargin: "600px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [initial]);

  const q = useQuery({
    queryKey: ["banners", placement],
    queryFn: () => api<Banner[]>("/catalog/banners", { query: { placement }, token: null }),
    enabled: !initial && near,
    staleTime: 5 * 60_000,
  });

  const list = initial ?? q.data ?? [];
  const b = list[slot];
  if (!b) return <div ref={ref} aria-hidden className="h-0" />;

  const href = actionHref(b);
  const sponsored = isSponsored(b);
  const body = (
    <span
      // slop-ok[rounded]: brief v3 §6.1 r-xl poster on phones, r-2xl on desktop; .lift is §6.2 e1
      className="lift relative block aspect-[2/1] overflow-hidden rounded-xl bg-surface-2 md:aspect-auto md:h-[240px] md:rounded-2xl lg:h-[280px]"
      style={{ backgroundColor: b.colors?.sides || undefined }}
    >
      <Image src={b.imageUrl} alt={b.title || "Offer"} fill sizes="(max-width: 768px) calc(100vw - 32px), 560px" className="object-contain" />
      {sponsored ? <span className="absolute left-3 top-3 rounded-xs bg-surface/90 px-1.5 py-0.5 text-[11px] font-semibold text-ink-3">Sponsored</span> : null}
    </span>
  );

  return (
    <div ref={ref} className={cn(className)} aria-label={b.title || "Offer"} role="region">
      {href ? (
        href.startsWith("http") ? (
          <a href={href} target="_blank" rel={sponsored ? "noopener noreferrer sponsored" : "noopener noreferrer"} className="block">
            {body}
          </a>
        ) : (
          <Link href={href} className="block">
            {body}
          </Link>
        )
      ) : (
        body
      )}
    </div>
  );
}
