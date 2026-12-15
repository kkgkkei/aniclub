import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventView } from "@/components/event-view";
import { getEvent, getSettings, listAffiliateItems, listAttendees } from "@/lib/db";
import { formatDayHeading } from "@/lib/format";
import { siteOrigin } from "@/lib/origin";
import { isPreviewBuild } from "@/lib/paths";

// Served from the ISR cache and refreshed in the background; RSVP writes revalidate it.
export const revalidate = 120;
export const dynamicParams = true;

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps<"/events/[id]">): Promise<Metadata> {
  const { id } = await params;
  const event = await getEvent(id);
  if (!event) return { title: "イベント" };
  const description = `${formatDayHeading(event.date)} ${event.area} ${event.venue}`.replace(/\s+/g, " ").trim();
  const fullTitle = `${event.title}｜animeclubch_`;
  const images = event.flyerUrl ? [event.flyerUrl] : undefined;
  return {
    title: event.title,
    description,
    openGraph: { title: fullTitle, description, type: "article", ...(images ? { images } : {}) },
    twitter: { card: "summary_large_image", title: fullTitle, description, ...(images ? { images } : {}) },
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
    Promise.resolve(siteOrigin()),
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
