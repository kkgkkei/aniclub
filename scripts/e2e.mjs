import { readFileSync } from "node:fs";

function loadEnv() {
  const text = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
  for (const line of text.split("\n")) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match && process.env[match[1]] == null) process.env[match[1]] = match[2];
  }
}

loadEnv();

const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const origin = new URL(base).origin;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function json(path, options = {}) {
  const res = await fetch(`${base}${path}`, {
    ...options,
    headers: {
      origin,
      ...(options.body ? { "content-type": "application/json" } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

const login = await json("/api/admin/login", {
  method: "POST",
  body: JSON.stringify({ password: process.env.ADMIN_PASSWORD }),
});
assert(login.res.ok, `login failed ${login.res.status} ${JSON.stringify(login.data)}`);
const cookie = login.res.headers.getSetCookie?.().map((item) => item.split(";")[0]).join("; ");
assert(cookie?.includes("anikura_admin="), "admin cookie missing");

const created = await json("/api/admin/events", {
  method: "POST",
  headers: { cookie },
  body: JSON.stringify({
    title: "【確認】二画面RSVP",
    description: "e2e, not a real event",
    date: "2026-12-28",
    openTime: "19:00",
    closeTime: "23:00",
    venue: "架空会場",
    area: "渋谷",
    price: "¥1,000",
    djs: "DJ確認",
    tags: "アニソン",
    ticketUrl: "https://example.com/e2e",
    flyerUrl: "/flyers/flyer-sakura.jpg",
    isSample: true,
    items: [
      {
        title: "【サンプル】確認CD",
        url: "https://www.amazon.co.jp/s?k=sample",
        imageUrl: "/flyers/merch-cd.jpg",
        priceLabel: "¥1,000",
        merchant: "amazon",
      },
    ],
  }),
});
assert(created.res.status === 201, `create failed ${created.res.status} ${JSON.stringify(created.data)}`);
const eventId = created.data.event.id;

async function rsvp(token, body) {
  return json("/api/rsvp", {
    method: "POST",
    headers: { "x-browser-token": token },
    body: JSON.stringify({ eventId, ...body }),
  });
}

const tokenA = crypto.randomUUID();
const tokenB = crypto.randomUUID();
const first = await rsvp(tokenA, { status: "going", nickname: "アオイ", xHandle: "aoi_sample", company_website: "" });
assert(first.res.ok, `rsvp A failed ${JSON.stringify(first.data)}`);
const second = await rsvp(tokenB, { status: "interested", nickname: "レン", xHandle: "", company_website: "" });
assert(second.res.ok && second.data.counts.going === 1 && second.data.counts.interested === 1, "two sessions should count separately");

const again = await rsvp(tokenA, { status: "going", nickname: "アオイ改", xHandle: "aoi_sample", company_website: "" });
assert(again.data.counts.going === 1 && again.data.attendees.length === 2, "same browser token must not duplicate");

const honey = await rsvp(crypto.randomUUID(), {
  status: "going",
  nickname: "bot",
  xHandle: "",
  company_website: "https://spam.example",
});
assert(honey.res.ok && honey.data.ignored === true, "honeypot should be ignored");
const afterHoney = await json(`/api/events/${eventId}`);
assert(afterHoney.data.event.goingCount === 1 && afterHoney.data.event.interestedCount === 1, "honeypot must not change counts");

const removed = await json("/api/rsvp", {
  method: "DELETE",
  headers: { "x-browser-token": tokenA },
  body: JSON.stringify({ eventId, company_website: "" }),
});
assert(removed.data.counts.going === 0 && removed.data.counts.interested === 1, "cancel should drop only that RSVP");

const detail = await json(`/api/events/${eventId}`);
assert(String(detail.data.googleCalendarUrl).includes("calendar.google.com"), "missing google calendar link");
assert(detail.data.items[0], "affiliate item missing");
assert(detail.data.attendees.some((person) => person.nickname === "レン"), "second session attendee missing");

console.log("e2e ok", eventId);
