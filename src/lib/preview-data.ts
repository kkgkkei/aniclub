import { realEvents } from "./real-events";
import type { AffiliateItem, EventRecord, Settings } from "./types";

export function previewEvents(): EventRecord[] {
  return realEvents.map((event) => ({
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
    flyerUrl: event.flyerUrl ?? "",
    sourceUrl: event.sourceUrl,
    goingCount: 0,
    interestedCount: 0,
  }));
}

export function previewEvent(id: string) {
  return previewEvents().find((event) => event.id === id) ?? null;
}

export function previewItems(eventId?: string): AffiliateItem[] {
  void eventId;
  return [];
}

export function previewSettings(): Settings {
  return {
    amazonTag: "",
    a8Html: "",
    moshimoHtml: "",
    bannerTitle: "",
    bannerBody: "",
    bannerUrl: "",
    bannerImage: "",
  };
}
