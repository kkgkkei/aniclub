-- Remembers which X account last used a browser (guest token), so RSVPs made after logging out
-- of X update the same person's X-login RSVP instead of adding a duplicate.
CREATE TABLE IF NOT EXISTS browser_links (
  browser_token TEXT PRIMARY KEY,
  x_user_id TEXT NOT NULL,
  x_handle TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);
