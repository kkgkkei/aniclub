const WEEK = ["日", "月", "火", "水", "木", "金", "土"] as const;

export function weekdayIndex(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function todayJst(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function formatMonthTitle(year: number, month: number) {
  return `${year}年${month}月`;
}

export function formatDayHeading(iso: string) {
  const [, m, d] = iso.split("-").map(Number);
  return `${m}月${d}日（${WEEK[weekdayIndex(iso)]}）`;
}

/** Club times may run past midnight as 24:00–29:59 (e.g. 28:20 = 4:20 the next morning). */
export function formatTimeRange(open: string, close: string) {
  if (!open && !close) return "時間未掲載";
  if (!close) return `${open}〜`;
  if (!open) return `〜${close}`;
  if (Number(close.slice(0, 2)) < 24 && close <= open) return `${open}–翌${close}`;
  return `${open}–${close}`;
}

/** Turns "28:20" on a date into the real calendar date and a 00:00–23:59 clock time. */
export function resolveClock(date: string, time: string) {
  const hours = Number(time.slice(0, 2));
  if (hours >= 24) {
    return { date: addDays(date, Math.floor(hours / 24)), time: `${String(hours % 24).padStart(2, "0")}:${time.slice(3, 5)}` };
  }
  return { date, time };
}

/** Start and end of an event in JST. No start time means all-day; no end time means no end. */
export function eventSpan(date: string, open: string, close: string) {
  if (!open) return { allDay: true as const, startDate: date, endDate: addDays(date, 1) };
  const start = resolveClock(date, open);
  let end: { date: string; time: string } | null = null;
  if (close) {
    end = resolveClock(date, close);
    if (Number(close.slice(0, 2)) < 24 && close <= open) end = { date: addDays(date, 1), time: close };
  }
  return { allDay: false as const, start, end };
}

/** Current JST clock "HH:MM". */
export function nowTimeJst(now = new Date()) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tokyo",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(now);
}

/**
 * Whether an event is over (JST). Events on an earlier date are past.
 * Today's events end at their end time when one is listed (overnight end times such as 29:00 count);
 * without an end time an event stays current until the day is over.
 */
export function eventEnded(
  event: { date: string; openTime: string; closeTime: string },
  today = todayJst(),
  nowTime = nowTimeJst(),
) {
  if (event.date > today) return false;
  if (event.closeTime) {
    const span = eventSpan(event.date, event.openTime, event.closeTime);
    if (!span.allDay && span.end) {
      return span.end.date < today || (span.end.date === today && span.end.time <= nowTime);
    }
  }
  return event.date < today;
}

export function placeLabel(venue: string, area: string) {
  if (venue && area && !venue.includes(area)) return `${venue}（${area}）`;
  return venue || area;
}

export function addDays(iso: string, days: number) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${dt.getUTCFullYear()}-${mm}-${dd}`;
}

export function addMonths(year: number, month: number, delta: number) {
  const dt = new Date(Date.UTC(year, month - 1 + delta, 1));
  return { year: dt.getUTCFullYear(), month: dt.getUTCMonth() + 1 };
}

export function monthKey(year: number, month: number) {
  return `${year}-${String(month).padStart(2, "0")}`;
}

export function parseMonth(value: string | undefined, fallbackIso: string) {
  if (value && /^\d{4}-\d{2}$/.test(value)) {
    const [y, m] = value.split("-").map(Number);
    if (m >= 1 && m <= 12 && y >= 2000 && y <= 2100) return { year: y, month: m };
  }
  const [y, m] = fallbackIso.split("-").map(Number);
  return { year: y, month: m };
}

export function monthMatrix(year: number, month: number) {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const startPad = first.getUTCDay();
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: (string | null)[] = [];
  for (let i = 0; i < startPad; i++) cells.push(null);
  for (let d = 1; d <= days; d++) {
    cells.push(
      `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
    );
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export function posterPalette(seed: string) {
  const palettes = [
    ["#ff4d88", "#241018", "#6ff6ea"],
    ["#9b7bff", "#140e24", "#ff4d88"],
    ["#ffb25b", "#1c120c", "#ff4d88"],
    ["#6ff6ea", "#071416", "#7aa2ff"],
    ["#ff7eb6", "#1a0c18", "#ffe14a"],
  ];
  let hash = 0;
  for (const ch of seed) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return palettes[hash % palettes.length];
}

export function xProfileUrl(handle: string) {
  const name = handle.replace(/^@/, "");
  return `https://x.com/${encodeURIComponent(name)}`;
}

export function shareText(input: {
  title: string;
  date: string;
  openTime: string;
  closeTime: string;
  area: string;
  venue: string;
  tags: string[];
  url: string;
}) {
  const [, m, d] = input.date.split("-").map(Number);
  const eventTags = input.tags
    .slice(0, 3)
    .map((tag) => tag.replace(/^[#＃]/, "").trim())
    .filter((tag) => tag && tag !== "アニクラ" && tag !== "アニクラちゃん");
  const tags = [...eventTags.map((tag) => `#${tag}`), "#アニクラちゃん"].join(" ");
  const place = placeLabel(input.venue, input.area);
  const when = input.openTime ? ` ${formatTimeRange(input.openTime, input.closeTime)}` : "";
  return [
    `【animeclubch_】`,
    `🎧 ${input.title}`,
    `📅 ${m}/${d}${when}`,
    ...(place ? [`📍 ${place}`] : []),
    tags,
    input.url,
  ].join("\n");
}

export function googleCalendarUrl(input: {
  title: string;
  date: string;
  openTime: string;
  closeTime: string;
  venue: string;
  area: string;
  description: string;
  price: string;
  djs: string[];
  url: string;
}) {
  const span = eventSpan(input.date, input.openTime, input.closeTime);
  const compact = (date: string) => date.replaceAll("-", "");
  const stamp = (at: { date: string; time: string }) => `${compact(at.date)}T${at.time.replace(":", "")}00`;
  const dates = span.allDay
    ? `${compact(span.startDate)}/${compact(span.endDate)}`
    : `${stamp(span.start)}/${stamp(span.end ?? span.start)}`;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: input.title,
    dates,
    ctz: "Asia/Tokyo",
    location: placeLabel(input.venue, input.area),
    details: [input.description, input.price, input.djs.join(" / "), input.url]
      .filter(Boolean)
      .join("\n"),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
