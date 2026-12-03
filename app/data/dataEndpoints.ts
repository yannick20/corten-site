import type { EndpointDoc } from '~/components/EndpointDetailModal.vue'

const DOC_RESPONSE = `{
  "data": {
    "id": "0193c5a1-8e2f-7a10-b345-6677889900aa",
    "collection": "todos",
    "data": {
      "text": "Deploy Corten",
      "done": false,
      "priority": 5
    },
    "owner_id": "0193c4b8-c52a-74ad-b974-02fb8b95b4e9",
    "created_at": "2026-12-02T14:20:00Z",
    "updated_at": "2026-12-02T14:20:00Z"
  }
}`

const AUTH_JSON_HEADERS = [
  { name: 'Authorization', value: 'Bearer <user_jwt | corten_api_key>', required: true },
  { name: 'Content-Type', value: 'application/json', required: true },
]

const AUTH_HEADERS = [
  { name: 'Authorization', value: 'Bearer <user_jwt | corten_api_key>', required: true },
]

const CONSOLE_HEADERS = [
  { name: 'Authorization', value: 'Bearer <console_jwt>', required: true },
]

const CONSOLE_JSON_HEADERS = [
  { name: 'Authorization', value: 'Bearer <console_jwt>', required: true },
  { name: 'Content-Type', value: 'application/json', required: true },
]

export const dataApiEndpoints: EndpointDoc[] = [
  {
    method: 'POST',
    path: '/v1/docs',
    auth: 'Bearer <jwt | api_key>',
    bodySummary: '{ collection, data }',
    status: '201',
    desc: 'Create a JSONB document in a collection, evaluate allow write rule, emit pg_notify(doc_change) and rule push trigger (Cloud).',
    headers: AUTH_JSON_HEADERS,
    params: [],
    bodyFields: [
      { name: 'collection', type: 'string', required: true, desc: 'Target collection name (e.g. "todos")' },
      { name: 'data', type: 'object (JSON)', required: true, desc: 'Arbitrary JSON payload (max size by plan: 256 KB Free, 1 MB Pro)' },
    ],
    bodyJson: `{
  "collection": "todos",
  "data": {
    "text": "Deploy Corten",
    "done": false,
    "priority": 5
  }
}`,
    responseStatus: '201 Created',
    responseJson: DOC_RESPONSE,
    errors: [
      { status: 400, code: 'bad_request', message: 'invalid json', when: 'Malformed JSON body' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials / invalid api key', when: 'Missing or invalid Bearer token' },
      { status: 402, code: 'payment_required', message: 'payment required: document size quota exceeded', when: 'Document exceeds plan max_doc_bytes' },
      { status: 403, code: 'forbidden', message: 'forbidden', when: 'Collection allow write rule denies this caller' },
      { status: 429, code: 'too_many_requests', message: 'quota exceeded', when: 'API request quota reached (Cloud edition, Retry-After header set)' },
    ],
  },
  {
    method: 'GET',
    path: '/v1/docs',
    auth: 'Bearer <jwt | api_key>',
    bodySummary: 'Query: collection, f.*, sort?, limit?, offset?',
    status: '200',
    desc: 'List documents in a collection with parameterized JSONB filters, sorting and pagination (tenant isolated by project_id).',
    headers: AUTH_HEADERS,
    params: [
      { in: 'query', name: 'collection', type: 'string', required: true, desc: 'Collection name to query' },
      { in: 'query', name: 'f.<field>', type: 'string', required: false, desc: 'Exact equality on JSONB field (e.g. f.done=false)' },
      { in: 'query', name: 'f.<field>.in', type: 'csv', required: false, desc: 'Comma-separated set membership (e.g. f.status.in=open,wip)' },
      { in: 'query', name: 'f.<field>.lt|lte|gt|gte', type: 'number', required: false, desc: 'Numeric comparison on JSONB field (e.g. f.priority.gte=3)' },
      { in: 'query', name: 'f.<field>.contains', type: 'string', required: false, desc: 'Case-insensitive substring match (ILIKE)' },
      { in: 'query', name: 'sort', type: 'field[:asc|desc]', required: false, desc: 'Sort by created_at, updated_at or JSONB field (e.g. sort=created_at:desc)' },
      { in: 'query', name: 'limit', type: 'integer', required: false, desc: 'Max number of documents returned (default 50, clamped 1..200)' },
      { in: 'query', name: 'offset', type: 'integer', required: false, desc: 'Pagination offset (default 0)' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": [
    {
      "id": "0193c5a1-8e2f-7a10-b345-6677889900aa",
      "collection": "todos",
      "data": { "text": "Deploy Corten", "done": false, "priority": 5 },
      "owner_id": "0193c4b8-c52a-74ad-b974-02fb8b95b4e9",
      "created_at": "2026-12-02T14:20:00Z",
      "updated_at": "2026-12-02T14:20:00Z"
    }
  ]
}`,
    errors: [
      { status: 400, code: 'bad_request', message: 'missing `collection` / invalid field / invalid numeric filter', when: 'Invalid query parameter or non-alphanumeric field name' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Bearer token' },
      { status: 403, code: 'forbidden', message: 'forbidden', when: 'Collection allow read rule denies this caller' },
    ],
  },
  {
    method: 'GET',
    path: '/v1/docs/{id}',
    auth: 'Bearer <jwt | api_key>',
    bodySummary: 'Path: id',
    status: '200 / 404',
    desc: 'Fetch a single document by UUID inside the project, decrypting automatically if encrypted and evaluating allow read.',
    headers: AUTH_HEADERS,
    params: [
      { in: 'path', name: 'id', type: 'UUID', required: true, desc: 'Document UUIDv7 identifier' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: DOC_RESPONSE,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Bearer token' },
      { status: 403, code: 'forbidden', message: 'forbidden', when: 'allow read rule refuses access (e.g. false or owner != auth.uid)' },
      { status: 404, code: 'not_found', message: 'document not found', when: 'Unknown ID or document belongs to another project' },
    ],
  },
  {
    method: 'PUT',
    path: '/v1/docs/{id}',
    auth: 'Bearer <jwt | api_key>',
    bodySummary: '{ data }',
    status: '200',
    desc: 'Replace document JSONB payload, enforce allow write rule (owner == auth.uid by default) and broadcast updated event.',
    headers: AUTH_JSON_HEADERS,
    params: [
      { in: 'path', name: 'id', type: 'UUID', required: true, desc: 'Document UUID to replace' },
    ],
    bodyFields: [
      { name: 'data', type: 'object (JSON)', required: true, desc: 'Full replacement JSON payload' },
    ],
    bodyJson: `{
  "data": {
    "text": "Deploy Corten",
    "done": true,
    "priority": 5
  }
}`,
    responseStatus: '200 OK',
    responseJson: `{
  "data": {
    "id": "0193c5a1-8e2f-7a10-b345-6677889900aa",
    "collection": "todos",
    "data": { "text": "Deploy Corten", "done": true, "priority": 5 },
    "owner_id": "0193c4b8-c52a-74ad-b974-02fb8b95b4e9",
    "created_at": "2026-12-02T14:20:00Z",
    "updated_at": "2026-12-02T14:25:12Z"
  }
}`,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Bearer token' },
      { status: 403, code: 'forbidden', message: 'forbidden', when: 'Caller is not owner or allow write rule evaluates to false' },
      { status: 404, code: 'not_found', message: 'document not found', when: 'Unknown ID or document belongs to another project' },
    ],
  },
  {
    method: 'DELETE',
    path: '/v1/docs/{id}',
    auth: 'Bearer <jwt | api_key>',
    bodySummary: 'Path: id',
    status: '204 / 404',
    desc: 'Delete a document after verifying allow write rule and broadcast a deleted event to subscribed WebSocket clients.',
    headers: AUTH_HEADERS,
    params: [
      { in: 'path', name: 'id', type: 'UUID', required: true, desc: 'Document UUID to delete' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Bearer token' },
      { status: 403, code: 'forbidden', message: 'forbidden', when: 'Caller is not owner or allow write rule evaluates to false' },
      { status: 404, code: 'not_found', message: 'document not found', when: 'Unknown ID or document belongs to another project' },
    ],
  },
  {
    method: 'GET',
    path: '/v1/realtime',
    auth: '?token=<jwt | api_key>',
    bodySummary: 'WebSocket upgrade + subscribe JSON frames',
    status: '101',
    desc: 'Upgrade to a bidirectional WebSocket stream for live collection events (created/updated/deleted) and presence updates.',
    headers: [
      { name: 'Connection', value: 'Upgrade', required: true },
      { name: 'Upgrade', value: 'websocket', required: true },
      { name: 'Authorization', value: 'Bearer <jwt | api_key> (alternative to ?token=)', required: false },
    ],
    params: [
      { in: 'query', name: 'token', type: 'string', required: false, desc: 'User JWT or project api_key (required in browsers where custom WS headers are forbidden)' },
    ],
    bodyFields: [
      { name: 'type', type: '"subscribe" | "unsubscribe"', required: true, desc: 'Channel action sent over the WebSocket connection' },
      { name: 'collection', type: 'string', required: true, desc: 'Collection name (e.g. "todos") or private conversation channel ("conv:{id}")' },
    ],
    bodyJson: `// Client -> Server (2 frame types)
// 1. Subscribe to a collection (e.g. "todos") or private channel ("conv:{id}")
{ "type": "subscribe", "collection": "todos" }
{ "type": "subscribe", "collection": "conv:0193c5a1-..." }

// 2. Unsubscribe
{ "type": "unsubscribe", "collection": "todos" }`,
    responseStatus: '101 Switching Protocols',
    responseJson: `// Server -> Client (4 frame types)
// 1. Subscription acknowledged
{ "type": "subscribed", "collection": "todos" }

// 2. Unsubscription acknowledged
{ "type": "unsubscribed", "collection": "todos" }

// 3. Real-time event (op: created | updated | deleted | message | receipt)
{
  "type": "event",
  "collection": "todos",
  "op": "created",
  "doc": { "id": "0193...", "collection": "todos", "data": { "text": "Deploy Corten", "done": false } }
}

// 4. Project user presence update (online / offline)
{ "type": "presence", "user_id": "0193c4b8-...", "online": true }`,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials / invalid api key', when: 'Missing, expired or invalid token on WebSocket handshake' },
    ],
  },
]

export const consoleRulesEndpoints: EndpointDoc[] = [
  {
    method: 'GET',
    path: '/console/rules',
    auth: 'Bearer <console_jwt>',
    bodySummary: 'Query: project',
    status: '200',
    desc: 'List every declarative security rule configured on a developer-owned project.',
    headers: CONSOLE_HEADERS,
    params: [
      { in: 'query', name: 'project', type: 'UUID', required: true, desc: 'Project UUID owned by the authenticated developer' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": [
    {
      "collection": "todos",
      "rule_text": "allow read: auth != null\\nallow write: owner == auth.uid",
      "encrypted": false,
      "updated_at": "2026-12-02T12:00:00Z"
    }
  ]
}`,
    errors: [
      { status: 400, code: 'bad_request', message: 'missing `project` parameter', when: 'Missing or invalid project UUID' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
      { status: 404, code: 'not_found', message: 'project not found', when: 'Project does not belong to connected developer' },
    ],
  },
  {
    method: 'PUT',
    path: '/console/rules',
    auth: 'Bearer <console_jwt>',
    bodySummary: '{ collection, rule_text }',
    status: '204',
    desc: 'Create or replace a collection security rule. Parsed and validated before storage — invalid syntax is rejected (400).',
    headers: CONSOLE_JSON_HEADERS,
    params: [
      { in: 'query', name: 'project', type: 'UUID', required: true, desc: 'Target project UUID' },
    ],
    bodyFields: [
      { name: 'collection', type: 'string', required: true, desc: 'Alphanumeric collection name (+ _ and -)' },
      { name: 'rule_text', type: 'string', required: true, desc: 'Declarative rule (allow read/write: true | false | auth != null | owner == auth.uid)' },
    ],
    bodyJson: `{
  "collection": "todos",
  "rule_text": "allow read: auth != null\\nallow write: owner == auth.uid"
}`,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 400, code: 'bad_request', message: 'invalid collection name / invalid rule syntax', when: 'Parser rejects malformed rule or invalid collection name' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
      { status: 404, code: 'not_found', message: 'project not found', when: 'Project owned by another developer' },
    ],
  },
  {
    method: 'DELETE',
    path: '/console/rules',
    auth: 'Bearer <console_jwt>',
    bodySummary: 'Query: project, collection',
    status: '204 / 404',
    desc: 'Delete a collection rule so it falls back to the secure default (allow read: auth != null, allow write: owner == auth.uid).',
    headers: CONSOLE_HEADERS,
    params: [
      { in: 'query', name: 'project', type: 'UUID', required: true, desc: 'Project UUID' },
      { in: 'query', name: 'collection', type: 'string', required: true, desc: 'Collection name whose rule will be deleted' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 400, code: 'bad_request', message: 'missing `project` or `collection` parameter', when: 'Required query param absent' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
      { status: 404, code: 'not_found', message: 'project / rule not found', when: 'Rule absent or project owned by another developer' },
    ],
  },
]
