"use client";

import { useState } from "react";
import { posterPalette } from "@/lib/format";

type Person = { nickname: string; xHandle: string; avatarUrl: string };

/** Signed-in users: the saved X profile image. Guests with a handle: unavatar. Otherwise none (initial circle). */
export function avatarSrc(person: Pick<Person, "xHandle" | "avatarUrl">) {
  if (person.avatarUrl) return person.avatarUrl;
  if (/^[A-Za-z0-9_]{1,15}$/.test(person.xHandle)) return "https://unavatar.io/x/" + person.xHandle;
  return "";
}

export function Avatar({ person, size = 40, className = "" }: { person: Person; size?: number; className?: string }) {
  const src = avatarSrc(person);
  const [failedSrc, setFailedSrc] = useState("");
  const [glow] = posterPalette(person.nickname || person.xHandle || "?");
  const initial = Array.from(person.nickname.trim() || person.xHandle || "?")[0];
  const style = { width: size, height: size, fontSize: Math.round(size * 0.46) };
  if (!src || failedSrc === src) {
    return (
      <span
        className={"font-display inline-flex shrink-0 items-center justify-center rounded-full leading-none text-[#1a0a12] " + className}
        style={{ ...style, background: glow }}
        aria-hidden
      >
        {initial}
      </span>
    );
  }
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      className={"shrink-0 rounded-full bg-[#241f33] object-cover " + className}
      style={style}
    />
  );
}

/** Small overlapping row for list cards. */
export function AvatarStack({ people, total, size = 22 }: { people: Person[]; total: number; size?: number }) {
  if (!total) return null;
  const extra = total - people.length;
  return (
    <div className="flex items-center" aria-label={"参加表明 " + total + "人"}>
      <div className="flex">
        {people.map((person, index) => (
          <Avatar
            key={person.nickname + index}
            person={person}
            size={size}
            className={"ring-2 ring-[#14121c] " + (index ? "-ml-1.5" : "")}
          />
        ))}
      </div>
      {extra > 0 ? <span className="font-num ml-1 text-[10px] text-[#d5d0e0]">+{extra}</span> : null}
    </div>
  );
}
