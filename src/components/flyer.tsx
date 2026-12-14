"use client";

import { useState } from "react";
import { formatDayHeading, posterPalette } from "@/lib/format";
import { withBase } from "@/lib/paths";

export function Flyer({
  title,
  date,
  area,
  flyerUrl,
  isSample,
  ended,
  className,
  eager = false,
  titleClass = "text-[1.65rem]",
}: {
  title: string;
  date: string;
  area: string;
  flyerUrl: string;
  isSample?: boolean;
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
            ANIKURA
          </p>
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-[#0c0b10] via-[#0c0b10]/35 to-[#0c0b10]/10" />
      <div className="absolute left-3 top-3 flex flex-wrap gap-2">
        <span className="rounded-full bg-[#0c0b10]/75 px-2.5 py-1 font-num text-xs text-white backdrop-blur">
          {formatDayHeading(date)}
        </span>
        <span className="rounded-full bg-[#ff4d88] px-2.5 py-1 text-xs font-bold text-[#1a0a12]">{area}</span>
        {isSample ? (
          <span className="rounded-full bg-[#f7f4ef] px-2.5 py-1 text-xs font-bold text-[#1a0a12]">サンプル</span>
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
