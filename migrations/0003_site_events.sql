-- shipsite_events in the shape the Worker's measurement route writes
-- (backend/api.mjs handleSiteEvent): id 'evt_' + 16 hex, name, path, props,
-- country, created_at.
--
-- An earlier version of this table used occurred_at (NOT NULL) and sid, so
-- every insert the route made was refused and no visit was ever recorded.
-- Rebuild the table into the shape the route binds, carrying the rows that
-- are there (their occurred_at becomes created_at), and index it.
CREATE TABLE IF NOT EXISTS shipsite_events_v2 (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT,
  props TEXT,
  country TEXT,
  created_at TEXT NOT NULL
);

INSERT OR IGNORE INTO shipsite_events_v2 (id, name, path, props, country, created_at)
SELECT id, name, path, props, NULL, COALESCE(occurred_at, CURRENT_TIMESTAMP)
FROM shipsite_events;

DROP TABLE shipsite_events;

ALTER TABLE shipsite_events_v2 RENAME TO shipsite_events;

CREATE INDEX IF NOT EXISTS shipsite_events_created_at ON shipsite_events (created_at);
CREATE INDEX IF NOT EXISTS shipsite_events_name ON shipsite_events (name, created_at);
