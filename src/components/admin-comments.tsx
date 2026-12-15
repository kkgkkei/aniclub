"use client";

import { useEffect, useState } from "react";
import { Avatar } from "@/components/avatar";
import { isHiddenHandle } from "@/lib/hidden-handle";

type AdminComment = {
  id: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  nickname: string;
  xHandle: string;
  avatarUrl: string;
  body: string;
  createdAt: string;
};

/** /admin: recent 感想 with delete. */
export function AdminComments() {
  const [comments, setComments] = useState<AdminComment[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/comments", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("読み込めませんでした。"))))
      .then((data: { comments: AdminComment[] }) => setComments(data.comments))
      .catch((err: Error) => setError(err.message));
  }, []);

  async function remove(id: string) {
    if (!window.confirm("この感想を削除しますか？")) return;
    const res = await fetch("/api/admin/comments", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const data = (await res.json().catch(() => ({}))) as { comments?: AdminComment[]; error?: string };
    if (!res.ok) setError(data.error || "削除できませんでした。");
    else if (data.comments) setComments(data.comments);
  }

  return (
    <section className="mt-10">
      <h2 className="font-display text-2xl">感想 {comments?.length ? "（" + comments.length + "件）" : ""}</h2>
      {error ? <p className="mt-2 text-sm text-[#ffb4c8]">{error}</p> : null}
      {comments && !comments.length ? <p className="mt-2 text-sm text-[#d5d0e0]">まだ感想はありません。</p> : null}
      {comments?.length ? (
        <ul className="mt-3 space-y-2">
          {comments.map((c) => (
            <li key={c.id} className="flex gap-3 rounded-[18px] border border-white/10 bg-[#14121c] p-3">
              <Avatar person={c} size={40} />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-[#d5d0e0]">
                  {c.eventDate} {c.eventTitle}
                </p>
                <p className="text-sm">
                  <b>{c.nickname}</b>
                  {c.xHandle && !isHiddenHandle(c.xHandle) ? <span className="ml-1 text-[#b8fff8]">@{c.xHandle}</span> : null}
                  <span className="font-num ml-2 text-xs text-[#d5d0e0]">{new Date(c.createdAt).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" })}</span>
                </p>
                <p className="mt-1 whitespace-pre-wrap break-words text-sm">{c.body}</p>
              </div>
              <button type="button" className="btn btn-line self-start" onClick={() => void remove(c.id)}>
                削除
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
