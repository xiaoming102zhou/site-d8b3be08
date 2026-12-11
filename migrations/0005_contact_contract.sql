-- shipsite_contact_messages to the backend contract shape the site's contact form
-- writes: id "msg_"+16 hex, the page path it was sent from, the payload as JSON,
-- and created_at. 0002 made it with per-field columns; this rebuilds it and
-- carries every message already stored over into the payload column, so the
-- owner's inbox keeps what visitors already sent.
CREATE TABLE IF NOT EXISTS shipsite_contact_messages_contract (
  id TEXT PRIMARY KEY,
  path TEXT NOT NULL DEFAULT '',
  payload TEXT NOT NULL,
  created_at TEXT NOT NULL
);

INSERT OR IGNORE INTO shipsite_contact_messages_contract (id, path, payload, created_at)
SELECT
  'msg_' || lower(hex(randomblob(8))),
  '/contact/',
  json_object(
    'name', name,
    'email', email,
    'message', message,
    'topic', topic,
    'user_agent', user_agent
  ),
  created_at
FROM shipsite_contact_messages
ORDER BY created_at;

DROP TABLE shipsite_contact_messages;

ALTER TABLE shipsite_contact_messages_contract RENAME TO shipsite_contact_messages;

CREATE INDEX IF NOT EXISTS shipsite_contact_messages_created_at
  ON shipsite_contact_messages (created_at);
