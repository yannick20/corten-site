import type { EndpointDoc } from '~/components/EndpointDetailModal.vue'

const API_KEY_JSON_HEADERS = [
  { name: 'Authorization', value: 'Bearer corten_<api_key>', required: true },
  { name: 'Content-Type', value: 'application/json', required: true },
]

const USER_JWT_HEADERS = [
  { name: 'Authorization', value: 'Bearer <user_jwt>', required: true },
  { name: 'Content-Type', value: 'application/json', required: true },
]

const CONSOLE_QUERY_HEADERS = [
  { name: 'Authorization', value: 'Bearer <console_jwt>', required: true },
]

const CONSOLE_JSON_HEADERS = [
  { name: 'Authorization', value: 'Bearer <console_jwt>', required: true },
  { name: 'Content-Type', value: 'application/json', required: true },
]

export const pushEndpoints: EndpointDoc[] = [
  {
    method: 'POST',
    path: '/v1/push',
    auth: 'Bearer corten_<api_key>',
    bodySummary: '{ user_ids, title, body, data? }',
    status: '202',
    desc: 'Enqueue one push job per targeted user. Workers dispatch via APNs HTTP/2, FCM HTTP v1 or Web Push (VAPID). 402 when the Cloud plan push quota is exceeded. 404 in self-hosted (module not compiled).',
    headers: API_KEY_JSON_HEADERS,
    params: [],
    bodyFields: [
      { name: 'user_ids', type: 'UUID[]', required: true, desc: 'Target end-users (one push job enqueued per user)' },
      { name: 'title', type: 'string', required: true, desc: 'Notification headline shown in the system tray' },
      { name: 'body', type: 'string', required: true, desc: 'Main message content' },
      { name: 'data', type: 'object (JSON)', required: false, desc: 'Optional custom payload (deep links, IDs) forwarded to the device' },
    ],
    bodyJson: `{
  "user_ids": ["0193c4b8-c52a-74ad-b974-02fb8b95b4e9"],
  "title": "Order #4092 Shipped",
  "body": "Your package is out for delivery.",
  "data": { "order_id": "4092" }
}`,
    responseStatus: '202 Accepted',
    responseJson: null,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid api key', when: 'Missing or invalid project api_key' },
      { status: 402, code: 'payment_required', message: 'payment required: push notifications quota exceeded', when: 'Cloud plan max_pushes reached' },
      { status: 404, code: 'not_found', message: 'route absent in self-hosted binary', when: 'Community edition (push module not compiled)' },
      { status: 429, code: 'too_many_requests', message: 'quota exceeded', when: 'API request quota reached (Retry-After header set)' },
      { status: 500, code: 'internal_server_error', message: 'redis: …', when: 'Redis unavailable in Cloud edition' },
    ],
  },
  {
    method: 'POST',
    path: '/v1/devices',
    auth: 'Bearer <user_jwt>',
    bodySummary: '{ platform, token? | endpoint?+keys?, app_id? }',
    status: '204',
    desc: 'Register (or upsert) a push device for the authenticated end-user. Tokens are encrypted with AES-256-GCM before storage.',
    headers: USER_JWT_HEADERS,
    params: [],
    bodyFields: [
      { name: 'platform', type: '"ios" | "android" | "web"', required: true, desc: 'Device platform' },
      { name: 'token', type: 'string', required: false, desc: 'Required when platform is ios or android — APNs or FCM device token' },
      { name: 'endpoint', type: 'string', required: false, desc: 'Required when platform is web — Web Push endpoint URL' },
      { name: 'keys', type: '{ p256dh, auth }', required: false, desc: 'Required when platform is web — PushSubscription encryption keys' },
      { name: 'app_id', type: 'string', required: false, desc: 'Bundle ID (mobile) or origin (web) for device deduplication' },
    ],
    bodyJson: `// Web Push
{
  "platform": "web",
  "endpoint": "https://fcm.googleapis.com/fcm/send/...",
  "keys": { "p256dh": "BPC9...", "auth": "k8x2..." },
  "app_id": "https://app.example.com"
}

// Native (iOS / Android)
{
  "platform": "ios",
  "token": "<apns-device-token>",
  "app_id": "com.example.app"
}`,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 400, code: 'bad_request', message: 'platform must be ios, android or web / web devices require endpoint + keys / … require a push token', when: 'Missing or invalid platform fields' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid user JWT (api_key alone rejected)' },
      { status: 404, code: 'not_found', message: 'route absent in self-hosted binary', when: 'Community edition' },
    ],
  },
  {
    method: 'DELETE',
    path: '/v1/devices/{id}',
    auth: 'Bearer <user_jwt>',
    bodySummary: 'Path: id',
    status: '204 / 404',
    desc: 'Unregister a push device owned by the authenticated user (e.g. on logout or uninstall).',
    headers: USER_JWT_HEADERS,
    params: [
      { in: 'path', name: 'id', type: 'UUID', required: true, desc: 'Device UUID returned at registration' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid user JWT' },
      { status: 404, code: 'not_found', message: 'device not found', when: 'Unknown device ID or owned by another user' },
    ],
  },
  {
    method: 'GET',
    path: '/console/push/vapid',
    auth: 'Bearer <console_jwt>',
    bodySummary: 'Query: project',
    status: '200 / 404',
    desc: 'Return (auto-generating on first call) the project VAPID public key for Web Push subscriptions. Private key is AES-256-GCM sealed in push_credentials.',
    headers: CONSOLE_QUERY_HEADERS,
    params: [
      { in: 'query', name: 'project', type: 'UUID', required: true, desc: 'Project UUID owned by the authenticated developer' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": {
    "public_key": "BPC9c31yaWjlAqgrmW5RAcZejg3nnhxHVC_fFZTcrMeV6BooIWIK2ekJNzPdQCzjFeMZQ6jqyKlM5MEqrHV9zAU"
  }
}`,
    errors: [
      { status: 400, code: 'bad_request', message: 'missing `project` parameter', when: 'Missing or invalid project UUID' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
      { status: 404, code: 'not_found', message: 'project not found / route absent in self-hosted', when: 'Project owned by another developer or Community edition' },
    ],
  },
  {
    method: 'GET',
    path: '/console/push/credentials',
    auth: 'Bearer <console_jwt>',
    bodySummary: 'Query: project',
    status: '200 / 404',
    desc: 'Return configured/not-configured status per provider. Secrets are never returned (AES-256-GCM sealed).',
    headers: CONSOLE_QUERY_HEADERS,
    params: [
      { in: 'query', name: 'project', type: 'UUID', required: true, desc: 'Project UUID owned by the authenticated developer' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": {
    "apns_configured": true,
    "fcm_configured": false
  }
}`,
    errors: [
      { status: 400, code: 'bad_request', message: 'missing `project` parameter', when: 'Missing or invalid project UUID' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
      { status: 404, code: 'not_found', message: 'project not found / route absent in self-hosted', when: 'Project owned by another developer or Community edition' },
    ],
  },
  {
    method: 'PUT',
    path: '/console/push/credentials',
    auth: 'Bearer <console_jwt>',
    bodySummary: '{ apns?, fcm? }',
    status: '204',
    desc: 'Seal and store APNs (.p8 + key_id + team_id) and/or FCM service account JSON with AES-256-GCM per-project key. Secrets are never readable again.',
    headers: CONSOLE_JSON_HEADERS,
    params: [
      { in: 'query', name: 'project', type: 'UUID', required: true, desc: 'Project UUID owned by the authenticated developer' },
    ],
    bodyFields: [
      { name: 'apns', type: 'object', required: false, desc: '{ p8_content, key_id, team_id, sandbox? } — Apple push credentials' },
      { name: 'fcm', type: 'object', required: false, desc: '{ service_account_json } — Firebase service account JSON' },
    ],
    bodyJson: `{
  "apns": {
    "p8_content": "-----BEGIN PRIVATE KEY-----...",
    "key_id": "9X2K8L",
    "team_id": "ACME881",
    "sandbox": false
  },
  "fcm": {
    "service_account_json": { "project_id": "...", "private_key": "..." }
  }
}`,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 400, code: 'bad_request', message: 'apns requires key_id and team_id with p8_content / invalid fcm json', when: 'Partial APNs fields or malformed FCM JSON' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
      { status: 404, code: 'not_found', message: 'project not found / route absent in self-hosted', when: 'Project owned by another developer or Community edition' },
    ],
  },
  {
    method: 'PUT',
    path: '/console/push/triggers',
    auth: 'Bearer <console_jwt>',
    bodySummary: '{ collection, event, title_template, body_template }',
    status: '204',
    desc: 'Create or replace a rule-based push trigger (one per collection). Templates support {{field}}, {{doc_id}}, {{collection}} — including the pseudo-collection "conversations" for new-message pushes.',
    headers: CONSOLE_JSON_HEADERS,
    params: [
      { in: 'query', name: 'project', type: 'UUID', required: true, desc: 'Project UUID owned by the authenticated developer' },
    ],
    bodyFields: [
      { name: 'collection', type: 'string', required: true, desc: 'Data collection name, or the pseudo-collection "conversations"' },
      { name: 'event', type: '"created" | "updated" | "any"', required: true, desc: 'Document event that fires the push' },
      { name: 'title_template', type: 'string', required: true, desc: 'Title template, e.g. "New task: {{title}}"' },
      { name: 'body_template', type: 'string', required: true, desc: 'Body template, e.g. "Created in {{collection}}"' },
    ],
    bodyJson: `{
  "collection": "tasks",
  "event": "created",
  "title_template": "New task: {{title}}",
  "body_template": "Created in {{collection}}"
}`,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 400, code: 'bad_request', message: 'templates cannot be empty / event must be created, updated or any / invalid collection name', when: 'Validation failed' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
      { status: 404, code: 'not_found', message: 'project not found / route absent in self-hosted', when: 'Project owned by another developer or Community edition' },
    ],
  },
  {
    method: 'DELETE',
    path: '/console/push/triggers',
    auth: 'Bearer <console_jwt>',
    bodySummary: 'Query: project, collection',
    status: '204 / 404',
    desc: 'Remove the rule-based push trigger for a collection.',
    headers: CONSOLE_QUERY_HEADERS,
    params: [
      { in: 'query', name: 'project', type: 'UUID', required: true, desc: 'Project UUID' },
      { in: 'query', name: 'collection', type: 'string', required: true, desc: 'Collection name whose trigger will be removed' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 400, code: 'bad_request', message: 'missing `project` or `collection` parameter', when: 'Required query param absent' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
      { status: 404, code: 'not_found', message: 'project / trigger not found', when: 'Trigger absent or project owned by another developer' },
    ],
  },
]
