/**
 * Small hero illustrations for service pages that have no app artwork:
 * Request a book (a book with a magnifier, drawn in the request teal) and
 * Help and support (the app's mascot, waving).
 */
import { cn } from "@/lib/format";
import { Mascot } from "@/components/assistant/Mascot";
import m from "./motion.module.css";

export function RequestArt({ className }: { className?: string }) {
  return (
    <svg width="220" height="170" viewBox="0 0 220 170" fill="none" aria-hidden className={className}>
      <ellipse cx="110" cy="156" rx="78" ry="8" fill="#14524E" opacity=".08" />
      <g transform="translate(46 22)">
        <rect x="0" y="6" width="112" height="126" rx="10" fill="#268F88" />
        <rect x="10" y="0" width="112" height="126" rx="10" fill="#FFFFFF" />
        <rect x="10" y="0" width="16" height="126" rx="8" fill="#E3F3F1" />
        <rect x="38" y="22" width="64" height="8" rx="4" fill="#268F88" />
        <rect x="38" y="40" width="72" height="5" rx="2.5" fill="#CFE7E4" />
        <rect x="38" y="52" width="56" height="5" rx="2.5" fill="#CFE7E4" />
        <rect x="38" y="64" width="66" height="5" rx="2.5" fill="#CFE7E4" />
        {/* slop-ok[neon-hex]: brand yellow label on the illustrated book */}
        <rect x="38" y="96" width="40" height="14" rx="7" fill="#FED11C" />
      </g>
      <g className={m.seek}>
        <circle cx="150" cy="96" r="26" fill="#FFFFFF" fillOpacity=".55" stroke="#14524E" strokeWidth="7" />
        <path d="M169 115 L190 136" stroke="#14524E" strokeWidth="10" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function SupportArt({ className }: { className?: string }) {
  return (
    <span className={cn("relative grid h-[170px] w-[200px] place-items-center", className)} aria-hidden>
      <span className="circle absolute h-[150px] w-[150px] bg-surface/70" />
      <span className={cn("relative", m.wave)}>
        <Mascot size={140} />
      </span>
    </span>
  );
}
