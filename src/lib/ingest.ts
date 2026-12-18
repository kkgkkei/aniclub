import { REGIONS, isRegion, type Region } from "./regions";
import { findVenue, isUnknownVenue, normalizeVenue } from "./venue";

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
    // Venue: tidy the given one; when missing or vague, recover it from the post text if the text names it.
    let venue = normalizeVenue(text(e.venue, 120));
    let area = text(e.area, 40);
    if (isUnknownVenue(venue) && post?.text) {
      const hit = findVenue([{ label: "post", text: post.text }]);
      if (hit) {
        venue = hit.venue;
        if (!area) area = hit.area;
      } else if (!venue) venue = "";
    }
    const sid = statusIdOf(sourceUrl);
    events.push({
      id: idRaw || (sid ? "x-" + sid : ""),
      title,
      date,
      openTime,
      closeTime,
      venue,
      area,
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

// ---- duplicate detection by date + similar title -------------------------------------------

const KANA_ROMAJI: Record<string, string> = {
  きゃ:"kya",きゅ:"kyu",きょ:"kyo",しゃ:"sha",しゅ:"shu",しょ:"sho",ちゃ:"cha",ちゅ:"chu",ちょ:"cho",にゃ:"nya",にゅ:"nyu",にょ:"nyo",
  ひゃ:"hya",ひゅ:"hyu",ひょ:"hyo",みゃ:"mya",みゅ:"myu",みょ:"myo",りゃ:"rya",りゅ:"ryu",りょ:"ryo",ぎゃ:"gya",ぎゅ:"gyu",ぎょ:"gyo",
  じゃ:"ja",じゅ:"ju",じょ:"jo",びゃ:"bya",びゅ:"byu",びょ:"byo",ぴゃ:"pya",ぴゅ:"pyu",ぴょ:"pyo",ふぁ:"fa",ふぃ:"fi",ふぇ:"fe",ふぉ:"fo",
  てぃ:"ti",でぃ:"di",とぅ:"tu",どぅ:"du",うぃ:"wi",うぇ:"we",うぉ:"wo",ゔぁ:"va",ゔぃ:"vi",ゔぇ:"ve",ゔぉ:"vo",しぇ:"she",じぇ:"je",ちぇ:"che",
  あ:"a",い:"i",う:"u",え:"e",お:"o",か:"ka",き:"ki",く:"ku",け:"ke",こ:"ko",さ:"sa",し:"shi",す:"su",せ:"se",そ:"so",
  た:"ta",ち:"chi",つ:"tsu",て:"te",と:"to",な:"na",に:"ni",ぬ:"nu",ね:"ne",の:"no",は:"ha",ひ:"hi",ふ:"fu",へ:"he",ほ:"ho",
  ま:"ma",み:"mi",む:"mu",め:"me",も:"mo",や:"ya",ゆ:"yu",よ:"yo",ら:"ra",り:"ri",る:"ru",れ:"re",ろ:"ro",わ:"wa",を:"o",ん:"n",
  が:"ga",ぎ:"gi",ぐ:"gu",げ:"ge",ご:"go",ざ:"za",じ:"ji",ず:"zu",ぜ:"ze",ぞ:"zo",だ:"da",ぢ:"ji",づ:"zu",で:"de",ど:"do",
  ば:"ba",び:"bi",ぶ:"bu",べ:"be",ぼ:"bo",ぱ:"pa",ぴ:"pi",ぷ:"pu",ぺ:"pe",ぽ:"po",ゔ:"vu",ぁ:"a",ぃ:"i",ぅ:"u",ぇ:"e",ぉ:"o",
};

function kanaToRomaji(text: string) {
  // katakana -> hiragana
  let h = "";
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    h += code >= 0x30a1 && code <= 0x30f6 && code !== 0x30fc ? String.fromCharCode(code - 0x60) : ch;
  }
  let out = "";
  for (let i = 0; i < h.length; i++) {
    const two = h.slice(i, i + 2);
    if (KANA_ROMAJI[two]) { out += KANA_ROMAJI[two]; i++; continue; }
    const one = h[i];
    if (one === "っ") {
      const next = KANA_ROMAJI[h.slice(i + 1, i + 3)] ?? KANA_ROMAJI[h[i + 1]] ?? "";
      out += next[0] ?? "";
      continue;
    }
    if (one === "ー") {
      const m = out.match(/[aeiou]$/);
      if (m) out += m[0];
      continue;
    }
    out += KANA_ROMAJI[one] ?? one;
  }
  return out;
}

/** Loose comparable form: romaji, letters only, long vowels collapsed, no spaces. */
export function looseTitle(title: string): string {
  let t = kanaToRomaji(title.normalize("NFKC").toLowerCase());
  // Keep kanji: dropping them made "アニクラ高取" collapse to "anikura" and match "アニクラLINK".
  t = t.replace(/[^a-z0-9\u3400-\u9fff\u3005]+/g, "");
  t = t.replace(/ou/g, "o").replace(/oo/g, "o").replace(/uu/g, "u").replace(/aa/g, "a").replace(/ee/g, "e").replace(/ii/g, "i");
  t = t.replace(/l/g, "r");
  return t;
}

function stripSuffixes(title: string): string {
  let t = title.normalize("NFKC").toLowerCase();
  t = t.replace(/(vol|v|part|lp|leap)\.?\s*\d+/g, " ");
  t = t.replace(/第\s*\d+\s*[回巻弾章]?/g, " ");
  t = t.replace(/\d+\s*周年/g, " ");
  t = t.replace(/[~〜～(（\[【].*?[~〜～)）\]】]/g, " ");
  return t;
}

/** Volume / edition numbers written in a title (vol.11, #3, 第5回 ...). */
function editionNumbers(title: string): string[] {
  const t = title.normalize("NFKC").toLowerCase();
  const out: string[] = [];
  for (const m of t.matchAll(/(?:vol|v|part|lp|leap)\.?\s*(\d+)|第\s*(\d+)|#\s*(\d+)/g)) out.push(String(Number(m[1] ?? m[2] ?? m[3])));
  return out;
}

function hasKana(s: string) {
  return /[\u3040-\u30ff]/.test(s);
}

function skeleton(s: string) {
  return s.replace(/[aeiou]/g, "").replace(/r/g, "");
}

function bigrams(s: string) {
  const set = new Map<string, number>();
  for (let i = 0; i < s.length - 1; i++) set.set(s.slice(i, i + 2), (set.get(s.slice(i, i + 2)) ?? 0) + 1);
  return set;
}

function dice(a: string, b: string) {
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;
  const A = bigrams(a), B = bigrams(b);
  let overlap = 0;
  for (const [k, n] of A) overlap += Math.min(n, B.get(k) ?? 0);
  return (2 * overlap) / (a.length - 1 + b.length - 1);
}

/** True when two titles on the same date probably name the same event. */
export function similarTitle(a: string, b: string): boolean {
  const ea = editionNumbers(a), eb = editionNumbers(b);
  if (ea.length && eb.length && ea.join(",") !== eb.join(",")) return false;
  const la = looseTitle(stripSuffixes(a));
  const lb = looseTitle(stripSuffixes(b));
  if (!la || !lb) return false;
  if (la === lb) return true;
  const [short, long] = la.length <= lb.length ? [la, lb] : [lb, la];
  // A bare generic name ("アニクラ", "ボカクラ") is contained in every event that starts with
  // that word, so by itself it is not evidence of the same event ("アニクラ" vs "アニクラLINK").
  const generic = new Set(["anikura", "bokakura", "buikura", "anisondj", "bokarodj", "djevent", "djparty", "djibento"]);
  if (
    short.length >= 4 &&
    !generic.has(short) &&
    long.includes(short) &&
    short.length / long.length >= 0.5
  ) return true;
  if (dice(la, lb) >= 0.75 && !generic.has(short)) return true;
  // Kana spelling vs. Latin spelling of the same name (パークビーツ / PARK BEATS): compare consonant skeletons.
  if (hasKana(a) !== hasKana(b)) {
    const sa = skeleton(la), sb = skeleton(lb);
    if (sa.length >= 4 && sa === sb && !generic.has(short)) return true;
  }
  return false;
}
