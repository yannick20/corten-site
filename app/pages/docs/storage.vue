<script setup lang="ts">
import type { EndpointDoc } from '~/components/EndpointDetailModal.vue'
import { storageEndpoints } from '~/data/storageEndpoints'

useHead({ title: 'Docs — Storage & Signed URLs — Corten' })
definePageMeta({ layout: 'docs' })

const { l } = useI18n()

const toc = computed(() => [
  { label: l('Overview', 'Aperçu'), anchor: '#overview' },
  { label: l('01 · Upload & Signed URLs', '01 · Upload & URLs signées'), anchor: '#presigned-urls' },
  { label: l('02 · Encryption & Dataflow', '02 · Chiffrement & flux de données'), anchor: '#architecture' },
  { label: l('02b · Encryption Modes & Image Transforms', '02b · Modes de chiffrement & transformations d’images'), anchor: '#encryption-transform' },
  { label: l('03 · Storage Simulator', '03 · Simulateur de stockage'), anchor: '#interactive-simulator' },
  { label: l('04 · Storage Endpoints', '04 · Endpoints de stockage'), anchor: '#endpoints' },
  { label: l('05 · Comparison Matrix', '05 · Matrice comparative'), anchor: '#matrix-comparison' },
  { label: l('06 · Next Steps', '06 · Pour aller plus loin'), anchor: '#next-steps' },
])

// Quick install copy
const quickCopied = ref(false)
async function copyQuickInstall() {
  await navigator.clipboard.writeText('npm install @corten/sdk')
  quickCopied.value = true
  setTimeout(() => (quickCopied.value = false), 1500)
}

// Section 01: Multi-SDK Code Tabs (TS, Python, Flutter, cURL/Env — real SDKs)
type LangTab = 'ts' | 'py' | 'dart' | 'cli'
const activeTab = ref<LangTab>('ts')
const codeCopied = ref(false)

const codeSnippets: Record<LangTab, { label: string; code: string }> = {
  ts: {
    label: 'TypeScript (@corten/sdk)',
    code: `import { init } from '@corten/sdk';

const corten = init({
  url: 'http://localhost:8080',
  apiKey: process.env.CORTEN_API_KEY,
});

// 1. Upload File, Blob or Uint8Array (encrypted AES-256-GCM before hitting MinIO/S3)
const uploaded = await corten.storage.upload(fileInput.files[0]);
console.log(uploaded.file_id, uploaded.size_bytes);

// 2. Build absolute 1-hour HMAC signed URL (no Bearer header required to read)
const downloadHref = corten.storage.resolveSignedUrl(uploaded.signed_url);

// 3. Download decrypted bytes directly via JWT/apiKey or signed token
const buffer = await corten.storage.download(uploaded.file_id);

// 4. Delete from PostgreSQL metadata + S3/MinIO object
await corten.storage.delete(uploaded.file_id);`,
  },
  py: {
    label: 'Python (corten-sdk)',
    code: `import os
from urllib.parse import parse_qs, urlparse
from corten import init

async with init(
    url="http://localhost:8080",
    api_key=os.environ["CORTEN_API_KEY"],
) as corten:
    # 1. Multipart upload (sealed per-project with AES-256-GCM)
    uploaded = await corten.storage.upload(
        b"Encrypted report payload",
        filename="report.txt",
        mime_type="text/plain",
    )

    # 2. Download decrypted bytes via Bearer or signed HMAC token
    raw = await corten.storage.download(uploaded.file_id)

    signed = corten.storage.resolve_signed_url(uploaded.signed_url)
    token = parse_qs(urlparse(signed).query)["token"][0]
    via_token = await corten.storage.download(uploaded.file_id, signed_token=token)

    # 3. Delete object + DB row
    await corten.storage.delete(uploaded.file_id)`,
  },
  dart: {
    label: 'Flutter (corten_sdk_flutter)',
    code: `import 'dart:convert';
import 'dart:typed_data';
import 'package:corten_sdk_flutter/corten_sdk_flutter.dart';

final corten = Corten.init(
  url: 'http://localhost:8080',
  apiKey: const String.fromEnvironment('CORTEN_API_KEY'),
);

// 1. Upload bytes (encrypted server-side before MinIO/S3 write)
final bytes = Uint8List.fromList(utf8.encode('Hello from Flutter'));
final uploaded = await corten.storage.upload(
  bytes,
  filename: 'hello.txt',
  mimeType: 'text/plain',
);

// 2. Resolve signed URL (e.g. for Image.network) or download decrypted bytes
final uri = corten.storage.resolveSignedUrl(uploaded.signedUrl);
final plain = await corten.storage.download(uploaded.fileId);

// 3. Delete file
await corten.storage.delete(uploaded.fileId);`,
  },
  cli: {
    label: 'cURL / S3 Config',
    code: `# 1. Upload a file (multipart/form-data, field name: file)
curl -X POST "$CORTEN_URL/v1/storage/upload" \\
  -H "Authorization: Bearer $USER_JWT" \\
  -F "file=@avatar.png"
# -> 201 Created { "data": { "file_id", "name", "size_bytes", "signed_url" } }

# 2. Download via 1-hour HMAC signed URL (no Authorization header needed)
curl "$CORTEN_URL/v1/storage/files/$FILE_ID?token=$HMAC_TOKEN" --output avatar.png

# 3. Delete file (S3 object + PostgreSQL metadata)
curl -X DELETE "$CORTEN_URL/v1/storage/files/$FILE_ID" \\
  -H "Authorization: Bearer $USER_JWT"

# Self-hosted .env (bucket auto-created on boot; omit for metadata-only dev mode)
CORTEN_S3_ENDPOINT=http://localhost:9002
CORTEN_S3_BUCKET=corten
CORTEN_S3_ACCESS_KEY=corten
CORTEN_S3_SECRET_KEY=corten-secret`,
  },
}

async function copyActiveCode() {
  await navigator.clipboard.writeText(codeSnippets[activeTab.value].code)
  codeCopied.value = true
  setTimeout(() => (codeCopied.value = false), 1600)
}

// Section 03: Interactive Storage & Signed URL Diagnostic Console
type BackendKey = 'minio' | 's3' | 'r2'
const selectedBackend = ref<BackendKey>('minio')
const backendInfo: Record<BackendKey, { name: string; endpoint: string; bucket: string }> = {
  minio: { name: 'MinIO Local (Docker)', endpoint: 'http://localhost:9002', bucket: 'corten' },
  s3: { name: 'AWS S3 (eu-west-3)', endpoint: 'https://s3.eu-west-3.amazonaws.com', bucket: 'corten-prod' },
  r2: { name: 'Cloudflare R2', endpoint: 'https://<acct>.r2.cloudflarestorage.com', bucket: 'corten-blobs' },
}

interface SimLog {
  id: number
  time: string
  action: string
  detail: string
  tag: string
}

const simStatus = ref<'SEALED' | 'VERIFIED' | 'DELETED'>('SEALED')
const simS3Key = ref('0193c4a2…/0193c701…/avatar.png.enc')
const simToken = ref('1764770400.9f8a2c11…')
const uploading = ref(false)
const logId = ref(3)
const simLogs = ref<SimLog[]>([
  { id: 1, time: '12:00:01', action: 'BOOT_S3', detail: 'ensure_bucket("corten") ready via custom SigV4 client', tag: '200 OK' },
  { id: 2, time: '12:00:02', action: 'HKDF_KEY', detail: 'Derived 256-bit project key from CORTEN_ENCRYPTION_MASTER_KEY', tag: 'AES-256' },
  { id: 3, time: '12:00:03', action: 'HMAC_SIGN', detail: 'Issued 3600s signed URL token bound to file_id + project key', tag: '1h TTL' },
])

function addSimLog(action: string, detail: string, tag: string) {
  logId.value += 1
  const time = new Date().toISOString().substring(11, 19)
  simLogs.value.push({ id: logId.value, time, action, detail, tag })
  if (simLogs.value.length > 20) simLogs.value.shift()
}

function onBackendChange() {
  const b = backendInfo[selectedBackend.value]
  addSimLog('S3_BACKEND', `Target switched to ${b.name} (${b.endpoint}/${b.bucket})`, 'SigV4')
}

function simUpload() {
  if (uploading.value) return
  uploading.value = true
  const hex = Math.random().toString(16).slice(2, 8)
  addSimLog('QUOTA_CHECK', 'Checked project storage usage against plan max_storage_bytes', 'OK')
  setTimeout(() => {
    addSimLog('AES_GCM_SEAL', 'Sealed 84,213 bytes with random 96-bit nonce + AAD "corten-file"', 'CIPHER')
  }, 150)
  setTimeout(() => {
    simS3Key.value = `0193c4a2…/0193c7${hex}/avatar.png.enc`
    simToken.value = `${Math.floor(Date.now() / 1000) + 3600}.${hex}e91b…`
    simStatus.value = 'SEALED'
    addSimLog('S3_SIGV4_PUT', `Stored encrypted object ${simS3Key.value} + row in PostgreSQL`, '201')
    uploading.value = false
  }, 320)
}

function simVerifySignedUrl() {
  simStatus.value = 'VERIFIED'
  addSimLog('HMAC_VERIFY', 'Constant-time subtle comparison matched project key & exp > now()', 'VALID')
  addSimLog('AES_GCM_OPEN', 'Fetched ciphertext from S3, decrypted plaintext bytes to client', '200 OK')
}

function simDeleteFile() {
  simStatus.value = 'DELETED'
  addSimLog('PG_DELETE', 'DELETE FROM files WHERE id = $1 AND project_id = $2 RETURNING s3_key', '1 ROW')
  addSimLog('S3_SIGV4_DEL', `Removed ${simS3Key.value} from ${backendInfo[selectedBackend.value].name}`, '204')
}

function simReset() {
  simStatus.value = 'SEALED'
  simS3Key.value = '0193c4a2…/0193c701…/avatar.png.enc'
  simLogs.value = [
    { id: ++logId.value, time: new Date().toISOString().substring(11, 19), action: 'RESET', detail: 'Diagnostic trace cleared', tag: 'READY' },
  ]
}

// Section 04: Endpoints table + modal
const selectedEndpoint = ref<EndpointDoc | null>(null)

function methodBadgeClass(method: EndpointDoc['method']) {
  if (method === 'GET') return 'bg-surface-container-high text-amber-spark'
  if (method === 'DELETE') return 'bg-error-container/60 text-error'
  if (method === 'PUT') return 'bg-secondary-container/40 text-secondary'
  return 'bg-primary-container/25 text-rust-light'
}

// Feedback
const feedbackGiven = ref(false)
</script>

<template>
  <DocsShell :raw-body="true" :toc="toc" edit-path="app/pages/docs/storage.vue">
    <!-- Breadcrumbs & Meta Bar -->
    <div id="overview" class="flex scroll-mt-24 flex-col gap-space-sm pb-space-lg">
      <nav class="flex flex-wrap items-center gap-space-xs font-label-caps text-label-caps uppercase text-text-muted">
        <NuxtLink to="/docs" class="transition-colors hover:text-on-surface">Docs</NuxtLink>
        <span class="text-steel-accent">/</span>
        <NuxtLink to="/docs/data" class="transition-colors hover:text-on-surface">{{ l('Engine & Architecture', 'Moteur & architecture') }}</NuxtLink>
        <span class="text-steel-accent">/</span>
        <span class="text-amber-spark">{{ l('Storage & S3', 'Stockage & S3') }}</span>
      </nav>

      <!-- Header Status Badges -->
      <div class="flex flex-wrap items-center gap-space-sm pt-space-xs">
        <div class="inline-flex items-center gap-space-xs rounded bg-surface-container-low px-space-sm py-1 text-on-surface">
          <span class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
          <span class="font-label-caps text-label-caps text-text-muted">BACKEND:</span>
          <span class="font-code-inline text-code-inline font-medium text-text-primary">MinIO / S3-Compatible (SigV4)</span>
        </div>
        <div class="inline-flex items-center gap-space-xs rounded bg-surface-container-low px-space-sm py-1 text-on-surface">
          <span class="h-1.5 w-1.5 rounded-full bg-rust-light" />
          <span class="font-label-caps text-label-caps text-text-muted">ENCRYPTION:</span>
          <span class="font-code-inline text-code-inline font-medium text-text-primary">Per-Project AES-256-GCM (HKDF)</span>
        </div>
        <div class="inline-flex items-center gap-space-xs rounded bg-surface-container-low px-space-sm py-1 text-on-surface">
          <span class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
          <span class="font-label-caps text-label-caps text-text-muted">SIGNED URLS:</span>
          <span class="font-code-inline text-code-inline font-medium text-text-primary">HMAC-SHA256 (1h TTL)</span>
        </div>
        <div class="inline-flex items-center gap-space-xs rounded bg-surface-container-low px-space-sm py-1 text-on-surface">
          <span class="h-1.5 w-1.5 rounded-full bg-steel-accent" />
          <span class="font-label-caps text-label-caps text-text-muted">QUOTA:</span>
          <span class="font-code-inline text-code-inline font-medium text-text-primary">{{ l('402 Upload Cap (Reads Safe)', 'Uploads plafonnés 402 (lectures préservées)') }}</span>
        </div>
      </div>
    </div>

    <!-- Hero Header -->
    <section class="flex flex-col gap-space-md pb-space-2xl">
      <div class="inline-flex w-fit items-center gap-space-xs rounded bg-surface-container-high px-space-sm py-1 font-label-caps text-label-caps text-amber-spark">
        <span>▣</span>
        <span>ENCRYPTED OBJECT STORAGE :: S3 / MINIO</span>
      </div>
      <h1 class="max-w-4xl font-headline-lg text-headline-lg tracking-tight text-text-primary">
        {{ l('Storage & Signed URL Policies', 'Politiques de stockage et d’URLs signées') }}
      </h1>
      <p class="max-w-3xl font-body-lg text-body-lg leading-relaxed text-on-surface-variant">
        {{ l('Application-level', 'Chiffrement de fichiers') }} <strong class="text-text-primary">AES-256-GCM</strong> {{ l('file encryption derived per project via HKDF before bytes ever touch MinIO or S3. Serve private files through constant-time 1-hour HMAC signed URLs or authenticated project tokens.', 'au niveau applicatif, dérivé par projet via HKDF avant que le moindre octet n’atteigne MinIO ou S3. Servez vos fichiers privés via des URLs signées HMAC d’une heure vérifiées en temps constant ou des tokens de projet authentifiés.') }}
      </p>

      <!-- Quick action links -->
      <div class="flex flex-wrap items-center gap-space-md pt-space-xs">
        <div class="flex items-center rounded bg-code-surface px-space-md py-2 shadow-sm">
          <span class="mr-space-sm font-label-caps text-label-caps font-semibold text-rust-light">$</span>
          <code class="select-all font-code-inline text-code-inline font-semibold text-text-primary">npm install @corten/sdk</code>
          <button
            type="button"
            class="ml-space-md flex cursor-pointer items-center font-label-caps text-[10px] text-text-muted transition-colors hover:text-amber-spark"
            @click="copyQuickInstall"
          >{{ quickCopied ? l('COPIED', 'COPIÉ') : l('COPY', 'COPIER') }}</button>
        </div>
        <a
          href="#interactive-simulator"
          class="inline-flex items-center gap-space-xs rounded bg-primary-container px-space-md py-2 font-label-md text-label-md text-on-primary-container shadow-[0_0_0_1px_#C0512F,0_8px_24px_-4px_rgba(192,81,47,0.35)] transition-all hover:bg-rust-light hover:text-on-primary"
        >
          <span>▌_</span>
          <span>{{ l('Open Storage Simulator', 'Ouvrir le simulateur de stockage') }}</span>
        </a>
        <a
          href="#endpoints"
          class="inline-flex items-center gap-space-xs rounded bg-surface-container px-space-md py-2 font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container-high"
        >
          <span>⇄</span>
          <span>{{ l('API Endpoints (4)', 'Endpoints API (4)') }}</span>
        </a>
      </div>

      <!-- 3 Stat Cards -->
      <div class="mt-space-md grid grid-cols-1 gap-space-md md:grid-cols-3">
        <div class="group relative flex flex-col overflow-hidden rounded bg-surface-container-low p-space-md transition-all hover:bg-surface-container">
          <div class="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-rust-core/10 blur-xl transition-all group-hover:bg-rust-core/20" />
          <div class="mb-space-xs flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Application Encryption', 'Chiffrement applicatif') }}</span>
            <span class="font-code-inline text-[18px] text-amber-spark">⚿</span>
          </div>
          <div class="font-headline-md text-headline-md font-bold tracking-tight text-text-primary">AES-256-GCM</div>
          <div class="mt-space-xs font-body-sm text-body-sm text-on-surface-variant">
            {{ l('Bytes are sealed with a per-project', 'Les octets sont scellés avec une clé') }} <code class="font-code-inline text-code-inline text-rust-light">HKDF-SHA256</code> {{ l('key and fresh 96-bit nonce — MinIO/S3 never sees plaintext.', 'par projet et un nonce neuf de 96 bits — MinIO/S3 ne voit jamais le texte en clair.') }}
          </div>
        </div>

        <div class="group relative flex flex-col overflow-hidden rounded bg-surface-container-low p-space-md transition-all hover:bg-surface-container">
          <div class="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-amber-spark/10 blur-xl transition-all group-hover:bg-amber-spark/20" />
          <div class="mb-space-xs flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Signed URL Access', 'Accès par URLs signées') }}</span>
            <span class="font-code-inline text-[18px] text-amber-spark">⚡</span>
          </div>
          <div class="font-headline-md text-headline-md font-bold tracking-tight text-text-primary">HMAC-SHA256</div>
          <div class="mt-space-xs font-body-sm text-body-sm text-on-surface-variant">
            {{ l('Every upload returns a 1-hour', 'Chaque upload renvoie un token') }} <code class="font-code-inline text-code-inline text-amber-spark">exp.sig</code> {{ l('token verified in constant time; cross-project forged tokens fail with 401.', 'valable une heure et vérifié en temps constant ; les tokens falsifiés d’un autre projet échouent avec un 401.') }}
          </div>
        </div>

        <div class="group relative flex flex-col overflow-hidden rounded bg-surface-container-low p-space-md transition-all hover:bg-surface-container">
          <div class="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-rust-deep/20 blur-xl transition-all group-hover:bg-rust-deep/30" />
          <div class="mb-space-xs flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Quota & File Limit', 'Quota & limite de fichiers') }}</span>
            <span class="font-code-inline text-[18px] text-amber-spark">🛡</span>
          </div>
          <div class="font-headline-md text-headline-md font-bold tracking-tight text-text-primary">50 MB / File</div>
          <div class="mt-space-xs font-body-sm text-body-sm text-on-surface-variant">
            {{ l('In Cloud plans, exceeding', 'Sur les offres Cloud, dépasser') }} <code class="font-code-inline text-code-inline text-rust-light">max_storage_bytes</code> {{ l('returns 402 on uploads while existing downloads stay available.', 'provoque un 402 sur les uploads tandis que les téléchargements existants restent accessibles.') }}
          </div>
        </div>
      </div>
    </section>

    <div class="my-space-lg h-px w-full bg-surface-container-high" />

    <!-- SECTION 01: Upload & Signed Download -->
    <section id="presigned-urls" class="flex scroll-mt-24 flex-col gap-space-md py-space-md">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-surface-container-high px-space-xs py-0.5 font-mono font-label-caps text-label-caps text-rust-light">01 // INGRESS</span>
        <h2 class="font-headline-md text-headline-md tracking-tight text-text-primary">
          {{ l('Encrypted Upload & Signed URL Download', 'Upload chiffré & téléchargement par URL signée') }}
        </h2>
      </div>
      <p class="max-w-3xl font-body-md text-body-md leading-relaxed text-on-surface-variant">
        {{ l('Upload files as', 'Envoyez vos fichiers en') }} <code class="font-code-inline text-amber-spark">multipart/form-data</code> {{ l('(field', '(champ') }} <code class="font-code-inline text-amber-spark">file</code>{{ l(')', ')') }} {{ l('using any Corten SDK or plain cURL. Corten encrypts the bytes, writes them to MinIO/S3, records metadata in PostgreSQL, and immediately hands back a signed download URL.', 'avec n’importe quel SDK Corten ou un simple cURL. Corten chiffre les octets, les écrit dans MinIO/S3, enregistre les métadonnées dans PostgreSQL et renvoie immédiatement une URL de téléchargement signée.') }}
      </p>

      <div class="mt-space-xs flex flex-col overflow-hidden rounded bg-code-surface shadow-lg">
        <div class="flex flex-wrap items-center justify-between gap-space-xs bg-surface-container-low px-space-md py-2">
          <div class="flex flex-wrap items-center gap-space-xs">
            <button
              v-for="tab in (['ts', 'py', 'dart', 'cli'] as LangTab[])"
              :key="tab"
              type="button"
              class="cursor-pointer rounded px-space-sm py-1 font-label-md text-label-md transition-colors"
              :class="activeTab === tab
                ? 'bg-surface-container-high text-amber-spark shadow-[0_1px_4px_rgba(0,0,0,0.3)]'
                : 'text-text-muted hover:text-on-surface'"
              @click="activeTab = tab"
            >{{ codeSnippets[tab].label }}</button>
          </div>
          <button
            type="button"
            class="flex cursor-pointer items-center gap-space-xs font-label-md text-body-sm text-text-muted transition-colors hover:text-amber-spark"
            @click="copyActiveCode"
          >
            <span :class="codeCopied ? 'text-amber-spark' : ''">{{ codeCopied ? l('Copied!', 'Copié !') : l('Copy Code', 'Copier le code') }}</span>
          </button>
        </div>

        <div class="overflow-x-auto p-space-md font-code-inline text-code-inline leading-relaxed text-on-surface">
          <pre class="text-text-primary"><code>{{ codeSnippets[activeTab].code }}</code></pre>
        </div>
      </div>
    </section>

    <div class="my-space-lg h-px w-full bg-surface-container-high" />

    <!-- SECTION 02: Architecture & Dataflow -->
    <section id="architecture" class="flex scroll-mt-24 flex-col gap-space-md py-space-md">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-surface-container-high px-space-xs py-0.5 font-mono font-label-caps text-label-caps text-rust-light">02 // ARCHITECTURE</span>
        <h2 class="font-headline-md text-headline-md tracking-tight text-text-primary">
          {{ l('Application-Level Encryption & S3 Dataflow', 'Chiffrement applicatif & flux S3') }}
        </h2>
      </div>
      <p class="max-w-3xl font-body-md text-body-md leading-relaxed text-on-surface-variant">
        {{ l('Corten uses a lightweight built-in AWS SigV4 client (', 'Corten utilise un client AWS SigV4 léger et intégré (') }}<code class="font-code-inline text-rust-light">storage/s3.rs</code>{{ l(') compatible with MinIO, AWS S3, Cloudflare R2, Scaleway and OVH Object Storage. The bucket is created automatically at server boot.', ') compatible avec MinIO, AWS S3, Cloudflare R2, Scaleway et OVH Object Storage. Le bucket est créé automatiquement au démarrage du serveur.') }}
      </p>

      <div class="mt-space-xs grid grid-cols-1 gap-space-md md:grid-cols-3">
        <div class="flex flex-col rounded bg-surface-container-low p-space-md transition-all">
          <div class="mb-space-sm flex h-10 w-10 items-center justify-center rounded bg-primary-container font-code-inline text-[20px] text-on-primary-container shadow-sm">
            ⚿
          </div>
          <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">{{ l('Per-Project HKDF Keys', 'Clés HKDF par projet') }}</h3>
          <p class="font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
            {{ l('Every project derives its own 256-bit key via', 'Chaque projet dérive sa propre clé 256 bits via') }} <code class="font-code-inline text-code-inline text-amber-spark">HKDF-SHA256</code> {{ l('from', 'à partir de') }} <code class="font-code-inline text-code-inline text-on-surface">CORTEN_ENCRYPTION_MASTER_KEY</code>. {{ l('Compromising one S3 bucket never exposes plaintext files.', 'Compromettre un bucket S3 n’expose jamais les fichiers en clair.') }}
          </p>
          <div class="mt-auto flex items-center gap-space-xs pt-space-md font-label-caps text-label-caps text-rust-light">
            <span class="h-1.5 w-1.5 rounded-full bg-rust-light" />
            <span>HKDF-SHA256 // AES-256-GCM</span>
          </div>
        </div>

        <div class="flex flex-col rounded bg-surface-container-low p-space-md transition-all">
          <div class="mb-space-sm flex h-10 w-10 items-center justify-center rounded bg-surface-container-high font-code-inline text-[20px] text-amber-spark shadow-sm">
            🛡
          </div>
          <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">{{ l('Constant-Time HMAC URLs', 'URLs HMAC à temps constant') }}</h3>
          <p class="font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
            {{ l('Signed URLs carry', 'Les URLs signées portent un') }} <code class="font-code-inline text-code-inline text-amber-spark">?token=&lt;exp&gt;.&lt;sig&gt;</code> {{ l('computed over', 'calculé sur') }} <code class="font-code-inline text-code-inline text-on-surface">file_id.exp</code> {{ l('and verified in constant time with', 'et vérifié en temps constant avec') }} <code class="font-code-inline text-code-inline text-on-surface">subtle</code>. {{ l('A token minted for Project B is rejected on Project A.', 'Un token émis pour le projet B est rejeté sur le projet A.') }}
          </p>
          <div class="mt-auto flex items-center gap-space-xs pt-space-md font-label-caps text-label-caps text-amber-spark">
            <span class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
            <span>SUBTLE // 3600S TTL</span>
          </div>
        </div>

        <div class="flex flex-col rounded bg-surface-container-low p-space-md transition-all">
          <div class="mb-space-sm flex h-10 w-10 items-center justify-center rounded bg-surface-container-high font-code-inline text-[20px] text-rust-light shadow-sm">
            ▣
          </div>
          <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">{{ l('Any S3-Compatible Backplane', 'N’importe quel backend compatible S3') }}</h3>
          <p class="font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
            {{ l('Objects are stored under', 'Les objets sont stockés sous') }} <code class="font-code-inline text-code-inline text-amber-spark">&#123;project_id&#125;/&#123;uuid&#125;/&#123;name&#125;.enc</code>. {{ l('Deleting a file removes the PostgreSQL row first so access is revoked immediately even if S3 is temporarily unreachable.', 'Supprimer un fichier retire d’abord la ligne PostgreSQL, si bien que l’accès est révoqué immédiatement même si S3 est momentanément injoignable.') }}
          </p>
          <div class="mt-auto flex items-center gap-space-xs pt-space-md font-label-caps text-label-caps text-rust-light">
            <span class="h-1.5 w-1.5 rounded-full bg-rust-light" />
            <span>MINIO / AWS S3 / R2 SIGV4</span>
          </div>
        </div>
      </div>

      <!-- Dataflow SVG Diagram (Stitch style, real Corten flow) -->
      <div class="mt-space-md flex flex-col gap-space-sm rounded bg-code-surface p-space-md shadow-md">
        <div class="flex items-center justify-between">
          <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Upload & Decryption Topology', 'Topologie d’upload & de déchiffrement') }}</span>
          <span class="font-code-inline text-code-inline text-amber-spark">Application-Encrypted Flow (ADR #4)</span>
        </div>
        <div class="w-full overflow-x-auto py-space-sm">
          <svg class="h-auto w-full min-w-[700px] text-text-muted" fill="none" viewBox="0 0 920 180" xmlns="http://www.w3.org/2000/svg">
            <rect fill="#1b1b20" height="70" rx="4" stroke="#34343a" stroke-width="1.5" width="140" x="10" y="55" />
            <text fill="#F4F4F6" font-family="Inter" font-size="12" font-weight="600" text-anchor="middle" x="80" y="85">CLIENT / SDK</text>
            <text fill="#9A9AA4" font-family="Inter" font-size="10" text-anchor="middle" x="80" y="103">Multipart / Signed GET</text>

            <path d="M150 90 L 210 90" stroke="#E8734A" stroke-dasharray="4 4" stroke-width="2" />
            <polygon fill="#E8734A" points="210,87 218,90 210,93" />

            <rect fill="#2a292f" height="110" rx="4" stroke="#c0512f" stroke-width="1.5" width="190" x="220" y="35" />
            <text fill="#F2A65A" font-family="Inter" font-size="12" font-weight="700" text-anchor="middle" x="315" y="60">CORTEN SERVER</text>
            <rect fill="#131318" height="26" rx="2" width="160" x="235" y="75" />
            <text fill="#dec0b8" font-family="Inter" font-size="10" text-anchor="middle" x="315" y="92">HKDF Project Key</text>
            <rect fill="#131318" height="26" rx="2" width="160" x="235" y="106" />
            <text fill="#dec0b8" font-family="Inter" font-size="10" text-anchor="middle" x="315" y="123">AES-256-GCM Seal / Open</text>

            <path d="M410 90 L 470 90" stroke="#F2A65A" stroke-width="2" />
            <polygon fill="#F2A65A" points="470,87 478,90 470,93" />

            <rect fill="#2a292f" height="110" rx="4" stroke="#34343a" stroke-width="1.5" width="200" x="480" y="35" />
            <text fill="#F4F4F6" font-family="Inter" font-size="12" font-weight="700" text-anchor="middle" x="580" y="60">POSTGRESQL 16</text>
            <rect fill="#131318" height="26" rx="2" width="170" x="495" y="75" />
            <text fill="#dec0b8" font-family="Inter" font-size="10" text-anchor="middle" x="580" y="92">files metadata (project_id)</text>
            <rect fill="#131318" height="26" rx="2" width="170" x="495" y="106" />
            <text fill="#dec0b8" font-family="Inter" font-size="10" text-anchor="middle" x="580" y="123">Storage Quota Guard (402)</text>

            <path d="M680 90 L 740 90" stroke="#4A4A52" stroke-width="2" />
            <polygon fill="#4A4A52" points="740,87 748,90 740,93" />

            <rect fill="#1b1b20" height="70" rx="4" stroke="#34343a" stroke-width="1.5" width="150" x="750" y="55" />
            <text fill="#F4F4F6" font-family="Inter" font-size="12" font-weight="600" text-anchor="middle" x="825" y="85">MINIO / S3</text>
            <text fill="#9A9AA4" font-family="Inter" font-size="10" text-anchor="middle" x="825" y="103">Encrypted .enc (SigV4)</text>
          </svg>
        </div>
      </div>

      <!-- Encryption trade-off warning -->
      <div class="mt-space-md flex flex-col gap-space-sm rounded border border-error/30 bg-error-container/20 p-space-md">
        <div class="flex items-center gap-space-xs font-label-caps text-label-caps font-semibold uppercase text-error">
          <span>⚠</span>
          <span>{{ l('Encryption Trade-Off', 'Contrepartie du chiffrement') }}</span>
        </div>
        <p class="max-w-3xl font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
          {{ l('Encrypted files are NOT transformable: the server cannot read a sealed', 'Les fichiers chiffrés ne sont PAS transformables : le serveur ne peut pas lire un blob scellé') }} <code class="font-code-inline text-code-inline text-on-surface">.enc</code> {{ l('blob — that is the deliberate cost of end-to-end encryption. Assets you intend to resize or re-encode server-side (product images, avatars) must be uploaded with', ' — c’est la contrepartie volontaire du chiffrement de bout en bout. Les assets destinés aux transformations côté serveur (images produits, avatars) doivent être envoyés avec') }} <code class="font-code-inline text-code-inline text-amber-spark">encrypt=false</code>.
        </p>
      </div>
    </section>

    <div class="my-space-lg h-px w-full bg-surface-container-high" />

    <!-- SECTION 02b: Encryption Modes & Image Transforms -->
    <section id="encryption-transform" class="flex scroll-mt-24 flex-col gap-space-md py-space-md">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-surface-container-high px-space-xs py-0.5 font-mono font-label-caps text-label-caps text-rust-light">02b // MODES & TRANSFORMS</span>
        <h2 class="font-headline-md text-headline-md tracking-tight text-text-primary">
          {{ l('Encryption Modes & Server-Side Image Transforms', 'Modes de chiffrement & transformations d’images côté serveur') }}
        </h2>
      </div>
      <p class="max-w-3xl font-body-md text-body-md leading-relaxed text-on-surface-variant">
        {{ l('The upload endpoint accepts an optional', 'L’endpoint d’upload accepte un champ multipart facultatif') }} <code class="font-code-inline text-amber-spark">encrypt</code> {{ l('multipart field (default', '(défaut') }} <code class="font-code-inline text-code-inline text-on-surface">true</code>{{ l(', fully backward-compatible) and exposes a transform route that resizes and re-encodes raw images on the fly.', ', entièrement rétro-compatible) et expose une route de transformation qui redimensionne et ré-encode à la volée les images brutes.') }}
      </p>

      <div class="mt-space-xs grid grid-cols-1 gap-space-md md:grid-cols-2">
        <!-- encrypt=true -->
        <div class="flex flex-col rounded bg-surface-container-low p-space-lg shadow-sm">
          <div class="mb-space-sm flex items-center justify-between">
            <h3 class="font-headline-sm text-headline-sm text-text-primary">
              <code class="font-code-inline text-amber-spark">encrypt=true</code> {{ l('(default)', '(défaut)') }}
            </h3>
            <span class="rounded bg-surface-container-high px-space-xs py-0.5 font-label-caps text-label-caps text-amber-spark">AES-256-GCM</span>
          </div>
          <p class="font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
            {{ l('The historical behavior: bytes are sealed with the per-project AES-256-GCM key and stored as an opaque', 'Le comportement historique : les octets sont scellés avec la clé AES-256-GCM du projet et stockés sous forme de blob') }} <code class="font-code-inline text-code-inline text-on-surface">.enc</code> {{ l('blob that is unreadable by the server. Maximum confidentiality — but the file cannot be transformed or re-encoded.', 'illisible par le serveur. Confidentialité maximale — mais le fichier ne peut être ni transformé ni ré-encodé.') }}
          </p>
          <div class="mt-auto flex items-center gap-space-xs pt-space-md font-label-caps text-label-caps text-rust-light">
            <span class="h-1.5 w-1.5 rounded-full bg-rust-light" />
            <span>E2E CIPHER // SERVER-BLIND</span>
          </div>
        </div>

        <!-- encrypt=false -->
        <div class="flex flex-col rounded bg-surface-container-low p-space-lg shadow-sm">
          <div class="mb-space-sm flex items-center justify-between">
            <h3 class="font-headline-sm text-headline-sm text-text-primary">
              <code class="font-code-inline text-rust-light">encrypt=false</code>
            </h3>
            <span class="rounded bg-surface-container-high px-space-xs py-0.5 font-label-caps text-label-caps text-rust-light">RAW ASSET</span>
          </div>
          <p class="font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
            {{ l('Opt-in raw asset: bytes are stored unencrypted and implicitly treated as', 'Asset brut opt-in : les octets sont stockés sans chiffrement et implicitement considérés comme') }} <code class="font-code-inline text-code-inline text-on-surface">is_public</code>{{ l('. Use it for content meant to be displayed publicly — product images, avatars, marketing visuals — that need server-side transforms.', '. À réserver aux contenus destinés à l’affichage public — images produits, avatars, visuels marketing — qui nécessitent des transformations côté serveur.') }}
          </p>
          <div class="mt-auto flex items-center gap-space-xs pt-space-md font-label-caps text-label-caps text-amber-spark">
            <span class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
            <span>PLAINTEXT // TRANSFORMABLE</span>
          </div>
        </div>
      </div>

      <!-- Transform endpoint example -->
      <div class="mt-space-md flex flex-col gap-space-sm rounded bg-surface-container-low p-space-lg shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-space-xs">
          <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('On-the-Fly Image Transforms', 'Transformations d’images à la volée') }}</h3>
          <span class="font-code-inline text-code-inline text-amber-spark">GET /v1/storage/files/&#123;id&#125;/transform</span>
        </div>
        <p class="max-w-3xl font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
          {{ l('Unencrypted images only: the pipeline decodes the raw bytes, resizes with the Lanczos3 kernel, and re-encodes the result. The variant is cached in the bucket under', 'Images non chiffrées uniquement : le pipeline décode les octets bruts, redimensionne avec le noyau Lanczos3 et ré-encode le résultat. Le variant est mis en cache dans le bucket sous') }} <code class="font-code-inline text-code-inline text-on-surface">&#123;s3_key&#125;.t/…</code> {{ l('with immutable caching. Access is guarded exactly like a download: a signed HMAC token or the owner’s JWT/api_key. Requesting a transform on an encrypted blob fails with an explicit 400.', 'avec un cache immuable. L’accès est gardé exactement comme un téléchargement : token HMAC signé ou JWT/api_key du propriétaire. Une transformation sur un blob chiffré échoue avec un 400 explicite.') }}
        </p>
        <div class="flex flex-col overflow-hidden rounded bg-code-surface shadow-sm">
          <div class="flex items-center justify-between bg-surface-container-low px-space-md py-2">
            <span class="font-code-inline text-code-inline font-semibold text-text-muted">cURL — resize product image to 320×240 WebP</span>
            <span class="font-label-caps text-label-caps text-amber-spark">200 OK</span>
          </div>
          <div class="overflow-x-auto p-space-md font-code-inline text-code-inline leading-relaxed text-on-surface">
            <pre class="text-text-primary"><code>curl "$CORTEN_URL/v1/storage/files/$FILE_ID/transform?w=320&h=240&fit=cover&format=webp&token=$HMAC_TOKEN" \
  --output avatar_320x240.webp

# w, h      : target dimensions in pixels (optional, one may be omitted)
# fit       : "cover" (fills and center-crops) | "contain" (letterboxes)
# format    : "webp" | "jpeg" | "png" (re-encode output)
# token     : same 1-hour HMAC signed token as the download endpoint

# 400 on encrypted files:
# { "error": { "code": "bad_request", "message": "transformations unavailable on encrypted files" } }</code></pre>
          </div>
        </div>
      </div>
    </section>

    <div class="my-space-lg h-px w-full bg-surface-container-high" />

    <!-- SECTION 03: Interactive Storage & Signed URL Simulator -->
    <section id="interactive-simulator" class="flex scroll-mt-24 flex-col gap-space-md py-space-md">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-surface-container-high px-space-xs py-0.5 font-mono font-label-caps text-label-caps text-rust-light">03 // SIMULATOR</span>
        <h2 class="font-headline-md text-headline-md tracking-tight text-text-primary">
          {{ l('Interactive Storage & Signed URL Console', 'Console interactive de stockage & d’URLs signées') }}
        </h2>
      </div>
      <p class="max-w-3xl font-body-md text-body-md leading-relaxed text-on-surface-variant">
        {{ l('Walk through Corten’s exact server-side lifecycle: HKDF key derivation, AES-256-GCM sealing, SigV4 S3 upload, HMAC signed URL verification, and deletion.', 'Parcourez le cycle serveur exact de Corten : dérivation de clé HKDF, scellement AES-256-GCM, upload S3 SigV4, vérification d’URL signée HMAC et suppression.') }}
      </p>

      <div class="mt-space-xs flex flex-col overflow-hidden rounded bg-code-surface shadow-2xl">
        <!-- Toolbar -->
        <div class="flex flex-wrap items-center justify-between gap-space-sm bg-surface-container-low px-space-md py-space-sm">
          <div class="flex items-center gap-space-sm">
            <div class="flex items-center gap-1.5">
              <span class="h-2.5 w-2.5 rounded-full bg-error" />
              <span class="h-2.5 w-2.5 rounded-full bg-amber-spark" />
              <span class="h-2.5 w-2.5 rounded-full bg-rust-light" />
            </div>
            <span class="ml-space-xs font-code-inline text-code-inline font-semibold text-text-muted">corten-storage-inspector</span>
          </div>
          <div class="flex flex-wrap items-center gap-space-xs">
            <label class="mr-1 font-label-caps text-label-caps text-text-muted">BACKEND:</label>
            <select
              v-model="selectedBackend"
              class="cursor-pointer rounded bg-surface-container px-space-sm py-1 font-code-inline text-code-inline text-on-surface focus:outline-none focus:ring-1 focus:ring-primary-container"
              @change="onBackendChange"
            >
              <option value="minio">MinIO Local (:9002)</option>
              <option value="s3">AWS S3 (eu-west-3)</option>
              <option value="r2">Cloudflare R2</option>
            </select>
            <button
              type="button"
              :disabled="uploading"
              class="flex cursor-pointer items-center gap-1 rounded bg-primary-container px-space-sm py-1 font-label-md text-label-md text-on-primary-container transition-colors hover:bg-rust-light disabled:opacity-50"
              @click="simUpload"
            >
              <span>{{ l('Upload & Seal', 'Uploader & sceller') }}</span>
            </button>
            <button
              type="button"
              class="flex cursor-pointer items-center gap-1 rounded bg-surface-container-high px-space-sm py-1 font-label-md text-label-md text-on-surface transition-colors hover:text-amber-spark"
              @click="simVerifySignedUrl"
            >
              <span>{{ l('Verify Signed URL', 'Vérifier l’URL signée') }}</span>
            </button>
            <button
              type="button"
              class="flex cursor-pointer items-center gap-1 rounded bg-surface-container-high px-space-sm py-1 font-label-md text-label-md text-error transition-colors hover:bg-error-container/40"
              @click="simDeleteFile"
            >
              <span>{{ l('Delete', 'Supprimer') }}</span>
            </button>
            <button
              type="button"
              class="cursor-pointer rounded bg-surface-container-high px-space-sm py-1 font-label-md text-label-md text-text-muted transition-colors hover:text-on-surface"
              @click="simReset"
            >{{ l('Reset', 'Réinitialiser') }}</button>
          </div>
        </div>

        <!-- Split Screen -->
        <div class="grid grid-cols-1 lg:grid-cols-12">
          <!-- Left State Inspector -->
          <div class="flex min-w-0 flex-col gap-space-sm bg-surface-container-lowest p-space-md lg:col-span-5">
            <div class="mb-space-xs font-label-caps text-label-caps uppercase tracking-wider text-text-muted">{{ l('Object State', 'État de l’objet') }}</div>
            <div class="flex items-center justify-between rounded bg-surface-container-low p-space-sm">
              <span class="font-body-sm text-body-sm text-on-surface-variant">{{ l('Object Status', 'Statut de l’objet') }}</span>
              <span
                class="rounded px-space-xs py-0.5 font-code-inline text-code-inline font-semibold"
                :class="simStatus === 'DELETED'
                  ? 'bg-error-container text-error'
                  : 'bg-surface-container-high text-amber-spark'"
              >{{ simStatus }}</span>
            </div>
            <div class="flex items-center justify-between gap-2 rounded bg-surface-container-low p-space-sm">
              <span class="shrink-0 font-body-sm text-body-sm text-on-surface-variant">{{ l('S3 Object Key', 'Clé d’objet S3') }}</span>
              <span class="truncate font-code-inline text-[12px] font-medium text-rust-light">{{ simS3Key }}</span>
            </div>
            <div class="flex items-center justify-between gap-2 rounded bg-surface-container-low p-space-sm">
              <span class="shrink-0 font-body-sm text-body-sm text-on-surface-variant">{{ l('Signed Token', 'Token signé') }}</span>
              <span class="truncate font-code-inline text-[12px] font-bold text-amber-spark">{{ simToken }}</span>
            </div>
            <div class="flex items-center justify-between rounded bg-surface-container-low p-space-sm">
              <span class="font-body-sm text-body-sm text-on-surface-variant">{{ l('Cipher & AAD', 'Chiffre & AAD') }}</span>
              <span class="font-code-inline text-[12px] font-medium text-text-primary">AES-256-GCM · corten-file</span>
            </div>
            <div class="mt-space-xs rounded bg-primary-container/10 p-space-sm">
              <div class="mb-1 flex items-center gap-space-xs font-label-caps text-label-caps font-semibold text-rust-light">
                <span>✓</span>
                <span>TENANT CRYPTOGRAPHIC ISOLATION</span>
              </div>
              <p class="font-body-sm text-[11px] leading-relaxed text-on-surface-variant">
                {{ l('Every file’s encryption key and signed URL HMAC derive from the owning', 'La clé de chiffrement de chaque fichier et le HMAC de son URL signée dérivent du') }} <code class="font-code-inline text-on-surface">project_id</code>{{ l('. Even knowing a valid', ' propriétaire. Même en connaissant un') }} <code class="font-code-inline text-on-surface">file_id</code>{{ l(', another project cannot forge a token or download it.', ' valide, un autre projet ne peut ni forger un token ni le télécharger.') }}
              </p>
            </div>
          </div>

          <!-- Right Trace Terminal -->
          <div class="flex min-w-0 flex-col justify-between bg-code-surface p-space-md lg:col-span-7">
            <div class="mb-space-xs flex items-center justify-between">
              <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Server Storage Trace', 'Trace de stockage serveur') }}</span>
              <span class="flex items-center gap-1 font-label-caps text-label-caps text-amber-spark">
                <span class="h-1.5 w-1.5 animate-ping rounded-full bg-amber-spark" />
                LIVE TRACE
              </span>
            </div>
            <div class="flex h-64 flex-col gap-1.5 overflow-y-auto rounded bg-surface-container-lowest p-space-sm font-code-inline text-[12px]">
              <div
                v-for="l in simLogs"
                :key="l.id"
                class="flex items-start gap-space-xs leading-relaxed"
              >
                <span class="shrink-0 select-none text-text-muted">{{ l.time }}</span>
                <span class="shrink-0 select-none font-semibold text-amber-spark">[{{ l.action }}]</span>
                <span class="min-w-0 flex-1 break-words text-on-surface">{{ l.detail }}</span>
                <span class="ml-auto shrink-0 select-none font-medium text-rust-light">{{ l.tag }}</span>
              </div>
            </div>
            <div class="flex items-center justify-between pt-space-sm font-body-sm text-[11px] text-text-muted">
              <span>{{ l('Bucket:', 'Bucket :') }} {{ backendInfo[selectedBackend].bucket }}</span>
              <span>{{ l('SigV4 signing: ACTIVE', 'Signature SigV4 : ACTIVE') }}</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <div class="my-space-lg h-px w-full bg-surface-container-high" />

    <!-- SECTION 04: Storage API Endpoints Reference -->
    <section id="endpoints" class="flex scroll-mt-24 flex-col gap-space-md py-space-md">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-surface-container-high px-space-xs py-0.5 font-mono font-label-caps text-label-caps text-rust-light">04 // API REFERENCE</span>
        <h2 class="font-headline-md text-headline-md tracking-tight text-text-primary">
          {{ l('Storage Endpoints (4 Routes)', 'Endpoints de stockage (4 routes)') }}
        </h2>
      </div>
      <p class="max-w-3xl font-body-md text-body-md leading-relaxed text-on-surface-variant">
        {{ l('All object storage routes mounted in', 'Toutes les routes de stockage d’objets montées dans') }} <code class="font-code-inline text-amber-spark">corten-server</code>. <strong class="text-text-primary">{{ l('Click any row', 'Cliquez sur une ligne') }}</strong> {{ l('to open the scrollable detail modal with full URL, method, required/optional headers, params, body fields, response and error codes.', 'pour ouvrir la fenêtre de détail défilante avec URL complète, méthode, en-têtes requis/optionnels, paramètres, champs du corps, réponses et codes d’erreur.') }}
      </p>

      <div class="mt-space-xs overflow-x-auto rounded bg-surface-container-low shadow-sm">
        <table class="w-full text-left font-body-sm text-body-sm">
          <thead class="bg-surface-container-lowest font-label-caps text-label-caps text-text-muted">
            <tr>
              <th class="px-space-md py-space-sm">METHOD</th>
              <th class="px-space-md py-space-sm">ENDPOINT</th>
              <th class="px-space-md py-space-sm">AUTH</th>
              <th class="px-space-md py-space-sm">BODY / PARAMS</th>
              <th class="px-space-md py-space-sm">STATUS</th>
              <th class="px-space-md py-space-sm">DESCRIPTION</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="ep in storageEndpoints"
              :key="ep.method + ep.path"
              role="button"
              tabindex="0"
              class="group cursor-pointer border-t border-surface-container-high/40 transition-colors hover:bg-primary/10"
              @click="selectedEndpoint = ep"
              @keydown.enter="selectedEndpoint = ep"
            >
              <td class="px-space-md py-space-sm">
                <span
                  class="inline-block rounded px-2 py-0.5 font-code-inline text-[11px] font-bold"
                  :class="methodBadgeClass(ep.method)"
                >{{ ep.method }}</span>
              </td>
              <td class="whitespace-nowrap px-space-md py-space-sm font-code-inline font-semibold text-text-primary group-hover:text-amber-spark">
                {{ ep.path }}
              </td>
              <td class="whitespace-nowrap px-space-md py-space-sm font-code-inline text-[12px] text-amber-spark">
                {{ ep.auth }}
              </td>
              <td class="px-space-md py-space-sm font-code-inline text-[12px] text-on-surface-variant">
                {{ ep.bodySummary }}
              </td>
              <td class="whitespace-nowrap px-space-md py-space-sm font-code-inline text-[12px] text-primary">
                {{ ep.status }}
              </td>
              <td class="px-space-md py-space-sm text-text-muted">
                <div class="flex items-center justify-between gap-space-sm">
                  <span>{{ ep.desc }}</span>
                  <span class="shrink-0 font-label-caps text-[10px] text-rust-light opacity-70 transition-opacity group-hover:opacity-100">DETAILS →</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <EndpointDetailModal :endpoint="selectedEndpoint" @close="selectedEndpoint = null" />
    </section>

    <div class="my-space-lg h-px w-full bg-surface-container-high" />

    <!-- SECTION 05: Comparative Matrix -->
    <section id="matrix-comparison" class="flex scroll-mt-24 flex-col gap-space-md py-space-md">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-surface-container-high px-space-xs py-0.5 font-mono font-label-caps text-label-caps text-rust-light">05 // COMPARISON</span>
        <h2 class="font-headline-md text-headline-md tracking-tight text-text-primary">
          {{ l('Storage Matrix: Corten vs Traditional Stacks', 'Matrice de stockage : Corten vs stacks traditionnels') }}
        </h2>
      </div>
      <p class="max-w-3xl font-body-md text-body-md leading-relaxed text-on-surface-variant">
        {{ l('Compare encryption ownership, signed URL isolation, and self-hosting flexibility against cloud-only object storage stacks.', 'Comparez la maîtrise du chiffrement, l’isolation des URLs signées et la flexibilité d’auto-hébergement face aux stacks de stockage d’objets cloud uniquement.') }}
      </p>

      <div class="mt-space-xs w-full overflow-x-auto rounded bg-surface-container-low shadow-sm">
        <table class="w-full text-left font-body-md text-body-md">
          <thead>
            <tr class="bg-surface-container-lowest font-label-caps text-label-caps text-text-muted">
              <th class="px-space-md py-3">{{ l('Capability', 'Capacité') }}</th>
              <th class="px-space-md py-3 text-amber-spark">{{ l('Corten Encrypted Storage', 'Stockage chiffré Corten') }}</th>
              <th class="px-space-md py-3">AWS S3 Direct</th>
              <th class="px-space-md py-3">Supabase / Firebase Storage</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-surface-container-high/40">
            <tr class="transition-colors hover:bg-primary-container/5">
              <td class="px-space-md py-3 font-semibold text-text-primary">{{ l('Application-Level Encryption', 'Chiffrement au niveau applicatif') }}</td>
              <td class="px-space-md py-3 font-code-inline text-code-inline font-bold text-amber-spark">{{ l('AES-256-GCM per project (HKDF)', 'AES-256-GCM par projet (HKDF)') }}</td>
              <td class="px-space-md py-3 font-code-inline text-code-inline text-text-muted">{{ l('SSE-S3 / KMS (cloud-held)', 'SSE-S3 / KMS (clé côté cloud)') }}</td>
              <td class="px-space-md py-3 font-code-inline text-code-inline text-text-muted">{{ l('Provider-managed at rest', 'Géré par le fournisseur au repos') }}</td>
            </tr>
            <tr class="transition-colors hover:bg-primary-container/5">
              <td class="px-space-md py-3 font-semibold text-text-primary">{{ l('Signed URL Tenant Binding', 'Lien URL signée ↔ projet') }}</td>
              <td class="px-space-md py-3 font-code-inline text-code-inline font-bold text-amber-spark">{{ l('HMAC-SHA256 derived per project', 'HMAC-SHA256 dérivé par projet') }}</td>
              <td class="px-space-md py-3 font-code-inline text-code-inline text-text-muted">IAM SigV4 per bucket/role</td>
              <td class="px-space-md py-3 font-code-inline text-code-inline text-text-muted">JWT / GCS signed URL</td>
            </tr>
            <tr class="transition-colors hover:bg-primary-container/5">
              <td class="px-space-md py-3 font-semibold text-text-primary">{{ l('S3 Vendor Portability', 'Portabilité entre fournisseurs S3') }}</td>
              <td class="px-space-md py-3 font-code-inline text-code-inline font-bold text-amber-spark">MinIO, AWS S3, R2, OVH, Scaleway</td>
              <td class="px-space-md py-3 font-code-inline text-code-inline text-text-muted">{{ l('AWS S3 only', 'AWS S3 uniquement') }}</td>
              <td class="px-space-md py-3 font-code-inline text-code-inline text-text-muted">GCS (Firebase) / S3 (Supabase)</td>
            </tr>
            <tr class="transition-colors hover:bg-primary-container/5">
              <td class="px-space-md py-3 font-semibold text-text-primary">{{ l('Quota Exceeded Behavior', 'Comportement en cas de dépassement de quota') }}</td>
              <td class="px-space-md py-3 font-code-inline text-code-inline font-bold text-amber-spark">{{ l('402 on upload · reads never blocked', '402 à l’upload · lectures jamais bloquées') }}</td>
              <td class="px-space-md py-3 font-code-inline text-code-inline text-text-muted">{{ l('Pay-as-you-go overage', 'Facturation au dépassement') }}</td>
              <td class="px-space-md py-3 font-code-inline text-code-inline text-text-muted">{{ l('Overage billing / hard lock', 'Facturation du dépassement / verrouillage sec') }}</td>
            </tr>
            <tr class="transition-colors hover:bg-primary-container/5">
              <td class="px-space-md py-3 font-semibold text-text-primary">{{ l('Self-Hosted Community', 'Édition Community auto-hébergée') }}</td>
              <td class="px-space-md py-3 font-code-inline text-code-inline font-bold text-amber-spark">{{ l('100% included (1 binary + MinIO)', '100 % inclus (1 binaire + MinIO)') }}</td>
              <td class="px-space-md py-3 font-code-inline text-code-inline text-text-muted">{{ l('Not self-hostable', 'Non auto-hébergeable') }}</td>
              <td class="px-space-md py-3 font-code-inline text-code-inline text-text-muted">Firebase: No · Supabase: 14 svcs</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <div class="my-space-lg h-px w-full bg-surface-container-high" />

    <!-- SECTION 06: Continuations & Next Steps -->
    <section id="next-steps" class="flex scroll-mt-24 flex-col gap-space-md py-space-md pb-space-2xl">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-surface-container-high px-space-xs py-0.5 font-mono font-label-caps text-label-caps text-rust-light">06 // EXPLORE</span>
        <h2 class="font-headline-md text-headline-md tracking-tight text-text-primary">
          {{ l('Next Steps & Related Modules', 'Pour aller plus loin & modules liés') }}
        </h2>
      </div>

      <div class="mt-space-xs grid grid-cols-1 gap-space-md md:grid-cols-3">
        <NuxtLink to="/docs/data" class="group flex flex-col rounded bg-surface-container-low p-space-md transition-all hover:bg-surface-container">
          <div class="mb-space-sm flex h-8 w-8 items-center justify-center rounded bg-surface-container-high font-code-inline text-[18px] text-amber-spark transition-colors group-hover:bg-primary-container group-hover:text-on-primary-container">
            ▦
          </div>
          <div class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-amber-spark">{{ l('Real-Time Database', 'Base de données temps réel') }}</div>
          <p class="font-body-sm text-body-sm text-on-surface-variant">
            {{ l('Store', 'Stockez des références') }} <code class="font-code-inline text-amber-spark">file_id</code> {{ l('references inside JSONB documents and stream updates over WebSockets.', 'dans des documents JSONB et diffusez les mises à jour par WebSocket.') }}
          </p>
        </NuxtLink>

        <NuxtLink to="/docs/messaging" class="group flex flex-col rounded bg-surface-container-low p-space-md transition-all hover:bg-surface-container">
          <div class="mb-space-sm flex h-8 w-8 items-center justify-center rounded bg-surface-container-high font-code-inline text-[18px] text-amber-spark transition-colors group-hover:bg-primary-container group-hover:text-on-primary-container">
            ✉
          </div>
          <div class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-amber-spark">{{ l('Messaging Attachments', 'Pièces jointes de messagerie') }}</div>
          <p class="font-body-sm text-body-sm text-on-surface-variant">
            {{ l('Share encrypted', 'Partagez des') }} <code class="font-code-inline text-amber-spark">file_id</code> {{ l('& signed URLs inside private', 'chiffrés & des URLs signées dans des messages privés') }} <code class="font-code-inline text-amber-spark">conv:{id}</code>.
          </p>
        </NuxtLink>

        <NuxtLink to="/docs/editions" class="group flex flex-col rounded bg-surface-container-low p-space-md transition-all hover:bg-surface-container">
          <div class="mb-space-sm flex h-8 w-8 items-center justify-center rounded bg-surface-container-high font-code-inline text-[18px] text-amber-spark transition-colors group-hover:bg-primary-container group-hover:text-on-primary-container">
            ◈
          </div>
          <div class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-amber-spark">{{ l('Self-Hosting & Docker Compose', 'Auto-hébergement & Docker Compose') }}</div>
          <p class="font-body-sm text-body-sm text-on-surface-variant">
            {{ l('Spin up Corten + PostgreSQL 16 + MinIO on your own infrastructure with zero storage quotas.', 'Déployez Corten + PostgreSQL 16 + MinIO sur votre propre infrastructure, sans aucun quota de stockage.') }}
          </p>
        </NuxtLink>
      </div>

      <!-- Feedback prompt card -->
      <div class="mt-space-lg flex flex-col items-center justify-between gap-space-md rounded bg-surface-container-low p-space-md md:flex-row">
        <div class="flex items-center gap-space-md">
          <div class="flex h-10 w-10 items-center justify-center rounded-full bg-surface-container-high font-code-inline text-[20px] text-amber-spark">
            ?
          </div>
          <div>
            <div class="font-label-md text-label-md font-semibold text-text-primary">{{ l('Was this storage reference helpful?', 'Cette référence de stockage vous a-t-elle été utile ?') }}</div>
            <div class="font-body-sm text-body-sm text-on-surface-variant">{{ l('Help us keep Corten documentation sharp and accurate.', 'Aidez-nous à garder la documentation Corten précise et à jour.') }}</div>
          </div>
        </div>
        <div v-if="feedbackGiven" class="font-label-md text-label-md text-amber-spark">
          ✓ {{ l('Thank you for your feedback!', 'Merci pour votre retour !') }}
        </div>
        <div v-else class="flex items-center gap-space-xs">
          <button
            type="button"
            class="flex cursor-pointer items-center gap-1 rounded bg-surface-container-high px-space-md py-1.5 font-label-md text-label-md text-on-surface transition-colors hover:text-amber-spark"
            @click="feedbackGiven = true"
          >
            <span>👍</span>
            <span>{{ l('Yes', 'Oui') }}</span>
          </button>
          <button
            type="button"
            class="flex cursor-pointer items-center gap-1 rounded bg-surface-container-high px-space-md py-1.5 font-label-md text-label-md text-on-surface transition-colors hover:text-error"
            @click="feedbackGiven = true"
          >
            <span>👎</span>
            <span>{{ l('No', 'Non') }}</span>
          </button>
          <a
            href="https://github.com/yannick20/corten-site/blob/main/app/pages/docs/storage.vue"
            target="_blank"
            rel="noopener noreferrer"
            class="ml-space-xs flex items-center gap-1 rounded bg-primary-container px-space-md py-1.5 font-label-md text-label-md text-on-primary-container transition-colors hover:bg-rust-light"
          >
            <span>✎</span>
            <span>{{ l('Edit on GitHub', 'Modifier sur GitHub') }}</span>
          </a>
        </div>
      </div>
    </section>
  </DocsShell>
</template>
