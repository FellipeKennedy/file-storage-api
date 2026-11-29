CREATE TABLE IF NOT EXISTS blacklist_tokens (
  jti UUID PRIMARY KEY,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS blacklist_tokens_expires_at_idx
  ON blacklist_tokens (expires_at);
