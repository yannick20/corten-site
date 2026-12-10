import type { EndpointDoc } from '~/components/EndpointDetailModal.vue'

const USER_JWT_HEADERS = [
  { name: 'Authorization', value: 'Bearer <user_jwt>', required: true },
]

const CONSOLE_QUERY_HEADERS = [
  { name: 'Authorization', value: 'Bearer <console_jwt>', required: true },
]

const CONSOLE_JSON_HEADERS = [
  { name: 'Authorization', value: 'Bearer <console_jwt>', required: true },
  { name: 'Content-Type', value: 'application/json', required: true },
]

export const inappEndpoints: EndpointDoc[] = [
  {
    method: 'GET',
    path: '/v1/inapp',
    auth: 'Bearer <user_jwt>',
    bodySummary: '—',
    status: '200',
    desc: 'Targeted visible campaigns for this end-user (active, audience match, frequency cap respected). Records an impression per returned campaign.',
    headers: USER_JWT_HEADERS,
    params: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": [
    {
      "id": "01a2…",
      "name": "Welcome",
      "trigger": { "type": "app_open" },
      "content": {
        "title": "Welcome 🎉",
        "body": "Create your first document",
        "cta_label": "Get started",
        "layout": "card"
      }
    }
  ]
}`,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid user JWT' },
      { status: 500, code: 'internal_server_error', message: 'db: …', when: 'Shard unavailable' },
    ],
  },
  {
    method: 'POST',
    path: '/v1/inapp/track',
    auth: 'Bearer <user_jwt>',
    bodySummary: '{ campaign_id }',
    status: '204',
    desc: 'Mark a click on a campaign for the authenticated user (impression must exist). Feeds the console click stats.',
    headers: USER_JWT_HEADERS,
    params: [],
    bodyFields: [
      { name: 'campaign_id', type: 'UUID', required: true, desc: 'Campaign returned by GET /v1/inapp' },
    ],
    bodyJson: `{
  "campaign_id": "01a25f9a-9be6-72bc-bec5-84bbf76790f0"
}`,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Missing or invalid user JWT' },
      { status: 404, code: 'not_found', message: 'impression not found', when: 'No impression recorded for this (campaign, user)' },
    ],
  },
  {
    method: 'GET',
    path: '/console/inapp?project={id}',
    auth: 'Bearer <console_jwt>',
    bodySummary: '—',
    status: '200',
    desc: 'List campaigns of the project with aggregated unique impression/click stats, newest first.',
    headers: CONSOLE_QUERY_HEADERS,
    params: [{ name: 'project', type: 'UUID', required: true, desc: 'Project id (must be owned by the authenticated developer)' }],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `{
  "data": [
    {
      "id": "01a25f9a-…",
      "name": "Welcome",
      "trigger": { "type": "app_open" },
      "audience": { "all": true },
      "content": { "title": "…", "body": "…", "layout": "card" },
      "frequency_cap": 1,
      "active": true,
      "created_at": "…",
      "impressions": 1,
      "clicks": 1
    }
  ]
}`,
    errors: [
      { status: 400, code: 'bad_request', message: 'missing `project` parameter', when: 'No project query parameter' },
      { status: 403, code: 'forbidden', message: 'forbidden', when: 'Project not owned by this developer' },
    ],
  },
  {
    method: 'POST',
    path: '/console/inapp?project={id}',
    auth: 'Bearer <console_jwt>',
    bodySummary: '{ name, trigger, audience, content, frequency_cap? }',
    status: '201',
    desc: 'Create a campaign. trigger: {"type":"app_open"} or {"type":"event","collection":"orders","op":"created"}. audience: {"all":true} or {"user_ids":[…]}. content requires title and body. Recorded in the append-only audit log.',
    headers: CONSOLE_JSON_HEADERS,
    params: [{ name: 'project', type: 'UUID', required: true, desc: 'Project id' }],
    bodyFields: [
      { name: 'name', type: 'string', required: true, desc: 'Campaign name (console display)' },
      { name: 'trigger', type: 'object', required: true, desc: '{"type":"app_open"} or {"type":"event","collection":"…","op":"created|updated|deleted|*"}' },
      { name: 'audience', type: 'object', required: true, desc: '{"all":true} or {"user_ids":["…"]}' },
      { name: 'content', type: 'object', required: true, desc: '{"title","body","cta_label?","cta_url?","layout":"card|banner|modal"}' },
      { name: 'frequency_cap', type: 'int', required: false, desc: 'Max impressions PER user (default 1, 0 = unlimited)' },
    ],
    bodyJson: `{
  "name": "Welcome",
  "trigger": { "type": "app_open" },
  "audience": { "all": true },
  "content": {
    "title": "Welcome 🎉",
    "body": "Create your first document",
    "cta_label": "Get started",
    "layout": "card"
  },
  "frequency_cap": 1
}`,
    responseStatus: '201 Created',
    responseJson: `{
  "data": { "id": "01a2…", "name": "Welcome", … "impressions": 0, "clicks": 0 }
}`,
    errors: [
      { status: 400, code: 'bad_request', message: 'trigger.type must be app_open or event', when: 'Unknown trigger type' },
      { status: 400, code: 'bad_request', message: 'event trigger requires collection', when: 'Event trigger without collection' },
      { status: 400, code: 'bad_request', message: 'content requires title and body', when: 'Incomplete content' },
      { status: 403, code: 'forbidden', message: 'forbidden', when: 'Project not owned by this developer' },
    ],
  },
  {
    method: 'DELETE',
    path: '/console/inapp/{id}?project={id}',
    auth: 'Bearer <console_jwt>',
    bodySummary: '—',
    status: '204',
    desc: 'Delete a campaign (impressions cascade).',
    headers: CONSOLE_QUERY_HEADERS,
    params: [
      { name: 'id', type: 'UUID', required: true, desc: 'Campaign id (path)' },
      { name: 'project', type: 'UUID', required: true, desc: 'Project id' },
    ],
    bodyJson: null,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 404, code: 'not_found', message: 'campaign not found', when: 'Unknown id or not owned by this project' },
      { status: 403, code: 'forbidden', message: 'forbidden', when: 'Project not owned by this developer' },
    ],
  },
  {
    method: 'POST',
    path: '/console/inapp/{id}/toggle?project={id}',
    auth: 'Bearer <console_jwt>',
    bodySummary: '{ active }',
    status: '204',
    desc: 'Pause (active=false) or resume (active=true) a campaign without deleting it.',
    headers: CONSOLE_JSON_HEADERS,
    params: [
      { name: 'id', type: 'UUID', required: true, desc: 'Campaign id (path)' },
      { name: 'project', type: 'UUID', required: true, desc: 'Project id' },
    ],
    bodyFields: [
      { name: 'active', type: 'boolean', required: true, desc: 'true = resume, false = pause' },
    ],
    bodyJson: `{
  "active": false
}`,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 404, code: 'not_found', message: 'campaign not found', when: 'Unknown id or not owned by this project' },
      { status: 403, code: 'forbidden', message: 'forbidden', when: 'Project not owned by this developer' },
    ],
  },
]
