import ical from "node-ical";

const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const res = await fetch(`${base}/calendar.ics`);
if (!res.ok) throw new Error(`ics status ${res.status}`);
const text = await res.text();

if (!text.startsWith("BEGIN:VCALENDAR\r\n")) throw new Error("missing VCALENDAR header or CRLF");
if (!text.includes("VERSION:2.0")) throw new Error("missing version");
if (!text.includes("PRODID:-//sohganizer//anikura calendar//JP")) throw new Error("missing prodid");
if (!text.includes("TZID:Asia/Tokyo")) throw new Error("missing timezone");
if (!text.trimEnd().endsWith("END:VCALENDAR")) throw new Error("missing calendar end");

for (const line of text.split("\r\n")) {
  if (Buffer.byteLength(line, "utf8") > 75) {
    throw new Error(`unfolded line exceeds 75 octets: ${line.slice(0, 48)}`);
  }
}

const parsed = ical.parseICS(text);
const events = Object.values(parsed).filter((item) => item.type === "VEVENT");
if (events.length < 6) throw new Error(`expected sample events, got ${events.length}`);

const sakura = events.find((event) => String(event.summary).includes("桜ノ回路"));
if (!sakura?.start || !sakura.end) throw new Error("桜ノ回路 missing start/end");

const jst = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const startParts = Object.fromEntries(jst.formatToParts(sakura.start).map((part) => [part.type, part.value]));
const endParts = Object.fromEntries(jst.formatToParts(sakura.end).map((part) => [part.type, part.value]));
if (`${startParts.year}-${startParts.month}-${startParts.day}` !== "2026-12-18" || startParts.hour !== "18" || startParts.minute !== "00") {
  throw new Error(`sakura start was ${jst.format(sakura.start)}`);
}
if (endParts.hour !== "22" || endParts.minute !== "30") {
  throw new Error(`sakura end was ${jst.format(sakura.end)}`);
}

const overnight = events.find((event) => String(event.summary).includes("真夜中の五線紙"));
if (!overnight?.start || !overnight.end) throw new Error("overnight event missing");
if (overnight.end.getTime() - overnight.start.getTime() !== 6 * 60 * 60 * 1000) {
  throw new Error("overnight duration should be 6 hours");
}

const page = await fetch(`${base}/events/sample-sakura`);
const html = await page.text();
if (!html.includes("calendar.google.com/calendar/render")) throw new Error("event page missing Google Calendar link");
if (!html.includes("ctz=Asia")) throw new Error("Google Calendar link missing Tokyo timezone");
if (!html.includes("広告")) throw new Error("event page missing 広告 label");

console.log(`ics ok (${events.length} events)`);
