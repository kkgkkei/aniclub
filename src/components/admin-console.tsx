"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { AffiliateDraft, AffiliateItem, EventRecord, Settings } from "@/lib/types";
import { AdminSubmissions } from "@/components/admin-submissions";
import { AdminComments } from "@/components/admin-comments";
import type { Submission } from "@/lib/submissions";

type Draft = {
  id: string | null;
  title: string;
  description: string;
  date: string;
  openTime: string;
  closeTime: string;
  venue: string;
  area: string;
  price: string;
  djs: string;
  tags: string;
  ticketUrl: string;
  flyerUrl: string;
  sourceUrl: string;
  items: AffiliateDraft[];
};

const emptyDraft = (): Draft => ({
  id: null,
  title: "",
  description: "",
  date: "",
  openTime: "18:00",
  closeTime: "22:00",
  venue: "",
  area: "渋谷",
  price: "",
  djs: "",
  tags: "アニソン",
  ticketUrl: "",
  flyerUrl: "",
  sourceUrl: "",
  items: [],
});

export function AdminLogin() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  return (
    <main id="main" className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4">
      <p className="text-xs tracking-[0.28em] text-[#b8fff8]">BACKSTAGE</p>
      <h1 className="font-display mt-2 text-4xl">管理</h1>
      <p className="mt-2 text-sm text-[#d5d0e0]">イベントとアフィリエイト設定を編集します。</p>
      <form
        className="mt-6 space-y-3"
        onSubmit={async (event) => {
          event.preventDefault();
          setPending(true);
          setError("");
          const res = await fetch("/api/admin/login", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ password }),
          });
          const data = await res.json().catch(() => ({}));
          setPending(false);
          if (!res.ok) {
            setError(data.error || "ログインできませんでした。");
            return;
          }
          router.refresh();
        }}
      >
        <label>
          <span className="label">パスワード</span>
          <input
            className="field"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {error ? <p className="text-sm text-[#ffb4c8]">{error}</p> : null}
        <button className="btn btn-solid w-full" type="submit" disabled={pending}>
          入る
        </button>
      </form>
    </main>
  );
}

export function AdminConsole({
  events,
  items,
  settings,
  submissions = [],
  driver,
}: {
  events: EventRecord[];
  items: AffiliateItem[];
  settings: Settings;
  submissions?: Submission[];
  driver: "sqlite" | "postgres";
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [affiliate, setAffiliate] = useState(settings);

  const itemsByEvent = useMemo(() => {
    const map = new Map<string, AffiliateItem[]>();
    for (const item of items) {
      const list = map.get(item.eventId) ?? [];
      list.push(item);
      map.set(item.eventId, list);
    }
    return map;
  }, [items]);

  function edit(event: EventRecord) {
    setDraft({
      id: event.id,
      title: event.title,
      description: event.description,
      date: event.date,
      openTime: event.openTime,
      closeTime: event.closeTime,
      venue: event.venue,
      area: event.area,
      price: event.price,
      djs: event.djs.join("、"),
      tags: event.tags.join("、"),
      ticketUrl: event.ticketUrl,
      flyerUrl: event.flyerUrl,
      sourceUrl: event.sourceUrl,
      items: (itemsByEvent.get(event.id) ?? []).map((item) => ({
        title: item.title,
        url: item.url,
        imageUrl: item.imageUrl,
        priceLabel: item.priceLabel,
        merchant: item.merchant,
      })),
    });
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveEvent(event: FormEvent) {
    event.preventDefault();
    if (!draft) return;
    setPending(true);
    setError("");
    const res = await fetch(draft.id ? `/api/admin/events/${draft.id}` : "/api/admin/events", {
      method: draft.id ? "PATCH" : "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(draft),
    });
    const data = await res.json().catch(() => ({}));
    setPending(false);
    if (!res.ok) {
      setError(data.error || "保存できませんでした。");
      return;
    }
    setDraft(null);
    setMessage("保存しました");
    router.refresh();
  }

  async function remove(id: string) {
    setPending(true);
    const res = await fetch(`/api/admin/events/${id}`, { method: "DELETE" });
    setPending(false);
    if (!res.ok) {
      setError("削除できませんでした。");
      return;
    }
    setConfirmId(null);
    if (draft?.id === id) setDraft(null);
    setMessage("削除しました");
    router.refresh();
  }

  return (
    <main id="main" className="mx-auto max-w-3xl px-4 py-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs tracking-[0.28em] text-[#b8fff8]">BACKSTAGE</p>
          <h1 className="font-display text-4xl">管理</h1>
        </div>
        <button
          type="button"
          className="btn btn-line"
          onClick={async () => {
            await fetch("/api/admin/logout", { method: "POST" });
            router.refresh();
          }}
        >
          出る
        </button>
      </div>
      <p className="mt-2 text-sm text-[#d5d0e0]">
        {driver === "sqlite"
          ? "ローカルの SQLite に保存しています。Vercel では DATABASE_URL に Postgres を設定してください。"
          : "Postgres に保存しています。"}
      </p>
      {message ? <p className="mt-3 text-sm text-[#b8fff8]">{message}</p> : null}

      <section className="mt-6 rounded-[24px] border border-white/10 bg-[#14121c] p-4">
        <h2 className="font-display text-2xl">アフィリエイト</h2>
        <p className="mt-1 text-sm text-[#d5d0e0]">公開ページでは「広告」「PR」が自動で付きます。</p>
        <form
          className="mt-4 space-y-3"
          onSubmit={async (event) => {
            event.preventDefault();
            setPending(true);
            setError("");
            const res = await fetch("/api/admin/settings", {
              method: "PUT",
              headers: { "content-type": "application/json" },
              body: JSON.stringify(affiliate),
            });
            const data = await res.json().catch(() => ({}));
            setPending(false);
            if (!res.ok) {
              setError(data.error || "設定を保存できませんでした。");
              return;
            }
            setMessage("アフィリエイト設定を保存しました");
            router.refresh();
          }}
        >
          <label>
            <span className="label">Amazonアソシエイト トラッキングID（AMAZON_ASSOCIATE_TAG があればそちらが優先）</span>
            <input className="field" value={affiliate.amazonTag} onChange={(event) => setAffiliate({ ...affiliate, amazonTag: event.target.value })} />
          </label>
          <label>
            <span className="label">バナー見出し</span>
            <input className="field" value={affiliate.bannerTitle} onChange={(event) => setAffiliate({ ...affiliate, bannerTitle: event.target.value })} />
          </label>
          <label>
            <span className="label">バナー本文</span>
            <input className="field" value={affiliate.bannerBody} onChange={(event) => setAffiliate({ ...affiliate, bannerBody: event.target.value })} />
          </label>
          <label>
            <span className="label">バナーリンク</span>
            <input className="field" value={affiliate.bannerUrl} onChange={(event) => setAffiliate({ ...affiliate, bannerUrl: event.target.value })} />
          </label>
          <label>
            <span className="label">バナー画像URL</span>
            <input className="field" value={affiliate.bannerImage} onChange={(event) => setAffiliate({ ...affiliate, bannerImage: event.target.value })} />
          </label>
          <details>
            <summary className="min-h-11 cursor-pointer py-2 text-sm">A8.net / もしも のHTML</summary>
            <label className="mt-2 block">
              <span className="label">A8.net リンクHTML</span>
              <textarea className="field" value={affiliate.a8Html} onChange={(event) => setAffiliate({ ...affiliate, a8Html: event.target.value })} />
            </label>
            <label className="mt-3 block">
              <span className="label">もしもアフィリエイト リンクHTML</span>
              <textarea className="field" value={affiliate.moshimoHtml} onChange={(event) => setAffiliate({ ...affiliate, moshimoHtml: event.target.value })} />
            </label>
          </details>
          <button className="btn btn-solid" type="submit" disabled={pending}>
            設定を保存
          </button>
        </form>
      </section>

      <AdminSubmissions submissions={submissions} />

      <AdminComments />

      <div className="mt-6 flex items-center justify-between">
        <h2 className="font-display text-2xl">イベント</h2>
        <button type="button" className="btn btn-solid" onClick={() => setDraft(emptyDraft())}>
          新しいイベント
        </button>
      </div>
      {error ? <p className="mt-3 text-sm text-[#ffb4c8]">{error}</p> : null}

      {draft ? (
        <form className="mt-4 space-y-3 rounded-[24px] border border-white/10 bg-[#14121c] p-4" onSubmit={saveEvent}>
          <h3 className="font-display text-xl">{draft.id ? "編集" : "新規"}</h3>
          <label>
            <span className="label">イベント名</span>
            <input className="field" required value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
          </label>
          <label>
            <span className="label">説明</span>
            <textarea className="field" value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
          </label>
          <div className="grid grid-cols-3 gap-2">
            <label>
              <span className="label">日付</span>
              <input className="field" required type="date" value={draft.date} onChange={(event) => setDraft({ ...draft, date: event.target.value })} />
            </label>
            <label>
              <span className="label">開始</span>
              <input className="field" type="text" inputMode="numeric" placeholder="18:00" pattern="([01][0-9]|2[0-9]):[0-5][0-9]" title="HH:MM（24:00〜29:59も可・空欄可）" value={draft.openTime} onChange={(event) => setDraft({ ...draft, openTime: event.target.value })} />
            </label>
            <label>
              <span className="label">終了</span>
              <input className="field" type="text" inputMode="numeric" placeholder="22:00" pattern="([01][0-9]|2[0-9]):[0-5][0-9]" title="HH:MM（24:00〜29:59も可・空欄可）" value={draft.closeTime} onChange={(event) => setDraft({ ...draft, closeTime: event.target.value })} />
            </label>
          </div>
          <label>
            <span className="label">会場</span>
            <input className="field" value={draft.venue} onChange={(event) => setDraft({ ...draft, venue: event.target.value })} />
          </label>
          <label>
            <span className="label">エリア</span>
            <input className="field" list="areas" value={draft.area} onChange={(event) => setDraft({ ...draft, area: event.target.value })} />
            <datalist id="areas">
              {["渋谷", "新宿", "秋葉原", "下北沢", "中野", "池袋", "吉祥寺"].map((area) => (
                <option key={area} value={area} />
              ))}
            </datalist>
          </label>
          <label>
            <span className="label">料金</span>
            <input className="field" value={draft.price} onChange={(event) => setDraft({ ...draft, price: event.target.value })} />
          </label>
          <label>
            <span className="label">DJ（読点かカンマ区切り）</span>
            <input className="field" value={draft.djs} onChange={(event) => setDraft({ ...draft, djs: event.target.value })} />
          </label>
          <label>
            <span className="label">タグ</span>
            <input className="field" value={draft.tags} onChange={(event) => setDraft({ ...draft, tags: event.target.value })} />
          </label>
          <label>
            <span className="label">チケットURL</span>
            <input className="field" value={draft.ticketUrl} onChange={(event) => setDraft({ ...draft, ticketUrl: event.target.value })} />
          </label>
          <label>
            <span className="label">フライヤー画像URL</span>
            <input className="field" value={draft.flyerUrl} onChange={(event) => setDraft({ ...draft, flyerUrl: event.target.value })} />
          </label>
          <label>
            <span className="label">出典URL（告知ポストなど）</span>
            <input className="field" value={draft.sourceUrl} onChange={(event) => setDraft({ ...draft, sourceUrl: event.target.value })} />
          </label>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="font-bold">関連商品（広告）</p>
              <button
                type="button"
                className="btn btn-line"
                onClick={() =>
                  setDraft({
                    ...draft,
                    items: [...draft.items, { title: "", url: "", imageUrl: "", priceLabel: "", merchant: "other" }],
                  })
                }
              >
                商品を追加
              </button>
            </div>
            {draft.items.map((item, index) => (
              <div key={index} className="space-y-2 rounded-2xl border border-white/10 p-3">
                <input className="field" placeholder="商品名" value={item.title} onChange={(event) => updateItem(index, { title: event.target.value })} />
                <input className="field" placeholder="リンク" value={item.url} onChange={(event) => updateItem(index, { url: event.target.value })} />
                <input className="field" placeholder="画像URL" value={item.imageUrl} onChange={(event) => updateItem(index, { imageUrl: event.target.value })} />
                <div className="grid grid-cols-[1fr_120px] gap-2">
                  <input className="field" placeholder="価格" value={item.priceLabel} onChange={(event) => updateItem(index, { priceLabel: event.target.value })} />
                  <select className="field" value={item.merchant} onChange={(event) => updateItem(index, { merchant: event.target.value === "amazon" ? "amazon" : "other" })}>
                    <option value="other">その他</option>
                    <option value="amazon">Amazon</option>
                  </select>
                </div>
                <button type="button" className="text-sm text-[#ffb4c8]" onClick={() => setDraft({ ...draft, items: draft.items.filter((_, i) => i !== index) })}>
                  この商品を外す
                </button>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <button className="btn btn-line flex-1" type="button" onClick={() => setDraft(null)}>
              閉じる
            </button>
            <button className="btn btn-solid flex-1" type="submit" disabled={pending}>
              保存
            </button>
          </div>
        </form>
      ) : null}

      <ul className="mt-4 space-y-3">
        {events.map((event) => (
          <li key={event.id} className="flex gap-3 rounded-[22px] border border-white/10 bg-[#14121c] p-3">
            {event.flyerUrl ? (
              <img src={event.flyerUrl} alt="" className="h-20 w-16 rounded-xl object-cover" />
            ) : (
              <div className="flex h-20 w-16 items-center justify-center rounded-xl bg-[#2a2038] text-center text-[10px] leading-tight">
                NO
                <br />
                FLYER
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{event.title}</p>
              <p className="text-sm text-[#d5d0e0]">
                {event.date} · {event.area}
              </p>
              <div className="mt-2 flex gap-2">
                <button type="button" className="btn btn-line h-10 min-h-10 px-3 text-sm" onClick={() => edit(event)}>
                  編集
                </button>
                {confirmId === event.id ? (
                  <button type="button" className="btn h-10 min-h-10 bg-[#ff4d88] px-3 text-sm text-[#1a0a12]" onClick={() => remove(event.id)} disabled={pending}>
                    本当に削除
                  </button>
                ) : (
                  <button type="button" className="btn btn-line h-10 min-h-10 px-3 text-sm" onClick={() => setConfirmId(event.id)}>
                    削除
                  </button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );

  function updateItem(index: number, patch: Partial<AffiliateDraft>) {
    if (!draft) return;
    setDraft({
      ...draft,
      items: draft.items.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    });
  }
}
