#!/usr/bin/env node
// animeclubch_ 3本立てクロール補助スクリプト（読み取り専用。DB へは書き込まない）
//
//   node scripts/crawl-sources.mjs                  会場予定 + TwiPla を取得し、本番DBに無い候補だけ ingest/crawl-candidates.json に書く
//   node scripts/crawl-sources.mjs --json           同じ処理のあと、結果全体を JSON で stdout に出す
//   node scripts/crawl-sources.mjs --print-x-queries  sources.json の xAccounts から from: 検索クエリ（分割済み）と casualXQueries（カジュアル系）を出す
//   node scripts/crawl-sources.mjs --print-x-queries --json   同クエリを JSON で出す
//   オプション: --today=YYYY-MM-DD（テスト用）, --no-db（DB 照合なし）, --max-seconds=25
//
// 取得元の設定は scripts/sources.json。1つのサイトが失敗しても他は続行する。

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCES_FILE = path.join(ROOT, "scripts", "sources.json");
const OUT_FILE = path.join(ROOT, "ingest", "crawl-candidates.json");
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36";
const FETCH_TIMEOUT_MS = 8000;

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const opt = (name) => {
  const hit = args.find((a) => a.startsWith(name + "="));
  return hit ? hit.slice(name.length + 1) : "";
};
const started = Date.now();
const MAX_MS = Number(opt("--max-seconds") || 25) * 1000;

function todayJst() {
  const t = opt("--today");
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

// ---------- text helpers ----------

const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…", times: "×" };
function decodeEntities(s) {
  return String(s ?? "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      try { return Number.isFinite(code) ? String.fromCodePoint(code) : m; } catch { return m; }
    }
    return NAMED[e.toLowerCase()] ?? m;
  });
}
function stripTags(s) {
  return decodeEntities(String(s ?? "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")).replace(/[\t ]+/g, " ").trim();
}
const clean = (s) => decodeEntities(String(s ?? "")).replace(/\s+/g, " ").trim();

function ymd(y, m, d) {
  const s = String(y) + "-" + String(m).padStart(2, "0") + "-" + String(d).padStart(2, "0");
  const dt = new Date(s + "T00:00:00Z");
  return !Number.isNaN(dt.getTime()) && dt.toISOString().slice(0, 10) === s ? s : "";
}
function addMonths(ym, n) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

// 予定表にあるが「イベント」ではない枠
const NON_EVENT = /^(?:TBA|TBD|未定|調整日|調整中|年始休業|休業|休館|CLOSED?|CLOSE|貸切|予約あり.*|.*ホールレンタル.*|バー営業.*|BAR営業.*|デイタイム|ナイトタイム|休み|\[?ナイト\]?レンタル募集中|レンタル募集中|商談中|元日|元旦|.*の日|.*仮)$/i;
function isNonEvent(title) {
  const t = title.normalize("NFKC").trim();
  return !t || NON_EVENT.test(t) || /レンタル募集中|^BAR営業|^バー営業/.test(t);
}

const ANIME_GENRE = /ANIME|ANISON|A-?POP|VOCALOID|VOCALO|ボカロ|アニソン|アニメ|VTUBER|V-?TUBER|ボーカロイド|アニメソン/i;
const ALL_GENRE = /ALL\s*GENRE|ALL\s*MIX|ALL\s*GOOD\s*MUSIC|OPEN\s*FORMAT|オールジャンル|オールミックス|クロスオーバー|J-?POP/i;
const ANIME_TITLE = /アニ|ボカ|ボーカロイド|VOCALOID|VOCALO|ANIME|ANISON|VTUBER|VTuber|アイマス|ラブライブ|東方|プロセカ|学マス|歌ってみた|ボカロ|サブカル|ヲタ|オタ/i;

// ---------- region ----------
const REGION_RULES = [
  ["沖縄", ["沖縄", "浦添", "那覇"]],
  ["北海道", ["北海道", "札幌"]],
  ["東北", ["青森", "岩手", "宮城", "秋田", "山形", "福島", "仙台", "盛岡"]],
  ["九州", ["福岡", "佐賀", "長崎", "熊本", "大分", "宮崎", "鹿児島", "北九州", "久留米"]],
  ["中国・四国", ["鳥取", "島根", "岡山", "広島", "山口", "徳島", "香川", "愛媛", "高知", "松山", "岩国", "高松"]],
  ["東海", ["愛知", "岐阜", "三重", "静岡", "名古屋"]],
  ["関西", ["大阪", "京都府", "京都市", "京都駅", "京都 ", "兵庫", "奈良", "滋賀", "和歌山", "神戸", "なんば", "難波", "北堀江", "梅田", "心斎橋", "日本橋BAR Guild", "ギルドネオ", "MILULARI", "ミルラリ"]],
  ["関東", ["東京", "神奈川", "埼玉", "千葉", "茨城", "栃木", "群馬", "山梨", "甲府", "渋谷", "秋葉原", "新宿", "六本木", "代官山", "青山", "御徒町", "沼袋", "池袋", "下北沢", "中野", "吉祥寺", "川崎", "横浜", "宇都宮", "立川", "八王子", "津田沼", "船橋", "月あかり夢てらす", "nagomix", "R LOUNGE", "R-LOUNGE", "R-loung", "雷神", "歌舞伎町"]],
];
function regionOf(venue, fallback = "") {
  // "東京都" contains "京都": a stated prefecture/city decides before the keyword lists.
  const text = String(venue ?? "").normalize("NFKC");
  if (!text.trim()) return fallback;
  if (/東京/.test(text)) return "関東";
  if (/(?:^|[^東])京都/.test(text)) return "関西";
  for (const [region, words] of REGION_RULES) if (words.some((w) => text.includes(w))) return region;
  return fallback || "その他";
}

// ---------- fetch ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchText(url, init = {}, attempt = 0) {
  const ctrl = new AbortController();
  const remaining = Math.max(2000, MAX_MS - (Date.now() - started));
  const timer = setTimeout(() => ctrl.abort(), Math.min(FETCH_TIMEOUT_MS, remaining));
  let retryAfterMs = 0;
  try {
    const res = await fetch(url, {
      ...init,
      redirect: "follow",
      signal: ctrl.signal,
      headers: { "user-agent": UA, accept: "*/*", "accept-language": "ja,en;q=0.8", ...(init.headers || {}) },
    });
    const buf = Buffer.from(await res.arrayBuffer());
    if (!res.ok) {
      if ((res.status === 429 || res.status >= 500) && attempt < 1) {
        const ra = Number(res.headers.get("retry-after"));
        retryAfterMs = Math.min(Number.isFinite(ra) && ra > 0 ? ra * 1000 : 1500 * (attempt + 1), 4000);
      } else throw new Error("HTTP " + res.status);
    } else {
      const ctype = res.headers.get("content-type") || "";
      const head = buf.subarray(0, 2000).toString("latin1");
      const sjis = /shift[_-]?jis|sjis|windows-31j/i.test(ctype) || /charset=["']?(?:shift[_-]?jis|sjis|windows-31j)/i.test(head);
      return new TextDecoder(sjis ? "shift_jis" : "utf-8").decode(buf);
    }
  } catch (e) {
    if (e && e.name === "AbortError") throw new Error("timeout");
    throw e;
  } finally {
    clearTimeout(timer);
  }
  await sleep(retryAfterMs);
  return fetchText(url, init, attempt + 1);
}

// ---------- venue parsers (each returns [{eventDate,title,venue?,url?,genre?,ticketUrl?}]) ----------

function parseMogra(html) {
  const out = [];
  const re = /<a href="([^"]+)"[^>]*class="e(\d{4})(\d{2})(\d{2})"[^>]*>([\s\S]*?)<\/a>/g;
  for (const m of html.matchAll(re)) {
    const span = /<span class="title">([\s\S]*?)<\/span>/.exec(m[5]);
    const titles = decodeEntities((span ? span[1] : "").replace(/<br\s*\/?>/gi, "\n")).split("\n").map((t) => t.replace(/\s+/g, " ").trim()).filter(Boolean);
    for (const title of titles) out.push({ eventDate: ymd(m[2], m[3], m[4]), title, url: m[1].replace(/^http:/, "https:") });
  }
  return out;
}

function parseNagomix(html) {
  const out = [];
  const seen = new Set();
  for (const m of html.matchAll(/data-tribejson='([^']*)'/g)) {
    let d;
    try { d = JSON.parse(decodeEntities(m[1])); } catch { continue; }
    const dm = /^(\d{4})\.(\d{1,2})\.(\d{1,2})/.exec(String(d.startTime || ""));
    if (!dm) continue;
    const eventDate = ymd(dm[1], dm[2], dm[3]);
    const title = clean(d.title);
    const key = eventDate + "|" + title;
    if (seen.has(key)) continue;
    seen.add(key);
    const tw = /https?:\/\/twipla\.jp\/events\/\d+/.exec(String(d.excerpt || ""));
    out.push({ eventDate, title, url: d.permalink || "", ticketUrl: tw ? tw[0].replace(/^http:/, "https:") : "" });
  }
  return out;
}

function parseUtoya(json, venue) {
  const rows = JSON.parse(json);
  const map = venue.venueMap || {};
  return (Array.isArray(rows) ? rows : []).map((r) => ({
    eventDate: String(r.date || "").slice(0, 10),
    title: clean(r.name),
    venue: map[r.venue] || venue.venue,
    genre: Array.isArray(r.genres) ? r.genres.join(" / ") : "",
    url: venue.pageUrl || venue.url,
  }));
}

function parseFcCalendar(html) {
  const out = [];
  for (const td of html.matchAll(/<td class="calendar-day[^"]*"([^>]*)>([\s\S]*?)<\/td>/g)) {
    const a = Object.fromEntries([...td[1].matchAll(/data-(\w+)="(\d+)"/g)].map((x) => [x[1], x[2]]));
    const eventDate = ymd(a.year, a.month, a.day);
    for (const ev of td[2].matchAll(/<div class="calendar-event">([\s\S]*?)(?=<div class="calendar-event">|<div class="calendar-item">|$)/g)) {
      const t = /calendar-event--title">([\s\S]*?)<\/div>/.exec(ev[1]);
      const u = /calendar-event--url"><a href="([^"]*)"/.exec(ev[1]);
      let title = clean(t ? t[1] : "");
      title = title.replace(/^\d{1,2}:\d{2}\s*[-–~〜]\s*\d{1,2}:\d{2}\s*/, "").trim();
      const link = u ? decodeEntities(u[1]).replace(/^http:/, "https:") : "";
      out.push({ eventDate, title, url: link, ticketUrl: /twipla\.jp\/events\//.test(link) ? link : "" });
    }
  }
  return out;
}

function fcToken(html) {
  const m = /FCCalendar-Token\[[^\]]+\]:\s*(\S+)/.exec(html);
  return m ? m[1] : "";
}

function icsUnescape(s) {
  return s.replace(/\\n/gi, " ").replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\\\/g, "\\");
}
function parseGcalIcs(ics) {
  const text = ics.replace(/\r?\n[ \t]/g, "");
  const out = [];
  for (const block of text.split("BEGIN:VEVENT").slice(1)) {
    const d = /\nDTSTART([^:\r\n]*):(\S+)/.exec(block);
    const s = /\nSUMMARY:(.*)/.exec(block);
    if (!d || !s) continue;
    let eventDate;
    const raw = d[2].trim();
    if (/Z$/.test(raw)) {
      const iso = raw.replace(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/, "$1-$2-$3T$4:$5:$6Z");
      eventDate = new Date(new Date(iso).getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10);
    } else eventDate = raw.slice(0, 4) + "-" + raw.slice(4, 6) + "-" + raw.slice(6, 8);
    let title = clean(icsUnescape(s[1]));
    title = title.replace(/^【[^】]{1,4}】\s*/, "").trim();
    out.push({ eventDate, title });
  }
  return out;
}

function parseRlounge(html) {
  const out = [];
  for (const a of html.matchAll(/<article id="schedule\d+">([\s\S]*?)<\/article>/g)) {
    const h = /<h3[^>]*>\s*<span>([\s\S]*?)<\/span>([\s\S]*?)<\/h3>/.exec(a[1]);
    if (!h) continue;
    const dm = /(\d{4})\.(\d{1,2})\.(\d{1,2})/.exec(stripTags(h[1]));
    if (!dm) continue;
    const floor = /\d{1,2}F/.exec(stripTags(h[1]));
    const plain = decodeEntities(a[1].replace(/<br\s*\/?>/gi, "\n"));
    const g = /GENRE\s*[:：]\s*([^\n<]*)/.exec(plain);
    const lineupText = clean(stripTags(plain));
    out.push({
      eventDate: ymd(dm[1], dm[2], dm[3]),
      title: clean(stripTags(h[2])),
      venue: "渋谷R LOUNGE" + (floor ? " " + floor[0] : ""),
      genre: g ? clean(g[1]) : "",
      lineupText,
    });
  }
  return out;
}

function parseJbs(html) {
  const out = [];
  const months = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  for (const a of html.matchAll(/<a href="([^"]+)" class="scheduleSection__block[\s\S]*?<\/a>/g)) {
    const d = /scheduleSection__date pcview">\s*(\d{4})\.([A-Za-z]{3})\.(\d{1,2})/.exec(a[0]);
    const t = /scheduleSection__name">([\s\S]*?)<\/h3>/.exec(a[0]);
    const b = /scheduleSection__body">([\s\S]*?)<\/p>/.exec(a[0]);
    if (!d || !t) continue;
    const body = clean(stripTags(b ? b[1] : ""));
    const g = /GENRE:\s*(.*?)(?:\s+PRICE:|$)/.exec(body);
    out.push({ eventDate: ymd(d[1], months[d[2].toLowerCase()], d[3]), title: clean(stripTags(t[1])), genre: g ? g[1].trim() : "", lineupText: body, url: decodeEntities(a[1]) });
  }
  return out;
}

function parseSimcal(html) {
  const out = [];
  for (const li of html.matchAll(/<li class="simcal-event[\s\S]*?<\/li>/g)) {
    const t = /simcal-event-title">([\s\S]*?)<\/span>/.exec(li[0]);
    const d = /simcal-event-start-date"[^>]*content="(\d{4}-\d{2}-\d{2})/.exec(li[0]);
    if (t && d) out.push({ eventDate: d[1], title: clean(stripTags(t[1])) });
  }
  return out;
}

function parseIv(html, today) {
  const out = [];
  const seen = new Set();
  const ym = /(\d{4})年(\d{1,2})月/.exec(stripTags(html));
  if (!ym) return out;
  let year = Number(ym[1]);
  const month = Number(ym[2]);
  for (const tip of html.matchAll(/border-b border-gray-700 pb-1\.5">(\d{1,2})\/(\d{1,2})\([^)]*\)<\/div><div class="space-y-1\.5">([\s\S]*?)<\/div><\/div>/g)) {
    const m = Number(tip[1]);
    const y = m < month && month === 12 ? year + 1 : year;
    const eventDate = ymd(y, m, tip[2]);
    for (const t of tip[3].matchAll(/<span class="flex-1 leading-relaxed">([\s\S]*?)<\/span>/g)) {
      const title = clean(stripTags(t[1]));
      const key = eventDate + "|" + title;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ eventDate, title });
    }
  }
  return out;
}

async function crawlVenue(v, today) {
  const months = [today.slice(0, 7)];
  for (let i = 1; i <= (v.monthsAhead || 0); i++) months.push(addMonths(months[0], i));
  let rows = [];
  const errors = [];
  const attempt = async (label, fn) => {
    try { rows.push(...(await fn())); } catch (e) { errors.push(label + ": " + (e?.message || e)); }
  };
  if (v.parser === "mogra") {
    for (const [i, ym] of months.entries()) {
      const url = i === 0 ? v.url : "https://club-mogra.jp/" + ym.replace("-", "/") + "/";
      await attempt(ym, async () => parseMogra(await fetchText(url)));
    }
  } else if (v.parser === "nagomix") {
    for (const [i, ym] of months.entries()) {
      const url = i === 0 ? v.url : v.url.replace(/\/$/, "") + "/" + ym + "/";
      await attempt(ym, async () => parseNagomix(await fetchText(url)));
    }
  } else if (v.parser === "utoya") {
    await attempt("api", async () => parseUtoya(await fetchText(v.url), v));
  } else if (v.parser === "fccalendar") {
    let token = "";
    await attempt(months[0], async () => {
      const html = await fetchText(v.url);
      token = fcToken(html);
      return parseFcCalendar(html);
    });
    const renderUrl = new URL("calendar/render.php", v.url).toString();
    for (const ym of months.slice(1)) {
      if (!token) { errors.push(ym + ": calendar token not found"); continue; }
      const [y, m] = ym.split("-").map(Number);
      await attempt(ym, async () => {
        const body = new URLSearchParams({ year: String(y), month: String(m), token, path: "" }).toString();
        const json = JSON.parse(await fetchText(renderUrl, {
          method: "POST",
          body,
          headers: { "content-type": "application/x-www-form-urlencoded; charset=UTF-8", "x-requested-with": "XMLHttpRequest", referer: v.url },
        }));
        if (json.status !== "success") throw new Error("render failed");
        token = fcToken(json.data) || token;
        return parseFcCalendar(json.data);
      });
    }
  } else if (v.parser === "gcal-ics") {
    await attempt("ics", async () => parseGcalIcs(await fetchText(v.url)).map((r) => ({ ...r, url: v.pageUrl || v.url })));
  } else if (v.parser === "rlounge") {
    for (const [i, ym] of months.entries()) {
      const url = i === 0 ? v.url : v.url + "?type=&date=" + ym + "-18";
      await attempt(ym, async () => parseRlounge(await fetchText(url)));
    }
  } else if (v.parser === "jbs") {
    await attempt("schedule", async () => parseJbs(await fetchText(v.url)));
  } else if (v.parser === "simcal") {
    await attempt("event", async () => parseSimcal(await fetchText(v.url)));
  } else if (v.parser === "iv") {
    await attempt("schedule", async () => parseIv(await fetchText(v.url), today));
  } else {
    errors.push("unknown parser " + v.parser);
  }
  const parsed = rows.length;
  const events = [];
  const seen = new Set();
  let filteredGenre = 0;
  for (const r of rows) {
    if (!r.eventDate || r.eventDate < today || isNonEvent(r.title)) continue;
    const animeHit = ANIME_GENRE.test(r.genre || "") || ANIME_TITLE.test(r.title);
    // オールジャンル / ALL MIX / OPEN FORMAT などは、アニソンDJが複数出ていれば対象（docs/ingest.md）。落とさずに lineup 確認用として残す。
    const allGenreHit = !animeHit && ALL_GENRE.test((r.genre || "") + " " + r.title);
    if (v.genreFilter === "anime" && !animeHit && !allGenreHit) { filteredGenre++; continue; }
    const venueName = r.venue || v.venue;
    const key = r.eventDate + "|" + r.title.normalize("NFKC").toLowerCase() + "|" + venueName;
    if (seen.has(key)) continue;
    seen.add(key);
    events.push({
      eventDate: r.eventDate,
      title: r.title,
      venue: venueName,
      region: v.region || regionOf(venueName),
      sourcePageUrl: r.url || v.pageUrl || v.url,
      sourceType: "venue",
      sourceId: v.id,
      ...(r.genre ? { genre: r.genre } : {}),
      ...(r.lineupText ? { _lineupText: r.lineupText } : {}),
      ...(v.genreFilter === "anime" && !animeHit && allGenreHit ? { lineupCheck: "all-genre: アニソン/オタク系DJが複数出演していれば対象" } : {}),
      ...(r.ticketUrl ? { ticketUrl: r.ticketUrl } : {}),
    });
  }
  return { id: v.id, name: v.name, type: "venue", parsed, upcoming: events.length, filteredGenre, errors, events };
}

// ---------- TwiPla ----------

function parseTwipla(html) {
  const ol = /<ol class="links">([\s\S]*?)<\/ol>/.exec(html);
  const out = [];
  if (!ol) return out;
  for (const li of ol[1].matchAll(/<li><a href="(\/events\/\d+)">([\s\S]*?)<\/a>/g)) {
    const b = li[2];
    const d = /<strong class="black">\s*(\d{4})\/(\d{1,2})\/(\d{1,2})/.exec(b);
    const v = /<span class="black">([\s\S]*?)<\/span>/.exec(b);
    const after = b.split(/<br\s*\/?>/);
    const title = clean(stripTags(after[1] || ""));
    if (!d || !title) continue;
    out.push({ eventDate: ymd(d[1], d[2], d[3]), title, venue: clean(stripTags(v ? v[1] : "")), url: "https://twipla.jp" + li[1] });
  }
  return out;
}

const TWIPLA_NOISE = /カラオケ|フラスタ|贈りませんか|投稿祭|コスプレフェス|スキー場|ニコニコ動画|ボードゲーム|オフ会|観賞会|鑑賞会|上映会|交流会|懇親会|女子会|食事会|練習会/;

async function crawlTwipla(q, today) {
  const kw = encodeURIComponent(q.keyword);
  const pages = Math.max(1, q.pages || 3);
  const events = [];
  const errors = [];
  const seen = new Set();
  let parsed = 0, noise = 0, fetchedPages = 0;
  for (let p = 1; p <= pages; p++) {
    const url = p === 1 ? "https://twipla.jp/events/search/keyword~" + kw : "https://twipla.jp/events/search/page~" + p + "/keyword~" + kw + "/target~0";
    let rows;
    try { rows = parseTwipla(await fetchText(url)); } catch (e) { errors.push("page " + p + ": " + (e?.message || e)); break; }
    fetchedPages++;
    parsed += rows.length;
    for (const r of rows) {
      if (!r.eventDate || r.eventDate < today || seen.has(r.url)) continue;
      seen.add(r.url);
      if (/【中止】|中止のお知らせ/.test(r.title)) continue;
      if (TWIPLA_NOISE.test(r.title) && !/DJ|クラブ|アニクラ|ボカクラ/i.test(r.title)) { noise++; continue; }
      events.push({
        eventDate: r.eventDate,
        title: r.title,
        venue: r.venue,
        region: regionOf(r.venue + " " + r.title),
        sourcePageUrl: r.url,
        sourceType: "twipla",
        sourceId: "twipla:" + q.keyword,
        ticketUrl: r.url,
      });
    }
    if (rows.length === 0) break;
    if (Date.now() - started > MAX_MS) { errors.push("stopped: time budget"); break; }
  }
  return { id: "twipla:" + q.keyword, name: "TwiPla「" + q.keyword + "」", type: "twipla", parsed, pages: fetchedPages, upcoming: events.length, noise, errors, events };
}

// ---------- DB (read-only) ----------

function loadEnvLocal() {
  if (process.env.DATABASE_URL) return;
  const file = path.join(ROOT, ".env.local");
  if (!existsSync(file)) return;
  for (const raw of readFileSync(file, "utf8").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim().replace(/^export\s+/, "");
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith("'") && value.endsWith("'")) || (value.startsWith('"') && value.endsWith('"'))) value = value.slice(1, -1);
    if (!process.env[key]) process.env[key] = value;
  }
}

async function loadDbEvents(today) {
  loadEnvLocal();
  const url = process.env.DATABASE_URL;
  if (!url) {
    const { createClient } = await import("@libsql/client");
    const db = createClient({ url: "file:" + path.join(ROOT, "data", "anikura.db") });
    const res = await db.execute({ sql: "select event_date, title, venue, source_url, ticket_url, description, post_text, djs from events where event_date >= ?", args: [today] });
    return { rows: res.rows, target: "local SQLite" };
  }
  const host = new URL(url).hostname;
  if (host.endsWith(".neon.tech") && process.env.ANICLUB_DB_HTTP !== "0") {
    const { neon } = await import("@neondatabase/serverless");
    const sql = neon(url);
    const rows = await sql`select event_date, title, venue, source_url, ticket_url, description, post_text, djs from events where event_date >= ${today}`;
    return { rows, target: "Neon HTTP" };
  }
  const { default: postgres } = await import("postgres");
  const sql = postgres(url, { max: 1 });
  try {
    const rows = await sql`select event_date, title, venue, source_url, ticket_url, description, post_text, djs from events where event_date >= ${today}`;
    return { rows, target: "Postgres" };
  } finally {
    await sql.end();
  }
}

// ---------- matching ----------

const GENERIC = new Set(["あにくら", "ぼかくら", "あにそん", "ぼかろ", "djいべんと", "くらいべんと", "いべんと", "忘年会", "新年会", "countdown", "かうんとだうん"]);

const kata2hira = (s) => s.replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

/** Edition numbers (vol.11, #3, 第5回, page.197 ...). Hashtags that are not numbers (#音暴) are ignored. */
function editions(title) {
  const t = String(title ?? "").normalize("NFKC").toLowerCase();
  return [...t.matchAll(/(?:vol|part|lp|leap|page|rec|disc|episode|ep)\.?\s*(\d+)|第\s*(\d+)|#\s*(\d+)/g)].map((m) => String(Number(m[1] ?? m[2] ?? m[3]))).join(",");
}

/**
 * Comparable title for "already in DB?" checks. Venue calendars and TwiPla titles often wrap the
 * event name in dates, times, venue names and bracketed notes, so those are removed:
 * NFKC, lowercase, katakana→hiragana, bracketed notes （…）【…】「…」, dates, times, weekdays,
 * edition numbers, hashtags, then everything but letters/digits.
 */
function normTitle(title) {
  let t = String(title ?? "").normalize("NFKC").toLowerCase();
  t = kata2hira(t);
  // Bracket characters are removed but their contents kept (the name is often inside 【…】 or 「…」).
  t = t.replace(/[\(\)【】\[\]「」『』]/g, " ");
  t = t.replace(/\d{4}\s*[./年-]\s*\d{1,2}\s*[./月-]\s*\d{1,2}\s*日?/g, " ");
  t = t.replace(/\d{1,2}\s*[\/月]\s*\d{1,2}\s*日?/g, " ");
  t = t.replace(/\d{1,2}:\d{2}/g, " ");
  t = t.replace(/[\(（]?[月火水木金土日](?:曜|曜日)?[\)）]?/g, (m) => (/[\(（曜]/.test(m) ? " " : m));
  t = t.replace(/(?:vol|part|lp|leap|page|rec|disc|episode|ep)\.?\s*\d+/g, " ");
  t = t.replace(/第\s*\d+\s*[回話弾章]?/g, " ");
  t = t.replace(/#/g, " ");
  return t.replace(/[^\p{L}\p{N}]+/gu, "");
}

function bigrams(s) {
  const m = new Map();
  for (let i = 0; i < s.length - 1; i++) m.set(s.slice(i, i + 2), (m.get(s.slice(i, i + 2)) ?? 0) + 1);
  return m;
}
function dice(a, b) {
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;
  const A = bigrams(a), B = bigrams(b);
  let o = 0;
  for (const [k, n] of A) o += Math.min(n, B.get(k) ?? 0);
  return (2 * o) / (a.length - 1 + b.length - 1);
}
const isGeneric = (s) => GENERIC.has(s) || s.length < 3;

/**
 * Same event on the same date? The shorter core title must be contained in the longer one
 * (a bare generic word like アニクラ never counts), or the cores must be very similar.
 * Different edition numbers (vol.3 vs vol.4) mean different events.
 */
function sameTitle(a, b) {
  const ea = editions(a), eb = editions(b);
  if (ea && eb && ea !== eb) return false;
  const na = normTitle(a), nb = normTitle(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  const contained = (x, y) => {
    const [sh, lo] = x.length <= y.length ? [x, y] : [y, x];
    return lo.includes(sh) && !isGeneric(sh);
  };
  if (contained(na, nb)) return true;
  // Parenthetical reading, e.g. "PASL！（パソル）vol.01": compare again without it.
  const pa = normTitle(stripParens(a)), pb = normTitle(stripParens(b));
  if (pa && pb && (pa === pb || contained(pa, pb))) return true;
  return Math.max(dice(na, nb), pa && pb ? dice(pa, pb) : 0) >= 0.68;
}

const stripParens = (t) => String(t ?? "").normalize("NFKC").replace(/[（(][^）)]*[）)]/g, " ");

function dayDiff(a, b) {
  return Math.round(Math.abs(new Date(a + "T00:00:00Z") - new Date(b + "T00:00:00Z")) / 864e5);
}

/** Same core title (used for ±1 day: a late-night event may be listed on the night it starts or on the next date). */
function sameCore(a, b) {
  const ea = editions(a), eb = editions(b);
  if (ea && eb && ea !== eb) return false;
  const na = normTitle(a), nb = normTitle(b);
  return Boolean(na && nb && na === nb && !isGeneric(na) && na.length >= 4);
}

function twiplaIds(...texts) {
  const ids = new Set();
  for (const t of texts) for (const m of String(t ?? "").matchAll(/twipla\.jp\/events\/(\d+)/g)) ids.add(m[1]);
  return ids;
}

// ---------- X queries ----------

function buildXQueries(sources) {
  const handles = [...new Set((sources.xAccounts || []).map((a) => String(a.handle || "").replace(/^@/, "")).filter((h) => /^[A-Za-z0-9_]{1,15}$/.test(h)))];
  const suffix = sources.xQuery?.suffix ?? " -is:retweet";
  const max = sources.xQuery?.maxLength ?? 512;
  const queries = [];
  let cur = [];
  const render = (list) => "(" + list.map((h) => "from:" + h).join(" OR ") + ")" + suffix;
  for (const h of handles) {
    if (cur.length && render([...cur, h]).length > max) { queries.push(render(cur)); cur = []; }
    cur.push(h);
  }
  if (cur.length) queries.push(render(cur));
  return { handles, queries };
}

// ---------- main ----------

async function main() {
  const sources = JSON.parse(readFileSync(SOURCES_FILE, "utf8"));

  if (flag("--print-x-queries")) {
    const { handles, queries } = buildXQueries(sources);
    const casual = (sources.casualXQueries || []).map((q) => (typeof q === "string" ? { label: "", query: q } : q)).filter((q) => q && q.query);
    const rtQueries = (sources.includeRetweetsXQueries || []).map((q) => (typeof q === "string" ? { label: "", query: q } : q)).filter((q) => q && q.query);
    if (flag("--json")) console.log(JSON.stringify({ accounts: handles.length, queries, casualXQueries: casual, includeRetweetsXQueries: rtQueries }, null, 2));
    else {
      console.log("X accounts: " + handles.length + ", queries: " + queries.length);
      queries.forEach((q, i) => console.log("[" + (i + 1) + "] (" + q.length + " chars) " + q));
      console.log("Casual X queries: " + casual.length);
      casual.forEach((q, i) => console.log("[C" + (i + 1) + "] " + (q.label ? q.label + ": " : "") + q.query));
      console.log("Include-RT X queries (DO NOT add -is:retweet): " + rtQueries.length);
      rtQueries.forEach((q, i) => console.log("[RT" + (i + 1) + "] " + (q.label ? q.label + ": " : "") + q.query));
    }
    return;
  }

  const today = todayJst();
  const jobs = [
    ...(sources.venues || []).map((v) => () => crawlVenue(v, today)),
    ...(sources.twiplaQueries || []).map((q) => () => crawlTwipla(typeof q === "string" ? { keyword: q } : q, today)),
  ];
  const results = await Promise.all(jobs.map(async (job, i) => {
    try { return await job(); } catch (e) {
      const src = i < (sources.venues || []).length ? sources.venues[i] : null;
      return { id: src?.id ?? "source" + i, name: src?.name ?? "source" + i, type: src ? "venue" : "twipla", parsed: 0, upcoming: 0, errors: [String(e?.message || e)], events: [] };
    }
  }));

  // DB
  let db = { rows: [], target: "none" };
  let dbError = "";
  if (!flag("--no-db")) {
    try { db = await loadDbEvents(today); } catch (e) { dbError = String(e?.message || e).replace(/postgres(?:ql)?:\/\/\S+/g, "[db-url]"); }
  }
  const existing = db.rows.map((r) => ({
    date: String(r.event_date).slice(0, 10),
    title: String(r.title || ""),
    twipla: twiplaIds(r.source_url, r.ticket_url, r.description, r.post_text),
  }));
  const existingTwipla = new Set(existing.flatMap((e) => [...e.twipla]));

  // merge candidates across sources, then drop ones already in DB
  const merged = [];
  for (const res of results) {
    for (const ev of res.events) {
      const dup = merged.find((m) => (m.eventDate === ev.eventDate && sameTitle(m.title, ev.title)) || (dayDiff(m.eventDate, ev.eventDate) === 1 && sameCore(m.title, ev.title)));
      if (dup) { if (!dup.alsoFoundAt.includes(ev.sourceId)) dup.alsoFoundAt.push(ev.sourceId); if (!dup.ticketUrl && ev.ticketUrl) dup.ticketUrl = ev.ticketUrl; continue; }
      merged.push({ ...ev, alsoFoundAt: [] });
    }
  }
  // Build known anison/otaku DJ roster from DB (DJs appearing >=2 times, name >=2 chars)
  const djFreq = new Map();
  for (const r of db.rows) {
    for (const raw of String(r.djs || "").split(/[\n/／、,・]+/)) {
      const name = raw.replace(/\([^)]*\)|（[^）]*）/g, "").replace(/^(?:DJ|VJ)\s+/i, "").trim();
      if (name.length >= 2 && name.length <= 24 && !/^(and more|tba|guest|live|dj|vj|mc|all|etc|\d+)$/i.test(name)) {
        djFreq.set(name, (djFreq.get(name) || 0) + 1);
      }
    }
  }
  const knownDjs = [...djFreq.entries()].filter(([, n]) => n >= 2).map(([name]) => name);

  const candidates = [];
  let alreadyInDb = 0;
  for (const c of merged) {
    const ids = twiplaIds(c.sourcePageUrl, c.ticketUrl);
    const byUrl = [...ids].some((id) => existingTwipla.has(id));
    const byTitle = existing.some((e) => (e.date === c.eventDate && sameTitle(e.title, c.title)) || (dayDiff(e.date, c.eventDate) === 1 && sameCore(e.title, c.title)));
    if (byUrl || byTitle) { alreadyInDb++; continue; }
    const { _lineupText, ...rest } = c;
    if (_lineupText && knownDjs.length) {
      const low = _lineupText.toLowerCase();
      const matched = knownDjs.filter((d) => low.includes(d.toLowerCase())).slice(0, 12);
      if (matched.length) rest.matchedAnisonDjs = matched;
      if (matched.length >= 2 && rest.lineupCheck) {
        rest.lineupCheck = "HIT (" + matched.length + " known anison DJs matched: " + matched.join(", ") + ")";
      }
    }
    candidates.push(rest);
  }
  candidates.sort((a, b) => a.eventDate.localeCompare(b.eventDate) || a.title.localeCompare(b.title, "ja"));

  const elapsedMs = Date.now() - started;
  const output = {
    generatedAt: new Date().toISOString(),
    today,
    elapsedMs,
    db: { target: db.target, upcomingRows: existing.length, error: dbError || undefined },
    sources: results.map(({ events, ...rest }) => rest),
    mergedCandidates: merged.length,
    alreadyInDb,
    netNewCount: candidates.length,
    candidates,
    xQueries: buildXQueries(sources).queries,
    includeRetweetsXQueries: (sources.includeRetweetsXQueries || []).map((q) => (typeof q === "string" ? q : q.query)),
  };
  mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  writeFileSync(OUT_FILE, JSON.stringify(output, null, 2) + "\n");

  if (flag("--json")) {
    console.log(JSON.stringify(output, null, 2));
    return;
  }
  console.log("crawl-sources: today(JST) " + today + ", " + (elapsedMs / 1000).toFixed(1) + "s");
  for (const s of output.sources) {
    console.log(
      "  " + (s.errors.length ? "!" : " ") + " " + s.name + ": parsed " + s.parsed + ", upcoming " + s.upcoming +
      (s.filteredGenre ? ", non-anime skipped " + s.filteredGenre : "") + (s.noise ? ", noise skipped " + s.noise : "") +
      (s.pages ? ", pages " + s.pages : "") + (s.errors.length ? "  ERROR " + s.errors.join("; ") : ""),
    );
  }
  console.log("  DB: " + db.target + ", upcoming rows " + existing.length + (dbError ? "  ERROR " + dbError : ""));
  console.log("  candidates after cross-source merge: " + merged.length + ", already in DB: " + alreadyInDb + ", net-new: " + candidates.length);
  for (const c of candidates.slice(0, 15)) console.log("    + " + c.eventDate + " " + c.title + " @" + (c.venue || "?") + " [" + c.sourceId + (c.alsoFoundAt.length ? "+" + c.alsoFoundAt.join("+") : "") + "]");
  if (candidates.length > 15) console.log("    … +" + (candidates.length - 15) + " more");
  console.log("  wrote " + path.relative(ROOT, OUT_FILE));
  if (dbError) process.exitCode = 1;
}

main().catch((e) => {
  console.error("crawl-sources failed: " + String(e?.message || e).replace(/postgres(?:ql)?:\/\/\S+/g, "[db-url]"));
  process.exit(1);
});
