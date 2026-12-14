import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

// Minimal "Sign in with X" (OAuth 2.0 Authorization Code + PKCE). No third-party auth library.

export const SESSION_COOKIE = "aniclub_session";
export const FLOW_COOKIE = "aniclub_oauth";
const SESSION_DAYS = 30;
const AUTHORIZE_URL = "https://x.com/i/oauth2/authorize";
const TOKEN_URL = "https://api.x.com/2/oauth2/token";
const ME_URL = "https://api.x.com/2/users/me?user.fields=profile_image_url";
export const SCOPES = "users.read tweet.read";
export const CALLBACK_PATH = "/api/auth/callback/twitter";

export type XUser = { id: string; name: string; username: string; image: string };

function secret() {
  const value = process.env.AUTH_SECRET ?? "";
  return value.length >= 16 ? value : null;
}

/** Login is offered only when both the X app credentials and AUTH_SECRET exist. */
export function xLoginEnabled() {
  return Boolean(process.env.X_CLIENT_ID) && Boolean(secret());
}

function sign(data: unknown, ttlMs: number) {
  const key = secret();
  if (!key) return null;
  const payload = Buffer.from(JSON.stringify({ d: data, exp: Date.now() + ttlMs })).toString("base64url");
  const sig = createHmac("sha256", key).update(payload).digest("base64url");
  return payload + "." + sig;
}

function verify<T>(token: string | undefined | null): T | null {
  const key = secret();
  if (!key || !token) return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  const expected = createHmac("sha256", key).update(payload).digest("base64url");
  const left = Buffer.from(token.slice(dot + 1));
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString()) as { d: T; exp: number };
    return typeof parsed.exp === "number" && parsed.exp > Date.now() ? parsed.d : null;
  } catch {
    return null;
  }
}

function readCookie(request: Request, name: string) {
  const header = request.headers.get("cookie") ?? "";
  const found = header
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(name + "="));
  return found ? found.slice(name.length + 1) : null;
}

export function sessionUser(request: Request): XUser | null {
  const user = verify<XUser>(readCookie(request, SESSION_COOKIE));
  if (!user || !/^[0-9]{1,30}$/.test(user.id) || !/^[A-Za-z0-9_]{1,15}$/.test(user.username)) return null;
  return user;
}

export function requestOrigin(request: Request) {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (configured && !/localhost|127\.0\.0\.1/.test(configured)) return configured;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") ?? (host?.startsWith("localhost") || host?.startsWith("127.") ? "http" : "https");
  return host ? proto + "://" + host : configured || "http://localhost:3000";
}

export function safeReturnTo(value: string | null | undefined) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/";
  return value.slice(0, 300);
}

function cookieHeader(name: string, value: string, maxAgeSec: number, secure: boolean) {
  return name + "=" + value + "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" + maxAgeSec + (secure ? "; Secure" : "");
}

export function clearCookie(name: string, secure: boolean) {
  return cookieHeader(name, "", 0, secure);
}

export function beginLogin(request: Request, returnTo: string) {
  const origin = requestOrigin(request);
  const state = randomBytes(16).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const flow = sign({ state, verifier, returnTo }, 10 * 60 * 1000);
  if (!flow) return null;
  const url = new URL(AUTHORIZE_URL);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", process.env.X_CLIENT_ID ?? "");
  url.searchParams.set("redirect_uri", origin + CALLBACK_PATH);
  url.searchParams.set("scope", SCOPES);
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");
  return { url: url.toString(), cookie: cookieHeader(FLOW_COOKIE, flow, 600, origin.startsWith("https")) };
}

export async function finishLogin(request: Request, code: string, state: string) {
  const origin = requestOrigin(request);
  const flow = verify<{ state: string; verifier: string; returnTo: string }>(readCookie(request, FLOW_COOKIE));
  if (!flow || flow.state !== state) return null;
  const id = process.env.X_CLIENT_ID ?? "";
  const clientSecret = process.env.X_CLIENT_SECRET ?? "";
  const headers: Record<string, string> = { "content-type": "application/x-www-form-urlencoded" };
  if (clientSecret) headers.authorization = "Basic " + Buffer.from(id + ":" + clientSecret).toString("base64");
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    client_id: id,
    redirect_uri: origin + CALLBACK_PATH,
    code_verifier: flow.verifier,
  });
  const tokenRes = await fetch(TOKEN_URL, { method: "POST", headers, body });
  if (!tokenRes.ok) return null;
  const token = (await tokenRes.json()) as { access_token?: string };
  if (!token.access_token) return null;
  const meRes = await fetch(ME_URL, { headers: { authorization: "Bearer " + token.access_token } });
  if (!meRes.ok) return null;
  const me = (await meRes.json()) as {
    data?: { id?: string; name?: string; username?: string; profile_image_url?: string };
  };
  const data = me.data;
  if (!data?.id || !data.username) return null;
  // The default avatar is 48px (_normal); ask for the larger variant.
  const image = String(data.profile_image_url ?? "").replace("_normal.", "_bigger.");
  const user: XUser = {
    id: data.id,
    name: (data.name || data.username).slice(0, 50),
    username: data.username,
    image: /^https:\/\/pbs\.twimg\.com\//.test(image) ? image : "",
  };
  const cookie = sign(user, SESSION_DAYS * 24 * 60 * 60 * 1000);
  if (!cookie) return null;
  return {
    returnTo: safeReturnTo(flow.returnTo),
    cookies: [
      cookieHeader(SESSION_COOKIE, cookie, SESSION_DAYS * 24 * 60 * 60, origin.startsWith("https")),
      clearCookie(FLOW_COOKIE, origin.startsWith("https")),
    ],
  };
}

/** Browser-token slot used for a signed-in user, so one X account = one RSVP per event on any device. */
export function userToken(user: XUser) {
  return "x-" + user.id;
}
