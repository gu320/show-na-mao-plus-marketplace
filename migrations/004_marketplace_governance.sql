BEGIN;

ALTER TABLE legal_documents DROP CONSTRAINT legal_documents_type_valid;
ALTER TABLE legal_documents ADD CONSTRAINT legal_documents_type_valid
  CHECK (document_type IN ('contact_sharing', 'terms', 'privacy', 'cookies', 'community'));

INSERT INTO legal_documents (document_type, version, title, body)
VALUES
  (
    'terms',
    'terms-v1',
    'Termos de Uso',
    'A plataforma conecta músicos e contratantes e funciona como ambiente digital de divulgação. A negociação, contratação e pagamento das apresentações são realizados diretamente entre as partes. A plataforma não recebe cachês, não cobra comissão sobre contratações e não processa pagamentos de apresentações.'
  ),
  (
    'privacy',
    'privacy-v1',
    'Política de Privacidade',
    'Os dados fornecidos pelos usuários são usados para operar contas, perfis, solicitações de contato, moderação e segurança da plataforma. Dados pessoais poderão ser compartilhados conforme o pedido de contato e os controles de privacidade aplicáveis.'
  )
ON CONFLICT (document_type, version) DO NOTHING;

CREATE TABLE account_consents (
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  terms_version text NOT NULL,
  privacy_version text NOT NULL,
  accepted_at timestamptz NOT NULL DEFAULT now(),
  ip_address inet,
  user_agent text NOT NULL DEFAULT '',
  PRIMARY KEY (account_id)
);

CREATE TABLE account_verifications (
  account_id uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  email_verified_at timestamptz,
  phone_verified_at timestamptz,
  identity_verified_at timestamptz,
  identity_label text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE password_reset_tokens (
  token_hash char(64) PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX password_reset_tokens_account_idx ON password_reset_tokens(account_id, created_at DESC);

CREATE TABLE artist_favorites (
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  artist_account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, artist_account_id),
  CONSTRAINT artist_favorites_distinct_accounts CHECK (account_id <> artist_account_id)
);

CREATE TABLE artist_reviews (
  id uuid PRIMARY KEY,
  reviewer_account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  artist_account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  contact_request_id uuid REFERENCES contact_requests(id) ON DELETE SET NULL,
  rating smallint NOT NULL,
  comment text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'published',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT artist_reviews_distinct_accounts CHECK (reviewer_account_id <> artist_account_id),
  CONSTRAINT artist_reviews_rating_valid CHECK (rating BETWEEN 1 AND 5),
  CONSTRAINT artist_reviews_comment_length CHECK (length(comment) <= 1000),
  CONSTRAINT artist_reviews_status_valid CHECK (status IN ('published', 'hidden', 'removed'))
);

CREATE UNIQUE INDEX artist_reviews_one_per_request_idx
  ON artist_reviews(reviewer_account_id, artist_account_id, contact_request_id)
  WHERE contact_request_id IS NOT NULL;

CREATE TABLE subscription_plans (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  price_cents integer NOT NULL DEFAULT 0,
  billing_period text NOT NULL DEFAULT 'monthly',
  benefits jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT subscription_plans_price_valid CHECK (price_cents >= 0),
  CONSTRAINT subscription_plans_period_valid CHECK (billing_period IN ('monthly', 'yearly')),
  CONSTRAINT subscription_plans_benefits_array CHECK (jsonb_typeof(benefits) = 'array')
);

CREATE TABLE artist_subscriptions (
  artist_account_id uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  plan_id text REFERENCES subscription_plans(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'inactive',
  starts_at timestamptz,
  ends_at timestamptz,
  external_reference text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT artist_subscriptions_status_valid CHECK (status IN ('inactive', 'active', 'past_due', 'cancelled'))
);

CREATE TABLE geographic_campaigns (
  id uuid PRIMARY KEY,
  artist_account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  name text NOT NULL,
  budget_cents integer NOT NULL,
  region text NOT NULL,
  municipalities text[] NOT NULL DEFAULT '{}',
  categories text[] NOT NULL DEFAULT '{}',
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT geographic_campaigns_name_length CHECK (length(trim(name)) BETWEEN 1 AND 120),
  CONSTRAINT geographic_campaigns_budget_valid CHECK (budget_cents >= 0),
  CONSTRAINT geographic_campaigns_dates_valid CHECK (ends_at > starts_at),
  CONSTRAINT geographic_campaigns_status_valid CHECK (status IN ('draft', 'active', 'paused', 'ended', 'cancelled'))
);

CREATE INDEX geographic_campaigns_artist_idx ON geographic_campaigns(artist_account_id, created_at DESC);
CREATE INDEX geographic_campaigns_active_idx ON geographic_campaigns(status, starts_at, ends_at);

CREATE TABLE campaign_metrics (
  campaign_id uuid NOT NULL REFERENCES geographic_campaigns(id) ON DELETE CASCADE,
  metric_date date NOT NULL,
  impressions integer NOT NULL DEFAULT 0,
  views integer NOT NULL DEFAULT 0,
  clicks integer NOT NULL DEFAULT 0,
  PRIMARY KEY (campaign_id, metric_date),
  CONSTRAINT campaign_metrics_valid CHECK (impressions >= 0 AND views >= 0 AND clicks >= 0)
);

ALTER TABLE moderation_reports
  ADD COLUMN protocol text,
  ADD COLUMN evidence_paths text[] NOT NULL DEFAULT '{}',
  ADD COLUMN requested_info text NOT NULL DEFAULT '',
  ADD COLUMN contestation text NOT NULL DEFAULT '';

CREATE UNIQUE INDEX moderation_reports_protocol_unique ON moderation_reports(protocol) WHERE protocol IS NOT NULL;

COMMIT;
