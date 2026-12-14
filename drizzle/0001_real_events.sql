-- Aniclubcal: keep the X post each event came from, and drop the made-up sample data.
ALTER TABLE events ADD COLUMN source_url TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
DELETE FROM rsvps WHERE event_id IN (SELECT id FROM events WHERE is_sample = 1 OR id LIKE 'sample-%');
--> statement-breakpoint
DELETE FROM affiliate_items WHERE event_id IN (SELECT id FROM events WHERE is_sample = 1 OR id LIKE 'sample-%');
--> statement-breakpoint
DELETE FROM events WHERE is_sample = 1 OR id LIKE 'sample-%';
--> statement-breakpoint
UPDATE settings SET value = '' WHERE key IN ('bannerBody', 'bannerUrl', 'bannerImage') AND (SELECT value FROM settings WHERE key = 'bannerTitle') LIKE '【サンプル】%';
--> statement-breakpoint
UPDATE settings SET value = '' WHERE key = 'bannerTitle' AND value LIKE '【サンプル】%';
--> statement-breakpoint
UPDATE settings SET value = '' WHERE key = 'amazonTag' AND value = 'sample-22';
