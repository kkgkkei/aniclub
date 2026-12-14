import { sampleEvents, sampleSettings } from "./sample";
import type { AffiliateItem, EventRecord, Settings } from "./types";

export function previewEvents(): EventRecord[] {
  return sampleEvents.map((event) => ({
    id: event.id,
    title: event.title,
    description: event.description,
    date: event.date,
    openTime: event.openTime,
    closeTime: event.closeTime,
    venue: event.venue,
    area: event.area,
    price: event.price,
    djs: event.djs,
    tags: event.tags,
    ticketUrl: event.ticketUrl,
    flyerUrl: event.flyerUrl,
    isSample: true,
    goingCount: 0,
    interestedCount: 0,
  }));
}

export function previewEvent(id: string) {
  return previewEvents().find((event) => event.id === id) ?? null;
}

export function previewItems(eventId?: string): AffiliateItem[] {
  const events = eventId ? sampleEvents.filter((event) => event.id === eventId) : sampleEvents;
  return events.flatMap((event) =>
    event.items.map((item, index) => ({
      id: `${event.id}-item-${index + 1}`,
      eventId: event.id,
      title: item.title,
      url: item.url,
      imageUrl: item.imageUrl,
      priceLabel: item.priceLabel,
      merchant: item.merchant,
      sortOrder: index,
    })),
  );
}

export function previewSettings(): Settings {
  return { ...sampleSettings };
}
