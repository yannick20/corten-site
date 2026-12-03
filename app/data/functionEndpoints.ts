import type { EndpointDoc } from '~/components/EndpointDetailModal.vue'

const CONSOLE_QUERY_HEADERS = [
  { name: 'Authorization', value: 'Bearer <console_jwt>', required: true },
]

const CONSOLE_JSON_HEADERS = [
  { name: 'Authorization', value: 'Bearer <console_jwt>', required: true },
  { name: 'Content-Type', value: 'application/json', required: true },
]

const USER_JSON_HEADERS = [
  { name: 'Authorization', value: 'Bearer <user_jwt>', required: true },
  { name: 'Content-Type', value: 'application/json', required: true },
]

const API_KEY_JSON_HEADERS = [
  { name: 'Authorization', value: 'Bearer corten_<api_key>', required: false },
  { name: 'Content-Type', value: 'application/json', required: true },
]

const CLOUD_ONLY = 'route absent in self-hosted binary (module not compiled)'

export const functionEndpoints: EndpointDoc[] = [
  {
    method: 'GET',
    path: '/console/functions',
    auth: 'Bearer <console_jwt>',
    bodySummary: 'Query: project',
    status: '200 / 404',
    desc: 'List the project Edge Functions with version, verify_jwt, timeout and secret keys (values are never returned).',
    headers: CONSOLE_QUERY_HEADERS,
    params: [
      { in: 'query', name: 'project', type: 'UUID', required: true, desc: 'Project UUID owned by the authenticated developer' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": [
    {
      "id": "0193d2…",
      "name": "hello",
      "version": 2,
      "verify_jwt": true,
      "timeout_ms": 5000,
      "secret_keys": ["API_KEY"],
      "enabled": true
    }
  ]
}`,
    errors: [
      { status: 400, code: 'bad_request', message: 'missing `project` parameter', when: 'Missing or invalid project UUID' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
      { status: 404, code: 'not_found', message: 'route absent in self-hosted binary', when: 'Community edition (functions module not compiled)' },
    ],
  },
  {
    method: 'PUT',
    path: '/console/functions/{name}',
    auth: 'Bearer <console_jwt>',
    bodySummary: '{ code, verify_jwt?, timeout_ms?, enabled? }',
    status: '200 / 400',
    desc: 'Deploy (create or update) a JS function exposing `function handler(req, ctx)`. The source is validated at deploy time; each redeploy bumps the version.',
    headers: CONSOLE_JSON_HEADERS,
    params: [
      { in: 'path', name: 'name', type: 'string', required: true, desc: 'Function slug (lowercase, digits, "-" or "_")' },
      { in: 'query', name: 'project', type: 'UUID', required: true, desc: 'Project UUID owned by the authenticated developer' },
    ],
    bodyFields: [
      { name: 'code', type: 'string', required: true, desc: 'JavaScript source (max 256 KiB) defining handler(req, ctx) — syntax-checked on deploy' },
      { name: 'verify_jwt', type: 'bool', required: false, desc: 'Require a user JWT to invoke (default true; api_key-only projects set false)' },
      { name: 'timeout_ms', type: 'int', required: false, desc: 'Sandbox wall-clock limit, 100–15000 (default 5000)' },
      { name: 'enabled', type: 'bool', required: false, desc: 'Disabled functions return 404 on invoke (default true)' },
    ],
    bodyJson: `{
  "code": "function handler(req, ctx) { return { status: 200, body: { echo: req.body } }; }",
  "verify_jwt": true,
  "timeout_ms": 5000
}`,
    responseStatus: '200 OK',
    responseJson: `{
  "data": {
    "id": "0193d2…",
    "name": "hello",
    "version": 1,
    "verify_jwt": true,
    "timeout_ms": 5000,
    "secret_keys": [],
    "enabled": true
  }
}`,
    errors: [
      { status: 400, code: 'bad_request', message: 'js syntax/definition error: … / function code exceeds maximum size', when: 'Invalid source, missing handler() or >256 KiB' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
      { status: 404, code: 'not_found', message: 'route absent in self-hosted binary', when: 'Community edition' },
    ],
  },
  {
    method: 'DELETE',
    path: '/console/functions/{name}',
    auth: 'Bearer <console_jwt>',
    bodySummary: 'Path: name · Query: project',
    status: '204 / 404',
    desc: 'Delete an Edge Function and cascade its invocation logs.',
    headers: CONSOLE_QUERY_HEADERS,
    params: [
      { in: 'path', name: 'name', type: 'string', required: true, desc: 'Function slug' },
      { in: 'query', name: 'project', type: 'UUID', required: true, desc: 'Project UUID owned by the authenticated developer' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
      { status: 404, code: 'not_found', message: 'edge function not found', when: 'Unknown name for this project, or Community edition' },
    ],
  },
  {
    method: 'PUT',
    path: '/console/functions/{name}/secrets',
    auth: 'Bearer <console_jwt>',
    bodySummary: '{ secrets: { KEY: "value" } }',
    status: '204 / 404',
    desc: 'Seal function secrets with AES-256-GCM (HKDF-SHA256 per project). Values are never readable again — only keys are listed back. Exposed to the handler via `ctx.env`.',
    headers: CONSOLE_JSON_HEADERS,
    params: [
      { in: 'path', name: 'name', type: 'string', required: true, desc: 'Function slug' },
      { in: 'query', name: 'project', type: 'UUID', required: true, desc: 'Project UUID owned by the authenticated developer' },
    ],
    bodyFields: [
      { name: 'secrets', type: 'object', required: true, desc: 'Key/value map — sealed before storage; empty map clears all secrets' },
    ],
    bodyJson: `{
  "secrets": { "STRIPE_KEY": "sk_live_…", "API_KEY": "super-secret" }
}`,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
      { status: 404, code: 'not_found', message: 'edge function not found', when: 'Unknown name for this project, or Community edition' },
    ],
  },
  {
    method: 'GET',
    path: '/console/functions/{name}/logs',
    auth: 'Bearer <console_jwt>',
    bodySummary: 'Path: name · Query: project, limit?',
    status: '200 / 404',
    desc: 'Invocation history: status code, duration, captured console output and error messages, newest first (max 200).',
    headers: CONSOLE_QUERY_HEADERS,
    params: [
      { in: 'path', name: 'name', type: 'string', required: true, desc: 'Function slug' },
      { in: 'query', name: 'project', type: 'UUID', required: true, desc: 'Project UUID owned by the authenticated developer' },
      { in: 'query', name: 'limit', type: 'int', required: false, desc: '1–200, default 50' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": [
    {
      "id": "0193d3…",
      "function_id": "0193d2…",
      "status_code": 200,
      "duration_ms": 3,
      "logs": ["invoked with {\\"name\\":\\"corten\\"}"],
      "error_message": null,
      "invoked_by": "0193a8…"
    }
  ]
}`,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
      { status: 404, code: 'not_found', message: 'edge function not found', when: 'Unknown name for this project, or Community edition' },
    ],
  },
  {
    method: 'POST',
    path: '/v1/functions/{name}',
    auth: 'Bearer <user_jwt> (verify_jwt=true) · api_key ok (verify_jwt=false)',
    bodySummary: 'Handler payload (any JSON)',
    status: '200 / 401 / 404 / 500',
    desc: 'Invoke the project function. The sandbox executes `handler(req, ctx)` with `req = {method, path, query, body}` and `ctx = {projectId, userId, version, env}`; console output is captured and persisted.',
    headers: USER_JSON_HEADERS.length ? USER_JSON_HEADERS : API_KEY_JSON_HEADERS,
    params: [
      { in: 'path', name: 'name', type: 'string', required: true, desc: 'Function slug' },
      { in: 'query', name: '…', type: 'string', required: false, desc: 'Any query parameters, forwarded to the handler in req.query' },
    ],
    bodyFields: [
      { name: '(any JSON)', type: 'any', required: false, desc: 'Forwarded verbatim to the handler as req.body' },
    ],
    bodyJson: `{ "name": "corten" }`,
    responseStatus: '200 OK',
    responseJson: `{
  "data": {
    "status": 200,
    "body": { "echo": "corten", "upper": "CORTEN" },
    "duration_ms": 3,
    "logs": ["invoked with {\\"name\\":\\"corten\\"}"]
  }
}`,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'verify_jwt=true and no user JWT (api_key alone rejected)' },
      { status: 404, code: 'not_found', message: 'edge function not found / is disabled', when: 'Unknown or disabled function — including cross-project (tenant isolation), or Community edition' },
      { status: 500, code: 'internal_server_error', message: 'js runtime error: … / function timed out after Nms', when: 'Handler threw, hit the loop limit or exceeded timeout_ms' },
    ],
  },
]
