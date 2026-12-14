"use client";

import { useState } from "react";
import { formatDayHeading, posterPalette } from "@/lib/format";
import { withBase } from "@/lib/paths";

export function Flyer({
  title,
  date,
  area,
  flyerUrl,
  ended,
  className,
  eager = false,
  titleClass = "text-[1.65rem]",
}: {
  title: string;
  date: string;
  area: string;
  flyerUrl: string;
  ended?: boolean;
  className?: string;
  eager?: boolean;
  titleClass?: string;
}) {
  const [broken, setBroken] = useState(false);
  const photo = Boolean(flyerUrl) && !broken;
  const [glow, base, accent] = posterPalette(title + date);

  return (
    <div className={`relative overflow-hidden bg-[#100e16] ${className ?? ""}`}>
      {photo ? (
        <img
          src={withBase(flyerUrl)}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onError={() => setBroken(true)}
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(80% 55% at 12% 8%, ${glow}, transparent 58%), radial-gradient(70% 50% at 100% 90%, ${accent}, transparent 52%), ${base}`,
          }}
        >
          <div
            className="absolute inset-0 opacity-35"
            style={{
              backgroundImage: "radial-gradient(circle, rgba(255,255,255,.7) 1px, transparent 1px)",
              backgroundSize: "18px 18px",
            }}
          />
          <p className="font-num absolute left-4 top-16 text-6xl font-bold tracking-tight text-white/15">
            {date.slice(8)}
          </p>
          <p className="absolute right-3 top-16 origin-top-right rotate-90 text-[10px] tracking-[0.45em] text-white/50">
            ANIMECLUBCH_
          </p>
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-[#0c0b10] via-[#0c0b10]/35 to-[#0c0b10]/10" />
      <div className="absolute left-3 top-3 flex flex-wrap gap-2">
        <span className="rounded-full bg-[#0c0b10]/75 px-2.5 py-1 font-num text-xs text-white backdrop-blur">
          {formatDayHeading(date)}
        </span>
        {area ? (
          <span className="rounded-full bg-[#ff4d88] px-2.5 py-1 text-xs font-bold text-[#1a0a12]">{area}</span>
        ) : null}
        {ended ? (
          <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs text-white backdrop-blur">終了</span>
        ) : null}
      </div>
      <div className="absolute inset-x-0 bottom-0 p-4">
        <h2 className={`font-display leading-[1.25] text-white drop-shadow-[0_2px_12px_rgba(0,0,0,.65)] ${titleClass}`}>
          {title}
        </h2>
      </div>
    </div>
  );
}

/** Small list thumbnail: the flyer cropped to 4:5 from the top, or the generated placeholder. */
export function FlyerThumb({
  title,
  date,
  flyerUrl,
  ended,
  eager = false,
}: {
  title: string;
  date: string;
  flyerUrl: string;
  ended?: boolean;
  eager?: boolean;
}) {
  const [broken, setBroken] = useState(false);
  const photo = Boolean(flyerUrl) && !broken;
  const [glow, base, accent] = posterPalette(title + date);
  const thumbSrc = listThumb(flyerUrl);
  return (
    <div className="relative aspect-[4/5] overflow-hidden bg-[#100e16]">
      {photo ? (
        <img
          src={withBase(thumbSrc)}
          alt={title + " フライヤー"}
          className="absolute inset-0 h-full w-full object-cover object-top"
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onError={() => setBroken(true)}
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background: "radial-gradient(80% 55% at 12% 8%, " + glow + ", transparent 58%), radial-gradient(70% 50% at 100% 90%, " + accent + ", transparent 52%), " + base,
          }}
        >
          <div
            className="absolute inset-0 opacity-35"
            style={{
              backgroundImage: "radial-gradient(circle, rgba(255,255,255,.7) 1px, transparent 1px)",
              backgroundSize: "14px 14px",
            }}
          />
          <p className="font-num absolute left-3 top-3 text-4xl font-bold tracking-tight text-white/20">{date.slice(8)}</p>
          <p className="font-num absolute bottom-2 right-2 text-[9px] tracking-[0.3em] text-white/50">ANIMECLUBCH_</p>
          <p className="absolute inset-x-3 bottom-7 line-clamp-3 text-[13px] font-bold leading-snug text-white/90">{title}</p>
        </div>
      )}
      {ended ? (
        <span className="absolute right-1.5 top-1.5 rounded-full bg-[#0c0b10]/75 px-2 py-0.5 text-[10px] text-white backdrop-blur">
          終了
        </span>
      ) : null}
    </div>
  );
}

/** Detail page header: the whole flyer, uncropped, over a blurred copy of itself. */
export function FlyerFull({
  title,
  date,
  area,
  flyerUrl,
  ended,
}: {
  title: string;
  date: string;
  area: string;
  flyerUrl: string;
  ended?: boolean;
}) {
  const [broken, setBroken] = useState(false);
  if (!flyerUrl || broken) {
    return (
      <Flyer
        title={title}
        date={date}
        area={area}
        flyerUrl=""
        ended={ended}
        eager
        titleClass="text-[2rem] sm:text-5xl"
        className="h-[44vh] min-h-[260px] max-h-[460px]"
      />
    );
  }
  const src = withBase(flyerUrl);
  return (
    <div className="relative overflow-hidden bg-[#100e16]">
      <img src={src} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl" />
      <div className="relative mx-auto flex max-w-3xl justify-center px-3 pb-9 pt-3">
        <img
          src={src}
          alt={title + " フライヤー"}
          className="max-h-[72vh] w-auto max-w-full rounded-xl object-contain shadow-[0_20px_50px_rgba(0,0,0,.5)]"
          onError={() => setBroken(true)}
        />
      </div>
      <div className="absolute left-3 top-3 flex flex-wrap gap-2">
        <span className="rounded-full bg-[#0c0b10]/75 px-2.5 py-1 font-num text-xs text-white backdrop-blur">
          {formatDayHeading(date)}
        </span>
        {area ? <span className="rounded-full bg-[#ff4d88] px-2.5 py-1 text-xs font-bold text-[#1a0a12]">{area}</span> : null}
        {ended ? <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs text-white backdrop-blur">終了</span> : null}
      </div>
    </div>
  );
}

/** Smaller image for list cards: local flyers have a 400px copy, pbs.twimg.com supports ?name=small. */
export function listThumb(flyerUrl: string) {
  const local = /^\/flyers\/([^/]+)\.jpg$/.exec(flyerUrl);
  if (local) return "/flyers/thumb/" + local[1] + ".jpg";
  if (/^https:\/\/pbs\.twimg\.com\//.test(flyerUrl) && !/[?&]name=/.test(flyerUrl)) {
    return flyerUrl + (flyerUrl.includes("?") ? "&" : "?") + "name=small";
  }
  return flyerUrl;
}
