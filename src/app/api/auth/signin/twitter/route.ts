import { beginLogin, safeReturnTo, xLoginEnabled } from "@/lib/xauth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const returnTo = safeReturnTo(new URL(request.url).searchParams.get("returnTo"));
  const started = xLoginEnabled() ? beginLogin(request, returnTo) : null;
  if (!started) return new Response("Xログインは設定されていません。", { status: 404 });
  return new Response(null, {
    status: 302,
    headers: { location: started.url, "set-cookie": started.cookie, "cache-control": "no-store" },
  });
}
