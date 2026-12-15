"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EventCard } from "@/components/event-card";
import { useRsvp } from "@/components/rsvp-provider";
import { eventEnded } from "@/lib/format";
import { loadMyShareFlyers, myListShareText, myShareFlyerUrls, prefetchMyShareFlyers } from "@/lib/my-share";
import { withBase } from "@/lib/paths";
import type { EventRecord } from "@/lib/types";

type Status = "going" | "interested";
type Tab = Status | "archive";

const TABS: { id: Tab; label: string }[] = [
  { id: "going", label: "JOIN" },
  { id: "interested", label: "CHECK" },
  { id: "archive", label: "ARCHIVE" },
];

/** /my: events the visitor JOINed or CHECKed (X login, or the browser token / linked X account), plus ARCHIVE. */
export function MyList({ events }: { events: EventRecord[] }) {
  const rsvp = useRsvp();
  const [tab, setTab] = useState<Tab>("going");
  const [showPastCheck, setShowPastCheck] = useState(false);
  const [sharing, setSharing] = useState(false);
  const pick = (status: Status) =>
    events
      .filter((event) => rsvp.mine[event.id]?.status === status)
      .sort((a, b) => a.date.localeCompare(b.date) || a.openTime.localeCompare(b.openTime));
  // Ended events the visitor JOINed become ARCHIVE (newest first). Existing past JOINs appear automatically.
  const archive = pick("going")
    .filter((event) => eventEnded(event))
    .reverse();
  const going = pick("going").filter((event) => !eventEnded(event));
  const interestedAll = pick("interested");
  const interested = interestedAll.filter((event) => !eventEnded(event));
  const pastCheck = interestedAll.filter((event) => eventEnded(event)).reverse();
  const list = tab === "archive" ? archive : tab === "going" ? going : interested;
  const counts: Record<Tab, number> = { going: going.length, interested: interested.length, archive: archive.length };
  // SHARE: upcoming JOIN events (today JST or later, not ended), date/time order — same list as the JOIN tab.
  const shareText = myListShareText(going);
  const shareHref = "https://x.com/intent/post?text=" + encodeURIComponent(shareText);
  // Flyer images for SHARE: all upcoming JOIN events in date order (including those counted in …ほかN件), max 20.
  const flyerKey = myShareFlyerUrls(going, withBase).join("\n");
  const flyerUrls = flyerKey ? flyerKey.split("\n") : [];
  useEffect(() => {
    if (flyerKey) prefetchMyShareFlyers(flyerKey.split("\n"));
  }, [flyerKey]);
  const total = going.length + interested.length + archive.length + pastCheck.length;

  return (
    <main id="main" className="mx-auto max-w-5xl px-4 pb-8 pt-4">
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="font-display text-3xl">
          MY LIST
          <span className="font-num ml-2 text-xs tracking-[0.18em] text-[#b8fff8]">JOIN / CHECK / ARCHIVE</span>
        </h1>
        <Link href="/" className="text-sm text-[#b8fff8] underline decoration-white/20 underline-offset-4">
          スケジュールへ
        </Link>
      </div>
      <p className="mt-1 text-xs text-[#d5d0e0]">
        {rsvp.auth.user ? "Xログイン中のアカウントの JOIN / CHECK です。" : "このブラウザで JOIN / CHECK したイベントです。Xでログインすると引き継がれます。"}
      </p>

      <div className="mt-3 grid grid-cols-3 gap-2" role="tablist" aria-label="JOIN / CHECK / ARCHIVE">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={"btn " + (tab === item.id ? "btn-solid" : "btn-line")}
            onClick={() => setTab(item.id)}
          >
            {item.label}
            <span className="font-num ml-1.5 text-xs opacity-80">{counts[item.id]}</span>
          </button>
        ))}
      </div>

      <div className="mt-2">
        {rsvp.ready && going.length ? (
          <a
            className="btn btn-line w-full"
            href={shareHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="これからの JOIN をXでシェア"
            onClick={async (e) => {
              // Phones: open the share sheet with the flyer images of the upcoming JOIN events (max 20).
              // If files can't be shared, share the text only; if that fails, the X post link opens. PC: X post link.
              const phone =
                /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
                (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
              if (!phone || typeof navigator.share !== "function") return;
              e.preventDefault();
              if (sharing) return;
              let files: File[] = [];
              if (flyerUrls.length && typeof navigator.canShare === "function") {
                setSharing(true);
                try {
                  files = await loadMyShareFlyers(flyerUrls);
                } finally {
                  setSharing(false);
                }
              }
              if (files.length) {
                try {
                  if (navigator.canShare({ files })) {
                    await navigator.share({ text: shareText, files });
                    return;
                  }
                } catch (err) {
                  if ((err as Error)?.name === "AbortError") return;
                }
              }
              try {
                await navigator.share({ text: shareText });
              } catch (err) {
                if ((err as Error)?.name === "AbortError") return;
                window.open(shareHref, "_blank", "noopener,noreferrer");
              }
            }}
            aria-busy={sharing}
          >
            {sharing ? "読み込み中…" : "SHARE"}
          </a>
        ) : (
          <button type="button" className="btn btn-line w-full" disabled>
            SHARE
          </button>
        )}
      </div>

      {!rsvp.ready ? (
        <p className="mt-6 text-sm text-[#d5d0e0]">読み込んでいます…</p>
      ) : tab === "archive" ? (
        archive.length ? (
          <section className="mt-4" aria-label="ARCHIVE">
            <p className="text-xs text-[#d5d0e0]">終わったイベントで JOIN していたものです。新しい順。</p>
            <div className="mt-3 grid grid-cols-2 gap-3 opacity-90 sm:grid-cols-3 lg:grid-cols-4">
              {archive.map((event, index) => (
                <div key={event.id}>
                  <EventCard event={event} eager={index < 2} />
                  <Link
                    href={"/events/" + event.id + "#kansou"}
                    className="mt-1.5 flex min-h-9 items-center justify-center rounded-xl border border-white/15 text-xs text-[#b8fff8]"
                  >
                    感想を書く
                  </Link>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <div className="mt-6 rounded-[28px] border border-dashed border-white/15 px-5 py-10 text-center">
            <p className="font-display text-2xl">ARCHIVE</p>
            <p className="mt-2 text-sm text-[#d5d0e0]">まだアーカイブはないよ。終わったイベントでJOINしてたものがここに入るよ</p>
            <Link href="/" className="btn btn-solid mt-5 inline-flex">
              イベントを探す
            </Link>
          </div>
        )
      ) : total === 0 ? (
        <div className="mt-6 rounded-[28px] border border-dashed border-white/15 px-5 py-10 text-center">
          <p className="font-display text-2xl">まだ何もありません</p>
          <p className="mt-2 text-sm text-[#d5d0e0]">
            気になるイベントのカードで <b>JOIN</b>（行く）か <b>CHECK</b>（気になる）を押すと、ここに集まります。
          </p>
          <Link href="/" className="btn btn-solid mt-5 inline-flex">
            イベントを探す
          </Link>
        </div>
      ) : list.length === 0 ? (
        <p className="mt-6 text-sm text-[#d5d0e0]">{tab === "going" ? "これからの JOIN はありません。" : "これからの CHECK はありません。"}</p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {list.map((event, index) => (
            <EventCard key={event.id} event={event} eager={index < 2} />
          ))}
        </div>
      )}

      {rsvp.ready && tab === "interested" && pastCheck.length ? (
        <div className="mt-6">
          <button
            type="button"
            className="text-xs text-[#d5d0e0] underline decoration-white/20 underline-offset-4"
            aria-expanded={showPastCheck}
            onClick={() => setShowPastCheck((v) => !v)}
          >
            終わったイベントの CHECK {pastCheck.length}件 {showPastCheck ? "▲" : "▼"}
          </button>
          {showPastCheck ? (
            <div className="mt-3 grid grid-cols-2 gap-3 opacity-70 sm:grid-cols-3 lg:grid-cols-4">
              {pastCheck.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </main>
  );
}
