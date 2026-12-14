import { adminConfigured, adminSetCookie, passwordsMatch, rateKey, signSession } from "@/lib/auth";
import { consumeRate } from "@/lib/db";
import { jsonError, readJson } from "@/lib/http";
import { clientIp, sameOrigin } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("ログインできませんでした。", 403);
  const allowed = await consumeRate(rateKey("login", clientIp(request)), 8, 15 * 60 * 1000);
  if (!allowed) return jsonError("試行が多すぎます。しばらくしてからもう一度お試しください。", 429);
  if (!adminConfigured()) {
    return jsonError("ADMIN_PASSWORD と ADMIN_SESSION_SECRET を設定してください。", 500);
  }
  const body = await readJson(request, 2000);
  const password = body && typeof body === "object" ? String((body as { password?: unknown }).password ?? "") : "";
  if (!passwordsMatch(password)) return jsonError("パスワードが違います。", 401);
  const token = signSession();
  if (!token) return jsonError("セッションを開始できません。", 500);
  return Response.json({ ok: true }, { headers: { "Set-Cookie": adminSetCookie(token) } });
}
