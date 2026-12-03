<script setup lang="ts">
import type { EndpointDoc } from '~/components/EndpointDetailModal.vue'
import { consoleAuthEndpoints, userAuthEndpoints } from '~/data/authEndpoints'

useHead({ title: 'Docs — Authentication — Corten' })
definePageMeta({ layout: 'docs' })

const toc = [
  { label: 'Overview', anchor: '#overview' },
  { label: '01 · Identity Lifecycle', anchor: '#identity-lifecycle' },
  { label: '02 · OAuth & SDKs', anchor: '#oauth-flows' },
  { label: '03 · JWT Inspector', anchor: '#jwt-inspector' },
  { label: '04 · Project API Keys', anchor: '#api-keys' },
  { label: '05 · Auth Endpoints', anchor: '#endpoints' },
  { label: '06 · Comparison Matrix', anchor: '#comparison-matrix' },
  { label: '07 · Related Modules', anchor: '#related' },
]

// Section 05: Complete Auth Endpoints Reference (Level 2 & Level 1) + Detail Modal
const activeEndpointScope = ref<'user' | 'console'>('user')
const selectedEndpoint = ref<EndpointDoc | null>(null)

const activeEndpoints = computed(() =>
  activeEndpointScope.value === 'user' ? userAuthEndpoints : consoleAuthEndpoints,
)

function methodBadgeClass(method: EndpointDoc['method']) {
  if (method === 'GET') return 'bg-surface-container-high text-amber-spark'
  if (method === 'DELETE') return 'bg-error-container/60 text-error'
  return 'bg-primary-container/25 text-rust-light'
}

// Quick command bar copy
const quickCmd = `curl -X POST "$CORTEN_URL/v1/auth/login" -H "Authorization: Bearer $CORTEN_API_KEY" -H "Content-Type: application/json" -d '{"email":"alice@example.com","password":"UserPass123!"}'`
const quickCopied = ref(false)
async function copyQuickCmd() {
  await navigator.clipboard.writeText(quickCmd)
  quickCopied.value = true
  setTimeout(() => (quickCopied.value = false), 1500)
}

// Section 02: Multi-SDK Code Tabs (TypeScript, Python, Flutter — real SDKs)
type SdkTab = 'ts' | 'py' | 'dart'
const activeTab = ref<SdkTab>('ts')
const codeCopied = ref(false)

const tabMeta: Record<SdkTab, { label: string; filename: string; plain: string }> = {
  ts: {
    label: 'TypeScript (@corten/sdk)',
    filename: 'auth-flow.ts',
    plain: `import { init } from '@corten/sdk';

const corten = init({
  url: 'http://localhost:8080',
  apiKey: process.env.CORTEN_API_KEY,
});

// 1. Email + password (Argon2id) with device metadata
const session = await corten.auth.login('alice@example.com', 'UserPass123!', {
  device_name: 'MacBook Pro · Arc',
  platform: 'web',
});

// 2. OAuth 2.0: Google / Apple (ID token) or GitHub (Authorization Code)
await corten.auth.loginWithGoogle(googleIdToken);
await corten.auth.loginWithApple(appleIdentityToken);
await corten.auth.loginWithGitHub(githubAuthCode);

// 3. Multi-device sessions & rotation
const sessions = await corten.auth.sessions();
await corten.auth.revokeSession(sessions[0].id);
await corten.auth.logoutAll();`,
  },
  py: {
    label: 'Python (corten-sdk)',
    filename: 'auth_flow.py',
    plain: `import os
from corten import DeviceMetadata, init

async with init(
    url="http://localhost:8080",
    api_key=os.environ["CORTEN_API_KEY"],
) as corten:
    # 1. Email + password (Argon2id) with transparent 401 auto-refresh
    session = await corten.auth.login(
        "alice@example.com",
        "UserPass123!",
        device=DeviceMetadata(device_name="fastapi-worker", platform="python"),
    )

    # 2. OAuth 2.0: Google / Apple (ID token) or GitHub (Authorization Code)
    await corten.auth.login_with_google(google_id_token)
    await corten.auth.login_with_github(github_code)

    # 3. Sessions & password lifecycle
    sessions = await corten.auth.sessions()
    await corten.auth.revoke_session(sessions[0].id)
    await corten.auth.logout()`,
  },
  dart: {
    label: 'Flutter (corten_sdk_flutter)',
    filename: 'auth_service.dart',
    plain: `import 'package:corten_sdk_flutter/corten_sdk_flutter.dart';

final corten = Corten.init(
  url: 'http://localhost:8080',
  apiKey: const String.fromEnvironment('CORTEN_API_KEY'),
);

// 1. Email + password login (JWT 15 min + rotating 30-day refresh)
await corten.auth.login(
  email: 'alice@example.com',
  password: 'UserPass123!',
  device: const DeviceMetadata(deviceName: 'iPhone 15', platform: 'ios'),
);

// 2. OAuth 2.0 (Google / Apple native sign-in, GitHub code)
await corten.auth.loginWithApple(appleIdentityToken);
await corten.auth.loginWithGoogle(googleIdToken);
await corten.auth.loginWithGitHub(githubAuthCode);

// 3. Reactive auth stream for Flutter StreamBuilder
corten.auth.onAuthStateChange.listen((state) {
  print('\${state.event} -> \${state.session?.userId}');
});`,
  },
}

async function copyActiveCode() {
  await navigator.clipboard.writeText(tabMeta[activeTab.value].plain)
  codeCopied.value = true
  setTimeout(() => (codeCopied.value = false), 1500)
}

// Section 03: Interactive JWT Claims Inspector (faithful to Corten HS256 claims)
const inputProjectId = ref('0193c4a2-7b10-7d8e-9a12-4084d8d25ed7')
const inputSub = ref('0193c4b8-c52a-74ad-b974-02fb8b95b4e9')
const inputLevel = ref<'user' | 'console'>('user')
const inputTtl = ref(900)
const statusFlash = ref(false)
const statusLabel = ref('STATUS: HS256 STRUCTURE VALID')

function toBase64Url(str: string): string {
  if (import.meta.server) return 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9'
  return btoa(unescape(encodeURIComponent(str)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

const nowSecs = ref(1764680000)
onMounted(() => {
  nowSecs.value = Math.floor(Date.now() / 1000)
})

const headerObj = { alg: 'HS256', typ: 'JWT' }

const payloadObj = computed(() => {
  const iat = nowSecs.value
  const exp = iat + inputTtl.value
  if (inputLevel.value === 'console') {
    return {
      sub: inputSub.value || '0193c4b8-c52a-74ad-b974-02fb8b95b4e9',
      aud: 'corten/console/v1',
      iat,
      exp,
    }
  }
  return {
    sub: inputSub.value || '0193c4b8-c52a-74ad-b974-02fb8b95b4e9',
    project_id: inputProjectId.value || '0193c4a2-7b10-7d8e-9a12-4084d8d25ed7',
    iat,
    exp,
  }
})

const headerB64 = computed(() => toBase64Url(JSON.stringify(headerObj)))
const payloadB64 = computed(() => toBase64Url(JSON.stringify(payloadObj.value)))
const sigPreview = ref('hmac_sha256_signed_by_corten_jwt_secret')

function mintInteractiveToken() {
  nowSecs.value = Math.floor(Date.now() / 1000)
  sigPreview.value = `hs256_${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 12)}`
  statusLabel.value = inputLevel.value === 'console'
    ? 'STATUS: LEVEL 1 CONSOLE JWT (REJECTED ON /v1/*)'
    : 'STATUS: LEVEL 2 END-USER JWT (TENANT-SCOPED)'
  statusFlash.value = true
  setTimeout(() => (statusFlash.value = false), 900)
}

// Section 06: Feedback
const feedbackGiven = ref(false)
</script>

<template>
  <DocsShell :raw-body="true" :toc="toc" edit-path="app/pages/docs/auth.vue">
    <!-- Top Breadcrumb & Status Ribbon -->
    <div id="overview" class="flex scroll-mt-24 flex-col gap-space-sm pb-space-lg">
      <div class="flex flex-wrap items-center gap-space-xs font-label-caps text-label-caps text-text-muted">
        <NuxtLink to="/docs" class="transition-colors hover:text-on-surface">DOCS</NuxtLink>
        <span class="text-steel-accent">/</span>
        <span>IDENTITY &amp; SECURITY</span>
        <span class="text-steel-accent">/</span>
        <span class="font-semibold text-rust-light">AUTHENTICATION SYSTEM (OAUTH, JWT &amp; KEYS)</span>
      </div>

      <!-- Telemetry Ticker Ribbon -->
      <div class="flex flex-wrap items-center gap-space-xs rounded bg-surface-container-low px-space-sm py-1.5 shadow-sm">
        <div class="flex items-center gap-1.5 rounded bg-surface-container px-space-xs py-0.5 font-code-inline text-code-inline text-amber-spark">
          <span class="h-1.5 w-1.5 animate-ping rounded-full bg-amber-spark" />
          <span>AUTH: ARGON2ID + HS256 JWT</span>
        </div>
        <span class="text-body-sm text-steel-accent">•</span>
        <span class="font-code-inline text-code-inline text-text-muted">ACCESS TTL: <span class="font-semibold text-primary">15 min</span></span>
        <span class="text-body-sm text-steel-accent">•</span>
        <span class="font-code-inline text-code-inline text-text-muted">PROVIDERS: <span class="text-on-surface">GOOGLE / APPLE / GITHUB</span></span>
        <span class="text-body-sm text-steel-accent">•</span>
        <span class="font-code-inline text-code-inline text-text-muted">REFRESH: <span class="font-semibold text-amber-spark">30-DAY ROTATION</span></span>
      </div>

      <!-- Title & Abstract -->
      <div class="mt-space-sm flex flex-col gap-space-xs">
        <h1 class="font-headline-lg text-headline-lg tracking-tight text-text-primary">
          Authentication System — OAuth, JWT &amp; Key Management
        </h1>
        <p class="max-w-4xl font-body-lg text-body-lg text-text-muted">
          Two strictly isolated identity levels (developers on <code class="font-code-inline text-amber-spark">/console/*</code>, end-users on <code class="font-code-inline text-amber-spark">/v1/*</code>), Argon2id password hashing, 15-minute JWTs with rotating 30-day SHA-256 refresh tokens, multi-device session revocation, and OAuth 2.0 (Google, Apple, GitHub).
        </p>
      </div>

      <!-- Quick Action & Command Palette Bar -->
      <div class="mt-space-md flex flex-col items-stretch justify-between gap-space-md rounded bg-surface-container-lowest p-space-sm shadow-md lg:flex-row lg:items-center">
        <div class="flex min-w-0 flex-1 items-center gap-space-sm rounded bg-code-surface px-space-sm py-2">
          <span class="shrink-0 font-code-inline text-[18px] text-rust-light">▌_</span>
          <code class="select-all truncate font-code-inline text-code-inline text-text-primary">{{ quickCmd }}</code>
          <button
            type="button"
            class="ml-auto flex shrink-0 cursor-pointer items-center gap-1 rounded bg-surface-container-high px-space-xs py-1 text-body-sm text-on-surface transition-all hover:bg-primary-container hover:text-on-primary-container"
            @click="copyQuickCmd"
          >
            <span class="font-label-caps text-label-caps">{{ quickCopied ? 'COPIED' : 'COPY' }}</span>
          </button>
        </div>
        <div class="flex shrink-0 items-center gap-space-xs">
          <a
            href="#jwt-inspector"
            class="flex items-center gap-1.5 rounded bg-primary-container px-space-md py-2 font-label-md text-label-md text-on-primary-container shadow-sm transition-colors hover:bg-rust-light"
          >
            <span class="font-code-inline text-[15px]">⚿</span>
            <span>Interactive JWT Inspector</span>
          </a>
          <a
            href="#oauth-flows"
            class="flex items-center gap-1.5 rounded bg-surface-container-high px-space-md py-2 font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-variant"
          >
            <span class="font-code-inline text-[15px]">⇄</span>
            <span>OAuth &amp; SDK Flows</span>
          </a>
        </div>
      </div>
    </div>

    <!-- Key Metrics Section -->
    <div class="my-space-lg grid grid-cols-1 gap-space-md md:grid-cols-3">
      <div class="group relative flex flex-col justify-between overflow-hidden rounded bg-surface-container-low p-space-md shadow-sm">
        <div class="pointer-events-none absolute -bottom-6 -right-6 h-28 w-28 rounded-full bg-primary/5 transition-transform duration-500 group-hover:scale-125" />
        <div class="mb-space-sm flex items-center justify-between">
          <span class="font-label-caps text-label-caps uppercase text-rust-light">Password Hashing</span>
          <span class="font-code-inline text-[18px] text-text-muted">🛡</span>
        </div>
        <div class="font-display text-headline-lg font-bold tracking-tight text-text-primary">Argon2id</div>
        <div class="mt-space-xs font-body-sm text-body-sm text-text-muted">
          Salted Argon2id hashes, anti-enumeration <code class="font-code-inline text-amber-spark">204</code> on password reset, and atomic session revocation on password change.
        </div>
      </div>

      <div class="group relative flex flex-col justify-between overflow-hidden rounded bg-surface-container-low p-space-md shadow-sm">
        <div class="pointer-events-none absolute -bottom-6 -right-6 h-28 w-28 rounded-full bg-amber-spark/5 transition-transform duration-500 group-hover:scale-125" />
        <div class="mb-space-sm flex items-center justify-between">
          <span class="font-label-caps text-label-caps uppercase text-amber-spark">Refresh Rotation</span>
          <span class="font-code-inline text-[18px] text-text-muted">↻</span>
        </div>
        <div class="font-display text-headline-lg font-bold tracking-tight text-text-primary">30d SHA-256</div>
        <div class="mt-space-xs font-body-sm text-body-sm text-text-muted">
          Single-use refresh tokens stored as SHA-256 hashes, cross-tenant refresh blocked by <code class="font-code-inline text-amber-spark">users.project_id</code>, per-device revocation.
        </div>
      </div>

      <div class="group relative flex flex-col justify-between overflow-hidden rounded bg-surface-container-low p-space-md shadow-sm">
        <div class="pointer-events-none absolute -bottom-6 -right-6 h-28 w-28 rounded-full bg-secondary/5 transition-transform duration-500 group-hover:scale-125" />
        <div class="mb-space-sm flex items-center justify-between">
          <span class="font-label-caps text-label-caps uppercase text-secondary">OAuth 2.0 Providers</span>
          <span class="font-code-inline text-[18px] text-text-muted">⚿</span>
        </div>
        <div class="font-display text-headline-lg font-bold tracking-tight text-text-primary">3 Native Flows</div>
        <div class="mt-space-xs font-body-sm text-body-sm text-text-muted">
          Google &amp; Apple verified locally via RS256 JWKS (1h cache); GitHub via server-side Authorization Code exchange + verified primary email check.
        </div>
      </div>
    </div>

    <!-- SECTION 01 // Identity Lifecycle & Isolation -->
    <section id="identity-lifecycle" class="mt-space-2xl flex scroll-mt-24 flex-col gap-space-md">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-primary-container px-space-xs py-0.5 font-label-caps text-label-caps text-on-primary-container">01</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">Identity Lifecycle &amp; Two-Level Isolation</h2>
      </div>
      <p class="max-w-3xl font-body-md text-body-md text-text-muted">
        Corten enforces a hard boundary between developer accounts (<code class="font-code-inline text-amber-spark">developers</code>) and application end-users (<code class="font-code-inline text-amber-spark">users</code>). Cross-level token confusion and cross-project refresh attacks are verified by automated intrusion tests on every CI run.
      </p>

      <!-- Architecture Triad Cards -->
      <div class="mt-space-xs grid grid-cols-1 gap-space-md md:grid-cols-3">
        <div class="flex flex-col gap-space-xs rounded bg-surface-container p-space-md shadow-sm">
          <div class="flex items-center gap-space-xs font-headline-sm text-headline-sm text-rust-light">
            <span class="font-code-inline text-[18px]">⚿</span>
            <span>Two Isolated JWT Audiences</span>
          </div>
          <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
            Console JWTs carry <code class="font-code-inline text-code-inline text-amber-spark">aud: "corten/console/v1"</code> while end-user JWTs carry <code class="font-code-inline text-code-inline text-on-surface">project_id</code>. Neither is accepted on the other surface.
          </p>
        </div>

        <div class="flex flex-col gap-space-xs rounded bg-surface-container p-space-md shadow-sm">
          <div class="flex items-center gap-space-xs font-headline-sm text-headline-sm text-amber-spark">
            <span class="font-code-inline text-[18px]">↻</span>
            <span>Rotating Sessions</span>
          </div>
          <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
            Every <code class="font-code-inline text-code-inline text-on-surface">/v1/auth/refresh</code> revokes the old token and mints a fresh pair. List active devices with <code class="font-code-inline text-code-inline text-amber-spark">GET /v1/auth/sessions</code> or wipe all with <code class="font-code-inline text-code-inline text-amber-spark">/logout-all</code>.
          </p>
        </div>

        <div class="flex flex-col gap-space-xs rounded bg-surface-container p-space-md shadow-sm">
          <div class="flex items-center gap-space-xs font-headline-sm text-headline-sm text-secondary">
            <span class="font-code-inline text-[18px]">🛡</span>
            <span>Password Reset &amp; Anti-Enum</span>
          </div>
          <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
            <code class="font-code-inline text-code-inline text-amber-spark">/v1/auth/forgot</code> always returns <code class="font-code-inline text-code-inline text-on-surface">204</code> and emails a 30-minute single-use token (SHA-256 in DB) via Resend.
          </p>
        </div>
      </div>

      <!-- Execution Timeline Pipeline -->
      <div class="mt-space-sm rounded bg-surface-container-lowest p-space-md shadow-sm">
        <div class="flex items-center justify-between pb-space-sm">
          <span class="font-label-caps text-label-caps uppercase text-text-muted">Request Pipeline: Bearer Header to Tenant-Scoped Handler</span>
          <span class="font-code-inline text-code-inline text-primary">Gateway Middleware</span>
        </div>
        <div class="grid grid-cols-1 gap-space-sm pt-space-xs sm:grid-cols-4">
          <div class="flex flex-col gap-1 rounded bg-surface-container-low p-space-sm">
            <div class="flex items-center justify-between">
              <span class="font-label-caps text-label-caps text-text-muted">STAGE 01</span>
              <span class="font-code-inline text-code-inline font-bold text-rust-light">Bearer / WS</span>
            </div>
            <span class="font-headline-sm text-[15px] text-text-primary">Token Extract</span>
            <span class="font-body-sm text-body-sm text-text-muted">Reads Authorization header (or ?token= on WebSocket)</span>
          </div>
          <div class="flex flex-col gap-1 rounded bg-surface-container-low p-space-sm">
            <div class="flex items-center justify-between">
              <span class="font-label-caps text-label-caps text-text-muted">STAGE 02</span>
              <span class="font-code-inline text-code-inline font-bold text-rust-light">HS256 / SHA</span>
            </div>
            <span class="font-headline-sm text-[15px] text-text-primary">JWT or API Key</span>
            <span class="font-body-sm text-body-sm text-text-muted">Verifies HS256 user JWT or SHA-256 project api_key</span>
          </div>
          <div class="flex flex-col gap-1 rounded bg-surface-container-low p-space-sm">
            <div class="flex items-center justify-between">
              <span class="font-label-caps text-label-caps text-text-muted">STAGE 03</span>
              <span class="font-code-inline text-code-inline font-bold text-rust-light">Quota Guard</span>
            </div>
            <span class="font-headline-sm text-[15px] text-text-primary">Plan &amp; Tenant</span>
            <span class="font-body-sm text-body-sm text-text-muted">Injects RequestContext &#123;project_id, user_id&#125; + Redis quota</span>
          </div>
          <div class="flex flex-col gap-1 rounded bg-surface-container p-space-sm">
            <div class="flex items-center justify-between">
              <span class="font-label-caps text-label-caps font-bold text-amber-spark">DISPATCH</span>
              <span class="font-code-inline text-code-inline font-bold text-amber-spark">Isolated</span>
            </div>
            <span class="font-headline-sm text-[15px] text-amber-spark">Handler Executed</span>
            <span class="font-body-sm text-body-sm text-on-surface-variant">Every SQL query filtered by project_id + rules</span>
          </div>
        </div>
        <div class="mt-space-md flex h-1.5 w-full overflow-hidden rounded-full bg-surface-container-high">
          <div class="h-full w-[25%] bg-steel-accent" />
          <div class="h-full w-[50%] bg-rust-core" />
          <div class="h-full w-[25%] bg-amber-spark" />
        </div>
      </div>
    </section>

    <!-- SECTION 02 // Multi-Provider Federation & SDKs -->
    <section id="oauth-flows" class="mt-space-3xl flex scroll-mt-24 flex-col gap-space-md">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-primary-container px-space-xs py-0.5 font-label-caps text-label-caps text-on-primary-container">02</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">Multi-Provider Federation (Email, Google, Apple &amp; GitHub)</h2>
      </div>
      <p class="max-w-3xl font-body-md text-body-md text-text-muted">
        Google and Sign in with Apple validate signed ID tokens against cached RS256 JWKS; GitHub uses server-side Authorization Code exchange so your <code class="font-code-inline text-amber-spark">client_secret</code> never leaves the server. Existing accounts matching the verified email are linked automatically in <code class="font-code-inline text-amber-spark">oauth_identities</code>.
      </p>

      <!-- Multi-Language Code Box -->
      <div class="mt-space-xs overflow-hidden rounded bg-code-surface shadow-xl">
        <div class="flex flex-wrap items-center justify-between gap-space-xs bg-surface-container-lowest px-space-md py-space-xs">
          <div class="flex flex-wrap items-center gap-space-xs">
            <button
              v-for="tab in (['ts', 'py', 'dart'] as SdkTab[])"
              :key="tab"
              type="button"
              class="flex cursor-pointer items-center gap-1.5 rounded px-space-sm py-1.5 font-label-md text-label-md transition-colors"
              :class="activeTab === tab
                ? 'bg-primary-container text-on-primary-container'
                : 'text-text-muted hover:bg-surface-container hover:text-on-surface'"
              @click="activeTab = tab"
            >
              <span>{{ tabMeta[tab].label }}</span>
            </button>
          </div>
          <div class="flex items-center gap-space-sm">
            <span class="hidden font-code-inline text-code-inline text-text-muted sm:inline">{{ tabMeta[activeTab].filename }}</span>
            <button
              type="button"
              class="flex cursor-pointer items-center gap-1 rounded bg-surface-container px-space-xs py-1 text-body-sm text-text-muted transition-colors hover:text-on-surface"
              @click="copyActiveCode"
            >
              <span class="font-label-caps text-label-caps">{{ codeCopied ? 'COPIED' : 'COPY' }}</span>
            </button>
          </div>
        </div>

        <div class="overflow-x-auto p-space-md font-code-inline text-[13px] leading-relaxed">
          <pre class="text-text-primary"><code>{{ tabMeta[activeTab].plain }}</code></pre>
        </div>
      </div>
    </section>

    <!-- SECTION 03 // Interactive JWT Claims Inspector -->
    <section id="jwt-inspector" class="mt-space-3xl flex scroll-mt-24 flex-col gap-space-md">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-primary-container px-space-xs py-0.5 font-label-caps text-label-caps text-on-primary-container">03</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">Interactive JWT Claims Inspector</h2>
      </div>
      <p class="max-w-3xl font-body-md text-body-md text-text-muted">
        Inspect the exact HS256 JWT structure emitted by <code class="font-code-inline text-amber-spark">corten-server</code>. Switch between Level 2 (End-User) and Level 1 (Console Developer) to see how Corten prevents cross-level token confusion.
      </p>

      <div class="mt-space-xs grid grid-cols-1 gap-space-md lg:grid-cols-12">
        <!-- Input Controls (5 cols) -->
        <div class="flex flex-col gap-space-md rounded bg-surface-container p-space-md shadow-sm lg:col-span-5">
          <div class="flex items-center justify-between font-headline-sm text-headline-sm text-text-primary">
            <span>Payload Claims Editor</span>
            <span class="font-label-caps text-label-caps uppercase text-rust-light">HS256 · JWT</span>
          </div>

          <div class="flex flex-col gap-space-xs">
            <label class="font-label-caps text-label-caps text-text-muted">TOKEN LEVEL</label>
            <select
              v-model="inputLevel"
              class="rounded bg-charcoal-base px-space-sm py-2 font-code-inline text-code-inline text-text-primary focus:outline-none focus:ring-1 focus:ring-rust-core"
            >
              <option value="user">Level 2 — End-User (/v1/*)</option>
              <option value="console">Level 1 — Console Developer (/console/*)</option>
            </select>
          </div>

          <div v-if="inputLevel === 'user'" class="flex flex-col gap-space-xs">
            <label class="font-label-caps text-label-caps text-text-muted">PROJECT ID (project_id)</label>
            <input
              v-model="inputProjectId"
              type="text"
              class="rounded bg-charcoal-base px-space-sm py-2 font-code-inline text-code-inline text-text-primary focus:outline-none focus:ring-1 focus:ring-rust-core"
            >
          </div>

          <div class="flex flex-col gap-space-xs">
            <label class="font-label-caps text-label-caps text-text-muted">
              {{ inputLevel === 'console' ? 'DEVELOPER ID (sub)' : 'USER ID (sub)' }}
            </label>
            <input
              v-model="inputSub"
              type="text"
              class="rounded bg-charcoal-base px-space-sm py-2 font-code-inline text-code-inline text-text-primary focus:outline-none focus:ring-1 focus:ring-rust-core"
            >
          </div>

          <div class="flex flex-col gap-space-xs">
            <label class="font-label-caps text-label-caps text-text-muted">ACCESS TOKEN TTL</label>
            <select
              v-model.number="inputTtl"
              class="rounded bg-charcoal-base px-space-sm py-2 font-code-inline text-code-inline text-text-primary focus:outline-none focus:ring-1 focus:ring-rust-core"
            >
              <option :value="900">15 minutes (default)</option>
              <option :value="1800">30 minutes</option>
              <option :value="3600">1 hour</option>
            </select>
          </div>

          <button
            type="button"
            class="flex w-full cursor-pointer items-center justify-center gap-space-xs rounded bg-primary-container py-2.5 font-label-md text-label-md text-on-primary-container shadow-sm transition-all hover:bg-rust-light"
            @click="mintInteractiveToken"
          >
            <span class="font-code-inline text-[16px]">⚡</span>
            <span>Encode &amp; Inspect JWT Payload</span>
          </button>
        </div>

        <!-- Realtime Output Inspector (7 cols) -->
        <div class="flex min-w-0 flex-col gap-space-sm lg:col-span-7">
          <div class="flex flex-wrap items-center justify-between gap-space-xs rounded bg-surface-container p-space-sm shadow-sm">
            <div class="flex items-center gap-space-xs">
              <span class="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-spark" />
              <span
                class="font-label-caps text-label-caps tracking-wider transition-colors"
                :class="statusFlash ? 'text-amber-spark' : 'text-text-primary'"
              >{{ statusLabel }}</span>
            </div>
            <div class="font-code-inline text-code-inline text-amber-spark">
              CORTEN_JWT_SECRET
            </div>
          </div>

          <div class="flex min-w-0 flex-col gap-space-md overflow-hidden rounded bg-code-surface p-space-md shadow-md">
            <div class="flex min-w-0 flex-col gap-1">
              <span class="font-label-caps text-label-caps text-text-muted">COMPACT TOKEN PREVIEW</span>
              <div class="w-full min-w-0 select-all overflow-x-auto whitespace-nowrap rounded bg-surface-container-lowest p-space-sm font-code-inline text-[12px] leading-relaxed text-text-muted">
                <span class="text-rust-light">{{ headerB64 }}</span>.<span class="text-amber-spark">{{ payloadB64 }}</span>.<span class="text-primary">{{ sigPreview }}</span>
              </div>
            </div>

            <div class="grid min-w-0 grid-cols-1 gap-space-sm sm:grid-cols-2">
              <div class="flex min-w-0 flex-col gap-1">
                <span class="font-label-caps text-label-caps text-rust-light">DECODED HEADER (JOSE)</span>
                <pre class="w-full overflow-x-auto rounded bg-surface-container-lowest p-space-sm font-code-inline text-[12px] text-text-primary">{{ JSON.stringify(headerObj, null, 2) }}</pre>
              </div>
              <div class="flex min-w-0 flex-col gap-1">
                <span class="font-label-caps text-label-caps text-amber-spark">DECODED CLAIMS PAYLOAD</span>
                <pre class="w-full overflow-x-auto rounded bg-surface-container-lowest p-space-sm font-code-inline text-[12px] leading-relaxed text-text-primary">{{ JSON.stringify(payloadObj, null, 2) }}</pre>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- SECTION 04 // Project API Keys (Server-to-Server) -->
    <section id="api-keys" class="mt-space-3xl flex scroll-mt-24 flex-col gap-space-md">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-primary-container px-space-xs py-0.5 font-label-caps text-label-caps text-on-primary-container">04</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">Project API Keys &amp; Server-to-Server Auth</h2>
      </div>
      <p class="max-w-3xl font-body-md text-body-md text-text-muted">
        Each project gets a unique <code class="font-code-inline text-amber-spark">corten_…</code> API key displayed once at creation or rotation. Corten stores only its <strong class="text-text-primary">SHA-256 hash</strong> in PostgreSQL and never exposes it again.
      </p>

      <div class="mt-space-xs grid grid-cols-1 gap-space-md lg:grid-cols-2">
        <!-- Token Modes Card -->
        <div class="flex flex-col gap-space-sm rounded bg-surface-container p-space-md shadow-sm">
          <span class="font-label-caps text-label-caps uppercase text-rust-light">Bearer Resolution Order</span>
          <h3 class="font-headline-sm text-headline-sm text-text-primary">Three Distinct Credential Types</h3>
          <p class="font-body-sm text-body-sm text-text-muted">
            Every protected route validates credentials against a strict tenant and role matrix:
          </p>
          <div class="mt-space-xs flex flex-col gap-1.5 font-code-inline text-[12px]">
            <div class="flex items-center justify-between rounded bg-surface-container-lowest p-space-xs">
              <span class="font-semibold text-primary">Bearer &lt;user_jwt&gt;</span>
              <span class="text-[11px] text-text-muted">/v1/* · user_id + project_id</span>
            </div>
            <div class="flex items-center justify-between rounded bg-surface-container-lowest p-space-xs">
              <span class="font-semibold text-amber-spark">Bearer corten_…</span>
              <span class="text-[11px] text-text-muted">/v1/auth/* &amp; server-to-server</span>
            </div>
            <div class="flex items-center justify-between rounded bg-surface-container-lowest p-space-xs">
              <span class="font-semibold text-secondary">Bearer &lt;console_jwt&gt;</span>
              <span class="text-[11px] text-text-muted">/console/* · developer_id only</span>
            </div>
          </div>
          <div class="mt-space-sm flex items-center gap-space-xs pt-space-sm text-body-sm text-text-muted">
            <span class="text-amber-spark">✓</span>
            <span>API keys bypass <code class="font-code-inline text-on-surface">owner == auth.uid</code> (Admin SDK pattern) while staying locked to their <strong class="text-on-surface">project_id</strong>.</span>
          </div>
        </div>

        <!-- Rotate Key Block -->
        <div class="flex flex-col justify-between rounded bg-surface-container p-space-md shadow-sm">
          <div class="flex flex-col gap-space-xs">
            <span class="font-label-caps text-label-caps uppercase text-amber-spark">Console API</span>
            <h3 class="font-headline-sm text-headline-sm text-text-primary">Create &amp; Rotate Project API Keys</h3>
            <p class="font-body-sm text-body-sm text-text-muted">
              Rotate compromised keys with zero downtime — the previous hash is invalidated immediately:
            </p>
            <div class="mt-space-xs flex flex-col gap-space-xs rounded bg-code-surface p-space-sm font-code-inline text-[12px]">
              <div class="text-text-muted"># Create project (api_key returned ONCE)</div>
              <div class="select-all text-text-primary">curl -X POST "$CORTEN_URL/console/projects" \</div>
              <div class="select-all pl-4 text-text-primary">-H "Authorization: Bearer $CONSOLE_JWT" \</div>
              <div class="select-all pl-4 text-text-primary">-d '{"name":"production"}'</div>
              <div class="mt-2 text-text-muted"># Rotate immediately (old key rejected right away)</div>
              <div class="select-all text-text-primary">curl -X POST "$CORTEN_URL/console/projects/$ID/rotate-key" \</div>
              <div class="select-all pl-4 text-text-primary">-H "Authorization: Bearer $CONSOLE_JWT"</div>
            </div>
          </div>
          <div class="mt-space-md flex items-center justify-between rounded bg-surface-container-low p-space-xs">
            <span class="font-body-sm text-body-sm text-text-muted">Format: <code class="font-code-inline text-rust-light">corten_&lt;base64url&gt;</code></span>
            <span class="font-label-caps text-label-caps text-text-muted">SHA-256 Hashed at Rest</span>
          </div>
        </div>
      </div>
    </section>

    <!-- SECTION 05 // Auth API Endpoints Reference -->
    <section id="endpoints" class="mt-space-3xl flex scroll-mt-24 flex-col gap-space-md">
      <div class="flex flex-wrap items-center justify-between gap-space-sm">
        <div class="flex items-center gap-space-sm">
          <span class="rounded bg-primary-container px-space-xs py-0.5 font-label-caps text-label-caps text-on-primary-container">05</span>
          <h2 class="font-headline-md text-headline-md text-text-primary">Auth API Endpoints Reference</h2>
        </div>

        <div class="inline-flex rounded bg-surface-container-low p-1 shadow-sm">
          <button
            type="button"
            class="cursor-pointer rounded px-space-sm py-1.5 font-label-md text-label-md transition-colors"
            :class="activeEndpointScope === 'user'
              ? 'bg-primary-container font-semibold text-on-primary-container'
              : 'text-text-muted hover:text-on-surface'"
            @click="activeEndpointScope = 'user'"
          >End-User (/v1/auth/* · 13)</button>
          <button
            type="button"
            class="cursor-pointer rounded px-space-sm py-1.5 font-label-md text-label-md transition-colors"
            :class="activeEndpointScope === 'console'
              ? 'bg-primary-container font-semibold text-on-primary-container'
              : 'text-text-muted hover:text-on-surface'"
            @click="activeEndpointScope = 'console'"
          >Console (/console/auth/* · 9)</button>
        </div>
      </div>

      <p class="max-w-3xl font-body-md text-body-md text-text-muted">
        Complete list of every authentication route mounted in <code class="font-code-inline text-amber-spark">corten-server</code>. <strong class="text-text-primary">Click any row</strong> to inspect its full URL, headers, params, JSON body, response and errors.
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
              v-for="ep in activeEndpoints"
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

    <!-- SECTION 06 // Comparison Matrix -->
    <section id="comparison-matrix" class="mt-space-3xl flex scroll-mt-24 flex-col gap-space-md">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-primary-container px-space-xs py-0.5 font-label-caps text-label-caps text-on-primary-container">06</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">Auth Architecture &amp; Comparison Matrix</h2>
      </div>
      <p class="max-w-3xl font-body-md text-body-md text-text-muted">
        How Corten's built-in Rust authentication compares with managed and multi-container BaaS alternatives.
      </p>

      <div class="mt-space-xs overflow-x-auto rounded bg-surface-container-low shadow-sm">
        <table class="w-full text-left font-body-sm text-body-sm">
          <thead class="bg-surface-container-lowest font-label-caps text-label-caps text-text-muted">
            <tr>
              <th class="px-space-md py-space-sm">CAPABILITY</th>
              <th class="px-space-md py-space-sm font-bold text-rust-light">CORTEN</th>
              <th class="px-space-md py-space-sm">FIREBASE AUTH</th>
              <th class="px-space-md py-space-sm">SUPABASE GOTRUE</th>
              <th class="px-space-md py-space-sm">AWS COGNITO</th>
            </tr>
          </thead>
          <tbody>
            <tr class="transition-colors hover:bg-primary/5">
              <td class="px-space-md py-space-sm font-semibold text-text-primary">Password Hashing</td>
              <td class="px-space-md py-space-sm font-code-inline font-bold text-amber-spark">Argon2id built-in</td>
              <td class="px-space-md py-space-sm font-code-inline text-text-muted">Modified scrypt</td>
              <td class="px-space-md py-space-sm font-code-inline text-text-muted">bcrypt (GoTrue)</td>
              <td class="px-space-md py-space-sm font-code-inline text-text-muted">SRP / Managed</td>
            </tr>
            <tr class="transition-colors hover:bg-primary/5">
              <td class="px-space-md py-space-sm font-semibold text-text-primary">Multi-Tenant Isolation</td>
              <td class="px-space-md py-space-sm font-code-inline font-bold text-amber-spark">Strict project_id + CI intrusion suite</td>
              <td class="px-space-md py-space-sm text-text-muted">Separate GCP project</td>
              <td class="px-space-md py-space-sm text-text-muted">1 GoTrue stack / project</td>
              <td class="px-space-md py-space-sm text-text-muted">Separate User Pools</td>
            </tr>
            <tr class="transition-colors hover:bg-primary/5">
              <td class="px-space-md py-space-sm font-semibold text-text-primary">Refresh Rotation &amp; Sessions</td>
              <td class="px-space-md py-space-sm font-bold text-on-surface">Per-device list + revoke + logout-all</td>
              <td class="px-space-md py-space-sm text-text-muted">Revoke all only (Admin SDK)</td>
              <td class="px-space-md py-space-sm text-text-muted">Refresh rotation built-in</td>
              <td class="px-space-md py-space-sm text-text-muted">Device tracking opt-in</td>
            </tr>
            <tr class="transition-colors hover:bg-primary/5">
              <td class="px-space-md py-space-sm font-semibold text-text-primary">OAuth 2.0 Providers (V1)</td>
              <td class="px-space-md py-space-sm font-bold text-on-surface">Google, Apple (JWKS) + GitHub (Code)</td>
              <td class="px-space-md py-space-sm text-text-muted">Google, Apple, GitHub…</td>
              <td class="px-space-md py-space-sm text-text-muted">20+ providers via GoTrue</td>
              <td class="px-space-md py-space-sm text-text-muted">Hosted UI / SAML / OIDC</td>
            </tr>
            <tr class="transition-colors hover:bg-primary/5">
              <td class="px-space-md py-space-sm font-semibold text-text-primary">Self-Hosted Footprint</td>
              <td class="px-space-md py-space-sm font-code-inline font-bold text-amber-spark">Same single binary (Community)</td>
              <td class="px-space-md py-space-sm text-text-muted">Not self-hostable</td>
              <td class="px-space-md py-space-sm text-text-muted">Dedicated GoTrue + Kong</td>
              <td class="px-space-md py-space-sm text-text-muted">Not self-hostable</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- SECTION 07 // Related Modules & Feedback Widget -->
    <section id="related" class="mb-space-xl mt-space-3xl flex scroll-mt-24 flex-col gap-space-lg">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-primary-container px-space-xs py-0.5 font-label-caps text-label-caps text-on-primary-container">07</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">Related Modules &amp; Deep Dives</h2>
      </div>

      <div class="grid grid-cols-1 gap-space-md md:grid-cols-3">
        <NuxtLink to="/docs/data" class="group flex flex-col gap-space-xs rounded bg-surface-container p-space-md shadow-sm transition-colors hover:bg-surface-container-high">
          <div class="flex items-center justify-between text-rust-light">
            <span class="font-headline-sm text-headline-sm">Data &amp; Security Rules</span>
            <span class="transition-transform group-hover:translate-x-1">→</span>
          </div>
          <p class="font-body-sm text-body-sm text-text-muted">
            Combine JWT user identity with server-side rules (<code class="font-code-inline text-amber-spark">allow write: owner == auth.uid</code>) on every collection.
          </p>
        </NuxtLink>

        <NuxtLink to="/docs/messaging" class="group flex flex-col gap-space-xs rounded bg-surface-container p-space-md shadow-sm transition-colors hover:bg-surface-container-high">
          <div class="flex items-center justify-between text-amber-spark">
            <span class="font-headline-sm text-headline-sm">Presence &amp; Messaging</span>
            <span class="transition-transform group-hover:translate-x-1">→</span>
          </div>
          <p class="font-body-sm text-body-sm text-text-muted">
            Use end-user JWTs to create private conversations, stream messages on <code class="font-code-inline text-amber-spark">conv:{id}</code>, and track online presence.
          </p>
        </NuxtLink>

        <NuxtLink to="/docs/editions" class="group flex flex-col gap-space-xs rounded bg-surface-container p-space-md shadow-sm transition-colors hover:bg-surface-container-high">
          <div class="flex items-center justify-between text-primary">
            <span class="font-headline-sm text-headline-sm">Éditions &amp; Self-Hosting</span>
            <span class="transition-transform group-hover:translate-x-1">→</span>
          </div>
          <p class="font-body-sm text-body-sm text-text-muted">
            Auth (Email + OAuth ×3 + Sessions) is 100% included in both Community self-hosted and Cloud editions.
          </p>
        </NuxtLink>
      </div>

      <!-- Feedback Box -->
      <div class="flex flex-col items-start justify-between gap-space-md rounded bg-surface-container-lowest p-space-lg shadow-sm sm:flex-row sm:items-center">
        <div class="flex flex-col gap-1">
          <span class="font-headline-sm text-headline-sm text-text-primary">Was this authentication guide helpful?</span>
          <span class="font-body-sm text-body-sm text-text-muted">Help us keep Corten developer references accurate and clear.</span>
        </div>
        <div v-if="feedbackGiven" class="font-code-inline text-code-inline text-amber-spark">
          ✓ Thank you for your feedback!
        </div>
        <div v-else class="flex items-center gap-space-xs">
          <button
            type="button"
            class="flex cursor-pointer items-center gap-1 rounded bg-surface-container-high px-space-md py-1.5 font-label-md text-label-md text-on-surface transition-colors hover:bg-primary-container hover:text-on-primary-container"
            @click="feedbackGiven = true"
          >
            <span>👍</span>
            <span>Yes</span>
          </button>
          <button
            type="button"
            class="flex cursor-pointer items-center gap-1 rounded bg-surface-container-high px-space-md py-1.5 font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-variant"
            @click="feedbackGiven = true"
          >
            <span>👎</span>
            <span>No</span>
          </button>
          <span class="mx-1 text-steel-accent">•</span>
          <a
            href="https://github.com/yannick20/corten-site/blob/main/app/pages/docs/auth.vue"
            target="_blank"
            rel="noopener noreferrer"
            class="flex items-center gap-1 font-label-md text-label-md text-rust-light transition-colors hover:text-amber-spark"
          >
            <span>✎</span>
            <span>Edit on GitHub</span>
          </a>
        </div>
      </div>
    </section>
  </DocsShell>
</template>
