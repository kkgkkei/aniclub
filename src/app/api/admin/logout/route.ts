import { adminClearCookie, sessionFromRequest } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { sameOrigin } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("ログアウトできませんでした。", 403);
  if (!sessionFromRequest(request)) return jsonError("ログインが必要です。", 401);
  return Response.json({ ok: true }, { headers: { "Set-Cookie": adminClearCookie() } });
}
