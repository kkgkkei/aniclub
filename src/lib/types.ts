export type RsvpStatus = "going" | "interested";

export type EventRecord = {
  id: string;
  title: string;
  description: string;
  date: string;
  openTime: string;
  closeTime: string;
  venue: string;
  area: string;
  price: string;
  djs: string[];
  tags: string[];
  ticketUrl: string;
  flyerUrl: string;
  sourceUrl: string;
  goingCount: number;
  interestedCount: number;
};

export type Attendee = {
  nickname: string;
  xHandle: string;
  status: RsvpStatus;
  createdAt: string;
};

export type AffiliateItem = {
  id: string;
  eventId: string;
  title: string;
  url: string;
  imageUrl: string;
  priceLabel: string;
  merchant: "amazon" | "other";
  sortOrder: number;
};

export type AffiliateDraft = {
  title: string;
  url: string;
  imageUrl: string;
  priceLabel: string;
  merchant: "amazon" | "other";
};

export type EventDraft = {
  title: string;
  description: string;
  date: string;
  openTime: string;
  closeTime: string;
  venue: string;
  area: string;
  price: string;
  djs: string[];
  tags: string[];
  ticketUrl: string;
  flyerUrl: string;
  sourceUrl: string;
  items: AffiliateDraft[];
};

/** Real event rows written by the seed. Unknown fields stay empty strings. */
export type EventSeed = {
  id: string;
  title: string;
  description: string;
  date: string;
  openTime: string;
  closeTime: string;
  venue: string;
  area: string;
  price: string;
  djs: string[];
  tags: string[];
  ticketUrl: string;
  sourceUrl: string;
  /** サイト内の画像パス。無ければ空文字。 */
  flyerUrl?: string;
};

export type Settings = {
  amazonTag: string;
  a8Html: string;
  moshimoHtml: string;
  bannerTitle: string;
  bannerBody: string;
  bannerUrl: string;
  bannerImage: string;
};

export type Counts = { going: number; interested: number };

export type MineRsvp = {
  eventId: string;
  status: RsvpStatus;
  nickname: string;
  xHandle: string;
};
