import { revalidateEventPages } from "@/lib/revalidate";
import { sessionFromRequest } from "@/lib/auth";
import { getSettings, saveSettings } from "@/lib/db";
import { jsonError, readJson } from "@/lib/http";
import { isSafeUrl, parseSettings, sameOrigin } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!sessionFromRequest(request)) return jsonError("ログインが必要です。", 401);
  return Response.json(await getSettings());
}

export async function PUT(request: Request) {
  if (!sameOrigin(request)) return jsonError("保存できませんでした。", 403);
  if (!sessionFromRequest(request)) return jsonError("ログインが必要です。", 401);
  const parsed = parseSettings(await readJson(request));
  if ("error" in parsed) return jsonError(parsed.error, 400);
  if (!isSafeUrl(parsed.bannerUrl) || !isSafeUrl(parsed.bannerImage)) {
    return jsonError("バナーのリンク形式を確認してください。", 400);
  }
  await saveSettings(parsed);
  revalidateEventPages();
  return Response.json({ ok: true, settings: parsed });
}
