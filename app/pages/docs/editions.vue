<script setup lang="ts">
import type { EndpointDoc } from '~/components/EndpointDetailModal.vue'
import { selfHostEndpoints } from '~/data/selfHostEndpoints'

useHead({ title: 'Docs — Self-Hosting & Docker Compose — Corten' })
definePageMeta({ layout: 'docs' })

const toc = [
  { label: 'Overview', anchor: '#overview' },
  { label: '01 · Docker Compose Stack', anchor: '#quickstart' },
  { label: '02 · Editions & Hardening', anchor: '#tuning' },
  { label: '03 · .env Configurator', anchor: '#configurator' },
  { label: '04 · Ops & Console Endpoints', anchor: '#endpoints' },
  { label: '05 · Air-Gapped & Backups', anchor: '#airgap' },
  { label: '06 · Next Steps', anchor: '#next-steps' },
]

// Quick clone copy
const quickCloneCmd = 'git clone https://github.com/yannick20/corten-backend && cd corten-backend && docker compose up -d'
const quickCopied = ref(false)
async function copyQuickClone() {
  await navigator.clipboard.writeText(quickCloneCmd)
  quickCopied.value = true
  setTimeout(() => (quickCopied.value = false), 1500)
}

// Section 01: Deployment Tabs (real Corten deployment methods)
type DeployTab = 'compose' | 'community' | 'systemd' | 'k8s'
const activeDeployTab = ref<DeployTab>('compose')
const deployCopied = ref(false)

const deploySnippets: Record<DeployTab, { label: string; lang: string; code: string }> = {
  compose: {
    label: 'docker-compose.yml',
    lang: 'YAML',
    code: `# corten-backend/docker-compose.yml (PostgreSQL 16 + MinIO + Redis + corten-server + Caddy)
# Optional PgAdmin: docker compose --profile tools up -d
services:
  postgres:
    image: postgres:16-alpine
    container_name: corten-postgres
    environment:
      POSTGRES_USER: corten
      POSTGRES_PASSWORD: corten
      POSTGRES_DB: corten
    volumes:
      - pgdata:/var/lib/postgresql/data
    ports:
      - "\${PG_EXTERNAL_PORT:-5433}:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U corten"]
      interval: 5s

  minio:
    image: quay.io/minio/minio
    container_name: corten-minio
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: \${MINIO_USER:-corten}
      MINIO_ROOT_PASSWORD: \${MINIO_PASSWORD:-corten-secret}
    volumes:
      - miniodata:/data
    ports:
      - "\${MINIO_API_EXTERNAL_PORT:-9002}:9000"
      - "\${MINIO_CONSOLE_EXTERNAL_PORT:-9003}:9001"

  redis:
    image: redis:7-alpine
    container_name: corten-redis
    ports:
      - "\${REDIS_EXTERNAL_PORT:-6380}:6379"  # Required in Cloud; optional in self-hosted

  corten-server:
    build: .
    container_name: corten-server
    environment:
      CORTEN_BIND: 0.0.0.0:8080
      CORTEN_DATABASE_URL: postgres://corten:corten@postgres:5432/corten
      CORTEN_REDIS_URL: redis://redis:6379
      CORTEN_JWT_SECRET: \${CORTEN_JWT_SECRET:?set in .env}
      CORTEN_ENCRYPTION_MASTER_KEY: \${CORTEN_ENCRYPTION_MASTER_KEY:?set in .env}
    depends_on:
      postgres: { condition: service_healthy }
    ports:
      - "\${CORTEN_EXTERNAL_PORT:-8080}:8080"

  caddy:
    image: caddy:2-alpine
    command: caddy reverse-proxy --from \${CORTEN_DOMAIN:-localhost} --to corten-server:8080
    ports: ["80:80", "443:443"]

volumes: { pgdata: {}, miniodata: {} }`,
  },
  community: {
    label: 'Community build',
    lang: 'BASH',
    code: `# Build the Apache-2.0 Community (self-hosted) binary:
#   - Zero quotas, no Redis required
#   - Push module & Cloud usage routes are NOT compiled (404 at router level)
#   - Verified by \`cargo test --features self-hosted --test edition_frontier\`

git clone https://github.com/yannick20/corten-backend
cd corten-backend

# Generate fresh 256-bit secrets
export CORTEN_JWT_SECRET=$(openssl rand -hex 32)
export CORTEN_ENCRYPTION_MASTER_KEY=$(openssl rand -hex 32)
export CORTEN_DATABASE_URL=postgres://corten:corten@localhost:5433/corten

# Compile & run (migrations run automatically on boot)
cargo build --release --features self-hosted
./target/release/corten-server`,
  },
  systemd: {
    label: 'systemd service',
    lang: 'INI',
    code: `# /etc/systemd/system/corten-server.service
[Unit]
Description=Corten Real-Time BaaS Server
After=network.target postgresql.service

[Service]
Type=exec
User=corten
Group=corten
WorkingDirectory=/opt/corten
EnvironmentFile=/etc/corten/corten.env
ExecStart=/usr/local/bin/corten-server
LimitNOFILE=65535
Restart=always
RestartSec=2s

# Hardening
ProtectSystem=strict
ProtectHome=true
NoNewPrivileges=true

[Install]
WantedBy=multi-user.target`,
  },
  k8s: {
    label: 'Kubernetes YAML',
    lang: 'YAML',
    code: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: corten-server
spec:
  replicas: 1   # Multi-instance Redis pub/sub hub planned for V2
  selector:
    matchLabels: { app: corten-server }
  template:
    metadata:
      labels: { app: corten-server }
    spec:
      containers:
        - name: corten-server
          image: ghcr.io/yannick20/corten-server:latest
          ports: [{ containerPort: 8080 }]
          envFrom: [{ secretRef: { name: corten-env } }]
          livenessProbe:
            httpGet: { path: /healthz, port: 8080 }
            initialDelaySeconds: 5
            periodSeconds: 10
          resources:
            requests: { cpu: "250m", memory: "128Mi" }
            limits:   { cpu: "2",    memory: "512Mi" }`,
  },
}

async function copyDeploySnippet() {
  await navigator.clipboard.writeText(deploySnippets[activeDeployTab.value].code)
  deployCopied.value = true
  setTimeout(() => (deployCopied.value = false), 1500)
}

// Section 02: Edition Frontier Matrix (aligned with PR #39)
const editionMatrix = [
  { feature: 'Auth (Argon2id, JWT rotation, sessions, OAuth Google/Apple/GitHub)', community: true, cloud: true },
  { feature: 'Real-Time Database (JSONB CRUD, 7 filters, sort, security rules)', community: true, cloud: true },
  { feature: 'WebSocket Hub (PostgreSQL LISTEN/NOTIFY, private conv:{id})', community: true, cloud: true },
  { feature: 'Presence & Messaging (conversations, receipts, multi-tab presence)', community: true, cloud: true },
  { feature: 'Encrypted Storage (AES-256-GCM per project, MinIO/S3, HMAC URLs)', community: true, cloud: true },
  { feature: 'Basic Developer Console (projects, api_key rotation, profile)', community: true, cloud: true },
  { feature: 'Cron Jobs & Scheduled Tasks (webhooks, SKIP LOCKED, run history)', community: true, cloud: true },
  { feature: 'Edge Functions (embedded Boa JS sandbox, sealed secrets)', community: false, cloud: true },
  { feature: 'Push Notifications (APNs, FCM v1, Web Push VAPID + rule triggers)', community: false, cloud: true },
  { feature: 'Per-Collection Document Encryption (rules.encrypted)', community: false, cloud: true },
  { feature: 'Quotas (429/402), Redis Metering & Usage Dashboard', community: false, cloud: true },
  { feature: 'SSO/SAML & Managed Backups (Enterprise Cargo features)', community: false, cloud: true },
]

const sysctlCopied = ref(false)
const sysctlText = `net.core.somaxconn = 65535
fs.file-max = 2097152
vm.swappiness = 1
net.ipv4.tcp_tw_reuse = 1`
async function copySysctl() {
  await navigator.clipboard.writeText(sysctlText)
  sysctlCopied.value = true
  setTimeout(() => (sysctlCopied.value = false), 1500)
}

// Section 03: Interactive .env Configurator (real corten-backend env vars!)
type EditionMode = 'community' | 'cloud' | 'airgap'
type StorageMode = 'minio' | 's3' | 'dev'
type ExtrasMode = 'minimal' | 'resend' | 'full'

const cfgEdition = ref<EditionMode>('community')
const cfgStorage = ref<StorageMode>('minio')
const cfgExtras = ref<ExtrasMode>('minimal')
const envCopied = ref(false)

const recommendedProfile = computed(() => {
  if (cfgEdition.value === 'cloud') {
    return {
      tier: 'CLOUD-EDITION',
      buildFlag: 'cargo build --release',
      redis: 'Required (quotas + consolidation)',
      ram: '1–2 GB RAM (+ Postgres/Redis)',
    }
  }
  if (cfgEdition.value === 'airgap') {
    return {
      tier: 'AIR-GAPPED COMMUNITY',
      buildFlag: 'cargo build --release --features self-hosted',
      redis: 'Not needed (0 quotas)',
      ram: '512 MB–1 GB RAM (+ Postgres)',
    }
  }
  return {
    tier: 'COMMUNITY SELF-HOSTED',
    buildFlag: 'cargo build --release --features self-hosted',
    redis: 'Optional (0 quotas)',
    ram: '512 MB–1 GB RAM (+ Postgres)',
  }
})

const generatedEnv = computed(() => {
  const lines = [
    '# Core server',
    'CORTEN_BIND=0.0.0.0:8080',
    'CORTEN_DATABASE_URL=postgres://corten:corten@localhost:5433/corten',
    'CORTEN_JWT_SECRET=<run: openssl rand -hex 32>',
    'CORTEN_ENCRYPTION_MASTER_KEY=<run: openssl rand -hex 32>',
  ]

  if (cfgEdition.value === 'cloud') {
    lines.push('', '# Cloud quotas & usage consolidation (Redis)')
    lines.push('CORTEN_REDIS_URL=redis://localhost:6380')
    lines.push('CORTEN_VAPID_SUBJECT=mailto:admin@your-domain.com')
  }

  if (cfgStorage.value === 'minio') {
    lines.push('', '# MinIO local S3-compatible storage')
    lines.push('CORTEN_S3_ENDPOINT=http://localhost:9002')
    lines.push('CORTEN_S3_BUCKET=corten')
    lines.push('CORTEN_S3_ACCESS_KEY=corten')
    lines.push('CORTEN_S3_SECRET_KEY=corten-secret')
  }
  else if (cfgStorage.value === 's3') {
    lines.push('', '# External S3-compatible storage (AWS S3 / R2 / OVH / Scaleway)')
    lines.push('CORTEN_S3_ENDPOINT=https://s3.eu-west-3.amazonaws.com')
    lines.push('CORTEN_S3_BUCKET=corten-prod-files')
    lines.push('CORTEN_S3_ACCESS_KEY=<access_key>')
    lines.push('CORTEN_S3_SECRET_KEY=<secret_key>')
  }
  else {
    lines.push('', '# Storage omitted -> metadata-only dev mode')
  }

  if (cfgEdition.value !== 'airgap' && (cfgExtras.value === 'resend' || cfgExtras.value === 'full')) {
    lines.push('', '# Transactional email (Resend — omit for console log mode)')
    lines.push('CORTEN_RESEND_API_KEY=re_xxxxxxxx')
    lines.push('CORTEN_MAIL_FROM="Corten <no-reply@your-domain.com>"')
    lines.push('CORTEN_APP_RESET_URL=https://app.your-domain.com/reset')
  }

  if (cfgEdition.value !== 'airgap' && cfgExtras.value === 'full') {
    lines.push('', '# OAuth 2.0 providers (all optional)')
    lines.push('CORTEN_OAUTH_GOOGLE_CLIENTS=<client_id>.apps.googleusercontent.com')
    lines.push('CORTEN_OAUTH_APPLE_CLIENTS=com.example.app.signin')
    lines.push('CORTEN_OAUTH_GITHUB_CLIENT_ID=<github_client_id>')
    lines.push('CORTEN_OAUTH_GITHUB_CLIENT_SECRET=<github_client_secret>')
  }

  return lines.join('\n')
})

async function copyGeneratedEnv() {
  await navigator.clipboard.writeText(generatedEnv.value)
  envCopied.value = true
  setTimeout(() => (envCopied.value = false), 1500)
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
  <DocsShell :raw-body="true" :toc="toc" edit-path="app/pages/docs/editions.vue">
    <!-- BREADCRUMB & RUNTIME STATUS BANNER -->
    <div id="overview" class="mb-space-md flex scroll-mt-24 flex-wrap items-center justify-between gap-space-sm pt-space-xs">
      <div class="flex flex-wrap items-center gap-space-xs font-label-caps text-label-caps uppercase tracking-wider text-text-muted">
        <NuxtLink to="/docs" class="text-on-surface-variant transition-colors hover:text-on-surface">Docs</NuxtLink>
        <span>/</span>
        <span>Deployment &amp; Infrastructure</span>
        <span>/</span>
        <span class="text-rust-light">Self-Hosting &amp; Docker Compose</span>
      </div>
      <div class="flex items-center gap-space-xs rounded bg-surface-container-high px-space-sm py-1 font-code-inline text-code-inline text-amber-spark shadow-sm">
        <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-spark" />
        <span>DOCKER COMPOSE :: COMMUNITY &amp; CLOUD EDITIONS</span>
      </div>
    </div>

    <!-- TITLE & SUBTITLE SECTION -->
    <div class="relative mb-space-xl">
      <div class="flex flex-col gap-space-sm">
        <div class="inline-flex items-center gap-space-xs font-label-caps text-label-caps uppercase tracking-widest text-rust-light">
          <span>▌_</span>
          <span>Single Binary · Open Core Infrastructure</span>
        </div>
        <h1 class="font-headline-lg text-headline-lg tracking-tight text-text-primary">
          Self-Hosting &amp; Docker Compose
        </h1>
        <p class="max-w-4xl font-body-lg text-body-lg text-on-surface-variant">
          Deploy Corten's single compiled binary alongside PostgreSQL 16, MinIO (S3) and Caddy TLS on any Linux VPS or private cluster. The Apache-2.0 Community edition enforces zero quotas and zero telemetry.
        </p>
      </div>

      <!-- TECHNICAL BADGES STRIP -->
      <div class="mt-space-lg grid grid-cols-2 gap-space-sm md:grid-cols-4">
        <div class="flex flex-col rounded bg-surface-container-low p-space-sm shadow-sm">
          <span class="font-label-caps text-label-caps text-text-muted">CORE STACK</span>
          <span class="mt-0.5 truncate font-code-inline text-code-inline text-text-primary">1 Binary + Postgres 16 + MinIO</span>
        </div>
        <div class="flex flex-col rounded bg-surface-container-low p-space-sm shadow-sm">
          <span class="font-label-caps text-label-caps text-text-muted">EDITION BOUNDARY</span>
          <span class="mt-0.5 font-code-inline text-code-inline text-amber-spark">--features self-hosted</span>
        </div>
        <div class="flex flex-col rounded bg-surface-container-low p-space-sm shadow-sm">
          <span class="font-label-caps text-label-caps text-text-muted">COMMUNITY QUOTAS</span>
          <span class="mt-0.5 font-code-inline text-code-inline text-text-primary">None (Redis optional)</span>
        </div>
        <div class="flex flex-col rounded bg-surface-container-low p-space-sm shadow-sm">
          <span class="font-label-caps text-label-caps text-text-muted">TELEMETRY</span>
          <span class="mt-0.5 font-code-inline text-code-inline text-rust-light">0 Outbound Pings</span>
        </div>
      </div>

      <!-- QUICK ACTIONS & CLI STRIP -->
      <div class="mt-space-lg flex flex-wrap items-center gap-space-md">
        <div class="flex min-w-[280px] max-w-xl flex-1 items-center gap-space-sm rounded bg-surface-container-lowest px-space-md py-2 font-code-inline text-code-inline text-text-primary shadow-sm">
          <span class="font-bold text-rust-light">$</span>
          <span class="truncate text-on-surface">{{ quickCloneCmd }}</span>
          <button
            type="button"
            class="ml-auto shrink-0 cursor-pointer font-label-caps text-label-caps uppercase text-amber-spark transition-colors hover:text-text-primary"
            @click="copyQuickClone"
          >{{ quickCopied ? 'COPIED' : 'COPY' }}</button>
        </div>
        <div class="flex items-center gap-space-sm">
          <a
            href="#quickstart"
            class="flex items-center gap-space-xs rounded bg-primary-container px-space-md py-2 font-label-md text-label-md text-on-primary-container shadow-sm transition-colors hover:bg-rust-light"
          >
            <span>▶</span>
            <span>Deploy Compose Stack</span>
          </a>
          <a
            href="#configurator"
            class="flex items-center gap-space-xs rounded bg-surface-container-high px-space-md py-2 font-label-md text-label-md text-on-surface shadow-sm transition-colors hover:bg-surface-bright"
          >
            <span>⚙</span>
            <span>.env Configurator</span>
          </a>
        </div>
      </div>
    </div>

    <!-- TOP THREE METRIC CARDS -->
    <div class="mb-space-2xl grid grid-cols-1 gap-space-md md:grid-cols-3">
      <div class="relative flex flex-col justify-between overflow-hidden rounded bg-charcoal-surface p-space-lg shadow-md">
        <div class="mb-space-sm flex items-center justify-between">
          <span class="font-label-caps text-label-caps text-text-muted">COMMUNITY EDITION</span>
          <div class="flex h-8 w-8 items-center justify-center rounded bg-surface-container-lowest font-code-inline text-[18px] text-rust-light">
            ◈
          </div>
        </div>
        <div>
          <div class="font-headline-lg text-headline-lg font-bold tracking-tight text-text-primary">Apache-2.0</div>
          <div class="mt-space-xs font-body-md text-body-md text-on-surface-variant">
            Full core included: <strong class="text-text-primary">Auth, Data + Rules, Realtime WS, Messaging + Presence, Encrypted Storage</strong> — zero quotas.
          </div>
        </div>
        <div class="mt-space-md flex items-center gap-space-xs pt-space-xs font-code-inline text-code-inline text-text-muted">
          <span class="text-amber-spark">✓</span>
          <span>Same schema &amp; API as Cloud</span>
        </div>
      </div>

      <div class="relative flex flex-col justify-between overflow-hidden rounded bg-charcoal-surface p-space-lg shadow-md">
        <div class="mb-space-sm flex items-center justify-between">
          <span class="font-label-caps text-label-caps text-text-muted">COMPILE-TIME FRONTIER</span>
          <div class="flex h-8 w-8 items-center justify-center rounded bg-surface-container-lowest font-code-inline text-[18px] text-amber-spark">
            🛡
          </div>
        </div>
        <div>
          <div class="font-headline-lg text-headline-lg font-bold tracking-tight text-text-primary">#[cfg] Gate</div>
          <div class="mt-space-xs font-body-md text-body-md text-on-surface-variant">
            Push &amp; Cloud usage modules are <strong class="text-text-primary">not compiled</strong> in self-hosted (<code class="font-code-inline text-amber-spark">404</code>) — enforced in CI by <code class="font-code-inline text-rust-light">edition_frontier.rs</code>.
          </div>
        </div>
        <div class="mt-space-md flex items-center gap-space-xs pt-space-xs font-code-inline text-code-inline text-text-muted">
          <span class="text-amber-spark">⚡</span>
          <span>No runtime bypass flags</span>
        </div>
      </div>

      <div class="relative flex flex-col justify-between overflow-hidden rounded bg-charcoal-surface p-space-lg shadow-md">
        <div class="mb-space-sm flex items-center justify-between">
          <span class="font-label-caps text-label-caps text-text-muted">PORTABLE STACK</span>
          <div class="flex h-8 w-8 items-center justify-center rounded bg-surface-container-lowest font-code-inline text-[18px] text-rust-light">
            ▦
          </div>
        </div>
        <div>
          <div class="font-headline-lg text-headline-lg font-bold tracking-tight text-text-primary">4 Services</div>
          <div class="mt-space-xs font-body-md text-body-md text-on-surface-variant">
            PostgreSQL 16, MinIO S3, <code class="font-code-inline text-amber-spark">corten-server</code> and Caddy TLS 1.3 (vs 14+ containers on Supabase) + optional PgAdmin.
          </div>
        </div>
        <div class="mt-space-md flex items-center gap-space-xs pt-space-xs font-code-inline text-code-inline text-text-muted">
          <span class="text-amber-spark">✓</span>
          <span>Configurable ports via .env</span>
        </div>
      </div>
    </div>

    <!-- SECTION 01 // QUICKSTART DEPLOYMENT -->
    <section id="quickstart" class="mb-space-3xl scroll-mt-24">
      <div class="mb-space-md flex flex-col gap-space-xs">
        <div class="font-label-caps text-label-caps uppercase tracking-widest text-rust-light">Section 01 // Quickstart Deployment</div>
        <h2 class="font-headline-md text-headline-md text-text-primary">60-Second Quickstart &amp; Compose Stack</h2>
        <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
          Boot the exact production stack from <code class="font-code-inline text-amber-spark">corten-backend</code> with PostgreSQL 16, MinIO S3, automatic migrations, and Caddy reverse-proxy TLS.
        </p>
      </div>

      <div class="overflow-hidden rounded bg-code-surface shadow-xl">
        <div class="flex flex-wrap items-center justify-between gap-space-xs bg-surface-container-lowest px-space-md py-space-sm">
          <div class="flex flex-wrap items-center gap-space-xs">
            <button
              v-for="tab in (['compose', 'community', 'systemd', 'k8s'] as DeployTab[])"
              :key="tab"
              type="button"
              class="flex cursor-pointer items-center gap-space-xs rounded px-space-sm py-1 font-code-inline text-code-inline transition-colors"
              :class="activeDeployTab === tab
                ? 'bg-surface-container text-text-primary'
                : 'text-text-muted hover:text-text-primary'"
              @click="activeDeployTab = tab"
            >{{ deploySnippets[tab].label }}</button>
          </div>
          <div class="flex items-center gap-space-sm">
            <span class="hidden items-center gap-1 font-label-caps text-label-caps text-text-muted sm:inline-flex">
              <span class="h-1.5 w-1.5 animate-ping rounded-full bg-amber-spark" />
              {{ deploySnippets[activeDeployTab].lang }}
            </span>
            <button
              type="button"
              class="cursor-pointer rounded bg-surface-container px-2 py-1 font-label-caps text-[10px] text-on-surface-variant transition-colors hover:text-text-primary"
              @click="copyDeploySnippet"
            >{{ deployCopied ? 'COPIED' : 'COPY' }}</button>
          </div>
        </div>

        <div class="overflow-x-auto p-space-lg font-code-inline text-code-inline leading-relaxed text-on-surface">
          <pre><code class="text-text-primary">{{ deploySnippets[activeDeployTab].code }}</code></pre>
        </div>

        <!-- Boot Log Output -->
        <div class="flex flex-col gap-space-xs bg-surface-container-lowest p-space-md font-code-inline text-code-inline">
          <div class="flex items-center justify-between text-body-sm text-text-muted">
            <span>EXPECTED BOOT OUTPUT</span>
            <span class="text-amber-spark">GET /healthz → ok</span>
          </div>
          <div class="rounded bg-code-surface p-space-sm font-code-inline text-body-sm leading-normal text-on-surface-variant">
            <div class="text-on-surface">INFO corten_server: database connection established</div>
            <div class="text-on-surface">INFO corten_server: migrations applied</div>
            <div class="text-on-surface">INFO corten_server::realtime: LISTEN doc_change established</div>
            <div class="text-on-surface">INFO corten_server: s3 bucket ready bucket=corten</div>
            <div class="font-semibold text-amber-spark">INFO corten_server: corten-server listening on 0.0.0.0:8080</div>
          </div>
        </div>
      </div>
    </section>

    <!-- SECTION 02 // EDITIONS MATRIX & HOST HARDENING -->
    <section id="tuning" class="mb-space-3xl scroll-mt-24">
      <div class="mb-space-md flex flex-col gap-space-xs">
        <div class="font-label-caps text-label-caps uppercase tracking-widest text-rust-light">Section 02 // Editions &amp; Hardening</div>
        <h2 class="font-headline-md text-headline-md text-text-primary">Edition Matrix &amp; Production Host Hardening</h2>
        <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
          Exact feature boundary between the Apache-2.0 Community binary and Cloud / Enterprise editions, plus recommended host configuration.
        </p>
      </div>

      <!-- Edition Matrix Table -->
      <div class="mb-space-lg overflow-x-auto rounded bg-surface-container-low shadow-sm">
        <table class="w-full text-left font-body-sm text-body-sm">
          <thead class="bg-surface-container-lowest font-label-caps text-label-caps text-text-muted">
            <tr>
              <th class="px-space-md py-space-sm">CAPABILITY</th>
              <th class="px-space-md py-space-sm text-rust-light">COMMUNITY (SELF-HOSTED)</th>
              <th class="px-space-md py-space-sm text-amber-spark">CLOUD / ENTERPRISE</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in editionMatrix"
              :key="row.feature"
              class="border-t border-surface-container-high/40 transition-colors hover:bg-primary/5"
            >
              <td class="px-space-md py-2.5 text-text-primary">{{ row.feature }}</td>
              <td class="px-space-md py-2.5 font-code-inline font-bold" :class="row.community ? 'text-amber-spark' : 'text-steel-accent'">
                {{ row.community ? '✓ Included' : '✗ Cloud only (404)' }}
              </td>
              <td class="px-space-md py-2.5 font-code-inline font-bold text-amber-spark">
                {{ row.cloud ? '✓ Included' : '—' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 3 Hardening Cards -->
      <div class="mb-space-lg grid grid-cols-1 gap-space-md md:grid-cols-3">
        <div class="flex flex-col justify-between rounded bg-charcoal-surface p-space-md shadow-md">
          <div>
            <div class="mb-space-xs flex items-center gap-space-xs font-label-caps text-label-caps uppercase text-rust-light">
              <span>PORT MAPPING</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">Configurable Ports (.env)</h3>
            <p class="font-body-sm text-body-sm text-on-surface-variant">
              Avoid conflicts with local Postgres (5432) or Redis (6379) by customizing external compose ports in <code class="font-code-inline text-text-primary">.env</code>.
            </p>
          </div>
          <div class="mt-space-md rounded bg-surface-container-lowest p-space-xs font-code-inline text-body-sm text-amber-spark">
            PG_EXTERNAL_PORT=5433<br>
            REDIS_EXTERNAL_PORT=6380<br>
            MINIO_API_EXTERNAL_PORT=9002
          </div>
        </div>

        <div class="flex flex-col justify-between rounded bg-charcoal-surface p-space-md shadow-md">
          <div>
            <div class="mb-space-xs flex items-center gap-space-xs font-label-caps text-label-caps uppercase text-rust-light">
              <span>SECRETS</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">JWT &amp; Master Key Rotation</h3>
            <p class="font-body-sm text-body-sm text-on-surface-variant">
              Always generate 256-bit random secrets before first boot. Keep <code class="font-code-inline text-text-primary">CORTEN_ENCRYPTION_MASTER_KEY</code> backed up — it derives all per-project file &amp; credential keys.
            </p>
          </div>
          <div class="mt-space-md rounded bg-surface-container-lowest p-space-xs font-code-inline text-body-sm text-amber-spark">
            openssl rand -hex 32
          </div>
        </div>

        <div class="flex flex-col justify-between rounded bg-charcoal-surface p-space-md shadow-md">
          <div>
            <div class="mb-space-xs flex items-center gap-space-xs font-label-caps text-label-caps uppercase text-rust-light">
              <span>SOCKETS &amp; TLS</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">File Descriptors &amp; Caddy TLS</h3>
            <p class="font-body-sm text-body-sm text-on-surface-variant">
              Raise <code class="font-code-inline text-text-primary">nofile</code> limits for high WebSocket concurrency and let Caddy handle automatic Let's Encrypt TLS 1.3 + <code class="font-code-inline text-text-primary">wss://</code> upgrades.
            </p>
          </div>
          <div class="mt-space-md rounded bg-surface-container-lowest p-space-xs font-code-inline text-body-sm text-amber-spark">
            CORTEN_DOMAIN=api.example.com
          </div>
        </div>
      </div>

      <!-- Sysctl Snippet -->
      <div class="rounded bg-surface-container-low p-space-md shadow-sm">
        <div class="mb-space-xs flex items-center justify-between font-label-caps text-label-caps text-text-muted">
          <span>RECOMMENDED LINUX HOST TUNING: /etc/sysctl.d/99-corten.conf</span>
          <button
            type="button"
            class="cursor-pointer uppercase text-amber-spark transition-colors hover:text-text-primary"
            @click="copySysctl"
          >{{ sysctlCopied ? 'COPIED' : 'COPY FILE' }}</button>
        </div>
        <pre class="overflow-x-auto rounded bg-code-surface p-space-sm font-code-inline text-code-inline text-on-surface"><code>{{ sysctlText }}</code></pre>
      </div>
    </section>

    <!-- SECTION 03 // INTERACTIVE .ENV CONFIGURATOR -->
    <section id="configurator" class="mb-space-3xl scroll-mt-24">
      <div class="mb-space-md flex flex-col gap-space-xs">
        <div class="font-label-caps text-label-caps uppercase tracking-widest text-rust-light">Section 03 // Interactive Configurator</div>
        <h2 class="font-headline-md text-headline-md text-text-primary">Interactive Self-Hosting .env Configurator</h2>
        <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
          Pick your edition, S3 backend and integrations to generate a ready-to-paste <code class="font-code-inline text-amber-spark">.env</code> using exact <code class="font-code-inline text-on-surface">corten-backend</code> variable names.
        </p>
      </div>

      <div class="grid grid-cols-1 gap-space-lg rounded bg-charcoal-surface p-space-lg shadow-xl lg:grid-cols-12">
        <!-- Left Config Controls (6 Cols) -->
        <div class="flex flex-col gap-space-lg lg:col-span-6">
          <div>
            <label class="mb-space-xs block font-label-caps text-label-caps uppercase text-text-muted">1. Target Edition</label>
            <div class="grid grid-cols-1 gap-space-xs sm:grid-cols-3">
              <button
                type="button"
                class="cursor-pointer rounded p-space-sm text-left transition-all"
                :class="cfgEdition === 'community' ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container-high text-on-surface hover:bg-surface-bright'"
                @click="cfgEdition = 'community'"
              >
                <div class="font-label-md text-label-md font-bold">Community</div>
                <div class="mt-0.5 font-body-sm text-body-sm opacity-80">0 quotas · Apache-2.0</div>
              </button>
              <button
                type="button"
                class="cursor-pointer rounded p-space-sm text-left transition-all"
                :class="cfgEdition === 'cloud' ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container-high text-on-surface hover:bg-surface-bright'"
                @click="cfgEdition = 'cloud'"
              >
                <div class="font-label-md text-label-md font-bold">Cloud / Full</div>
                <div class="mt-0.5 font-body-sm text-body-sm opacity-80">Redis + Push + Crypto</div>
              </button>
              <button
                type="button"
                class="cursor-pointer rounded p-space-sm text-left transition-all"
                :class="cfgEdition === 'airgap' ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container-high text-on-surface hover:bg-surface-bright'"
                @click="cfgEdition = 'airgap'"
              >
                <div class="font-label-md text-label-md font-bold">Air-Gapped</div>
                <div class="mt-0.5 font-body-sm text-body-sm opacity-80">Offline · No WAN calls</div>
              </button>
            </div>
          </div>

          <div>
            <label class="mb-space-xs block font-label-caps text-label-caps uppercase text-text-muted">2. Object Storage Backend</label>
            <div class="grid grid-cols-1 gap-space-xs sm:grid-cols-3">
              <button
                type="button"
                class="cursor-pointer rounded p-space-sm text-left transition-all"
                :class="cfgStorage === 'minio' ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container-high text-on-surface hover:bg-surface-bright'"
                @click="cfgStorage = 'minio'"
              >
                <div class="font-label-md text-label-md font-bold">MinIO (Docker)</div>
                <div class="mt-0.5 font-body-sm text-body-sm opacity-80">Local :9002</div>
              </button>
              <button
                type="button"
                class="cursor-pointer rounded p-space-sm text-left transition-all"
                :class="cfgStorage === 's3' ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container-high text-on-surface hover:bg-surface-bright'"
                @click="cfgStorage = 's3'"
              >
                <div class="font-label-md text-label-md font-bold">External S3 / R2</div>
                <div class="mt-0.5 font-body-sm text-body-sm opacity-80">AWS / OVH / R2</div>
              </button>
              <button
                type="button"
                class="cursor-pointer rounded p-space-sm text-left transition-all"
                :class="cfgStorage === 'dev' ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container-high text-on-surface hover:bg-surface-bright'"
                @click="cfgStorage = 'dev'"
              >
                <div class="font-label-md text-label-md font-bold">Metadata-Only</div>
                <div class="mt-0.5 font-body-sm text-body-sm opacity-80">Local dev only</div>
              </button>
            </div>
          </div>

          <div>
            <label class="mb-space-xs block font-label-caps text-label-caps uppercase text-text-muted">3. Email &amp; OAuth Integrations</label>
            <div class="grid grid-cols-1 gap-space-xs sm:grid-cols-3">
              <button
                type="button"
                class="cursor-pointer rounded p-space-sm text-left transition-all"
                :class="cfgExtras === 'minimal' ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container-high text-on-surface hover:bg-surface-bright'"
                @click="cfgExtras = 'minimal'"
              >
                <div class="font-label-md text-label-md font-bold">Log-Only Dev</div>
                <div class="mt-0.5 font-body-sm text-body-sm opacity-80">Emails printed to log</div>
              </button>
              <button
                type="button"
                class="cursor-pointer rounded p-space-sm text-left transition-all"
                :class="cfgExtras === 'resend' ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container-high text-on-surface hover:bg-surface-bright'"
                @click="cfgExtras = 'resend'"
              >
                <div class="font-label-md text-label-md font-bold">Resend Email</div>
                <div class="mt-0.5 font-body-sm text-body-sm opacity-80">Reset / Verify / KYC</div>
              </button>
              <button
                type="button"
                class="cursor-pointer rounded p-space-sm text-left transition-all"
                :class="cfgExtras === 'full' ? 'bg-primary-container text-on-primary-container' : 'bg-surface-container-high text-on-surface hover:bg-surface-bright'"
                @click="cfgExtras = 'full'"
              >
                <div class="font-label-md text-label-md font-bold">Resend + OAuth</div>
                <div class="mt-0.5 font-body-sm text-body-sm opacity-80">Google · Apple · GitHub</div>
              </button>
            </div>
          </div>
        </div>

        <!-- Right Output Specs & .env (6 Cols) -->
        <div class="flex min-w-0 flex-col justify-between rounded bg-surface-container-lowest p-space-md lg:col-span-6">
          <div class="min-w-0">
            <div class="mb-space-sm flex flex-wrap items-center justify-between gap-2 pb-space-xs">
              <span class="font-label-caps text-label-caps text-amber-spark">BUILD &amp; HOST PROFILE</span>
              <span class="font-code-inline text-code-inline text-text-muted">{{ recommendedProfile.tier }}</span>
            </div>

            <div class="mb-space-md grid grid-cols-1 gap-space-xs sm:grid-cols-2">
              <div class="rounded bg-surface-container-low p-space-xs">
                <div class="font-label-caps text-label-caps text-text-muted">BUILD COMMAND</div>
                <div class="truncate font-code-inline text-[12px] font-bold text-text-primary">{{ recommendedProfile.buildFlag }}</div>
              </div>
              <div class="rounded bg-surface-container-low p-space-xs">
                <div class="font-label-caps text-label-caps text-text-muted">REDIS</div>
                <div class="truncate font-code-inline text-[12px] font-bold text-amber-spark">{{ recommendedProfile.redis }}</div>
              </div>
            </div>

            <div class="mb-1 flex items-center justify-between font-label-caps text-label-caps text-text-muted">
              <span>GENERATED .env CONFIGURATION</span>
              <button
                type="button"
                class="cursor-pointer font-label-caps text-label-caps uppercase text-amber-spark transition-colors hover:text-text-primary"
                @click="copyGeneratedEnv"
              >{{ envCopied ? 'COPIED!' : 'COPY .ENV' }}</button>
            </div>
            <pre class="max-h-64 overflow-auto rounded bg-code-surface p-space-sm font-code-inline text-[12px] leading-relaxed text-on-surface"><code>{{ generatedEnv }}</code></pre>
          </div>
          <div class="mt-space-md flex items-center justify-between pt-space-xs text-body-sm text-text-muted">
            <span>{{ recommendedProfile.ram }}</span>
            <span class="font-code-inline text-rust-light">Linux x86_64 / arm64</span>
          </div>
        </div>
      </div>
    </section>

    <!-- SECTION 04 // OPS & CONSOLE ENDPOINTS -->
    <section id="endpoints" class="mb-space-3xl scroll-mt-24">
      <div class="mb-space-md flex flex-col gap-space-xs">
        <div class="font-label-caps text-label-caps uppercase tracking-widest text-rust-light">Section 04 // API Reference</div>
        <h2 class="font-headline-md text-headline-md text-text-primary">Health, Projects &amp; Edition Endpoints (8 Routes)</h2>
        <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
          Core healthcheck, project provisioning, profile and Cloud-only usage routes. <strong class="text-text-primary">Click any row</strong> to inspect URL, method, required/optional headers, params, body fields, response and error codes.
        </p>
      </div>

      <div class="overflow-x-auto rounded bg-surface-container-low shadow-sm">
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
              v-for="ep in selfHostEndpoints"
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

    <!-- SECTION 05 // AIR-GAPPED & BACKUPS -->
    <section id="airgap" class="mb-space-3xl scroll-mt-24">
      <div class="mb-space-md flex flex-col gap-space-xs">
        <div class="font-label-caps text-label-caps uppercase tracking-widest text-rust-light">Section 05 // Strict Isolation</div>
        <h2 class="font-headline-md text-headline-md text-text-primary">Air-Gapped Deployments &amp; Portable Backups</h2>
        <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
          Corten emits zero phone-home requests and stores all state in standard PostgreSQL 16 + MinIO/S3 — backing up or moving between Self-Hosted and Cloud uses standard tooling.
        </p>
      </div>

      <div class="grid grid-cols-1 gap-space-md md:grid-cols-3">
        <div class="flex flex-col justify-between rounded bg-charcoal-surface p-space-lg shadow-md">
          <div>
            <div class="mb-space-sm flex h-10 w-10 items-center justify-center rounded bg-surface-container-lowest font-code-inline text-[20px] text-amber-spark">
              ⊘
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">Zero Outbound Telemetry</h3>
            <p class="font-body-md text-body-md text-on-surface-variant">
              No analytics pings, no update checks, no license server phone-home. Outbound traffic only occurs if you configure Resend, OAuth or Cloud Push providers.
            </p>
          </div>
          <div class="mt-space-md rounded bg-surface-container-lowest p-space-xs font-code-inline text-body-sm text-text-muted">
            0 telemetry endpoints in binary
          </div>
        </div>

        <div class="flex flex-col justify-between rounded bg-charcoal-surface p-space-lg shadow-md">
          <div>
            <div class="mb-space-sm flex h-10 w-10 items-center justify-center rounded bg-surface-container-lowest font-code-inline text-[20px] text-rust-light">
              ▣
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">Offline Image Tarball</h3>
            <p class="font-body-md text-body-md text-on-surface-variant">
              Export your locally built image for air-gapped networks or private mirror registries:
            </p>
          </div>
          <div class="mt-space-md overflow-x-auto rounded bg-surface-container-lowest p-space-xs font-code-inline text-body-sm text-amber-spark">
            docker save corten-server | gzip &gt; corten.tar.gz
          </div>
        </div>

        <div class="flex flex-col justify-between rounded bg-charcoal-surface p-space-lg shadow-md">
          <div>
            <div class="mb-space-sm flex h-10 w-10 items-center justify-center rounded bg-surface-container-lowest font-code-inline text-[20px] text-amber-spark">
              ⚿
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">Standard Postgres + S3 Backups</h3>
            <p class="font-body-sm text-body-sm text-on-surface-variant">
              Use <code class="font-code-inline text-text-primary">pg_dump</code> for your database and <code class="font-code-inline text-text-primary">mc mirror</code> for MinIO blobs. Keep <code class="font-code-inline text-text-primary">CORTEN_ENCRYPTION_MASTER_KEY</code> safely stored alongside your backup.
            </p>
          </div>
          <div class="mt-space-md overflow-x-auto rounded bg-surface-container-lowest p-space-xs font-code-inline text-body-sm text-text-muted">
            pg_dump -Fc -U corten corten &gt; backup.dump
          </div>
        </div>
      </div>
    </section>

    <!-- SECTION 06 // NEXT STEPS & FEEDBACK -->
    <section id="next-steps" class="mb-space-2xl scroll-mt-24">
      <div class="mb-space-xs font-label-caps text-label-caps uppercase tracking-widest text-rust-light">Section 06 // Next Steps</div>
      <h2 class="mb-space-md font-headline-md text-headline-md text-text-primary">Related Documentation</h2>

      <div class="mb-space-xl grid grid-cols-1 gap-space-md md:grid-cols-3">
        <NuxtLink to="/docs/auth" class="group flex flex-col justify-between rounded bg-surface-container-low p-space-md shadow-sm transition-all hover:bg-surface-container">
          <div>
            <div class="mb-space-xs flex items-center justify-between">
              <span class="font-label-caps text-label-caps text-text-muted">IDENTITY</span>
              <span class="text-rust-light transition-transform group-hover:translate-x-1">→</span>
            </div>
            <h3 class="font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-amber-spark">Authentication System</h3>
            <p class="mt-space-xs font-body-sm text-body-sm text-on-surface-variant">
              All 22 Level 1 (Console) and Level 2 (End-User) auth endpoints + OAuth Google, Apple &amp; GitHub setup.
            </p>
          </div>
          <div class="mt-space-md font-code-inline text-body-sm text-rust-light">/docs/auth</div>
        </NuxtLink>

        <NuxtLink to="/docs/data" class="group flex flex-col justify-between rounded bg-surface-container-low p-space-md shadow-sm transition-all hover:bg-surface-container">
          <div>
            <div class="mb-space-xs flex items-center justify-between">
              <span class="font-label-caps text-label-caps text-text-muted">DATA &amp; REALTIME</span>
              <span class="text-rust-light transition-transform group-hover:translate-x-1">→</span>
            </div>
            <h3 class="font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-amber-spark">Real-Time Database</h3>
            <p class="mt-space-xs font-body-sm text-body-sm text-on-surface-variant">
              JSONB queries, declarative security rules, and WebSocket LISTEN/NOTIFY protocol frames.
            </p>
          </div>
          <div class="mt-space-md font-code-inline text-body-sm text-rust-light">/docs/data</div>
        </NuxtLink>

        <NuxtLink to="/docs/storage" class="group flex flex-col justify-between rounded bg-surface-container-low p-space-md shadow-sm transition-all hover:bg-surface-container">
          <div>
            <div class="mb-space-xs flex items-center justify-between">
              <span class="font-label-caps text-label-caps text-text-muted">ENCRYPTED FILES</span>
              <span class="text-rust-light transition-transform group-hover:translate-x-1">→</span>
            </div>
            <h3 class="font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-amber-spark">Storage &amp; S3</h3>
            <p class="mt-space-xs font-body-sm text-body-sm text-on-surface-variant">
              Configure MinIO or external S3 buckets with per-project AES-256-GCM encryption and HMAC URLs.
            </p>
          </div>
          <div class="mt-space-md font-code-inline text-body-sm text-rust-light">/docs/storage</div>
        </NuxtLink>
      </div>

      <!-- FEEDBACK WIDGET -->
      <div class="flex flex-col items-center justify-between gap-space-md rounded bg-surface-container-lowest p-space-md shadow-sm sm:flex-row">
        <div class="flex items-center gap-space-sm">
          <span class="text-amber-spark">👍</span>
          <span class="font-body-md text-body-md text-on-surface">Was this self-hosting guide helpful to your deployment?</span>
        </div>
        <div v-if="feedbackGiven" class="font-label-md text-label-md text-amber-spark">
          ✓ Thank you for your feedback!
        </div>
        <div v-else class="flex items-center gap-space-xs">
          <button
            type="button"
            class="cursor-pointer rounded bg-surface-container-high px-space-md py-1.5 font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-bright"
            @click="feedbackGiven = true"
          >Yes</button>
          <button
            type="button"
            class="cursor-pointer rounded bg-surface-container-high px-space-md py-1.5 font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-bright"
            @click="feedbackGiven = true"
          >No</button>
          <a
            href="https://github.com/yannick20/corten-site/blob/main/app/pages/docs/editions.vue"
            target="_blank"
            rel="noopener noreferrer"
            class="flex items-center gap-1 rounded px-space-md py-1.5 font-label-md text-label-md text-rust-light transition-colors hover:text-amber-spark"
          >
            <span>✎</span>
            <span>Edit on GitHub</span>
          </a>
        </div>
      </div>
    </section>
  </DocsShell>
</template>
