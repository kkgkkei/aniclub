"use client";

import Link from "next/link";
import { Flyer } from "@/components/flyer";
import { RsvpButtons } from "@/components/rsvp-buttons";
import { formatTimeRange, todayJst } from "@/lib/format";
import type { EventRecord } from "@/lib/types";

export function EventCard({ event, eager = false }: { event: EventRecord; eager?: boolean }) {
  const ended = event.date < todayJst();
  return (
    <article className="rise overflow-hidden rounded-[28px] border border-white/10 bg-[#14121c] shadow-[0_24px_50px_rgba(0,0,0,.35)]">
      <Link href={`/events/${event.id}`} className="block">
        <Flyer
          title={event.title}
          date={event.date}
          area={event.area}
          flyerUrl={event.flyerUrl}
          ended={ended}
          eager={eager}
          className="aspect-[4/5]"
        />
      </Link>
      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3 text-sm">
          <p className="font-num whitespace-nowrap text-base text-[#f7f4ef]">
            {formatTimeRange(event.openTime, event.closeTime)}
            <span className="ml-1 text-xs text-[#d5d0e0]">JST</span>
          </p>
          {event.price ? (
            <p className="max-w-[58%] text-right text-sm leading-snug text-[#f7f4ef]">{event.price}</p>
          ) : null}
        </div>
        <p className="text-sm text-[#d5d0e0]">{event.venue || "会場は告知を確認"}</p>
        {event.djs.length ? <p className="text-sm">{event.djs.join(" / ")}</p> : null}
        {event.tags.length ? (
          <ul className="flex flex-wrap gap-1.5">
            {event.tags.map((tag) => (
              <li key={tag} className="rounded-full border border-white/10 px-2.5 py-1 text-xs text-[#d5d0e0]">
                {tag}
              </li>
            ))}
          </ul>
        ) : null}
        <RsvpButtons
          eventId={event.id}
          initial={{ going: event.goingCount, interested: event.interestedCount }}
        />
      </div>
    </article>
  );
}
