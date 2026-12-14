import { Suspense } from "react";
import { CalendarApp } from "@/components/calendar-app";
import { HtmlAds, PromoBanner } from "@/components/promo";
import { getSettings, listEvents } from "@/lib/db";

// Served from the ISR cache and refreshed in the background; RSVP writes revalidate it.
export const revalidate = 120;

export default async function HomePage() {
  const [events, settings] = await Promise.all([listEvents(), getSettings()]);
  return (
    <main id="main" className="pb-8">
      <Suspense fallback={<p className="px-4 py-8 text-sm text-[#d5d0e0]">読み込んでいます…</p>}>
        <CalendarApp events={events} amazonTag={settings.amazonTag} />
      </Suspense>
      <PromoBanner settings={settings} />
      <HtmlAds settings={settings} />
    </main>
  );
}
