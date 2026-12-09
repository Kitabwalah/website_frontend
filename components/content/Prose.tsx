import { sanitize } from "@/lib/sanitize";
import { cn } from "@/lib/format";

/**
 * Rich text from the CMS or the bundled policy copy, always sanitised on the
 * server. Reading measure 65ch, 17/28 body, display headings, link colour.
 */
export function Prose({ html, className }: { html: string; className?: string }) {
  return (
    <div
      className={cn(
        "prose-kw max-w-[65ch] text-[17px] leading-[28px] text-ink-2",
        "[&_h1]:text-[28px] [&_h1]:leading-[34px] [&_h2]:mt-9 [&_h2]:text-[22px] [&_h2]:leading-7 [&_h2]:tracking-[-0.004em] [&_h3]:mt-6 [&_h3]:text-[18px] [&_h3]:leading-6",
        "[&_p]:my-4 [&_li]:my-1.5 [&_strong]:text-ink [&_a]:font-medium [&_a]:text-link [&_a]:no-underline hover:[&_a]:underline",
        "[&_blockquote]:my-6 [&_blockquote]:rounded-sm [&_blockquote]:bg-brand-tint-2 [&_blockquote]:px-5 [&_blockquote]:py-3 [&_img]:rounded-sm [&_table]:text-[15px]",
        className,
      )}
      dangerouslySetInnerHTML={{ __html: sanitize(html) }}
    />
  );
}
