"use client";

import Link from "next/link";
import { FlyerThumb } from "@/components/flyer";
import { AvatarStack } from "@/components/avatar";
import { RsvpButtons } from "@/components/rsvp-buttons";
import { useRsvp } from "@/components/rsvp-provider";
import { eventEnded, formatDayHeading, formatTimeRange } from "@/lib/format";
import { eventRegion } from "@/lib/regions";
import type { EventRecord } from "@/lib/types";

export function EventCard({ event, eager = false }: { event: EventRecord; eager?: boolean }) {
  const rsvp = useRsvp();
  const live = rsvp.attendees[event.id];
  const faces = live
    ? [...live.filter((a) => a.status === "going"), ...live.filter((a) => a.status === "interested")].slice(0, 4)
    : (event.faces ?? []);
  const counts = rsvp.counts[event.id] ?? { going: event.goingCount, interested: event.interestedCount };
  const ended = eventEnded(event);
  const place = event.venue || event.area;
  const region = eventRegion(event);
  return (
    <article className="rise flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#14121c] shadow-[0_12px_30px_rgba(0,0,0,.3)]">
      <Link href={`/events/${event.id}`} className="block">
        <FlyerThumb
          title={event.title}
          date={event.date}
          flyerUrl={event.flyerUrl}
          ended={ended}
          eager={eager}
        />
      </Link>
      <div className="flex flex-1 flex-col gap-1 p-2.5">
        <p className="font-num flex flex-wrap items-center gap-x-1.5 text-[11px] leading-tight text-[#b8fff8]">
          {region ? (
            <span className="rounded border border-[#ffe14a]/50 px-1 py-px text-[10px] font-bold text-[#ffe14a]">{region}</span>
          ) : null}
          <span>{formatDayHeading(event.date)}</span>
          {event.openTime ? <span className="text-[#d5d0e0]">{formatTimeRange(event.openTime, event.closeTime)}</span> : null}
        </p>
        <Link href={`/events/${event.id}`} className="block">
          <h3 className="line-clamp-2 text-[13px] font-bold leading-snug text-[#f7f4ef]">{event.title}</h3>
        </Link>
        <p className="truncate text-[11px] leading-tight text-[#d5d0e0]">
          {place ? (
            <>
              {event.area && event.venue && !event.venue.includes(event.area) ? (
                <span className="mr-1 text-[#ffb7cb]">{event.area}</span>
              ) : null}
              {place}
            </>
          ) : (
            "会場は告知を確認"
          )}
        </p>
        <div className="mt-auto pt-1.5">
          {counts.going + counts.interested > 0 ? (
            <div className="mb-1.5">
              <AvatarStack people={faces} total={counts.going + counts.interested} />
            </div>
          ) : null}
          <RsvpButtons
            compact
            eventId={event.id}
            initial={{ going: event.goingCount, interested: event.interestedCount }}
            ended={ended}
          />
        </div>
      </div>
    </article>
  );
}
