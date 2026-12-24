CREATE TABLE users (
  id            text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name          text NOT NULL,
  email         text NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash text NOT NULL,
  role          text NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  index_number  text,
  department    text,
  hall          text,
  phone         text,
  avatar        text,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- Only a hash of each login token is stored, so a database leak does not leak usable logins.
CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  user_id    text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sessions_user_idx ON sessions(user_id);

CREATE TABLE items (
  id            text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id       text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type          text NOT NULL CHECK (type IN ('lost', 'found')),
  title         text NOT NULL,
  category      text NOT NULL,
  location      text NOT NULL,
  date          date NOT NULL,
  description   text NOT NULL DEFAULT '',
  contact_name  text NOT NULL,
  contact_phone text NOT NULL DEFAULT '',
  external_image_url text,
  status        text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'claimed', 'returned')),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX items_created_idx ON items(created_at DESC, id);
CREATE INDEX items_match_idx ON items(type, status, category);
CREATE INDEX items_user_idx ON items(user_id);

-- Photos live in their own table so listing items never loads image bytes.
CREATE TABLE item_images (
  item_id text PRIMARY KEY REFERENCES items(id) ON DELETE CASCADE,
  mime    text NOT NULL,
  bytes   bytea NOT NULL,
  version text NOT NULL
);

CREATE TABLE claims (
  id          text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  item_id     text NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  claimant_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  proof_text  text NOT NULL,
  status      text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_notes text NOT NULL DEFAULT '',
  resolved_at timestamptz,
  resolved_by text REFERENCES users(id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX claims_claimant_idx ON claims(claimant_id);
CREATE INDEX claims_item_idx ON claims(item_id);
CREATE UNIQUE INDEX claims_one_pending ON claims(item_id, claimant_id) WHERE status = 'pending';
CREATE UNIQUE INDEX claims_one_approved ON claims(item_id) WHERE status = 'approved';

CREATE TABLE notifications (
  id              text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id         text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type            text NOT NULL CHECK (type IN ('claim', 'match', 'system')),
  title           text NOT NULL,
  message         text NOT NULL,
  item_id         text REFERENCES items(id) ON DELETE CASCADE,
  related_item_id text REFERENCES items(id) ON DELETE CASCADE,
  read            boolean NOT NULL DEFAULT false,
  created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_idx ON notifications(user_id, created_at DESC);
CREATE UNIQUE INDEX notifications_one_match
  ON notifications(user_id, item_id, related_item_id) WHERE type = 'match';
