import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import {
  consumeOAuthState,
  createContactRequest,
  createModerationReport,
  createOAuthAccount,
  createSession,
  databaseConfigured,
  deleteAllAccountMedia,
  deleteAccountMedia,
  deleteSession,
  getAccountMedia,
  getAdminContactSharingDocument,
  getContactSharingDocument,
  findAccountByEmail,
  findAccountByIdentity,
  getPublishedArtistBySlug,
  findSession,
  getAccountState,
  listContactRequests,
  listModerationReports,
  listPublishedArtists,
  publishContactSharingDocument,
  registerAccount,
  saveAccountMedia,
  saveAccountState,
  storeOAuthState,
  updateContactRequestStatus,
  updateModerationReport,
  getLegalDocuments,
  getRequiredConsents,
  saveAccountConsents,
  getAccountConsent,
  setArtistFavorite,
  listArtistFavorites,
  createArtistReview,
  listArtistReviews,
  createCampaign,
  listCampaigns,
  updateCampaignStatus,
} from './database.mjs';

const scrypt = promisify(scryptCallback);
const sessionLifetimeSeconds = 7 * 24 * 60 * 60;
const oauthStateLifetimeMs = 10 * 60 * 1000;
const requestLimits = new Map();
let dummyPasswordHashPromise;
const jwks = {
  google: createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs')),
  microsoft: createRemoteJWKSet(new URL('https://login.microsoftonline.com/common/discovery/v2.0/keys')),
};

function json(res, status, data) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  res.end(JSON.stringify(data));
}

function secureStringEqual(leftValue, rightValue) {
  if (typeof leftValue !== 'string' || typeof rightValue !== 'string') return false;
  const left = Buffer.from(leftValue);
  const right = Buffer.from(rightValue);
  return left.length === right.length && timingSafeEqual(left, right);
}

function sendError(message, status) {
  return Object.assign(new Error(message), { status });
}

function secureCookies() {
  return process.env.NODE_ENV === 'production';
}

function sessionCookieName() {
  return secureCookies() ? '__Host-snmp_session' : 'snmp_session';
}

function cookieValue(req, name) {
  const cookies = String(req.headers.cookie || '').split(';');
  for (const cookie of cookies) {
    const separator = cookie.indexOf('=');
    if (separator < 0 || cookie.slice(0, separator).trim() !== name) continue;
    return cookie.slice(separator + 1).trim();
  }
  return '';
}

function cookieHeader(name, value, maxAge, path = '/') {
  return `${name}=${value}; Path=${path}; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secureCookies() ? '; Secure' : ''}`;
}

function appendCookie(res, cookie) {
  const existing = res.getHeader('set-cookie');
  res.setHeader('set-cookie', existing ? [...(Array.isArray(existing) ? existing : [existing]), cookie] : cookie);
}

function digest(value) {
  return createHash('sha256').update(value).digest('hex');
}

function appBaseUrl() {
  const configured = process.env.APP_BASE_URL?.trim();
  if (!configured) throw sendError('APP_BASE_URL não está configurado no servidor.', 503);
  let url;
  try {
    url = new URL(configured);
  } catch {
    throw sendError('APP_BASE_URL não é uma URL válida.', 503);
  }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || url.pathname !== '/') {
    throw sendError('APP_BASE_URL precisa ser a origem pública do app.', 503);
  }
  if (process.env.NODE_ENV === 'production' && url.protocol !== 'https:') {
    throw sendError('O login exige APP_BASE_URL com HTTPS em produção.', 503);
  }
  return url;
}

function isLocalHostname(hostname) {
  return ['localhost', '127.0.0.1', '::1'].includes(hostname.toLowerCase());
}

function isSameOrigin(req) {
  const origin = req.headers.origin;
  if (typeof origin !== 'string') return false;
  let supplied;
  try {
    supplied = new URL(origin);
  } catch {
    return false;
  }
  const host = (req.headers.host || '').split(':')[0].replace(/^\[|\]$/g, '').toLowerCase();
  if (process.env.NODE_ENV !== 'production' && isLocalHostname(supplied.hostname) && isLocalHostname(host)) return true;
  try {
    return supplied.origin === appBaseUrl().origin;
  } catch {
    return false;
  }
}

function enforceSameOrigin(req) {
  if (!isSameOrigin(req)) throw sendError('Origem não autorizada.', 403);
}

function isAllowedOAuthState(req, provider, state) {
  return secureStringEqual(cookieValue(req, `snmp_oauth_${provider}`), state);
}

async function readJson(req, maxBytes = 1024 * 1024) {
  if (!String(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) {
    throw sendError('Envie os dados no formato JSON.', 415);
  }
  const declaredLength = Number(req.headers['content-length']);
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    throw sendError('A solicitação ultrapassa o limite permitido.', 413);
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) throw sendError('A solicitação ultrapassa o limite permitido.', 413);
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('invalid object');
    return value;
  } catch {
    throw sendError('O corpo JSON da solicitação é inválido.', 400);
  }
}

async function readBinary(req, maxBytes) {
  const declaredLength = Number(req.headers['content-length']);
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    throw sendError('O arquivo ultrapassa o limite de 8 MB.', 413);
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) throw sendError('O arquivo ultrapassa o limite de 8 MB.', 413);
    chunks.push(chunk);
  }
  if (!size) throw sendError('O arquivo está vazio.', 400);
  return Buffer.concat(chunks, size);
}

function allowAttempt(req, action, maximum, windowMs) {
  const address = req.socket.remoteAddress || 'unknown';
  const key = `${action}:${address}`;
  const now = Date.now();
  const record = requestLimits.get(key);
  if (!record || record.resetAt <= now) {
    requestLimits.set(key, { count: 1, resetAt: now + windowMs });
    if (requestLimits.size > 10000) {
      for (const [storedKey, value] of requestLimits) if (value.resetAt <= now) requestLimits.delete(storedKey);
      while (requestLimits.size > 10000) requestLimits.delete(requestLimits.keys().next().value);
    }
    return;
  }
  if (record.count >= maximum) throw sendError('Muitas tentativas. Aguarde alguns minutos e tente novamente.', 429);
  record.count++;
}

function normalizedEmail(value) {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return `scrypt$16384$8$1$${salt.toString('base64url')}$${hash.toString('base64url')}`;
}

async function dummyPasswordHash() {
  if (!dummyPasswordHashPromise) dummyPasswordHashPromise = hashPassword(randomBytes(32).toString('hex'));
  return dummyPasswordHashPromise;
}

async function checkPassword(password, storedHash) {
  if (typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt' || parts[1] !== '16384' || parts[2] !== '8' || parts[3] !== '1') return false;
  let salt;
  let expected;
  try {
    salt = Buffer.from(parts[4], 'base64url');
    expected = Buffer.from(parts[5], 'base64url');
  } catch {
    return false;
  }
  if (salt.length !== 16 || expected.length !== 64) return false;
  const actual = await scrypt(password, salt, expected.length, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return timingSafeEqual(actual, expected);
}

async function startSession(req, res, accountId) {
  const previous = cookieValue(req, sessionCookieName());
  if (previous && previous.length <= 100) await deleteSession(digest(previous));
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + sessionLifetimeSeconds * 1000);
  await createSession(accountId, digest(token), expiresAt);
  appendCookie(res, cookieHeader(sessionCookieName(), token, sessionLifetimeSeconds));
}

async function currentAccount(req) {
  const token = cookieValue(req, sessionCookieName());
  if (!token || token.length > 100) return null;
  return findSession(digest(token));
}

function publicUser(account) {
  return {
    id: account.id,
    email: account.email,
    emailVerified: account.email_verified,
    displayName: account.display_name || '',
    role: isAdministrator(account.id) ? 'admin' : (account.account_role || 'musician'),
  };
}

function isAdministrator(accountId) {
  const allowedIds = (process.env.ADMIN_ACCOUNT_IDS || '').split(',')
    .map(value => value.trim().toLowerCase())
    .filter(value => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value));
  return allowedIds.includes(String(accountId).toLowerCase());
}

function requireRole(account, role) {
  const effectiveRole = isAdministrator(account.id) ? 'admin' : (account.account_role || 'musician');
  if (effectiveRole !== role && effectiveRole !== 'admin') {
    throw sendError('Sua conta não tem permissão para esta ação.', 403);
  }
}

function publicArtist(row) {
  const data = row.public_data && typeof row.public_data === 'object' && !Array.isArray(row.public_data)
    ? row.public_data : {};
  const text = (value, maximum) => typeof value === 'string' ? value.trim().slice(0, maximum) : '';
  const allowedTypes = ['Solo', 'Dupla', 'Banda', 'DJ'];
  const styles = Array.isArray(data.styles)
    ? data.styles.filter(value => typeof value === 'string' && value.trim()).map(value => value.trim().slice(0, 40)).slice(0, 8)
    : [];
  const events = Array.isArray(data.events)
    ? data.events.filter(value => typeof value === 'string' && value.trim()).map(value => value.trim().slice(0, 80)).slice(0, 10)
    : [];
  const socials = {};
  if (data.socials && typeof data.socials === 'object' && !Array.isArray(data.socials)) {
    for (const key of ['instagram', 'youtube', 'tiktok', 'facebook', 'spotify', 'website']) {
      const value = data.socials[key];
      if (typeof value === 'string' && value.length <= 512 && value.startsWith('https://')) socials[key] = value;
    }
  }
  const photos = Array.isArray(data.photos)
    ? data.photos.filter(value => typeof value === 'string' && value.length <= 12 * 1024 * 1024 &&
      /^data:image\/(?:jpeg|png|webp);base64,/i.test(value)).slice(0, 5)
    : [];
  const videos = Array.isArray(data.videos)
    ? data.videos.filter(video => video && typeof video.title === 'string' && typeof video.url === 'string' &&
      video.title.length <= 120 && /^https:\/\/(?:www\.)?(?:youtube\.com|youtu\.be|vimeo\.com)\//i.test(video.url)).slice(0, 3)
    : [];
  const baseFee = Number.isFinite(data.baseFee) && data.baseFee >= 0 ? Math.min(1000000, Math.round(data.baseFee)) : 0;
  const minFee = Number.isFinite(data.minFee) && data.minFee >= 0 ? Math.min(1000000, Math.round(data.minFee)) : 0;
  return {
    slug: row.public_slug,
    name: text(data.name, 120),
    type: allowedTypes.includes(data.type) ? data.type : 'Solo',
    city: text(data.city, 120),
    uf: /^[A-Z]{2}$/.test(data.uf || '') ? data.uf : '',
    styles,
    fee: minFee || baseFee,
    members: Number.isInteger(data.members) ? Math.min(50, Math.max(1, data.members)) : 1,
    events,
    bio: text(data.bio, 4000),
    formation: text(data.formation, 120),
    baseFee,
    minFee,
    socials,
    videos,
    photos,
    publicAccount: true,
    updatedAt: row.updated_at || null,
  };
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value &&
    date >= new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00.000Z');
}

function administratorOnly(account) {
  if (!isAdministrator(account.id)) throw sendError('Acesso restrito à administração.', 403);
}

function providerConfig(provider) {
  const clientId = process.env[provider === 'google' ? 'GOOGLE_CLIENT_ID' : 'MICROSOFT_CLIENT_ID']?.trim();
  const clientSecret = process.env[provider === 'google' ? 'GOOGLE_CLIENT_SECRET' : 'MICROSOFT_CLIENT_SECRET']?.trim();
  if (!clientId || !clientSecret) throw sendError(`Login ${provider} não configurado no servidor.`, 503);
  const base = appBaseUrl();
  return {
    clientId,
    clientSecret,
    redirectUri: new URL(`/api/auth/${provider}/callback`, base).toString(),
  };
}

function providerAvailable(provider) {
  const id = process.env[provider === 'google' ? 'GOOGLE_CLIENT_ID' : 'MICROSOFT_CLIENT_ID'];
  const secret = process.env[provider === 'google' ? 'GOOGLE_CLIENT_SECRET' : 'MICROSOFT_CLIENT_SECRET'];
  return Boolean(id?.trim() && secret?.trim() && process.env.APP_BASE_URL?.trim());
}

function authRedirect(res, error = '') {
  const location = error ? `/?auth_error=${encodeURIComponent(error)}` : '/';
  res.writeHead(303, { location, 'cache-control': 'no-store' });
  res.end();
}

async function beginOAuth(req, res, provider) {
  if (req.method !== 'GET') throw sendError('Método não permitido.', 405);
  if (req.headers['sec-fetch-site'] === 'cross-site' || (req.headers.origin && !isSameOrigin(req))) {
    throw sendError('Origem não autorizada.', 403);
  }
  allowAttempt(req, `oauth-${provider}`, 20, 15 * 60 * 1000);
  const config = providerConfig(provider);
  const state = randomBytes(32).toString('base64url');
  const nonce = randomBytes(32).toString('base64url');
  const verifier = randomBytes(48).toString('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  const stateCookie = `snmp_oauth_${provider}`;
  await storeOAuthState(digest(state), provider, nonce, verifier, new Date(Date.now() + oauthStateLifetimeMs));
  appendCookie(res, cookieHeader(stateCookie, state, Math.floor(oauthStateLifetimeMs / 1000), `/api/auth/${provider}`));

  const endpoint = provider === 'google'
    ? 'https://accounts.google.com/o/oauth2/v2/auth'
    : 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize';
  const authorization = new URL(endpoint);
  authorization.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    nonce,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    ...(provider === 'microsoft' ? { prompt: 'select_account' } : {}),
  }).toString();
  res.writeHead(302, { location: authorization.toString(), 'cache-control': 'no-store' });
  res.end();
}

async function exchangeOAuthCode(provider, code, stateRow) {
  const config = providerConfig(provider);
  const tokenUrl = provider === 'google'
    ? 'https://oauth2.googleapis.com/token'
    : 'https://login.microsoftonline.com/common/oauth2/v2.0/token';
  let response;
  try {
    response = await fetch(tokenUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: config.redirectUri,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        code_verifier: stateRow.code_verifier,
      }),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw sendError(`Não foi possível conectar ao provedor ${provider}.`, 502);
  }
  if (!response.ok) throw sendError(`O provedor ${provider} recusou a autenticação.`, 502);
  let tokens;
  try {
    tokens = await response.json();
  } catch {
    throw sendError(`O provedor ${provider} retornou uma resposta inválida.`, 502);
  }
  if (typeof tokens.id_token !== 'string') throw sendError(`O provedor ${provider} não retornou um token de identidade.`, 502);

  let verified;
  try {
    verified = await jwtVerify(tokens.id_token, jwks[provider], { audience: config.clientId });
  } catch {
    throw sendError(`Não foi possível verificar a identidade retornada pelo ${provider}.`, 401);
  }
  const claims = verified.payload;
  if (!secureStringEqual(claims.nonce, stateRow.nonce) || typeof claims.sub !== 'string' || !claims.sub ||
      claims.azp && claims.azp !== config.clientId ||
      Array.isArray(claims.aud) && claims.aud.length > 1 && claims.azp !== config.clientId) {
    throw sendError('Não foi possível validar a identidade retornada pelo provedor.', 401);
  }
  if (provider === 'google') {
    if (!['https://accounts.google.com', 'accounts.google.com'].includes(String(claims.iss)) || claims.email_verified !== true) {
      throw sendError('O Google não confirmou o endereço de e-mail desta conta.', 401);
    }
  } else {
    const tenantId = typeof claims.tid === 'string' ? claims.tid : '';
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(tenantId) ||
        claims.iss !== `https://login.microsoftonline.com/${tenantId}/v2.0`) {
      throw sendError('Não foi possível validar a organização da conta Microsoft.', 401);
    }
  }
  const rawEmail = typeof claims.email === 'string' ? claims.email : null;
  const email = rawEmail ? normalizedEmail(rawEmail) : null;
  if (rawEmail && !email) throw sendError('O provedor retornou um e-mail inválido.', 401);
  const displayName = typeof claims.name === 'string' ? claims.name.trim().slice(0, 120) : '';
  return {
    subject: claims.sub,
    email,
    emailVerified: claims.email_verified === true,
    displayName,
  };
}

async function finishOAuth(req, res, provider, url) {
  if (req.method !== 'GET') throw sendError('Método não permitido.', 405);
  const state = url.searchParams.get('state') || '';
  const code = url.searchParams.get('code') || '';
  const stateCookie = `snmp_oauth_${provider}`;
  appendCookie(res, cookieHeader(stateCookie, '', 0, `/api/auth/${provider}`));
  if (!isAllowedOAuthState(req, provider, state)) return authRedirect(res, 'oauth_state');
  const stateRow = await consumeOAuthState(digest(state), provider);
  if (!stateRow) return authRedirect(res, 'oauth_expired');
  if (!code || code.length > 4096) return authRedirect(res, 'oauth_failed');

  const identity = await exchangeOAuthCode(provider, code, stateRow);
  let account = await findAccountByIdentity(provider, identity.subject);
  if (!account) {
    try {
      account = await createOAuthAccount({ ...identity, provider, subject: identity.subject });
    } catch (error) {
      if (error.code === '23505') return authRedirect(res, 'account_exists');
      throw error;
    }
  }
  await startSession(req, res, account.id);
  authRedirect(res);
}

export async function authProviders() {
  return {
    google: providerAvailable('google'),
    microsoft: providerAvailable('microsoft'),
  };
}

export async function handleAuthRequest(req, res, url) {
  if (!databaseConfigured()) throw sendError('PostgreSQL não configurado. Defina DATABASE_URL e execute as migrações.', 503);

  const path = url.pathname;
  if (path === '/api/artists' && req.method === 'GET') {
    const artists = await listPublishedArtists();
    return json(res, 200, { artists: artists.map(publicArtist) });
  }
  const publicArtistMatch = /^\/api\/artists\/([a-z0-9-]{1,100})$/.exec(path);
  if (publicArtistMatch && req.method === 'GET') {
    const artist = await getPublishedArtistBySlug(publicArtistMatch[1]);
    return artist ? json(res, 200, { artist: publicArtist(artist) }) : json(res, 404, { error: 'Artista não encontrado.' });
  }
  if (path === '/api/legal/contact-sharing' && req.method === 'GET') {
    const document = await getContactSharingDocument();
    if (!document) return json(res, 404, { error: 'Aviso de compartilhamento não encontrado.' });
    return json(res, 200, {
      document: {
        type: document.document_type,
        version: document.version,
        title: document.title,
        body: document.body,
        status: document.status,
        acceptingRequests: document.status === 'published',
      },
    });
  }

  if (path === '/api/legal/documents' && req.method === 'GET') {
    return json(res, 200, { documents: await getLegalDocuments() });
  }

  if (path === '/api/account/consents' && req.method === 'GET') {
    const account = await currentAccount(req);
    if (!account) return json(res, 401, { error: 'Sua sessão expirou. Entre novamente.' });
    return json(res, 200, {
      consent: await getAccountConsent(account.id),
      required: await getRequiredConsents(),
    });
  }

  if (path === '/api/account/consents' && req.method === 'POST') {
    enforceSameOrigin(req);
    const account = await currentAccount(req);
    if (!account) return json(res, 401, { error: 'Sua sessão expirou. Entre novamente.' });
    const body = await readJson(req, 4096);
    const required = await getRequiredConsents();
    const termsVersion = typeof body.termsVersion === 'string' ? body.termsVersion : '';
    const privacyVersion = typeof body.privacyVersion === 'string' ? body.privacyVersion : '';
    if (body.accept !== true || !required.terms || termsVersion !== required.terms.version ||
        !required.privacy || privacyVersion !== required.privacy.version) {
      throw sendError('É necessário aceitar as versões vigentes dos termos e da política de privacidade.', 409);
    }
    const ipAddress = req.socket.remoteAddress || null;
    const userAgent = String(req.headers['user-agent'] || '').slice(0, 500);
    const consent = await saveAccountConsents(account.id, termsVersion, privacyVersion, ipAddress, userAgent);
    return json(res, 200, { consent });
  }

  if (path === '/api/account/favorites' && req.method === 'GET') {
    const account = await currentAccount(req);
    if (!account) return json(res, 401, { error: 'Sua sessão expirou. Entre novamente.' });
    requireRole(account, 'contractor');
    return json(res, 200, { artists: await listArtistFavorites(account.id) });
  }

  const favoriteMatch = /^\/api\/artists\/([a-z0-9-]{1,100})\/favorite$/.exec(path);
  if (favoriteMatch && req.method === 'PUT') {
    enforceSameOrigin(req);
    const account = await currentAccount(req);
    if (!account) return json(res, 401, { error: 'Sua sessão expirou. Entre novamente.' });
    requireRole(account, 'contractor');
    const body = await readJson(req, 1024);
    if (typeof body.favorite !== 'boolean') throw sendError('Informe o estado do favorito.', 400);
    const added = await setArtistFavorite(account.id, favoriteMatch[1], body.favorite);
    return json(res, 200, { favorite: body.favorite, added });
  }

  const publicReviewMatch = /^\/api\/artists\/([a-z0-9-]{1,100})\/reviews$/.exec(path);
  if (publicReviewMatch && req.method === 'GET') {
    return json(res, 200, await listArtistReviews(publicReviewMatch[1]));
  }
  if (publicReviewMatch && req.method === 'POST') {
    enforceSameOrigin(req);
    const account = await currentAccount(req);
    if (!account) return json(res, 401, { error: 'Entre em uma conta para avaliar um artista.' });
    requireRole(account, 'contractor');
    const body = await readJson(req, 8192);
    const rating = Number(body.rating);
    const comment = typeof body.comment === 'string' ? body.comment.trim() : '';
    const contactRequestId = typeof body.contactRequestId === 'string' &&
      /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(body.contactRequestId)
      ? body.contactRequestId
      : null;
    if (!contactRequestId) {
      throw sendError('Só é possível avaliar após o encerramento de um pedido relacionado ao artista.', 400);
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || comment.length > 1000) {
      throw sendError('Informe uma nota de 1 a 5 e um comentário válido.', 400);
    }
    const review = await createArtistReview({
      reviewerAccountId: account.id,
      artistSlug: publicReviewMatch[1],
      rating,
      comment,
      contactRequestId,
    });
    return json(res, 201, { review });
  }

  if (path === '/api/account/campaigns' && req.method === 'GET') {
    const account = await currentAccount(req);
    if (!account) return json(res, 401, { error: 'Sua sessão expirou. Entre novamente.' });
    requireRole(account, 'musician');
    return json(res, 200, { campaigns: await listCampaigns(account.id) });
  }

  if (path === '/api/account/campaigns' && req.method === 'POST') {
    enforceSameOrigin(req);
    const account = await currentAccount(req);
    if (!account) return json(res, 401, { error: 'Sua sessão expirou. Entre novamente.' });
    requireRole(account, 'musician');
    const body = await readJson(req, 8192);
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const region = typeof body.region === 'string' ? body.region.trim() : '';
    const municipalities = Array.isArray(body.municipalities)
      ? body.municipalities.filter(value => typeof value === 'string').map(value => value.trim()).filter(Boolean).slice(0, 100)
      : [];
    const categories = Array.isArray(body.categories)
      ? body.categories.filter(value => typeof value === 'string').map(value => value.trim()).filter(Boolean).slice(0, 20)
      : [];
    const budgetCents = Number(body.budgetCents);
    const startsAt = typeof body.startsAt === 'string' ? body.startsAt : '';
    const endsAt = typeof body.endsAt === 'string' ? body.endsAt : '';
    if (!name || name.length > 120 || !region || region.length > 120 || !Number.isInteger(budgetCents) ||
        budgetCents < 0 || budgetCents > 100000000 || !startsAt || !endsAt ||
        !Number.isFinite(Date.parse(startsAt)) || !Number.isFinite(Date.parse(endsAt)) ||
        new Date(endsAt).getTime() <= new Date(startsAt).getTime()) {
      throw sendError('Confira o nome, região, orçamento e datas da campanha.', 400);
    }
    const campaign = await createCampaign({
      artistAccountId: account.id,
      name,
      budgetCents,
      region,
      municipalities,
      categories,
      startsAt: new Date(startsAt).toISOString(),
      endsAt: new Date(endsAt).toISOString(),
    });
    return json(res, 201, { campaign });
  }

  const campaignMatch = /^\/api\/account\/campaigns\/([0-9a-f-]{36})\/status$/.exec(path);
  if (campaignMatch && req.method === 'PATCH') {
    enforceSameOrigin(req);
    const account = await currentAccount(req);
    if (!account) return json(res, 401, { error: 'Sua sessão expirou. Entre novamente.' });
    requireRole(account, 'musician');
    const body = await readJson(req, 1024);
    if (!['active', 'paused', 'cancelled'].includes(body.status)) {
      throw sendError('Situação de campanha inválida.', 400);
    }
    const campaign = await updateCampaignStatus(account.id, campaignMatch[1], body.status);
    return campaign ? json(res, 200, { campaign }) : json(res, 404, { error: 'Campanha não encontrada.' });
  }

  const oauthStart = /^\/api\/auth\/(google|microsoft)\/start$/.exec(path);
  if (oauthStart) return beginOAuth(req, res, oauthStart[1]);
  const oauthCallback = /^\/api\/auth\/(google|microsoft)\/callback$/.exec(path);
  if (oauthCallback) return finishOAuth(req, res, oauthCallback[1], url);

  if (path === '/api/auth/providers' && req.method === 'GET') {
    return json(res, 200, await authProviders());
  }

  if (path === '/api/auth/register' && req.method === 'POST') {
    enforceSameOrigin(req);
    allowAttempt(req, 'register', 5, 15 * 60 * 1000);
    const body = await readJson(req);
    const email = normalizedEmail(body.email);
    const password = typeof body.password === 'string' ? body.password : '';
    const displayName = typeof body.name === 'string' ? body.name.trim() : '';
    const accountRole = body.role === undefined ? 'musician' : body.role;
    if (!email || !displayName || displayName.length > 120 || password.length < 12 || password.length > 1024) {
      throw sendError('Informe nome, e-mail válido e uma senha de 12 a 1024 caracteres.', 400);
    }
    if (!['musician', 'contractor'].includes(accountRole)) {
      throw sendError('Selecione se a conta será de músico ou contratante.', 400);
    }
    try {
      const account = await registerAccount(email, await hashPassword(password), displayName, accountRole);
      await startSession(req, res, account.id);
      return json(res, 201, { user: publicUser(account) });
    } catch (error) {
      if (error.code === '23505') throw sendError('Não foi possível criar a conta com esse e-mail.', 409);
      throw error;
    }
  }

  if (path === '/api/auth/login' && req.method === 'POST') {
    enforceSameOrigin(req);
    allowAttempt(req, 'login', 10, 15 * 60 * 1000);
    const body = await readJson(req);
    const email = normalizedEmail(body.email);
    const password = typeof body.password === 'string' ? body.password : '';
    const account = email && password.length <= 1024 ? await findAccountByEmail(email) : null;
    const hash = account?.password_hash || await dummyPasswordHash();
    const valid = await checkPassword(password, hash);
    if (!account || !valid) throw sendError('E-mail ou senha incorretos.', 401);
    await startSession(req, res, account.id);
    return json(res, 200, { user: publicUser(account) });
  }

  if (path === '/api/auth/logout' && req.method === 'POST') {
    enforceSameOrigin(req);
    const token = cookieValue(req, sessionCookieName());
    if (token && token.length <= 100) await deleteSession(digest(token));
    res.setHeader('set-cookie', cookieHeader(sessionCookieName(), '', 0));
    return json(res, 200, { ok: true });
  }

  if (path === '/api/auth/me' && req.method === 'GET') {
    const account = await currentAccount(req);
    if (!account) return json(res, 401, { error: 'Sessão não encontrada.' });
    const [state, providers] = await Promise.all([getAccountState(account.id), authProviders()]);
    return json(res, 200, {
      user: publicUser(account),
      state: state?.state || null,
      stateVersion: state?.state_version || 1,
      providers,
    });
  }

  if (path === '/api/account/state' && req.method === 'PUT') {
    enforceSameOrigin(req);
    const account = await currentAccount(req);
    if (!account) return json(res, 401, { error: 'Sua sessão expirou. Entre novamente.' });
    requireRole(account, 'musician');
    const body = await readJson(req, 40 * 1024 * 1024);
    if (!body.state || typeof body.state !== 'object' || Array.isArray(body.state)) {
      throw sendError('O estado do app precisa ser um objeto válido.', 400);
    }
    if (!Number.isInteger(body.stateVersion) || body.stateVersion < 1) {
      throw sendError('A versão dos dados é inválida.', 400);
    }
    const stateVersion = await saveAccountState(account.id, body.state, body.stateVersion);
    return json(res, 200, { saved: true, stateVersion });
  }

  if (path === '/api/account/media' && req.method === 'DELETE') {
    enforceSameOrigin(req);
    const account = await currentAccount(req);
    if (!account) return json(res, 401, { error: 'Sua sessão expirou. Entre novamente.' });
    requireRole(account, 'musician');
    await deleteAllAccountMedia(account.id);
    return json(res, 200, { deleted: true });
  }

  const mediaMatch = /^\/api\/account\/media\/([A-Za-z0-9_-]{1,100})$/.exec(path);
  if (mediaMatch) {
    const account = await currentAccount(req);
    if (!account) return json(res, 401, { error: 'Sua sessão expirou. Entre novamente.' });
    requireRole(account, 'musician');
    const mediaId = mediaMatch[1];
    if (req.method === 'GET') {
      const media = await getAccountMedia(account.id, mediaId);
      if (!media) return json(res, 404, { error: 'Arquivo não encontrado.' });
      res.writeHead(200, {
        'content-type': media.mime_type,
        'content-length': media.byte_size,
        'cache-control': 'private, no-store',
        'x-content-type-options': 'nosniff',
      });
      res.end(media.content);
      return true;
    }
    enforceSameOrigin(req);
    if (req.method === 'PUT') {
      const mimeType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      const mediaType = mimeType.startsWith('audio/') ? 'audio' : mimeType.startsWith('image/') ? 'photo' : '';
      const allowedMimeTypes = mediaType === 'audio'
        ? ['audio/mpeg', 'audio/wav', 'audio/mp4']
        : mediaType === 'photo' ? ['image/jpeg', 'image/png', 'image/webp'] : [];
      if (!allowedMimeTypes.includes(mimeType)) throw sendError('Formato de arquivo não permitido.', 415);
      const content = await readBinary(req, 8 * 1024 * 1024);
      await saveAccountMedia(account.id, mediaId, mediaType, mimeType, content);
      return json(res, 200, { saved: true });
    }
    if (req.method === 'DELETE') {
      const deleted = await deleteAccountMedia(account.id, mediaId);
      return json(res, deleted ? 200 : 404, deleted ? { deleted: true } : { error: 'Arquivo não encontrado.' });
    }
    throw sendError('Método não permitido.', 405);
  }

  if (path === '/api/contact-requests' && req.method === 'POST') {
    enforceSameOrigin(req);
    const account = await currentAccount(req);
    if (!account) return json(res, 401, { error: 'Entre em uma conta de contratante para enviar um pedido.' });
    requireRole(account, 'contractor');
    allowAttempt(req, 'contact-request', 5, 15 * 60 * 1000);
    const body = await readJson(req, 16 * 1024);
    const artistSlug = typeof body.artistSlug === 'string' ? body.artistSlug : '';
    const requesterName = typeof body.name === 'string' ? body.name.trim() : '';
    const requesterEmail = normalizedEmail(body.email);
    const requesterPhone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const eventType = typeof body.eventType === 'string' ? body.eventType.trim() : '';
    const eventDate = body.eventDate === '' || body.eventDate === null ? null : body.eventDate;
    const city = typeof body.city === 'string' ? body.city.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const consentVersion = typeof body.consentVersion === 'string' ? body.consentVersion : '';
    if (!/^[a-z0-9-]{1,100}$/.test(artistSlug) || requesterName.length < 1 || requesterName.length > 120 ||
        !requesterEmail || requesterPhone.length > 40 || eventType.length < 1 || eventType.length > 80 ||
        eventDate !== null && !validDate(eventDate) || city.length < 1 || city.length > 120 ||
        message.length < 1 || message.length > 2000 || consentVersion.length > 100) {
      throw sendError('Confira os dados do pedido e tente novamente.', 400);
    }
    const result = await createContactRequest({
      artistSlug,
      requesterAccountId: account.id,
      requesterName,
      requesterEmail,
      requesterPhone,
      eventType,
      eventDate,
      city,
      message,
      consentVersion,
    });
    return json(res, 201, { request: result });
  }

  if (path === '/api/contact-requests' && req.method === 'GET') {
    const account = await currentAccount(req);
    if (!account) return json(res, 401, { error: 'Entre na sua conta para ver os pedidos.' });
    const role = isAdministrator(account.id) ? 'admin' : account.account_role;
    const direction = role === 'contractor' ? 'sent' : 'received';
    const requests = await listContactRequests(account.id, direction);
    return json(res, 200, { requests, direction });
  }

  const contactRequestMatch = /^\/api\/contact-requests\/([0-9a-f-]{36})$/.exec(path);
  if (contactRequestMatch && req.method === 'PATCH') {
    enforceSameOrigin(req);
    const account = await currentAccount(req);
    if (!account) return json(res, 401, { error: 'Sua sessão expirou. Entre novamente.' });
    requireRole(account, 'musician');
    const body = await readJson(req, 4096);
    const status = body.status;
    if (!['read', 'closed'].includes(status)) throw sendError('Situação inválida para o pedido.', 400);
    const request = await updateContactRequestStatus(account.id, contactRequestMatch[1], status);
    return request ? json(res, 200, { request }) : json(res, 404, { error: 'Pedido não encontrado ou já encerrado.' });
  }

  if (path === '/api/reports' && req.method === 'POST') {
    enforceSameOrigin(req);
    const account = await currentAccount(req);
    if (!account) return json(res, 401, { error: 'Entre na sua conta para denunciar um perfil.' });
    allowAttempt(req, 'profile-report', 5, 60 * 60 * 1000);
    const body = await readJson(req, 8192);
    const targetSlug = typeof body.targetSlug === 'string' ? body.targetSlug : '';
    const reason = body.reason;
    const details = typeof body.details === 'string' ? body.details.trim() : '';
    if (!/^[a-z0-9-]{1,100}$/.test(targetSlug) ||
        !['fake_profile', 'inappropriate_content', 'fraud', 'privacy', 'other'].includes(reason) ||
        details.length > 1000) {
      throw sendError('Confira o motivo e os detalhes da denúncia.', 400);
    }
    try {
      const report = await createModerationReport({ reporterAccountId: account.id, targetSlug, reason, details });
      return json(res, 201, { report });
    } catch (error) {
      if (error.code === '23505') throw sendError('Você já tem uma denúncia aberta para este perfil.', 409);
      throw error;
    }
  }

  if (path === '/api/admin/moderation/reports' && req.method === 'GET') {
    const account = await currentAccount(req);
    if (!account) return json(res, 401, { error: 'Entre na conta administrativa.' });
    administratorOnly(account);
    return json(res, 200, { reports: await listModerationReports() });
  }

  const moderationReportMatch = /^\/api\/admin\/moderation\/reports\/([0-9a-f-]{36})$/.exec(path);
  if (moderationReportMatch && req.method === 'PATCH') {
    enforceSameOrigin(req);
    const account = await currentAccount(req);
    if (!account) return json(res, 401, { error: 'Entre na conta administrativa.' });
    administratorOnly(account);
    const body = await readJson(req, 4096);
    const status = body.status;
    const note = typeof body.note === 'string' ? body.note.trim() : '';
    if (!['in_review', 'resolved', 'dismissed'].includes(status) || note.length > 1000) {
      throw sendError('Informe uma situação e uma observação válidas.', 400);
    }
    const report = await updateModerationReport({
      actorAccountId: account.id,
      reportId: moderationReportMatch[1],
      status,
      note,
    });
    return report ? json(res, 200, { report }) : json(res, 404, { error: 'Denúncia não encontrada.' });
  }

  if (path === '/api/admin/legal/contact-sharing' && req.method === 'GET') {
    const account = await currentAccount(req);
    if (!account) return json(res, 401, { error: 'Entre na conta administrativa.' });
    administratorOnly(account);
    const document = await getAdminContactSharingDocument();
    return document ? json(res, 200, { document }) : json(res, 404, { error: 'Minuta não encontrada.' });
  }

  if (path === '/api/admin/legal/contact-sharing/publish' && req.method === 'POST') {
    enforceSameOrigin(req);
    const account = await currentAccount(req);
    if (!account) return json(res, 401, { error: 'Entre na conta administrativa.' });
    administratorOnly(account);
    const body = await readJson(req, 4096);
    if (body.confirmLegalReview !== true) {
      throw sendError('Confirme a revisão jurídica do aviso antes de publicá-lo.', 400);
    }
    const document = await publishContactSharingDocument(account.id);
    return json(res, 200, { document });
  }

  return false;
}
