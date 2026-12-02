import type { EndpointBodyField, EndpointDoc } from '~/components/EndpointDetailModal.vue'

const TOKEN_PAIR_RESPONSE = `{
  "data": {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refresh_token": "a9f3e8c2_32bytes_url_safe...",
    "expires_in": 900,
    "user_id": "0193c4b8-c52a-74ad-b974-02fb8b95b4e9"
  }
}`

const CONSOLE_TOKEN_PAIR_RESPONSE = `{
  "data": {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refresh_token": "c4e1b7a9_32bytes_url_safe...",
    "expires_in": 900,
    "developer_id": "0193c401-2a3b-7c4d-8e5f-112233445566"
  }
}`

const API_KEY_HEADERS = [
  { name: 'Authorization', value: 'Bearer corten_<api_key>', required: true },
  { name: 'Content-Type', value: 'application/json', required: true },
]

const USER_JWT_HEADERS = [
  { name: 'Authorization', value: 'Bearer <user_jwt>', required: true },
]

const USER_JWT_JSON_HEADERS = [
  { name: 'Authorization', value: 'Bearer <user_jwt>', required: true },
  { name: 'Content-Type', value: 'application/json', required: true },
]

const CONSOLE_JWT_HEADERS = [
  { name: 'Authorization', value: 'Bearer <console_jwt>', required: true },
]

const CONSOLE_JWT_JSON_HEADERS = [
  { name: 'Authorization', value: 'Bearer <console_jwt>', required: true },
  { name: 'Content-Type', value: 'application/json', required: true },
]

const JSON_ONLY_HEADERS = [
  { name: 'Content-Type', value: 'application/json', required: true },
]

const DEVICE_FIELDS: EndpointBodyField[] = [
  { name: 'device_name', type: 'string', required: false, desc: 'Nom lisible de l\'appareil (ex. "MacBook Pro · Arc")' },
  { name: 'platform', type: 'string', required: false, desc: 'Plateforme cliente (web | ios | android | cli)' },
]

export const userAuthEndpoints: EndpointDoc[] = [
  {
    method: 'POST',
    path: '/v1/auth/signup',
    auth: 'Bearer <api_key>',
    bodySummary: '{ email, password }',
    status: '200',
    desc: 'Create an end-user inside the project (Argon2id hash) and issue JWT + refresh token.',
    headers: API_KEY_HEADERS,
    params: [],
    bodyFields: [
      { name: 'email', type: 'string', required: true, desc: 'Adresse e-mail unique au sein du projet' },
      { name: 'password', type: 'string', required: true, desc: 'Mot de passe (minimum 8 caractères, hashé Argon2id)' },
    ],
    bodyJson: `{
  "email": "alice@example.com",
  "password": "UserPass123!"
}`,
    responseStatus: '200 OK',
    responseJson: TOKEN_PAIR_RESPONSE,
    errors: [
      { status: 400, code: 'bad_request', message: 'invalid email / password must be at least 8 characters', when: 'Validation failed' },
      { status: 401, code: 'unauthorized', message: 'invalid api key', when: 'Missing or unknown project api_key' },
      { status: 409, code: 'conflict', message: 'conflict: email already registered in this project', when: 'Duplicate email in same project' },
    ],
  },
  {
    method: 'POST',
    path: '/v1/auth/login',
    auth: 'Bearer <api_key>',
    bodySummary: '{ email, password, device_name?, platform? }',
    status: '200',
    desc: 'Verify Argon2id password, create a tracked device session and return a fresh TokenPair.',
    headers: API_KEY_HEADERS,
    params: [],
    bodyFields: [
      { name: 'email', type: 'string', required: true, desc: 'Adresse e-mail de l\'utilisateur' },
      { name: 'password', type: 'string', required: true, desc: 'Mot de passe du compte' },
      ...DEVICE_FIELDS,
    ],
    bodyJson: `{
  "email": "alice@example.com",
  "password": "UserPass123!",
  "device_name": "MacBook Pro · Arc",
  "platform": "web"
}`,
    responseStatus: '200 OK',
    responseJson: TOKEN_PAIR_RESPONSE,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid api key', when: 'Invalid project api_key' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Unknown email, wrong password, or OAuth-only account' },
    ],
  },
  {
    method: 'POST',
    path: '/v1/auth/refresh',
    auth: 'Bearer <api_key>',
    bodySummary: '{ refresh_token, device_name?, platform? }',
    status: '200',
    desc: 'Rotate refresh token (revokes old token; verifies token belongs to project_id).',
    headers: API_KEY_HEADERS,
    params: [],
    bodyFields: [
      { name: 'refresh_token', type: 'string', required: true, desc: 'Refresh token actif (usage unique, révoqué après rotation)' },
      ...DEVICE_FIELDS,
    ],
    bodyJson: `{
  "refresh_token": "a9f3e8c2_32bytes_url_safe...",
  "device_name": "MacBook Pro · Arc",
  "platform": "web"
}`,
    responseStatus: '200 OK',
    responseJson: TOKEN_PAIR_RESPONSE,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid api key', when: 'Invalid project api_key' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Token revoked, expired, unknown or belongs to another project' },
    ],
  },
  {
    method: 'POST',
    path: '/v1/auth/logout',
    auth: 'None (refresh token)',
    bodySummary: '{ refresh_token }',
    status: '204',
    desc: 'Revoke the provided refresh token (idempotent — always 204 even if already revoked).',
    headers: JSON_ONLY_HEADERS,
    params: [],
    bodyFields: [
      { name: 'refresh_token', type: 'string', required: true, desc: 'Refresh token de la session à révoquer' },
    ],
    bodyJson: `{
  "refresh_token": "a9f3e8c2_32bytes_url_safe..."
}`,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 400, code: 'bad_request', message: 'invalid JSON body', when: 'Malformed JSON payload' },
    ],
  },
  {
    method: 'POST',
    path: '/v1/auth/logout-all',
    auth: 'Bearer <user_jwt>',
    bodySummary: '—',
    status: '204',
    desc: 'Revoke all active refresh tokens (every device) for the authenticated user.',
    headers: USER_JWT_HEADERS,
    params: [],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing/expired user JWT or api_key without user_id' },
      { status: 429, code: 'too_many_requests', message: 'quota exceeded', when: 'Project API quota reached (Cloud edition)' },
    ],
  },
  {
    method: 'GET',
    path: '/v1/auth/sessions',
    auth: 'Bearer <user_jwt>',
    bodySummary: '—',
    status: '200',
    desc: 'List active non-revoked, non-expired sessions/devices for the authenticated user.',
    headers: USER_JWT_HEADERS,
    params: [],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": [
    {
      "id": "0193c4f0-1122-7334-8556-aabbccddeeff",
      "device_name": "MacBook Pro · Arc",
      "platform": "web",
      "created_at": "2026-12-02T09:15:00Z",
      "last_used_at": "2026-12-02T10:42:11Z"
    }
  ]
}`,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid user JWT' },
    ],
  },
  {
    method: 'DELETE',
    path: '/v1/auth/sessions/{id}',
    auth: 'Bearer <user_jwt>',
    bodySummary: '—',
    status: '204 / 404',
    desc: 'Revoke a single session by UUID (scoped strictly to the authenticated user).',
    headers: USER_JWT_HEADERS,
    params: [
      { in: 'path', name: 'id', type: 'UUID', required: true, desc: 'Session ID returned by GET /v1/auth/sessions' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid user JWT' },
      { status: 404, code: 'not_found', message: 'session not found', when: 'Unknown session ID or owned by another user' },
    ],
  },
  {
    method: 'POST',
    path: '/v1/auth/password',
    auth: 'Bearer <user_jwt>',
    bodySummary: '{ current_password, new_password }',
    status: '204',
    desc: 'Verify current Argon2id hash, update password and revoke all sessions in one transaction.',
    headers: USER_JWT_JSON_HEADERS,
    params: [],
    bodyFields: [
      { name: 'current_password', type: 'string', required: true, desc: 'Mot de passe actuel (vérifié via Argon2id)' },
      { name: 'new_password', type: 'string', required: true, desc: 'Nouveau mot de passe (minimum 8 caractères)' },
    ],
    bodyJson: `{
  "current_password": "UserPass123!",
  "new_password": "NewStrongPassword456!"
}`,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 400, code: 'bad_request', message: 'new password must be at least 8 characters / OAuth-only account', when: 'Short password or account without password' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Wrong current_password or invalid JWT' },
    ],
  },
  {
    method: 'POST',
    path: '/v1/auth/forgot',
    auth: 'Bearer <api_key>',
    bodySummary: '{ email }',
    status: '204',
    desc: 'Send a 30-min single-use password reset email via Resend. Always returns 204 (anti-enumeration).',
    headers: API_KEY_HEADERS,
    params: [],
    bodyFields: [
      { name: 'email', type: 'string', required: true, desc: 'Adresse e-mail du compte à réinitialiser' },
    ],
    bodyJson: `{
  "email": "alice@example.com"
}`,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid api key', when: 'Missing or invalid project api_key' },
    ],
  },
  {
    method: 'POST',
    path: '/v1/auth/reset',
    auth: 'None (email token)',
    bodySummary: '{ token, new_password }',
    status: '204',
    desc: 'Consume single-use reset token, hash new password (Argon2id) and revoke all user sessions.',
    headers: JSON_ONLY_HEADERS,
    params: [],
    bodyFields: [
      { name: 'token', type: 'string', required: true, desc: 'Token opaque reçu par e-mail (valide 30 min, usage unique)' },
      { name: 'new_password', type: 'string', required: true, desc: 'Nouveau mot de passe (minimum 8 caractères)' },
    ],
    bodyJson: `{
  "token": "r7k2m9_token_from_reset_email...",
  "new_password": "NewStrongPassword456!"
}`,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 400, code: 'bad_request', message: 'new password must be at least 8 characters', when: 'Password too short' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Token expired (> 30m), already used, or unknown' },
    ],
  },
  {
    method: 'POST',
    path: '/v1/auth/oauth/google',
    auth: 'Bearer <api_key>',
    bodySummary: '{ id_token, device_name?, platform? }',
    status: '200',
    desc: 'Verify Google RS256 ID token against cached JWKS (iss, aud, exp), link or create user.',
    headers: API_KEY_HEADERS,
    params: [],
    bodyFields: [
      { name: 'id_token', type: 'string', required: true, desc: 'ID token JWT RS256 émis par Google Sign-In' },
      ...DEVICE_FIELDS,
    ],
    bodyJson: `{
  "id_token": "eyJhbGciOiJSUzI1NiIsImtpZCI6...",
  "device_name": "Pixel 9",
  "platform": "android"
}`,
    responseStatus: '200 OK',
    responseJson: TOKEN_PAIR_RESPONSE,
    errors: [
      { status: 400, code: 'bad_request', message: 'missing `id_token` / unsupported id token algorithm', when: 'Missing id_token or non-RS256 JWT' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Invalid signature, expired token, or aud not in CORTEN_OAUTH_GOOGLE_CLIENTS' },
    ],
  },
  {
    method: 'POST',
    path: '/v1/auth/oauth/apple',
    auth: 'Bearer <api_key>',
    bodySummary: '{ id_token, device_name?, platform? }',
    status: '200',
    desc: 'Verify Sign in with Apple RS256 identityToken against cached Apple JWKS.',
    headers: API_KEY_HEADERS,
    params: [],
    bodyFields: [
      { name: 'id_token', type: 'string', required: true, desc: 'identityToken JWT RS256 émis par Sign in with Apple' },
      ...DEVICE_FIELDS,
    ],
    bodyJson: `{
  "id_token": "eyJhbGciOiJSUzI1NiIsImtpZCI6...",
  "device_name": "iPhone 15",
  "platform": "ios"
}`,
    responseStatus: '200 OK',
    responseJson: TOKEN_PAIR_RESPONSE,
    errors: [
      { status: 400, code: 'bad_request', message: 'missing `id_token` / id token missing kid', when: 'Malformed Apple identityToken' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Invalid signature or Services ID not in CORTEN_OAUTH_APPLE_CLIENTS' },
    ],
  },
  {
    method: 'POST',
    path: '/v1/auth/oauth/github',
    auth: 'Bearer <api_key>',
    bodySummary: '{ code, device_name?, platform? }',
    status: '200',
    desc: 'Exchange GitHub Authorization Code server-side, resolve numeric user ID + verified primary email.',
    headers: API_KEY_HEADERS,
    params: [],
    bodyFields: [
      { name: 'code', type: 'string', required: true, desc: 'Code d\'autorisation GitHub reçu sur le callback OAuth' },
      ...DEVICE_FIELDS,
    ],
    bodyJson: `{
  "code": "a1b2c3d4e5f6g7h8i9j0",
  "device_name": "Web App",
  "platform": "web"
}`,
    responseStatus: '200 OK',
    responseJson: TOKEN_PAIR_RESPONSE,
    errors: [
      { status: 400, code: 'bad_request', message: 'github login requires `code` / github account has no verified email', when: 'Empty/expired code or unverified email' },
      { status: 401, code: 'unauthorized', message: 'invalid api key', when: 'Invalid project api_key' },
      { status: 500, code: 'internal_server_error', message: 'internal error', when: 'CORTEN_OAUTH_GITHUB_CLIENT_ID / SECRET not configured on server' },
    ],
  },
]

export const consoleAuthEndpoints: EndpointDoc[] = [
  {
    method: 'POST',
    path: '/console/auth/signup',
    auth: 'None',
    bodySummary: '{ email, password, name? }',
    status: '201',
    desc: 'Register a developer account (starts pending until email is verified via Resend link).',
    headers: JSON_ONLY_HEADERS,
    params: [],
    bodyFields: [
      { name: 'email', type: 'string', required: true, desc: 'Adresse e-mail unique du développeur' },
      { name: 'password', type: 'string', required: true, desc: 'Mot de passe (minimum 8 caractères, hashé Argon2id)' },
      { name: 'name', type: 'string', required: false, desc: 'Nom affiché du développeur' },
    ],
    bodyJson: `{
  "email": "dev@company.com",
  "password": "DevPassword123!",
  "name": "Alice Martin"
}`,
    responseStatus: '201 Created',
    responseJson: null,
    errors: [
      { status: 400, code: 'bad_request', message: 'invalid email / password must be at least 8 characters', when: 'Validation failed' },
      { status: 409, code: 'conflict', message: 'conflict: email already registered', when: 'Developer email already exists' },
    ],
  },
  {
    method: 'GET',
    path: '/console/auth/verify-email',
    auth: 'None (?token=…)',
    bodySummary: 'Query: token',
    status: '200',
    desc: 'Verify developer email token and activate account (status = active, verify_compte = true).',
    headers: [],
    params: [
      { in: 'query', name: 'token', type: 'string', required: true, desc: 'Single-use verification token sent by email' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": { "verified": true }
}`,
    errors: [
      { status: 400, code: 'bad_request', message: 'missing token', when: 'Query parameter `token` absent' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Token expired, already used, or unknown' },
    ],
  },
  {
    method: 'POST',
    path: '/console/auth/login',
    auth: 'None',
    bodySummary: '{ email, password, device_name?, platform? }',
    status: '200',
    desc: 'Authenticate active developer and issue Level 1 Console JWT (aud: corten/console/v1) + refresh.',
    headers: JSON_ONLY_HEADERS,
    params: [],
    bodyFields: [
      { name: 'email', type: 'string', required: true, desc: 'Adresse e-mail du compte développeur' },
      { name: 'password', type: 'string', required: true, desc: 'Mot de passe du compte développeur' },
      ...DEVICE_FIELDS,
    ],
    bodyJson: `{
  "email": "dev@company.com",
  "password": "DevPassword123!",
  "device_name": "MacBook Pro",
  "platform": "web"
}`,
    responseStatus: '200 OK',
    responseJson: CONSOLE_TOKEN_PAIR_RESPONSE,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Wrong credentials, account suspended or email not verified' },
    ],
  },
  {
    method: 'POST',
    path: '/console/auth/refresh',
    auth: 'None (refresh token)',
    bodySummary: '{ refresh_token, device_name?, platform? }',
    status: '200',
    desc: 'Rotate console refresh token and issue a fresh Level 1 Console JWT.',
    headers: JSON_ONLY_HEADERS,
    params: [],
    bodyFields: [
      { name: 'refresh_token', type: 'string', required: true, desc: 'Refresh token console actif (révoqué après rotation)' },
      ...DEVICE_FIELDS,
    ],
    bodyJson: `{
  "refresh_token": "c4e1b7a9_32bytes_url_safe...",
  "device_name": "MacBook Pro",
  "platform": "web"
}`,
    responseStatus: '200 OK',
    responseJson: CONSOLE_TOKEN_PAIR_RESPONSE,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Console refresh token revoked, expired or unknown' },
    ],
  },
  {
    method: 'POST',
    path: '/console/auth/logout',
    auth: 'None (refresh token)',
    bodySummary: '{ refresh_token }',
    status: '204',
    desc: 'Revoke current console refresh token (idempotent).',
    headers: JSON_ONLY_HEADERS,
    params: [],
    bodyFields: [
      { name: 'refresh_token', type: 'string', required: true, desc: 'Refresh token console à révoquer' },
    ],
    bodyJson: `{
  "refresh_token": "c4e1b7a9_32bytes_url_safe..."
}`,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 400, code: 'bad_request', message: 'invalid JSON body', when: 'Malformed JSON' },
    ],
  },
  {
    method: 'POST',
    path: '/console/auth/logout-all',
    auth: 'Bearer <console_jwt>',
    bodySummary: '—',
    status: '204',
    desc: 'Revoke all active console sessions for the connected developer.',
    headers: CONSOLE_JWT_HEADERS,
    params: [],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing/invalid Console JWT or user JWT sent on /console/*' },
    ],
  },
  {
    method: 'GET',
    path: '/console/auth/sessions',
    auth: 'Bearer <console_jwt>',
    bodySummary: '—',
    status: '200',
    desc: 'List all active developer console sessions.',
    headers: CONSOLE_JWT_HEADERS,
    params: [],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": [
    {
      "id": "0193c501-9988-7766-8544-33221100ffaa",
      "device_name": "MacBook Pro",
      "platform": "web",
      "created_at": "2026-12-02T08:00:00Z"
    }
  ]
}`,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
    ],
  },
  {
    method: 'DELETE',
    path: '/console/auth/sessions/{id}',
    auth: 'Bearer <console_jwt>',
    bodySummary: '—',
    status: '204 / 404',
    desc: 'Revoke one developer console session (strictly scoped by developer_id).',
    headers: CONSOLE_JWT_HEADERS,
    params: [
      { in: 'path', name: 'id', type: 'UUID', required: true, desc: 'Console session UUID' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
      { status: 404, code: 'not_found', message: 'session not found', when: 'Unknown ID or belongs to another developer' },
    ],
  },
  {
    method: 'POST',
    path: '/console/auth/password',
    auth: 'Bearer <console_jwt>',
    bodySummary: '{ current_password, new_password }',
    status: '204',
    desc: 'Verify current password (Argon2id), update hash and revoke all console sessions in one transaction.',
    headers: CONSOLE_JWT_JSON_HEADERS,
    params: [],
    bodyFields: [
      { name: 'current_password', type: 'string', required: true, desc: 'Mot de passe actuel du développeur' },
      { name: 'new_password', type: 'string', required: true, desc: 'Nouveau mot de passe (minimum 8 caractères)' },
    ],
    bodyJson: `{
  "current_password": "DevPassword123!",
  "new_password": "NewDevPassword456!"
}`,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 400, code: 'bad_request', message: 'new password must be at least 8 characters', when: 'Password too short' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Wrong current_password or invalid Console JWT' },
    ],
  },
]
