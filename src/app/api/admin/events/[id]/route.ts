import { revalidateEventPages } from "@/lib/revalidate";
import { sessionFromRequest } from "@/lib/auth";
import { deleteEvent, updateEvent } from "@/lib/db";
import { jsonError, readJson } from "@/lib/http";
import { isFieldError, parseEventDraft, sameOrigin } from "@/lib/validate";

export const dynamic = "force-dynamic";

function okId(id: string) {
  return /^[A-Za-z0-9-]{1,80}$/.test(id);
}

export async function PATCH(request: Request, context: RouteContext<"/api/admin/events/[id]">) {
  if (!sameOrigin(request)) return jsonError("保存できませんでした。", 403);
  if (!sessionFromRequest(request)) return jsonError("ログインが必要です。", 401);
  const { id } = await context.params;
  if (!okId(id)) return jsonError("イベントが見つかりません。", 404);
  const draft = parseEventDraft(await readJson(request));
  if (isFieldError(draft)) return jsonError(draft.error, 400);
  const event = await updateEvent(id, draft);
  if (!event) return jsonError("イベントが見つかりません。", 404);
  revalidateEventPages(event?.id);
  return Response.json({ event });
}

export async function DELETE(request: Request, context: RouteContext<"/api/admin/events/[id]">) {
  if (!sameOrigin(request)) return jsonError("削除できませんでした。", 403);
  if (!sessionFromRequest(request)) return jsonError("ログインが必要です。", 401);
  const { id } = await context.params;
  if (!okId(id)) return jsonError("イベントが見つかりません。", 404);
  const removed = await deleteEvent(id);
  if (!removed) return jsonError("イベントが見つかりません。", 404);
  revalidateEventPages();
  return Response.json({ ok: true });
}
