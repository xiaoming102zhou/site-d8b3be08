-- shipsite_events in the shape the Worker's measurement route writes
-- (backend/api.mjs handleSiteEvent): id 'evt_' + 16 hex, name, path, props,
-- country, created_at.
--
-- This file used to rebuild a legacy table (occurred_at NOT NULL, sid) into
-- that shape. The earlier migrations never created that legacy table, so on a
-- fresh database the copy statement failed (SQLITE_ERROR: no such table:
-- shipsite_events) and no migration after it ran. Databases that carried the
-- legacy table were rebuilt when this file first ran under its old body, so
-- this file now simply makes sure the canonical table and its indexes exist.
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT,
  props TEXT,
  country TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS shipsite_events_created_at ON shipsite_events (created_at);
CREATE INDEX IF NOT EXISTS shipsite_events_name ON shipsite_events (name, created_at);
