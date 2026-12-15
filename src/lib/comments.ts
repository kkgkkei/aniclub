import { eventEnded } from "@/lib/format";
import { getEvent } from "@/lib/db";

export const COMMENT_MAX = 280;

export type CommentView = {
  id: string;
  nickname: string;
  xHandle: string;
  avatarUrl: string;
  verified: boolean;
  body: string;
  createdAt: string;
  updatedAt: string;
  mine: boolean;
};

export type AdminComment = CommentView & { eventId: string; eventTitle: string; eventDate: string };

type Sql = { all: (statement: string, params?: unknown[]) => Promise<Record<string, unknown>[]> };

async function sql(): Promise<Sql> {
  const db = await import("@/lib/db");
  // Ensure connection + migrations (creates the comments table on first use).
  await db.migrateDatabase();
  const g = globalThis as unknown as { anikuraSql?: Sql };
  if (!g.anikuraSql) throw new Error("db unavailable");
  return g.anikuraSql;
}

/** The RSVP identity of the current visitor: X account token when signed in, else the browser token. */
export type Identity = { token: string; signedIn: boolean; name: string; username: string; image: string };

function view(row: Record<string, unknown>, viewer: string | null): CommentView {
  return {
    id: String(row.id),
    nickname: String(row.nickname ?? ""),
    xHandle: String(row.x_handle ?? ""),
    avatarUrl: String(row.avatar_url ?? ""),
    verified: Number(row.verified ?? 0) === 1,
    body: String(row.body ?? ""),
    createdAt: String(row.created_at ?? ""),
    updatedAt: String(row.updated_at ?? ""),
    mine: Boolean(viewer && row.author_token === viewer),
  };
}

export async function listComments(eventId: string, viewer: string | null): Promise<CommentView[]> {
  const s = await sql();
  const rows = await s.all("SELECT * FROM comments WHERE event_id = ? ORDER BY created_at DESC", [eventId]);
  return rows.map((row) => view(row, viewer));
}

/** JOIN RSVP of this identity on the event, if any. */
async function joinRsvp(eventId: string, token: string) {
  const s = await sql();
  const rows = await s.all(
    "SELECT nickname, x_handle, avatar_url, status FROM rsvps WHERE event_id = ? AND browser_token = ? LIMIT 1",
    [eventId, token],
  );
  return rows[0] ?? null;
}

export type Eligibility = { ok: true; nickname: string; xHandle: string; avatarUrl: string } | { ok: false; reason: string; status: number };

export async function commentEligibility(eventId: string, who: Identity | null): Promise<Eligibility> {
  const event = await getEvent(eventId);
  if (!event) return { ok: false, reason: "イベントが見つかりません。", status: 404 };
  if (!eventEnded(event)) return { ok: false, reason: "感想はイベントが終わってから書けます。", status: 403 };
  if (!who) return { ok: false, reason: "JOIN した人だけが感想を書けます。", status: 403 };
  const rsvp = await joinRsvp(eventId, who.token);
  if (!rsvp || rsvp.status !== "going") return { ok: false, reason: "このイベントに JOIN した人だけが感想を書けます。", status: 403 };
  if (who.signedIn) return { ok: true, nickname: who.name || String(rsvp.nickname), xHandle: who.username, avatarUrl: who.image || String(rsvp.avatar_url ?? "") };
  return { ok: true, nickname: String(rsvp.nickname), xHandle: String(rsvp.x_handle ?? ""), avatarUrl: String(rsvp.avatar_url ?? "") };
}

export function parseCommentBody(value: unknown): { body: string } | { error: string } {
  if (typeof value !== "string") return { error: "感想を入力してください。" };
  const body = value.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim();
  if (!body) return { error: "感想を入力してください。" };
  if (Array.from(body).length > COMMENT_MAX) return { error: "感想は" + COMMENT_MAX + "文字までです。" };
  return { body };
}

export async function createComment(eventId: string, who: Identity, profile: { nickname: string; xHandle: string; avatarUrl: string }, body: string) {
  const s = await sql();
  const existing = await s.all("SELECT id FROM comments WHERE event_id = ? AND author_token = ?", [eventId, who.token]);
  if (existing[0]) return null;
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  await s.all(
    "INSERT INTO comments (id, event_id, author_token, nickname, x_handle, avatar_url, verified, body, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (event_id, author_token) DO NOTHING",
    [id, eventId, who.token, profile.nickname, profile.xHandle, profile.avatarUrl, who.signedIn ? 1 : 0, body, now, now],
  );
  return id;
}

export async function updateOwnComment(eventId: string, who: Identity, body: string) {
  const s = await sql();
  const rows = await s.all("SELECT id FROM comments WHERE event_id = ? AND author_token = ?", [eventId, who.token]);
  if (!rows[0]) return false;
  await s.all("UPDATE comments SET body = ?, updated_at = ? WHERE id = ?", [body, new Date().toISOString(), String(rows[0].id)]);
  return true;
}

export async function deleteOwnComment(eventId: string, who: Identity) {
  const s = await sql();
  await s.all("DELETE FROM comments WHERE event_id = ? AND author_token = ?", [eventId, who.token]);
}

export async function adminListComments(limit = 100): Promise<AdminComment[]> {
  const s = await sql();
  const rows = await s.all(
    "SELECT c.*, e.title AS event_title, e.event_date AS event_date FROM comments c LEFT JOIN events e ON e.id = c.event_id ORDER BY c.created_at DESC LIMIT ?",
    [limit],
  );
  return rows.map((row) => ({
    ...view(row, null),
    eventId: String(row.event_id),
    eventTitle: String(row.event_title ?? ""),
    eventDate: String(row.event_date ?? ""),
  }));
}

export async function adminDeleteComment(id: string) {
  const s = await sql();
  await s.all("DELETE FROM comments WHERE id = ?", [id]);
}
