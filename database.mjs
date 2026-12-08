import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { enforceProductionDatabaseTls } from './database-security.mjs';

const { Pool } = pg;
const connectionString = process.env.DATABASE_URL?.trim();
enforceProductionDatabaseTls(connectionString, process.env.NODE_ENV);
const pool = connectionString
  ? new Pool({
      connectionString,
      max: 10,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 30000,
      application_name: 'show-na-mao-plus',
    })
  : null;

pool?.on('error', error => {
  console.error('Falha inesperada na conexão PostgreSQL.', error.message);
});

export function databaseConfigured() {
  return Boolean(pool);
}

function requirePool() {
  if (!pool) {
    throw Object.assign(new Error('PostgreSQL não configurado. Defina DATABASE_URL e execute as migrações.'), { status: 503 });
  }
  return pool;
}

export async function registerAccount(email, passwordHash, displayName, accountRole = 'musician') {
  const db = requirePool();
  const client = await db.connect();
  const id = randomUUID();
  try {
    await client.query('BEGIN');
    const result = await client.query(
      'INSERT INTO accounts (id, email, password_hash, display_name, account_role) VALUES ($1, $2, $3, $4, $5) RETURNING id, email, email_verified, display_name, account_role',
      [id, email, passwordHash, displayName, accountRole],
    );
    await client.query('INSERT INTO artist_profiles (account_id) VALUES ($1)', [id]);
    await client.query('INSERT INTO account_state (account_id) VALUES ($1)', [id]);
    await client.query('COMMIT');
    return result.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function findAccountByEmail(email) {
  const db = requirePool();
  const result = await db.query(
    'SELECT id, email, password_hash, email_verified, display_name, account_role FROM accounts WHERE lower(email) = lower($1)',
    [email],
  );
  return result.rows[0] || null;
}

export async function findAccountByIdentity(provider, subject) {
  const db = requirePool();
  const result = await db.query(
    `SELECT accounts.id, accounts.email, accounts.email_verified, accounts.display_name, accounts.account_role
       FROM account_identities
       JOIN accounts ON accounts.id = account_identities.account_id
      WHERE account_identities.provider = $1 AND account_identities.provider_subject = $2`,
    [provider, subject],
  );
  return result.rows[0] || null;
}

export async function createOAuthAccount({ email, emailVerified, displayName, provider, subject }) {
  const db = requirePool();
  const client = await db.connect();
  const id = randomUUID();
  try {
    await client.query('BEGIN');
    const account = await client.query(
      'INSERT INTO accounts (id, email, email_verified, display_name) VALUES ($1, $2, $3, $4) RETURNING id, email, email_verified, display_name, account_role',
      [id, email, emailVerified, displayName],
    );
    await client.query(
      'INSERT INTO account_identities (id, account_id, provider, provider_subject) VALUES ($1, $2, $3, $4)',
      [randomUUID(), id, provider, subject],
    );
    await client.query('INSERT INTO artist_profiles (account_id) VALUES ($1)', [id]);
    await client.query('INSERT INTO account_state (account_id) VALUES ($1)', [id]);
    await client.query('COMMIT');
    return account.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function createSession(accountId, tokenHash, expiresAt) {
  const db = requirePool();
  await db.query('DELETE FROM account_sessions WHERE expires_at <= now()');
  await db.query(
    'INSERT INTO account_sessions (token_hash, account_id, expires_at) VALUES ($1, $2, $3)',
    [tokenHash, accountId, expiresAt],
  );
}

export async function findSession(tokenHash) {
  const db = requirePool();
  const result = await db.query(
    `SELECT accounts.id, accounts.email, accounts.email_verified, accounts.display_name, accounts.account_role
       FROM account_sessions
       JOIN accounts ON accounts.id = account_sessions.account_id
      WHERE account_sessions.token_hash = $1 AND account_sessions.expires_at > now()`,
    [tokenHash],
  );
  return result.rows[0] || null;
}

export async function deleteSession(tokenHash) {
  const db = requirePool();
  await db.query('DELETE FROM account_sessions WHERE token_hash = $1', [tokenHash]);
}

export async function getAccountState(accountId) {
  const db = requirePool();
  const result = await db.query(
    'SELECT state_version, state FROM account_state WHERE account_id = $1',
    [accountId],
  );
  return result.rows[0] || null;
}

export async function saveAccountState(accountId, state, expectedVersion) {
  const db = requirePool();
  const artist = state.artist && typeof state.artist === 'object' ? state.artist : {};
  const listing = state.listing && typeof state.listing === 'object' ? state.listing : {};
  const allowedTypes = ['Solo', 'Dupla', 'Banda', 'DJ'];
  const artistType = allowedTypes.includes(artist.type) ? artist.type : 'Solo';
  const city = typeof artist.city === 'string' ? artist.city.trim().slice(0, 120) : '';
  const uf = typeof artist.uf === 'string' && /^[A-Z]{2}$/.test(artist.uf) ? artist.uf : '';
  const name = typeof artist.name === 'string' ? artist.name.trim().slice(0, 120) : '';
  const styles = Array.isArray(artist.styles)
    ? artist.styles.filter(value => typeof value === 'string' && value.trim()).map(value => value.trim().slice(0, 40)).slice(0, 8)
    : typeof artist.genre === 'string' ? artist.genre.split(',').map(value => value.trim().slice(0, 40)).filter(Boolean).slice(0, 8) : [];
  const events = Array.isArray(artist.events)
    ? artist.events.filter(value => typeof value === 'string' && value.trim()).map(value => value.trim().slice(0, 80)).slice(0, 10)
    : [];
  const bio = typeof artist.bio === 'string' ? artist.bio.trim().slice(0, 4000) : '';
  const baseFee = Number.isFinite(artist.baseFee) && artist.baseFee >= 0 && artist.baseFee <= 1000000 ? Math.round(artist.baseFee) : 0;
  const minFee = Number.isFinite(artist.minFee) && artist.minFee >= 0 && artist.minFee <= 1000000 ? Math.round(artist.minFee) : 0;
  const members = Number.isInteger(artist.members) && artist.members >= 1 && artist.members <= 50 ? artist.members : 1;
  const isPublished = listing.on === true && Boolean(name && city && uf && styles.length && events.length && bio);
  const allowedSocials = ['instagram', 'youtube', 'tiktok', 'facebook', 'spotify', 'website'];
  const socials = {};
  for (const key of allowedSocials) {
    const value = artist.socials?.[key];
    if (typeof value === 'string' && value.length <= 512 && value.startsWith('https://')) socials[key] = value;
  }
  const videos = Array.isArray(artist.videos)
    ? artist.videos.filter(video => video && typeof video.title === 'string' && typeof video.url === 'string' &&
      video.title.length <= 120 && video.url.startsWith('https://') &&
      /^https:\/\/(?:www\.)?(?:youtube\.com|youtu\.be|vimeo\.com)\//i.test(video.url)).slice(0, 3)
    : [];
  const photos = [];
  let photoBytes = 0;
  for (const photo of Array.isArray(artist.photos) ? artist.photos : []) {
    if (typeof photo !== 'string' || photo.length > 12 * 1024 * 1024 ||
        !/^data:image\/(?:jpeg|png|webp);base64,/i.test(photo)) continue;
    const bytes = Buffer.byteLength(photo.slice(photo.indexOf(',') + 1), 'base64');
    if (photoBytes + bytes > 8 * 1024 * 1024) continue;
    photos.push(photo);
    photoBytes += bytes;
    if (photos.length === 5) break;
  }
  const publicData = {
    name,
    type: artistType,
    genre: styles.join(', '),
    styles,
    events,
    formation: typeof artist.formation === 'string' ? artist.formation.slice(0, 120) : '',
    city,
    uf,
    bio,
    members,
    baseFee,
    minFee,
    socials,
    videos,
    photos,
  };
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const updated = await client.query(
      `UPDATE account_state
          SET state = $2::jsonb, state_version = state_version + 1, updated_at = now()
        WHERE account_id = $1 AND state_version = $3
        RETURNING state_version`,
      [accountId, JSON.stringify(state), expectedVersion],
    );
    if (!updated.rowCount) {
      throw Object.assign(new Error('Seus dados mudaram em outra aba ou dispositivo. Recarregue o app antes de continuar.'), { status: 409 });
    }
    const slugBase = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 72) || 'artista';
    const publicSlug = `${slugBase}-${accountId.slice(0, 8)}`;
    await client.query(
      `INSERT INTO artist_profiles (account_id, public_slug, is_published, public_data)
       VALUES ($1, $2, $3, $4::jsonb)
       ON CONFLICT (account_id)
       DO UPDATE SET public_slug = CASE
                       WHEN EXCLUDED.is_published THEN coalesce(artist_profiles.public_slug, EXCLUDED.public_slug)
                       ELSE artist_profiles.public_slug
                     END,
                     is_published = EXCLUDED.is_published,
                     public_data = EXCLUDED.public_data,
                     updated_at = now()`,
      [accountId, publicSlug, isPublished, JSON.stringify(publicData)],
    );
    await client.query('COMMIT');
    return updated.rows[0].state_version;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function storeOAuthState(stateHash, provider, nonce, codeVerifier, expiresAt) {
  const db = requirePool();
  await db.query('DELETE FROM oauth_states WHERE expires_at <= now()');
  await db.query(
    'INSERT INTO oauth_states (state_hash, provider, nonce, code_verifier, expires_at) VALUES ($1, $2, $3, $4, $5)',
    [stateHash, provider, nonce, codeVerifier, expiresAt],
  );
}

export async function consumeOAuthState(stateHash, provider) {
  const db = requirePool();
  const result = await db.query(
    `DELETE FROM oauth_states
      WHERE state_hash = $1 AND provider = $2 AND expires_at > now()
      RETURNING nonce, code_verifier`,
    [stateHash, provider],
  );
  return result.rows[0] || null;
}

export async function saveAccountMedia(accountId, mediaId, mediaType, mimeType, content) {
  const db = requirePool();
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [accountId]);
    const existing = await client.query(
      'SELECT account_id, media_type, byte_size FROM artist_media WHERE id = $1',
      [mediaId],
    );
    if (existing.rowCount && (existing.rows[0].account_id !== accountId || existing.rows[0].media_type !== mediaType)) {
      throw Object.assign(new Error('Este arquivo não pertence a esta conta.'), { status: 404 });
    }
    const usage = await client.query(
      `SELECT count(*)::integer AS total, coalesce(sum(byte_size), 0)::integer AS bytes
         FROM artist_media
        WHERE account_id = $1 AND media_type = $2`,
      [accountId, mediaType],
    );
    const replacingBytes = existing.rowCount ? existing.rows[0].byte_size : 0;
    if ((!existing.rowCount && usage.rows[0].total >= 5) ||
        usage.rows[0].bytes - replacingBytes + content.length > 20 * 1024 * 1024) {
      throw Object.assign(new Error('A conta já atingiu o limite de arquivos deste tipo.'), { status: 409 });
    }
    await client.query(
      `INSERT INTO artist_media (id, account_id, media_type, mime_type, byte_size, content)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (id)
       DO UPDATE SET mime_type = EXCLUDED.mime_type,
                     byte_size = EXCLUDED.byte_size,
                     content = EXCLUDED.content
       WHERE artist_media.account_id = EXCLUDED.account_id
         AND artist_media.media_type = EXCLUDED.media_type`,
      [mediaId, accountId, mediaType, mimeType, content.length, content],
    );
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function getAccountMedia(accountId, mediaId) {
  const db = requirePool();
  const result = await db.query(
    `SELECT mime_type, byte_size, content
       FROM artist_media
      WHERE account_id = $1 AND id = $2`,
    [accountId, mediaId],
  );
  return result.rows[0] || null;
}

export async function deleteAccountMedia(accountId, mediaId) {
  const db = requirePool();
  const result = await db.query(
    'DELETE FROM artist_media WHERE id = $1 AND account_id = $2',
    [mediaId, accountId],
  );
  return result.rowCount > 0;
}

export async function deleteAllAccountMedia(accountId) {
  const db = requirePool();
  await db.query('DELETE FROM artist_media WHERE account_id = $1', [accountId]);
}

export async function listPublishedArtists(limit = 100) {
  const db = requirePool();
  const result = await db.query(
    `SELECT public_slug, public_data - 'photos' - 'videos' - 'socials' AS public_data, updated_at
       FROM artist_profiles
      WHERE is_published = true AND public_slug IS NOT NULL
      ORDER BY updated_at DESC
      LIMIT $1`,
    [Math.max(1, Math.min(100, limit))],
  );
  return result.rows;
}

export async function getPublishedArtistBySlug(slug) {
  const db = requirePool();
  const result = await db.query(
    `SELECT artist_profiles.account_id, artist_profiles.public_slug, artist_profiles.public_data
       FROM artist_profiles
      WHERE artist_profiles.public_slug = $1 AND artist_profiles.is_published = true`,
    [slug],
  );
  return result.rows[0] || null;
}

export async function getContactSharingDocument() {
  const db = requirePool();
  const result = await db.query(
    `SELECT document_type, version, title, body, status, published_at
       FROM legal_documents
      WHERE document_type = 'contact_sharing'
       ORDER BY CASE status WHEN 'published' THEN 0 WHEN 'draft' THEN 1 ELSE 2 END,
                created_at DESC
      LIMIT 1`,
  );
  return result.rows[0] || null;
}

export async function getAdminContactSharingDocument() {
  const db = requirePool();
  const result = await db.query(
    `SELECT document_type, version, title, body, status, published_at
       FROM legal_documents
      WHERE document_type = 'contact_sharing'
      ORDER BY CASE status WHEN 'draft' THEN 0 WHEN 'published' THEN 1 ELSE 2 END,
               created_at DESC
      LIMIT 1`,
  );
  return result.rows[0] || null;
}

export async function createContactRequest({
  artistSlug,
  requesterAccountId,
  requesterName,
  requesterEmail,
  requesterPhone,
  eventType,
  eventDate,
  city,
  message,
  consentVersion,
}) {
  const db = requirePool();
  const client = await db.connect();
  const id = randomUUID();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`contact:${requesterAccountId}`]);
    const artist = await client.query(
      `SELECT artist_profiles.account_id
         FROM artist_profiles
        WHERE artist_profiles.public_slug = $1 AND artist_profiles.is_published = true
        FOR SHARE`,
      [artistSlug],
    );
    if (!artist.rowCount) {
      throw Object.assign(new Error('Esse perfil não está mais publicado.'), { status: 404 });
    }
    const document = await client.query(
      `SELECT version
         FROM legal_documents
        WHERE document_type = 'contact_sharing' AND status = 'published'
        ORDER BY published_at DESC
        LIMIT 1`,
    );
    if (!document.rowCount || document.rows[0].version !== consentVersion) {
      throw Object.assign(new Error('O aviso de compartilhamento mudou ou ainda aguarda revisão. Atualize a página antes de enviar.'), { status: 409 });
    }
    const recent = await client.query(
      `SELECT count(*)::integer AS total
         FROM contact_requests
        WHERE requester_account_id = $1 AND created_at >= now() - interval '1 hour'`,
      [requesterAccountId],
    );
    if (recent.rows[0].total >= 5) {
      throw Object.assign(new Error('Você atingiu o limite de pedidos por hora. Tente novamente mais tarde.'), { status: 429 });
    }
    if (artist.rows[0].account_id === requesterAccountId) {
      throw Object.assign(new Error('Não é possível enviar um pedido para o próprio perfil.'), { status: 400 });
    }
    await client.query(
      `INSERT INTO contact_requests (
         id, requester_account_id, artist_account_id, requester_name, requester_email,
         requester_phone, event_type, event_date, city, message
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [id, requesterAccountId, artist.rows[0].account_id, requesterName, requesterEmail,
        requesterPhone, eventType, eventDate || null, city, message],
    );
    await client.query(
      `INSERT INTO contact_request_consents (
         contact_request_id, requester_account_id, document_type, document_version
       ) VALUES ($1, $2, 'contact_sharing', $3)`,
      [id, requesterAccountId, consentVersion],
    );
    await client.query('COMMIT');
    return { id, status: 'new' };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function listContactRequests(accountId, direction) {
  const db = requirePool();
  const result = direction === 'received'
    ? await db.query(
      `SELECT contact_requests.id, contact_requests.requester_name, contact_requests.requester_email,
              contact_requests.requester_phone, contact_requests.event_type, contact_requests.event_date,
              contact_requests.city, contact_requests.message, contact_requests.status, contact_requests.created_at,
              artist_profiles.public_slug, artist_profiles.public_data->>'name' AS artist_name
         FROM contact_requests
         JOIN artist_profiles ON artist_profiles.account_id = contact_requests.artist_account_id
        WHERE contact_requests.artist_account_id = $1
        ORDER BY contact_requests.created_at DESC
        LIMIT 100`,
      [accountId],
    )
    : await db.query(
      `SELECT contact_requests.id, contact_requests.requester_name, contact_requests.event_type,
              contact_requests.event_date, contact_requests.city, contact_requests.message,
              contact_requests.status, contact_requests.created_at,
              artist_profiles.public_slug, artist_profiles.public_data->>'name' AS artist_name
         FROM contact_requests
         JOIN artist_profiles ON artist_profiles.account_id = contact_requests.artist_account_id
        WHERE contact_requests.requester_account_id = $1
        ORDER BY contact_requests.created_at DESC
        LIMIT 100`,
      [accountId],
    );
  return result.rows;
}

export async function updateContactRequestStatus(artistAccountId, requestId, status) {
  const db = requirePool();
  const result = await db.query(
    `UPDATE contact_requests
        SET status = $3, updated_at = now()
      WHERE id = $1 AND artist_account_id = $2 AND status IN ('new', 'read')
      RETURNING id, status`,
    [requestId, artistAccountId, status],
  );
  return result.rows[0] || null;
}

export async function createModerationReport({ reporterAccountId, targetSlug, reason, details }) {
  const db = requirePool();
  const protocol = `SMP-${randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`;
  const result = await db.query(
    `INSERT INTO moderation_reports (id, reporter_account_id, target_account_id, target_slug, reason, details, protocol)
     SELECT $1, $2, artist_profiles.account_id, artist_profiles.public_slug, $3, $4, $6
       FROM artist_profiles
      WHERE artist_profiles.public_slug = $5 AND artist_profiles.is_published = true
        AND artist_profiles.account_id <> $2
     RETURNING id, status, protocol, created_at`,
    [randomUUID(), reporterAccountId, reason, details, targetSlug, protocol],
  );
  if (!result.rowCount) {
    throw Object.assign(new Error('O perfil não está disponível para denúncia.'), { status: 404 });
  }
  return result.rows[0];
}

export async function listModerationReports() {
  const db = requirePool();
  const result = await db.query(
    `SELECT moderation_reports.id, moderation_reports.target_slug, moderation_reports.reason,
            moderation_reports.details, moderation_reports.status, moderation_reports.moderation_note,
            moderation_reports.created_at, moderation_reports.updated_at,
            reporter.display_name AS reporter_name,
            target_profile.public_data->>'name' AS target_name
       FROM moderation_reports
       JOIN accounts AS reporter ON reporter.id = moderation_reports.reporter_account_id
       JOIN artist_profiles AS target_profile ON target_profile.account_id = moderation_reports.target_account_id
      ORDER BY CASE moderation_reports.status
                 WHEN 'new' THEN 0
                 WHEN 'in_review' THEN 1
                 ELSE 2
               END,
               moderation_reports.created_at DESC
      LIMIT 200`,
  );
  return result.rows;
}

export async function updateModerationReport({ actorAccountId, reportId, status, note }) {
  const db = requirePool();
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const updated = await client.query(
      `UPDATE moderation_reports
          SET status = $2, moderation_note = $3, updated_at = now(),
              resolved_at = CASE WHEN $2 IN ('resolved', 'dismissed') THEN now() ELSE NULL END
        WHERE id = $1
        RETURNING id, status, moderation_note`,
      [reportId, status, note],
    );
    if (!updated.rowCount) {
      await client.query('ROLLBACK');
      return null;
    }
    await client.query(
      `INSERT INTO platform_audit_events (id, actor_account_id, event_type, subject_id, details)
       VALUES ($1, $2, 'moderation_report_updated', $3, $4::jsonb)`,
      [randomUUID(), actorAccountId, reportId, JSON.stringify({ status })],
    );
    await client.query('COMMIT');
    return updated.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function publishContactSharingDocument(actorAccountId) {
  const db = requirePool();
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const document = await client.query(
      `SELECT version
         FROM legal_documents
        WHERE document_type = 'contact_sharing' AND status = 'draft'
        ORDER BY created_at DESC
        LIMIT 1
        FOR UPDATE`,
    );
    if (!document.rowCount) {
      throw Object.assign(new Error('Não há uma minuta pendente para publicação.'), { status: 404 });
    }
    await client.query(
      `UPDATE legal_documents
          SET status = 'retired'
        WHERE document_type = 'contact_sharing' AND status = 'published'`,
    );
    await client.query(
      `UPDATE legal_documents
          SET status = 'published', published_at = now(), published_by = $2
        WHERE document_type = 'contact_sharing' AND version = $1`,
      [document.rows[0].version, actorAccountId],
    );
    await client.query(
      `INSERT INTO platform_audit_events (id, actor_account_id, event_type, subject_id, details)
       VALUES ($1, $2, 'contact_sharing_document_published', $3, '{}'::jsonb)`,
      [randomUUID(), actorAccountId, document.rows[0].version],
    );
    await client.query('COMMIT');
    return document.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function getLegalDocuments() {
  const db = requirePool();
  const result = await db.query(
    `SELECT document_type, version, title, body, status, published_at
       FROM legal_documents
      WHERE document_type IN ('terms', 'privacy', 'cookies', 'community')
      ORDER BY document_type, created_at DESC`,
  );
  return result.rows;
}

export async function getRequiredConsents() {
  const db = requirePool();
  const result = await db.query(
    `SELECT document_type, version, title, body, status
       FROM legal_documents
      WHERE document_type IN ('terms', 'privacy')
        AND status = 'published'
      ORDER BY document_type, created_at DESC`,
  );
  const documents = {};
  for (const row of result.rows) {
    if (!documents[row.document_type]) documents[row.document_type] = row;
  }
  return documents;
}

export async function saveAccountConsents(accountId, termsVersion, privacyVersion, ipAddress, userAgent) {
  const db = requirePool();
  const result = await db.query(
    `INSERT INTO account_consents (account_id, terms_version, privacy_version, ip_address, user_agent)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (account_id)
     DO UPDATE SET terms_version = EXCLUDED.terms_version,
                   privacy_version = EXCLUDED.privacy_version,
                   accepted_at = CASE
                     WHEN account_consents.terms_version = EXCLUDED.terms_version
                      AND account_consents.privacy_version = EXCLUDED.privacy_version
                     THEN account_consents.accepted_at
                     ELSE now()
                   END,
                   ip_address = EXCLUDED.ip_address,
                   user_agent = EXCLUDED.user_agent
     RETURNING terms_version, privacy_version, accepted_at`,
    [accountId, termsVersion, privacyVersion, ipAddress || null, userAgent.slice(0, 500)],
  );
  return result.rows[0];
}

export async function getAccountConsent(accountId) {
  const db = requirePool();
  const result = await db.query(
    `SELECT terms_version, privacy_version, accepted_at
       FROM account_consents
      WHERE account_id = $1`,
    [accountId],
  );
  return result.rows[0] || null;
}

export async function setArtistFavorite(accountId, artistSlug, favorite) {
  const db = requirePool();
  if (!favorite) {
    await db.query(
      `DELETE FROM artist_favorites
        WHERE account_id = $1
          AND artist_account_id = (SELECT account_id FROM artist_profiles WHERE public_slug = $2)`,
      [accountId, artistSlug],
    );
    return false;
  }
  const result = await db.query(
    `INSERT INTO artist_favorites (account_id, artist_account_id)
     SELECT $1, artist_profiles.account_id
       FROM artist_profiles
      WHERE artist_profiles.public_slug = $2
        AND artist_profiles.is_published = true
        AND artist_profiles.account_id <> $1
     ON CONFLICT (account_id, artist_account_id) DO NOTHING
     RETURNING artist_account_id`,
    [accountId, artistSlug],
  );
  return result.rowCount > 0;
}

export async function listArtistFavorites(accountId) {
  const db = requirePool();
  const result = await db.query(
    `SELECT artist_profiles.public_slug, artist_profiles.public_data - 'photos' - 'videos' - 'socials' AS public_data,
            artist_favorites.created_at
       FROM artist_favorites
       JOIN artist_profiles ON artist_profiles.account_id = artist_favorites.artist_account_id
      WHERE artist_favorites.account_id = $1
        AND artist_profiles.is_published = true
      ORDER BY artist_favorites.created_at DESC`,
    [accountId],
  );
  return result.rows;
}

export async function createArtistReview({ reviewerAccountId, artistSlug, rating, comment, contactRequestId }) {
  const db = requirePool();
  if (!contactRequestId) {
    throw Object.assign(new Error('Uma avaliação exige um pedido encerrado relacionado ao artista.'), { status: 400 });
  }
  try {
    const result = await db.query(
      `INSERT INTO artist_reviews (
         id, reviewer_account_id, artist_account_id, contact_request_id, rating, comment
       )
       SELECT $1, $2, artist_profiles.account_id, contact_requests.id, $4, $5
         FROM artist_profiles
         JOIN contact_requests
           ON contact_requests.artist_account_id = artist_profiles.account_id
        WHERE artist_profiles.public_slug = $6
          AND artist_profiles.is_published = true
          AND artist_profiles.account_id <> $2
          AND contact_requests.id = $3
          AND contact_requests.requester_account_id = $2
          AND contact_requests.status = 'closed'
       RETURNING id, rating, comment, status, created_at`,
      [randomUUID(), reviewerAccountId, contactRequestId, rating, comment, artistSlug],
    );
    if (!result.rowCount) {
      throw Object.assign(new Error('A avaliação exige um pedido encerrado entre sua conta e este artista.'), { status: 403 });
    }
    return result.rows[0];
  } catch (error) {
    if (error.code === '23505' && error.constraint === 'artist_reviews_one_per_request_idx') {
      throw Object.assign(new Error('Este pedido já possui uma avaliação.'), { status: 409 });
    }
    throw error;
  }
}

export async function listArtistReviews(artistSlug) {
  const db = requirePool();
  const result = await db.query(
    `SELECT artist_reviews.id, artist_reviews.rating, artist_reviews.comment,
            artist_reviews.created_at, accounts.display_name AS reviewer_name
       FROM artist_reviews
       JOIN artist_profiles ON artist_profiles.account_id = artist_reviews.artist_account_id
       JOIN accounts ON accounts.id = artist_reviews.reviewer_account_id
      WHERE artist_profiles.public_slug = $1
        AND artist_profiles.is_published = true
        AND artist_reviews.status = 'published'
      ORDER BY artist_reviews.created_at DESC
      LIMIT 100`,
    [artistSlug],
  );
  const summary = await db.query(
    `SELECT count(*)::integer AS total,
            coalesce(round(avg(rating)::numeric, 1), 0)::float AS average
       FROM artist_reviews
       JOIN artist_profiles ON artist_profiles.account_id = artist_reviews.artist_account_id
      WHERE artist_profiles.public_slug = $1
        AND artist_reviews.status = 'published'`,
    [artistSlug],
  );
  return { reviews: result.rows, summary: summary.rows[0] };
}

export async function createCampaign({ artistAccountId, name, budgetCents, region, municipalities, categories, startsAt, endsAt }) {
  const db = requirePool();
  const result = await db.query(
    `INSERT INTO geographic_campaigns (
       id, artist_account_id, name, budget_cents, region,
       municipalities, categories, starts_at, ends_at, status
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'draft')
     RETURNING id, name, budget_cents, region, municipalities, categories,
               starts_at, ends_at, status, created_at`,
    [randomUUID(), artistAccountId, name, budgetCents, region,
      municipalities, categories, startsAt, endsAt],
  );
  return result.rows[0];
}

export async function listCampaigns(artistAccountId) {
  const db = requirePool();
  const result = await db.query(
    `SELECT geographic_campaigns.*,
            coalesce(sum(campaign_metrics.impressions), 0)::integer AS impressions,
            coalesce(sum(campaign_metrics.views), 0)::integer AS views,
            coalesce(sum(campaign_metrics.clicks), 0)::integer AS clicks
       FROM geographic_campaigns
       LEFT JOIN campaign_metrics ON campaign_metrics.campaign_id = geographic_campaigns.id
      WHERE geographic_campaigns.artist_account_id = $1
      GROUP BY geographic_campaigns.id
      ORDER BY geographic_campaigns.created_at DESC
      LIMIT 100`,
    [artistAccountId],
  );
  return result.rows;
}

export async function updateCampaignStatus(artistAccountId, campaignId, status) {
  const db = requirePool();
  const result = await db.query(
    `UPDATE geographic_campaigns
        SET status = $3, updated_at = now()
      WHERE id = $1 AND artist_account_id = $2
        AND status NOT IN ('ended', 'cancelled')
      RETURNING id, name, status, starts_at, ends_at`,
    [campaignId, artistAccountId, status],
  );
  return result.rows[0] || null;
}
