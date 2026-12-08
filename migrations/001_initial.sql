BEGIN;

CREATE TABLE accounts (
  id uuid PRIMARY KEY,
  email text NOT NULL,
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT accounts_email_not_empty CHECK (length(trim(email)) > 0),
  CONSTRAINT accounts_password_hash_not_empty CHECK (length(password_hash) > 0)
);

CREATE UNIQUE INDEX accounts_email_lower_unique ON accounts (lower(email));

CREATE TABLE account_sessions (
  token_hash char(64) PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX account_sessions_account_id_idx ON account_sessions (account_id);
CREATE INDEX account_sessions_expires_at_idx ON account_sessions (expires_at);

CREATE TABLE artist_profiles (
  account_id uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  public_slug text UNIQUE,
  is_published boolean NOT NULL DEFAULT false,
  public_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT artist_profiles_public_data_object CHECK (jsonb_typeof(public_data) = 'object'),
  CONSTRAINT artist_profiles_public_slug_format CHECK (
    public_slug IS NULL OR public_slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
  )
);

CREATE TABLE account_state (
  account_id uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  state_version integer NOT NULL DEFAULT 1,
  state jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT account_state_version_positive CHECK (state_version > 0),
  CONSTRAINT account_state_json_object CHECK (jsonb_typeof(state) = 'object')
);

CREATE TABLE artist_media (
  id text PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  media_type text NOT NULL,
  mime_type text NOT NULL,
  byte_size integer NOT NULL,
  content bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT artist_media_type_valid CHECK (media_type IN ('photo', 'audio')),
  CONSTRAINT artist_media_size_valid CHECK (byte_size > 0 AND byte_size <= 8388608),
  CONSTRAINT artist_media_content_size_matches CHECK (octet_length(content) = byte_size),
  CONSTRAINT artist_media_mime_type_valid CHECK (
    (media_type = 'photo' AND mime_type IN ('image/jpeg', 'image/png', 'image/webp')) OR
    (media_type = 'audio' AND mime_type IN ('audio/mpeg', 'audio/wav', 'audio/mp4'))
  )
);

CREATE INDEX artist_media_account_id_idx ON artist_media (account_id);

COMMIT;
