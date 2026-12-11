-- The site's own measurement (lib/shipsite-events.ts posts every page_view,
-- task_start, task_complete, export, paywall_shown and cta_click to
-- /api/_site/events). Without this table every page's report is answered but
-- dropped, and the owner's Studio shows no visits.
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT,
  props TEXT,
  country TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS shipsite_events_created_at ON shipsite_events (created_at DESC);
CREATE INDEX IF NOT EXISTS shipsite_events_name ON shipsite_events (name, created_at DESC);
