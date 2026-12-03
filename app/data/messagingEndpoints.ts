import type { EndpointDoc } from '~/components/EndpointDetailModal.vue'

const USER_JWT_HEADERS = [
  { name: 'Authorization', value: 'Bearer <user_jwt>', required: true },
]

const USER_JWT_JSON_HEADERS = [
  { name: 'Authorization', value: 'Bearer <user_jwt>', required: true },
  { name: 'Content-Type', value: 'application/json', required: true },
]

const AUTH_HEADERS = [
  { name: 'Authorization', value: 'Bearer <user_jwt | corten_api_key>', required: true },
]

export const messagingEndpoints: EndpointDoc[] = [
  {
    method: 'POST',
    path: '/v1/conversations',
    auth: 'Bearer <user_jwt>',
    bodySummary: '{ participants: [uuid, ...] }',
    status: '201',
    desc: 'Create a private conversation between >= 2 users of the same project. The authenticated caller is automatically added and deduplicated.',
    headers: USER_JWT_JSON_HEADERS,
    params: [],
    bodyFields: [
      { name: 'participants', type: 'UUID[]', required: true, desc: 'Array of project user IDs (at least 2 distinct users once the caller is included)' },
    ],
    bodyJson: `{
  "participants": [
    "0193c4d9-7711-7a22-9b33-112233445566"
  ]
}`,
    responseStatus: '201 Created',
    responseJson: `{
  "data": {
    "id": "0193c610-aabb-7ccd-8eef-001122334455",
    "participants": [
      "0193c4b8-c52a-74ad-b974-02fb8b95b4e9",
      "0193c4d9-7711-7a22-9b33-112233445566"
    ],
    "created_at": "2026-12-03T05:10:00Z"
  }
}`,
    errors: [
      { status: 400, code: 'bad_request', message: 'a conversation requires at least 2 distinct participants / some participants are not users of this project', when: 'Fewer than 2 distinct users or cross-project user ID supplied' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing user JWT (api_key alone is rejected on messaging)' },
    ],
  },
  {
    method: 'GET',
    path: '/v1/conversations',
    auth: 'Bearer <user_jwt>',
    bodySummary: '—',
    status: '200',
    desc: 'List all conversations in the project where the authenticated user is a participant (ordered newest first).',
    headers: USER_JWT_HEADERS,
    params: [],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": [
    {
      "id": "0193c610-aabb-7ccd-8eef-001122334455",
      "participants": [
        "0193c4b8-c52a-74ad-b974-02fb8b95b4e9",
        "0193c4d9-7711-7a22-9b33-112233445566"
      ],
      "created_at": "2026-12-03T05:10:00Z"
    }
  ]
}`,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid user JWT' },
    ],
  },
  {
    method: 'POST',
    path: '/v1/conversations/{id}/messages',
    auth: 'Bearer <user_jwt>',
    bodySummary: '{ data }',
    status: '201',
    desc: 'Persist a JSONB message, broadcast op="message" on private channel conv:{id} to participants, and fire rule push trigger "conversations" (Cloud).',
    headers: USER_JWT_JSON_HEADERS,
    params: [
      { in: 'path', name: 'id', type: 'UUID', required: true, desc: 'Conversation UUID' },
    ],
    bodyFields: [
      { name: 'data', type: 'object (JSON)', required: true, desc: 'Arbitrary message payload (e.g. { "text": "Hello!", "attachments": [...] })' },
    ],
    bodyJson: `{
  "data": {
    "text": "Hello from Corten!"
  }
}`,
    responseStatus: '201 Created',
    responseJson: `{
  "data": {
    "id": "0193c612-1122-7334-8556-aabbccddeeff",
    "conversation_id": "0193c610-aabb-7ccd-8eef-001122334455",
    "sender_id": "0193c4b8-c52a-74ad-b974-02fb8b95b4e9",
    "data": { "text": "Hello from Corten!" },
    "created_at": "2026-12-03T05:11:12Z"
  }
}`,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid user JWT' },
      { status: 404, code: 'not_found', message: 'conversation not found', when: 'Unknown conversation, non-participant, or another project' },
      { status: 429, code: 'too_many_requests', message: 'quota exceeded', when: 'Project API request quota reached (Cloud edition)' },
    ],
  },
  {
    method: 'GET',
    path: '/v1/conversations/{id}/messages',
    auth: 'Bearer <user_jwt>',
    bodySummary: 'Query: limit?, before?',
    status: '200',
    desc: 'Fetch paginated message history (newest first) using cursor timestamp before=<ISO-8601>.',
    headers: USER_JWT_HEADERS,
    params: [
      { in: 'path', name: 'id', type: 'UUID', required: true, desc: 'Conversation UUID' },
      { in: 'query', name: 'limit', type: 'integer', required: false, desc: 'Max messages returned (default 50, clamped 1..200)' },
      { in: 'query', name: 'before', type: 'ISO-8601', required: false, desc: 'Cursor timestamp: return messages strictly older than this instant' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": [
    {
      "id": "0193c612-1122-7334-8556-aabbccddeeff",
      "conversation_id": "0193c610-aabb-7ccd-8eef-001122334455",
      "sender_id": "0193c4b8-c52a-74ad-b974-02fb8b95b4e9",
      "data": { "text": "Hello from Corten!" },
      "created_at": "2026-12-03T05:11:12Z"
    }
  ]
}`,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid user JWT' },
      { status: 404, code: 'not_found', message: 'conversation not found', when: 'Caller is not a participant or conversation belongs to another project' },
    ],
  },
  {
    method: 'POST',
    path: '/v1/conversations/{id}/read',
    auth: 'Bearer <user_jwt>',
    bodySummary: 'Path: id',
    status: '204',
    desc: 'Idempotently mark all peer messages in the conversation as delivered & read (delivered_at + read_at), then emit live op="receipt" on conv:{id}.',
    headers: USER_JWT_HEADERS,
    params: [
      { in: 'path', name: 'id', type: 'UUID', required: true, desc: 'Conversation UUID to mark as read' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid user JWT' },
      { status: 404, code: 'not_found', message: 'conversation not found', when: 'Caller is not a participant or cross-project conversation' },
    ],
  },
  {
    method: 'GET',
    path: '/v1/conversations/{id}/receipts',
    auth: 'Bearer <user_jwt>',
    bodySummary: 'Path: id',
    status: '200',
    desc: 'Return delivery & read receipts for messages sent by the authenticated caller (senders only see receipts of their own messages).',
    headers: USER_JWT_HEADERS,
    params: [
      { in: 'path', name: 'id', type: 'UUID', required: true, desc: 'Conversation UUID' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": [
    {
      "message_id": "0193c612-1122-7334-8556-aabbccddeeff",
      "user_id": "0193c4d9-7711-7a22-9b33-112233445566",
      "delivered_at": "2026-12-03T05:12:04Z",
      "read_at": "2026-12-03T05:12:04Z"
    }
  ]
}`,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid user JWT' },
      { status: 404, code: 'not_found', message: 'conversation not found', when: 'Caller is not a participant or cross-project conversation' },
    ],
  },
  {
    method: 'GET',
    path: '/v1/presence',
    auth: 'Bearer <jwt | api_key>',
    bodySummary: 'Query: user_ids',
    status: '200',
    desc: 'Fetch live online/offline status snapshot for requested users from the WebSocket hub. User IDs belonging to other projects are silently omitted.',
    headers: AUTH_HEADERS,
    params: [
      { in: 'query', name: 'user_ids', type: 'UUID[] (csv)', required: true, desc: 'Comma-separated user UUIDs to check (e.g. ?user_ids=id1,id2)' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": [
    { "user_id": "0193c4b8-c52a-74ad-b974-02fb8b95b4e9", "online": true },
    { "user_id": "0193c4d9-7711-7a22-9b33-112233445566", "online": false }
  ]
}`,
    errors: [
      { status: 400, code: 'bad_request', message: 'missing `user_ids` parameter / no valid user id', when: 'Missing or malformed UUID list' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Bearer token' },
    ],
  },
  {
    method: 'GET',
    path: '/v1/realtime',
    auth: '?token=<user_jwt>',
    bodySummary: 'WS: conv:{id} + presence frames',
    status: '101',
    desc: 'Live WebSocket connection that tracks multi-tab presence automatically, broadcasts project presence transitions, and delivers private conv:{id} messages and receipts.',
    headers: [
      { name: 'Connection', value: 'Upgrade', required: true },
      { name: 'Upgrade', value: 'websocket', required: true },
      { name: 'Authorization', value: 'Bearer <user_jwt> (alternative to ?token=)', required: false },
    ],
    params: [
      { in: 'query', name: 'token', type: 'string', required: false, desc: 'User JWT (required in browser WebSocket handshakes)' },
    ],
    bodyFields: [
      { name: 'type', type: '"subscribe" | "unsubscribe"', required: true, desc: 'Subscribe or unsubscribe from a private conversation channel' },
      { name: 'collection', type: 'string', required: true, desc: 'Private channel identifier formatted as conv:{conversation_id}' },
    ],
    bodyJson: `// Client -> Server (subscribe to private conversation)
{ "type": "subscribe", "collection": "conv:0193c610-aabb-7ccd-8eef-001122334455" }

// Presence events require no subscription — broadcast to the whole project`,
    responseStatus: '101 Switching Protocols',
    responseJson: `// 1. Live private message (participants only)
{
  "type": "event",
  "collection": "conv:0193c610-aabb-7ccd-8eef-001122334455",
  "op": "message",
  "doc": { "id": "0193...", "sender_id": "0193...", "data": { "text": "Hello!" } }
}

// 2. Live read receipt (participants only)
{
  "type": "event",
  "collection": "conv:0193c610-aabb-7ccd-8eef-001122334455",
  "op": "receipt",
  "doc": { "user_id": "0193...", "marked": 2, "read_at": "2026-12-03T05:12:04Z" }
}

// 3. Project-wide presence transition (multi-tab ref-counted)
{ "type": "presence", "user_id": "0193c4d9-...", "online": true }`,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or expired token on WebSocket upgrade' },
    ],
  },
]
