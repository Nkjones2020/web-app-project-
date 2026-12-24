-- One active reset per user. Only a hash of the emailed token is stored.
CREATE TABLE password_resets (
  user_id    text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
