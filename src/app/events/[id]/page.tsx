import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventView } from "@/components/event-view";
import { getEvent, getSettings, listAffiliateItems, listAttendees } from "@/lib/db";
import { formatDayHeading } from "@/lib/format";
import { pageOrigin } from "@/lib/origin";
import { isPreviewBuild } from "@/lib/paths";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/events/[id]">): Promise<Metadata> {
  const { id } = await params;
  const event = await getEvent(id);
  if (!event) return { title: "イベント" };
  return {
    title: event.title,
    description: `${formatDayHeading(event.date)} ${event.area} ${event.venue}`,
    openGraph: event.flyerUrl ? { images: [event.flyerUrl] } : undefined,
  };
}

export default async function EventPage({ params }: PageProps<"/events/[id]">) {
  const { id } = await params;
  const event = await getEvent(id);
  if (!event) notFound();
  const [attendees, items, settings, origin] = await Promise.all([
    listAttendees(id),
    listAffiliateItems(id),
    getSettings(),
    pageOrigin(),
  ]);
  return (
    <main id="main">
      <EventView
        event={event}
        initialAttendees={attendees}
        items={items}
        settings={settings}
        pageUrl={`${origin}/events/${event.id}${isPreviewBuild() ? "/" : ""}`}
      />
    </main>
  );
}
