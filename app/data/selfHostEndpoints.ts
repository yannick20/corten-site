import type { EndpointDoc } from '~/components/EndpointDetailModal.vue'

const CONSOLE_HEADERS = [
  { name: 'Authorization', value: 'Bearer <console_jwt>', required: true },
]

const CONSOLE_JSON_HEADERS = [
  { name: 'Authorization', value: 'Bearer <console_jwt>', required: true },
  { name: 'Content-Type', value: 'application/json', required: true },
]

export const selfHostEndpoints: EndpointDoc[] = [
  {
    method: 'GET',
    path: '/healthz',
    auth: 'None (public)',
    bodySummary: '—',
    status: '200',
    desc: 'Lightweight liveness probe used by Docker healthchecks, Kubernetes probes and load balancers.',
    headers: [],
    params: [],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `ok`,
    errors: [
      { status: 503, code: 'service_unavailable', message: 'connection refused', when: 'Server process is stopped or still booting' },
    ],
  },
  {
    method: 'POST',
    path: '/console/projects',
    auth: 'Bearer <console_jwt>',
    bodySummary: '{ name }',
    status: '201',
    desc: 'Create a new tenant project and return its plaintext api_key ONCE (only SHA-256 hash is stored). In Cloud edition, also creates a default Free subscription.',
    headers: CONSOLE_JSON_HEADERS,
    params: [],
    bodyFields: [
      { name: 'name', type: 'string', required: true, desc: 'Display name of the project (e.g. "production")' },
    ],
    bodyJson: `{
  "name": "production"
}`,
    responseStatus: '201 Created',
    responseJson: `{
  "data": {
    "id": "0193c4a2-7b10-7d8e-9a12-4084d8d25ed7",
    "name": "production",
    "created_at": "2026-12-03T05:30:00Z",
    "api_key": "corten_9f8a2c11_shown_once..."
  }
}`,
    errors: [
      { status: 400, code: 'bad_request', message: 'invalid JSON body', when: 'Missing `name` field' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Level 1 Console JWT' },
    ],
  },
  {
    method: 'GET',
    path: '/console/projects',
    auth: 'Bearer <console_jwt>',
    bodySummary: '—',
    status: '200',
    desc: 'List all projects owned by the authenticated developer (api_key is always null on read).',
    headers: CONSOLE_HEADERS,
    params: [],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": [
    {
      "id": "0193c4a2-7b10-7d8e-9a12-4084d8d25ed7",
      "name": "production",
      "created_at": "2026-12-03T05:30:00Z",
      "api_key": null
    }
  ]
}`,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
    ],
  },
  {
    method: 'POST',
    path: '/console/projects/{id}/rotate-key',
    auth: 'Bearer <console_jwt>',
    bodySummary: 'Path: id',
    status: '200 / 404',
    desc: 'Generate a fresh corten_… api_key and immediately invalidate the previous key hash.',
    headers: CONSOLE_HEADERS,
    params: [
      { in: 'path', name: 'id', type: 'UUID', required: true, desc: 'Project UUID owned by the connected developer' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": {
    "id": "0193c4a2-7b10-7d8e-9a12-4084d8d25ed7",
    "name": "production",
    "created_at": "2026-12-03T05:30:00Z",
    "api_key": "corten_new_key_shown_once..."
  }
}`,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
      { status: 404, code: 'not_found', message: 'project not found', when: 'Unknown project ID or owned by another developer' },
    ],
  },
  {
    method: 'DELETE',
    path: '/console/projects/{id}',
    auth: 'Bearer <console_jwt>',
    bodySummary: 'Path: id',
    status: '204 / 404',
    desc: 'Delete a project and cascade-erase all its users, documents, files, conversations and rules (ON DELETE CASCADE).',
    headers: CONSOLE_HEADERS,
    params: [
      { in: 'path', name: 'id', type: 'UUID', required: true, desc: 'Project UUID to delete' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
      { status: 404, code: 'not_found', message: 'project not found', when: 'Unknown project ID or owned by another developer' },
    ],
  },
  {
    method: 'GET',
    path: '/console/profile',
    auth: 'Bearer <console_jwt>',
    bodySummary: '—',
    status: '200',
    desc: 'Fetch the authenticated developer profile (full_name, company, country, city, phone, avatar_url, bio, website, timezone).',
    headers: CONSOLE_HEADERS,
    params: [],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": {
    "full_name": "Alice Martin",
    "company": "Acme Corp",
    "country": "FR",
    "city": "Paris",
    "phone": null,
    "avatar_url": null,
    "bio": "Backend engineer",
    "website": "https://acme.dev",
    "timezone": "Europe/Paris",
    "updated_at": "2026-12-03T05:35:00Z"
  }
}`,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
    ],
  },
  {
    method: 'PUT',
    path: '/console/profile',
    auth: 'Bearer <console_jwt>',
    bodySummary: '{ full_name?, company?, city?, ... }',
    status: '200',
    desc: 'Upsert developer profile fields in profil_developers.',
    headers: CONSOLE_JSON_HEADERS,
    params: [],
    bodyFields: [
      { name: 'full_name', type: 'string', required: false, desc: 'Developer full name' },
      { name: 'company', type: 'string', required: false, desc: 'Organization or company name' },
      { name: 'country', type: 'string', required: false, desc: 'Country code or name' },
      { name: 'city', type: 'string', required: false, desc: 'City of residence' },
      { name: 'phone', type: 'string', required: false, desc: 'Contact phone number' },
      { name: 'avatar_url', type: 'string', required: false, desc: 'Profile avatar URL' },
      { name: 'bio', type: 'string', required: false, desc: 'Short bio' },
      { name: 'website', type: 'string', required: false, desc: 'Personal or company website URL' },
      { name: 'timezone', type: 'string', required: false, desc: 'IANA timezone (e.g. Europe/Paris)' },
    ],
    bodyJson: `{
  "full_name": "Alice Martin",
  "company": "Acme Corp",
  "country": "FR",
  "city": "Paris",
  "timezone": "Europe/Paris"
}`,
    responseStatus: '200 OK',
    responseJson: `{
  "data": {
    "full_name": "Alice Martin",
    "company": "Acme Corp",
    "country": "FR",
    "city": "Paris",
    "timezone": "Europe/Paris",
    "updated_at": "2026-12-03T05:36:00Z"
  }
}`,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
    ],
  },
  {
    method: 'GET',
    path: '/console/projects/{id}/usage',
    auth: 'Bearer <console_jwt> (Cloud only)',
    bodySummary: 'Path: id · 404 in self-hosted',
    status: '200 / 404',
    desc: 'Return latest consolidated usage counters (requests, documents, storage_bytes, pushes, users, ws_peak). Not compiled in Community self-hosted binary (404).',
    headers: CONSOLE_HEADERS,
    params: [
      { in: 'path', name: 'id', type: 'UUID', required: true, desc: 'Project UUID owned by the authenticated developer' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": {
    "project_id": "0193c4a2-7b10-7d8e-9a12-4084d8d25ed7",
    "period": "2026-12-03",
    "requests": 1420,
    "documents": 85,
    "storage_bytes": 4194304,
    "pushes": 12,
    "users": 34,
    "ws_peak": 18
  }
}`,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid Console JWT' },
      { status: 404, code: 'not_found', message: 'usage not found / route absent in self-hosted', when: 'No consolidated row yet, project owned by another dev, or running Community self-hosted binary' },
    ],
  },
]
