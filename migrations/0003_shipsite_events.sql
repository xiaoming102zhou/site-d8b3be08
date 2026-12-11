-- shipsite_events: the site's own event record (owner-accounts.md, "Events").
-- POST /api/_site/events writes one row per event; Shipsite reads the record of
-- visits and key actions from it. Names are the site's own set (page_view,
-- task_start, task_complete, export, card_open, checkout, purchase) plus any
-- later step the plan adds; purchase and refund rows are written by the payment
-- webhook in the Worker, never by a browser.
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,              -- 'evt_' + 16 hex
  name TEXT NOT NULL,               -- page_view, task_start, task_complete, export, card_open, checkout, purchase
  path TEXT NOT NULL DEFAULT '',
  props TEXT NOT NULL DEFAULT '{}',
  sid TEXT,                         -- the visit id, only when the site keeps one
  probe INTEGER NOT NULL DEFAULT 0, -- 1 when an automated browser sent it
  occurred_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS shipsite_events_name_occurred_at
  ON shipsite_events (name, occurred_at);

CREATE INDEX IF NOT EXISTS shipsite_events_occurred_at
  ON shipsite_events (occurred_at);
