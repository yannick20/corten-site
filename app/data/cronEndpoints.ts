import type { EndpointDoc } from '~/components/EndpointDetailModal.vue'

const CONSOLE_QUERY_HEADERS = [
  { name: 'Authorization', value: 'Bearer <console_jwt>', required: true },
]

const CONSOLE_JSON_HEADERS = [
  { name: 'Authorization', value: 'Bearer <console_jwt>', required: true },
  { name: 'Content-Type', value: 'application/json', required: true },
]

const API_KEY_HEADERS = [
  { name: 'Authorization', value: 'Bearer corten_<api_key>', required: true },
]

export const cronEndpoints: EndpointDoc[] = [
  {
    method: 'GET',
    path: '/console/cron',
    auth: 'Bearer <console_jwt>',
    bodySummary: 'Query: project',
    status: '200',
    desc: 'List every cron job of the project with schedule, target, next_run_at and last execution status.',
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
      "id": "0193d0…",
      "name": "nightly-cleanup",
      "schedule": "0 3 * * *",
      "target_type": "http",
      "target_url": "https://api.example.com/cleanup",
      "target_function": null,
      "http_method": "POST",
      "has_headers": true,
      "payload": { "dryRun": true },
      "timeout_ms": 10000,
      "max_retries": 3,
      "enabled": true,
      "next_run_at": "2026-12-04T03:00:00Z",
      "last_run_at": "2026-12-03T03:00:01Z",
      "last_status": "success"
    }
  ]
}`,
    errors: [
      { status: 400, code: 'bad_request', message: 'missing `project` parameter', when: 'Missing or invalid project UUID' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
      { status: 404, code: 'not_found', message: 'project not found', when: 'Project owned by another developer' },
    ],
  },
  {
    method: 'POST',
    path: '/console/cron',
    auth: 'Bearer <console_jwt>',
    bodySummary: '{ name, schedule, target_type, target_url?|target_function? }',
    status: '201',
    desc: 'Create a cron job. The schedule is a standard 5-field UTC cron expression; headers are sealed with AES-256-GCM and never readable again.',
    headers: CONSOLE_JSON_HEADERS,
    params: [
      { in: 'query', name: 'project', type: 'UUID', required: true, desc: 'Project UUID owned by the authenticated developer' },
    ],
    bodyFields: [
      { name: 'name', type: 'string', required: true, desc: 'Slug (lowercase, digits, "-" or "_"), unique per project (409 on duplicate)' },
      { name: 'schedule', type: 'string', required: true, desc: '5-field UTC cron expression, e.g. "0 3 * * *" or "*/15 * * * *"' },
      { name: 'target_type', type: '"http" | "function"', required: false, desc: 'Webhook HTTP call (default) or Edge Function invocation (Cloud only)' },
      { name: 'target_url', type: 'string', required: false, desc: 'Required when target_type is http — must start with http(s)://' },
      { name: 'target_function', type: 'string', required: false, desc: 'Required when target_type is function — deployed Edge Function name' },
      { name: 'http_method', type: 'string', required: false, desc: 'GET, POST (default), PUT, PATCH or DELETE' },
      { name: 'headers', type: 'object', required: false, desc: 'Custom HTTP headers — sealed AES-256-GCM before storage' },
      { name: 'payload', type: 'object', required: false, desc: 'JSON body forwarded to the target (defaults to {})' },
      { name: 'timeout_ms', type: 'int', required: false, desc: 'Per-attempt timeout, 500–30000 (default 10000)' },
      { name: 'max_retries', type: 'int', required: false, desc: 'Retry attempts on failure, 0–5 (default 3, exponential backoff)' },
      { name: 'enabled', type: 'bool', required: false, desc: 'Disabled jobs are skipped by the scheduler (default true)' },
    ],
    bodyJson: `{
  "name": "nightly-cleanup",
  "schedule": "0 3 * * *",
  "target_type": "http",
  "target_url": "https://api.example.com/cleanup",
  "http_method": "POST",
  "headers": { "X-Webhook-Secret": "shhh" },
  "payload": { "dryRun": true },
  "timeout_ms": 5000,
  "max_retries": 2
}`,
    responseStatus: '201 Created',
    responseJson: `{
  "data": {
    "id": "0193d0…",
    "name": "nightly-cleanup",
    "schedule": "0 3 * * *",
    "target_type": "http",
    "target_url": "https://api.example.com/cleanup",
    "http_method": "POST",
    "has_headers": true,
    "timeout_ms": 5000,
    "max_retries": 2,
    "enabled": true,
    "next_run_at": "2026-12-04T03:00:00Z",
    "last_run_at": null,
    "last_status": null
  }
}`,
    errors: [
      { status: 400, code: 'bad_request', message: 'invalid cron schedule / target_url must start with http(s):// / …', when: 'Validation failed (schedule, URL, method, timeout, retries)' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
      { status: 409, code: 'conflict', message: 'a cron job with this name already exists in this project', when: 'Duplicate job name for the project' },
      { status: 404, code: 'not_found', message: 'project not found', when: 'Project owned by another developer' },
    ],
  },
  {
    method: 'PUT',
    path: '/console/cron/{id}',
    auth: 'Bearer <console_jwt>',
    bodySummary: '{ schedule?, enabled?, target_url?, … }',
    status: '200',
    desc: 'Update a cron job. Absent fields are left unchanged; changing the schedule recomputes next_run_at immediately.',
    headers: CONSOLE_JSON_HEADERS,
    params: [
      { in: 'path', name: 'id', type: 'UUID', required: true, desc: 'Cron job UUID' },
      { in: 'query', name: 'project', type: 'UUID', required: true, desc: 'Project UUID owned by the authenticated developer' },
    ],
    bodyFields: [
      { name: 'schedule', type: 'string', required: false, desc: 'New 5-field UTC cron expression — recomputes next_run_at' },
      { name: 'enabled', type: 'bool', required: false, desc: 'Pause (false) or resume (true) the job' },
      { name: 'target_type', type: '"http" | "function"', required: false, desc: 'Switch the execution target' },
      { name: 'target_url', type: 'string', required: false, desc: 'New webhook URL (when target_type is http)' },
      { name: 'target_function', type: 'string', required: false, desc: 'New Edge Function name (when target_type is function)' },
      { name: 'headers', type: 'object', required: false, desc: 'Replace the sealed HTTP headers' },
      { name: 'payload', type: 'object', required: false, desc: 'Replace the forwarded JSON body' },
      { name: 'timeout_ms', type: 'int', required: false, desc: 'Per-attempt timeout, 500–30000' },
      { name: 'max_retries', type: 'int', required: false, desc: 'Retry attempts, 0–5' },
    ],
    bodyJson: `{
  "enabled": false,
  "schedule": "*/15 * * * *"
}`,
    responseStatus: '200 OK',
    responseJson: `{
  "data": { "id": "0193d0…", "enabled": false, "schedule": "*/15 * * * *", "…": "…" }
}`,
    errors: [
      { status: 400, code: 'bad_request', message: 'invalid cron schedule / timeout_ms must be between 500 and 30000', when: 'Validation failed' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
      { status: 404, code: 'not_found', message: 'cron job not found', when: 'Unknown job ID or owned by another project' },
    ],
  },
  {
    method: 'DELETE',
    path: '/console/cron/{id}',
    auth: 'Bearer <console_jwt>',
    bodySummary: 'Path: id · Query: project',
    status: '204 / 404',
    desc: 'Delete a cron job and cascade its cron_runs history.',
    headers: CONSOLE_QUERY_HEADERS,
    params: [
      { in: 'path', name: 'id', type: 'UUID', required: true, desc: 'Cron job UUID' },
      { in: 'query', name: 'project', type: 'UUID', required: true, desc: 'Project UUID owned by the authenticated developer' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
      { status: 404, code: 'not_found', message: 'cron job not found', when: 'Unknown job ID or owned by another project' },
    ],
  },
  {
    method: 'POST',
    path: '/console/cron/{id}/trigger',
    auth: 'Bearer <console_jwt>',
    bodySummary: 'Path: id · Query: project',
    status: '200 / 404',
    desc: 'Trigger an immediate manual execution and return the resulting run (status, HTTP code, duration, retries).',
    headers: CONSOLE_QUERY_HEADERS,
    params: [
      { in: 'path', name: 'id', type: 'UUID', required: true, desc: 'Cron job UUID' },
      { in: 'query', name: 'project', type: 'UUID', required: true, desc: 'Project UUID owned by the authenticated developer' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": {
    "id": "0193d1…",
    "job_id": "0193d0…",
    "status": "success",
    "attempt": 1,
    "http_status": 200,
    "duration_ms": 42,
    "response_preview": "pong",
    "error_message": null,
    "started_at": "2026-12-03T10:15:00Z",
    "finished_at": "2026-12-03T10:15:00Z"
  }
}`,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
      { status: 404, code: 'not_found', message: 'cron job not found', when: 'Unknown job ID or owned by another project' },
    ],
  },
  {
    method: 'GET',
    path: '/console/cron/{id}/runs',
    auth: 'Bearer <console_jwt>',
    bodySummary: 'Path: id · Query: project, limit?',
    status: '200 / 404',
    desc: 'Execution history of a cron job, newest first (max 100 per page).',
    headers: CONSOLE_QUERY_HEADERS,
    params: [
      { in: 'path', name: 'id', type: 'UUID', required: true, desc: 'Cron job UUID' },
      { in: 'query', name: 'project', type: 'UUID', required: true, desc: 'Project UUID owned by the authenticated developer' },
      { in: 'query', name: 'limit', type: 'int', required: false, desc: '1–100, default 20' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": [
    { "id": "0193d1…", "status": "success", "attempt": 1, "http_status": 200, "duration_ms": 42, "…": "…" }
  ]
}`,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
      { status: 404, code: 'not_found', message: 'cron job not found', when: 'Unknown job ID or owned by another project' },
    ],
  },
  {
    method: 'GET',
    path: '/v1/cron',
    auth: 'Bearer corten_<api_key>',
    bodySummary: '—',
    status: '200 / 403',
    desc: 'Server-to-server listing of the project cron jobs. User JWTs are rejected (403) — api_key only.',
    headers: API_KEY_HEADERS,
    params: [],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": [ { "id": "0193d0…", "name": "nightly-cleanup", "schedule": "0 3 * * *", "…": "…" } ]
}`,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid api key', when: 'Missing or invalid project api_key' },
      { status: 403, code: 'forbidden', message: 'cron endpoints require a server api_key', when: 'Called with an end-user JWT' },
    ],
  },
  {
    method: 'POST',
    path: '/v1/cron/{name}/trigger',
    auth: 'Bearer corten_<api_key>',
    bodySummary: 'Path: name',
    status: '200 / 404',
    desc: 'Trigger an immediate execution of a cron job by its slug (server-to-server).',
    headers: API_KEY_HEADERS,
    params: [
      { in: 'path', name: 'name', type: 'string', required: true, desc: 'Cron job slug (unique per project)' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": { "id": "0193d1…", "job_id": "0193d0…", "status": "success", "http_status": 200, "duration_ms": 42 }
}`,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid api key', when: 'Missing or invalid project api_key' },
      { status: 403, code: 'forbidden', message: 'cron endpoints require a server api_key', when: 'Called with an end-user JWT' },
      { status: 404, code: 'not_found', message: 'cron job not found', when: 'Unknown job name for this project' },
    ],
  },
]
