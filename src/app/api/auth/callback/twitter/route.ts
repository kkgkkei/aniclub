import { clearCookie, FLOW_COOKIE, finishLogin, requestOrigin, xLoginEnabled } from "@/lib/xauth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const origin = requestOrigin(request);
  const params = new URL(request.url).searchParams;
  const code = params.get("code");
  const state = params.get("state");
  const secure = origin.startsWith("https");
  const fail = () => {
    const headers = new Headers({ location: origin + "/?login=failed", "cache-control": "no-store" });
    headers.append("set-cookie", clearCookie(FLOW_COOKIE, secure));
    return new Response(null, { status: 302, headers });
  };
  if (!xLoginEnabled() || !code || !state || params.get("error")) return fail();
  try {
    const done = await finishLogin(request, code, state);
    if (!done) return fail();
    const headers = new Headers({ location: origin + done.returnTo, "cache-control": "no-store" });
    for (const cookie of done.cookies) headers.append("set-cookie", cookie);
    return new Response(null, { status: 302, headers });
  } catch {
    return fail();
  }
}
