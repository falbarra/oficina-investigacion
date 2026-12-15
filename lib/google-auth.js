'use strict';
// Conexión con Cuenta de Google para usar los modelos Gemini de IA.
// Soporta dos flujos oficiales complementarios, cifrando credenciales en el Llavero de macOS (Keychain):
//  1) OAuth 2.0 Authorization Code + PKCE (Inicio de sesión con Google en navegador + auto-refresh)
//  2) Vinculación rápida en 1 paso con cuenta de Google vía Google AI Studio (API Key verificada en vivo)

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { DATA_DIR } = require('./paths');

const KEYCHAIN_SERVICE = 'com.pepinillolabs.oficina-investigacion';
const KEYCHAIN_ACCOUNT = 'google-gemini-credentials';
const META_FILE = path.join(DATA_DIR, 'google_account.json');
const FALLBACK_SECRET_FILE = path.join(DATA_DIR, '.google_secret.json');

const DEFAULT_OAUTH_SCOPES = [
  'openid',
  'email',
  'profile',
  'https://www.googleapis.com/auth/generative-language.retriever',
  'https://www.googleapis.com/auth/cloud-platform',
].join(' ');

// Sesiones PKCE efímeras en memoria mientras el usuario autoriza en Google
const pendingOAuth = new Map();

function loadMeta() {
  try {
    return JSON.parse(fs.readFileSync(META_FILE, 'utf8'));
  } catch {
    return {
      connected: false,
      method: null,
      email: '',
      name: '',
      picture: '',
      preferredModel: '',
      availableModels: [],
      oauthClientId: process.env.GOOGLE_OAUTH_CLIENT_ID || '',
      gcpProjectId: process.env.GOOGLE_CLOUD_PROJECT || '',
      disconnectedByUser: false,
      connectedAt: null,
    };
  }
}

function saveMeta(meta) {
  fs.writeFileSync(META_FILE, JSON.stringify(meta, null, 2), { mode: 0o600 });
}

// ── Almacenamiento seguro en Llavero nativo de macOS (/usr/bin/security) ──
function writeSecrets(secretObj) {
  const payload = Buffer.from(JSON.stringify(secretObj || {}), 'utf8').toString('base64');
  if (process.platform === 'darwin') {
    const r = spawnSync('/usr/bin/security', [
      'add-generic-password',
      '-U',
      '-a', KEYCHAIN_ACCOUNT,
      '-s', KEYCHAIN_SERVICE,
      '-w', payload,
    ], { encoding: 'utf8', timeout: 5000 });
    if (r.status === 0) {
      try { fs.rmSync(FALLBACK_SECRET_FILE, { force: true }); } catch {}
      return true;
    }
  }
  fs.writeFileSync(FALLBACK_SECRET_FILE, payload, { mode: 0o600 });
  return true;
}

function readSecrets() {
  if (process.platform === 'darwin') {
    const r = spawnSync('/usr/bin/security', [
      'find-generic-password',
      '-a', KEYCHAIN_ACCOUNT,
      '-s', KEYCHAIN_SERVICE,
      '-w',
    ], { encoding: 'utf8', timeout: 5000 });
    if (r.status === 0 && r.stdout.trim()) {
      try {
        return JSON.parse(Buffer.from(r.stdout.trim(), 'base64').toString('utf8'));
      } catch {}
    }
  }
  try {
    const raw = fs.readFileSync(FALLBACK_SECRET_FILE, 'utf8').trim();
    return JSON.parse(Buffer.from(raw, 'base64').toString('utf8'));
  } catch {
    return {};
  }
}

function clearSecrets() {
  if (process.platform === 'darwin') {
    spawnSync('/usr/bin/security', [
      'delete-generic-password',
      '-a', KEYCHAIN_ACCOUNT,
      '-s', KEYCHAIN_SERVICE,
    ], { encoding: 'utf8', timeout: 5000 });
  }
  try { fs.rmSync(FALLBACK_SECRET_FILE, { force: true }); } catch {}
}

// ── Descubrimiento en vivo de modelos Gemini habilitados en la cuenta de Google ──
const PREFERRED_MODEL_ORDER = [
  'gemini-2.5-flash',
  'gemini-2.5-pro',
  'gemini-2.0-flash',
  'gemini-flash-latest',
  'gemini-flash-lite-latest',
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash-lite',
  'gemini-1.5-pro',
  'gemini-1.5-flash',
];

async function verifyAndListModels({ headers, apiKey }) {
  const reqHeaders = { ...(headers || {}) };
  if (apiKey && !reqHeaders['x-goog-api-key'] && !reqHeaders.Authorization) {
    reqHeaders['x-goog-api-key'] = apiKey;
  }
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=100', {
    method: 'GET',
    headers: reqHeaders,
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    let msg = `Google Gemini rechazó la credencial (HTTP ${res.status})`;
    try {
      const j = JSON.parse(txt);
      if (j?.error?.message) msg = j.error.message;
    } catch {}
    throw new Error(msg);
  }
  const data = await res.json();
  const all = (data.models || [])
    .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
    .map((m) => String(m.name || '').replace(/^models\//, ''))
    .filter((id) => id.startsWith('gemini-') && !/tts|embedding|imagen|veo|aqa|vision-latest/i.test(id));

  const ranked = [
    ...PREFERRED_MODEL_ORDER.filter((id) => all.includes(id)),
    ...all.filter((id) => !PREFERRED_MODEL_ORDER.includes(id)),
  ];
  return ranked.length ? ranked : ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-flash-lite-latest'];
}

// ── Flujo 1: Vinculación con Cuenta de Google vía Google AI Studio ──
async function connectWithGoogleKey({ apiKey, email = '', name = '', preferredModel = '' }) {
  const cleanKey = String(apiKey || '').trim();
  if (!cleanKey || cleanKey.length < 20) {
    throw new Error('Pega una clave válida de Google AI Studio (comienza por AIza…).');
  }
  const models = await verifyAndListModels({ apiKey: cleanKey });
  const chosen = (preferredModel && models.includes(preferredModel)) ? preferredModel : models[0];

  const prevSecrets = readSecrets();
  writeSecrets({
    ...prevSecrets,
    apiKey: cleanKey,
  });

  const prevMeta = loadMeta();
  const nextMeta = {
    ...prevMeta,
    connected: true,
    method: 'google_ai_studio',
    email: String(email || prevMeta.email || '').trim(),
    name: String(name || prevMeta.name || 'Cuenta de Google').trim(),
    picture: '',
    preferredModel: chosen,
    availableModels: models.slice(0, 20),
    disconnectedByUser: false,
    connectedAt: Date.now(),
  };
  saveMeta(nextMeta);
  return publicStatus();
}

// ── Flujo 2: OAuth 2.0 Authorization Code + PKCE con Google ──
function base64Url(buf) {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function createOAuthUrl({ clientId, clientSecret = '', projectId = '', callbackOrigin }) {
  const meta = loadMeta();
  const cid = String(clientId || meta.oauthClientId || process.env.GOOGLE_OAUTH_CLIENT_ID || '').trim();
  if (!cid) {
    throw new Error('Ingresa tu OAuth Client ID de Google Cloud (aplicación de escritorio) o usa la pestaña de conexión rápida con Google AI Studio.');
  }
  const state = base64Url(crypto.randomBytes(18));
  const codeVerifier = base64Url(crypto.randomBytes(32));
  const codeChallenge = base64Url(crypto.createHash('sha256').update(codeVerifier).digest());
  const redirectUri = `${callbackOrigin}/api/auth/google/callback`;

  pendingOAuth.set(state, {
    clientId: cid,
    clientSecret: String(clientSecret || '').trim(),
    projectId: String(projectId || meta.gcpProjectId || '').trim(),
    codeVerifier,
    redirectUri,
    createdAt: Date.now(),
  });

  // Persistir Client ID y Project ID no sensibles para futuros inicios
  saveMeta({
    ...meta,
    oauthClientId: cid,
    gcpProjectId: String(projectId || meta.gcpProjectId || '').trim(),
  });

  const params = new URLSearchParams({
    client_id: cid,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: DEFAULT_OAUTH_SCOPES,
    access_type: 'offline',
    prompt: 'consent select_account',
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

async function handleOAuthCallback({ code, state, error }) {
  if (error) throw new Error(`Google canceló o rechazó la autorización: ${error}`);
  const sess = pendingOAuth.get(state);
  pendingOAuth.delete(state);
  if (!sess || Date.now() - sess.createdAt > 15 * 60 * 1000) {
    throw new Error('La sesión de autorización expiró. Vuelve a pulsar «Continuar con Google» en la Oficina.');
  }

  const body = new URLSearchParams({
    client_id: sess.clientId,
    code: String(code || ''),
    code_verifier: sess.codeVerifier,
    grant_type: 'authorization_code',
    redirect_uri: sess.redirectUri,
  });
  const savedSecrets = readSecrets();
  const secretToUse = sess.clientSecret || savedSecrets.oauthClientSecret || process.env.GOOGLE_OAUTH_CLIENT_SECRET || '';
  if (secretToUse) body.set('client_secret', secretToUse);

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
    signal: AbortSignal.timeout(12000),
  });
  const tokenJson = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenJson.access_token) {
    throw new Error(tokenJson.error_description || tokenJson.error || `Error OAuth HTTP ${tokenRes.status}`);
  }

  // Obtener perfil de la cuenta de Google
  let profile = { email: '', name: 'Cuenta de Google', picture: '' };
  try {
    const uRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      signal: AbortSignal.timeout(8000),
    });
    if (uRes.ok) {
      const u = await uRes.json();
      profile = {
        email: u.email || '',
        name: u.name || u.given_name || u.email || 'Cuenta de Google',
        picture: u.picture || '',
      };
    }
  } catch {}

  const headers = { Authorization: `Bearer ${tokenJson.access_token}` };
  if (sess.projectId) headers['x-goog-user-project'] = sess.projectId;

  let models = ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'];
  try {
    models = await verifyAndListModels({ headers });
  } catch {
    // Si la cuenta requiere activar Generative Language API en el proyecto, guardamos igual la sesión y avisamos si falla al chatear
  }

  writeSecrets({
    ...savedSecrets,
    oauthAccessToken: tokenJson.access_token,
    oauthRefreshToken: tokenJson.refresh_token || savedSecrets.oauthRefreshToken || '',
    oauthExpiresAt: Date.now() + (Number(tokenJson.expires_in || 3600) * 1000),
    oauthClientSecret: secretToUse,
  });

  const prevMeta = loadMeta();
  saveMeta({
    ...prevMeta,
    connected: true,
    method: 'google_oauth',
    email: profile.email,
    name: profile.name,
    picture: profile.picture,
    oauthClientId: sess.clientId,
    gcpProjectId: sess.projectId,
    preferredModel: models[0],
    availableModels: models.slice(0, 20),
    disconnectedByUser: false,
    connectedAt: Date.now(),
  });

  return publicStatus();
}

async function refreshOAuthIfNeeded(meta, secrets) {
  if (!secrets.oauthAccessToken) throw new Error('No hay token OAuth de Google activo.');
  if (secrets.oauthExpiresAt && Date.now() < secrets.oauthExpiresAt - 90000) {
    return secrets.oauthAccessToken;
  }
  if (!secrets.oauthRefreshToken || !meta.oauthClientId) {
    return secrets.oauthAccessToken;
  }
  const body = new URLSearchParams({
    client_id: meta.oauthClientId,
    grant_type: 'refresh_token',
    refresh_token: secrets.oauthRefreshToken,
  });
  const clientSecret = secrets.oauthClientSecret || process.env.GOOGLE_OAUTH_CLIENT_SECRET || '';
  if (clientSecret) body.set('client_secret', clientSecret);

  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
    signal: AbortSignal.timeout(10000),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) {
    throw new Error('Tu sesión de Google expiró. Vuelve a conectar tu cuenta de Google en la esquina superior derecha.');
  }
  const updated = {
    ...secrets,
    oauthAccessToken: j.access_token,
    oauthExpiresAt: Date.now() + (Number(j.expires_in || 3600) * 1000),
  };
  writeSecrets(updated);
  return j.access_token;
}

// Devuelve cabeceras listas para llamar a generativelanguage.googleapis.com
async function getGeminiAuth() {
  const meta = loadMeta();
  const secrets = readSecrets();

  if (meta.connected && !meta.disconnectedByUser) {
    if (meta.method === 'google_oauth' && (secrets.oauthAccessToken || secrets.oauthRefreshToken)) {
      const token = await refreshOAuthIfNeeded(meta, secrets);
      const headers = { Authorization: `Bearer ${token}` };
      if (meta.gcpProjectId) headers['x-goog-user-project'] = meta.gcpProjectId;
      return {
        ok: true,
        method: 'google_oauth',
        headers,
        preferredModel: meta.preferredModel,
        availableModels: meta.availableModels || [],
        email: meta.email,
      };
    }
    if (meta.method === 'google_ai_studio' && secrets.apiKey) {
      return {
        ok: true,
        method: 'google_ai_studio',
        headers: { 'x-goog-api-key': secrets.apiKey },
        apiKey: secrets.apiKey,
        preferredModel: meta.preferredModel,
        availableModels: meta.availableModels || [],
        email: meta.email,
      };
    }
  }

  // En modo desarrollo CLI (no app empaquetada), respetar GEMINI_API_KEY del entorno salvo desconexión explícita
  const envKey = process.env.OFICINA_IGNORE_BUNDLED_ENV === '1'
    ? ''
    : (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '');
  if (envKey && !meta.disconnectedByUser) {
    return {
      ok: true,
      method: 'env',
      headers: { 'x-goog-api-key': envKey },
      apiKey: envKey,
      preferredModel: meta.preferredModel || process.env.OFICINA_MODEL || 'gemini-2.5-flash',
      availableModels: PREFERRED_MODEL_ORDER,
      email: '',
    };
  }

  return { ok: false, method: null, headers: null };
}

function setPreferredModel(model) {
  const meta = loadMeta();
  meta.preferredModel = String(model || '').trim();
  saveMeta(meta);
  return publicStatus();
}

function disconnect() {
  const meta = loadMeta();
  clearSecrets();
  saveMeta({
    ...meta,
    connected: false,
    method: null,
    picture: '',
    disconnectedByUser: true,
    connectedAt: null,
  });
  return publicStatus();
}

function hasSyncConnection() {
  const meta = loadMeta();
  const secrets = readSecrets();
  if (meta.connected && !meta.disconnectedByUser) {
    if (meta.method === 'google_oauth' && (secrets.oauthAccessToken || secrets.oauthRefreshToken)) return true;
    if (meta.method === 'google_ai_studio' && secrets.apiKey) return true;
  }
  const envKey = process.env.OFICINA_IGNORE_BUNDLED_ENV === '1'
    ? ''
    : (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '');
  return !!(envKey && !meta.disconnectedByUser);
}

function publicStatus() {
  const meta = loadMeta();
  const secrets = readSecrets();
  const envKey = process.env.OFICINA_IGNORE_BUNDLED_ENV === '1'
    ? ''
    : (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '');

  let connected = false;
  let method = null;
  if (meta.connected && !meta.disconnectedByUser) {
    if (meta.method === 'google_oauth' && (secrets.oauthAccessToken || secrets.oauthRefreshToken)) {
      connected = true;
      method = 'google_oauth';
    } else if (meta.method === 'google_ai_studio' && secrets.apiKey) {
      connected = true;
      method = 'google_ai_studio';
    }
  } else if (envKey && !meta.disconnectedByUser) {
    connected = true;
    method = 'env';
  }

  const models = (meta.availableModels && meta.availableModels.length)
    ? meta.availableModels
    : PREFERRED_MODEL_ORDER;
  const activeModel = (meta.preferredModel && models.includes(meta.preferredModel))
    ? meta.preferredModel
    : models[0];

  return {
    connected,
    method,
    needsGooglePrompt: !connected,
    email: connected ? (meta.email || '') : '',
    name: connected ? (meta.name || (method === 'env' ? 'Entorno local (.env)' : 'Cuenta de Google')) : '',
    picture: connected ? (meta.picture || '') : '',
    activeModel,
    availableModels: models,
    oauthClientId: meta.oauthClientId || process.env.GOOGLE_OAUTH_CLIENT_ID || '',
    gcpProjectId: meta.gcpProjectId || process.env.GOOGLE_CLOUD_PROJECT || '',
    keychainBacked: process.platform === 'darwin',
  };
}

module.exports = {
  connectWithGoogleKey,
  createOAuthUrl,
  handleOAuthCallback,
  getGeminiAuth,
  hasSyncConnection,
  setPreferredModel,
  disconnect,
  publicStatus,
};
