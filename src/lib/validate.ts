import type { AffiliateDraft, EventDraft, RsvpStatus, Settings } from "./types";

export function isSafeUrl(value: string) {
  if (!value) return true;
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function cleanLine(value: string, max: number) {
  return value.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max);
}

export function parseList(value: string, maxItems: number, maxLen: number) {
  const parts = value
    .split(/[,、]/)
    .map((part) => cleanLine(part, maxLen))
    .filter(Boolean);
  return [...new Set(parts)].slice(0, maxItems);
}

export type FieldError = { error: string };

export function parseEventDraft(input: unknown): EventDraft | FieldError {
  if (!input || typeof input !== "object") return { error: "入力を確認してください。" };
  const body = input as Record<string, unknown>;
  const title = cleanLine(String(body.title ?? ""), 80);
  const description = cleanLine(String(body.description ?? ""), 1000);
  const date = String(body.date ?? "");
  const openTime = String(body.openTime ?? "");
  const closeTime = String(body.closeTime ?? "");
  const venue = cleanLine(String(body.venue ?? ""), 80);
  const area = cleanLine(String(body.area ?? ""), 20);
  const price = cleanLine(String(body.price ?? ""), 80);
  const ticketUrl = cleanLine(String(body.ticketUrl ?? ""), 400);
  const flyerUrl = cleanLine(String(body.flyerUrl ?? ""), 400);
  const sourceUrl = cleanLine(String(body.sourceUrl ?? ""), 400);
  const djs = Array.isArray(body.djs)
    ? body.djs.map((dj) => cleanLine(String(dj), 30)).filter(Boolean).slice(0, 8)
    : parseList(String(body.djs ?? ""), 8, 30);
  const tags = Array.isArray(body.tags)
    ? body.tags.map((tag) => cleanLine(String(tag), 16)).filter(Boolean).slice(0, 8)
    : parseList(String(body.tags ?? ""), 8, 16);

  if (!title) return { error: "イベント名を入力してください。" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) {
    return { error: "日付の形式が正しくありません。" };
  }
  // Times may be blank (not announced). 24:00–29:59 means after midnight.
  const timePattern = /^(([01]\d|2\d):[0-5]\d)?$/;
  if (!timePattern.test(openTime) || !timePattern.test(closeTime)) {
    return { error: "開場・終了時刻は HH:MM（24:00〜29:59も可）か、空欄にしてください。" };
  }
  if (!isSafeUrl(ticketUrl) || !isSafeUrl(flyerUrl) || !isSafeUrl(sourceUrl)) {
    return { error: "リンクは http(s) か、サイト内のパスだけ使えます。" };
  }

  const rawItems = Array.isArray(body.items) ? body.items.slice(0, 8) : [];
  const items: AffiliateDraft[] = [];
  for (const raw of rawItems) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Record<string, unknown>;
    const itemTitle = cleanLine(String(item.title ?? ""), 80);
    const url = cleanLine(String(item.url ?? ""), 400);
    const imageUrl = cleanLine(String(item.imageUrl ?? ""), 400);
    const priceLabel = cleanLine(String(item.priceLabel ?? ""), 40);
    const merchant = item.merchant === "amazon" ? "amazon" : "other";
    if (!itemTitle && !url) continue;
    if (!itemTitle || !url) return { error: "関連商品は名前とリンクの両方が必要です。" };
    if (!isSafeUrl(url) || !isSafeUrl(imageUrl)) {
      return { error: "商品リンクの形式が正しくありません。" };
    }
    items.push({ title: itemTitle, url, imageUrl, priceLabel, merchant });
  }

  return {
    title,
    description,
    date,
    openTime,
    closeTime,
    venue,
    area,
    price,
    djs,
    tags,
    ticketUrl,
    flyerUrl,
    sourceUrl,
    items,
  };
}

export function isFieldError(value: EventDraft | FieldError): value is FieldError {
  return "error" in value && !("title" in value);
}

export function parseNickname(value: unknown): { nickname: string } | { error: string } {
  const nickname = cleanLine(String(value ?? ""), 24);
  if (!nickname) return { error: "ニックネームを入力してください。" };
  if (!/[\p{L}\p{N}]/u.test(nickname)) {
    return { error: "ニックネームに文字を含めてください。" };
  }
  return { nickname };
}

export function parseHandle(value: unknown): { xHandle: string } | { error: string } {
  const handle = cleanLine(String(value ?? ""), 16).replace(/^@/, "");
  if (!handle) return { xHandle: "" };
  if (!/^[A-Za-z0-9_]{1,15}$/.test(handle)) {
    return { error: "XのIDは半角英数字とアンダースコア15文字までです。" };
  }
  return { xHandle: handle };
}

export function parseStatus(value: unknown): RsvpStatus | null {
  return value === "going" || value === "interested" ? value : null;
}

export function parseToken(value: unknown) {
  const token = String(value ?? "");
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)
    ? token
    : null;
}

export function parseSettings(input: unknown): Settings | { error: string } {
  if (!input || typeof input !== "object") return { error: "入力を確認してください。" };
  const body = input as Record<string, unknown>;
  const amazonTag = cleanLine(String(body.amazonTag ?? ""), 40);
  if (amazonTag && !/^[A-Za-z0-9_-]{1,40}$/.test(amazonTag)) {
    return { error: "AmazonのトラッキングIDの形式を確認してください。" };
  }
  const clip = (value: unknown, max: number) => String(value ?? "").slice(0, max);
  return {
    amazonTag,
    a8Html: clip(body.a8Html, 8000),
    moshimoHtml: clip(body.moshimoHtml, 8000),
    bannerTitle: cleanLine(String(body.bannerTitle ?? ""), 80),
    bannerBody: cleanLine(String(body.bannerBody ?? ""), 200),
    bannerUrl: cleanLine(String(body.bannerUrl ?? ""), 400),
    bannerImage: cleanLine(String(body.bannerImage ?? ""), 400),
  };
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim().slice(0, 80) || "local";
  return request.headers.get("x-real-ip")?.slice(0, 80) || "local";
}
