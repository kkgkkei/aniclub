import { listEvents } from "@/lib/db";
import { buildIcs } from "@/lib/ics";
import { pageOrigin } from "@/lib/origin";

export const dynamic = "force-dynamic";

export async function GET() {
  const [events, origin] = await Promise.all([listEvents(), pageOrigin()]);
  const body = buildIcs(events, origin);
  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="animeclubch.ics"',
      "Cache-Control": "no-store",
    },
  });
}
