-- shipsite_contact_messages: the table the site's backend contract names for the
-- contact form. 0001 created a generically named one; this is the canonical one
-- the Worker writes to.
CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL,
  email TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  topic TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  user_agent TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS shipsite_contact_messages_created_at
  ON shipsite_contact_messages (created_at);
