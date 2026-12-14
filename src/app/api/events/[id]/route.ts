import { getEvent, listAffiliateItems, listAttendees } from "@/lib/db";
import { googleCalendarUrl } from "@/lib/format";
import { jsonError } from "@/lib/http";
import { pageOrigin } from "@/lib/origin";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: RouteContext<"/api/events/[id]">) {
  const { id } = await context.params;
  if (!/^[A-Za-z0-9-]{1,80}$/.test(id)) return jsonError("イベントが見つかりません。", 404);
  const event = await getEvent(id);
  if (!event) return jsonError("イベントが見つかりません。", 404);
  const [attendees, items, origin] = await Promise.all([
    listAttendees(id),
    listAffiliateItems(id),
    pageOrigin(),
  ]);
  const pageUrl = `${origin}/events/${event.id}`;
  return Response.json({
    event,
    attendees,
    items,
    googleCalendarUrl: googleCalendarUrl({ ...event, url: pageUrl }),
  });
}
