import { cn } from "@/lib/format";
import { CONDITION_LABELS, type BookCondition } from "../types";

/** Used-book grade colours (DESIGN_DIRECTION §5.7). */
export const GRADE_TONE: Record<BookCondition, string> = {
  like_new: "bg-ok-ground text-ok",
  good: "bg-request-tint text-request-deep",
  acceptable: "bg-warn-ground text-warn",
  poor: "bg-surface-3 text-ink-2",
};

export function GradeBadge({ condition, className, large }: { condition: BookCondition; className?: string; large?: boolean }) {
  return (
    <span className={cn("inline-flex items-center rounded-xs font-semibold", large ? "h-7 px-2.5 text-[14px]" : "h-5 px-1.5 text-[12px]", GRADE_TONE[condition] ?? GRADE_TONE.poor, className)}>
      {CONDITION_LABELS[condition] ?? "Used"}
    </span>
  );
}
