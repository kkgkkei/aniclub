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
  /** Explicit region; empty means derive it from venue/area. */
  region?: string;
  /** Content of the source X post, when known. */
  post?: PostContent | null;
  /** A few participants for the avatar stack on list cards. */
  faces?: Face[];
};

export type PostContent = {
  text: string;
  authorName: string;
  authorHandle: string;
  authorAvatar: string;
  createdAt: string;
  images: string[];
};

export type Face = {
  nickname: string;
  xHandle: string;
  avatarUrl: string;
};

export type Attendee = {
  nickname: string;
  xHandle: string;
  /** Profile image saved for signed-in X users; empty for guests. */
  avatarUrl: string;
  /** True when the person signed in with X (handle is verified). */
  verified: boolean;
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
  avatarUrl?: string;
};
