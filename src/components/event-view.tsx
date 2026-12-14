"use client";

import Link from "next/link";
import { FlyerFull } from "@/components/flyer";
import { regionOf } from "@/lib/regions";
import { AffiliateCards, HtmlAds, PromoBanner } from "@/components/promo";
import { RsvpButtons } from "@/components/rsvp-buttons";
import { useRsvp } from "@/components/rsvp-provider";
import { formatTimeRange, googleCalendarUrl, posterPalette, shareText, todayJst, xProfileUrl } from "@/lib/format";
import { isPreviewBuild, withBase } from "@/lib/paths";
import type { AffiliateItem, Attendee, EventRecord, Settings } from "@/lib/types";

export function EventView({
  event,
  initialAttendees,
  items,
  settings,
  pageUrl,
}: {
  event: EventRecord;
  initialAttendees: Attendee[];
  items: AffiliateItem[];
  settings: Settings;
  pageUrl: string;
}) {
  const rsvp = useRsvp();
  const attendees = rsvp.attendees[event.id] ?? initialAttendees;
  const ended = event.date < todayJst();
  const share = shareText({
    title: event.title,
    date: event.date,
    openTime: event.openTime,
    closeTime: event.closeTime,
    area: event.area,
    venue: event.venue,
    tags: event.tags,
    url: pageUrl,
  });
  const gcal = googleCalendarUrl({
    title: event.title,
    date: event.date,
    openTime: event.openTime,
    closeTime: event.closeTime,
    venue: event.venue,
    area: event.area,
    description: event.description,
    price: event.price,
    djs: event.djs,
    url: pageUrl,
  });

  return (
    <article>
      <FlyerFull title={event.title} date={event.date} area={event.area} flyerUrl={event.flyerUrl} ended={ended} />
      <div className="relative z-10 mx-auto -mt-6 max-w-3xl rounded-t-[28px] bg-[#0c0b10] px-4 pt-5">
        <Link href="/" className="inline-flex min-h-11 items-center text-sm text-[#b8fff8]">
          ← カレンダーへ
        </Link>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-[#d5d0e0]">時間（JST）</dt>
            <dd className="font-num text-base">{formatTimeRange(event.openTime, event.closeTime)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#d5d0e0]">会場</dt>
            <dd className="text-right">
              {regionOf(event.venue, event.area) ? (
                <span className="mr-2 rounded border border-[#ffe14a]/50 px-1.5 py-px text-xs font-bold text-[#ffe14a]">
                  {regionOf(event.venue, event.area)}
                </span>
              ) : null}
              {event.venue || "未掲載"}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[#d5d0e0]">料金</dt>
            <dd className="text-right">{event.price || "未掲載"}</dd>
          </div>
          {event.djs.length ? (
            <div>
              <dt className="text-[#d5d0e0]">DJ</dt>
              <dd className="mt-1">{event.djs.join(" / ")}</dd>
            </div>
          ) : null}
        </dl>
        {event.tags.length ? (
          <ul className="mt-4 flex flex-wrap gap-2">
            {event.tags.map((tag) => (
              <li key={tag} className="rounded-full border border-white/15 px-3 py-1 text-sm">
                {tag}
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-6 rounded-[24px] border border-white/10 bg-[#14121c] p-4">
          <h1 className="font-display text-2xl leading-snug sm:text-3xl">{event.title}</h1>
        <h2 className="font-display mt-5 text-xl">参加表明</h2>
          {isPreviewBuild() ? (
            <p className="mt-2 text-sm text-[#ffe9a0]">プレビュー版：参加表明はこの端末にだけ保存されます</p>
          ) : null}
          <div className="mt-3">
            <RsvpButtons
              eventId={event.id}
              initial={{ going: event.goingCount, interested: event.interestedCount }}
            />
          </div>
          <AttendeeList attendees={attendees} />
        </div>

        {event.description ? <p className="mt-6 whitespace-pre-wrap leading-relaxed text-[#f7f4ef]">{event.description}</p> : null}

        <div className="mt-6 grid gap-2">
          {event.ticketUrl ? (
            <a className="btn btn-solid" href={event.ticketUrl} target="_blank" rel="noopener noreferrer">
              チケット・詳細
            </a>
          ) : null}
          <a className="btn btn-line" href={gcal} target="_blank" rel="noopener noreferrer">
            Googleカレンダーに追加
          </a>
          <a
            className="btn btn-line"
            href={`https://x.com/intent/post?text=${encodeURIComponent(share)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Xでシェア
          </a>
          <a className="btn btn-line" href={withBase("/calendar.ics")}>
            .ics を購読
          </a>
        </div>

        {event.sourceUrl ? (
          <p className="mt-6 text-sm text-[#d5d0e0]">
            <span className="font-num mr-2 rounded border border-white/15 px-1.5 py-0.5 text-xs tracking-wider">出典</span>
            <a
              className="break-all text-[#b8fff8] underline decoration-white/25 underline-offset-4"
              href={event.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {event.sourceUrl.replace(/^https:\/\//, "")}
            </a>
            <span className="mt-1 block text-xs">掲載内容は告知ポストをもとにしています。最新情報は出典・主催者の告知をご確認ください。</span>
          </p>
        ) : null}

        <AffiliateCards items={items} amazonTag={settings.amazonTag} />
      </div>
      <PromoBanner settings={settings} />
      <HtmlAds settings={settings} />
    </article>
  );
}

function AttendeeList({ attendees }: { attendees: Attendee[] }) {
  if (!attendees.length) {
    return <p className="mt-4 text-sm text-[#d5d0e0]">まだ参加表明はありません。最初の一人になりませんか。</p>;
  }
  return (
    <ul className="mt-4 space-y-2">
      {attendees.map((person, index) => {
        const [glow] = posterPalette(person.nickname);
        return (
          <li key={`${person.nickname}-${person.createdAt}-${index}`} className="flex items-center gap-3">
            <span
              className="flex h-10 w-10 items-center justify-center rounded-full font-display text-lg text-[#1a0a12]"
              style={{ background: glow }}
              aria-hidden
            >
              {Array.from(person.nickname)[0]}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate">{person.nickname}</span>
              {person.xHandle ? (
                <a className="text-sm text-[#b8fff8] underline decoration-white/20 underline-offset-4" href={xProfileUrl(person.xHandle)}>
                  @{person.xHandle}
                </a>
              ) : null}
            </span>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                person.status === "going" ? "bg-[#ff4d88] text-[#1a0a12]" : "bg-[#6ff6ea] text-[#06221f]"
              }`}
            >
              {person.status === "going" ? "行く" : "気になる"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
