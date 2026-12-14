import { canonicalSource, similarTitle, statusIdOf } from "./ingest";

type SqlClient = {
  all: (statement: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;
};

// db.ts keeps its raw SQL client on globalThis after the first connection (migrations applied).
async function raw(): Promise<SqlClient> {
  const { listEvents } = await import("./db");
  await listEvents();
  const store = globalThis as unknown as { anikuraSql?: SqlClient };
  if (!store.anikuraSql) throw new Error("database unavailable");
  return store.anikuraSql;
}

export type Submission = {
  id: string;
  status: "pending" | "approved" | "rejected";
  sourceUrl: string;
  postText: string;
  postAuthorName: string;
  postAuthorHandle: string;
  postCreatedAt: string;
  postImages: string[];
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
  submitterHandle: string;
  note: string;
  eventId: string;
  createdAt: string;
};

const arr = (v: unknown): string[] => {
  try {
    const a = JSON.parse(String(v ?? "[]"));
    return Array.isArray(a) ? a.map(String) : [];
  } catch {
    return [];
  }
};
const str = (v: unknown) => (v == null ? "" : String(v));

function toSubmission(r: Record<string, unknown>): Submission {
  return {
    id: str(r.id),
    status: (str(r.status) || "pending") as Submission["status"],
    sourceUrl: str(r.source_url),
    postText: str(r.post_text),
    postAuthorName: str(r.post_author_name),
    postAuthorHandle: str(r.post_author_handle),
    postCreatedAt: str(r.post_created_at),
    postImages: arr(r.post_images),
    title: str(r.title),
    description: str(r.description),
    date: str(r.event_date),
    openTime: str(r.open_time),
    closeTime: str(r.close_time),
    venue: str(r.venue),
    area: str(r.area),
    price: str(r.price),
    djs: arr(r.djs),
    tags: arr(r.tags),
    ticketUrl: str(r.ticket_url),
    flyerUrl: str(r.flyer_url),
    submitterHandle: str(r.submitter_handle),
    note: str(r.note),
    eventId: str(r.event_id),
    createdAt: str(r.created_at),
  };
}

export async function listSubmissions(status?: string): Promise<Submission[]> {
  const sql = await raw();
  const rows = status
    ? await sql.all("SELECT * FROM submissions WHERE status = ? ORDER BY created_at DESC LIMIT 200", [status])
    : await sql.all("SELECT * FROM submissions ORDER BY created_at DESC LIMIT 200");
  return rows.map(toSubmission);
}

export async function getSubmission(id: string): Promise<Submission | null> {
  const sql = await raw();
  const rows = await sql.all("SELECT * FROM submissions WHERE id = ?", [id]);
  return rows[0] ? toSubmission(rows[0]) : null;
}

export type Duplicate = { kind: "event" | "submission"; id: string; title: string; date: string };

/** Existing event (same source post, or same date + similar title) or a pending request for the same post. */
export async function findDuplicate(sourceUrl: string, date: string, title: string): Promise<Duplicate | null> {
  const sql = await raw();
  const sid = statusIdOf(sourceUrl);
  const events = await sql.all("SELECT id, title, event_date, source_url FROM events");
  for (const e of events) {
    const src = str(e.source_url);
    if (sid && (statusIdOf(src) === sid || str(e.id) === "x-" + sid)) {
      return { kind: "event", id: str(e.id), title: str(e.title), date: str(e.event_date) };
    }
  }
  if (date && title) {
    for (const e of events) {
      if (str(e.event_date) === date && similarTitle(str(e.title), title)) {
        return { kind: "event", id: str(e.id), title: str(e.title), date: str(e.event_date) };
      }
    }
  }
  if (sid) {
    const subs = await sql.all("SELECT id, title, event_date, source_url FROM submissions WHERE status = 'pending'");
    for (const s of subs) {
      if (statusIdOf(str(s.source_url)) === sid) {
        return { kind: "submission", id: str(s.id), title: str(s.title), date: str(s.event_date) };
      }
    }
  }
  void canonicalSource;
  return null;
}

export type SubmissionInput = Omit<Submission, "id" | "status" | "eventId" | "createdAt">;

export async function createSubmission(input: SubmissionInput): Promise<string> {
  const sql = await raw();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await sql.all(
    "INSERT INTO submissions (id, status, source_url, post_text, post_author_name, post_author_handle, post_created_at, post_images, title, description, event_date, open_time, close_time, venue, area, price, djs, tags, ticket_url, flyer_url, submitter_handle, note, event_id, created_at, updated_at) VALUES (?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?)",
    [
      id,
      input.sourceUrl,
      input.postText,
      input.postAuthorName,
      input.postAuthorHandle,
      input.postCreatedAt,
      JSON.stringify(input.postImages),
      input.title,
      input.description,
      input.date,
      input.openTime,
      input.closeTime,
      input.venue,
      input.area,
      input.price,
      JSON.stringify(input.djs),
      JSON.stringify(input.tags),
      input.ticketUrl,
      input.flyerUrl,
      input.submitterHandle,
      input.note,
      now,
      now,
    ],
  );
  return id;
}

export async function updateSubmission(id: string, fields: Partial<SubmissionInput>) {
  const sql = await raw();
  const map: Record<string, string> = {
    title: "title",
    description: "description",
    date: "event_date",
    openTime: "open_time",
    closeTime: "close_time",
    venue: "venue",
    area: "area",
    price: "price",
    djs: "djs",
    tags: "tags",
    ticketUrl: "ticket_url",
    flyerUrl: "flyer_url",
    note: "note",
  };
  const sets: string[] = [];
  const params: unknown[] = [];
  for (const [k, col] of Object.entries(map)) {
    const v = (fields as Record<string, unknown>)[k];
    if (v === undefined) continue;
    sets.push(col + " = ?");
    params.push(Array.isArray(v) ? JSON.stringify(v) : String(v));
  }
  if (!sets.length) return;
  sets.push("updated_at = ?");
  params.push(new Date().toISOString(), id);
  await sql.all("UPDATE submissions SET " + sets.join(", ") + " WHERE id = ?", params);
}

export async function setSubmissionStatus(id: string, status: Submission["status"], eventId = "") {
  const sql = await raw();
  await sql.all("UPDATE submissions SET status = ?, event_id = ?, updated_at = ? WHERE id = ?", [
    status,
    eventId,
    new Date().toISOString(),
    id,
  ]);
}
