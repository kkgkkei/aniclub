import { eventSpan, placeLabel } from "./format";
import { hideOperatorInUrl } from "./hidden-handle";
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

function stamp(at: { date: string; time: string }) {
  return `${at.date.replaceAll("-", "")}T${at.time.replace(":", "")}00`;
}

function dateOnly(date: string) {
  return date.replaceAll("-", "");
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
    "PRODID:-//sohganizer//aniclubcal//JP",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:animeclubch_",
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
    const span = eventSpan(event.date, event.openTime, event.closeTime);
    const place = placeLabel(event.venue, event.area);
    const page = `${siteUrl}/events/${event.id}`;
    const description = [
      event.description,
      event.price,
      event.sourceUrl ? `出典: ${hideOperatorInUrl(event.sourceUrl)}` : "",
      event.djs.length ? `DJ: ${event.djs.join(" / ")}` : "",
      event.tags.length ? event.tags.join(" / ") : "",
      page,
    ]
      .filter(Boolean)
      .join("\n");
    lines.push(
      "BEGIN:VEVENT",
      `UID:${event.id}@aniclubcal`,
      `DTSTAMP:${dtstamp}`,
    );
    if (span.allDay) {
      lines.push(`DTSTART;VALUE=DATE:${dateOnly(span.startDate)}`, `DTEND;VALUE=DATE:${dateOnly(span.endDate)}`);
    } else {
      lines.push(`DTSTART;TZID=Asia/Tokyo:${stamp(span.start)}`);
      if (span.end) lines.push(`DTEND;TZID=Asia/Tokyo:${stamp(span.end)}`);
    }
    lines.push(
      `SUMMARY:${escapeText(event.title)}`,
      ...(place ? [`LOCATION:${escapeText(place)}`] : []),
      `DESCRIPTION:${escapeText(description)}`,
      `URL:${page}`,
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
