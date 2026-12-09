/** Brand-style illustrations for the business pages (flat shapes in the app palette). */
import { cn } from "@/lib/format";
import { Mascot } from "@/components/assistant/Mascot";

const Y = "#FED11C"; // slop-ok: brand yellow
const INK = "#1A1A1A"; // slop-ok: brand ink

function Frame({ children, className, w = 220, h = 170 }: { children: React.ReactNode; className?: string; w?: number; h?: number }) {
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none" aria-hidden className={className}>
      <ellipse cx={w / 2} cy={h - 12} rx="78" ry="7" fill={INK} opacity=".07" />
      {children}
    </svg>
  );
}

export function SchoolArt({ className }: { className?: string }) {
  return (
    <Frame className={className}>
      <rect x="40" y="62" width="140" height="84" rx="8" fill="#FFFFFF" />
      <path d="M30 66 L110 22 L190 66 Z" fill="#2B64D8" />
      <rect x="96" y="100" width="28" height="46" rx="5" fill={Y} />
      <rect x="54" y="80" width="26" height="22" rx="4" fill="#EAF1FF" />
      <rect x="140" y="80" width="26" height="22" rx="4" fill="#EAF1FF" />
      <rect x="107" y="6" width="2.5" height="22" fill={INK} />
      <path d="M109.5 7 L132 13 L109.5 20 Z" fill={Y} />
      <circle cx="110" cy="52" r="9" fill="#FFFFFF" />
      <path d="M110 46 V52 H115" stroke={INK} strokeWidth="2" strokeLinecap="round" />
    </Frame>
  );
}

export function EnterpriseArt({ className }: { className?: string }) {
  return (
    <Frame className={className}>
      <rect x="62" y="24" width="64" height="122" rx="6" fill="#FFFFFF" />
      <rect x="126" y="56" width="42" height="90" rx="6" fill="#DCE7FB" />
      {[40, 62, 84, 106].map((y) => (
        <g key={y}>
          <rect x="74" y={y} width="14" height="12" rx="2" fill="#2B64D8" opacity=".85" />
          <rect x="98" y={y} width="14" height="12" rx="2" fill="#2B64D8" opacity=".35" />
        </g>
      ))}
      <rect x="136" y="70" width="10" height="10" rx="2" fill="#FFFFFF" />
      <rect x="152" y="70" width="10" height="10" rx="2" fill="#FFFFFF" />
      <rect x="86" y="120" width="16" height="26" rx="3" fill={Y} />
    </Frame>
  );
}

export function SellArt({ className }: { className?: string }) {
  return (
    <Frame className={className}>
      <path d="M44 66 L56 34 H164 L176 66 Z" fill={Y} />
      <path d="M44 66 q11 14 22 0 q11 14 22 0 q11 14 22 0 q11 14 22 0 q11 14 22 0 q11 14 22 0" fill="#F2C100" />
      <rect x="50" y="76" width="120" height="70" rx="6" fill="#FFFFFF" />
      <rect x="92" y="98" width="36" height="48" rx="4" fill="#F6EFE6" />
      <rect x="62" y="88" width="20" height="26" rx="3" fill="#E3F3F1" />
      <rect x="138" y="88" width="22" height="26" rx="3" fill="#E3F3F1" />
    </Frame>
  );
}

export function AdArt({ className }: { className?: string }) {
  return (
    <Frame className={className}>
      <rect x="34" y="30" width="152" height="104" rx="12" fill="#FFFFFF" />
      <rect x="46" y="42" width="128" height="40" rx="8" fill={Y} />
      <rect x="56" y="54" width="62" height="7" rx="3.5" fill={INK} opacity=".85" />
      <rect x="56" y="67" width="40" height="5" rx="2.5" fill={INK} opacity=".4" />
      <rect x="46" y="92" width="38" height="30" rx="6" fill="#EAF1FF" />
      <rect x="91" y="92" width="38" height="30" rx="6" fill="#E3F3F1" />
      <rect x="136" y="92" width="38" height="30" rx="6" fill="#FFF1E0" />
      <path d="M170 24 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3Z" fill={INK} />
    </Frame>
  );
}

export function SellerArt({ className }: { className?: string }) {
  return <SellArt className={className} />;
}

/** Hero art: the mascot beside a book carton. */
export function BusinessHeroArt() {
  return (
    <div className="relative h-[220px] w-[360px]" aria-hidden>
      <SchoolArt className="absolute left-0 top-6 scale-[1.15]" />
      <EnterpriseArt className="absolute right-0 top-14 scale-[.95]" />
      <span className="absolute bottom-2 left-[128px]"><Mascot size={92} /></span>
    </div>
  );
}

export function SoftTile({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("grid place-items-center", className)}>{children}</div>;
}
