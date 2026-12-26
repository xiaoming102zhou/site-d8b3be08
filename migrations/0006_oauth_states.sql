-- One short-lived Google OAuth attempt per browser proof. Consumed atomically
-- before code exchange so retries and crossed browser callbacks cannot overwrite it.
CREATE TABLE IF NOT EXISTS oauth_states (
  state TEXT PRIMARY KEY,
  browser_proof TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  consumed_at TEXT
);
CREATE INDEX IF NOT EXISTS oauth_states_expires_at ON oauth_states (expires_at);
