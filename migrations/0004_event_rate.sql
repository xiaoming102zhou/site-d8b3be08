-- The site's own measurement (owner-accounts.md, Events): a per-visitor rate limit so one browser, or a
-- script posing as one, cannot flood the record. The key is a visit id or a hash of the connecting
-- address (never the address itself) and the window is its UTC minute; rows are dropped an hour later.
CREATE TABLE IF NOT EXISTS event_rate (
  key TEXT PRIMARY KEY,
  window TEXT NOT NULL,
  hits INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS event_rate_window
  ON event_rate (window);
