<script setup lang="ts">
useHead({ title: 'Changelog & Release Notes — Corten' })

type FilterKey = 'all' | 'engine' | 'sdk' | 'security' | 'console'
type ChangeType = 'NEW' | 'IMPROVED' | 'SECURITY' | 'FIXED'

interface ReleaseItem {
  type: ChangeType
  text: string
  code?: string
}

interface ReleaseEntry {
  id: string
  version: string
  date: string
  shortDate: string
  latest?: boolean
  badge: string
  categories: Exclude<FilterKey, 'all'>[]
  title: string
  items: ReleaseItem[]
  command?: string
}

const filters: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'All Releases' },
  { key: 'engine', label: 'Rust Engine' },
  { key: 'sdk', label: 'SDKs' },
  { key: 'security', label: 'Security' },
  { key: 'console', label: 'Console' },
]

const releases: ReleaseEntry[] = [
  {
    id: 'v1-1-0',
    version: 'v1.1.0',
    date: 'Dec 3, 2026',
    shortDate: 'Dec 3',
    latest: true,
    badge: 'EDGE & CRON',
    categories: ['engine', 'sdk', 'console'],
    title: 'Cron Jobs (all editions) & Edge Functions (embedded Boa JS sandbox)',
    items: [
      {
        type: 'NEW',
        text: 'Cron Jobs & Scheduled Tasks in every edition: 5-field UTC expressions, HTTP webhook or Edge Function targets, headers sealed AES-256-GCM, SKIP LOCKED worker (5s tick) with exponential retries and full run history (/console/cron, /v1/cron).',
      },
      {
        type: 'NEW',
        text: 'Edge Functions (Cloud/Enterprise): JavaScript handlers executed inside an embedded Boa sandbox — fresh interpreter per invocation, timeout + loop limits, secrets sealed per project exposed via ctx.env, console.* capture and versioned deploys (/console/functions, /v1/functions/{name}).',
      },
      {
        type: 'IMPROVED',
        text: 'All three official SDKs gained cron & functions modules with a shared console token API (setConsoleToken): @corten/sdk, corten-sdk (Python, mypy --strict) and corten_sdk_flutter.',
      },
      {
        type: 'SECURITY',
        text: 'Edition frontier extended: functions routes are compile-time absent from the Community binary (404), verified by tests/edition_frontier.rs; cross-tenant isolation covered by the 8-test intrusion suite.',
      },
    ],
    command: 'docker compose pull && docker compose up -d',
  },
  {
    id: 'v1-0-0',
    version: 'v1.0.0',
    date: 'Dec 3, 2026',
    shortDate: 'Dec 3',
    badge: 'ENGINE & SDKS',
    categories: ['engine', 'sdk'],
    title: 'Official Multi-Language SDKs & Community / Cloud Edition Frontier',
    items: [
      {
        type: 'NEW',
        text: 'Released official client SDKs with unit & live E2E test suites: @corten/sdk (TypeScript, 0 runtime deps), corten-sdk (Python asyncio + httpx, mypy --strict), and corten_sdk_flutter (StreamBuilder-ready Dart).',
      },
      {
        type: 'NEW',
        text: 'Compile-time edition frontier (--features self-hosted) gates Push Notifications and per-collection document encryption to Cloud/Enterprise, verified by tests/edition_frontier.rs in CI.',
      },
      {
        type: 'IMPROVED',
        text: 'Complete interactive API reference across Auth (22 routes), Real-Time Database & WebSocket Hub (9 routes), Presence & Messaging (8 routes), Push (8 routes), Storage (3 routes), and Self-Hosting (8 routes).',
      },
    ],
    command: 'docker compose pull && docker compose up -d',
  },
  {
    id: 'v0-9-4',
    version: 'v0.9.4',
    date: 'Nov 28, 2026',
    shortDate: 'Nov 28',
    badge: 'ENGINE & PUSH',
    categories: ['engine', 'console'],
    title: 'GitHub OAuth 2.0, Multi-Tab Presence, Read Receipts & Rule-Triggered Pushes',
    items: [
      {
        type: 'NEW',
        text: 'Added GitHub Authorization Code OAuth 2.0 server exchange alongside Google and Apple ID token (JWKS RS256) verification.',
      },
      {
        type: 'NEW',
        text: 'Ref-counted multi-tab online presence (GET /v1/presence + live WebSocket presence events) and conversation delivery/read receipts (POST /v1/conversations/{id}/read).',
      },
      {
        type: 'NEW',
        text: 'Declarative rule-based push triggers (PUT /console/push/triggers) supporting {{field}}, nested {{nested/path}}, {{doc_id}}, and the conversations pseudo-collection.',
      },
      {
        type: 'FIXED',
        text: 'Resolved Web Push 403 VAPID mismatch when browsers reused a stale PushSubscription after a project VAPID key reset.',
      },
    ],
  },
  {
    id: 'v0-9-3',
    version: 'v0.9.3',
    date: 'Nov 21, 2026',
    shortDate: 'Nov 21',
    badge: 'SECURITY',
    categories: ['security', 'engine'],
    title: 'Multi-Tenant Intrusion Suite & Atomic Redis Quota Consolidation',
    items: [
      {
        type: 'SECURITY',
        text: 'Added tests/multi_tenant_isolation.rs — 8 automated cross-tenant intrusion tests validating isolation across documents, AES-256-GCM files, HMAC signed URLs, WebSocket channels, conversations, and push devices.',
      },
      {
        type: 'IMPROVED',
        text: 'Atomic Redis GETDEL → PostgreSQL usage_counters consolidation loop (60s cadence) preventing double-counting or lost metering increments.',
      },
      {
        type: 'FIXED',
        text: 'Automatic dead-device pruning on APNs, FCM, and Web Push 410 Gone / Unregistered responses inside the SKIP LOCKED push worker.',
      },
    ],
  },
  {
    id: 'v0-9-2',
    version: 'v0.9.2',
    date: 'Nov 12, 2026',
    shortDate: 'Nov 12',
    badge: 'CONSOLE & STORAGE',
    categories: ['console', 'security'],
    title: 'Per-Project AES-256-GCM File Storage, Web Push (VAPID) & Console APIs',
    items: [
      {
        type: 'NEW',
        text: 'Per-project HKDF-SHA256 + AES-256-GCM encryption (corten-file AAD) with 1-hour HMAC-SHA256 signed download URLs backed by any S3-compatible bucket (MinIO, AWS S3, Cloudflare R2).',
      },
      {
        type: 'NEW',
        text: 'Standards-compliant RFC 8291 (aes128gcm) & RFC 8292 (VAPID ES256) Web Push delivery with auto-generated per-project P-256 keypairs.',
      },
      {
        type: 'NEW',
        text: 'Developer Console endpoints for project CRUD, API key rotation (POST /console/projects/{id}/rotate-key), collection security rules, and Cloud usage analytics.',
      },
    ],
  },
]

const activeFilter = ref<FilterKey>('all')
const filteredReleases = computed(() => {
  if (activeFilter.value === 'all') return releases
  return releases.filter((r) => r.categories.includes(activeFilter.value as Exclude<FilterKey, 'all'>))
})

const copiedCommandId = ref<string | null>(null)
async function copyCommand(id: string, cmd: string) {
  await navigator.clipboard.writeText(cmd)
  copiedCommandId.value = id
  setTimeout(() => {
    if (copiedCommandId.value === id) copiedCommandId.value = null
  }, 1800)
}

function badgeClass(type: ChangeType) {
  if (type === 'NEW') return 'bg-rust-core/20 text-rust-light'
  if (type === 'IMPROVED') return 'bg-amber-spark/15 text-amber-spark'
  if (type === 'SECURITY') return 'bg-surface-container-highest text-primary'
  return 'bg-charcoal-surface text-text-muted'
}

const newsletterEmail = ref('')
const newsletterSubscribed = ref(false)
function submitNewsletter() {
  if (!newsletterEmail.value.trim()) return
  newsletterSubscribed.value = true
  newsletterEmail.value = ''
}
</script>

<template>
  <div class="flex w-full flex-col">
    <!-- Hero / Header Section -->
    <section class="relative w-full overflow-hidden bg-surface-container-lowest pb-space-xl pt-space-2xl">
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-br from-rust-core/10 via-transparent to-amber-spark/5" />
      <div class="relative z-10 mx-auto max-w-[1200px] px-margin">
        <!-- Breadcrumb & System Badges -->
        <div class="mb-space-lg flex flex-wrap items-center justify-between gap-space-md">
          <div class="flex items-center gap-space-sm font-label-caps text-label-caps uppercase text-text-muted">
            <span>RESOURCES</span>
            <span class="text-rust-light">/</span>
            <span class="text-text-primary">CHANGELOG</span>
          </div>
          <div class="flex flex-wrap items-center gap-space-sm">
            <span class="inline-flex items-center gap-space-xs rounded-full bg-charcoal-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-amber-spark">
              <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-spark" />
              LATEST: V1.1.0
            </span>
            <span class="rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-muted">
              RUST / AXUM / SQLX
            </span>
            <span class="rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-muted">
              APACHE 2.0 / MIT
            </span>
          </div>
        </div>

        <!-- Title & Action Row -->
        <div class="grid grid-cols-1 items-end gap-gutter lg:grid-cols-12">
          <div class="space-y-space-md lg:col-span-8">
            <h1 class="font-display text-display-mobile tracking-tight text-text-primary sm:text-display">
              Changelog &amp; Release Notes
            </h1>
            <p class="max-w-2xl font-body-lg text-body-lg text-text-muted">
              Engine updates, official SDK releases (TypeScript, Python, Flutter), security audits, and Developer Console improvements shipped across Corten.
            </p>
            <div class="flex flex-wrap items-center gap-space-md pt-space-sm">
              <a
                href="#newsletter"
                class="inline-flex items-center gap-space-sm rounded bg-rust-core px-space-lg py-2.5 font-label-md text-label-md font-semibold text-on-primary-container shadow-md transition-all hover:bg-rust-light"
              >
                <span>◈</span>
                <span>Subscribe to Updates</span>
              </a>
              <a
                href="https://github.com/yannick20/corten-backend/releases"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-space-sm rounded bg-charcoal-surface px-space-lg py-2.5 font-label-md text-label-md text-text-primary shadow-sm transition-all hover:bg-surface-container-highest"
              >
                <span>GitHub Releases</span>
                <span class="text-amber-spark">↗</span>
              </a>
            </div>
          </div>

          <!-- Inline Telemetry Sparkline Card -->
          <div class="rounded-xl bg-surface-container-low p-space-md shadow-md lg:col-span-4">
            <div class="mb-space-sm flex items-center justify-between">
              <span class="font-label-caps text-label-caps uppercase text-text-muted">RELEASE CADENCE</span>
              <span class="font-code-inline text-code-inline text-amber-spark">V1.1 READY</span>
            </div>
            <svg class="h-12 w-full overflow-visible text-rust-light" fill="none" viewBox="0 0 240 48" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="sparkGrad" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stop-color="currentColor" stop-opacity="0.35" />
                  <stop offset="100%" stop-color="currentColor" stop-opacity="0" />
                </linearGradient>
              </defs>
              <path d="M0 40 L24 34 L48 38 L72 22 L96 28 L120 14 L144 20 L168 10 L192 16 L216 6 L240 12 L240 48 L0 48 Z" fill="url(#sparkGrad)" />
              <path d="M0 40 L24 34 L48 38 L72 22 L96 28 L120 14 L144 20 L168 10 L192 16 L216 6 L240 12" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" />
              <circle cx="216" cy="6" fill="#F2A65A" r="3" />
            </svg>
            <div class="mt-space-xs flex items-center justify-between font-body-sm text-body-sm text-text-muted">
              <span>3 Official SDKs</span>
              <span class="text-on-surface">8/8 Security Tests</span>
            </div>
          </div>
        </div>

        <!-- Filter Bar / Tabs -->
        <div class="mt-space-xl flex flex-wrap items-center gap-space-sm pt-space-md">
          <button
            v-for="f in filters"
            :key="f.key"
            type="button"
            class="cursor-pointer rounded px-space-md py-2 font-label-md text-label-md transition-all"
            :class="activeFilter === f.key
              ? 'bg-rust-core text-on-primary-container shadow-sm'
              : 'bg-surface-container text-text-muted hover:bg-charcoal-surface hover:text-text-primary'"
            @click="activeFilter = f.key"
          >
            {{ f.label }}
          </button>
        </div>
      </div>
    </section>

    <!-- Main Timeline Layout -->
    <section class="w-full py-space-2xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="grid grid-cols-1 items-start gap-gutter lg:grid-cols-12">
          <!-- Sticky Left Version Index -->
          <aside class="space-y-space-md lg:sticky lg:top-24 lg:col-span-3">
            <div class="rounded-xl bg-surface-container-low p-space-md shadow-md">
              <div class="mb-space-md font-label-caps text-label-caps uppercase text-text-muted">
                RELEASES INDEX
              </div>
              <nav class="space-y-space-xs">
                <a
                  v-for="r in filteredReleases"
                  :key="r.id"
                  :href="`#${r.id}`"
                  class="flex items-center justify-between rounded px-space-sm py-2 font-code-inline text-code-inline transition-colors"
                  :class="r.latest
                    ? 'bg-charcoal-surface text-text-primary'
                    : 'text-text-muted hover:bg-surface-container hover:text-text-primary'"
                >
                  <span>{{ r.version }}</span>
                  <span
                    v-if="r.latest"
                    class="rounded bg-rust-core px-1.5 py-0.5 font-label-caps text-label-caps text-on-primary-container"
                  >LATEST</span>
                  <span v-else class="font-body-sm text-body-sm">{{ r.shortDate }}</span>
                </a>
              </nav>
            </div>

            <!-- Quick Verify Card -->
            <div class="space-y-space-xs rounded-xl bg-surface-container-low p-space-md shadow-sm">
              <div class="flex items-center gap-space-xs font-label-caps text-label-caps uppercase text-amber-spark">
                <span>✓</span>
                <span>CI VERIFIED BUILDS</span>
              </div>
              <p class="font-body-sm text-body-sm text-text-muted">
                Every release passes Rust clippy, offline sqlx checks, Community/Cloud edition frontier tests, and the 8-test multi-tenant intrusion suite.
              </p>
            </div>
          </aside>

          <!-- Right Chronological Release Entries -->
          <div class="space-y-space-xl lg:col-span-9">
            <article
              v-for="r in filteredReleases"
              :id="r.id"
              :key="r.id"
              class="relative scroll-mt-24 overflow-hidden rounded-xl bg-surface-container-low p-space-xl"
              :class="r.latest ? 'shadow-xl' : 'shadow-md'"
            >
              <div
                v-if="r.latest"
                class="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-rust-light via-rust-core to-amber-spark"
              />

              <div class="mb-space-md flex flex-wrap items-center gap-space-sm">
                <span class="rounded bg-code-surface px-space-sm py-1 font-code-inline text-code-inline text-text-primary">{{ r.version }}</span>
                <span class="font-body-sm text-body-sm text-text-muted">•</span>
                <time class="font-body-sm text-body-sm text-text-muted">{{ r.date }}</time>
                <span
                  v-if="r.latest"
                  class="rounded-full bg-rust-core px-space-sm py-0.5 font-label-caps text-label-caps uppercase text-on-primary-container"
                >LATEST</span>
                <span class="rounded bg-charcoal-surface px-space-sm py-0.5 font-label-caps text-label-caps uppercase text-amber-spark">{{ r.badge }}</span>
              </div>

              <h2
                class="mb-space-lg text-text-primary"
                :class="r.latest ? 'font-headline-lg text-headline-lg' : 'font-headline-md text-headline-md'"
              >
                {{ r.title }}
              </h2>

              <div class="space-y-space-md" :class="r.command ? 'mb-space-lg' : ''">
                <div
                  v-for="(item, idx) in r.items"
                  :key="idx"
                  class="flex items-start gap-space-md"
                >
                  <span
                    class="mt-0.5 shrink-0 rounded px-space-sm py-0.5 font-label-caps text-label-caps uppercase"
                    :class="badgeClass(item.type)"
                  >{{ item.type }}</span>
                  <p class="font-body-md text-body-md text-on-surface">{{ item.text }}</p>
                </div>
              </div>

              <!-- Optional Upgrade Command -->
              <div
                v-if="r.command"
                class="flex items-center justify-between gap-space-md rounded-lg bg-code-surface p-space-md shadow-inner"
              >
                <div class="flex items-center gap-space-sm overflow-x-auto">
                  <span class="select-none font-code-inline text-code-inline text-rust-light">$</span>
                  <code class="whitespace-nowrap font-code-inline text-code-inline text-text-primary">{{ r.command }}</code>
                </div>
                <button
                  type="button"
                  class="inline-flex shrink-0 cursor-pointer items-center gap-space-xs rounded bg-charcoal-surface px-space-sm py-1 font-label-md text-label-md transition-colors hover:bg-surface-container-highest hover:text-text-primary"
                  :class="copiedCommandId === r.id ? 'text-amber-spark' : 'text-text-muted'"
                  @click="copyCommand(r.id, r.command)"
                >
                  <span>{{ copiedCommandId === r.id ? '✓ Copied' : 'Copy' }}</span>
                </button>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>

    <!-- Bottom Newsletter / Release Dispatch Callout -->
    <section id="newsletter" class="w-full scroll-mt-24 pb-space-3xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="relative overflow-hidden rounded-xl bg-surface-container p-space-xl shadow-xl">
          <div class="pointer-events-none absolute inset-0 bg-gradient-to-r from-rust-core/10 via-transparent to-amber-spark/10" />
          <div class="relative z-10 grid grid-cols-1 items-center gap-gutter lg:grid-cols-12">
            <div class="space-y-space-sm lg:col-span-7">
              <div class="inline-flex items-center gap-space-xs font-label-caps text-label-caps uppercase text-amber-spark">
                <span>&gt;_</span>
                <span>RELEASE DISPATCH</span>
              </div>
              <h3 class="font-headline-md text-headline-md text-text-primary">
                Stay up to date with Corten releases
              </h3>
              <p class="font-body-md text-body-md text-text-muted">
                Get notified when new engine images, official SDKs, and security advisories drop — or subscribe via GitHub's Atom feed at
                <a
                  href="https://github.com/yannick20/corten-backend/releases.atom"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="rounded bg-code-surface px-1.5 py-0.5 font-code-inline text-code-inline text-amber-spark hover:underline"
                >corten-backend/releases.atom</a>.
              </p>
            </div>
            <div class="lg:col-span-5">
              <form class="flex flex-col gap-space-sm sm:flex-row" @submit.prevent="submitNewsletter">
                <input
                  v-model="newsletterEmail"
                  type="email"
                  required
                  placeholder="engineer@company.io"
                  class="min-w-0 flex-1 rounded bg-code-surface px-space-md py-2.5 font-body-md text-body-md text-text-primary shadow-inner placeholder:text-text-muted focus:outline-none"
                >
                <button
                  type="submit"
                  class="cursor-pointer whitespace-nowrap rounded bg-rust-core px-space-lg py-2.5 font-label-md text-label-md font-semibold text-on-primary-container shadow-md transition-all hover:bg-rust-light"
                >
                  Subscribe
                </button>
              </form>
              <p v-if="newsletterSubscribed" class="mt-space-xs font-body-sm text-body-sm text-amber-spark">
                Subscribed. You will receive release digests and security advisories.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
