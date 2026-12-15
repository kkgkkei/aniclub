-- Post-event comments (感想): one per person per event, only by JOIN attendees after the event ended.
CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  author_token TEXT NOT NULL,
  nickname TEXT NOT NULL,
  x_handle TEXT NOT NULL DEFAULT '',
  avatar_url TEXT NOT NULL DEFAULT '',
  verified INTEGER NOT NULL DEFAULT 0,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS comments_event_author ON comments (event_id, author_token);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS comments_created ON comments (created_at);
