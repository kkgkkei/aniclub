import { addDays, isOvernight } from "./format";
import type { EventRecord } from "./types";

function escapeText(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\n|\r/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function fold(line: string) {
  const bytes = Buffer.from(line, "utf8");
  if (bytes.length <= 75) return line;
  let result = "";
  let start = 0;
  let limit = 75;
  while (start < bytes.length) {
    let end = Math.min(start + limit, bytes.length);
    while (end > start && (bytes[end] & 0xc0) === 0x80) end -= 1;
    if (end === start) end = Math.min(start + limit, bytes.length);
    const chunk = bytes.subarray(start, end).toString("utf8");
    result += start === 0 ? chunk : `\r\n ${chunk}`;
    start = end;
    limit = 74;
  }
  return result;
}

function stamp(date: string, time: string) {
  return `${date.replaceAll("-", "")}T${time.replace(":", "")}00`;
}

function utcStamp(date = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

export function buildIcs(events: EventRecord[], siteUrl: string) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//sohganizer//anikura calendar//JP",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:アニクラ暦",
    "X-WR-TIMEZONE:Asia/Tokyo",
    "BEGIN:VTIMEZONE",
    "TZID:Asia/Tokyo",
    "BEGIN:STANDARD",
    "DTSTART:19700101T000000",
    "TZOFFSETFROM:+0900",
    "TZOFFSETTO:+0900",
    "TZNAME:JST",
    "END:STANDARD",
    "END:VTIMEZONE",
  ];

  const dtstamp = utcStamp();
  for (const event of events) {
    const endDate = isOvernight(event.openTime, event.closeTime)
      ? addDays(event.date, 1)
      : event.date;
    const page = `${siteUrl}/events/${event.id}`;
    const description = [
      event.description,
      event.price,
      event.djs.length ? `DJ: ${event.djs.join(" / ")}` : "",
      event.tags.length ? event.tags.join(" / ") : "",
      page,
    ]
      .filter(Boolean)
      .join("\n");
    lines.push(
      "BEGIN:VEVENT",
      `UID:${event.id}@anikura.calendar`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;TZID=Asia/Tokyo:${stamp(event.date, event.openTime)}`,
      `DTEND;TZID=Asia/Tokyo:${stamp(endDate, event.closeTime)}`,
      `SUMMARY:${escapeText(event.title)}`,
      `LOCATION:${escapeText(`${event.venue}（${event.area}）`)}`,
      `DESCRIPTION:${escapeText(description)}`,
      `URL:${page}`,
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
