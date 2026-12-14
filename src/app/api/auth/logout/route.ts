import { clearCookie, requestOrigin, SESSION_COOKIE } from "@/lib/xauth";
import { jsonError } from "@/lib/http";
import { sameOrigin } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("送信できませんでした。", 403);
  const secure = requestOrigin(request).startsWith("https");
  return new Response(JSON.stringify({ ok: true }), {
    headers: { "content-type": "application/json", "set-cookie": clearCookie(SESSION_COOKIE, secure), "cache-control": "no-store" },
  });
}
