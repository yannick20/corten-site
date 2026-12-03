import type { EndpointDoc } from '~/components/EndpointDetailModal.vue'

export const storageEndpoints: EndpointDoc[] = [
  {
    method: 'POST',
    path: '/v1/storage/upload',
    auth: 'Bearer <jwt | api_key>',
    bodySummary: 'multipart/form-data: file (max 50 MB)',
    status: '201',
    desc: 'Encrypt uploaded bytes with project-derived AES-256-GCM key (HKDF), store ciphertext in MinIO/S3 via SigV4, save metadata in PostgreSQL and return a 1-hour HMAC signed URL.',
    headers: [
      { name: 'Authorization', value: 'Bearer <user_jwt | corten_api_key>', required: true },
      { name: 'Content-Type', value: 'multipart/form-data; boundary=...', required: true },
    ],
    params: [],
    bodyFields: [
      { name: 'file', type: 'binary (multipart)', required: true, desc: 'File bytes (max 50 MB in V1); filename and Content-Type are preserved in metadata' },
    ],
    bodyJson: `// multipart/form-data
Content-Disposition: form-data; name="file"; filename="avatar.png"
Content-Type: image/png

<binary file bytes>`,
    responseStatus: '201 Created',
    responseJson: `{
  "data": {
    "file_id": "0193c701-55aa-7bb2-8cc3-990011223344",
    "name": "avatar.png",
    "size_bytes": 84213,
    "signed_url": "/v1/storage/files/0193c701-55aa-7bb2-8cc3-990011223344?token=1764770400.9f8a2c..."
  }
}`,
    errors: [
      { status: 400, code: 'bad_request', message: 'missing file field / multipart error', when: 'No `file` part in multipart payload' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials / invalid api key', when: 'Missing or invalid Bearer token' },
      { status: 402, code: 'payment_required', message: 'payment required: storage quota exceeded', when: 'Total project storage exceeds active plan max_storage_bytes (reads stay allowed)' },
      { status: 429, code: 'too_many_requests', message: 'quota exceeded', when: 'Project API request quota exceeded (Cloud edition)' },
    ],
  },
  {
    method: 'GET',
    path: '/v1/storage/files/{id}',
    auth: '?token=<hmac> OR Bearer <jwt | api_key>',
    bodySummary: 'Path: id · Query: token?',
    status: '200 / 404',
    desc: 'Fetch ciphertext from MinIO/S3, decrypt with project AES-256-GCM key and stream plaintext bytes with original Content-Type & Content-Disposition.',
    headers: [
      { name: 'Authorization', value: 'Bearer <user_jwt | corten_api_key> (optional if valid ?token= provided)', required: false },
    ],
    params: [
      { in: 'path', name: 'id', type: 'UUID', required: true, desc: 'File UUID returned by POST /v1/storage/upload' },
      { in: 'query', name: 'token', type: 'string', required: false, desc: '1-hour HMAC-SHA256 signed token (`exp.sig`) derived from the owning project key' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `// Raw decrypted file bytes
Content-Type: image/png
Content-Disposition: attachment; filename="avatar.png"

<decrypted binary payload>`,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Invalid/expired/forged HMAC token and no Authorization header' },
      { status: 404, code: 'not_found', message: 'file not found', when: 'Unknown file ID or Bearer belongs to another project (never reveals existence)' },
      { status: 500, code: 'internal_server_error', message: 'internal error', when: 'S3/MinIO backend not configured (CORTEN_S3_* absent in metadata-only dev mode)' },
    ],
  },
  {
    method: 'DELETE',
    path: '/v1/storage/files/{id}',
    auth: 'Bearer <jwt | api_key>',
    bodySummary: 'Path: id',
    status: '204 / 404',
    desc: 'Delete file metadata from PostgreSQL (scoped by project_id) and remove the encrypted object from MinIO/S3.',
    headers: [
      { name: 'Authorization', value: 'Bearer <user_jwt | corten_api_key>', required: true },
    ],
    params: [
      { in: 'path', name: 'id', type: 'UUID', required: true, desc: 'File UUID to delete' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '204 No Content',
    responseJson: null,
    errors: [
      { status: 401, code: 'unauthorized', message: 'invalid credentials / invalid api key', when: 'Missing or invalid Bearer token' },
      { status: 404, code: 'not_found', message: 'file not found', when: 'Unknown file ID or file owned by another project' },
    ],
  },
]
