<script setup lang="ts">
import type { EndpointDoc } from '~/components/EndpointDetailModal.vue'
import { pushEndpoints } from '~/data/pushEndpoints'

useHead({ title: 'Docs — Push Notifications — Corten' })
definePageMeta({ layout: 'docs' })

const toc = [
  { label: 'Overview', anchor: '#overview' },
  { label: '01 · Provider Credentials', anchor: '#provider-credentials' },
  { label: '02 · Sending (SDKs)', anchor: '#sending-via-sdk' },
  { label: '03 · Payload Reference', anchor: '#payload-reference' },
  { label: '04 · Delivery & Triggers', anchor: '#delivery-lifecycle' },
  { label: '05 · Push Endpoints', anchor: '#endpoints' },
  { label: '06 · Next Steps', anchor: '#next-steps-section' },
]

// Section 02: Multi-SDK Send Tabs (TS, Python, Flutter, cURL — real SDKs)
type LangTab = 'ts' | 'py' | 'dart' | 'curl'
const activeLang = ref<LangTab>('ts')
const codeCopied = ref(false)

const codeSnippets: Record<LangTab, { label: string; code: string }> = {
  ts: {
    label: 'TypeScript (@corten/sdk)',
    code: `import { init } from '@corten/sdk';

const corten = init({
  url: 'http://localhost:8080',
  apiKey: process.env.CORTEN_API_KEY,   // server-to-server
});

// 1. Enqueue pushes for targeted users (202 Accepted — workers dispatch)
await corten.push.send({
  user_ids: ['0193c4b8-c52a-74ad-b974-02fb8b95b4e9'],
  title: 'Order #4092 Shipped',
  body: 'Your package is out for delivery.',
  data: { order_id: '4092' },
});

// 2. Register a native device for the logged-in end-user (JWT required)
await corten.push.register({
  platform: 'ios',
  token: apnsDeviceToken,
  app_id: 'com.example.app',
});`,
  },
  py: {
    label: 'Python (corten-sdk)',
    code: `import os
from corten import DeviceMetadata, RegisterDeviceRequest, SendPushRequest, init

async with init(
    url="http://localhost:8080",
    api_key=os.environ["CORTEN_API_KEY"],
) as corten:
    # 1. Enqueue pushes for targeted users
    await corten.push.send(SendPushRequest(
        user_ids=["0193c4b8-c52a-74ad-b974-02fb8b95b4e9"],
        title="Order #4092 Shipped",
        body="Your package is out for delivery.",
        data={"order_id": "4092"},
    ))

    # 2. Register a native device for the logged-in end-user
    await corten.push.register(RegisterDeviceRequest(
        platform="android",
        token="fcm-device-token",
        app_id="com.example.app",
    ))`,
  },
  dart: {
    label: 'Flutter (corten_sdk_flutter)',
    code: `import 'package:corten_sdk_flutter/corten_sdk_flutter.dart';

final corten = Corten.init(
  url: 'http://localhost:8080',
  apiKey: const String.fromEnvironment('CORTEN_API_KEY'),
);

// 1. Register a native device for the logged-in end-user
await corten.push.register(const RegisterDeviceRequest(
  platform: PushPlatform.ios,
  token: '<apns-device-token>',
  appId: 'com.example.app',
));

// 2. Web Push: validate VAPID key, re-subscribe if key changed, register
final subscription = await corten.push.registerWebPush(
  swRegistration,
  vapidPublicKey,
);

// 3. Enqueue pushes (server-side)
await corten.push.send(SendPushRequest(
  userIds: [bobUserId],
  title: 'Order #4092 Shipped',
  body: 'Your package is out for delivery.',
));`,
  },
  curl: {
    label: 'cURL',
    code: `# 1. Enqueue pushes for targeted users (202 Accepted — workers dispatch)
curl -X POST "$CORTEN_URL/v1/push" \\
  -H "Authorization: Bearer $CORTEN_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "user_ids": ["0193c4b8-c52a-74ad-b974-02fb8b95b4e9"],
    "title": "Order #4092 Shipped",
    "body": "Your package is out for delivery.",
    "data": { "order_id": "4092" }
  }'

# 2. Register a native device (JWT required)
curl -X POST "$CORTEN_URL/v1/devices" \\
  -H "Authorization: Bearer $USER_JWT" \\
  -H "Content-Type: application/json" \\
  -d '{"platform":"ios","token":"<apns-token>","app_id":"com.example.app"}'`,
  },
}

async function copyActiveCode() {
  await navigator.clipboard.writeText(codeSnippets[activeLang.value].code)
  codeCopied.value = true
  setTimeout(() => (codeCopied.value = false), 1600)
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
  <DocsShell :raw-body="true" :toc="toc" edit-path="app/pages/docs/push.vue">
    <!-- Breadcrumb -->
    <nav id="overview" class="flex scroll-mt-24 flex-wrap items-center gap-space-xs pt-space-lg pb-space-md font-label-md text-label-md text-text-muted">
      <NuxtLink to="/docs" class="transition-colors hover:text-on-surface">Docs</NuxtLink>
      <span class="text-steel-accent">/</span>
      <NuxtLink to="/docs/data" class="transition-colors hover:text-on-surface">Core Services</NuxtLink>
      <span class="text-steel-accent">/</span>
      <span class="text-rust-light">Push Notifications</span>
    </nav>

    <!-- Page Header -->
    <header class="pb-space-2xl">
      <div class="mb-space-md flex flex-wrap items-center justify-between gap-space-md">
        <div class="flex flex-wrap items-center gap-space-sm">
          <span class="inline-flex items-center gap-1.5 rounded-full bg-surface-container-high px-space-sm py-1 font-label-caps text-label-caps text-amber-spark">
            <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-spark" />
            WORKER QUEUE · SKIP LOCKED / REDIS STREAMS
          </span>
          <span class="rounded bg-surface-container-low px-space-sm py-1 font-label-caps text-label-caps text-on-surface-variant">APNs HTTP/2</span>
          <span class="rounded bg-surface-container-low px-space-sm py-1 font-label-caps text-label-caps text-on-surface-variant">FCM v1</span>
          <span class="rounded bg-surface-container-low px-space-sm py-1 font-label-caps text-label-caps text-on-surface-variant">Web Push (VAPID)</span>
        </div>
        <!-- Live Telemetry Mini-Widget -->
        <div class="flex items-center gap-space-md rounded-lg bg-surface-container-low px-space-md py-space-xs shadow-sm">
          <div class="flex flex-col">
            <span class="font-label-caps text-label-caps text-text-muted">RETRY POLICY</span>
            <span class="font-code-inline text-code-inline text-amber-spark">3 attempts</span>
          </div>
          <svg aria-hidden="true" class="h-7 w-20 text-rust-light" fill="none" viewBox="0 0 80 28">
            <path d="M2 22 L12 18 L22 20 L32 11 L42 14 L52 7 L62 12 L70 5 L78 8" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" />
            <circle cx="78" cy="8" fill="#F2A65A" r="2.5" />
          </svg>
        </div>
      </div>

      <h1 class="mb-space-md font-headline-lg text-headline-lg text-text-primary">Push Notifications</h1>
      <p class="max-w-3xl font-body-lg text-body-lg text-on-surface-variant">
        Unified push notification engine built into <code class="font-code-inline text-amber-spark">corten-server</code>. Dispatch to iOS, Android, and Web from a single API call with automatic token lifecycle management, exponential retry, and dead-device pruning.
      </p>

      <!-- Cloud edition warning -->
      <div class="mt-space-md flex items-start gap-space-md rounded-r-lg border-l-4 border-amber-spark bg-surface-container-low p-space-md">
        <span class="text-amber-spark">⚠</span>
        <p class="font-body-sm text-body-sm text-on-surface-variant">
          <strong class="text-text-primary">Cloud / Enterprise edition only</strong>: the push module is not compiled into the Community self-hosted binary — all push routes return 404. See <NuxtLink to="/docs/editions" class="text-amber-spark underline underline-offset-4">Editions</NuxtLink>.
        </p>
      </div>
    </header>

    <!-- Section 1: Provider Credentials -->
    <section id="provider-credentials" class="flex flex-col gap-space-lg pb-space-3xl">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-primary-container/20 px-space-xs py-0.5 font-code-inline text-code-inline text-rust-light">01</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">1. Provider Credentials</h2>
      </div>
      <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
        Configure platform credentials once via <code class="font-code-inline text-amber-spark">PUT /console/push/credentials</code>; secrets are sealed with per-project AES-256-GCM (HKDF) and never readable again. The VAPID keypair is auto-generated per project on first use.
      </p>

      <!-- 3-Column Summary Cards -->
      <div class="grid grid-cols-1 gap-space-lg md:grid-cols-3">
        <div class="flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-colors hover:bg-surface-container">
          <div>
            <div class="mb-space-md flex items-center justify-between">
              <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-container-high font-code-inline text-[18px] text-rust-light">
                iOS
              </div>
              <span class="font-label-caps text-label-caps text-amber-spark">HTTP/2</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">Apple APNs</h3>
            <p class="mb-space-md font-body-sm text-body-sm text-on-surface-variant">
              Token-based authentication using a <code class="font-code-inline text-code-inline text-amber-spark">.p8</code> Auth Key. Eliminates annual certificate renewals.
            </p>
          </div>
          <div class="flex items-center justify-between rounded bg-surface-container-lowest/50 px-space-sm py-space-xs pt-space-sm">
            <span class="font-label-caps text-label-caps text-text-muted">REQUIRED</span>
            <span class="font-code-inline text-code-inline text-on-surface">Key ID + Team ID</span>
          </div>
        </div>

        <div class="flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-colors hover:bg-surface-container">
          <div>
            <div class="mb-space-md flex items-center justify-between">
              <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-container-high font-code-inline text-[18px] text-rust-light">
                🤖
              </div>
              <span class="font-label-caps text-label-caps text-amber-spark">FCM v1</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">Google FCM</h3>
            <p class="mb-space-md font-body-sm text-body-sm text-on-surface-variant">
              OAuth2 short-lived bearer tokens automatically rotated from your Firebase Service Account JSON.
            </p>
          </div>
          <div class="flex items-center justify-between rounded bg-surface-container-lowest/50 px-space-sm py-space-xs pt-space-sm">
            <span class="font-label-caps text-label-caps text-text-muted">REQUIRED</span>
            <span class="font-code-inline text-code-inline text-on-surface">Service Account</span>
          </div>
        </div>

        <div class="flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-colors hover:bg-surface-container">
          <div>
            <div class="mb-space-md flex items-center justify-between">
              <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-container-high font-code-inline text-[18px] text-rust-light">
                🌐
              </div>
              <span class="font-label-caps text-label-caps text-amber-spark">VAPID</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">Web Push</h3>
            <p class="mb-space-md font-body-sm text-body-sm text-on-surface-variant">
              Standards-compliant P-256 keypairs auto-generated per project for Chrome, Firefox, Edge, and Safari 16+ Web Push.
            </p>
          </div>
          <div class="flex items-center justify-between rounded bg-surface-container-lowest/50 px-space-sm py-space-xs pt-space-sm">
            <span class="font-label-caps text-label-caps text-text-muted">SETUP</span>
            <span class="font-code-inline text-code-inline text-on-surface">Auto-Generated</span>
          </div>
        </div>
      </div>

      <!-- Console API Snippet -->
      <div class="overflow-hidden rounded-xl bg-code-surface shadow-md">
        <div class="flex items-center justify-between bg-surface-container-lowest px-space-md py-space-sm">
          <div class="flex items-center gap-space-sm">
            <span class="h-2 w-2 animate-pulse rounded-full bg-amber-spark" />
            <span class="font-label-caps text-label-caps text-text-muted">CONSOLE API — CREDENTIALS &amp; VAPID</span>
          </div>
        </div>
        <div class="overflow-x-auto p-space-md font-code-inline text-code-inline leading-relaxed text-on-surface">
          <pre><code><span class="text-text-muted"># 1. Get the project VAPID public key (auto-generated on first call)</span>
curl "$CORTEN_URL/console/push/vapid?project=$PROJECT_ID" \
  -H <span class="text-amber-spark">"Authorization: Bearer $CONSOLE_JWT"</span>

<span class="text-text-muted"># 2. Store APNs (.p8) and/or FCM service account (sealed AES-256-GCM)</span>
curl -X PUT <span class="text-amber-spark">"$CORTEN_URL/console/push/credentials?project=$PROJECT_ID"</span> \
  -H <span class="text-amber-spark">"Authorization: Bearer $CONSOLE_JWT"</span> \
  -H <span class="text-amber-spark">"Content-Type: application/json"</span> \
  -d <span class="text-amber-spark">'{"apns":{"p8_content":"-----BEGIN PRIVATE KEY-----","key_id":"9X2K8L","team_id":"ACME881"}}'</span></code></pre>
        </div>
      </div>
    </section>

    <!-- Section 2: Sending Notifications (SDK) -->
    <section id="sending-via-sdk" class="flex flex-col gap-space-lg pb-space-3xl">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-primary-container/20 px-space-xs py-0.5 font-code-inline text-code-inline text-rust-light">02</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">2. Sending Notifications (SDKs)</h2>
      </div>
      <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
        Target user IDs with a single unified payload. Corten automatically fans out notifications across APNs, FCM, and Web Push workers (SKIP LOCKED job queue).
      </p>

      <div class="overflow-hidden rounded-xl bg-code-surface shadow-md">
        <div class="flex flex-wrap items-center justify-between gap-space-xs bg-surface-container-lowest px-space-md py-space-sm">
          <div class="flex flex-wrap items-center gap-space-xs" role="tablist" aria-label="SDK Language">
            <button
              v-for="tab in (['ts', 'py', 'dart', 'curl'] as LangTab[])"
              :key="tab"
              type="button"
              role="tab"
              :aria-selected="activeLang === tab"
              class="cursor-pointer rounded px-space-sm py-1 font-label-md text-label-md transition-colors"
              :class="activeLang === tab
                ? 'bg-primary-container text-on-primary-container'
                : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'"
              @click="activeLang = tab"
            >{{ codeSnippets[tab].label }}</button>
          </div>
          <button
            type="button"
            class="flex cursor-pointer items-center gap-1.5 rounded bg-surface-container-high px-space-sm py-1 font-label-md text-label-md text-on-surface-variant transition-colors hover:text-on-surface"
            @click="copyActiveCode"
          >
            <span :class="codeCopied ? 'text-amber-spark' : ''">{{ codeCopied ? 'Copied' : 'Copy' }}</span>
          </button>
        </div>

        <div class="overflow-x-auto p-space-md font-code-inline text-code-inline leading-relaxed text-on-surface">
          <pre class="text-[13px] leading-6"><code>{{ codeSnippets[activeLang].code }}</code></pre>
        </div>
      </div>
    </section>

    <!-- Section 3: Payload & Platform Options -->
    <section id="payload-reference" class="flex flex-col gap-space-lg pb-space-3xl">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-primary-container/20 px-space-xs py-0.5 font-code-inline text-code-inline text-rust-light">03</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">3. Payload &amp; Platform Options</h2>
      </div>
      <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
        Corten normalizes platform-specific keys into a single schema while preserving native delivery semantics for iOS, Android, and Web.
      </p>

      <div class="overflow-hidden rounded-xl bg-surface-container-low shadow-sm">
        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-left">
            <thead>
              <tr class="bg-surface-container-high font-label-caps text-label-caps text-text-muted">
                <th class="px-space-md py-space-sm">Field</th>
                <th class="px-space-md py-space-sm">Type</th>
                <th class="px-space-md py-space-sm">Required</th>
                <th class="px-space-md py-space-sm">Platforms</th>
                <th class="px-space-md py-space-sm">Description</th>
              </tr>
            </thead>
            <tbody class="font-body-md text-body-md">
              <tr class="transition-colors hover:bg-primary-container/10">
                <td class="px-space-md py-space-md font-code-inline text-code-inline text-amber-spark">user_ids</td>
                <td class="px-space-md py-space-md font-code-inline text-code-inline text-on-surface-variant">UUID[]</td>
                <td class="px-space-md py-space-md"><span class="rounded bg-primary-container/25 px-2 py-0.5 font-label-caps text-[10px] text-rust-light">REQUIRED</span></td>
                <td class="px-space-md py-space-md font-label-caps text-label-caps text-on-surface">All platforms</td>
                <td class="px-space-md py-space-md text-on-surface-variant">Targets every registered device of each user (one job per user).</td>
              </tr>
              <tr class="bg-surface-container/40 transition-colors hover:bg-primary-container/10">
                <td class="px-space-md py-space-md font-code-inline text-code-inline text-amber-spark">title</td>
                <td class="px-space-md py-space-md font-code-inline text-code-inline text-on-surface-variant">string</td>
                <td class="px-space-md py-space-md"><span class="rounded bg-primary-container/25 px-2 py-0.5 font-label-caps text-[10px] text-rust-light">REQUIRED</span></td>
                <td class="px-space-md py-space-md font-label-caps text-label-caps text-on-surface">iOS, Android, Web</td>
                <td class="px-space-md py-space-md text-on-surface-variant">Primary notification headline displayed in the system tray.</td>
              </tr>
              <tr class="transition-colors hover:bg-primary-container/10">
                <td class="px-space-md py-space-md font-code-inline text-code-inline text-amber-spark">body</td>
                <td class="px-space-md py-space-md font-code-inline text-code-inline text-on-surface-variant">string</td>
                <td class="px-space-md py-space-md"><span class="rounded bg-primary-container/25 px-2 py-0.5 font-label-caps text-[10px] text-rust-light">REQUIRED</span></td>
                <td class="px-space-md py-space-md font-label-caps text-label-caps text-on-surface">iOS, Android, Web</td>
                <td class="px-space-md py-space-md text-on-surface-variant">Main message content. Automatically truncated if exceeding gateway limits.</td>
              </tr>
              <tr class="bg-surface-container/40 transition-colors hover:bg-primary-container/10">
                <td class="px-space-md py-space-md font-code-inline text-code-inline text-amber-spark">data</td>
                <td class="px-space-md py-space-md font-code-inline text-code-inline text-on-surface-variant">object</td>
                <td class="px-space-md py-space-md"><span class="rounded bg-surface-container-high px-2 py-0.5 font-label-caps text-[10px] text-text-muted">OPTIONAL</span></td>
                <td class="px-space-md py-space-md font-label-caps text-label-caps text-on-surface">iOS, Android, Web</td>
                <td class="px-space-md py-space-md text-on-surface-variant">Custom JSON payload (deep links, IDs) delivered with the notification.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- Section 4: Delivery Lifecycle & Dead Device Pruning -->
    <section id="delivery-lifecycle" class="flex flex-col gap-space-lg pb-space-3xl">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-primary-container/20 px-space-xs py-0.5 font-code-inline text-code-inline text-rust-light">04</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">4. Delivery Lifecycle &amp; Dead Device Pruning</h2>
      </div>

      <div class="grid grid-cols-1 gap-space-lg lg:grid-cols-12">
        <div class="flex flex-col justify-between gap-space-md rounded-xl bg-surface-container-low p-space-lg shadow-sm lg:col-span-7">
          <div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">Job Queue &amp; Delivery Status</h3>
            <p class="mb-space-md font-body-md text-body-md text-on-surface-variant">
              Push jobs are stored in <code class="font-code-inline text-amber-spark">push_jobs</code> (audit trail) and consumed by workers. Two queue backends are available: the default PostgreSQL queue (<code class="font-code-inline text-amber-spark">FOR UPDATE SKIP LOCKED</code> — mono-instance) and Redis Streams (<code class="font-code-inline text-amber-spark">XREADGROUP</code> consumer groups — scale-out). Transient failures retry up to 3 attempts before being marked failed and copied to a dead-letter stream.
            </p>
          </div>
          <div class="grid grid-cols-2 gap-space-sm sm:grid-cols-4">
            <div class="rounded-lg bg-surface-container-lowest p-space-sm">
              <span class="mb-1 block font-code-inline text-code-inline text-amber-spark">sent</span>
              <span class="font-body-sm text-body-sm text-text-muted">Delivered by worker</span>
            </div>
            <div class="rounded-lg bg-surface-container-lowest p-space-sm">
              <span class="mb-1 block font-code-inline text-code-inline text-primary">pending</span>
              <span class="font-body-sm text-body-sm text-text-muted">Retry scheduled</span>
            </div>
            <div class="rounded-lg bg-surface-container-lowest p-space-sm">
              <span class="mb-1 block font-code-inline text-code-inline text-on-surface-variant">redis</span>
              <span class="font-body-sm text-body-sm text-text-muted">In Redis stream queue</span>
            </div>
            <div class="rounded-lg bg-surface-container-lowest p-space-sm">
              <span class="mb-1 block font-code-inline text-code-inline text-rust-light">failed</span>
              <span class="font-body-sm text-body-sm text-text-muted">Max attempts hit</span>
            </div>
            <div class="rounded-lg bg-surface-container-lowest p-space-sm">
              <span class="mb-1 block font-code-inline text-code-inline text-error">invalid_token</span>
              <span class="font-body-sm text-body-sm text-text-muted">Device pruned</span>
            </div>
          </div>
        </div>

        <div class="flex flex-col justify-between gap-space-md rounded-xl bg-surface-container-low p-space-lg shadow-sm lg:col-span-5">
          <div>
            <div class="mb-space-xs flex items-center gap-space-xs">
              <span class="font-code-inline text-[18px] text-rust-light">🗑</span>
              <h3 class="font-headline-sm text-headline-sm text-text-primary">Dead Device Pruning</h3>
            </div>
            <p class="font-body-md text-body-md text-on-surface-variant">
              When APNs, FCM, or a Web Push endpoint returns <code class="font-code-inline text-code-inline text-error">410 Gone</code> or <code class="font-code-inline text-code-inline text-error">Unregistered</code>, Corten automatically purges the stale device token — preventing wasted quota and keeping device counts accurate.
            </p>
          </div>
          <div class="flex items-center justify-between rounded bg-surface-container-lowest px-space-sm py-space-xs">
            <span class="font-label-caps text-label-caps text-text-muted">MAX ATTEMPTS</span>
            <span class="font-code-inline text-code-inline text-amber-spark">3 (then dead-letter)</span>
          </div>
        </div>
      </div>

      <!-- Queue Backends (PostgreSQL vs Redis Streams) -->
      <div class="mt-space-lg rounded-xl bg-surface-container-low p-space-lg shadow-sm">
        <div class="mb-space-xs flex flex-wrap items-center justify-between gap-space-sm">
          <h3 class="font-headline-sm text-headline-sm text-text-primary">Queue Backends &amp; Horizontal Scaling</h3>
          <span class="rounded bg-surface-container-high px-space-sm py-0.5 font-label-caps text-label-caps text-amber-spark">CORTEN_PUSH_QUEUE=postgres|redis</span>
        </div>
        <p class="mb-space-md font-body-md text-body-md text-on-surface-variant">
          By default, jobs flow through PostgreSQL (<code class="font-code-inline text-amber-spark">SKIP LOCKED</code>) with an in-process dispatcher — perfect for self-hosted and mono-instance deployments. Set <code class="font-code-inline text-amber-spark">CORTEN_PUSH_QUEUE=redis</code> to extract delivery into independent worker processes: jobs are published to the <code class="font-code-inline text-amber-spark">corten:push:queue</code> stream and consumed via <code class="font-code-inline text-amber-spark">XREADGROUP</code> consumer groups — run as many <code class="font-code-inline text-code-inline text-rust-light">corten-worker</code> processes as you need, zero sticky sessions.
        </p>
        <div class="grid grid-cols-1 gap-space-sm md:grid-cols-2">
          <div class="rounded-lg bg-surface-container-lowest p-space-md">
            <div class="mb-space-xs flex items-center justify-between">
              <span class="font-label-caps text-label-caps text-amber-spark">POSTGRES (DEFAULT)</span>
              <span class="font-label-caps text-label-caps text-text-muted">MONO-INSTANCE</span>
            </div>
            <ul class="list-inside list-disc font-body-sm text-body-sm text-on-surface-variant">
              <li>Dispatcher interne dans <code class="font-code-inline text-code-inline">corten-server</code></li>
              <li>Poll 1 s, <code class="font-code-inline text-code-inline">FOR UPDATE SKIP LOCKED</code></li>
              <li>Zéro dépendance supplémentaire — idéal self-hosted</li>
            </ul>
          </div>
          <div class="rounded-lg bg-surface-container-lowest p-space-md">
            <div class="mb-space-xs flex items-center justify-between">
              <span class="font-label-caps text-label-caps text-rust-light">REDIS STREAMS</span>
              <span class="font-label-caps text-label-caps text-text-muted">SCALE-OUT</span>
            </div>
            <ul class="list-inside list-disc font-body-sm text-body-sm text-on-surface-variant">
              <li><code class="font-code-inline text-code-inline">XREADGROUP</code> group <code class="font-code-inline text-code-inline">push-workers</code></li>
              <li><code class="font-code-inline text-code-inline">XAUTOCLAIM</code> : reprise des workers morts (&gt; 60 s)</li>
              <li>Dead-letter <code class="font-code-inline text-code-inline">corten:push:queue:dead</code> après 3 essais</li>
            </ul>
          </div>
        </div>
        <p class="mt-space-md font-body-sm text-body-sm text-text-muted">
          Resilience note: if Redis is unavailable when a job is enqueued, the job automatically falls back to the PostgreSQL queue (<code class="font-code-inline text-amber-spark">status='pending'</code>) — no notification is ever lost.
        </p>
      </div>

      <!-- Rule-Based Triggers Callout -->
      <div class="rounded-xl bg-surface-container-low p-space-lg shadow-sm">
        <div class="mb-space-xs flex flex-wrap items-center justify-between gap-space-sm">
          <h3 class="font-headline-sm text-headline-sm text-text-primary">Rule-Based Triggers (<code class="font-code-inline text-amber-spark">source='rule'</code>)</h3>
          <span class="rounded bg-surface-container-high px-space-sm py-0.5 font-label-caps text-label-caps text-amber-spark">PUT /console/push/triggers</span>
        </div>
        <p class="font-body-md text-body-md text-on-surface-variant">
          Attach one automatic trigger per collection (<code class="font-code-inline text-amber-spark">created</code>, <code class="font-code-inline text-amber-spark">updated</code>, or <code class="font-code-inline text-amber-spark">any</code>) — including the pseudo-collection <code class="font-code-inline text-amber-spark">conversations</code> to notify participants on new messages. Templates interpolate <code class="font-code-inline text-amber-spark">&#123;&#123;field&#125;&#125;</code>, nested pointers <code class="font-code-inline text-amber-spark">&#123;&#123;nested/path&#125;&#125;</code>, <code class="font-code-inline text-amber-spark">&#123;&#123;doc_id&#125;&#125;</code>, and <code class="font-code-inline text-amber-spark">&#123;&#123;collection&#125;&#125;</code>.
        </p>
      </div>
    </section>

    <!-- Section 05 // API REFERENCE: Push Endpoints (8 Routes) -->
    <section id="endpoints" class="flex scroll-mt-24 flex-col gap-space-lg pb-space-3xl">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-primary-container/20 px-space-xs py-0.5 font-code-inline text-code-inline text-rust-light">05</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">5. Push API Endpoints (8 Routes)</h2>
      </div>
      <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
        Complete reference of every push route in <code class="font-code-inline text-amber-spark">corten-server</code>: user device registration, server-to-server dispatch, and the 5 console routes (VAPID, credentials GET/PUT, triggers PUT/DELETE). <strong class="text-text-primary">Click any row</strong> to open the scrollable detail modal with full URL, method, required/optional headers, params, body fields, response and error codes.
      </p>

      <div class="mt-space-xs overflow-x-auto rounded-xl bg-surface-container-low shadow-sm">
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
              v-for="ep in pushEndpoints"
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

    <!-- SECTION 06 // CONTINUATIONS & NEXT STEPS -->
    <section id="next-steps-section" class="mb-space-2xl scroll-mt-24">
      <div class="mb-space-xs flex items-center gap-space-xs">
        <span class="font-label-caps text-label-caps text-amber-spark">SECTION 06</span>
        <span class="text-steel-accent">/</span>
        <span class="font-label-caps text-label-caps text-text-muted">SYSTEM CONTINUATIONS</span>
      </div>
      <h2 class="mb-space-lg font-headline-md text-headline-md text-text-primary">Next Steps &amp; Related Architecture</h2>

      <div class="grid grid-cols-1 gap-space-md md:grid-cols-3">
        <NuxtLink to="/docs/messaging" class="group flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
          <div>
            <div class="mb-space-sm flex items-center justify-between text-text-muted">
              <span class="font-label-caps text-label-caps uppercase">MESSAGING &amp; PRESENCE</span>
              <span class="text-primary transition-transform group-hover:translate-x-1">→</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-primary">Conversations &amp; Offline Triggers</h3>
            <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
              Combine live WebSocket conversations with the <code class="font-code-inline text-amber-spark">conversations</code> rule trigger to notify offline participants automatically.
            </p>
          </div>
          <div class="mt-space-lg font-code-inline text-code-inline text-amber-spark">
            Read: Presence &amp; Messaging →
          </div>
        </NuxtLink>

        <NuxtLink to="/docs/storage" class="group flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
          <div>
            <div class="mb-space-sm flex items-center justify-between text-text-muted">
              <span class="font-label-caps text-label-caps uppercase">RICH ATTACHMENTS</span>
              <span class="text-rust-light transition-transform group-hover:translate-x-1">→</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-rust-light">Encrypted File Storage</h3>
            <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
              Store AES-256-GCM sealed media on any S3-compatible bucket and attach short-lived HMAC signed URLs inside your push <code class="font-code-inline text-amber-spark">data</code> payload.
            </p>
          </div>
          <div class="mt-space-lg font-code-inline text-code-inline text-rust-light">
            Read: Storage &amp; S3 →
          </div>
        </NuxtLink>

        <NuxtLink to="/docs/editions" class="group flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
          <div>
            <div class="mb-space-sm flex items-center justify-between text-text-muted">
              <span class="font-label-caps text-label-caps uppercase">CLOUD VS COMMUNITY</span>
              <span class="text-amber-spark transition-transform group-hover:translate-x-1">→</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-amber-spark">Self-Hosting &amp; Editions</h3>
            <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
              Compare the Cloud/Enterprise push queue and quota limits against the Community self-hosted single binary.
            </p>
          </div>
          <div class="mt-space-lg font-code-inline text-code-inline text-amber-spark">
            Read: Self-Hosting &amp; Editions →
          </div>
        </NuxtLink>
      </div>

      <!-- Technical Feedback Box -->
      <div class="mt-space-xl flex flex-col items-center justify-between gap-space-md rounded-xl bg-surface-container-low p-space-md sm:flex-row">
        <div class="flex items-center gap-space-sm">
          <span class="font-code-inline text-[20px] text-amber-spark">▌_</span>
          <span class="font-body-md text-body-md text-text-primary">Was this push notifications reference helpful?</span>
        </div>
        <div v-if="feedbackGiven" class="font-label-md text-label-md text-amber-spark">
          ✓ Thank you for your feedback!
        </div>
        <div v-else class="flex items-center gap-space-xs">
          <button
            type="button"
            class="flex cursor-pointer items-center gap-1 rounded bg-surface-container-high px-space-sm py-1.5 font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container"
            @click="feedbackGiven = true"
          >
            <span class="text-amber-spark">👍</span>
            <span>Yes</span>
          </button>
          <button
            type="button"
            class="flex cursor-pointer items-center gap-1 rounded bg-surface-container-high px-space-sm py-1.5 font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container"
            @click="feedbackGiven = true"
          >
            <span class="text-text-muted">👎</span>
            <span>No</span>
          </button>
          <a
            href="https://github.com/yannick20/corten-site/blob/main/app/pages/docs/push.vue"
            target="_blank"
            rel="noopener noreferrer"
            class="ml-space-xs flex items-center gap-1 rounded bg-surface-container px-space-sm py-1.5 font-label-md text-label-md text-rust-light transition-colors hover:text-amber-spark"
          >
            <span>✎</span>
            <span>Edit on GitHub</span>
          </a>
        </div>
      </div>
    </section>
  </DocsShell>
</template>
