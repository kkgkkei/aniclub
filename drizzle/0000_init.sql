CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  event_date TEXT NOT NULL,
  open_time TEXT NOT NULL,
  close_time TEXT NOT NULL,
  venue TEXT NOT NULL,
  area TEXT NOT NULL,
  price TEXT NOT NULL DEFAULT '',
  djs TEXT NOT NULL DEFAULT '[]',
  tags TEXT NOT NULL DEFAULT '[]',
  ticket_url TEXT NOT NULL DEFAULT '',
  flyer_url TEXT NOT NULL DEFAULT '',
  is_sample INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS affiliate_items (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  image_url TEXT NOT NULL DEFAULT '',
  price_label TEXT NOT NULL DEFAULT '',
  merchant TEXT NOT NULL DEFAULT 'other',
  sort_order INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS rsvps (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  browser_token TEXT NOT NULL,
  nickname TEXT NOT NULL,
  x_handle TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (event_id, browser_token)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS rate_limits (
  bucket TEXT PRIMARY KEY,
  hits INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_events_date ON events (event_date);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_rsvps_event ON rsvps (event_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_rsvps_token ON rsvps (browser_token);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_items_event ON affiliate_items (event_id);
