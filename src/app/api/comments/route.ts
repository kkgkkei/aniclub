import { rateKey } from "@/lib/auth";
import { consumeRate } from "@/lib/db";
import { jsonError, readJson } from "@/lib/http";
import { sessionUser, userToken } from "@/lib/xauth";
import { clientIp, parseToken, sameOrigin } from "@/lib/validate";
import {
  commentEligibility,
  createComment,
  deleteOwnComment,
  listComments,
  parseCommentBody,
  updateOwnComment,
  type Identity,
} from "@/lib/comments";

export const dynamic = "force-dynamic";

function identity(request: Request): Identity | null {
  const user = sessionUser(request);
  if (user) return { token: userToken(user), signedIn: true, name: user.name, username: user.username, image: user.image };
  const token = parseToken(request.headers.get("x-browser-token"));
  return token ? { token, signedIn: false, name: "", username: "", image: "" } : null;
}

const validEventId = (id: string) => /^[A-Za-z0-9-]{1,80}$/.test(id);

/** Public list, newest first. With the visitor's identity, marks their own comment and says whether they may post. */
export async function GET(request: Request) {
  const eventId = new URL(request.url).searchParams.get("eventId") ?? "";
  if (!validEventId(eventId)) return jsonError("イベントが見つかりません。", 400);
  const who = identity(request);
  const [comments, eligibility] = await Promise.all([
    listComments(eventId, who?.token ?? null),
    commentEligibility(eventId, who),
  ]);
  return Response.json(
    { comments, canPost: eligibility.ok, reason: eligibility.ok ? "" : eligibility.reason },
    { headers: { "cache-control": "no-store" } },
  );
}

async function guard(request: Request) {
  if (!sameOrigin(request)) return jsonError("送信できませんでした。", 403);
  const allowed = await consumeRate(rateKey("comment", clientIp(request)), 20, 10 * 60 * 1000);
  if (!allowed) return jsonError("短時間に送信が集中しています。少し待ってからもう一度お試しください。", 429);
  return null;
}

async function readBody(request: Request) {
  const body = await readJson(request, 8000);
  if (!body || typeof body !== "object") return null;
  const record = body as Record<string, unknown>;
  const eventId = String(record.eventId ?? "");
  if (!validEventId(eventId)) return null;
  return { eventId, record };
}

/** Create the visitor's comment (one per person per event). */
export async function POST(request: Request) {
  const blocked = await guard(request);
  if (blocked) return blocked;
  const parsed = await readBody(request);
  if (!parsed) return jsonError("入力を確認してください。", 400);
  const who = identity(request);
  const eligible = await commentEligibility(parsed.eventId, who);
  if (!eligible.ok) return jsonError(eligible.reason, eligible.status);
  const text = parseCommentBody(parsed.record.body);
  if ("error" in text) return jsonError(text.error, 400);
  const id = await createComment(parsed.eventId, who!, eligible, text.body);
  if (!id) return jsonError("このイベントにはすでに感想を書いています。編集してください。", 409);
  return Response.json({ ok: true, comments: await listComments(parsed.eventId, who!.token) });
}

/** Edit the visitor's own comment. */
export async function PATCH(request: Request) {
  const blocked = await guard(request);
  if (blocked) return blocked;
  const parsed = await readBody(request);
  if (!parsed) return jsonError("入力を確認してください。", 400);
  const who = identity(request);
  if (!who) return jsonError("自分の感想だけ編集できます。", 403);
  const text = parseCommentBody(parsed.record.body);
  if ("error" in text) return jsonError(text.error, 400);
  const ok = await updateOwnComment(parsed.eventId, who, text.body);
  if (!ok) return jsonError("感想が見つかりません。", 404);
  return Response.json({ ok: true, comments: await listComments(parsed.eventId, who.token) });
}

/** Delete the visitor's own comment. */
export async function DELETE(request: Request) {
  const blocked = await guard(request);
  if (blocked) return blocked;
  const parsed = await readBody(request);
  if (!parsed) return jsonError("入力を確認してください。", 400);
  const who = identity(request);
  if (!who) return jsonError("自分の感想だけ削除できます。", 403);
  await deleteOwnComment(parsed.eventId, who);
  const eligibility = await commentEligibility(parsed.eventId, who);
  return Response.json({
    ok: true,
    comments: await listComments(parsed.eventId, who.token),
    canPost: eligibility.ok,
  });
}
