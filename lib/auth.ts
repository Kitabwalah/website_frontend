"use client";
/**
 * Customer session. Same flow as the app: phone OTP (or email OTP) gives a
 * 60-day JWT; every call sends it as Bearer. The token lives in localStorage
 * (the backend issues it in the body, not as a cookie); the strict CSP in
 * next.config.ts is the XSS guard.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api, registerBrowserAuth } from "./api";
import type { SessionUser } from "./types";

interface SessionResult {
  accessToken: string;
  user: SessionUser;
  isNewUser?: boolean;
}

interface AuthState {
  token: string | null;
  user: SessionUser | null;
  deviceId: string;
  hydrated: boolean;
  /** Set when a protected action needs login; the LoginModal reads it. */
  loginOpen: boolean;
  loginReason: string | null;
  openLogin: (reason?: string) => void;
  closeLogin: () => void;
  setSession: (s: SessionResult) => void;
  setUser: (u: SessionUser) => void;
  logout: (opts?: { remote?: boolean }) => Promise<void>;
}

function newDeviceId(): string {
  const r = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `web-${r}`;
}

export const useAuth = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      deviceId: newDeviceId(),
      hydrated: false,
      loginOpen: false,
      loginReason: null,
      openLogin: (reason) => set({ loginOpen: true, loginReason: reason ?? null }),
      closeLogin: () => set({ loginOpen: false, loginReason: null }),
      setSession: (s) => set({ token: s.accessToken, user: s.user, loginOpen: false, loginReason: null }),
      setUser: (u) => set({ user: u }),
      logout: async ({ remote = true } = {}) => {
        const token = get().token;
        set({ token: null, user: null });
        if (remote && token) {
          try {
            await api("/auth/logout", { method: "POST", token });
          } catch {
            /* session is gone locally either way */
          }
        }
      },
    }),
    {
      name: "kw-auth",
      partialize: (s) => ({ token: s.token, user: s.user, deviceId: s.deviceId }),
      // Rehydration from localStorage runs during create(), before `useAuth` is
      // assigned, so defer the flag to the next microtask.
      onRehydrateStorage: () => () => {
        queueMicrotask(() => useAuth.setState({ hydrated: true }));
      },
    },
  ),
);

registerBrowserAuth(
  () => useAuth.getState().token,
  () => {
    useAuth.setState({ token: null, user: null });
    useAuth.getState().openLogin("Your session expired. Please log in again.");
  },
);

export const authApi = {
  sendOtp: (phone: string) =>
    api<{ expiresInSeconds?: number; channel?: string }>("/auth/otp/send", {
      method: "POST",
      body: { phone, deviceId: useAuth.getState().deviceId },
    }),
  verifyOtp: (phone: string, otp: string) =>
    api<SessionResult>("/auth/otp/verify", {
      method: "POST",
      body: { phone, otp, deviceId: useAuth.getState().deviceId },
    }),
  sendEmailOtp: (email: string) =>
    api("/auth/email/send", { method: "POST", body: { email, deviceId: useAuth.getState().deviceId } }),
  verifyEmailOtp: (email: string, otp: string) =>
    api<SessionResult>("/auth/email/verify", {
      method: "POST",
      body: { email, otp, deviceId: useAuth.getState().deviceId },
    }),
  me: () => api<SessionUser>("/auth/me"),
};

/** Run `action` now if signed in, else open the login modal first. */
export function requireLogin(reason?: string): boolean {
  const { token, openLogin } = useAuth.getState();
  if (token) return true;
  openLogin(reason);
  return false;
}
