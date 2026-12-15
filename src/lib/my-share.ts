export const MY_SHARE_HEADER = "My scheduled events list👾";
export const MY_SHARE_URL = "https://aniclub.vercel.app";
const LIMIT = 280;

/** X (twitter-text v3) weighted length: URLs count 23, code points in the "light" ranges 1, others 2. */
export function xWeightedLength(text: string) {
  const urls = text.match(/https?:\/\/[^\s]+/g) ?? [];
  const rest = text.replace(/https?:\/\/[^\s]+/g, "");
  let weight = urls.length * 23;
  for (const ch of rest) {
    const cp = ch.codePointAt(0)!;
    const light =
      cp <= 4351 || (cp >= 8192 && cp <= 8205) || (cp >= 8208 && cp <= 8223) || (cp >= 8242 && cp <= 8247);
    weight += light ? 1 : 2;
  }
  return weight;
}

export type MyShareEvent = { title: string; date: string; venue: string; tags?: string[] };

function eventLine(event: MyShareEvent, title = event.title.trim()) {
  const [, m, d] = event.date.split("-").map(Number);
  const venue = event.venue.trim();
  return `📅${m}/${d} ${title}` + (venue ? ` @${venue}` : "");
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
    const text = withTagsTrimmed(included.map((e) => eventLine(e)), events.length - count, eventTags(included));
    if (text) return text;
  }
  // Even the first event alone (no event tags) is too long: shorten its title.
  const first = events[0];
  const omitted = events.length - 1;
  const chars = Array.from(first.title.trim());
  for (let keep = chars.length - 1; keep >= 0; keep--) {
    const title = keep ? chars.slice(0, keep).join("").trimEnd() + "…" : "…";
    const text = compose([eventLine(first, title)], omitted, []);
    if (xWeightedLength(text) <= LIMIT) return text;
  }
  return compose([eventLine(first, "…")], omitted, []);
}
