"use client";

import { useRsvp } from "@/components/rsvp-provider";
import type { Counts, RsvpStatus } from "@/lib/types";

export function RsvpButtons({
  eventId,
  initial,
}: {
  eventId: string;
  initial: Counts;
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
          <button
            type="button"
            className="min-h-11 px-2 text-[#d5d0e0] underline decoration-white/30 underline-offset-4"
            onClick={() => rsvp.editProfile(eventId, status)}
          >
            名前を変更
          </button>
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
