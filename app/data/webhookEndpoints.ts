import type { EndpointDoc } from '~/components/EndpointDetailModal.vue'

const CONSOLE_QUERY_HEADERS = [
  { name: 'Authorization', value: 'Bearer <console_jwt>', required: true },
]

const CONSOLE_JSON_HEADERS = [
  { name: 'Authorization', value: 'Bearer <console_jwt>', required: true },
  { name: 'Content-Type', value: 'application/json', required: true },
]

export const webhookEndpoints: EndpointDoc[] = [
  {
    method: 'GET',
    path: '/console/webhooks?project={id}',
    auth: 'Bearer <console_jwt>',
    bodySummary: '—',
    status: '200',
    desc: 'List every webhook endpoint of the project (url, events filter, active flag), newest first.',
    headers: CONSOLE_QUERY_HEADERS,
    params: [{ name: 'project', type: 'UUID', required: true, desc: 'Project id (must be owned by the authenticated developer)' }],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": [
    {
      "id": "01a25d30-9709-734b-9ca1-8ad64842d440",
      "url": "https://chez-moi.com/hooks/corten",
      "events": ["orders:*", "notes:created"],
      "active": true,
      "created_at": "2026-12-09T23:43:15Z"
    }
  ]
}`,
    errors: [
      { status: 400, code: 'bad_request', message: 'missing `project` parameter', when: 'No project query parameter' },
      { status: 403, code: 'forbidden', message: 'forbidden', when: 'Project not owned by this developer' },
      { status: 401, code: 'unauthorized', message: 'invalid console token', when: 'Missing/expired console JWT' },
    ],
  },
  {
    method: 'POST',
    path: '/console/webhooks?project={id}',
    auth: 'Bearer <console_jwt>',
    bodySummary: '{ url, events[] }',
    status: '201',
    desc: 'Create a webhook endpoint. The 256-bit HMAC secret is returned ONCE in the response (stored AES-256-GCM encrypted, project key). SSRF guard: private/internal hosts rejected, https required for public URLs.',
    headers: CONSOLE_JSON_HEADERS,
    params: [{ name: 'project', type: 'UUID', required: true, desc: 'Project id' }],
    bodyFields: [
      { name: 'url', type: 'string', required: true, desc: 'Public https receiver URL (http only for 127.0.0.1/localhost in dev)' },
      { name: 'events', type: 'string[]', required: true, desc: 'Event filter: "collection:event", "collection:*" or "*" for everything' },
    ],
    bodyJson: `{
  "url": "https://chez-moi.com/hooks/corten",
  "events": ["orders:*", "notes:created"]
}`,
    responseStatus: '201 Created',
    responseJson: `{
  "data": {
    "id": "01a25d30-9709-734b-9ca1-8ad64842d440",
    "secret": "ee874bdd5809a92a144ea7b7204d4aa81d97834779151c69017850a69cdd06ed"
  }
}`,
    errors: [
      { status: 400, code: 'bad_request', message: 'private/internal hosts are not allowed', when: 'SSRF guard: 10/8, 172.16/12, 192.168/16, 169.254/16, *.internal, *.local, IPv6 ULA' },
      { status: 400, code: 'bad_request', message: 'url must be https (public)', when: 'http scheme toward a public host' },
      { status: 400, code: 'bad_request', message: 'events required', when: 'Empty events array' },
      { status: 403, code: 'forbidden', message: 'forbidden', when: 'Project not owned by this developer' },
    ],
  },
  {
    method: 'DELETE',
    path: '/console/webhooks/{id}?project={id}',
    auth: 'Bearer <console_jwt>',
    bodySummary: '—',
    status: '204',
    desc: 'Delete a webhook endpoint. Pending deliveries are cancelled (marked failed, "endpoint disabled").',
    headers: CONSOLE_QUERY_HEADERS,
    params: [
      { name: 'id', type: 'UUID', required: true, desc: 'Webhook endpoint id (path)' },
      { name: 'project', type: 'UUID', required: true, desc: 'Project id' },
    ],
    bodyJson: null,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 404, code: 'not_found', message: 'webhook endpoint not found', when: 'Unknown id or not owned by this project' },
      { status: 403, code: 'forbidden', message: 'forbidden', when: 'Project not owned by this developer' },
    ],
  },
  {
    method: 'GET',
    path: '/console/webhooks/{id}/deliveries?project={id}',
    auth: 'Bearer <console_jwt>',
    bodySummary: '—',
    status: '200',
    desc: 'Last 30 deliveries for the endpoint: status (pending/delivered/failed), attempts, last HTTP status code, last error, timestamps. Finished deliveries are purged after 7 days.',
    headers: CONSOLE_QUERY_HEADERS,
    params: [
      { name: 'id', type: 'UUID', required: true, desc: 'Webhook endpoint id (path)' },
      { name: 'project', type: 'UUID', required: true, desc: 'Project id' },
    ],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": [
    {
      "id": "01a25d30-b6a8-74fa-b308-279ac0f143cb",
      "event": "notes:created",
      "status": "delivered",
      "attempts": 1,
      "last_status_code": 200,
      "last_error": null,
      "created_at": "2026-12-09T23:43:23Z",
      "delivered_at": "2026-12-09T23:43:24Z"
    }
  ]
}`,
    errors: [
      { status: 404, code: 'not_found', message: 'webhook endpoint not found', when: 'Unknown id or not owned by this project' },
      { status: 403, code: 'forbidden', message: 'forbidden', when: 'Project not owned by this developer' },
    ],
  },
  {
    method: 'POST',
    path: '/console/webhooks/{id}/rotate?project={id}',
    auth: 'Bearer <console_jwt>',
    bodySummary: '—',
    status: '200',
    desc: 'Rotate the HMAC secret. The new secret is returned ONCE; the old one is invalidated immediately (in-flight retries will fail signature verification). Recorded in the append-only audit log.',
    headers: CONSOLE_QUERY_HEADERS,
    params: [
      { name: 'id', type: 'UUID', required: true, desc: 'Webhook endpoint id (path)' },
      { name: 'project', type: 'UUID', required: true, desc: 'Project id' },
    ],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": {
    "id": "01a25d30-9709-734b-9ca1-8ad64842d440",
    "secret": "<64 hex chars — new secret>"
  }
}`,
    errors: [
      { status: 404, code: 'not_found', message: 'webhook endpoint not found', when: 'Unknown id or not owned by this project' },
      { status: 403, code: 'forbidden', message: 'forbidden', when: 'Project not owned by this developer' },
    ],
  },
]
