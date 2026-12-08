BEGIN;

ALTER TABLE accounts
  ADD COLUMN account_role text NOT NULL DEFAULT 'musician',
  ADD CONSTRAINT accounts_account_role_valid CHECK (account_role IN ('musician', 'contractor'));

UPDATE artist_profiles
   SET public_slug = coalesce(
     nullif(trim(both '-' from regexp_replace(lower(coalesce(public_data->>'name', '')), '[^a-z0-9]+', '-', 'g')), ''),
     'artista'
   ) || '-' || substr(account_id::text, 1, 8)
 WHERE public_slug IS NULL;

UPDATE artist_profiles
   SET is_published = false
 WHERE is_published
   AND (
     nullif(trim(public_data->>'name'), '') IS NULL OR
     nullif(trim(public_data->>'city'), '') IS NULL OR
     nullif(trim(public_data->>'uf'), '') IS NULL OR
     CASE WHEN jsonb_typeof(public_data->'styles') = 'array'
       THEN jsonb_array_length(public_data->'styles') = 0 ELSE true END OR
     CASE WHEN jsonb_typeof(public_data->'events') = 'array'
       THEN jsonb_array_length(public_data->'events') = 0 ELSE true END OR
     nullif(trim(public_data->>'bio'), '') IS NULL
   );

CREATE TABLE legal_documents (
  document_type text NOT NULL,
  version text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  status text NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  published_by uuid REFERENCES accounts(id) ON DELETE SET NULL,
  PRIMARY KEY (document_type, version),
  CONSTRAINT legal_documents_status_valid CHECK (status IN ('draft', 'published', 'retired')),
  CONSTRAINT legal_documents_type_valid CHECK (document_type IN ('contact_sharing')),
  CONSTRAINT legal_documents_version_not_empty CHECK (length(trim(version)) > 0),
  CONSTRAINT legal_documents_title_not_empty CHECK (length(trim(title)) > 0),
  CONSTRAINT legal_documents_body_not_empty CHECK (length(trim(body)) > 0)
);

INSERT INTO legal_documents (document_type, version, title, body)
VALUES (
  'contact_sharing',
  'contact-sharing-v1',
  'Aviso de compartilhamento de dados do pedido',
  'Ao enviar este pedido, autorizo o Show na Mão Plus a compartilhar com o artista selecionado meu nome, e-mail, telefone, cidade, data e detalhes do evento informados neste formulário, exclusivamente para que ele possa responder a esta solicitação. O Show na Mão Plus não intermedeia nem processa o pagamento do cachê.'
);

CREATE TABLE contact_requests (
  id uuid PRIMARY KEY,
  requester_account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  artist_account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  requester_name text NOT NULL,
  requester_email text NOT NULL,
  requester_phone text NOT NULL DEFAULT '',
  event_type text NOT NULL,
  event_date date,
  city text NOT NULL,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT contact_requests_distinct_accounts CHECK (requester_account_id <> artist_account_id),
  CONSTRAINT contact_requests_name_length CHECK (length(trim(requester_name)) BETWEEN 1 AND 120),
  CONSTRAINT contact_requests_email_length CHECK (length(trim(requester_email)) BETWEEN 3 AND 254),
  CONSTRAINT contact_requests_phone_length CHECK (length(requester_phone) <= 40),
  CONSTRAINT contact_requests_event_type_length CHECK (length(trim(event_type)) BETWEEN 1 AND 80),
  CONSTRAINT contact_requests_city_length CHECK (length(trim(city)) BETWEEN 1 AND 120),
  CONSTRAINT contact_requests_message_length CHECK (length(trim(message)) BETWEEN 1 AND 2000),
  CONSTRAINT contact_requests_status_valid CHECK (status IN ('new', 'read', 'closed'))
);

CREATE INDEX contact_requests_artist_created_idx ON contact_requests (artist_account_id, created_at DESC);
CREATE INDEX contact_requests_requester_created_idx ON contact_requests (requester_account_id, created_at DESC);

CREATE TABLE contact_request_consents (
  contact_request_id uuid PRIMARY KEY REFERENCES contact_requests(id) ON DELETE CASCADE,
  requester_account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  document_type text NOT NULL,
  document_version text NOT NULL,
  accepted_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (document_type, document_version)
    REFERENCES legal_documents(document_type, version) ON DELETE RESTRICT
);

CREATE TABLE moderation_reports (
  id uuid PRIMARY KEY,
  reporter_account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  target_account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  target_slug text NOT NULL,
  reason text NOT NULL,
  details text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'new',
  moderation_note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  CONSTRAINT moderation_reports_distinct_accounts CHECK (reporter_account_id <> target_account_id),
  CONSTRAINT moderation_reports_reason_valid CHECK (
    reason IN ('fake_profile', 'inappropriate_content', 'fraud', 'privacy', 'other')
  ),
  CONSTRAINT moderation_reports_details_length CHECK (length(details) <= 1000),
  CONSTRAINT moderation_reports_status_valid CHECK (status IN ('new', 'in_review', 'resolved', 'dismissed')),
  CONSTRAINT moderation_reports_note_length CHECK (length(moderation_note) <= 1000)
);

CREATE UNIQUE INDEX moderation_reports_one_open_per_reporter_idx
  ON moderation_reports (reporter_account_id, target_account_id)
  WHERE status IN ('new', 'in_review');
CREATE INDEX moderation_reports_status_created_idx ON moderation_reports (status, created_at DESC);

CREATE TABLE platform_audit_events (
  id uuid PRIMARY KEY,
  actor_account_id uuid REFERENCES accounts(id) ON DELETE SET NULL,
  event_type text NOT NULL,
  subject_id text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT platform_audit_events_details_object CHECK (jsonb_typeof(details) = 'object')
);

CREATE INDEX platform_audit_events_subject_created_idx
  ON platform_audit_events (subject_id, created_at DESC);

COMMIT;
