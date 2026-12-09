/**
 * Kitabwalah's own icon set in the SF Symbols manner (brief v3 §9): 24px grid,
 * 1.75 stroke, round caps and joins. `filled` draws the selected variant (tab
 * bar, saved heart). Do not add lucide or other stock packs; draw new icons
 * here in the same style.
 */
import type { SVGProps } from "react";

const paths: Record<string, React.ReactNode> = {
  search: (<><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></>),
  cart: (<><path d="M3 4h2.2l2.1 11h10.9L20.5 7H6.4" /><circle cx="9" cy="19.5" r="1.3" /><circle cx="17" cy="19.5" r="1.3" /></>),
  user: (<><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5" /></>),
  pin: (<><path d="M12 21s-6.5-6.1-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.9 12 21 12 21Z" /><circle cx="12" cy="9.8" r="2.3" /></>),
  heart: (<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20Z" />),
  chevronDown: (<path d="m6 9 6 6 6-6" />),
  chevronRight: (<path d="m9 6 6 6-6 6" />),
  chevronLeft: (<path d="m15 6-6 6 6 6" />),
  close: (<path d="M6 6l12 12M18 6 6 18" />),
  menu: (<path d="M4 7h16M4 12h16M4 17h16" />),
  plus: (<path d="M12 5v14M5 12h14" />),
  minus: (<path d="M5 12h14" />),
  star: (<path d="m12 3.8 2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8L12 3.8Z" />),
  truck: (<><path d="M3 6h11v10H3zM14 9.5h4l3 3.2V16h-7" /><circle cx="7" cy="17.5" r="1.7" /><circle cx="17.5" cy="17.5" r="1.7" /></>),
  bolt: (<path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z" />),
  book: (<><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15Z" /><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5" /></>),
  printer: (<><path d="M7 8V3h10v5" /><rect x="3" y="8" width="18" height="8" /><path d="M7 13h10v8H7z" /></>),
  recycle: (<><path d="M7 7.5 9.8 3h4.4l2.3 4" /><path d="M19.5 11 21 15.8 18.8 20h-4.6" /><path d="M9.5 20H5.2L3 15.8 5 11.4" /><path d="m14.5 6.8 2 .2.6-2M17 20l-2 1.2-.2-2M4 13.2l.8 2 2-.6" /></>),
  gift: (<><rect x="3.5" y="8" width="17" height="4" /><path d="M5 12v9h14v-9M12 8v13M12 8S10.5 3.5 8 4.2C6 4.8 7 8 12 8Zm0 0s1.5-4.5 4-3.8C18 4.8 17 8 12 8Z" /></>),
  wallet: (<><path d="M4 6.5h14.5V19H4z" /><path d="M4 6.5 15.5 3v3.5M14.5 12.8h4" /></>),
  tag: (<><path d="M3.5 12.3V4h8.3L20.5 12.7 12.2 21 3.5 12.3Z" /><circle cx="8" cy="8.4" r="1.4" /></>),
  box: (<><path d="M3.5 7.5 12 3.5l8.5 4v9L12 20.5l-8.5-4v-9Z" /><path d="M3.5 7.5 12 11.5l8.5-4M12 11.5v9" /></>),
  shield: (<><path d="M12 3 4.5 6v5.5c0 4.8 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.7 7.5-9.5V6L12 3Z" /><path d="m8.8 12 2.2 2.2 4.4-4.4" /></>),
  return: (<><path d="M4 9h11a5 5 0 0 1 0 10H8" /><path d="M8 5 4 9l4 4" /></>),
  chat: (<><path d="M4 5h16v11H9.5L5 20v-4H4V5Z" /><path d="M8 9.5h8M8 12.5h5" /></>),
  whatsapp: (<><path d="M4.5 19.5 5.6 16A8 8 0 1 1 8.4 18.6l-3.9.9Z" /><path d="M9.2 8.6c.1 2.9 3.3 6.2 6.2 6.3l1-1.4-1.9-1-.8.8c-1-.4-1.8-1.2-2.2-2.2l.8-.8-1-1.9-1.4 1Z" /></>),
  phone: (<path d="M6.5 3.5h3l1.5 4-2 1.3a10 10 0 0 0 6.2 6.2L16.5 13l4 1.5v3a2 2 0 0 1-2.2 2C10 18.7 5.3 14 4.5 5.7a2 2 0 0 1 2-2.2Z" />),
  mail: (<><rect x="3" y="5" width="18" height="14" /><path d="m3.5 6 8.5 7 8.5-7" /></>),
  check: (<path d="m5 12.5 4.5 4.5L19 7.5" />),
  info: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5.5M12 7.6v.4" /></>),
  filter: (<path d="M4 5h16l-6.2 7.5V19l-3.6-1.8v-4.7L4 5Z" />),
  sort: (<path d="M7 4v16M3.5 16.5 7 20l3.5-3.5M17 20V4M13.5 7.5 17 4l3.5 3.5" />),
  grid: (<><rect x="4" y="4" width="6.5" height="6.5" /><rect x="13.5" y="4" width="6.5" height="6.5" /><rect x="4" y="13.5" width="6.5" height="6.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" /></>),
  logout: (<><path d="M14 4H5v16h9" /><path d="M10 12h10M16.5 8.5 20 12l-3.5 3.5" /></>),
  share: (<><circle cx="6" cy="12" r="2.3" /><circle cx="17.5" cy="6" r="2.3" /><circle cx="17.5" cy="18" r="2.3" /><path d="m8 10.9 7.4-3.8M8 13.1l7.4 3.8" /></>),
  upload: (<><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5" /><path d="M4 15v5h16v-5" /></>),
  doc: (<><path d="M6 3h8.5L19 7.5V21H6V3Z" /><path d="M14 3v5h5M9 12.5h7M9 16h7" /></>),
  certificate: (<><rect x="3.5" y="4" width="17" height="12" /><path d="M7 8h10M7 11h6" /><circle cx="16" cy="16.5" r="2.5" /><path d="m14.6 18.6-.8 3 2.2-1 2.2 1-.8-3" /></>),
  store: (<><path d="M4 9.5 5.5 4h13L20 9.5" /><path d="M4 9.5c0 1.7 1.3 2.5 2.7 2.5s2.6-.8 2.6-2.5c0 1.7 1.2 2.5 2.7 2.5s2.7-.8 2.7-2.5c0 1.7 1.2 2.5 2.6 2.5S20 11.2 20 9.5" /><path d="M5.5 12v8h13v-8M10 20v-5h4v5" /></>),
  clock: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>),
  home: (<><path d="M4 10.5 12 4l8 6.5V20H4v-9.5Z" /><path d="M10 20v-5.5h4V20" /></>),
  bell: (<><path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 1.5h-15L6 16.5Z" /><path d="M10 20.5a2.2 2.2 0 0 0 4 0" /></>),
  edit: (<><path d="M4 20h4L19 9l-4-4L4 16v4Z" /><path d="m13.5 6.5 4 4" /></>),
  trash: (<><path d="M4.5 7h15M9.5 7V4h5v3M6.5 7l1 13h9l1-13" /></>),
  copy: (<><rect x="8" y="8" width="12" height="12" /><path d="M16 8V4H4v12h4" /></>),
  external: (<><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 14v6H4V6h6" /></>),
  send: (<path d="M4 12 20 4l-4 16-4.5-6.5L4 12Zm7.5 1.5L20 4" />),
  mic: (<><rect x="9" y="3.5" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></>),
  eye: (<><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="2.8" /></>),
  compare: (<><path d="M8 3v18M16 3v18" /><path d="M4 7h4M4 12h4M16 9h4M16 14h4" /></>),
  bag: (<><path d="M5 8h14l-1 12.5H6L5 8Z" /><path d="M9 10.5V7a3 3 0 0 1 6 0v3.5" /></>),
  bookStack: (<><rect x="3.5" y="15" width="17" height="5" rx="1" /><rect x="5" y="9.5" width="14" height="5.5" rx="1" /><rect x="4" y="4" width="15" height="5.5" rx="1" /><path d="M8 4v5.5M9 9.5V15M7.5 15v5" /></>),
  scooter: (<><circle cx="6" cy="17.5" r="2.5" /><circle cx="18" cy="17.5" r="2.5" /><path d="M8.5 17.5h7l2-6.5h-2.5M15.5 5h2l1.5 6" /><path d="M4 13.5c0-2 1.5-3.5 4-3.5h3v4" /></>),
  lock: (<><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" /></>),
  camera: (<><path d="M3.5 8.5h4l1.5-2.5h6l1.5 2.5h4v11h-17v-11Z" /><circle cx="12" cy="13.5" r="3.3" /></>),
  document: (<><path d="M6 3h8.5L19 7.5V21H6V3Z" /><path d="M14 3v5h5M9 12.5h7M9 16h7" /></>),
};

/** Solid shapes for the selected state. Icons without an entry stay outlined but heavier. */
const filledPaths: Partial<Record<string, React.ReactNode>> = {
  heart: (<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20Z" fill="currentColor" />),
  star: (<path d="m12 3.8 2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8L12 3.8Z" fill="currentColor" />),
  home: (<><path d="M4 10.5 12 4l8 6.5V20H4v-9.5Z" fill="currentColor" /><path d="M10 20v-5.5h4V20" stroke="var(--icon-cut, #fff)" /></>),
  grid: (<><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" fill="currentColor" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" fill="currentColor" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" fill="currentColor" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" fill="currentColor" /></>),
  printer: (<><path d="M7 8V3h10v5" /><rect x="3" y="8" width="18" height="8" rx="2" fill="currentColor" /><path d="M7 13h10v8H7z" fill="var(--icon-cut, #fff)" /></>),
  book: (<><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15Z" fill="currentColor" /><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5" /></>),
  user: (<><circle cx="12" cy="8.5" r="3.8" fill="currentColor" /><path d="M4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5Z" fill="currentColor" /></>),
  bag: (<><path d="M5 8h14l-1 12.5H6L5 8Z" fill="currentColor" /><path d="M9 10.5V7a3 3 0 0 1 6 0v3.5" /></>),
};

export type IconName = keyof typeof paths;
export const iconNames = Object.keys(paths) as IconName[];

export function Icon({ name, size = 20, strokeWidth = 1.75, filled = false, className, ...rest }: { name: IconName; size?: number; strokeWidth?: number; filled?: boolean } & SVGProps<SVGSVGElement>) {
  const body = filled ? (filledPaths[name] ?? paths[name]) : paths[name];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      {...rest}
    >
      {body}
    </svg>
  );
}
