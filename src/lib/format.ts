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

export function formatTimeRange(open: string, close: string) {
  return close <= open ? `${open}–翌${close}` : `${open}–${close}`;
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

export function isOvernight(open: string, close: string) {
  return close <= open;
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
  const tags = [...input.tags.slice(0, 3).map((tag) => `#${tag}`), "#アニクラ"].join(" ");
  return [
    `【アニクラ】${input.title}`,
    `${m}/${d} ${formatTimeRange(input.openTime, input.closeTime)}｜${input.area} ${input.venue}`,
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
  const endDate = isOvernight(input.openTime, input.closeTime)
    ? addDays(input.date, 1)
    : input.date;
  const stamp = (date: string, time: string) =>
    `${date.replaceAll("-", "")}T${time.replace(":", "")}00`;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: input.title,
    dates: `${stamp(input.date, input.openTime)}/${stamp(endDate, input.closeTime)}`,
    ctz: "Asia/Tokyo",
    location: `${input.venue}（${input.area}）`,
    details: [input.description, input.price, input.djs.join(" / "), input.url]
      .filter(Boolean)
      .join("\n"),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
