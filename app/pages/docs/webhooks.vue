<script setup lang="ts">
import type { EndpointDoc } from '~/components/EndpointDetailModal.vue'
import { webhookEndpoints } from '~/data/webhookEndpoints'

useHead({ title: 'Docs — Webhooks — Corten' })
definePageMeta({ layout: 'docs' })

const { l } = useI18n()

const toc = [
  { label: 'Overview', anchor: '#overview' },
  { label: '01 · Create a Webhook', anchor: '#create-webhook' },
  { label: '02 · Verify the Signature', anchor: '#verify-signature' },
  { label: '03 · Retries & Dead-Letter', anchor: '#retries' },
  { label: '04 · Security (SSRF & Secrets)', anchor: '#security' },
  { label: '05 · Endpoints Reference', anchor: '#endpoints' },
  { label: '06 · Next Steps', anchor: '#explore' },
]

const codeSnippets = [
  {
    label: 'TypeScript (@corten/sdk)',
    badge: '@corten/sdk',
    code: `import { init } from '@corten/sdk';
import { createHmac } from 'node:crypto';

const corten = init({
  url: 'http://localhost:8080',
  apiKey: process.env.CORTEN_API_KEY,
});

// 1. Manage endpoints (console JWT required)
corten.setConsoleToken(process.env.CORTEN_CONSOLE_TOKEN!);

const { id, secret } = await corten.webhooks.create(projectId, {
  url: 'https://chez-moi.com/hooks/corten',
  events: ['orders:*', 'notes:created'],   // or ['*']
});
console.log('save this secret now:', secret);   // shown ONCE

await corten.webhooks.list(projectId);
await corten.webhooks.deliveries(projectId, id);
await corten.webhooks.rotateSecret(projectId, id);

// 2. Receiver — verify X-Corten-Signature (anti-replay: 5 min window)
app.post('/hooks/corten', (req, res) => {
  const [tPart, v1Part] = (req.get('x-corten-signature') ?? '').split(',');
  const t = tPart.split('=')[1];
  if (Math.abs(Date.now() / 1000 - Number(t)) > 300) {
    return res.status(400).send('stale timestamp');
  }
  const expected = createHmac('sha256', secret)
    .update(t + '.' + req.rawBody)          // raw body, not parsed JSON
    .digest('hex');
  if (expected !== v1Part.split('=')[1]) {
    return res.status(401).send('bad signature');
  }
  const { event, data } = JSON.parse(req.rawBody);
  console.log(event, data);
  res.sendStatus(200);
});`,
  },
  {
    label: 'Python (corten-sdk)',
    badge: 'corten-sdk',
    code: `import asyncio, hashlib, hmac, time
from flask import Flask, request, abort
from corten import AsyncCortenClient

client = AsyncCortenClient(url="http://localhost:8080", api_key="corten_…")
client.set_console_token(os.environ["CORTEN_CONSOLE_TOKEN"])

async def manage():
    # 1. Create an endpoint — secret returned ONCE
    created = await client.webhooks.create(
        project_id,
        url="https://chez-moi.com/hooks/corten",
        events=["orders:*", "notes:created"],  # or ["*"]
    )
    print("save this secret now:", created.secret)

    await client.webhooks.list(project_id)
    await client.webhooks.deliveries(project_id, created.id)
    await client.webhooks.rotate_secret(project_id, created.id)

# 2. Receiver — verify X-Corten-Signature (anti-replay: 5 min window)
app = Flask(__name__)
SECRET = bytes.fromhex(created.secret)

@app.post("/hooks/corten")
def hook():
    sig = request.headers.get("X-Corten-Signature", "")   # "t=…,v1=…"
    t, v1 = sig.split(",") if "," in sig else ("", "")
    ts = t.split("=")[-1]
    if abs(time.time() - int(ts or 0)) > 300:
        abort(400, "stale timestamp")
    expected = hmac.new(SECRET, ts.encode() + b"." + request.get_data(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, v1.split("=")[-1]):
        abort(401, "bad signature")
    print(request.get_json()["event"])
    return "", 200`,
  },
  {
    label: 'Flutter (corten_sdk_flutter)',
    badge: 'corten_sdk_flutter',
    code: `import 'package:corten_sdk_flutter/corten_sdk_flutter.dart';

final corten = CortenClient(
  url: 'http://localhost:8080',
  apiKey: 'corten_…',
);

// 1. Manage endpoints (console JWT required — e.g. stored after console login)
corten.setConsoleToken(consoleJwt);
await corten.webhooks.create(
  projectId,
  CreateWebhookInput(
    url: 'https://chez-moi.com/hooks/corten',
    events: ['orders:*', 'notes:created'],  // or ['*']
  ),
);
// → WebhookSecret.secret : shown ONCE — persist it securely

final endpoints = await corten.webhooks.list(projectId);
final deliveries = await corten.webhooks.deliveries(projectId, endpoints.first.id);
await corten.webhooks.rotateSecret(projectId, endpoints.first.id);

// 2. Flutter apps usually consume webhooks server-side; to verify a
//    delivery inside Dart (e.g. a Dart shelf receiver):
final expected = Hmac(sha256, secretCodeUnits)
    .convert('\${t}.\${rawBody}');   // compare constant-time with v1`,
  },
  {
    label: 'cURL (Console API)',
    badge: 'CONSOLE API',
    code: `# 1. Create a webhook endpoint (console token) — secret shown ONCE
curl -X POST "$CORTEN_URL/console/webhooks?project=$PROJECT_ID" \
  -H "Authorization: Bearer $CONSOLE_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://chez-moi.com/hooks/corten","events":["orders:*","notes:created"]}'
# → {"data":{"id":"…","secret":"<64 hex chars>"}}

# 2. List deliveries (last 30)
curl "$CORTEN_URL/console/webhooks/$ENDPOINT_ID/deliveries?project=$PROJECT_ID" \
  -H "Authorization: Bearer $CONSOLE_TOKEN"

# 3. Rotate the secret (old one invalidated immediately)
curl -X POST "$CORTEN_URL/console/webhooks/$ENDPOINT_ID/rotate?project=$PROJECT_ID" \
  -H "Authorization: Bearer $CONSOLE_TOKEN"`,
  },
]

const activeLang = ref('TypeScript (@corten/sdk)')
const selectedEndpoint = ref<EndpointDoc | null>(null)

function methodBadgeClass(method: EndpointDoc['method']) {
  if (method === 'GET') return 'bg-surface-container-high text-amber-spark'
  if (method === 'DELETE') return 'bg-error-container/60 text-error'
  if (method === 'PUT') return 'bg-secondary-container/40 text-secondary'
  return 'bg-primary-container/25 text-rust-light'
}
const codeCopied = ref(false)
async function copyActiveCode() {
  const snip = codeSnippets.find((s) => s.label === activeLang.value)
  if (snip) await navigator.clipboard.writeText(snip.code)
  codeCopied.value = true
  setTimeout(() => (codeCopied.value = false), 1600)
}
</script>

<template>
  <DocsShell :raw-body="true" :toc="toc" edit-path="app/pages/docs/webhooks.vue">
    <!-- Technical Spec Pills -->
    <div id="overview" class="flex scroll-mt-24 flex-wrap items-center gap-space-xs pt-space-xs">
      <div class="flex items-center gap-1.5 rounded bg-surface-container-low px-space-sm py-1 shadow-sm">
        <span class="h-1.5 w-1.5 animate-ping rounded-full bg-amber-spark" />
        <span class="font-label-caps text-label-caps text-text-muted">PROTOCOL:</span>
        <span class="font-code-inline text-code-inline text-text-primary">Signed HTTP POST</span>
      </div>
      <div class="flex items-center gap-1.5 rounded bg-surface-container-low px-space-sm py-1 shadow-sm">
        <span class="font-code-inline text-[14px] text-rust-light">⚡</span>
        <span class="font-label-caps text-label-caps text-text-muted">TRIGGER:</span>
        <span class="font-code-inline text-code-inline text-amber-spark">Every Data Event</span>
      </div>
      <div class="flex items-center gap-1.5 rounded bg-surface-container-low px-space-sm py-1 shadow-sm">
        <span class="font-code-inline text-[14px] text-text-muted">↻</span>
        <span class="font-label-caps text-label-caps text-text-muted">RETRY:</span>
        <span class="font-code-inline text-code-inline text-text-primary">5× Backoff 30s×2ⁿ</span>
      </div>
      <div class="flex items-center gap-1.5 rounded bg-surface-container-low px-space-sm py-1 shadow-sm">
        <span class="font-code-inline text-[14px] text-rust-core">🛡</span>
        <span class="font-label-caps text-label-caps text-text-muted">SECURITY:</span>
        <span class="font-code-inline text-code-inline text-text-primary">HMAC-SHA256 + SSRF Guard</span>
      </div>
    </div>

    <!-- Header Banner -->
    <header class="relative mb-space-2xl mt-space-md overflow-hidden rounded bg-surface-container-low p-space-lg shadow-md lg:p-space-xl">
      <div class="pointer-events-none absolute -right-16 -top-16 h-96 w-96 rounded-full bg-gradient-to-br from-primary-container/20 to-transparent blur-3xl" />
      <div class="relative z-10 max-w-4xl">
        <div class="mb-space-sm flex items-center gap-space-xs">
          <span class="rounded bg-surface-container-high px-space-xs py-0.5 font-label-caps text-label-caps text-amber-spark">
            CORE SUBSYSTEM :: OUTBOUND WEBHOOKS
          </span>
          <span class="font-code-inline text-body-sm text-text-muted">API v1</span>
        </div>
        <h1 class="mb-space-sm font-headline-lg text-headline-lg tracking-tight text-text-primary">
          Signed Outbound Webhooks
        </h1>
        <p class="font-body-lg text-body-lg leading-relaxed text-on-surface-variant">
          Every data event (<code class="font-code-inline text-amber-spark">created</code>, <code class="font-code-inline text-amber-spark">updated</code>, <code class="font-code-inline text-amber-spark">deleted</code> per collection) can POST to your own infrastructure — signed with <code class="font-code-inline text-amber-spark">HMAC-SHA256</code>, retried with exponential backoff, and safe by design: fully asynchronous delivery with an SSRF guard.
        </p>
      </div>
    </header>

    <!-- Quick Metric Stat Grid -->
    <section class="mb-space-2xl grid grid-cols-1 gap-space-md md:grid-cols-3">
      <div class="group relative overflow-hidden rounded bg-surface-container-low p-space-lg shadow-sm transition-colors hover:bg-surface-container">
        <div class="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-rust-core to-amber-spark" />
        <div class="mb-space-xs flex items-center justify-between">
          <span class="font-label-caps text-label-caps text-text-muted">EVENTS</span>
          <span class="font-code-inline text-[18px] text-rust-light">⇄</span>
        </div>
        <div class="mb-1 font-headline-lg text-headline-lg font-mono tracking-tight text-text-primary">
          3 Ops <span class="font-label-md text-label-md text-amber-spark">+ Wildcards</span>
        </div>
        <p class="font-body-sm text-body-sm text-text-muted">
          Subscribe to <code class="font-code-inline text-on-surface">collection:event</code> triples, <code class="font-code-inline text-on-surface">collection:*</code> wildcards or <code class="font-code-inline text-on-surface">*</code> for everything.
        </p>
      </div>

      <div class="group relative overflow-hidden rounded bg-surface-container-low p-space-lg shadow-sm transition-colors hover:bg-surface-container">
        <div class="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-amber-spark to-rust-light" />
        <div class="mb-space-xs flex items-center justify-between">
          <span class="font-label-caps text-label-caps text-text-muted">SIGNATURE</span>
          <span class="font-code-inline text-[18px] text-amber-spark">🛡</span>
        </div>
        <div class="mb-1 font-headline-lg text-headline-lg font-mono tracking-tight text-text-primary">
          HMAC <span class="font-label-md text-label-md text-rust-light">SHA-256</span>
        </div>
        <p class="font-body-sm text-body-sm text-text-muted">
          <code class="font-code-inline text-on-surface">X-Corten-Signature: t=…,v1=…</code> — Stripe-style, constant-time verified, 5-minute anti-replay window.
        </p>
      </div>

      <div class="group relative overflow-hidden rounded bg-surface-container-low p-space-lg shadow-sm transition-colors hover:bg-surface-container">
        <div class="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-rust-light to-rust-core" />
        <div class="mb-space-xs flex items-center justify-between">
          <span class="font-label-caps text-label-caps text-text-muted">RELIABILITY</span>
          <span class="font-code-inline text-[18px] text-rust-light">↻</span>
        </div>
        <div class="mb-1 font-headline-lg text-headline-lg font-mono tracking-tight text-text-primary">
          Retry <span class="font-label-md text-label-md text-rust-light">×5 → Dead-letter</span>
        </div>
        <p class="font-body-sm text-body-sm text-text-muted">
          10 s timeout per attempt, exponential backoff, full delivery history in the console — never blocks writes.
        </p>
      </div>
    </section>

    <!-- Section 01: Create a Webhook -->
    <section id="create-webhook" class="mb-space-3xl flex scroll-mt-24 flex-col gap-space-md">
      <div class="flex flex-col gap-space-xs">
        <div class="flex items-center gap-2">
          <span class="font-label-caps text-label-caps uppercase text-amber-spark">01 // CREATE</span>
          <span class="h-px flex-1 bg-surface-container-high" />
        </div>
        <h2 class="font-headline-md text-headline-md text-text-primary">
          Create a Webhook &amp; Store the Secret
        </h2>
        <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
          Configure endpoints in the console (<NuxtLink to="/console/webhooks" class="text-amber-spark hover:underline">Console → Webhooks</NuxtLink>) or via the API. At creation Corten returns a 256-bit secret — stored encrypted (<code class="rounded bg-surface-container-high px-1 font-code-inline text-code-inline text-rust-light">AES-256-GCM</code>, derived per project) and shown <strong class="text-text-primary">only once</strong>. Rotation returns a new secret and invalidates the old one immediately.
        </p>
      </div>

      <div class="overflow-hidden rounded bg-code-surface shadow-lg">
        <div class="flex flex-wrap items-center justify-between gap-space-xs bg-surface-container-lowest px-space-md py-space-sm">
          <div class="flex flex-wrap items-center gap-space-xs">
            <button
              v-for="s in codeSnippets"
              :key="s.label"
              type="button"
              class="cursor-pointer rounded px-space-sm py-1 font-label-md text-label-md transition-colors"
              :class="activeLang === s.label
                ? 'bg-primary-container text-on-primary-container'
                : 'text-text-muted hover:text-text-primary'"
              @click="activeLang = s.label"
            >{{ s.label }}</button>
          </div>
          <div class="flex items-center gap-space-sm">
            <span class="flex items-center gap-1 font-code-inline text-body-sm text-text-muted">
              <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-spark" />
              {{ codeSnippets.find(x => x.label === activeLang)?.badge }}
            </span>
            <button
              type="button"
              class="flex cursor-pointer items-center gap-1 rounded bg-surface-container px-2 py-1 font-label-md text-label-md text-text-muted transition-colors hover:bg-surface-container-high hover:text-text-primary"
              @click="copyActiveCode"
            >
              <span :class="codeCopied ? 'text-amber-spark' : ''">{{ codeCopied ? 'Copied!' : 'Copy' }}</span>
            </button>
          </div>
        </div>
        <div class="overflow-x-auto p-space-lg font-code-inline text-code-inline leading-relaxed text-on-surface">
          <pre><code>{{ codeSnippets.find(x => x.label === activeLang)?.code }}</code></pre>
        </div>
      </div>

      <div class="rounded bg-surface-container-low p-space-lg shadow-sm">
        <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">Delivery Payload</h3>
        <div class="rounded bg-code-surface p-space-md font-code-inline text-code-inline text-on-surface">
{ "event": "notes:created",<br />&nbsp;&nbsp;"project_id": "01a2…",<br />&nbsp;&nbsp;"data": { … } }
        </div>
      </div>
    </section>

    <!-- Section 02: Verify the Signature -->
    <section id="verify-signature" class="mb-space-3xl flex scroll-mt-24 flex-col gap-space-lg">
      <div class="flex flex-col gap-space-xs">
        <div class="flex items-center gap-2">
          <span class="font-label-caps text-label-caps uppercase text-amber-spark">02 // SIGNATURE</span>
          <span class="h-px flex-1 bg-surface-container-high" />
        </div>
        <h2 class="font-headline-md text-headline-md text-text-primary">
          Verify <code class="font-code-inline text-amber-spark">X-Corten-Signature</code>
        </h2>
        <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
          Compute <code class="font-code-inline text-amber-spark">HMAC-SHA256(secret, "&lt;t&gt;.&lt;raw body&gt;")</code> over the raw request body — same scheme as Stripe — compare with a constant-time function and reject timestamps older than 5 minutes (anti-replay).
        </p>
      </div>
      <div class="grid grid-cols-2 gap-space-md md:grid-cols-4">
        <div class="rounded bg-surface-container-low p-space-md shadow-sm">
          <span class="mb-1 block font-code-inline text-code-inline text-amber-spark">X-Corten-Signature</span>
          <span class="font-body-sm text-body-sm text-text-muted">t=…,v1=… (HMAC)</span>
        </div>
        <div class="rounded bg-surface-container-low p-space-md shadow-sm">
          <span class="mb-1 block font-code-inline text-code-inline text-primary">X-Corten-Event</span>
          <span class="font-body-sm text-body-sm text-text-muted">notes:created</span>
        </div>
        <div class="rounded bg-surface-container-low p-space-md shadow-sm">
          <span class="mb-1 block font-code-inline text-code-inline text-rust-light">X-Corten-Delivery</span>
          <span class="font-body-sm text-body-sm text-text-muted">unique id (idempotency)</span>
        </div>
        <div class="rounded bg-surface-container-low p-space-md shadow-sm">
          <span class="mb-1 block font-code-inline text-code-inline text-error">Raw body</span>
          <span class="font-body-sm text-body-sm text-text-muted">sign before parsing</span>
        </div>
      </div>
    </section>

    <!-- Section 03: Retries & Dead-Letter -->
    <section id="retries" class="mb-space-3xl flex scroll-mt-24 flex-col gap-space-lg">
      <div class="flex flex-col gap-space-xs">
        <div class="flex items-center gap-2">
          <span class="font-label-caps text-label-caps uppercase text-amber-spark">03 // RELIABILITY</span>
          <span class="h-px flex-1 bg-surface-container-high" />
        </div>
        <h2 class="font-headline-md text-headline-md text-text-primary">
          Retries &amp; Dead-Letter
        </h2>
        <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
          Delivery is fully asynchronous — a down receiver can never slow down or break your writes.
        </p>
      </div>
      <div class="grid grid-cols-1 gap-space-md md:grid-cols-4">
        <div class="rounded bg-surface-container-low p-space-lg shadow-sm transition-shadow hover:shadow-md">
          <span class="font-code-inline text-code-inline text-emerald-400">2xx</span>
          <p class="mt-space-xs font-body-sm text-body-sm leading-relaxed text-on-surface-variant">{{ l('Delivered instantly, recorded with its status code.', 'Livré immédiatement, enregistré avec son code HTTP.') }}</p>
        </div>
        <div class="rounded bg-surface-container-low p-space-lg shadow-sm transition-shadow hover:shadow-md">
          <span class="font-code-inline text-code-inline text-amber-spark">↻ Retry</span>
          <p class="mt-space-xs font-body-sm text-body-sm leading-relaxed text-on-surface-variant">5 attempts, backoff 30 s × 2ⁿ (max 15 min), timeout 10 s per attempt.</p>
        </div>
        <div class="rounded bg-surface-container-low p-space-lg shadow-sm transition-shadow hover:shadow-md">
          <span class="font-code-inline text-code-inline text-error">Dead-letter</span>
          <p class="mt-space-xs font-body-sm text-body-sm leading-relaxed text-on-surface-variant">{{ l('After 5 failures: marked failed, visible in the console with status code and error.', 'Après 5 échecs : marqué failed, visible en console avec code HTTP et erreur.') }}</p>
        </div>
        <div class="rounded bg-surface-container-low p-space-lg shadow-sm transition-shadow hover:shadow-md">
          <span class="font-code-inline text-code-inline text-primary">Retention</span>
          <p class="mt-space-xs font-body-sm text-body-sm leading-relaxed text-on-surface-variant">{{ l('Finished deliveries purged after 7 days.', 'Livraisons terminées purgées après 7 jours.') }}</p>
        </div>
      </div>
    </section>

    <!-- Section 04: Security -->
    <section id="security" class="mb-space-3xl flex scroll-mt-24 flex-col gap-space-lg">
      <div class="flex flex-col gap-space-xs">
        <div class="flex items-center gap-2">
          <span class="font-label-caps text-label-caps uppercase text-amber-spark">04 // SECURITY</span>
          <span class="h-px flex-1 bg-surface-container-high" />
        </div>
        <h2 class="font-headline-md text-headline-md text-text-primary">
          SSRF Guard &amp; Secrets at Rest
        </h2>
        <ul class="list-inside list-disc font-body-md text-body-md leading-relaxed text-on-surface-variant">
          <li>{{ l('Private/internal hosts rejected at creation: 10/8, 172.16/12, 192.168/16, 169.254/16 (cloud metadata), *.internal, *.local and IPv6 ULA.', 'Hôtes privés/interne rejetés à la création : 10/8, 172.16/12, 192.168/16, 169.254/16 (metadata cloud), *.internal, *.local et ULA IPv6.') }}</li>
          <li>{{ l('https required for public URLs — http only accepted toward 127.0.0.1/localhost for local development.', 'https requis pour les URL publiques — http accepté uniquement vers 127.0.0.1/localhost en développement local.') }}</li>
          <li>{{ l('Secrets encrypted at rest (AES-256-GCM, per-project key) and never displayed again after creation.', 'Secrets chiffrés au repos (AES-256-GCM, clé par projet) et jamais réaffichés après la création.') }}</li>
          <li>{{ l('Every creation and secret rotation is recorded in the append-only audit log.', 'Chaque création et rotation de secret est enregistrée dans le journal d’audit append-only.') }}</li>
        </ul>
      </div>
    </section>

    <!-- Section 05: Endpoints Reference -->
    <section id="endpoints" class="mb-space-3xl flex scroll-mt-24 flex-col gap-space-md">
      <div class="flex flex-col gap-space-xs">
        <div class="flex items-center gap-2">
          <span class="font-label-caps text-label-caps uppercase text-amber-spark">05 // API REFERENCE</span>
          <span class="h-px flex-1 bg-surface-container-high" />
        </div>
        <h2 class="font-headline-md text-headline-md text-text-primary">
          Console Endpoints
        </h2>
      </div>
      <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
        Complete reference of every webhook console route: endpoint CRUD, delivery history and secret rotation. <strong class="text-text-primary">Click any row</strong> to open the scrollable detail modal with full URL, method, required headers, params, body fields, response and error codes.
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
              v-for="ep in webhookEndpoints"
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

    <!-- Section 06: Explore — Next Steps & Related Modules -->
    <section id="explore" class="mb-space-2xl scroll-mt-24">
      <div class="mb-space-xs flex items-center gap-space-xs">
        <span class="font-label-caps text-label-caps text-amber-spark">SECTION 06</span>
        <span class="text-steel-accent">/</span>
        <span class="font-label-caps text-label-caps text-text-muted">EXPLORE</span>
      </div>
      <h2 class="mb-space-lg font-headline-md text-headline-md text-text-primary">Next Steps &amp; Related Modules</h2>

      <div class="grid grid-cols-1 gap-space-md md:grid-cols-3">
        <NuxtLink to="/docs/data" class="group flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
          <div>
            <div class="mb-space-sm flex items-center justify-between text-text-muted">
              <span class="font-label-caps text-label-caps uppercase">EVENT SOURCE</span>
              <span class="text-primary transition-transform group-hover:translate-x-1">→</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-primary">Real-Time Database</h3>
            <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
              Every <code class="font-code-inline text-amber-spark">created</code> / <code class="font-code-inline text-amber-spark">updated</code> / <code class="font-code-inline text-amber-spark">deleted</code> write in a JSONB collection can fire a webhook — combine queries, rules and encryption with outbound hooks.
            </p>
          </div>
          <div class="mt-space-lg font-code-inline text-code-inline text-amber-spark">
            Read: Real-Time Database →
          </div>
        </NuxtLink>

        <NuxtLink to="/docs/push" class="group flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
          <div>
            <div class="mb-space-sm flex items-center justify-between text-text-muted">
              <span class="font-label-caps text-label-caps uppercase">NOTIFY USERS</span>
              <span class="text-rust-light transition-transform group-hover:translate-x-1">→</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-rust-light">Push Notifications</h3>
            <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
              Webhooks reach <strong class="text-text-primary">your servers</strong>; push reaches your <strong class="text-text-primary">users' devices</strong> (APNs/FCM/Web Push). Same event triggers, two delivery paths.
            </p>
          </div>
          <div class="mt-space-lg font-code-inline text-code-inline text-rust-light">
            Read: Push Notifications →
          </div>
        </NuxtLink>

        <NuxtLink to="/docs/cron" class="group flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
          <div>
            <div class="mb-space-sm flex items-center justify-between text-text-muted">
              <span class="font-label-caps text-label-caps uppercase">TIME-DRIVEN HOOKS</span>
              <span class="text-amber-spark transition-transform group-hover:translate-x-1">→</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-amber-spark">Cron Jobs &amp; Edge Functions</h3>
            <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
              Event-driven (webhooks) and time-driven (cron → HTTP webhook or Edge Function) outbound calls share the same signed, retried delivery philosophy.
            </p>
          </div>
          <div class="mt-space-lg font-code-inline text-code-inline text-amber-spark">
            Read: Cron Jobs →
          </div>
        </NuxtLink>
      </div>
    </section>
  </DocsShell>
</template>
