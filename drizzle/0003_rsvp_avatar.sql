-- Avatar shown next to a participant (the X profile image for signed-in users).
ALTER TABLE rsvps ADD COLUMN avatar_url TEXT NOT NULL DEFAULT '';
