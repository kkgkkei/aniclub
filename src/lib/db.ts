/* sqlite and postgres drizzle tables share one query path, so the bridge is loosely typed. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { and, asc, count, eq } from "drizzle-orm";
import { isPreviewBuild } from "./paths";
import { previewEvent, previewEvents, previewItems, previewSettings } from "./preview-data";
import { realEvents, SEED_VERSION, FLYER_VERSION } from "./real-events";
import postBackfill from "./post-backfill.json";
import { canonicalSource, similarTitle, titleKey, type IngestEvent } from "./ingest";
import type {
  AffiliateDraft,
  AffiliateItem,
  Attendee,
  Face,
  PostContent,
  Counts,
  EventDraft,
  EventRecord,
  MineRsvp,
  RsvpStatus,
  Settings,
} from "./types";

type Schema = {
  events: any;
  affiliateItems: any;
  rsvps: any;
  settings: any;
  rateLimits: any;
};

type Db = {
  select: (...args: any[]) => any;
  insert: (table: any) => any;
  update: (table: any) => any;
  delete: (table: any) => any;
};

type Ctx = { db: Db; s: Schema; kind: "sqlite" | "postgres" };

type SqlClient = {
  exec: (statement: string) => Promise<void>;
  all: (statement: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;
  close: () => Promise<void>;
};

const globalStore = globalThis as unknown as {
  anikura?: Ctx;
  anikuraBoot?: Promise<Ctx>;
  anikuraClose?: () => Promise<void>;
  anikuraMigrated?: boolean;
  anikuraSql?: SqlClient;
};

function toPg(statement: string) {
  let index = 0;
  return statement.replace(/\?/g, () => `$${++index}`);
}

function isPostgresUrl(url: string) {
  return url.startsWith("postgres://") || url.startsWith("postgresql://");
}

export function databaseKind(): "sqlite" | "postgres" {
  return isPostgresUrl(process.env.DATABASE_URL ?? "") ? "postgres" : "sqlite";
}

async function open(): Promise<{ ctx: Ctx; sql: SqlClient }> {
  const url = process.env.DATABASE_URL ?? "";
  if (isPostgresUrl(url) && process.env.ANICLUB_DB_HTTP === "1") {
    // Neon over HTTPS (port 443) for machines that cannot open TCP 5432.
    const { neon } = await import("@neondatabase/serverless");
    const { drizzle } = await import("drizzle-orm/neon-http");
    const schema = await import("./schema.pg");
    const client = neon(url);
    const s = pickSchema(schema);
    return {
      ctx: { db: drizzle(client, { schema: s }), s, kind: "postgres" },
      sql: {
        exec: async (statement) => {
          await client.query(statement);
        },
        all: async (statement, params = []) =>
          (await client.query(toPg(statement), params as never[])) as unknown as Record<string, unknown>[],
        close: async () => undefined,
      },
    };
  }
  if (isPostgresUrl(url)) {
    const postgres = (await import("postgres")).default;
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const schema = await import("./schema.pg");
    const client = postgres(url, {
      max: 1,
      prepare: false,
      ssl: /sslmode=disable/i.test(url) ? false : "require",
      idle_timeout: 20,
    });
    const s = pickSchema(schema);
    return {
      ctx: { db: drizzle(client, { schema: s }), s, kind: "postgres" },
      sql: {
        exec: async (statement) => {
          await client.unsafe(statement);
        },
        all: async (statement, params = []) =>
          (await client.unsafe(toPg(statement), params as never[])) as unknown as Record<string, unknown>[],
        close: async () => {
          await client.end({ timeout: 5 });
        },
      },
    };
  }
  if (process.env.VERCEL) {
    throw new Error(
      "DATABASE_URL に Postgres（Neon や Supabase）の接続文字列を設定してください。Vercel では SQLite に保存できません。",
    );
  }
  const { createClient } = await import("@libsql/client");
  const { drizzle } = await import("drizzle-orm/libsql");
  const schema = await import("./schema.sqlite");
  const { mkdirSync } = await import("node:fs");
  const dir = path.join(process.cwd(), "data");
  mkdirSync(dir, { recursive: true });
  const client = createClient({ url: `file:${path.join(dir, "anikura.db")}` });
  await client.execute("PRAGMA journal_mode = WAL");
  const s = pickSchema(schema);
  return {
    ctx: { db: drizzle(client, { schema: s }), s, kind: "sqlite" },
    sql: {
      exec: async (statement) => {
        await client.execute(statement);
      },
      all: async (statement, params = []) => {
        const result = await client.execute({ sql: statement, args: params as never[] });
        return result.rows as unknown as Record<string, unknown>[];
      },
      close: async () => {
        client.close();
      },
    },
  };
}

function pickSchema(schema: Schema): Schema {
  return {
    events: schema.events,
    affiliateItems: schema.affiliateItems,
    rsvps: schema.rsvps,
    settings: schema.settings,
    rateLimits: schema.rateLimits,
  };
}

async function connect() {
  if (globalStore.anikura) return globalStore.anikura;
  if (!globalStore.anikuraBoot) {
    globalStore.anikuraBoot = open()
      .then(async ({ ctx, sql }) => {
        globalStore.anikuraClose = sql.close;
        migratedTags = await applyMigrations(sql);
        globalStore.anikuraSql = sql;
        globalStore.anikura = ctx;
        globalStore.anikuraMigrated = true;
        return ctx;
      })
      .catch((error) => {
        globalStore.anikuraBoot = undefined;
        throw error;
      });
  }
  return globalStore.anikuraBoot;
}

async function applyMigrations(sql: SqlClient) {
  await sql.exec(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      hash TEXT NOT NULL,
      applied_at TEXT NOT NULL
    )`,
  );
  const journalPath = path.join(process.cwd(), "drizzle", "meta", "_journal.json");
  const journal = JSON.parse(readFileSync(journalPath, "utf8")) as {
    entries: { tag: string }[];
  };
  const appliedRows = await sql.all("SELECT id FROM schema_migrations");
  const applied = new Set(appliedRows.map((row) => String(row.id)));
  const fresh: string[] = [];
  for (const entry of journal.entries) {
    if (applied.has(entry.tag)) continue;
    const filePath = path.join(process.cwd(), "drizzle", `${entry.tag}.sql`);
    const file = readFileSync(filePath, "utf8");
    const statements = file
      .split("--> statement-breakpoint")
      .map((statement) => statement.trim())
      .filter(Boolean);
    for (const statement of statements) await sql.exec(statement);
    const hash = createHash("sha256").update(file).digest("hex");
    await sql.all("INSERT INTO schema_migrations (id, hash, applied_at) VALUES (?, ?, ?)", [
      entry.tag,
      hash,
      new Date().toISOString(),
    ]);
    fresh.push(entry.tag);
  }
  return fresh;
}

let migratedTags: string[] = [];
let lastSeed: "inserted" | "skipped" = "skipped";

export async function migrateDatabase() {
  await connect();
  return migratedTags;
}

export async function seedDatabase() {
  const ctx = await connect();
  lastSeed = await seedIfNeeded(ctx);
  return lastSeed;
}

export async function closeDatabase() {
  await globalStore.anikuraClose?.();
  globalStore.anikura = undefined;
  globalStore.anikuraBoot = undefined;
  globalStore.anikuraClose = undefined;
  globalStore.anikuraMigrated = undefined;
}

let seeding: Promise<"inserted" | "skipped"> | null = null;

function getCtx() {
  return connect().then(async (ctx) => {
    seeding ??= seedIfNeeded(ctx).then((result) => {
      lastSeed = result;
      return result;
    });
    await seeding;
    return ctx;
  });
}

function parseJson(value: unknown) {
  if (Array.isArray(value)) return value.filter((item) => typeof item === "string");
  try {
    const parsed = JSON.parse(String(value ?? "[]"));
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function mapEvent(row: any, counts: Counts): EventRecord {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? "",
    date: row.eventDate,
    openTime: row.openTime,
    closeTime: row.closeTime,
    venue: row.venue,
    area: row.area,
    price: row.price ?? "",
    djs: parseJson(row.djs),
    tags: parseJson(row.tags),
    ticketUrl: row.ticketUrl ?? "",
    flyerUrl: row.flyerUrl ?? "",
    sourceUrl: row.sourceUrl ?? "",
    region: row.region ?? "",
    post: mapPost(row),
    goingCount: counts.going,
    interestedCount: counts.interested,
  };
}

function mapPost(row: any): PostContent | null {
  if (!row.postText) return null;
  let images: string[] = [];
  try {
    const parsed = JSON.parse(row.postImages || "[]");
    if (Array.isArray(parsed)) images = parsed.filter((u) => typeof u === "string");
  } catch {
    images = [];
  }
  return {
    text: row.postText,
    authorName: row.postAuthorName ?? "",
    authorHandle: row.postAuthorHandle ?? "",
    authorAvatar: row.postAuthorAvatar ?? "",
    createdAt: row.postCreatedAt ?? "",
    images,
  };
}

function mapItem(row: any): AffiliateItem {
  return {
    id: row.id,
    eventId: row.eventId,
    title: row.title,
    url: row.url,
    imageUrl: row.imageUrl ?? "",
    priceLabel: row.priceLabel ?? "",
    merchant: row.merchant === "amazon" ? "amazon" : "other",
    sortOrder: Number(row.sortOrder ?? 0),
  };
}


/**
 * One entry per person: rows are the same person when they share an X user id (x-<id> token)
 * or the same X handle. The X-login row wins over a guest copy.
 */
function samePerson(a: { xHandle?: unknown; nickname?: unknown }, b: { xHandle?: unknown; nickname?: unknown }) {
  const ha = String(a.xHandle ?? "").toLowerCase();
  const hb = String(b.xHandle ?? "").toLowerCase();
  return Boolean(ha && hb && ha === hb);
}

function dedupePeopleByEvent<T extends { eventId: string; status?: unknown; browserToken?: unknown; xHandle?: unknown }>(rows: T[]): T[] {
  const groups = new Map<string, T[]>();
  for (const row of rows) groups.set(row.eventId, [...(groups.get(row.eventId) ?? []), row]);
  return [...groups.values()].flatMap((group) => dedupePeople(group));
}

function dedupePeople<T extends { browserToken?: unknown; xHandle?: unknown }>(rows: T[]): T[] {
  const keyOf = (row: T) => {
    const h = String(row.xHandle ?? "").trim().replace(/^@/, "").toLowerCase();
    return h ? "h:" + h : "t:" + String(row.browserToken ?? "");
  };
  const chosen = new Map<string, T>();
  for (const row of rows) {
    const key = keyOf(row);
    const prev = chosen.get(key);
    if (!prev || (!String(prev.browserToken ?? "").startsWith("x-") && String(row.browserToken ?? "").startsWith("x-"))) chosen.set(key, row);
  }
  const keep = new Set(chosen.values());
  return rows.filter((row) => keep.has(row));
}

function mapAttendee(row: any): Attendee {
  return {
    nickname: row.nickname,
    xHandle: row.xHandle ?? "",
    avatarUrl: row.avatarUrl ?? "",
    verified: String(row.browserToken ?? "").startsWith("x-"),
    status: row.status === "interested" ? "interested" : "going",
    createdAt: row.createdAt,
  };
}

async function countMap(ctx: Ctx) {
  const rows = await ctx.db
    .select({
      eventId: ctx.s.rsvps.eventId,
      status: ctx.s.rsvps.status,
      browserToken: ctx.s.rsvps.browserToken,
      xHandle: ctx.s.rsvps.xHandle,
    })
    .from(ctx.s.rsvps);
  const map = new Map<string, Counts>();
  for (const row of dedupePeopleByEvent(rows)) {
    const current = map.get(row.eventId) ?? { going: 0, interested: 0 };
    if (row.status === "interested") current.interested += 1;
    else current.going += 1;
    map.set(row.eventId, current);
  }
  return map;
}

async function upsertSetting(ctx: Ctx, key: string, value: string) {
  await ctx.db
    .insert(ctx.s.settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: ctx.s.settings.key, set: { value } });
}

async function seedIfNeeded(ctx: Ctx): Promise<"inserted" | "skipped"> {
  // Real events are inserted once per SEED_VERSION. Existing rows are never touched,
  // so edits made in /admin survive later builds; bump SEED_VERSION to add new seeds.
  const seeded = await ctx.db
    .select()
    .from(ctx.s.settings)
    .where(eq(ctx.s.settings.key, "seed_version"));
  if (seeded[0]?.value === SEED_VERSION) {
    await applyFlyers(ctx);
    await applyPosts(ctx);
    return "skipped";
  }
  const now = new Date().toISOString();
  for (const event of realEvents) {
    await ctx.db
      .insert(ctx.s.events)
      .values({
        id: event.id,
        title: event.title,
        description: event.description,
        eventDate: event.date,
        openTime: event.openTime,
        closeTime: event.closeTime,
        venue: event.venue,
        area: event.area,
        price: event.price,
        djs: JSON.stringify(event.djs),
        tags: JSON.stringify(event.tags),
        ticketUrl: event.ticketUrl,
        flyerUrl: event.flyerUrl ?? "",
        sourceUrl: event.sourceUrl,
        isSample: 0,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing({ target: ctx.s.events.id });
  }
  await upsertSetting(ctx, "seed_version", SEED_VERSION);
  await applyFlyers(ctx);
  await applyPosts(ctx);
  return "inserted";
}

async function applyFlyers(ctx: Ctx) {
  // Fill in flyer images only where the row has none, so flyers set in /admin are kept.
  const done = await ctx.db
    .select()
    .from(ctx.s.settings)
    .where(eq(ctx.s.settings.key, "flyer_version"));
  if (done[0]?.value === FLYER_VERSION) return;
  for (const event of realEvents) {
    if (!event.flyerUrl) continue;
    await ctx.db
      .update(ctx.s.events)
      .set({ flyerUrl: event.flyerUrl })
      .where(and(eq(ctx.s.events.id, event.id), eq(ctx.s.events.flyerUrl, "")));
  }
  await upsertSetting(ctx, "flyer_version", FLYER_VERSION);
}

/** Bump when src/lib/post-backfill.json gains posts. Fills only rows that have no post text yet. */
const POSTS_VERSION = "2026-12-15-posts1";

async function applyPosts(ctx: Ctx) {
  const done = await ctx.db.select().from(ctx.s.settings).where(eq(ctx.s.settings.key, "posts_version"));
  if (done[0]?.value === POSTS_VERSION) return;
  for (const [id, post] of Object.entries(postBackfill as Record<string, any>)) {
    await ctx.db
      .update(ctx.s.events)
      .set({
        postText: post.text,
        postAuthorName: post.authorName,
        postAuthorHandle: post.authorHandle,
        postAuthorAvatar: post.authorAvatar,
        postCreatedAt: post.createdAt,
        postImages: JSON.stringify(post.images ?? []),
      })
      .where(and(eq(ctx.s.events.id, id), eq(ctx.s.events.postText, "")));
  }
  await upsertSetting(ctx, "posts_version", POSTS_VERSION);
}

const emptySettings = (): Settings => ({
  amazonTag: "",
  a8Html: "",
  moshimoHtml: "",
  bannerTitle: "",
  bannerBody: "",
  bannerUrl: "",
  bannerImage: "",
});

export async function listEvents() {
  if (isPreviewBuild()) return previewEvents();
  const ctx = await getCtx();
  const [rows, counts] = await Promise.all([
    ctx.db.select().from(ctx.s.events).orderBy(asc(ctx.s.events.eventDate), asc(ctx.s.events.openTime)),
    countMap(ctx),
  ]);
  const faces = await faceMap(ctx);
  return rows.map((row: any) => ({
    ...mapEvent(row, counts.get(row.id) ?? { going: 0, interested: 0 }),
    faces: faces.get(row.id) ?? [],
  }));
}

async function faceMap(ctx: Ctx) {
  const rows = await ctx.db
    .select({
      eventId: ctx.s.rsvps.eventId,
      nickname: ctx.s.rsvps.nickname,
      xHandle: ctx.s.rsvps.xHandle,
      avatarUrl: ctx.s.rsvps.avatarUrl,
      status: ctx.s.rsvps.status,
      createdAt: ctx.s.rsvps.createdAt,
    })
    .from(ctx.s.rsvps)
    .orderBy(asc(ctx.s.rsvps.createdAt));
  const map = new Map<string, Face[]>();
  for (const status of ["going", "interested"]) {
    for (const row of rows) {
      if (row.status !== status) continue;
      const list = map.get(row.eventId) ?? [];
      if (list.some((f) => samePerson(f, row))) continue;
      if (list.length < 4) list.push({ nickname: row.nickname, xHandle: row.xHandle ?? "", avatarUrl: row.avatarUrl ?? "" });
      map.set(row.eventId, list);
    }
  }
  return map;
}

export async function getEvent(id: string) {
  if (isPreviewBuild()) return previewEvent(id);
  const ctx = await getCtx();
  const rows = await ctx.db.select().from(ctx.s.events).where(eq(ctx.s.events.id, id));
  if (!rows[0]) return null;
  const counts = await countMap(ctx);
  return mapEvent(rows[0], counts.get(id) ?? { going: 0, interested: 0 });
}

export async function listAttendees(eventId: string): Promise<Attendee[]> {
  if (isPreviewBuild()) return [];
  const ctx = await getCtx();
  const rows = await ctx.db
    .select()
    .from(ctx.s.rsvps)
    .where(eq(ctx.s.rsvps.eventId, eventId))
    .orderBy(asc(ctx.s.rsvps.createdAt));
  return dedupePeople(rows)
    .map(mapAttendee)
    .sort((a: Attendee, b: Attendee) => {
      if (a.status !== b.status) return a.status === "going" ? -1 : 1;
      return a.createdAt.localeCompare(b.createdAt);
    });
}

export async function listAffiliateItems(eventId?: string) {
  if (isPreviewBuild()) return previewItems(eventId);
  const ctx = await getCtx();
  const rows = eventId
    ? await ctx.db
        .select()
        .from(ctx.s.affiliateItems)
        .where(eq(ctx.s.affiliateItems.eventId, eventId))
        .orderBy(asc(ctx.s.affiliateItems.sortOrder))
    : await ctx.db.select().from(ctx.s.affiliateItems).orderBy(asc(ctx.s.affiliateItems.sortOrder));
  return rows.map(mapItem);
}

export async function getSettings(): Promise<Settings> {
  if (isPreviewBuild()) {
    const settings = previewSettings();
    const envTag = process.env.AMAZON_ASSOCIATE_TAG?.trim() ?? "";
    if (/^[A-Za-z0-9_-]{1,40}$/.test(envTag)) settings.amazonTag = envTag;
    return settings;
  }
  const ctx = await getCtx();
  const rows = await ctx.db.select().from(ctx.s.settings);
  const settings = emptySettings();
  for (const row of rows) {
    if (row.key in settings) {
      settings[row.key as keyof Settings] = String(row.value ?? "");
    }
  }
  const envTag = process.env.AMAZON_ASSOCIATE_TAG?.trim() ?? "";
  if (/^[A-Za-z0-9_-]{1,40}$/.test(envTag)) settings.amazonTag = envTag;
  return settings;
}

async function replaceItems(ctx: Ctx, eventId: string, items: AffiliateDraft[]) {
  await ctx.db.delete(ctx.s.affiliateItems).where(eq(ctx.s.affiliateItems.eventId, eventId));
  for (const [index, item] of items.entries()) {
    await ctx.db.insert(ctx.s.affiliateItems).values({
      id: crypto.randomUUID(),
      eventId,
      title: item.title,
      url: item.url,
      imageUrl: item.imageUrl,
      priceLabel: item.priceLabel,
      merchant: item.merchant,
      sortOrder: index,
    });
  }
}

function eventValues(draft: EventDraft, now: string, createdAt = now) {
  return {
    title: draft.title,
    description: draft.description,
    eventDate: draft.date,
    openTime: draft.openTime,
    closeTime: draft.closeTime,
    venue: draft.venue,
    area: draft.area,
    price: draft.price,
    djs: JSON.stringify(draft.djs),
    tags: JSON.stringify(draft.tags),
    ticketUrl: draft.ticketUrl,
    flyerUrl: draft.flyerUrl,
    sourceUrl: draft.sourceUrl,
    createdAt,
    updatedAt: now,
  };
}

export async function createEvent(draft: EventDraft) {
  const ctx = await getCtx();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await ctx.db.insert(ctx.s.events).values({ id, ...eventValues(draft, now) });
  await replaceItems(ctx, id, draft.items);
  return getEvent(id);
}

export async function updateEvent(id: string, draft: EventDraft) {
  const ctx = await getCtx();
  const current = await ctx.db.select().from(ctx.s.events).where(eq(ctx.s.events.id, id));
  if (!current[0]) return null;
  const now = new Date().toISOString();
  await ctx.db
    .update(ctx.s.events)
    .set(eventValues(draft, now, current[0].createdAt))
    .where(eq(ctx.s.events.id, id));
  await replaceItems(ctx, id, draft.items);
  return getEvent(id);
}

export async function deleteEvent(id: string) {
  const ctx = await getCtx();
  const current = await ctx.db.select({ id: ctx.s.events.id }).from(ctx.s.events).where(eq(ctx.s.events.id, id));
  if (!current[0]) return false;
  await ctx.db.delete(ctx.s.affiliateItems).where(eq(ctx.s.affiliateItems.eventId, id));
  await ctx.db.delete(ctx.s.rsvps).where(eq(ctx.s.rsvps.eventId, id));
  await ctx.db.delete(ctx.s.events).where(eq(ctx.s.events.id, id));
  return true;
}

export async function saveSettings(next: Settings) {
  const ctx = await getCtx();
  for (const [key, value] of Object.entries(next)) {
    await upsertSetting(ctx, key, value);
  }
}

async function snapshot(eventId: string) {
  const event = await getEvent(eventId);
  const attendees = await listAttendees(eventId);
  return {
    counts: {
      going: event?.goingCount ?? 0,
      interested: event?.interestedCount ?? 0,
    },
    attendees,
  };
}

export async function upsertRsvp(input: {
  eventId: string;
  token: string;
  nickname: string;
  xHandle: string;
  avatarUrl?: string;
  status: RsvpStatus;
  /** Guest browser token (sent even when signed in), used to recognise the same person after logout. */
  browserToken?: string | null;
  signedIn?: boolean;
}) {
  const ctx = await getCtx();
  const event = await ctx.db
    .select({ id: ctx.s.events.id })
    .from(ctx.s.events)
    .where(eq(ctx.s.events.id, input.eventId));
  if (!event[0]) return null;
  const tokens = [input.token];
  let linked: { xUserId: string; xHandle: string } | null = null;
  if (input.browserToken) {
    if (input.signedIn && input.token.startsWith("x-")) {
      await linkBrowser(input.browserToken, input.token.slice(2), input.xHandle);
    } else if (!input.signedIn) {
      linked = await linkedXUser(input.browserToken);
      if (linked) tokens.push("x-" + linked.xUserId);
    }
  }
  const own = await findOwnRsvp(input.eventId, tokens, input.signedIn ? "" : input.xHandle || linked?.xHandle || "");
  if (own && own.browserToken !== input.token) {
    // Same person already has an RSVP under another token (e.g. X login before logout): update it.
    const verified = String(own.browserToken).startsWith("x-");
    await ctx.db
      .update(ctx.s.rsvps)
      .set(
        verified
          ? { status: input.status }
          : { status: input.status, nickname: input.nickname, xHandle: input.xHandle },
      )
      .where(eq(ctx.s.rsvps.id, own.id));
    return snapshot(input.eventId);
  }
  await ctx.db
    .insert(ctx.s.rsvps)
    .values({
      id: crypto.randomUUID(),
      eventId: input.eventId,
      browserToken: input.token,
      nickname: input.nickname,
      xHandle: input.xHandle,
      avatarUrl: input.avatarUrl ?? "",
      status: input.status,
      createdAt: new Date().toISOString(),
    })
    .onConflictDoUpdate({
      target: [ctx.s.rsvps.eventId, ctx.s.rsvps.browserToken],
      set: {
        nickname: input.nickname,
        xHandle: input.xHandle,
        avatarUrl: input.avatarUrl ?? "",
        status: input.status,
      },
    });
  return snapshot(input.eventId);
}

async function visitorTokens(token: string, browserToken?: string | null) {
  const tokens = [token];
  if (browserToken) {
    if (browserToken !== token) tokens.push(browserToken);
    const linked = await linkedXUser(browserToken);
    if (linked && !tokens.includes("x-" + linked.xUserId)) tokens.push("x-" + linked.xUserId);
  }
  return tokens;
}

export async function deleteRsvp(eventId: string, token: string, browserToken?: string | null) {
  const ctx = await getCtx();
  const tokens = await visitorTokens(token, browserToken);
  for (const t of tokens) {
    await ctx.db
      .delete(ctx.s.rsvps)
      .where(and(eq(ctx.s.rsvps.eventId, eventId), eq(ctx.s.rsvps.browserToken, t)));
  }
  return snapshot(eventId);
}

export async function listMine(token: string, browserToken?: string | null): Promise<MineRsvp[]> {
  const ctx = await getCtx();
  const tokens = await visitorTokens(token, browserToken);
  const out = new Map<string, MineRsvp>();
  // Later tokens only fill events not already covered by the primary token.
  for (const t of tokens) {
    const rows = await ctx.db.select().from(ctx.s.rsvps).where(eq(ctx.s.rsvps.browserToken, t));
    for (const row of rows) {
      if (out.has(row.eventId)) continue;
      out.set(row.eventId, {
        eventId: row.eventId,
        status: row.status === "interested" ? "interested" : "going",
        nickname: row.nickname,
        xHandle: row.xHandle ?? "",
        avatarUrl: row.avatarUrl ?? "",
      });
    }
  }
  return [...out.values()];
}

export async function consumeRate(bucket: string, limit: number, windowMs: number) {
  const ctx = await getCtx();
  const now = Date.now();
  const rows = await ctx.db.select().from(ctx.s.rateLimits).where(eq(ctx.s.rateLimits.bucket, bucket));
  const current = rows[0];
  if (!current || Number(current.resetAt) <= now) {
    await ctx.db
      .insert(ctx.s.rateLimits)
      .values({ bucket, hits: 1, resetAt: now + windowMs })
      .onConflictDoUpdate({
        target: ctx.s.rateLimits.bucket,
        set: { hits: 1, resetAt: now + windowMs },
      });
    return true;
  }
  if (Number(current.hits) >= limit) return false;
  await ctx.db
    .update(ctx.s.rateLimits)
    .set({ hits: Number(current.hits) + 1 })
    .where(eq(ctx.s.rateLimits.bucket, bucket));
  return true;
}

export type IngestReport = {
  inserted: { id: string; title: string; date: string }[];
  updated: { id: string; title: string; date: string; fields: string[] }[];
  unchanged: { id: string; title: string; date: string }[];
  /** Incoming events matched to an existing row on the same date by similar title (not inserted). */
  merged: { id: string; title: string; date: string; incomingTitle: string; fields: string[] }[];
  past: number;
};

/**
 * Upserts events straight into the database (no redeploy needed). Matches an existing row by
 * id, then by source post URL, then by title + date. Existing values are only replaced by
 * non-empty ones from the file, so a sparse update never blanks a field. A flyer is only set
 * when the row has none (flyers uploaded or edited earlier are kept).
 */
export async function ingestEvents(events: IngestEvent[], options: { dryRun?: boolean; today: string }): Promise<IngestReport> {
  const ctx = await getCtx();
  const rows: any[] = await ctx.db.select().from(ctx.s.events);
  const byId = new Map<string, any>();
  const bySource = new Map<string, any>();
  const byTitle = new Map<string, any>();
  const index = (row: any) => {
    byId.set(row.id, row);
    if (row.sourceUrl) bySource.set(canonicalSource(row.sourceUrl), row);
    byTitle.set(titleKey(row.title, row.eventDate), row);
  };
  rows.forEach(index);
  const report: IngestReport = { inserted: [], updated: [], unchanged: [], merged: [], past: 0 };
  const now = new Date().toISOString();
  for (const event of events) {
    if (event.date < options.today) report.past += 1;
    let found =
      (event.id ? byId.get(event.id) : undefined) ??
      (event.sourceUrl ? bySource.get(canonicalSource(event.sourceUrl)) : undefined) ??
      byTitle.get(titleKey(event.title, event.date));
    // Same date + similar title (case / width / kana-vs-Latin / vol. suffix insensitive, containment):
    // treat as the same event instead of inserting a duplicate.
    let similar = false;
    if (!found) {
      found = rows.find((row) => row.eventDate === event.date && similarTitle(row.title, event.title));
      if (found) similar = true;
    }
    const post = event.post;
    const wanted: Record<string, unknown> = {
      title: event.title,
      eventDate: event.date,
      openTime: event.openTime,
      closeTime: event.closeTime,
      venue: event.venue,
      area: event.area,
      region: event.region,
      price: event.price,
      description: event.description,
      djs: event.djs.length ? JSON.stringify(event.djs) : "",
      tags: event.tags.length ? JSON.stringify(event.tags) : "",
      ticketUrl: event.ticketUrl,
      sourceUrl: event.sourceUrl,
      flyerUrl: event.flyerUrl,
      postText: post?.text ?? "",
      postAuthorName: post?.authorName ?? "",
      postAuthorHandle: post?.authorHandle ?? "",
      postAuthorAvatar: post?.authorAvatar ?? "",
      postCreatedAt: post?.createdAt ?? "",
      postImages: post?.images.length ? JSON.stringify(post.images) : "",
    };
    const summary = { id: found?.id ?? event.id, title: event.title, date: event.date };
    if (!found) {
      const id = event.id || "ing-" + createHash("sha1").update(titleKey(event.title, event.date)).digest("hex").slice(0, 16);
      summary.id = id;
      report.inserted.push(summary);
      const pending = options.dryRun;
      const values = {
        id,
        title: event.title,
        description: event.description,
        eventDate: event.date,
        openTime: event.openTime,
        closeTime: event.closeTime,
        venue: event.venue,
        area: event.area,
        region: event.region,
        price: event.price,
        djs: JSON.stringify(event.djs),
        tags: JSON.stringify(event.tags),
        ticketUrl: event.ticketUrl,
        flyerUrl: event.flyerUrl,
        sourceUrl: event.sourceUrl,
        postText: wanted.postText as string,
        postAuthorName: wanted.postAuthorName as string,
        postAuthorHandle: wanted.postAuthorHandle as string,
        postAuthorAvatar: wanted.postAuthorAvatar as string,
        postCreatedAt: wanted.postCreatedAt as string,
        postImages: (wanted.postImages as string) || "[]",
        isSample: 0,
        createdAt: now,
        updatedAt: now,
      };
      if (!pending) await ctx.db.insert(ctx.s.events).values(values);
      rows.push({ ...values });
      index({ ...values });
      continue;
    }
    const patch: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(wanted)) {
      if (value === "" || value === undefined) continue;
      if (key === "flyerUrl" && found.flyerUrl) continue;
      if (key === "sourceUrl" && found.sourceUrl && canonicalSource(found.sourceUrl) === canonicalSource(String(value))) continue;
      // Similar-title match: only fill fields that are empty on the existing row, so the
      // kept event keeps its own title, source post and details.
      if (similar && found[key] && found[key] !== "[]") continue;
      if (found[key] !== value) patch[key] = value;
    }
    const fields = Object.keys(patch);
    if (similar) {
      report.merged.push({ id: found.id, title: found.title, date: found.eventDate, incomingTitle: event.title, fields });
      if (fields.length && !options.dryRun) {
        await ctx.db.update(ctx.s.events).set({ ...patch, updatedAt: now }).where(eq(ctx.s.events.id, found.id));
        Object.assign(found, patch);
        index(found);
      }
      continue;
    }
    if (!fields.length) {
      report.unchanged.push(summary);
      continue;
    }
    report.updated.push({ ...summary, fields });
    if (options.dryRun) continue;
    await ctx.db.update(ctx.s.events).set({ ...patch, updatedAt: now }).where(eq(ctx.s.events.id, found.id));
    Object.assign(found, patch);
    index(found);
  }
  return report;
}

// ---- browser <-> X account links (avoid duplicate RSVPs after logging out) -----------------

async function rawSql(): Promise<SqlClient> {
  await getCtx();
  return globalStore.anikuraSql!;
}

/** Remembers that this browser (guest token) belongs to the X user who is logged in. */
export async function linkBrowser(browserToken: string, xUserId: string, xHandle: string) {
  const sql = await rawSql();
  await sql.all(
    "INSERT INTO browser_links (browser_token, x_user_id, x_handle, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT (browser_token) DO UPDATE SET x_user_id = excluded.x_user_id, x_handle = excluded.x_handle, updated_at = excluded.updated_at",
    [browserToken, xUserId, xHandle.toLowerCase(), new Date().toISOString()],
  );
}

export async function linkedXUser(browserToken: string): Promise<{ xUserId: string; xHandle: string } | null> {
  const sql = await rawSql();
  const rows = await sql.all("SELECT x_user_id, x_handle FROM browser_links WHERE browser_token = ?", [browserToken]);
  return rows[0] ? { xUserId: String(rows[0].x_user_id), xHandle: String(rows[0].x_handle ?? "") } : null;
}

/**
 * Moves RSVPs made as a guest from this browser into the X user's RSVPs (one per event).
 * When the X user already has an RSVP for the event, the guest copy is dropped.
 */
export async function mergeGuestRsvps(browserToken: string, xUserId: string) {
  const ctx = await getCtx();
  const xToken = "x-" + xUserId;
  const guest = await ctx.db.select().from(ctx.s.rsvps).where(eq(ctx.s.rsvps.browserToken, browserToken));
  const changed: string[] = [];
  for (const row of guest) {
    const mine = await ctx.db
      .select({ id: ctx.s.rsvps.id })
      .from(ctx.s.rsvps)
      .where(and(eq(ctx.s.rsvps.eventId, row.eventId), eq(ctx.s.rsvps.browserToken, xToken)));
    if (mine[0]) {
      await ctx.db.delete(ctx.s.rsvps).where(eq(ctx.s.rsvps.id, row.id));
    } else {
      await ctx.db.update(ctx.s.rsvps).set({ browserToken: xToken }).where(eq(ctx.s.rsvps.id, row.id));
    }
    changed.push(row.eventId);
  }
  return changed;
}

type RsvpRow = { id: string; browserToken: string; xHandle: string; nickname: string };

/**
 * Finds the RSVP this visitor already has for an event: by token, by the X account linked to
 * this browser, or by the same X handle (a guest typing the handle of an existing participant).
 */
async function findOwnRsvp(eventId: string, tokens: string[], handle: string): Promise<RsvpRow | null> {
  const ctx = await getCtx();
  const rows: any[] = await ctx.db.select().from(ctx.s.rsvps).where(eq(ctx.s.rsvps.eventId, eventId)).orderBy(asc(ctx.s.rsvps.createdAt));
  for (const token of tokens) {
    const hit = rows.find((r) => r.browserToken === token);
    if (hit) return hit;
  }
  const h = handle.trim().replace(/^@/, "").toLowerCase();
  if (h) {
    const hits = rows.filter((r) => String(r.xHandle ?? "").toLowerCase() === h);
    // Prefer the X-login row.
    return hits.find((r) => String(r.browserToken).startsWith("x-")) ?? hits[0] ?? null;
  }
  return null;
}
