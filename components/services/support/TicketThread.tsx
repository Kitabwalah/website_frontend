"use client";
/** One support conversation: the thread, replies (a reply reopens a resolved ticket) and close. */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "@/lib/api";
import { cn, formatDate } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { toast } from "@/components/ui/Toast";
import { supportApi } from "../api";
import { ErrorNote, ListSkeleton, LoginPrompt, StatusPill, timeAgo, toneFor, useSignedIn } from "../ui";
import { SUPPORT_STATUS_LABELS, type SupportTicket } from "../types";

export function TicketThread({ id }: { id: number }) {
  const { ready, signedIn } = useSignedIn();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["ticket", id], queryFn: () => supportApi.ticket(id), enabled: signedIn, refetchInterval: 60_000 });
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<"reply" | "close" | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const count = q.data?.messages?.length ?? 0;
  useEffect(() => {
    if (count) endRef.current?.scrollIntoView({ block: "nearest" });
  }, [count]);

  if (!ready) return <ListSkeleton />;
  if (!signedIn) return <LoginPrompt title="Log in to see this conversation" reason="Log in to see your support conversation." />;
  if (q.isLoading) return <ListSkeleton rows={4} />;
  if (q.isError || !q.data) return <ErrorNote text={errorMessage(q.error, "Could not load this conversation.")} onRetry={() => q.refetch()} />;
  const t = q.data;
  const closed = t.status === "closed";
  const set = (next: SupportTicket) => {
    qc.setQueryData(["ticket", id], next);
    qc.invalidateQueries({ queryKey: ["tickets"] });
  };

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/support" className="mb-3 inline-flex items-center gap-1 text-[13px] font-semibold text-ink-2 hover:underline">
        <Icon name="chevronLeft" size={16} /> Help and support
      </Link>
      <div className="rounded-sm border border-line bg-surface">
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line p-4">
          <div>
            <h1 className="text-lg font-bold text-ink">{t.subject}</h1>
            <p className="text-[13px] text-ink-3">
              Ticket #{t.id}, opened {formatDate(t.createdAt)}
              {t.order ? (
                <>
                  , order{" "}
                  <Link href={`/account/orders/${t.order.id}`} className="underline underline-offset-2">
                    {t.order.orderNumber}
                  </Link>
                </>
              ) : null}
              {t.store ? `, ${t.store.storeName}` : ""}
            </p>
          </div>
          <StatusPill label={SUPPORT_STATUS_LABELS[t.status] ?? t.status} tone={toneFor(t.status)} />
        </header>
        <ol className="space-y-3 p-4" aria-label="Messages">
          <Bubble mine author="You" body={t.message} at={t.createdAt} />
          {(t.messages ?? []).map((m) => (
            <Bubble key={m.id} mine={m.isMine} author={m.isMine ? "You" : m.authorName} body={m.body} at={m.createdAt} />
          ))}
          <div ref={endRef} />
        </ol>
        {t.resolutionNote ? <p className="mx-4 mb-4 rounded-sm bg-ok-ground px-3 py-2 text-[13px] text-ok">Resolution: {t.resolutionNote}</p> : null}
        {closed ? (
          <p className="border-t border-line p-4 text-[13px] text-ink-3">
            This conversation is closed. <Link href="/support?view=new" className="font-semibold underline underline-offset-2">Start a new one</Link> if you still need help.
          </p>
        ) : (
          <form
            className="border-t border-line p-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const body = text.trim();
              if (!body) return;
              setBusy("reply");
              try {
                set(await supportApi.reply(t.id, body.slice(0, 5000)));
                setText("");
              } catch (err) {
                toast.error(errorMessage(err, "Could not send your reply."));
              } finally {
                setBusy(null);
              }
            }}
          >
            <label htmlFor="ticket-reply" className="sr-only">
              Reply
            </label>
            <textarea
              id="ticket-reply"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={5000}
              rows={3}
              placeholder={t.status === "resolved" ? "Reply to reopen this conversation" : "Write a reply"}
              className="w-full rounded-sm border border-line-strong bg-surface px-3 py-2.5 text-[15px] outline-none focus:border-ink-2"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                className="text-[13px] font-semibold text-ink-3 underline underline-offset-2 hover:text-ink"
                disabled={busy !== null}
                onClick={async () => {
                  if (!window.confirm("Close this conversation?")) return;
                  setBusy("close");
                  try {
                    set(await supportApi.close(t.id));
                  } catch (err) {
                    toast.error(errorMessage(err));
                  } finally {
                    setBusy(null);
                  }
                }}
              >
                My problem is solved, close it
              </button>
              <Button type="submit" loading={busy === "reply"} disabled={!text.trim()}>
                Send reply
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function Bubble({ mine, author, body, at }: { mine: boolean; author: string; body: string; at: string }) {
  return (
    <li className={cn("flex", mine ? "justify-end" : "justify-start")}>
      <div className={cn("max-w-[85%] rounded-sm px-3 py-2", mine ? "bg-yellow-ground" : "bg-surface-2")}>
        <p className="text-[12px] font-bold text-ink-2">{author}</p>
        <p className="whitespace-pre-line text-[14px] text-ink">{body}</p>
        <p className="mt-0.5 text-[11px] text-ink-4">{timeAgo(at)}</p>
      </div>
    </li>
  );
}
