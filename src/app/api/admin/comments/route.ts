import { sessionFromRequest } from "@/lib/auth";
import { jsonError, readJson } from "@/lib/http";
import { sameOrigin } from "@/lib/validate";
import { adminDeleteComment, adminListComments } from "@/lib/comments";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!sessionFromRequest(request)) return jsonError("ログインが必要です。", 401);
  return Response.json({ comments: await adminListComments(100) }, { headers: { "cache-control": "no-store" } });
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return jsonError("操作できませんでした。", 403);
  if (!sessionFromRequest(request)) return jsonError("ログインが必要です。", 401);
  const body = ((await readJson(request, 2000)) ?? {}) as Record<string, unknown>;
  const id = String(body.id ?? "");
  if (!/^[A-Za-z0-9-]{1,80}$/.test(id)) return jsonError("入力を確認してください。", 400);
  await adminDeleteComment(id);
  return Response.json({ ok: true, comments: await adminListComments(100) });
}
