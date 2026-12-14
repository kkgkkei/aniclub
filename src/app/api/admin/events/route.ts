import { revalidateEventPages } from "@/lib/revalidate";
import { sessionFromRequest } from "@/lib/auth";
import { createEvent } from "@/lib/db";
import { jsonError, readJson } from "@/lib/http";
import { isFieldError, parseEventDraft, sameOrigin } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("保存できませんでした。", 403);
  if (!sessionFromRequest(request)) return jsonError("ログインが必要です。", 401);
  const draft = parseEventDraft(await readJson(request));
  if (isFieldError(draft)) return jsonError(draft.error, 400);
  const event = await createEvent(draft);
  revalidateEventPages();
  return Response.json({ event }, { status: 201 });
}
