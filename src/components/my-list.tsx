"use client";

import Link from "next/link";
import { useState } from "react";
import { EventCard } from "@/components/event-card";
import { useRsvp } from "@/components/rsvp-provider";
import { todayJst } from "@/lib/format";
import type { EventRecord } from "@/lib/types";

type Tab = "going" | "interested";

/** /my: events the visitor JOINed or CHECKed (X login, or the browser token / linked X account). */
export function MyList({ events }: { events: EventRecord[] }) {
  const rsvp = useRsvp();
  const [tab, setTab] = useState<Tab>("going");
  const [showPast, setShowPast] = useState(false);
  const today = todayJst();
  const pick = (status: Tab) =>
    events
      .filter((event) => rsvp.mine[event.id]?.status === status)
      .sort((a, b) => a.date.localeCompare(b.date) || a.openTime.localeCompare(b.openTime));
  const going = pick("going");
  const interested = pick("interested");
  const list = tab === "going" ? going : interested;
  const upcoming = list.filter((event) => event.date >= today);
  const past = list.filter((event) => event.date < today).reverse();
  const total = going.length + interested.length;

  return (
    <main id="main" className="mx-auto max-w-5xl px-4 pb-8 pt-4">
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="font-display text-3xl">
          MY LIST
          <span className="font-num ml-2 text-xs tracking-[0.18em] text-[#b8fff8]">JOIN / CHECK</span>
        </h1>
        <Link href="/" className="text-sm text-[#b8fff8] underline decoration-white/20 underline-offset-4">
          カレンダーへ
        </Link>
      </div>
      <p className="mt-1 text-xs text-[#d5d0e0]">
        {rsvp.auth.user ? "Xログイン中のアカウントの JOIN / CHECK です。" : "このブラウザで JOIN / CHECK したイベントです。Xでログインすると引き継がれます。"}
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2" role="tablist" aria-label="JOIN / CHECK">
        {(["going", "interested"] as Tab[]).map((status) => (
          <button
            key={status}
            type="button"
            role="tab"
            aria-selected={tab === status}
            className={"btn " + (tab === status ? "btn-solid" : "btn-line")}
            onClick={() => setTab(status)}
          >
            {status === "going" ? "JOIN" : "CHECK"}
            <span className="font-num ml-1.5 text-xs opacity-80">{status === "going" ? going.length : interested.length}</span>
          </button>
        ))}
      </div>

      {!rsvp.ready ? (
        <p className="mt-6 text-sm text-[#d5d0e0]">読み込んでいます…</p>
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
        <p className="mt-6 text-sm text-[#d5d0e0]">{tab === "going" ? "JOIN したイベントはまだありません。" : "CHECK したイベントはまだありません。"}</p>
      ) : (
        <>
          {upcoming.length ? (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {upcoming.map((event, index) => (
                <EventCard key={event.id} event={event} eager={index < 2} />
              ))}
            </div>
          ) : (
            <p className="mt-6 text-sm text-[#d5d0e0]">これからのイベントはありません。</p>
          )}
          {past.length ? (
            <div className="mt-6">
              <button type="button" className="chip !min-h-10 text-sm" aria-expanded={showPast} onClick={() => setShowPast((v) => !v)}>
                過去のイベント {past.length}件 {showPast ? "▲" : "▼"}
              </button>
              {showPast ? (
                <div className="mt-3 grid grid-cols-2 gap-3 opacity-80 sm:grid-cols-3 lg:grid-cols-4">
                  {past.map((event) => (
                    <EventCard key={event.id} event={event} />
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </main>
  );
}
