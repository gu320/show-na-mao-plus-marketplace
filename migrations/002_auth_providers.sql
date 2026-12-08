BEGIN;

ALTER TABLE accounts ALTER COLUMN email DROP NOT NULL;
ALTER TABLE accounts ALTER COLUMN password_hash DROP NOT NULL;
ALTER TABLE accounts ADD COLUMN display_name text NOT NULL DEFAULT '';
ALTER TABLE accounts ADD COLUMN email_verified boolean NOT NULL DEFAULT false;
ALTER TABLE artist_media ALTER COLUMN id TYPE text USING id::text;
ALTER TABLE artist_media ADD CONSTRAINT artist_media_id_valid CHECK (length(id) BETWEEN 1 AND 100);

ALTER TABLE accounts DROP CONSTRAINT accounts_email_not_empty;
ALTER TABLE accounts ADD CONSTRAINT accounts_email_not_empty CHECK (
  email IS NULL OR length(trim(email)) > 0
);

CREATE TABLE account_identities (
  id uuid PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  provider text NOT NULL,
  provider_subject text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT account_identities_provider_valid CHECK (provider IN ('google', 'microsoft')),
  CONSTRAINT account_identities_subject_not_empty CHECK (length(provider_subject) > 0),
  CONSTRAINT account_identities_provider_subject_unique UNIQUE (provider, provider_subject),
  CONSTRAINT account_identities_account_provider_unique UNIQUE (account_id, provider)
);

CREATE INDEX account_identities_account_id_idx ON account_identities (account_id);

CREATE TABLE oauth_states (
  state_hash char(64) PRIMARY KEY,
  provider text NOT NULL,
  nonce text NOT NULL,
  code_verifier text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT oauth_states_provider_valid CHECK (provider IN ('google', 'microsoft'))
);

CREATE INDEX oauth_states_expires_at_idx ON oauth_states (expires_at);

COMMIT;
