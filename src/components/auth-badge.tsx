"use client";

import { useState } from "react";
import { Avatar } from "@/components/avatar";
import { useRsvp } from "@/components/rsvp-provider";
import { loginHref } from "@/lib/login-href";

/** Header right side: login button / avatar + logout. Falls back to the plain @shgnzr link when login is not configured. */
export function HeaderAuth() {
  const { auth, logout } = useRsvp();
  const [open, setOpen] = useState(false);
  const owner = (
    <a
      href="https://x.com/shgnzr"
      className={"h-11 items-center rounded-full border border-white/15 px-3 text-sm " + (auth.enabled ? "hidden sm:inline-flex" : "inline-flex")}
    >
      @shgnzr
    </a>
  );
  if (!auth.enabled) return owner;
  return (
    <div className="relative flex items-center gap-2">
      {owner}
      {auth.user ? (
        <>
          <button
            type="button"
            className="flex h-11 items-center gap-2 rounded-full border border-white/15 py-1 pl-1 pr-3 text-sm"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            <Avatar person={{ nickname: auth.user.name, xHandle: auth.user.username, avatarUrl: auth.user.image }} size={34} />
            <span className="max-w-[7rem] truncate">{auth.user.name}</span>
          </button>
          {open ? (
            <div className="absolute right-0 top-12 z-50 w-56 rounded-2xl border border-white/10 bg-[#1a1724] p-3 text-sm shadow-xl">
              <p className="truncate font-bold">{auth.user.name}</p>
              <a
                className="text-[#b8fff8] underline decoration-white/20 underline-offset-4"
                href={"https://x.com/" + auth.user.username}
                target="_blank"
                rel="noopener noreferrer"
              >
                @{auth.user.username}
              </a>
              <p className="mt-2 text-xs text-[#d5d0e0]">Xでログイン中。参加表明に名前の入力は不要です。</p>
              <button type="button" className="btn btn-line mt-3 w-full" onClick={logout}>
                ログアウト
              </button>
            </div>
          ) : null}
        </>
      ) : (
        <a
          href="/api/auth/signin/twitter"
          onClick={(event) => {
            event.preventDefault();
            window.location.href = loginHref();
          }}
          className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#f7f4ef] px-4 text-sm font-bold text-[#0c0b10]"
        >
          <span aria-hidden className="font-display">𝕏</span>
          <span>でログイン</span>
        </a>
      )}
    </div>
  );
}
