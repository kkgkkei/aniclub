"use client";

import Link from "next/link";
import { isHiddenHandle } from "@/lib/hidden-handle";
import { useState } from "react";

type Parsed = {
  title: string;
  date: string;
  openTime: string;
  closeTime: string;
  venue: string;
  venueEvidence: string;
  area: string;
  price: string;
  djs: string[];
  tags: string[];
  ticketUrl: string;
  description: string;
};

type ReadResult = {
  fetched: boolean;
  needText?: boolean;
  sourceUrl: string;
  post?: { text: string; authorName: string; authorHandle: string; createdAt: string; images: string[] };
  parsed?: Parsed;
  duplicate?: { kind: "event" | "submission"; id: string; title: string; date: string } | null;
};

type Draft = Omit<Parsed, "djs" | "tags" | "venueEvidence"> & { djs: string; tags: string; flyerUrl: string };

const EMPTY: Draft = { title: "", date: "", openTime: "", closeTime: "", venue: "", area: "", price: "", djs: "", tags: "", ticketUrl: "", description: "", flyerUrl: "" };

export function SubmitForm() {
  const [url, setUrl] = useState("");
  const [pasted, setPasted] = useState("");
  const [needText, setNeedText] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [read, setRead] = useState<ReadResult | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [website, setWebsite] = useState("");
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);

  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setDraft((d) => ({ ...d, [k]: e.target.value }));

  async function readPost() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/submit", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url, text: pasted }),
      });
      const data = (await res.json()) as ReadResult & { error?: string };
      if (!res.ok) throw new Error(data.error || "読み取れませんでした。");
      if (data.needText) {
        setNeedText(true);
        setError("ポストを自動で読み取れませんでした。ポストの本文を貼り付けてください。");
        return;
      }
      setRead(data);
      const p = data.parsed;
      if (p) {
        setDraft({
          title: p.title,
          date: p.date,
          openTime: p.openTime,
          closeTime: p.closeTime,
          venue: p.venue,
          area: p.area,
          price: p.price,
          djs: p.djs.join("、"),
          tags: p.tags.join("、"),
          ticketUrl: p.ticketUrl,
          description: p.description,
          flyerUrl: data.post?.images[0] ?? "",
        });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "読み取れませんでした。");
    } finally {
      setBusy(false);
    }
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...draft,
          sourceUrl: read?.sourceUrl ?? url,
          postText: read?.post?.text ?? pasted,
          postAuthorName: read?.post?.authorName ?? "",
          postAuthorHandle: read?.post?.authorHandle ?? "",
          postCreatedAt: read?.post?.createdAt ?? "",
          postImages: read?.post?.images ?? [],
          website,
          note,
        }),
      });
      const data = (await res.json()) as { error?: string; duplicate?: { id: string; title: string } };
      if (!res.ok) {
        throw new Error((data.error || "送信できませんでした。"));
      }
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "送信できませんでした。");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="mt-6 rounded-[24px] border border-white/10 bg-[#14121c] p-5">
        <h2 className="font-display text-2xl">依頼を受け付けました</h2>
        <p className="mt-2 text-sm text-[#d5d0e0]">管理者が確認してから掲載します。ありがとうございました。</p>
        <Link className="btn btn-line mt-4 inline-flex" href="/">
          トップへ戻る
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-5">
      <section className="rounded-[24px] border border-white/10 bg-[#14121c] p-4">
        <label className="block text-sm font-bold" htmlFor="submit-url">
          X のポストURL
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id="submit-url"
            className="field min-w-0 flex-1"
            inputMode="url"
            placeholder="https://x.com/…/status/…"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <button type="button" className="btn btn-accent shrink-0" disabled={busy || (!url && !pasted)} onClick={readPost}>
            読み取る
          </button>
        </div>
        {needText ? (
          <label className="mt-3 block text-sm">
            ポスト本文
            <textarea className="field mt-1 min-h-32 w-full" value={pasted} onChange={(e) => setPasted(e.target.value)} />
          </label>
        ) : null}
        <p className="mt-2 text-xs text-[#a9a3b8]">ポストを読み取って、イベント名・日付・会場などを自動で入れます。見つからない項目は空欄のままです。</p>
      </section>

      {error ? <p className="text-sm text-[#ffb4c4]">{error}</p> : null}

      {read?.duplicate ? (
        <p className="rounded-2xl border border-[#ffcf6b]/40 bg-[#ffcf6b]/10 p-3 text-sm">
          {read.duplicate.kind === "event" ? (
            <>
              このイベントはすでに掲載されています:{" "}
              <a className="underline" href={"/events/" + read.duplicate.id}>
                {read.duplicate.title}
              </a>
            </>
          ) : (
            <>このポストはすでに追加依頼されています（確認待ち）。</>
          )}
        </p>
      ) : null}

      {read?.parsed ? (
        <form className="space-y-4 rounded-[24px] border border-white/10 bg-[#14121c] p-4" onSubmit={send}>
          <h2 className="font-display text-2xl">内容を確認</h2>
          {read.post?.text ? (
            <details className="text-sm text-[#d5d0e0]">
              <summary className="cursor-pointer">読み取ったポスト{read.post.authorHandle && !isHiddenHandle(read.post.authorHandle) ? "（@" + read.post.authorHandle + "）" : ""}</summary>
              <p className="mt-2 whitespace-pre-wrap break-words">{read.post.text}</p>
            </details>
          ) : null}
          {read.post?.images.length ? (
            <fieldset>
              <legend className="text-sm font-bold">フライヤー画像</legend>
              <div className="mt-2 flex gap-2 overflow-x-auto">
                {read.post.images.map((img) => (
                  <label key={img} className={"block shrink-0 cursor-pointer rounded-xl border-2 p-1 " + (draft.flyerUrl === img ? "border-[#b8fff8]" : "border-transparent")}>
                    <input type="radio" className="sr-only" name="flyer" checked={draft.flyerUrl === img} onChange={() => setDraft((d) => ({ ...d, flyerUrl: img }))} />
                    <img src={img + "?name=small"} alt="" className="h-28 w-24 rounded-lg object-cover" loading="lazy" referrerPolicy="no-referrer" />
                  </label>
                ))}
                <label className="flex h-28 w-20 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/15 text-xs">
                  <input type="radio" className="sr-only" name="flyer" checked={!draft.flyerUrl} onChange={() => setDraft((d) => ({ ...d, flyerUrl: "" }))} />
                  なし
                </label>
              </div>
            </fieldset>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm sm:col-span-2">
              イベント名 *
              <input className="field mt-1 w-full" required value={draft.title} onChange={set("title")} />
            </label>
            <label className="text-sm">
              開催日 *
              <input className="field mt-1 w-full" type="date" required value={draft.date} onChange={set("date")} />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-sm">
                開場
                <input className="field mt-1 w-full" placeholder="19:00" value={draft.openTime} onChange={set("openTime")} />
              </label>
              <label className="text-sm">
                終了
                <input className="field mt-1 w-full" placeholder="23:00" value={draft.closeTime} onChange={set("closeTime")} />
              </label>
            </div>
            <label className="text-sm">
              会場
              <input className="field mt-1 w-full" value={draft.venue} onChange={set("venue")} />
              {read.parsed.venueEvidence ? <span className="mt-1 block text-xs text-[#a9a3b8]">読み取り元: {read.parsed.venueEvidence}</span> : null}
            </label>
            <label className="text-sm">
              エリア
              <input className="field mt-1 w-full" value={draft.area} onChange={set("area")} />
            </label>
            <label className="text-sm sm:col-span-2">
              料金
              <input className="field mt-1 w-full" value={draft.price} onChange={set("price")} />
            </label>
            <label className="text-sm">
              DJ（、区切り）
              <input className="field mt-1 w-full" value={draft.djs} onChange={set("djs")} />
            </label>
            <label className="text-sm">
              タグ（、区切り）
              <input className="field mt-1 w-full" value={draft.tags} onChange={set("tags")} />
            </label>
            <label className="text-sm sm:col-span-2">
              チケット・詳細リンク
              <input className="field mt-1 w-full" value={draft.ticketUrl} onChange={set("ticketUrl")} />
            </label>
            <label className="text-sm sm:col-span-2">
              説明
              <textarea className="field mt-1 min-h-28 w-full" value={draft.description} onChange={set("description")} />
            </label>
            <label className="text-sm sm:col-span-2">
              ひとこと（任意）
              <input className="field mt-1 w-full" value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
          </div>
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" value={website} onChange={(e) => setWebsite(e.target.value)} />
          <button type="submit" className="btn btn-accent w-full" disabled={busy || read.duplicate?.kind === "event"}>
            追加を依頼する
          </button>
          <p className="text-xs text-[#a9a3b8]">送信後、管理者が確認してから掲載されます。</p>
        </form>
      ) : null}
    </div>
  );
}
