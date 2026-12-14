-- reset_at holds epoch milliseconds, which overflow a 32-bit INTEGER on Postgres (RSVP POST returned 500).
-- The table is only a short-lived throttle counter, so it is safe to recreate.
DROP TABLE IF EXISTS rate_limits;
--> statement-breakpoint
CREATE TABLE rate_limits (
  bucket TEXT PRIMARY KEY,
  hits INTEGER NOT NULL,
  reset_at BIGINT NOT NULL
);
