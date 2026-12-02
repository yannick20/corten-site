<script setup lang="ts">
useHead({ title: 'Docs — Storage — Corten' })
definePageMeta({ layout: 'docs' })

const BASE = 'http://localhost:8080'

const upload = `curl -X POST ${BASE}/v1/storage/upload \\
  -H 'Authorization: Bearer <JWT ou api_key>' \\
  -F 'file=@photo.jpg'
# 201 -> { "data": {
#   "file_id": "0193...",
#   "name": "photo.jpg",
#   "size_bytes": 84213,
#   "signed_url": "/v1/storage/files/0193...?token=<HMAC>"
# }}
# URL signée valable 1 h (renouvelable en re-générant un token).`

const download = `# 1. Via l'URL signée (pas d'auth nécessaire, HMAC vérifié)
curl "${BASE}/v1/storage/files/<file_id>?token=<hmac>" --output photo.jpg

# 2. Ou via auth standard du projet propriétaire (JWT/api_key)
curl "${BASE}/v1/storage/files/<file_id>" -H 'Authorization: Bearer <JWT>'

# Isolation : un token HMAC forgé avec la clé d'un AUTRE projet est
# rejeté (401) ; un accès cross-projet répond 404.
# Suppression : DELETE /v1/storage/files/<id> (S3 + base)`

const selfhost = `# MinIO en local : .env
CORTEN_S3_ENDPOINT=http://localhost:9002
CORTEN_S3_BUCKET=corten
CORTEN_S3_ACCESS_KEY=corten
CORTEN_S3_SECRET_KEY=corten-secret

# Le bucket est créé automatiquement au démarrage du serveur.
# Sans CORTEN_S3_*, l'upload reste en mode metadata-only (dev).
# L'édition cloud : quota storage dépassé -> 402 (uploads refusés,
# lectures jamais bloquées).`
const sdkStorage = `import { init } from '@corten/sdk'

const corten = init({ url: 'http://localhost:8080', apiKey: 'corten_...' })

// Upload (accepte File, Blob ou Uint8Array)
const uploaded = await corten.storage.upload(fileInput.files[0])
const publicHref = corten.storage.resolveSignedUrl(uploaded.signed_url)

// Téléchargement déchiffré (Bearer ou token HMAC)
const bytes = await corten.storage.download(uploaded.file_id)

// Suppression (S3 + base)
await corten.storage.delete(uploaded.file_id)`

</script>

<template>
  <DocsShell title="Storage — Fichiers chiffrés" crumb="Storage" eyebrow="STORAGE · CHIFFRÉ"
    desc="Fichiers chiffrés AES-256-GCM avant de quitter le serveur, servis via URLs signées HMAC depuis MinIO/S3."
    badge="AES-256-GCM · S3/MinIO">
    <DocsSection title="Avec @corten/sdk" eyebrow="TYPESCRIPT / JAVASCRIPT" badge="File · Blob · Uint8Array">
      <DocsCode file="storage.ts" :code="sdkStorage" tag="@corten/sdk" />
    </DocsSection>

    <p class="font-body-md text-body-md mb-space-lg text-on-surface-variant">
      Les fichiers sont chiffrés <strong class="text-text-primary">avant</strong> de quitter le serveur
      (AES-256-GCM, clé dérivée par projet via HKDF — ADR #4) : MinIO ne voit jamais de clair.
      Métadonnées en base, octets dans tout backend S3-compatible.
    </p>

    <DocsSection title="Upload">
    <p class="font-body-md text-body-md mb-space-sm text-on-surface-variant">
      Multipart <code class="font-code-inline">form-data</code>, champ <code class="font-code-inline">file</code>.
      La réponse contient immédiatement une URL signée.
    </p>
    <DocsCode file="upload.sh" :code="upload" />

    
  </DocsSection>
<DocsSection title="Download &amp; suppression">
    <DocsCode file="download.sh" :code="download" />

    
  </DocsSection>
<DocsSection title="Self-hosting">
    <DocsCode file="selfhost.env" :code="selfhost" />
  </DocsSection>

  </DocsShell>
</template>
