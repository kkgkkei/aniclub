"use client";

import { useRsvp } from "@/components/rsvp-provider";
import type { Counts, RsvpStatus } from "@/lib/types";

export function RsvpButtons({
  eventId,
  initial,
  compact = false,
}: {
  eventId: string;
  initial: Counts;
  compact?: boolean;
}) {
  const rsvp = useRsvp();
  const mine = rsvp.mine[eventId];
  const counts = rsvp.counts[eventId] ?? initial;
  const pending = rsvp.pendingId === eventId;
  const status = rsvp.ready ? mine?.status : undefined;

  function press(next: RsvpStatus) {
    if (status === next) return;
    rsvp.act(eventId, next);
  }

  if (compact) {
    return (
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          className={"flex min-h-9 items-center justify-center gap-1 rounded-lg border px-1 text-[11px] font-bold leading-none " + (
            status === "going"
              ? "border-transparent bg-[#ff4d88] text-[#1a0a12]"
              : "border-white/15 bg-white/[0.04] text-[#f7f4ef]"
          )}
          aria-pressed={status === "going"}
          aria-label={"行く " + counts.going + "件"}
          disabled={pending}
          onClick={() => press("going")}
        >
          <span>{status === "going" ? "行く✓" : "行く"}</span>
          <span className="font-num opacity-80">{counts.going}</span>
        </button>
        <button
          type="button"
          className={"flex min-h-9 items-center justify-center gap-1 rounded-lg border px-1 text-[11px] font-bold leading-none " + (
            status === "interested"
              ? "border-transparent bg-[#6ff6ea] text-[#06221f]"
              : "border-[#6ff6ea]/50 bg-transparent text-[#e7fffc]"
          )}
          aria-pressed={status === "interested"}
          aria-label={"気になる " + counts.interested + "件"}
          disabled={pending}
          onClick={() => press("interested")}
        >
          <span>{status === "interested" ? "★気になる" : "気になる"}</span>
          <span className="font-num opacity-80">{counts.interested}</span>
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          className={`btn btn-go ${status === "going" ? "on" : ""}`}
          aria-pressed={status === "going"}
          disabled={pending}
          onClick={() => press("going")}
        >
          {status === "going" ? "行く ✓" : "行く"}
        </button>
        <button
          type="button"
          className={`btn btn-like ${status === "interested" ? "on" : ""}`}
          aria-pressed={status === "interested"}
          disabled={pending}
          onClick={() => press("interested")}
        >
          {status === "interested" ? "気になる ★" : "気になる"}
        </button>
      </div>
      <p className="mt-2 text-center text-sm text-[#d5d0e0]">
        行く {counts.going} · 気になる {counts.interested}
      </p>
      {status ? (
        <div className="mt-1 flex justify-center gap-3 text-sm">
          {rsvp.auth.user ? null : (
            <button
              type="button"
              className="min-h-11 px-2 text-[#d5d0e0] underline decoration-white/30 underline-offset-4"
              onClick={() => rsvp.editProfile(eventId, status)}
            >
              名前を変更
            </button>
          )}
          <button
            type="button"
            className="min-h-11 px-2 text-[#ffb4c8] underline decoration-[#ffb4c8]/40 underline-offset-4"
            onClick={() => rsvp.cancel(eventId)}
            disabled={pending}
          >
            取り消す
          </button>
        </div>
      ) : null}
    </div>
  );
}
