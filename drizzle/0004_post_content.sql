-- Source post content (shown as a quoted card on the event page) and an explicit region override.
ALTER TABLE events ADD COLUMN post_text TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE events ADD COLUMN post_author_name TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE events ADD COLUMN post_author_handle TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE events ADD COLUMN post_author_avatar TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE events ADD COLUMN post_created_at TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE events ADD COLUMN post_images TEXT NOT NULL DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE events ADD COLUMN region TEXT NOT NULL DEFAULT '';
