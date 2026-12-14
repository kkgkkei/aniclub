import { REGIONS, isRegion, type Region } from "./regions";

/** One event as accepted by `npm run ingest`. See docs/ingest.md. */
export type IngestPost = {
  text: string;
  authorName: string;
  authorHandle: string;
  authorAvatar: string;
  createdAt: string;
  images: string[];
};

export type IngestEvent = {
  id: string;
  title: string;
  date: string;
  openTime: string;
  closeTime: string;
  venue: string;
  area: string;
  region: Region | "";
  price: string;
  description: string;
  djs: string[];
  tags: string[];
  ticketUrl: string;
  sourceUrl: string;
  flyerUrl: string;
  post: IngestPost | null;
};

const TIME = /^([01]?\d|2\d):[0-5]\d$/;
const STATUS = /^https:\/\/(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d{5,25})(?:[/?#].*)?$/;

export function statusIdOf(url: string) {
  return STATUS.exec(url)?.[2] ?? "";
}

/** Canonical form used to dedupe by source post. */
export function canonicalSource(url: string) {
  const match = STATUS.exec(url);
  return match ? "https://x.com/" + match[1].toLowerCase() + "/status/" + match[2] : url.trim();
}

/** Canonical form used to dedupe by title + date. */
export function titleKey(title: string, date: string) {
  return date + "|" + title.normalize("NFKC").toLowerCase().replace(/[\s・･·\-_~〜～!！?？「」『』()（）\[\]【】]/g, "");
}

function text(value: unknown, max: number) {
  return typeof value === "string" ? value.replace(/\r\n/g, "\n").trim().slice(0, max) : "";
}

function list(value: unknown, max = 60) {
  return Array.isArray(value)
    ? value.map((item) => text(item, 80)).filter(Boolean).slice(0, max)
    : [];
}

function imageUrl(value: unknown) {
  const url = text(value, 500);
  return /^https:\/\//.test(url) || /^\/[^/]/.test(url) ? url : "";
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** Validates and normalizes the ingest file. Returns every problem found, never throws. */
export function parseIngest(input: unknown): { events: IngestEvent[]; errors: string[] } {
  const errors: string[] = [];
  const raw = Array.isArray(input)
    ? input
    : input && typeof input === "object" && Array.isArray((input as { events?: unknown }).events)
      ? (input as { events: unknown[] }).events
      : null;
  if (!raw) return { events: [], errors: ["JSON は配列（または { \"events\": [...] }）にしてください。"] };
  const events: IngestEvent[] = [];
  raw.forEach((item, index) => {
    const label = "#" + (index + 1);
    if (!item || typeof item !== "object") {
      errors.push(label + ": オブジェクトではありません");
      return;
    }
    const e = item as Record<string, unknown>;
    const title = text(e.title, 120);
    const date = text(e.date, 10);
    const name = label + (title ? " " + title : "");
    if (!title) errors.push(name + ": title がありません");
    if (!validDate(date)) errors.push(name + ": date は YYYY-MM-DD で指定してください");
    const openTime = text(e.start ?? e.openTime, 5);
    const closeTime = text(e.end ?? e.closeTime, 5);
    for (const [field, value] of [["start", openTime], ["end", closeTime]] as const) {
      if (value && !TIME.test(value)) errors.push(name + ": " + field + " は HH:MM（24:00〜29:59 可）で指定してください");
    }
    const regionRaw = text(e.region, 10);
    if (regionRaw && !isRegion(regionRaw)) {
      errors.push(name + ": region は " + REGIONS.join("・") + " のいずれかにしてください");
    }
    const sourceUrl = text(e.sourceUrl, 300);
    if (sourceUrl && !STATUS.test(sourceUrl)) errors.push(name + ": sourceUrl は x.com の投稿URL（…/status/<id>）にしてください");
    const flyerRaw = text(e.flyerUrl, 500);
    const flyerUrl = imageUrl(flyerRaw);
    if (flyerRaw && !flyerUrl) errors.push(name + ": flyerUrl は https:// か / で始めてください");
    let post: IngestPost | null = null;
    if (e.post && typeof e.post === "object") {
      const p = e.post as Record<string, unknown>;
      const postText = text(p.text, 25000);
      if (postText) {
        post = {
          text: postText,
          authorName: text(p.authorName, 80),
          authorHandle: text(p.authorHandle, 20).replace(/^@/, ""),
          authorAvatar: imageUrl(p.authorAvatar),
          createdAt: text(p.createdAt, 40),
          images: (Array.isArray(p.images) ? p.images : []).map(imageUrl).filter(Boolean).slice(0, 4),
        };
        if (post.authorHandle && !/^[A-Za-z0-9_]{1,15}$/.test(post.authorHandle)) {
          errors.push(name + ": post.authorHandle の形式が不正です");
        }
        if (post.createdAt && Number.isNaN(Date.parse(post.createdAt))) {
          errors.push(name + ": post.createdAt は ISO 8601 で指定してください");
        }
      }
    }
    const idRaw = text(e.id ?? e.slug, 80);
    if (idRaw && !/^[A-Za-z0-9_-]{1,80}$/.test(idRaw)) errors.push(name + ": id/slug は英数字・_・- のみです");
    const sid = statusIdOf(sourceUrl);
    events.push({
      id: idRaw || (sid ? "x-" + sid : ""),
      title,
      date,
      openTime,
      closeTime,
      venue: text(e.venue, 120),
      area: text(e.area, 40),
      region: isRegion(regionRaw) ? regionRaw : "",
      price: text(e.price, 160),
      description: text(e.description, 800),
      djs: list(e.djs),
      tags: list(e.tags, 12),
      ticketUrl: text(e.ticketUrl, 300),
      sourceUrl,
      flyerUrl,
      post,
    });
  });
  return { events, errors };
}
