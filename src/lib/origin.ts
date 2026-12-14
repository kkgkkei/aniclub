import { headers } from "next/headers";
import { isPreviewBuild } from "./paths";

export async function pageOrigin() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (isPreviewBuild()) return configured || "https://kkgkkei.github.io/aniclub";
  if (configured && !/localhost|127\.0\.0\.1/.test(configured)) return configured;
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  const proto = headerList.get("x-forwarded-proto") ?? "http";
  if (host) return `${proto}://${host}`;
  return configured || "http://localhost:3000";
}

/** Origin without reading request headers, so pages can be statically cached (ISR). */
export function siteOrigin() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  if (isPreviewBuild()) return configured || "https://kkgkkei.github.io/aniclub";
  if (configured && !/localhost|127.0.0.1/.test(configured)) return configured;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return configured || "http://localhost:3000";
}
