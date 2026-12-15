"use client";

import { isHiddenHandle, hideOperatorInUrl } from "@/lib/hidden-handle";
import type { ReactNode } from "react";
import { Avatar } from "@/components/avatar";
import type { PostContent } from "@/lib/types";

const TOKEN = /(https?:\/\/[^\s<>"'）)」』]+|[#＃][^\s#＃!-/:-@\[-`{-~　、。，．！？「」『』（）]+)/g;

function formatPosted(iso: string) {
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return "";
  const parts = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(time));
  const pick = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return pick("year") + "年" + pick("month") + "月" + pick("day") + "日 " + pick("hour") + ":" + pick("minute");
}

/** Post text as written, with URLs and hashtags made clickable. */
function linkify(text: string) {
  const nodes: ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const match of text.matchAll(TOKEN)) {
    const at = match.index ?? 0;
    if (at > last) nodes.push(text.slice(last, at));
    const token = match[0];
    const href = token.startsWith("http") ? token : "https://x.com/hashtag/" + encodeURIComponent(token.slice(1));
    nodes.push(
      <a
        key={key++}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="break-all text-[#6ff6ea] underline decoration-white/20 underline-offset-2"
      >
        {token.startsWith("http") ? hideOperatorInUrl(token.replace(/^https?:\/\/(www\.)?/, "")) : token}
      </a>,
    );
    last = at + token.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}


export function PostCard({ post, sourceUrl }: { post: PostContent; sourceUrl: string }) {
  const posted = formatPosted(post.createdAt);
  const profile = post.authorHandle ? "https://x.com/" + post.authorHandle : sourceUrl;
  return (
    <figure className="mt-6 overflow-hidden rounded-[22px] border border-white/12 bg-[#14121c]">
      <figcaption className="flex items-center gap-3 px-4 pt-4">
        <a href={profile} target="_blank" rel="noopener noreferrer" className="shrink-0" aria-label={post.authorName}>
          <Avatar
            person={{ nickname: post.authorName || post.authorHandle, xHandle: post.authorHandle, avatarUrl: post.authorAvatar }}
            size={44}
          />
        </a>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate font-bold">{post.authorName || post.authorHandle}</p>
          {post.authorHandle && !isHiddenHandle(post.authorHandle) ? (
          <p className="font-num truncate text-sm text-[#d5d0e0]">@{post.authorHandle}</p>
        ) : null}
        </div>
        <span className="font-display text-xl text-[#f7f4ef]" aria-hidden>
          𝕏
        </span>
      </figcaption>
      <blockquote className="px-4 pb-3 pt-3">
        <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-[#f7f4ef]">{linkify(post.text)}</p>
      </blockquote>
      {post.images.length ? (
        <div className={"grid gap-1 px-4 pb-3 " + (post.images.length > 1 ? "grid-cols-2" : "grid-cols-1")}>
          {post.images.map((src) => (
            <a key={src} href={sourceUrl || src} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-xl bg-[#0c0b10]">
              <img
                src={src + (src.includes("pbs.twimg.com") ? "?name=medium" : "")}
                alt=""
                loading="lazy"
                referrerPolicy="no-referrer"
                className="max-h-96 w-full object-cover object-top"
              />
            </a>
          ))}
        </div>
      ) : null}
      <div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-3 text-sm">
        <span className="font-num text-[#d5d0e0]">{posted ? posted + " JST" : ""}</span>
        {sourceUrl ? (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-9 items-center rounded-full border border-white/20 px-3 font-bold text-[#f7f4ef]"
          >
            Xで開く ↗
          </a>
        ) : null}
      </div>
    </figure>
  );
}
