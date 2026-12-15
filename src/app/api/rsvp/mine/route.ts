import { rateKey } from "@/lib/auth";
import { consumeRate, listMine } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { sessionUser, userToken } from "@/lib/xauth";
import { linkBrowser, mergeGuestRsvps } from "@/lib/db";
import { revalidateEventPages } from "@/lib/revalidate";
import { clientIp, parseToken } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const allowed = await consumeRate(rateKey("mine", clientIp(request)), 60, 10 * 60 * 1000);
  if (!allowed) return jsonError("短時間に送信が集中しています。少し待ってからもう一度お試しください。", 429);
  const user = sessionUser(request);
  const browserToken = parseToken(request.headers.get("x-browser-token"));
  const token = user ? userToken(user) : browserToken;
  if (!token) return Response.json({ rsvps: [] });
  if (user && browserToken) {
    // Signed in: remember this browser and fold guest RSVPs made from it into the X account.
    await linkBrowser(browserToken, user.id, user.username);
    const moved = await mergeGuestRsvps(browserToken, user.id);
    for (const eventId of moved) revalidateEventPages(eventId);
  }
  // Signed out: only this browser's own guest RSVPs. The X account's RSVPs stay on the server
  // and show again after logging back in.
  return Response.json({ rsvps: await listMine(token) });
}
