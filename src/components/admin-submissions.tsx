"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Submission } from "@/lib/submissions";

type Edit = {
  title: string;
  date: string;
  openTime: string;
  closeTime: string;
  venue: string;
  area: string;
  price: string;
  djs: string;
  tags: string;
  ticketUrl: string;
  description: string;
  flyerUrl: string;
};

const toEdit = (s: Submission): Edit => ({
  title: s.title,
  date: s.date,
  openTime: s.openTime,
  closeTime: s.closeTime,
  venue: s.venue,
  area: s.area,
  price: s.price,
  djs: s.djs.join("、"),
  tags: s.tags.join("、"),
  ticketUrl: s.ticketUrl,
  description: s.description,
  flyerUrl: s.flyerUrl,
});

export function AdminSubmissions({ submissions }: { submissions: Submission[] }) {
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  const [edit, setEdit] = useState<Edit | null>(null);
  const [msg, setMsg] = useState("");
  const pending = submissions.filter((s) => s.status === "pending");
  const done = submissions.filter((s) => s.status !== "pending");

  async function act(id: string, action: "approve" | "reject" | "edit", force = false) {
    setMsg("");
    const res = await fetch("/api/admin/submissions/" + id, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, force, ...(edit ?? {}) }),
    });
    const data = (await res.json()) as { error?: string };
    if (res.status === 409 && action === "approve" && !force) {
      if (confirm((data.error ?? "重複の可能性があります。") + "\nそれでも掲載しますか？")) return act(id, action, true);
      return;
    }
    if (!res.ok) {
      setMsg(data.error ?? "操作できませんでした。");
      return;
    }
    setMsg(action === "approve" ? "掲載しました" : action === "reject" ? "却下しました" : "保存しました");
    setOpen(null);
    setEdit(null);
    router.refresh();
  }

  const field = (k: keyof Edit, label: string, type = "text") => (
    <label className="block text-sm">
      {label}
      <input
        className="field mt-1 w-full"
        type={type}
        value={edit?.[k] ?? ""}
        onChange={(e) => setEdit((d) => (d ? { ...d, [k]: e.target.value } : d))}
      />
    </label>
  );

  return (
    <section className="mt-6 rounded-[24px] border border-white/10 bg-[#14121c] p-4">
      <h2 className="font-display text-2xl">追加依頼 {pending.length ? "（" + pending.length + "件）" : ""}</h2>
      {msg ? <p className="mt-2 text-sm text-[#b8fff8]">{msg}</p> : null}
      {pending.length === 0 ? <p className="mt-2 text-sm text-[#d5d0e0]">確認待ちの依頼はありません。</p> : null}
      <ul className="mt-3 space-y-3">
        {pending.map((s) => (
          <li key={s.id} className="rounded-2xl border border-white/10 p-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-bold">
                {s.date || "日付なし"} {s.title || "（名称なし）"}
              </p>
              <p className="text-xs text-[#a9a3b8]">
                {s.createdAt.slice(0, 16).replace("T", " ")}
                {s.submitterHandle ? " ・ 依頼者 @" + s.submitterHandle : ""}
              </p>
            </div>
            <p className="mt-1 text-sm text-[#d5d0e0]">
              {s.venue || "会場不明"} {s.area ? "・ " + s.area : ""}
              {s.sourceUrl ? (
                <>
                  {" ・ "}
                  <a className="underline" href={s.sourceUrl} target="_blank" rel="noreferrer">
                    元ポスト
                  </a>
                </>
              ) : null}
            </p>
            {open === s.id && edit ? (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {field("title", "イベント名")}
                {field("date", "開催日", "date")}
                {field("openTime", "開場")}
                {field("closeTime", "終了")}
                {field("venue", "会場")}
                {field("area", "エリア")}
                {field("price", "料金")}
                {field("djs", "DJ")}
                {field("tags", "タグ")}
                {field("ticketUrl", "チケット")}
                {field("flyerUrl", "フライヤーURL")}
                <label className="block text-sm sm:col-span-2">
                  説明
                  <textarea
                    className="field mt-1 min-h-24 w-full"
                    value={edit.description}
                    onChange={(e) => setEdit((d) => (d ? { ...d, description: e.target.value } : d))}
                  />
                </label>
                {s.postImages.length ? (
                  <div className="flex gap-2 overflow-x-auto sm:col-span-2">
                    {s.postImages.map((img) => (
                      <button
                        key={img}
                        type="button"
                        className={"shrink-0 rounded-lg border-2 p-0.5 " + (edit.flyerUrl === img ? "border-[#b8fff8]" : "border-transparent")}
                        onClick={() => setEdit((d) => (d ? { ...d, flyerUrl: img } : d))}
                      >
                        <img src={img + "?name=small"} alt="" className="h-24 w-20 rounded object-cover" loading="lazy" referrerPolicy="no-referrer" />
                      </button>
                    ))}
                  </div>
                ) : null}
                {s.postText ? <p className="whitespace-pre-wrap break-words text-xs text-[#a9a3b8] sm:col-span-2">{s.postText}</p> : null}
                {s.note ? <p className="text-xs sm:col-span-2">ひとこと: {s.note}</p> : null}
              </div>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2">
              {open === s.id ? (
                <>
                  <button type="button" className="btn btn-accent" onClick={() => act(s.id, "approve")}>
                    承認して掲載
                  </button>
                  <button type="button" className="btn btn-line" onClick={() => act(s.id, "edit")}>
                    編集を保存
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn-line"
                  onClick={() => {
                    setOpen(s.id);
                    setEdit(toEdit(s));
                  }}
                >
                  確認・編集
                </button>
              )}
              <button type="button" className="btn btn-line" onClick={() => confirm("この依頼を却下しますか？") && act(s.id, "reject")}>
                却下
              </button>
            </div>
          </li>
        ))}
      </ul>
      {done.length ? (
        <details className="mt-3 text-sm text-[#a9a3b8]">
          <summary className="cursor-pointer">処理済み {done.length}件</summary>
          <ul className="mt-2 space-y-1">
            {done.map((s) => (
              <li key={s.id}>
                {s.status === "approved" ? "掲載" : "却下"} ・ {s.date} {s.title}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
