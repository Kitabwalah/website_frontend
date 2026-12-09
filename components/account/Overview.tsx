"use client";
/** /account: profile (name, email, phone change by OTP), the mobile menu and account deletion entry. */
import Link from "next/link";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate, rupees } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/primitives";
import { toast } from "@/components/ui/Toast";
import { Sheet } from "@/components/checkout/Sheet";
import { AccountMenuList, ErrorPanel, PageTitle, Panel } from "./AccountShell";
import { profileApi, type UserProfile } from "./accountApi";

export function Overview() {
  const q = useQuery({ queryKey: ["profile"], queryFn: profileApi.get });
  const [edit, setEdit] = useState(false);
  const [change, setChange] = useState<"phone" | "email" | null>(null);
  const p = q.data;

  return (
    <div className="space-y-3">
      <PageTitle title="Your profile" />
      {q.error ? <ErrorPanel message={errorMessage(q.error)} onRetry={() => void q.refetch()} /> : null}
      {q.error && !p ? null : (
      <Panel>
        {q.isLoading || !p ? (
          <div className="space-y-2">
            <div className="skeleton h-6 w-48 rounded-sm" />
            <div className="skeleton h-4 w-64 rounded-sm" />
          </div>
        ) : edit ? (
          <EditName p={p} onDone={() => setEdit(false)} />
        ) : (
          <div className="flex items-start gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-yellow-ground text-[20px] font-extrabold text-ink">{(p.displayName || p.firstName || "K").slice(0, 1).toUpperCase()}</span>
            <div className="min-w-0 flex-1">
              <p className="text-[17px] font-extrabold">{[p.firstName, p.lastName].filter(Boolean).join(" ") || p.displayName || "Add your name"}</p>
              <p className="text-[13px] text-ink-3">Member since {formatDate(p.createdAt, { month: "long", year: "numeric" })}</p>
            </div>
            <Button size="sm" variant="secondary" onClick={() => setEdit(true)}>
              <Icon name="edit" size={14} /> Edit
            </Button>
          </div>
        )}
      </Panel>
      )}

      {p ? (
        <Panel className="divide-y divide-line py-1">
          <Field label="Mobile number" value={p.phone ? `+91 ${p.phone}` : "Not added"} action={p.phone ? "Change" : "Add"} onAction={() => setChange("phone")} />
          <Field label="Email" value={p.email ?? "Not added"} action={p.email ? "Change" : "Add"} onAction={() => setChange("email")} />
          <div className="flex items-center justify-between py-3">
            <span>
              <span className="block text-[13px] text-ink-3">Wallet balance</span>
              <span className="text-[15px] font-bold tabular-nums">{rupees(p.walletBalance)}</span>
            </span>
            <Link href="/account/wallet" className="text-[13px] font-semibold text-ink-2 underline underline-offset-2">
              Open wallet
            </Link>
          </div>
        </Panel>
      ) : null}

      <AccountMenuList />

      <p className="px-1 text-[13px] text-ink-3">
        Want to close your account?{" "}
        <Link href="/account/delete" className="font-semibold text-ink-2 underline underline-offset-2">
          Delete account
        </Link>
      </p>

      {change ? <ChangeIdentifier kind={change} onClose={() => setChange(null)} /> : null}
    </div>
  );
}

function Field({ label, value, action, onAction }: { label: string; value: string; action: string; onAction: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <span className="min-w-0">
        <span className="block text-[13px] text-ink-3">{label}</span>
        <span className="block truncate text-[15px] font-semibold">{value}</span>
      </span>
      <button type="button" onClick={onAction} className="text-[13px] font-semibold text-ink-2 underline underline-offset-2">
        {action}
      </button>
    </div>
  );
}

function EditName({ p, onDone }: { p: UserProfile; onDone: () => void }) {
  const qc = useQueryClient();
  const setUser = useAuth((s) => s.setUser);
  const user = useAuth((s) => s.user);
  const [first, setFirst] = useState(p.firstName ?? "");
  const [last, setLast] = useState(p.lastName ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!first.trim()) return setErr("Enter your first name");
    setBusy(true);
    setErr(null);
    try {
      const displayName = [first.trim(), last.trim()].filter(Boolean).join(" ");
      const next = await profileApi.update({ firstName: first.trim(), ...(last.trim() ? { lastName: last.trim() } : {}), displayName });
      qc.setQueryData(["profile"], next);
      if (user) setUser({ ...user, name: displayName, displayName, firstName: next.firstName, lastName: next.lastName });
      toast.ok("Profile updated");
      onDone();
    } catch (e2) {
      setErr(errorMessage(e2));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="First name" name="first" value={first} onChange={(e) => setFirst(e.target.value)} maxLength={100} autoComplete="given-name" />
        <Input label="Last name" name="last" value={last} onChange={(e) => setLast(e.target.value)} maxLength={100} autoComplete="family-name" />
      </div>
      {err ? <p className="text-[13px] text-bad">{err}</p> : null}
      <div className="flex gap-2">
        <Button type="submit" loading={busy}>
          Save
        </Button>
        <Button type="button" variant="secondary" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

/** Phone / email change: a code goes to the NEW value; nothing changes until it is confirmed. */
function ChangeIdentifier({ kind, onClose }: { kind: "phone" | "email"; onClose: () => void }) {
  const qc = useQueryClient();
  const user = useAuth((s) => s.user);
  const setUser = useAuth((s) => s.setUser);
  const [value, setValue] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"value" | "otp">("value");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const ok = kind === "phone" ? /^[6-9]\d{9}$/.test(value) : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const send = async () => {
    setBusy(true);
    setErr(null);
    try {
      if (kind === "phone") await profileApi.changePhoneRequest(value);
      else await profileApi.changeEmailRequest(value);
      setStep("otp");
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const confirm = async () => {
    setBusy(true);
    setErr(null);
    try {
      if (kind === "phone") await profileApi.changePhoneConfirm(value, otp);
      else await profileApi.changeEmailConfirm(value, otp);
      await qc.invalidateQueries({ queryKey: ["profile"] });
      if (user) setUser({ ...user, [kind]: value });
      toast.ok(kind === "phone" ? "Mobile number updated" : "Email updated");
      onClose();
    } catch (e) {
      setErr(errorMessage(e, "That code did not work."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open onClose={onClose} title={kind === "phone" ? "Change mobile number" : "Change email"}>
      {step === "value" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (ok) void send();
          }}
          className="space-y-3"
        >
          <Input
            label={kind === "phone" ? "New mobile number" : "New email address"}
            name="value"
            autoFocus
            inputMode={kind === "phone" ? "numeric" : "email"}
            maxLength={kind === "phone" ? 10 : 100}
            value={value}
            onChange={(e) => setValue(kind === "phone" ? e.target.value.replace(/\D/g, "") : e.target.value.trim())}
            hint="We send a code to the new one. Your account changes only after you enter it."
          />
          {err ? <p className="text-[13px] text-bad">{err}</p> : null}
          <Button type="submit" className="w-full" disabled={!ok} loading={busy}>
            Send code
          </Button>
        </form>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (otp.length >= 4) void confirm();
          }}
          className="space-y-3"
        >
          <p className="text-[14px] text-ink-2">Enter the code sent to {kind === "phone" ? `+91 ${value}` : value}.</p>
          <Input label="Code" name="otp" autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} />
          {err ? <p className="text-[13px] text-bad">{err}</p> : null}
          <Button type="submit" className="w-full" disabled={otp.length < 4} loading={busy}>
            Confirm
          </Button>
          <button type="button" onClick={() => setStep("value")} className="w-full text-center text-[13px] font-semibold text-ink-2 underline underline-offset-2">
            Use a different {kind === "phone" ? "number" : "email"}
          </button>
        </form>
      )}
    </Sheet>
  );
}
