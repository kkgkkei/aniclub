import { consumeRate } from "@/lib/db";
import { rateKey } from "@/lib/auth";
import { jsonError, readJson } from "@/lib/http";
import { fetchPost, parseStatusUrl, parseSubmission } from "@/lib/submit-parse";
import { createSubmission, findDuplicate } from "@/lib/submissions";
import { sessionUser } from "@/lib/xauth";
import { clientIp, sameOrigin } from "@/lib/validate";
import { regionOf } from "@/lib/regions";

export const dynamic = "force-dynamic";

const line = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const multi = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\r\n/g, "\n").trim().slice(0, max) : "");
const list = (v: unknown) =>
  (Array.isArray(v) ? v : typeof v === "string" ? v.split(/[、,\n]/) : [])
    .map((x) => line(x, 30))
    .filter(Boolean)
    .slice(0, 8);
const safeUrl = (v: string) => !v || /^https?:\/\//.test(v) || /^\/[^/]/.test(v);

/** Read a post and return the parsed preview. Body: { url } or { text } (pasted post text). */
export async function PUT(request: Request) {
  if (!sameOrigin(request)) return jsonError("読み取れませんでした。", 403);
  if (!(await consumeRate(rateKey("submit-read", clientIp(request)), 30, 10 * 60 * 1000))) {
    return jsonError("回数が多いため、しばらくしてからお試しください。", 429);
  }
  const body = (await readJson(request)) as Record<string, unknown> | null;
  if (!body) return jsonError("入力を確認してください。", 400);
  const url = line(body.url, 400);
  const pasted = multi(body.text, 8000);
  const id = url ? parseStatusUrl(url) : "";
  if (url && !id) return jsonError("X のポストURL（https://x.com/…/status/…）を貼ってください。", 400);
  if (!id && !pasted) return jsonError("ポストのURLを貼ってください。", 400);

  const post = id ? await fetchPost(id) : null;
  if (id && !post && !pasted) {
    return Response.json({ fetched: false, needText: true, sourceUrl: "https://x.com/i/status/" + id });
  }
  const text = post?.text || pasted;
  const sourceUrl = post?.url ?? (id ? "https://x.com/i/status/" + id : "");
  const parsed = parseSubmission(text, post?.createdAt ?? "", post?.authorName ?? "", post?.links ?? []);
  const duplicate = await findDuplicate(sourceUrl, parsed.date, parsed.title);
  return Response.json({
    fetched: Boolean(post),
    sourceUrl,
    post: {
      text,
      authorName: post?.authorName ?? "",
      authorHandle: post?.authorHandle ?? "",
      createdAt: post?.createdAt ?? "",
      images: post?.images ?? [],
    },
    parsed,
    region: regionOf(parsed.venue, parsed.area),
    duplicate,
  });
}

/** Store a reviewed request as pending. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("送信できませんでした。", 403);
  const body = (await readJson(request)) as Record<string, unknown> | null;
  if (!body) return jsonError("入力を確認してください。", 400);
  if (line(body.website, 200)) return Response.json({ ok: true, id: "" }); // honeypot
  if (!(await consumeRate(rateKey("submit", clientIp(request)), 5, 60 * 60 * 1000))) {
    return jsonError("送信回数が多いため、しばらくしてからお試しください。", 429);
  }
  const url = line(body.sourceUrl, 400);
  const sid = url ? parseStatusUrl(url) : "";
  const postText = multi(body.postText, 25000);
  const title = line(body.title, 80);
  const date = line(body.date, 10);
  if (!sid && !postText) return jsonError("ポストのURLか本文が必要です。", 400);
  if (!title) return jsonError("イベント名を入力してください。", 400);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date + "T00:00:00Z"))) {
    return jsonError("開催日を入力してください。", 400);
  }
  const openTime = line(body.openTime, 5);
  const closeTime = line(body.closeTime, 5);
  const timePattern = /^(([01]\d|2\d):[0-5]\d)?$/;
  if (!timePattern.test(openTime) || !timePattern.test(closeTime)) return jsonError("時刻は HH:MM で入力してください。", 400);
  const ticketUrl = line(body.ticketUrl, 400);
  const flyerUrl = line(body.flyerUrl, 500);
  if (!safeUrl(ticketUrl) || !safeUrl(flyerUrl)) return jsonError("リンクの形式が正しくありません。", 400);
  const sourceUrl = sid ? url.replace(/^http:/, "https:") : "";
  const duplicate = await findDuplicate(sourceUrl, date, title);
  if (duplicate) {
    return Response.json(
      {
        error: duplicate.kind === "event" ? "このイベントはすでに掲載されています。" : "このポストはすでに追加依頼されています。",
        duplicate,
      },
      { status: 409 },
    );
  }
  const user = sessionUser(request);
  const images = (Array.isArray(body.postImages) ? body.postImages : [])
    .map((x) => line(x, 500))
    .filter((x) => /^https:\/\/pbs\.twimg\.com\//.test(x))
    .slice(0, 4);
  const id = await createSubmission({
    sourceUrl,
    postText,
    postAuthorName: line(body.postAuthorName, 80),
    postAuthorHandle: line(body.postAuthorHandle, 20).replace(/^@/, ""),
    postCreatedAt: line(body.postCreatedAt, 40),
    postImages: images,
    title,
    description: multi(body.description, 1000),
    date,
    openTime,
    closeTime,
    venue: line(body.venue, 120),
    area: line(body.area, 40),
    price: line(body.price, 160),
    djs: list(body.djs),
    tags: list(body.tags).map((t) => t.slice(0, 16)),
    ticketUrl,
    flyerUrl,
    submitterHandle: user?.username ?? "",
    note: multi(body.note, 500),
  });
  return Response.json({ ok: true, id }, { status: 201 });
}
