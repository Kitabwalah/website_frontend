"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { useLocation } from "@/lib/location";
import { Icon } from "@/components/ui/Icon";
import { useHydrated } from "@/lib/useHydrated";

export function LocationButton() {
  const label = useLocation((s) => s.label);
  const open = useLocation((s) => s.openPicker);
  const hydrated = useHydrated();
  return (
    <button onClick={open} className="flex min-w-0 max-w-[190px] items-center gap-1.5 rounded-full bg-surface-3 py-1.5 pl-2.5 pr-3 text-left transition-colors hover:bg-line lg:max-w-[240px]" aria-label="Choose delivery location">
      <Icon name="pin" size={20} className="shrink-0 text-ink" />
      <span className="min-w-0 leading-tight">
        <span className="block text-[11px] text-ink-3">Delivering to</span>
        <span className="flex items-center gap-0.5 text-[13px] font-bold">
          <span className="truncate">{hydrated && label ? label : "Select location"}</span>
          <Icon name="chevronDown" size={14} className="shrink-0" />
        </span>
      </span>
    </button>
  );
}

export function HeaderActions() {
  const user = useAuth((s) => s.user);
  const token = useAuth((s) => s.token);
  const openLogin = useAuth((s) => s.openLogin);
  const logout = useAuth((s) => s.logout);
  const count = useCart((s) => s.count);
  const hydrated = useHydrated();
  const [menu, setMenu] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  const signedIn = hydrated && !!token;
  const first = (user?.displayName as string | undefined) ?? (user?.name as string | undefined) ?? null;

  return (
    <div className="ml-auto flex items-center gap-1 sm:gap-2">
      <div className="relative" ref={ref}>
        {signedIn ? (
          <button onClick={() => setMenu((m) => !m)} className="flex h-10 items-center gap-1.5 rounded-sm px-2 text-[13px] font-bold hover:bg-surface-3" aria-expanded={menu} aria-haspopup="menu">
            <Icon name="user" />
            <span className="hidden max-w-[110px] truncate lg:inline">{first ? first.split(" ")[0] : "Account"}</span>
            <Icon name="chevronDown" size={14} className="hidden lg:block" />
          </button>
        ) : (
          <button onClick={() => openLogin()} aria-label="Log in or sign up" className="flex h-10 items-center gap-1.5 rounded-sm px-2 text-[13px] font-bold hover:bg-surface-3">
            <Icon name="user" />
            <span className="hidden lg:inline">Login</span>
          </button>
        )}
        {menu && signedIn ? (
          <div role="menu" className="absolute right-0 top-11 z-50 w-56 overflow-hidden rounded-sm border border-line bg-surface py-1 text-[14px] text-ink">
            {[
              ["/account", "My account", "user"],
              ["/account/orders", "Orders", "box"],
              ["/account/wishlist", "Wishlist", "heart"],
              ["/account/wallet", "Wallet", "wallet"],
              ["/account/coupons", "Coupons", "tag"],
              ["/account/addresses", "Addresses", "pin"],
              ["/support", "Help and support", "chat"],
            ].map(([href, label, icon]) => (
              <Link key={href} href={href} role="menuitem" onClick={() => setMenu(false)} className="flex items-center gap-3 px-4 py-2.5 hover:bg-surface-2">
                <Icon name={icon as never} size={18} className="text-ink-3" />
                {label}
              </Link>
            ))}
            <button
              role="menuitem"
              onClick={() => {
                setMenu(false);
                void logout();
              }}
              className="flex w-full items-center gap-3 border-t border-line px-4 py-2.5 text-left hover:bg-surface-2"
            >
              <Icon name="logout" size={18} className="text-ink-3" />
              Log out
            </button>
          </div>
        ) : null}
      </div>
      <Link href="/account/wishlist" className="hidden h-10 items-center rounded-sm px-2 hover:bg-surface-3 sm:flex" aria-label="Wishlist">
        <Icon name="heart" />
      </Link>
      <Link href="/cart" className="flex h-10 items-center gap-2 rounded-full bg-brand px-4 text-[14px] font-bold text-brand-ink hover:bg-brand-dark" aria-label={`Cart, ${hydrated ? count : 0} items`}>
        <Icon name="cart" size={19} />
        <span className="tabular-nums">{hydrated && count > 0 ? count : <span className="hidden sm:inline">Cart</span>}</span>
      </Link>
    </div>
  );
}
