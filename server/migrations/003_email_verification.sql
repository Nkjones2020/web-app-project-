ALTER TABLE users ADD COLUMN email_verified_at timestamptz;
-- Accounts from before this feature keep working.
UPDATE users SET email_verified_at = now();

-- One active code per user. Wrong guesses are counted here, so they cannot be reset by restarting the API.
CREATE TABLE email_codes (
  user_id    text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  code_hash  text NOT NULL,
  attempts   int NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
