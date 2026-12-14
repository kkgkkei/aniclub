import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "anikura_admin";

function sessionSecret() {
  const value = process.env.ADMIN_SESSION_SECRET ?? "";
  return value.length >= 16 ? value : null;
}

export function adminConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD) && Boolean(sessionSecret());
}

export function passwordsMatch(input: string) {
  const expected = process.env.ADMIN_PASSWORD ?? "";
  const left = Buffer.from(input);
  const right = Buffer.from(expected);
  if (!expected || left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function signSession() {
  const key = sessionSecret();
  if (!key) return null;
  const payload = Buffer.from(
    JSON.stringify({ r: "admin", exp: Date.now() + 14 * 24 * 60 * 60 * 1000 }),
  ).toString("base64url");
  const sig = createHmac("sha256", key).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySession(token: string | undefined | null) {
  const key = sessionSecret();
  if (!key || !token) return false;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return false;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = createHmac("sha256", key).update(payload).digest("base64url");
  const left = Buffer.from(sig);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as {
      r?: string;
      exp?: number;
    };
    return data.r === "admin" && typeof data.exp === "number" && data.exp > Date.now();
  } catch {
    return false;
  }
}

export function sessionFromRequest(request: Request) {
  const header = request.headers.get("cookie") ?? "";
  const found = header
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE}=`));
  if (!found) return false;
  return verifySession(decodeURIComponent(found.slice(COOKIE.length + 1)));
}

export async function isAdmin() {
  const jar = await cookies();
  return verifySession(jar.get(COOKIE)?.value);
}

export function adminSetCookie(token: string) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${14 * 24 * 3600}${secure}`;
}

export function adminClearCookie() {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

export function rateKey(action: string, ip: string) {
  const salt = process.env.ADMIN_SESSION_SECRET || "anikura";
  return createHash("sha256").update(`${salt}|${action}|${ip}`).digest("hex").slice(0, 32);
}
