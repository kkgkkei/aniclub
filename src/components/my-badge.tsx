"use client";

import Link from "next/link";
import { useRsvp } from "@/components/rsvp-provider";

/** Header "MY" button with a count of JOINed + CHECKed events. */
export function MyBadge() {
  const { mine, ready } = useRsvp();
  const count = Object.keys(mine).length;
  return (
    <Link
      href="/my"
      className="relative inline-flex h-11 items-center rounded-full border border-white/15 px-3 text-sm font-bold text-[#f7f4ef]"
      aria-label={"MY LIST（JOIN/CHECK " + count + "件）"}
    >
      MY
      {ready && count > 0 ? (
        <span className="font-num absolute -right-1.5 -top-1.5 min-w-[1.2rem] rounded-full bg-[#ff4d88] px-1 text-center text-[10px] leading-[1.2rem] text-white">
          {count}
        </span>
      ) : null}
    </Link>
  );
}
