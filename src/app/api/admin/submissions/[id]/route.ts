import { sessionFromRequest } from "@/lib/auth";
import { ingestEvents } from "@/lib/db";
import { jsonError, readJson } from "@/lib/http";
import { revalidateEventPages } from "@/lib/revalidate";
import { regionOf } from "@/lib/regions";
import { findDuplicate, getSubmission, setSubmissionStatus, updateSubmission, type SubmissionInput } from "@/lib/submissions";
import { sameOrigin } from "@/lib/validate";

export const dynamic = "force-dynamic";

const line = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const list = (v: unknown) =>
  (Array.isArray(v) ? v : typeof v === "string" ? v.split(/[、,\n]/) : [])
    .map((x) => line(x, 30))
    .filter(Boolean)
    .slice(0, 8);

function fields(body: Record<string, unknown>): Partial<SubmissionInput> {
  const out: Partial<SubmissionInput> = {};
  const str: [keyof SubmissionInput, number][] = [
    ["title", 80],
    ["date", 10],
    ["openTime", 5],
    ["closeTime", 5],
    ["venue", 120],
    ["area", 40],
    ["price", 160],
    ["ticketUrl", 400],
    ["flyerUrl", 500],
  ];
  for (const [k, max] of str) if (typeof body[k] === "string") (out as Record<string, unknown>)[k] = line(body[k], max);
  if (typeof body.description === "string") out.description = body.description.trim().slice(0, 1000);
  if (body.djs !== undefined) out.djs = list(body.djs);
  if (body.tags !== undefined) out.tags = list(body.tags);
  return out;
}

/** action: approve | reject | edit */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return jsonError("操作できませんでした。", 403);
  if (!sessionFromRequest(request)) return jsonError("ログインが必要です。", 401);
  const { id } = await context.params;
  const body = ((await readJson(request)) ?? {}) as Record<string, unknown>;
  const sub = await getSubmission(id);
  if (!sub) return jsonError("依頼が見つかりません。", 404);
  const action = String(body.action ?? "");

  if (action === "edit") {
    await updateSubmission(id, fields(body));
    return Response.json({ ok: true });
  }
  if (action === "reject") {
    await setSubmissionStatus(id, "rejected");
    return Response.json({ ok: true });
  }
  if (action === "approve") {
    if (sub.status !== "pending") return jsonError("この依頼は処理済みです。", 409);
    const merged = { ...sub, ...fields(body) };
    if (!merged.title || !/^\d{4}-\d{2}-\d{2}$/.test(merged.date)) return jsonError("イベント名と開催日を確認してください。", 400);
    const dup = await findDuplicate(merged.sourceUrl, merged.date, merged.title);
    if (dup && dup.kind === "event" && body.force !== true) {
      return Response.json({ error: "同じイベントがすでにあります: " + dup.title, duplicate: dup }, { status: 409 });
    }
    await updateSubmission(id, fields(body));
    const report = await ingestEvents(
      [
        {
          id: "",
          title: merged.title,
          date: merged.date,
          openTime: merged.openTime,
          closeTime: merged.closeTime,
          venue: merged.venue,
          area: merged.area,
          region: regionOf(merged.venue, merged.area),
          price: merged.price,
          description: merged.description,
          djs: merged.djs,
          tags: merged.tags,
          ticketUrl: merged.ticketUrl,
          sourceUrl: merged.sourceUrl,
          flyerUrl: merged.flyerUrl,
          post: merged.postText
            ? {
                text: merged.postText,
                authorName: merged.postAuthorName,
                authorHandle: merged.postAuthorHandle,
                authorAvatar: "",
                createdAt: merged.postCreatedAt,
                images: merged.postImages,
              }
            : null,
        },
      ],
      { today: "0000-00-00" },
    );
    const eventId = report.inserted[0]?.id ?? report.updated[0]?.id ?? report.merged[0]?.id ?? report.unchanged[0]?.id ?? "";
    await setSubmissionStatus(id, "approved", eventId);
    revalidateEventPages(eventId || undefined);
    return Response.json({ ok: true, eventId, report });
  }
  return jsonError("操作を確認してください。", 400);
}
