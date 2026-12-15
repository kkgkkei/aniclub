"use client";

import { useCallback, useEffect, useState } from "react";
import { Avatar } from "@/components/avatar";
import { useRsvp } from "@/components/rsvp-provider";
import { xProfileUrl } from "@/lib/format";
import { isHiddenHandle } from "@/lib/hidden-handle";
import { isPreviewBuild } from "@/lib/paths";

type Comment = {
  id: string;
  nickname: string;
  xHandle: string;
  avatarUrl: string;
  verified: boolean;
  body: string;
  createdAt: string;
  updatedAt: string;
  mine: boolean;
};

const MAX = 280;

function browserToken() {
  try {
    return localStorage.getItem("anikura.token") ?? "";
  } catch {
    return "";
  }
}

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

/** 感想: public post-event comments. Posting only for people who JOINed, after the event ended (checked on the server). */
export function EventComments({ eventId, ended }: { eventId: string; ended: boolean }) {
  const rsvp = useRsvp();
  const [comments, setComments] = useState<Comment[]>([]);
  const [canPost, setCanPost] = useState(false);
  const [reason, setReason] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [text, setText] = useState("");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const preview = isPreviewBuild();

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/comments?eventId=" + encodeURIComponent(eventId), {
        headers: { "x-browser-token": browserToken() },
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as { comments?: Comment[]; canPost?: boolean; reason?: string };
      setComments(data.comments ?? []);
      setCanPost(Boolean(data.canPost));
      setReason(data.reason ?? "");
    } catch {
      // keep what is shown
    } finally {
      setLoaded(true);
    }
  }, [eventId]);

  useEffect(() => {
    if (preview || !rsvp.ready) return;
    queueMicrotask(() => void load());
  }, [preview, rsvp.ready, rsvp.auth.user, rsvp.mine, load]);

  if (preview) return null;
  if (!ended && !comments.length) return null;

  const mine = comments.find((c) => c.mine) ?? null;
  const showForm = canPost && (!mine || editing);
  const count = Array.from(text).length;

  async function send(method: "POST" | "PATCH" | "DELETE") {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/comments", {
        method,
        headers: { "content-type": "application/json", "x-browser-token": browserToken() },
        body: JSON.stringify({ eventId, body: text }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; comments?: Comment[]; canPost?: boolean };
      if (!res.ok) throw new Error(data.error || "送信できませんでした。");
      if (data.comments) setComments(data.comments);
      if (typeof data.canPost === "boolean") setCanPost(data.canPost);
      setEditing(false);
      setText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "送信できませんでした。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="kansou" className="mt-6 scroll-mt-4 rounded-[24px] border border-white/10 bg-[#14121c] p-4" aria-label="感想">
      <h2 className="font-display text-xl">
        感想
        {comments.length ? <span className="font-num ml-2 text-sm text-[#b8fff8]">{comments.length}</span> : null}
      </h2>

      {showForm ? (
        <form
          className="mt-3"
          onSubmit={(e) => {
            e.preventDefault();
            void send(editing ? "PATCH" : "POST");
          }}
        >
          <textarea
            className="field min-h-24 w-full resize-y"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="イベントの感想を書こう（280文字まで）"
            aria-label="感想"
            rows={3}
          />
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className={"font-num text-xs " + (count > MAX ? "text-[#ffb4c8]" : "text-[#d5d0e0]")}>
              {count}/{MAX}
            </span>
            <div className="flex gap-2">
              {editing ? (
                <button type="button" className="btn btn-line" onClick={() => { setEditing(false); setText(""); }}>
                  やめる
                </button>
              ) : null}
              <button type="submit" className="btn btn-solid" disabled={busy || !text.trim() || count > MAX}>
                {editing ? "保存する" : "感想を送る"}
              </button>
            </div>
          </div>
        </form>
      ) : null}

      {loaded && ended && !canPost && !mine && reason ? <p className="mt-2 text-xs text-[#d5d0e0]">{reason}</p> : null}
      {error ? <p className="mt-2 text-sm text-[#ffb4c8]">{error}</p> : null}

      {comments.length ? (
        <ul className="mt-4 space-y-3">
          {comments.map((c) => (
            <li key={c.id} className="flex gap-3 rounded-[18px] border border-white/10 bg-[#0c0b10] p-3">
              <Avatar person={c} size={52} className="ring-2 ring-white/10" />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-bold break-all">{c.nickname}</span>
                  {c.xHandle ? (
                    <a
                      className="text-sm text-[#b8fff8] underline decoration-white/20 underline-offset-4"
                      href={xProfileUrl(c.xHandle)}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                    >
                      {isHiddenHandle(c.xHandle) ? "Xで見る" : "@" + c.xHandle}
                    </a>
                  ) : null}
                  {c.verified ? <span className="rounded border border-white/15 px-1 text-[10px] text-[#d5d0e0]">Xログイン</span> : null}
                  <span className="font-num text-xs text-[#d5d0e0]">
                    {formatDate(c.createdAt)}
                    {c.updatedAt && c.updatedAt !== c.createdAt ? "（編集済み）" : ""}
                  </span>
                </p>
                <p className="mt-1 whitespace-pre-wrap break-words leading-relaxed">{c.body}</p>
                {c.mine ? (
                  <div className="mt-2 flex gap-3 text-xs">
                    <button
                      type="button"
                      className="text-[#b8fff8] underline decoration-white/20 underline-offset-4"
                      onClick={() => {
                        setEditing(true);
                        setText(c.body);
                      }}
                    >
                      編集
                    </button>
                    <button
                      type="button"
                      className="text-[#ffb4c8] underline decoration-white/20 underline-offset-4"
                      disabled={busy}
                      onClick={() => {
                        if (window.confirm("この感想を削除しますか？")) void send("DELETE");
                      }}
                    >
                      削除
                    </button>
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : loaded && ended ? (
        <p className="mt-3 text-sm text-[#d5d0e0]">まだ感想はありません。</p>
      ) : null}
    </section>
  );
}
