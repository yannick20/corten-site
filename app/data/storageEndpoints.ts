import type { EndpointDoc } from '~/components/EndpointDetailModal.vue'

export const storageEndpoints: EndpointDoc[] = [
  {
    method: 'POST',
    path: '/v1/storage/upload',
    auth: 'Bearer <jwt | api_key>',
    bodySummary: 'multipart/form-data: file (max 50 MB)',
    status: '201',
    desc: 'Encrypt uploaded bytes with project-derived AES-256-GCM key (HKDF) unless the optional multipart field `encrypt=false` is set (raw asset, implicit is_public), store in MinIO/S3 via SigV4, save metadata in PostgreSQL and return a 1-hour HMAC signed URL.',
    headers: [
      { name: 'Authorization', value: 'Bearer <user_jwt | corten_api_key>', required: true },
      { name: 'Content-Type', value: 'multipart/form-data; boundary=...', required: true },
    ],
    params: [],
    bodyFields: [
      { name: 'file', type: 'binary (multipart)', required: true, desc: 'File bytes (max 50 MB in V1); filename and Content-Type are preserved in metadata' },
      { name: 'encrypt', type: 'boolean (multipart)', required: false, desc: 'Defaults to true: seal bytes with the per-project AES-256-GCM key (.enc blob, server-blind). encrypt=false stores a raw asset, implicitly public and eligible for /transform' },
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
    method: 'GET',
    path: '/v1/storage/files/{id}/transform',
    auth: '?token=<hmac> OR Bearer <jwt | api_key>',
    bodySummary: 'Path: id · Query: token? · w? · h? · fit? · format?',
    status: '200 / 400 / 404',
    desc: 'Server-side image transform for UNENCRYPTED assets only: decode, resize (Lanczos3), re-encode (webp/jpeg/png) and cache the immutable variant in the bucket under {s3_key}.t/… Same access guard as the download endpoint.',
    headers: [
      { name: 'Authorization', value: 'Bearer <user_jwt | corten_api_key> (optional if valid ?token= provided)', required: false },
    ],
    params: [
      { in: 'path', name: 'id', type: 'UUID', required: true, desc: 'File UUID of an unencrypted (encrypt=false) image asset' },
      { in: 'query', name: 'token', type: 'string', required: false, desc: 'Same 1-hour HMAC-SHA256 signed token as the download endpoint' },
      { in: 'query', name: 'w', type: 'integer', required: false, desc: 'Target width in pixels (h may be omitted to preserve aspect ratio)' },
      { in: 'query', name: 'h', type: 'integer', required: false, desc: 'Target height in pixels' },
      { in: 'query', name: 'fit', type: '"cover" | "contain"', required: false, desc: 'cover: fills the target box and center-crops; contain: fits inside and letterboxes' },
      { in: 'query', name: 'format', type: '"webp" | "jpeg" | "png"', required: false, desc: 'Output re-encoding format' },
    ],
    bodyFields: [],
    bodyJson: null,
    responseStatus: '200 OK',
    responseJson: `// Transformed image bytes (cached variant, immutable)
Content-Type: image/webp

<resized & re-encoded binary payload>`,
    errors: [
      { status: 400, code: 'bad_request', message: 'transformations unavailable on encrypted files', when: 'The file was uploaded with encrypt=true (server-blind .enc blob) — upload raw assets with encrypt=false to enable transforms' },
      { status: 400, code: 'bad_request', message: 'invalid transform parameters', when: 'Invalid w/h/fit/format query values, or the asset is not an image' },
      { status: 401, code: 'unauthorized', message: 'invalid credentials', when: 'Invalid/expired/forged HMAC token and no Authorization header' },
      { status: 404, code: 'not_found', message: 'file not found', when: 'Unknown file ID or Bearer belongs to another project (never reveals existence)' },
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
