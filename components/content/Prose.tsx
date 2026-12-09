import { sanitize } from "@/lib/sanitize";
import { cn } from "@/lib/format";

/** Rich text from the CMS or the bundled policy copy, always sanitised on the server. */
export function Prose({ html, className }: { html: string; className?: string }) {
  return <div className={cn("prose-kw max-w-3xl text-[15px] [&_blockquote]:my-4 [&_blockquote]:rounded-sm [&_blockquote]:bg-warn-ground [&_blockquote]:px-4 [&_blockquote]:py-2 [&_h3]:mt-5", className)} dangerouslySetInnerHTML={{ __html: sanitize(html) }} />;
}
