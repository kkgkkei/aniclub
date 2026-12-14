import { rateKey } from "@/lib/auth";
import { consumeRate, listMine } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { sessionUser, userToken } from "@/lib/xauth";
import { clientIp, parseToken } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const allowed = await consumeRate(rateKey("mine", clientIp(request)), 60, 10 * 60 * 1000);
  if (!allowed) return jsonError("短時間に送信が集中しています。少し待ってからもう一度お試しください。", 429);
  const user = sessionUser(request);
  const token = user ? userToken(user) : parseToken(request.headers.get("x-browser-token"));
  if (!token) return Response.json({ rsvps: [] });
  return Response.json({ rsvps: await listMine(token) });
}
