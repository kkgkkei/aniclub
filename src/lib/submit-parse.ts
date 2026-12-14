import { statusIdOf } from "./ingest";
import { findVenue } from "./venue";

export type ParsedSubmission = {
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

export type FetchedPost = {
  id: string;
  url: string;
  text: string;
  authorName: string;
  authorHandle: string;
  createdAt: string;
  images: string[];
  links: string[];
};

const STATUS = /^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter|fxtwitter|vxtwitter)\.com\/(?:[A-Za-z0-9_]{1,15}|i(?:\/web)?)\/status(?:es)?\/(\d{5,25})/i;

/** Status id from a pasted X post URL (x.com / twitter.com, with or without query). */
export function parseStatusUrl(input: string): string {
  const m = STATUS.exec(input.trim());
  return m?.[1] ?? statusIdOf(input.trim());
}

type Synd = {
  __typename?: string;
  text?: string;
  created_at?: string;
  user?: { name?: string; screen_name?: string };
  mediaDetails?: { type?: string; media_url_https?: string }[];
  photos?: { url?: string }[];
  entities?: { urls?: { url?: string; expanded_url?: string }[] };
};

function decode(s: string) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

/** Free, unauthenticated read of a public post. Returns null when unavailable. */
export async function fetchPost(id: string): Promise<FetchedPost | null> {
  const canonical = "https://x.com/i/status/" + id;
  try {
    const res = await fetch("https://cdn.syndication.twimg.com/tweet-result?id=" + id + "&token=4", {
      headers: { "User-Agent": "Mozilla/5.0", Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (res.ok) {
      const d = (await res.json()) as Synd;
      if (d && d.text && d.__typename !== "TweetTombstone") {
        const links = (d.entities?.urls ?? []).map((u) => u.expanded_url ?? "").filter(Boolean);
        let text = decode(d.text);
        for (const u of d.entities?.urls ?? []) if (u.url && u.expanded_url) text = text.split(u.url).join(u.expanded_url);
        const images = (d.mediaDetails ?? [])
          .filter((m) => !m.type || m.type === "photo")
          .map((m) => m.media_url_https ?? "")
          .filter(Boolean);
        text = text.replace(/\s*https:\/\/(?:pic\.x|pic\.twitter)\.com\/\S+/g, "").trim();
        const handle = d.user?.screen_name ?? "";
        return {
          id,
          url: handle ? "https://x.com/" + handle + "/status/" + id : canonical,
          text,
          authorName: d.user?.name ?? "",
          authorHandle: handle,
          createdAt: d.created_at ?? "",
          images: images.length ? images : (d.photos ?? []).map((p) => p.url ?? "").filter(Boolean),
          links,
        };
      }
    }
  } catch {
    // fall through to oEmbed
  }
  try {
    const res = await fetch(
      "https://publish.twitter.com/oembed?omit_script=1&dnt=1&url=" + encodeURIComponent(canonical),
      { signal: AbortSignal.timeout(8000), redirect: "follow", cache: "no-store" },
    );
    if (res.ok) {
      const d = (await res.json()) as { html?: string; author_name?: string; author_url?: string };
      const p = /<p[^>]*>([\s\S]*?)<\/p>/.exec(d.html ?? "")?.[1] ?? "";
      const text = decode(p.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")).trim();
      if (text) {
        const handle = (d.author_url ?? "").split("/").pop() ?? "";
        return {
          id,
          url: handle ? "https://x.com/" + handle + "/status/" + id : canonical,
          text,
          authorName: d.author_name ?? "",
          authorHandle: handle,
          createdAt: "",
          images: [],
          links: [],
        };
      }
    }
  } catch {
    // unavailable
  }
  return null;
}

const z = (s: string) => s.normalize("NFKC");
const pad = (n: number) => String(n).padStart(2, "0");

function jstParts(iso: string) {
  const t = iso && !Number.isNaN(Date.parse(iso)) ? Date.parse(iso) : Date.now();
  const d = new Date(t + 9 * 3600 * 1000);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
}

function validYmd(y: number, m: number, d: number) {
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/** First date in the text. Year: stated, else the post year (next year when the date is well before the post). */
export function findDate(text: string, createdAt: string): string {
  const t = z(text);
  const post = jstParts(createdAt);
  const era = t.match(/令和\s*(\d{1,2})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/);
  if (era) {
    const y = 2018 + Number(era[1]);
    return validYmd(y, +era[2], +era[3]) ? y + "-" + pad(+era[2]) + "-" + pad(+era[3]) : "";
  }
  const full = t.match(/(20\d{2})\s*[./年-]\s*(\d{1,2})\s*[./月-]\s*(\d{1,2})/);
  if (full && validYmd(+full[1], +full[2], +full[3])) return full[1] + "-" + pad(+full[2]) + "-" + pad(+full[3]);
  let m = 0;
  let d = 0;
  for (const md of t.matchAll(/(?:^|[^\d./])(\d{1,2})\s*(?:\/|\.|月)\s*(\d{1,2})\s*日?(?![\d/])/gm)) {
    if (+md[1] >= 1 && +md[1] <= 12 && +md[2] >= 1 && +md[2] <= 31) {
      m = +md[1];
      d = +md[2];
      break;
    }
  }
  if (!m) return "";
  let y = post.y;
  const cand = Date.UTC(y, m - 1, d);
  const posted = Date.UTC(post.y, post.m - 1, post.d);
  if (cand < posted - 60 * 86400 * 1000) y += 1;
  return validYmd(y, m, d) ? y + "-" + pad(m) + "-" + pad(d) : "";
}

function hm(h: string, mi: string | undefined) {
  const H = +h;
  const M = mi ? +mi : 0;
  if (H > 29 || M > 59) return "";
  return pad(H) + ":" + pad(M);
}

/** OPEN/開場/START time and end time, or a 「19:00〜23:00」 range. */
export function findTimes(text: string): { openTime: string; closeTime: string } {
  const t = z(text).replace(/(\d{1,2})\s*時\s*(?:(\d{1,2})\s*分?)?/g, (_m, h: string, mi?: string) => h + ":" + (mi ?? "00"));
  const T = "(\\d{1,2}):(\\d{2})";
  const rm = new RegExp(T + "\\s*[〜~\\-–—]\\s*" + T).exec(t);
  let openTime = "";
  let closeTime = "";
  if (rm) {
    openTime = hm(rm[1], rm[2]);
    closeTime = hm(rm[3], rm[4]);
  } else {
    const om =
      new RegExp("(?:OPEN|Open|open|開場|開演|START|Start|start|開始)\\s*[:：]?\\s*" + T).exec(t) ??
      new RegExp(T + "\\s*(?:OPEN|開場|START|〜|~)").exec(t);
    if (om) openTime = hm(om[1], om[2]);
    const cm = new RegExp("(?:CLOSE|Close|close|終了|END)\\s*[:：]?\\s*" + T).exec(t);
    if (cm) closeTime = hm(cm[1], cm[2]);
  }
  return { openTime, closeTime };
}

const AREAS = ["秋葉原", "渋谷", "新宿", "池袋", "六本木", "代官山", "青山", "御徒町", "沼袋", "下北沢", "中野", "吉祥寺", "西荻窪", "立川", "川崎", "横浜", "甲府", "宇都宮", "なんば", "難波", "北堀江", "梅田", "心斎橋", "大阪", "京都", "神戸", "名古屋", "栄", "岐阜", "福岡", "札幌", "松山", "岩国", "沖縄", "浦添", "仙台", "広島"];

function areaOf(text: string, venue: string, hitArea: string) {
  for (const a of AREAS) if (venue.includes(a)) return a;
  if (hitArea) return hitArea;
  const t = z(text);
  for (const a of AREAS) if (t.includes(a)) return a;
  return "";
}

function findPrice(text: string): string {
  const lines = z(text)
    .split("\n")
    .map((l) => l.trim());
  const hits = lines.filter(
    (l) => (/[¥￥]\s*\d|\d[\d,]*\s*円|(?:DOOR|Door|door|入場料?|料金)\s*[:：]?\s*\d/.test(l)) && !/^\S*(?:割引|OFF)/i.test(l),
  );
  return hits.slice(0, 3).join(" / ").slice(0, 160);
}

function findDjs(text: string): string[] {
  const lines = text.split("\n").map((l) => l.trim());
  const out: string[] = [];
  let inBlock = false;
  const header = /(?:DJ|出演|GUEST|Guest|guest|メンバー|MEMBER|Member)/;
  for (const line of lines) {
    if (header.test(line) && line.length <= 24 && !/https?:/.test(line)) {
      inBlock = true;
      const rest = line.replace(/^.*?(?:DJ|出演者?|GUEST|MEMBER|メンバー)[^:：]*[:：]\s*/i, "").trim();
      if (rest && rest !== line) out.push(...rest.split(/[、,\/／・]/).map((s) => s.trim()));
      continue;
    }
    if (!inBlock) continue;
    if (!line) {
      inBlock = false;
      continue;
    }
    if (/https?:|^[#＃]|会場|場所|料金|入場|チケット|予約|VJ|FOOD|フード|注意/.test(line)) {
      inBlock = false;
      continue;
    }
    out.push(...line.replace(/^[-・●○▪︎▶︎\s]+/, "").split(/[、,\/／]/).map((s) => s.trim()));
    if (out.length >= 12) break;
  }
  return [...new Set(out.map((s) => s.replace(/^@/, "").trim()).filter((s) => s && s.length <= 30))].slice(0, 8);
}

const NOISE = /告知|ご案内|開催決定|拡散|再掲|情報解禁|重要|おしらせ|お知らせ|今週開催|本日開催|明日開催|次回予告|出演情報|解禁/;
const BRACKET_OK = (s: string) => s.replace(/[#＃]/g, "").trim().length >= 2 && s.length <= 80 && !NOISE.test(s);

function cleanTitle(s: string) {
  return s.replace(/[#＃]/g, "").replace(/\s+/g, " ").trim();
}

export function findTitle(text: string, authorName: string): string {
  const lines = text.split("\n").map((l) => l.replace(/^[\s　]+|[\s　]+$/g, ""));
  for (const line of lines) {
    for (const m of line.matchAll(/[『「]([^』」]{2,80})[』」]/g)) {
      if (BRACKET_OK(m[1].trim())) return cleanTitle(m[1]);
    }
  }
  // Hashtags that name the event, when the line is mostly that hashtag.
  for (const line of lines) {
    const tags = [...line.matchAll(/[#＃]([^\s#＃]+)/g)].map((m) => m[1]);
    if (tags.length && line.replace(/[#＃][^\s#＃]+/g, "").replace(/[\s　『』「」【】!！?？]/g, "").length <= 12 && !/アニクラ|ボカクラ|拡散/.test(tags[0])) {
      const tag = tags[0].replace(/[』」】].*$/, "");
      if (tag.length >= 2) return tag.slice(0, 80);
    }
  }
  for (const line of lines) {
    if (!line) continue;
    if (NOISE.test(line) && line.length <= 16) continue;
    if (/^[\p{S}\p{P}\s]+$/u.test(line)) continue;
    if (/https?:\/\//.test(line) && line.replace(/https?:\/\/\S+/g, "").trim() === "") continue;
    const t = line
      .replace(/^【[^】]*】\s*/, (x) => (NOISE.test(x) ? "" : x))
      .replace(/\s*https?:\/\/\S+/g, "")
      .trim();
    if (t && !/^(?:\d|🗓|⏰|📍|🏠|📅|🕖|🚪|🎫|💰|OPEN|START|PLACE|会場|場所)/i.test(z(t))) return cleanTitle(t).slice(0, 80);
  }
  return authorName ? authorName + " のイベント" : "";
}

export function parseSubmission(text: string, createdAt: string, authorName: string, links: string[] = []): ParsedSubmission {
  const { openTime, closeTime } = findTimes(text);
  const hit = findVenue([{ label: "post", text }]);
  const venue = hit?.venue ?? "";
  const tags = [...new Set([...text.matchAll(/[#＃]([^\s#＃]+)/g)].map((m) => z(m[1]).replace(/[』」】)）].*$/, "").slice(0, 16)).filter(Boolean))].slice(0, 8);
  const ticketUrl = links.find((u) => /twipla\.jp|tiget\.net|livepocket|eplus|peatix|passmarket|zaiko|neppatix|digvault/i.test(u)) ?? "";
  const description = text
    .split("\n")
    .filter((l) => !/https?:\/\//.test(l))
    .join("\n")
    .trim()
    .slice(0, 1000);
  return {
    title: findTitle(text, authorName),
    date: findDate(text, createdAt),
    openTime,
    closeTime,
    venue,
    venueEvidence: hit?.evidence ?? "",
    area: areaOf(text, venue, hit?.area ?? ""),
    price: findPrice(text),
    djs: findDjs(text),
    tags,
    ticketUrl,
    description,
  };
}
