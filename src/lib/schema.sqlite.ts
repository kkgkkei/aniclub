import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const events = sqliteTable("events", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  eventDate: text("event_date").notNull(),
  openTime: text("open_time").notNull(),
  closeTime: text("close_time").notNull(),
  venue: text("venue").notNull(),
  area: text("area").notNull(),
  price: text("price").notNull().default(""),
  djs: text("djs").notNull().default("[]"),
  tags: text("tags").notNull().default("[]"),
  ticketUrl: text("ticket_url").notNull().default(""),
  flyerUrl: text("flyer_url").notNull().default(""),
  isSample: integer("is_sample").notNull().default(0),
  sourceUrl: text("source_url").notNull().default(""),
  postText: text("post_text").notNull().default(""),
  postAuthorName: text("post_author_name").notNull().default(""),
  postAuthorHandle: text("post_author_handle").notNull().default(""),
  postAuthorAvatar: text("post_author_avatar").notNull().default(""),
  postCreatedAt: text("post_created_at").notNull().default(""),
  postImages: text("post_images").notNull().default("[]"),
  region: text("region").notNull().default(""),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const affiliateItems = sqliteTable("affiliate_items", {
  id: text("id").primaryKey(),
  eventId: text("event_id").notNull(),
  title: text("title").notNull(),
  url: text("url").notNull(),
  imageUrl: text("image_url").notNull().default(""),
  priceLabel: text("price_label").notNull().default(""),
  merchant: text("merchant").notNull().default("other"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const rsvps = sqliteTable(
  "rsvps",
  {
    id: text("id").primaryKey(),
    eventId: text("event_id").notNull(),
    browserToken: text("browser_token").notNull(),
    nickname: text("nickname").notNull(),
    xHandle: text("x_handle").notNull().default(""),
    avatarUrl: text("avatar_url").notNull().default(""),
    status: text("status").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [uniqueIndex("rsvps_event_token").on(table.eventId, table.browserToken)],
);

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const rateLimits = sqliteTable("rate_limits", {
  bucket: text("bucket").primaryKey(),
  hits: integer("hits").notNull(),
  resetAt: integer("reset_at").notNull(),
});

export const comments = sqliteTable(
  "comments",
  {
    id: text("id").primaryKey(),
    eventId: text("event_id").notNull(),
    authorToken: text("author_token").notNull(),
    nickname: text("nickname").notNull(),
    xHandle: text("x_handle").notNull().default(""),
    avatarUrl: text("avatar_url").notNull().default(""),
    verified: integer("verified").notNull().default(0),
    body: text("body").notNull(),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [uniqueIndex("comments_event_author").on(table.eventId, table.authorToken)],
);
