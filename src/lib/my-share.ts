import twitterText from "twitter-text";

/** ASCII letters -> Unicode Mathematical Sans-Serif Bold (shown bold on X). */
function toBoldSans(text: string) {
  return Array.from(text, (ch) => {
    const c = ch.charCodeAt(0);
    if (c >= 65 && c <= 90) return String.fromCodePoint(0x1d5d4 + c - 65);
    if (c >= 97 && c <= 122) return String.fromCodePoint(0x1d5ee + c - 97);
    return ch;
  }).join("");
}

export const MY_SHARE_HEADER = toBoldSans("My scheduled events list") + "👾";
export const MY_SHARE_URL = "https://aniclub.vercel.app";
const LIMIT = 280;

/** X weighted length via the official twitter-text library (CJK 2, non-BMP bold letters 2, emoji 2, URLs 23). */
export function xWeightedLength(text: string) {
  return twitterText.parseTweet(text).weightedLength;
}

export type MyShareEvent = { title: string; date: string; venue: string; tags?: string[] };

/** Two lines per event: "📅m/d title" and, if a venue is listed, "📍venue" (📍 instead of @ so X doesn't make mentions). */
function eventLines(event: MyShareEvent, title = event.title.trim()) {
  const [, m, d] = event.date.split("-").map(Number);
  const venue = event.venue.trim();
  return [`📅${m}/${d} ${title}`, ...(venue ? [`📍${venue}`] : [])];
}

/** Tags of the included events, deduped, in order of appearance, then #アニクラちゃん (never duplicated). */
function eventTags(events: MyShareEvent[]) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const event of events) {
    for (const raw of event.tags ?? []) {
      const tag = raw.replace(/^[#＃]/, "").replace(/\s+/g, "").trim();
      if (!tag || tag === "アニクラちゃん" || seen.has(tag)) continue;
      seen.add(tag);
      out.push(tag);
    }
  }
  return out;
}

function compose(lines: string[], omitted: number, tags: string[]) {
  return [
    MY_SHARE_HEADER,
    "",
    ...lines,
    ...(omitted > 0 ? [`…ほか${omitted}件`] : []),
    [...tags.map((tag) => `#${tag}`), "#アニクラちゃん"].join(" "),
    "",
    MY_SHARE_URL,
  ].join("\n");
}

/** Best text for the given lines: drop event tags from the end until it fits. */
function withTagsTrimmed(lines: string[], omitted: number, tags: string[]) {
  for (let keep = tags.length; keep >= 0; keep--) {
    const text = compose(lines, omitted, tags.slice(0, keep));
    if (xWeightedLength(text) <= LIMIT) return text;
  }
  return null;
}

/**
 * "My scheduled events list" post text for upcoming JOIN events (already sorted by date/time).
 * Fits X's 280 weighted chars: first drops event tags from the end, then trailing events ("…ほかN件"),
 * and finally shortens a single overly long title with "…".
 */
export function myListShareText(events: MyShareEvent[]) {
  if (!events.length) return "";
  for (let count = events.length; count >= 1; count--) {
    const included = events.slice(0, count);
    const text = withTagsTrimmed(included.flatMap((e) => eventLines(e)), events.length - count, eventTags(included));
    if (text) return text;
  }
  // Even the first event alone (no event tags) is too long: shorten its title.
  const first = events[0];
  const omitted = events.length - 1;
  const chars = Array.from(first.title.trim());
  for (let keep = chars.length - 1; keep >= 0; keep--) {
    const title = keep ? chars.slice(0, keep).join("").trimEnd() + "…" : "…";
    const text = compose(eventLines(first, title), omitted, []);
    if (xWeightedLength(text) <= LIMIT) return text;
  }
  return compose(eventLines(first, "…"), omitted, []);
}

export const MY_SHARE_MAX_FLYERS = 20;
const FLYER_TIMEOUT_MS = 8000;

const flyerCache = new Map<string, Promise<File | null>>();

async function fetchFlyer(url: string, index: number): Promise<File | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FLYER_TIMEOUT_MS);
  try {
    // Same approach as the event page share: direct CORS fetch (local /flyers and pbs.twimg.com both allow it).
    const res = await fetch(url, { mode: "cors", signal: controller.signal });
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob.type.startsWith("image/")) return null;
    const ext = blob.type.includes("png") ? "png" : blob.type.includes("webp") ? "webp" : blob.type.includes("gif") ? "gif" : "jpg";
    return new File([blob], `flyer-${String(index + 1).padStart(2, "0")}.${ext}`, { type: blob.type });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function cachedFlyer(url: string, index: number) {
  const key = index + " " + url;
  let p = flyerCache.get(key);
  if (!p) {
    p = fetchFlyer(url, index).then((file) => {
      if (!file) flyerCache.delete(key); // retry next time
      return file;
    });
    flyerCache.set(key, p);
  }
  return p;
}

/** Flyer URLs of upcoming JOIN events (date order), skipping events without a flyer, max 20. */
export function myShareFlyerUrls(events: { flyerUrl: string }[], withBase: (path: string) => string = (p) => p) {
  return events
    .map((event) => event.flyerUrl.trim())
    .filter(Boolean)
    .slice(0, MY_SHARE_MAX_FLYERS)
    .map((url) => withBase(url));
}

/** Prefetch flyers so the share sheet can open right after the tap (keeps the user gesture on iOS). */
export function prefetchMyShareFlyers(urls: string[]) {
  urls.forEach((url, index) => void cachedFlyer(url, index));
}

/** Load flyer files in parallel (cached), keeping date order and dropping failed ones. */
export async function loadMyShareFlyers(urls: string[]): Promise<File[]> {
  const files = await Promise.all(urls.slice(0, MY_SHARE_MAX_FLYERS).map((url, index) => cachedFlyer(url, index)));
  return files.filter((file): file is File => file !== null);
}
