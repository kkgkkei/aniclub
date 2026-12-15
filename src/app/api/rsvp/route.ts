import { revalidateEventPages } from "@/lib/revalidate";
import { rateKey } from "@/lib/auth";
import { consumeRate, deleteRsvp, upsertRsvp } from "@/lib/db";
import { jsonError, readJson } from "@/lib/http";
import { sessionUser, userToken } from "@/lib/xauth";
import { clientIp, parseHandle, parseNickname, parseStatus, parseToken, sameOrigin } from "@/lib/validate";

export const dynamic = "force-dynamic";

async function guard(request: Request) {
  if (!sameOrigin(request)) return jsonError("送信できませんでした。", 403);
  const allowed = await consumeRate(rateKey("rsvp", clientIp(request)), 12, 10 * 60 * 1000);
  if (!allowed) {
    return jsonError("短時間に送信が集中しています。少し待ってからもう一度お試しください。", 429);
  }
  return null;
}

export async function POST(request: Request) {
  const blocked = await guard(request);
  if (blocked) return blocked;
  const body = await readJson(request, 4000);
  if (!body || typeof body !== "object") return jsonError("入力を確認してください。", 400);
  const record = body as Record<string, unknown>;
  if (String(record.company_website ?? "").trim()) {
    return Response.json({ ok: true, ignored: true });
  }
  const user = sessionUser(request);
  const browserToken = parseToken(request.headers.get("x-browser-token"));
  const token = user ? userToken(user) : browserToken;
  const status = parseStatus(record.status);
  const eventId = String(record.eventId ?? "");
  if (!token || !status || !/^[A-Za-z0-9-]{1,80}$/.test(eventId)) {
    return jsonError("入力を確認してください。", 400);
  }
  // Signed in with X: name, @handle and avatar come from the session, never from the request body.
  const nickname = user ? { nickname: user.name } : parseNickname(record.nickname);
  if ("error" in nickname) return jsonError(nickname.error, 400);
  const handle = user ? { xHandle: user.username } : parseHandle(record.xHandle);
  if ("error" in handle) return jsonError(handle.error, 400);
  const saved = await upsertRsvp({
    eventId,
    token,
    status,
    nickname: nickname.nickname,
    xHandle: handle.xHandle,
    avatarUrl: user?.image ?? "",
    browserToken,
    signedIn: Boolean(user),
  });
  if (!saved) return jsonError("イベントが見つかりません。", 404);
  revalidateEventPages(eventId);
  return Response.json({ ok: true, status, ...saved });
}

export async function DELETE(request: Request) {
  const blocked = await guard(request);
  if (blocked) return blocked;
  const body = await readJson(request, 2000);
  if (!body || typeof body !== "object") return jsonError("入力を確認してください。", 400);
  const record = body as Record<string, unknown>;
  if (String(record.company_website ?? "").trim()) {
    return Response.json({ ok: true, ignored: true });
  }
  const user = sessionUser(request);
  const browserToken = parseToken(request.headers.get("x-browser-token"));
  const token = user ? userToken(user) : browserToken;
  const eventId = String(record.eventId ?? "");
  if (!token || !/^[A-Za-z0-9-]{1,80}$/.test(eventId)) return jsonError("入力を確認してください。", 400);
  // Signed out: cancel only this browser's guest RSVP, never the linked X account's RSVP.
  const saved = await deleteRsvp(eventId, token, user ? browserToken : null);
  revalidateEventPages(eventId);
  return Response.json({ ok: true, ...saved });
}
