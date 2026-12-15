"use client";
import Link from "next/link";

import { Fragment, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { EventCard } from "@/components/event-card";
import { RelatedGoods } from "@/components/related-goods";
import { useRsvp } from "@/components/rsvp-provider";
import {
  addMonths,
  cn,
  eventEnded,
  formatMonthTitle,
  monthKey,
  monthMatrix,
  parseMonth,
  todayJst,
  weekdayIndex,
} from "@/lib/format";
import { REGIONS, eventRegion, isRegion } from "@/lib/regions";
import type { EventRecord } from "@/lib/types";

const DEFAULT_REGION = "関東";
const WEEK = ["日", "月", "火", "水", "木", "金", "土"];

function norm(value: string) {
  return value.toLocaleLowerCase("ja").replace(/[\s・]/g, "");
}

export function CalendarApp({ events, amazonTag = "" }: { events: EventRecord[]; amazonTag?: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const today = todayJst();
  const month = parseMonth(params.get("month") ?? undefined, today);
  const selectedDay = params.get("day") ?? "";
  const regionParam = params.get("region") ?? "";
  // First visit shows 関東. "all" (すべて) is kept in the URL so it survives reloads.
  const region = regionParam === "all" ? "" : isRegion(regionParam) ? regionParam : DEFAULT_REGION;
  const area = params.get("area") ?? "";
  const tag = params.get("tag") ?? "";
  const dj = params.get("dj") ?? "";
  const mineOnly = params.get("mine") === "1";
  const { mine } = useRsvp();
  const key = monthKey(month.year, month.month);
  // Past events never appear in the overall list; they show only when a specific past date is tapped.
  const daySelected = selectedDay.startsWith(key) && /^\d{4}-\d{2}-\d{2}$/.test(selectedDay);
  const upcoming = useMemo(() => events.filter((event) => !eventEnded(event)), [events]);

  const regionCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const event of upcoming) {
      const r = eventRegion(event);
      if (r) counts.set(r, (counts.get(r) ?? 0) + 1);
    }
    return counts;
  }, [upcoming]);
  // Finer areas are a secondary filter, shown once a region is picked.
  const areas = useMemo(() => {
    if (!region) return [] as string[];
    const found = new Set(
      upcoming
        .filter((event) => eventRegion(event) === region)
        .map((event) => event.area)
        .filter(Boolean),
    );
    const preferred = ["渋谷", "秋葉原", "新宿", "六本木", "川崎", "沼袋", "代官山", "青山", "御徒町"];
    return [...preferred.filter((item) => found.has(item)), ...[...found].filter((item) => !preferred.includes(item))];
  }, [upcoming, region]);
  const tags = useMemo(() => {
    const found = new Set(events.flatMap((event) => event.tags));
    const preferred = ["アニソン", "ボカロ", "VTuber", "ゲーム音楽"];
    return [...preferred.filter((item) => found.has(item)), ...[...found].filter((item) => !preferred.includes(item))];
  }, [events]);

  const filtered = useMemo(() => {
    const query = norm(dj);
    return upcoming.filter((event) => {
      if (region && !mineOnly && eventRegion(event) !== region) return false;
      if (area && event.area !== area) return false;
      if (tag && !event.tags.includes(tag)) return false;
      if (query && !event.djs.some((name) => norm(name).includes(query))) return false;
      if (mineOnly && !mine[event.id]) return false;
      return true;
    });
  }, [area, dj, upcoming, region, tag, mineOnly, mine]);

  // Calendar dots count every event on the day (past days included), with the same filters.
  const filteredAll = useMemo(() => {
    const query = norm(dj);
    return events.filter((event) => {
      if (region && !mineOnly && eventRegion(event) !== region) return false;
      if (area && event.area !== area) return false;
      if (tag && !event.tags.includes(tag)) return false;
      if (query && !event.djs.some((name) => norm(name).includes(query))) return false;
      if (mineOnly && !mine[event.id]) return false;
      return true;
    });
  }, [area, dj, events, region, tag, mineOnly, mine]);
  const inMonth = filtered.filter((event) => event.date.startsWith(key));
  const visible = daySelected
    ? filteredAll.filter((event) => event.date === selectedDay)
    : inMonth;
  const pastDay = daySelected && selectedDay < today;
  const counts = new Map<string, number>();
  for (const event of filteredAll) {
    if (event.date.startsWith(key)) counts.set(event.date, (counts.get(event.date) ?? 0) + 1);
  }
  const cells = monthMatrix(month.year, month.month);
  const filtersOn = Boolean(area || tag || dj || region || mineOnly);

  function push(next: Record<string, string | null>) {
    const query = new URLSearchParams(params.toString());
    for (const [name, value] of Object.entries(next)) {
      if (!value) query.delete(name);
      else query.set(name, value);
    }
    const text = query.toString();
    router.replace(text ? `/?${text}` : "/", { scroll: false });
  }

  function shiftMonth(delta: number) {
    const next = addMonths(month.year, month.month, delta);
    push({ month: monthKey(next.year, next.month), day: null });
  }

  return (
    <div className="mx-auto max-w-5xl px-4">
      <div className="sticky top-[60px] z-30 -mx-4 border-b border-white/10 bg-[#0c0b10]/85 px-4 py-1.5 backdrop-blur-xl">
        <div className="chip-row" role="group" aria-label="地方で絞る">
          <button
            type="button"
            className={cn("chip", !region && "on-area")}
            aria-pressed={!region}
            onClick={() => push({ region: "all", area: null })}
          >
            すべて
          </button>
          {REGIONS.filter((item) => item !== "その他" || (regionCounts.get(item) ?? 0) > 0).map((item) => (
            <button
              key={item}
              type="button"
              className={cn("chip", region === item && "on-area")}
              aria-pressed={region === item}
              onClick={() => push({ region: region === item ? "all" : item, area: null })}
            >
              {item}
              <span className="font-num ml-1 text-xs opacity-70">{regionCounts.get(item) ?? 0}</span>
            </button>
          ))}
        </div>
        {areas.length > 1 ? (
          <div className="chip-row mt-2" role="group" aria-label="エリアで絞る">
            <button
              type="button"
              className={cn("chip !min-h-9 text-xs", !area && "on-tag")}
              onClick={() => push({ area: null })}
            >
              {region}すべて
            </button>
            {areas.map((item) => (
              <button
                key={item}
                type="button"
                className={cn("chip !min-h-9 text-xs", area === item && "on-tag")}
                aria-pressed={area === item}
                onClick={() => push({ area: area === item ? null : item })}
              >
                {item}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <section className="pt-1.5" aria-label="月間カレンダー">
        <div className="chip-row mt-2">
          <input
            className="h-10 w-32 shrink-0 rounded-[14px] border border-white/15 bg-[#211e2b] px-3 text-base text-[#f7f4ef]"
            value={dj}
            placeholder="DJ名"
            aria-label="DJ名で絞る"
            onChange={(event) => push({ dj: event.target.value || null })}
          />
          <button type="button" className={cn("chip !min-h-10 text-sm", !tag && "on-tag")} onClick={() => push({ tag: null })}>
            すべてのタグ
          </button>
          {tags.map((item) => (
            <button
              key={item}
              type="button"
              className={cn("chip !min-h-10 text-sm", tag === item && "on-tag")}
              aria-pressed={tag === item}
              onClick={() => push({ tag: tag === item ? null : item })}
            >
              {item}
            </button>
          ))}
          <button
            type="button"
            className={cn("chip !min-h-10 text-sm", mineOnly && "on-tag")}
            aria-pressed={mineOnly}
            onClick={() => push({ mine: mineOnly ? null : "1" })}
          >
            JOIN/CHECKのみ
          </button>
        </div>


        <div className="mb-1 mt-2 flex items-center justify-between">
          <button type="button" className="btn btn-line !h-9 !min-h-9 min-w-11 !rounded-xl px-0 text-lg" onClick={() => shiftMonth(-1)} aria-label="前の月">
            ‹
          </button>
          <h1 className="font-display text-xl">{formatMonthTitle(month.year, month.month)}</h1>
          <button type="button" className="btn btn-line !h-9 !min-h-9 min-w-11 !rounded-xl px-0 text-lg" onClick={() => shiftMonth(1)} aria-label="次の月">
            ›
          </button>
        </div>
        <div className="grid grid-cols-7 text-center text-xs text-[#d5d0e0]">
          {WEEK.map((label, index) => (
            <div key={label} className={cn("py-0.5 text-[11px]", index === 0 && "text-[#ffb7cb]", index === 6 && "text-[#b8fff8]")}>
              {label}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((iso, index) => {
            if (!iso) return <div key={`empty-${index}`} />;
            const day = Number(iso.slice(8));
            const dow = weekdayIndex(iso);
            const selected = selectedDay === iso;
            const count = counts.get(iso) ?? 0;
            return (
              <button
                key={iso}
                type="button"
                aria-pressed={selected}
                aria-label={`${iso} ${count}件`}
                onClick={() => push({ month: key, day: selected ? null : iso })}
                className={cn(
                  "relative mx-auto flex h-9 w-10 items-center justify-center rounded-xl font-num text-sm",
                  selected && "bg-[#ff4d88] font-bold text-[#1a0a12]",
                  !selected && iso === today && "ring-1 ring-[#6ff6ea] text-[#d9fffb]",
                  !selected && iso !== today && dow === 0 && "text-[#ffb7cb]",
                  !selected && iso !== today && dow === 6 && "text-[#b8fff8]",
                  !selected && dow !== 0 && dow !== 6 && iso !== today && "text-[#f7f4ef]",
                )}
              >
                {day}
                {count > 0 ? (
                  <span className={cn("absolute bottom-[3px] h-1 w-1 rounded-full", selected ? "bg-[#1a0a12]" : "bg-[#ff4d88]")} />
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-4" aria-label="イベント">
        <div className="mb-3 flex items-end justify-between gap-3">
          <h2 className="font-display text-2xl">
            {daySelected ? (pastDay ? "この日のフライヤー（過去）" : "この日のフライヤー") : "フライヤー"}
          </h2>
          {daySelected ? (
            <button type="button" className="min-h-11 text-sm text-[#b8fff8] underline decoration-white/20 underline-offset-4" onClick={() => push({ day: null })}>
              月全体を見る
            </button>
          ) : null}
        </div>
        {visible.length === 0 ? (
          <div className="rounded-[28px] border border-dashed border-white/15 px-5 py-12 text-center">
            <p className="font-display text-2xl">この条件の夜は、まだ静かです</p>
            <p className="mt-2 text-sm text-[#d5d0e0]">
              {daySelected ? "月を変えるか、絞り込みを外してください。" : "過去のイベントは、カレンダーの日付をタップすると見られます。"}
            </p>
            {filtersOn || selectedDay ? (
              <button
                type="button"
                className="btn btn-line mt-5"
                onClick={() => push({ region: "all", area: null, tag: null, dj: null, day: null, mine: null })}
              >
                条件をクリア
              </button>
            ) : null}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {visible.map((event, index) => (
              <Fragment key={event.id}>
                {/* Sponsored strip after the first two rows on mobile (4 cards). */}
                {index === 4 && visible.length > 4 ? <RelatedGoods amazonTag={amazonTag} /> : null}
              <div style={{ animationDelay: `${Math.min(index, 5) * 50}ms` }}>
                <EventCard event={event} eager={index < 2} />
              </div>
              </Fragment>
            ))}
            {visible.length > 0 && visible.length <= 4 ? <RelatedGoods amazonTag={amazonTag} /> : null}
          </div>
        )}
        <p className="mt-6 text-center text-sm">
          <Link className="underline decoration-white/30 underline-offset-4" href="/submit">
            ＋ イベント追加依頼（ポストURLを貼るだけ）
          </Link>
        </p>
      </section>
    </div>
  );
}
