"use client";

import { useState } from "react";
import { Avatar } from "@/components/avatar";
import { xProfileUrl } from "@/lib/format";
import { isHiddenHandle } from "@/lib/hidden-handle";
import type { Attendee, RsvpStatus } from "@/lib/types";

const GROUPS: { status: RsvpStatus; label: string; tone: string }[] = [
  { status: "going", label: "JOIN", tone: "bg-[#ff4d88] text-[#1a0a12]" },
  { status: "interested", label: "CHECK", tone: "bg-[#6ff6ea] text-[#06221f]" },
];
const VISIBLE = 14;

export function AttendeeGroups({ attendees, ended = false }: { attendees: Attendee[]; ended?: boolean }) {
  if (!attendees.length) {
    return <p className="mt-4 text-sm text-[#d5d0e0]">{ended ? "まだ ARCHIVE はありません。" : "まだ参加表明はありません。最初の一人になりませんか。"}</p>;
  }
  return (
    <div className="mt-5 space-y-5">
      {GROUPS.map((base) => {
        const group = ended && base.status === "going" ? { ...base, label: "ARCHIVE" } : base;
        const people = attendees.filter((person) => person.status === group.status);
        if (!people.length) return null;
        return <Group key={group.status} group={group} people={people} />;
      })}
    </div>
  );
}

function Group({ group, people }: { group: (typeof GROUPS)[number]; people: Attendee[] }) {
  const [all, setAll] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const shown = all ? people : people.slice(0, VISIBLE);
  const hidden = people.length - shown.length;
  const person = picked === null ? null : people[picked];
  return (
    <section aria-label={group.label + " " + people.length + "人"}>
      <h3 className="flex items-center gap-2 text-sm">
        <span className={"rounded-full px-2.5 py-1 text-xs font-bold " + group.tone}>{group.label}</span>
        <span className="font-num text-base">{people.length}</span>
        <span className="text-[#d5d0e0]">人</span>
      </h3>
      <ul className="mt-2 flex flex-wrap gap-y-2 pl-3">
        {shown.map((entry, index) => (
          <li key={entry.nickname + entry.createdAt + index} className="-ml-3">
            <button
              type="button"
              title={entry.nickname + (entry.xHandle && !isHiddenHandle(entry.xHandle) ? " @" + entry.xHandle : "")}
              aria-label={entry.nickname}
              aria-pressed={picked === index}
              onClick={() => setPicked(picked === index ? null : index)}
              className={"block rounded-full ring-2 transition-transform hover:z-10 hover:-translate-y-0.5 " + (
                picked === index ? "relative z-10 ring-[#6ff6ea]" : "ring-[#14121c]"
              )}
            >
              <Avatar person={entry} size={44} />
            </button>
          </li>
        ))}
        {hidden > 0 ? (
          <li className="-ml-3">
            <button
              type="button"
              onClick={() => setAll(true)}
              className="font-num flex h-11 w-11 items-center justify-center rounded-full bg-[#2a2539] text-xs ring-2 ring-[#14121c]"
              aria-label={"残り" + hidden + "人を表示"}
            >
              +{hidden}
            </button>
          </li>
        ) : null}
      </ul>
      {person ? (
        <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm">
          <span className="font-bold">{person.nickname}</span>
          {person.xHandle ? (
            <a
              className="text-[#b8fff8] underline decoration-white/20 underline-offset-4"
              href={xProfileUrl(person.xHandle)}
              target="_blank"
              rel="noopener noreferrer"
            >
              {isHiddenHandle(person.xHandle) ? "Xで見る ↗" : "@" + person.xHandle + " ↗"}
            </a>
          ) : (
            <span className="text-xs text-[#d5d0e0]">X ID 未登録</span>
          )}
          {person.verified ? <span className="rounded border border-white/15 px-1 text-[10px] text-[#d5d0e0]">Xログイン</span> : null}
        </p>
      ) : (
        <p className="mt-1 text-xs text-[#d5d0e0]">アイコンをタップで名前とXプロフィール</p>
      )}
    </section>
  );
}
