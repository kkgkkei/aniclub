import ical from "node-ical";

const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const res = await fetch(`${base}/calendar.ics`);
if (!res.ok) throw new Error(`ics status ${res.status}`);
const text = await res.text();

if (!text.startsWith("BEGIN:VCALENDAR\r\n")) throw new Error("missing VCALENDAR header or CRLF");
if (!text.includes("VERSION:2.0")) throw new Error("missing version");
if (!text.includes("PRODID:-//sohganizer//aniclubcal//JP")) throw new Error("missing prodid");
if (!text.includes("TZID:Asia/Tokyo")) throw new Error("missing timezone");
if (!text.trimEnd().endsWith("END:VCALENDAR")) throw new Error("missing calendar end");

for (const line of text.split("\r\n")) {
  if (Buffer.byteLength(line, "utf8") > 75) {
    throw new Error(`unfolded line exceeds 75 octets: ${line.slice(0, 48)}`);
  }
}

const parsed = ical.parseICS(text);
const events = Object.values(parsed).filter((item) => item.type === "VEVENT");
if (events.length < 15) throw new Error(`expected 15+ real events, got ${events.length}`);

const sakura = events.find((event) => String(event.summary).includes("平日のアニトト"));
if (!sakura?.start || !sakura.end) throw new Error("平日のアニトト missing start/end");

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
if (`${startParts.year}-${startParts.month}-${startParts.day}` !== "2026-12-30" || startParts.hour !== "15" || startParts.minute !== "00") {
  throw new Error(`sakura start was ${jst.format(sakura.start)}`);
}
if (endParts.hour !== "22" || endParts.minute !== "00") {
  throw new Error(`sakura end was ${jst.format(sakura.end)}`);
}

// おしばに runs 22:30-28:20 (= 4:20 the next morning).
const overnight = events.find((event) => String(event.summary).includes("おしばに"));
if (!overnight?.start || !overnight.end) throw new Error("overnight event missing");
if (overnight.end.getTime() - overnight.start.getTime() !== (5 * 60 + 50) * 60 * 1000) {
  throw new Error("overnight duration should be 5h50m");
}

const page = await fetch(`${base}/events/x-2132497180132819258`);
const html = await page.text();
if (!html.includes("calendar.google.com/calendar/render")) throw new Error("event page missing Google Calendar link");
if (!html.includes("ctz=Asia")) throw new Error("Google Calendar link missing Tokyo timezone");
if (!html.includes("広告")) throw new Error("event page missing 広告 label");
if (!html.includes("出典")) throw new Error("event page missing 出典 link");
if (!html.includes("animeclubch_")) throw new Error("event page missing animeclubch_ title");

console.log(`ics ok (${events.length} events)`);
