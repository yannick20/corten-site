<script setup lang="ts">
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
]

const codeSnippets = [
  {
    label: 'cURL',
    code: `# 1. Create a webhook endpoint (console token) — secret shown ONCE
curl -X POST "$CORTEN_URL/console/webhooks?project=$PROJECT_ID" \\
  -H "Authorization: Bearer $CONSOLE_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"url":"https://chez-moi.com/hooks/corten","events":["orders:*","notes:created"]}'
# → {"data":{"id":"…","secret":"<64 hex chars>"}}

# 2. Delete an endpoint
curl -X DELETE "$CORTEN_URL/console/webhooks/$ENDPOINT_ID?project=$PROJECT_ID" \\
  -H "Authorization: Bearer $CONSOLE_TOKEN"`,
  },
  {
    label: 'Node.js',
    code: `import { createHmac, timingSafeEqual } from 'node:crypto'

// Express-style handler — verify X-Corten-Signature (anti-replay: 5 min window)
app.post('/hooks/corten', (req, res) => {
  const sig = req.get('x-corten-signature') ?? ''   // "t=1699999999,v1=<hex>"
  const [tPart, v1Part] = sig.split(',')
  const t = tPart.split('=')[1]
  const v1 = v1Part.split('=')[1]

  if (Math.abs(Date.now() / 1000 - Number(t)) > 300) {
    return res.status(400).send('stale timestamp')
  }
  const expected = createHmac('sha256', process.env.CORTEN_WEBHOOK_SECRET)
    .update(t + '.' + req.rawBody)                  // raw body, not parsed JSON
    .digest('hex')
  if (!timingSafeEqual(Buffer.from(expected), Buffer.from(v1))) {
    return res.status(401).send('bad signature')
  }

  const { event, data } = JSON.parse(req.rawBody)   // "orders:created", {…}
  console.log(event, data)
  res.sendStatus(200)
})`,
  },
  {
    label: 'Python',
    code: `import hashlib, hmac, time
from flask import Flask, request, abort

app = Flask(__name__)
SECRET = bytes.fromhex("<your-webhook-secret>")

@app.post("/hooks/corten")
def hook():
    sig = request.headers.get("X-Corten-Signature", "")  # "t=…,v1=…"
    t, v1 = sig.split(",") if "," in sig else ("", "")
    ts = t.split("=")[-1]
    if abs(time.time() - int(ts or 0)) > 300:
        abort(400, "stale timestamp")
    expected = hmac.new(SECRET, ts.encode() + b"." + request.get_data(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, v1.split("=")[-1]):
        abort(401, "bad signature")

    payload = request.get_json()
    print(payload["event"], payload["data"])
    return "", 200`,
  },
]

const activeLang = ref('cURL')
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
    <!-- Breadcrumb -->
    <nav class="flex scroll-mt-24 flex-wrap items-center gap-space-xs pt-space-lg pb-space-md font-label-md text-label-md text-text-muted">
      <NuxtLink to="/docs" class="transition-colors hover:text-on-surface">Docs</NuxtLink>
      <span class="text-steel-accent">/</span>
      <span class="text-rust-light">Webhooks</span>
    </nav>

    <!-- Page Header -->
    <header class="pb-space-2xl">
      <div class="mb-space-md flex flex-wrap items-center gap-space-sm">
        <span class="inline-flex items-center gap-1.5 rounded-full bg-surface-container-high px-space-sm py-1 font-label-caps text-label-caps text-amber-spark">
          <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-spark" />
          HMAC-SHA256 · ALL EDITIONS
        </span>
        <span class="rounded bg-surface-container-low px-space-sm py-1 font-label-caps text-label-caps text-on-surface-variant">Retry ×5</span>
        <span class="rounded bg-surface-container-low px-space-sm py-1 font-label-caps text-label-caps text-on-surface-variant">Dead-letter</span>
      </div>
      <h1 class="mb-space-md font-headline-lg text-headline-lg text-text-primary">Webhooks</h1>
      <p class="max-w-3xl font-body-lg text-body-lg text-on-surface-variant">
        Outbound signed HTTP callbacks: every data event (<code class="font-code-inline text-amber-spark">created</code>, <code class="font-code-inline text-amber-spark">updated</code>, <code class="font-code-inline text-amber-spark">deleted</code> per collection) can POST to your own infrastructure — signed with HMAC-SHA256, retried with exponential backoff, and safe by design (async delivery, SSRF-protected).
      </p>
    </header>

    <!-- 01 · Create -->
    <section id="create-webhook" class="scroll-mt-24 pb-space-2xl">
      <div class="mb-space-md flex items-center gap-space-sm">
        <span class="rounded bg-primary-container/20 px-space-xs py-0.5 font-code-inline text-code-inline text-rust-light">01</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">Create a Webhook</h2>
      </div>
      <div class="grid grid-cols-1 gap-space-lg lg:grid-cols-12">
        <div class="rounded-xl bg-surface-container-low p-space-lg shadow-sm lg:col-span-6">
          <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">{{ l('Events filter', 'Filtre d’événements') }}</h3>
          <p class="font-body-md text-body-md text-on-surface-variant">
            Subscribe with <code class="font-code-inline text-amber-spark">collection:event</code> triples, <code class="font-code-inline text-amber-spark">collection:*</code> wildcards, or <code class="font-code-inline text-amber-spark">*</code> for everything. The payload carries the event name, the project id and the full document.
          </p>
          <div class="mt-space-md rounded-lg bg-surface-container-lowest p-space-md font-code-inline text-code-inline text-on-surface">
            { "event": "notes:created",<br />
            &nbsp;&nbsp;"project_id": "01a2…",<br />
            &nbsp;&nbsp;"data": { "title": "…", … } }
          </div>
        </div>
        <div class="rounded-xl bg-surface-container-low p-space-lg shadow-sm lg:col-span-6">
          <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">{{ l('Secret — shown once', 'Secret — affiché une fois') }}</h3>
          <p class="font-body-md text-body-md text-on-surface-variant">
            At creation, Corten returns a 256-bit secret. It is stored encrypted (AES-256-GCM, project key) and can be rotated anytime — rotation returns a new secret and invalidates the old one immediately. Manage everything in the console: <NuxtLink to="/console/webhooks" class="text-amber-spark hover:underline">Console → Webhooks</NuxtLink>.
          </p>
        </div>
      </div>

      <!-- Code tabs -->
      <div class="mt-space-lg overflow-hidden rounded-xl border border-steel-accent bg-charcoal-surface shadow-md">
        <div class="flex items-center justify-between border-b border-steel-accent/60 px-space-md py-space-xs">
          <div class="flex gap-space-xs">
            <button
              v-for="s in codeSnippets"
              :key="s.label"
              type="button"
              class="cursor-pointer rounded px-space-sm py-1 font-label-md text-label-md transition-colors"
              :class="activeLang === s.label ? 'bg-primary-container/25 text-rust-light' : 'text-text-muted hover:text-on-surface'"
              @click="activeLang = s.label"
            >
              {{ s.label }}
            </button>
          </div>
          <button
            type="button"
            class="cursor-pointer rounded border border-steel-accent px-2 py-0.5 font-label-sm text-label-sm text-text-muted hover:text-on-surface"
            @click="copyActiveCode"
          >
            {{ codeCopied ? '✓' : l('Copy', 'Copier') }}
          </button>
        </div>
        <pre class="overflow-x-auto p-space-md font-code-inline text-[13px] leading-relaxed text-on-surface"><code>{{ codeSnippets.find(s => s.label === activeLang)?.code }}</code></pre>
      </div>
    </section>

    <!-- 02 · Signature -->
    <section id="verify-signature" class="scroll-mt-24 pb-space-2xl">
      <div class="mb-space-md flex items-center gap-space-sm">
        <span class="rounded bg-primary-container/20 px-space-xs py-0.5 font-code-inline text-code-inline text-rust-light">02</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">Verify the Signature</h2>
      </div>
      <div class="rounded-xl bg-surface-container-low p-space-lg shadow-sm">
        <p class="mb-space-md font-body-md text-body-md text-on-surface-variant">
          Every delivery carries <code class="font-code-inline text-amber-spark">X-Corten-Signature: t=&lt;unix&gt;,v1=&lt;hex&gt;</code>, <code class="font-code-inline text-code-inline">X-Corten-Event</code> and <code class="font-code-inline text-code-inline">X-Corten-Delivery</code> (unique id). Compute <code class="font-code-inline text-code-inline">HMAC-SHA256(secret, "&lt;t&gt;.&lt;raw body&gt;")</code> over the raw request body — same scheme as Stripe. Compare with a constant-time function and reject timestamps older than 5 minutes (anti-replay).
        </p>
        <div class="grid grid-cols-2 gap-space-sm sm:grid-cols-4">
          <div class="rounded-lg bg-surface-container-lowest p-space-sm">
            <span class="mb-1 block font-code-inline text-code-inline text-amber-spark">X-Corten-Signature</span>
            <span class="font-body-sm text-body-sm text-text-muted">t=…,v1=… (HMAC)</span>
          </div>
          <div class="rounded-lg bg-surface-container-lowest p-space-sm">
            <span class="mb-1 block font-code-inline text-code-inline text-primary">X-Corten-Event</span>
            <span class="font-body-sm text-body-sm text-text-muted">notes:created</span>
          </div>
          <div class="rounded-lg bg-surface-container-lowest p-space-sm">
            <span class="mb-1 block font-code-inline text-code-inline text-rust-light">X-Corten-Delivery</span>
            <span class="font-body-sm text-body-sm text-text-muted">unique id (idempotency)</span>
          </div>
          <div class="rounded-lg bg-surface-container-lowest p-space-sm">
            <span class="mb-1 block font-code-inline text-code-inline text-error">Raw body</span>
            <span class="font-body-sm text-body-sm text-text-muted">sign before parsing</span>
          </div>
        </div>
      </div>
    </section>

    <!-- 03 · Retries -->
    <section id="retries" class="scroll-mt-24 pb-space-2xl">
      <div class="mb-space-md flex items-center gap-space-sm">
        <span class="rounded bg-primary-container/20 px-space-xs py-0.5 font-code-inline text-code-inline text-rust-light">03</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">Retries &amp; Dead-Letter</h2>
      </div>
      <div class="grid grid-cols-1 gap-space-md md:grid-cols-4">
        <div class="rounded-xl bg-surface-container-low p-space-md shadow-sm">
          <span class="font-code-inline text-code-inline text-emerald-400">2xx</span>
          <p class="mt-1 font-body-sm text-body-sm text-on-surface-variant">{{ l('Delivered instantly — writes are never blocked by webhooks.', 'Livré immédiatement — les écritures ne sont jamais bloquées par les webhooks.') }}</p>
        </div>
        <div class="rounded-xl bg-surface-container-low p-space-md shadow-sm">
          <span class="font-code-inline text-code-inline text-amber-spark">Retry</span>
          <p class="mt-1 font-body-sm text-body-sm text-on-surface-variant">5 attempts, backoff 30 s × 2ⁿ (max 15 min). Timeout 10 s per attempt.</p>
        </div>
        <div class="rounded-xl bg-surface-container-low p-space-md shadow-sm">
          <span class="font-code-inline text-code-inline text-error">Dead-letter</span>
          <p class="mt-1 font-body-sm text-body-sm text-on-surface-variant">{{ l('After 5 failures the delivery is marked failed — visible in the console with status code and error.', 'Après 5 échecs la livraison est marquée failed — visible en console avec code HTTP et erreur.') }}</p>
        </div>
        <div class="rounded-xl bg-surface-container-low p-space-md shadow-sm">
          <span class="font-code-inline text-code-inline text-primary">Retention</span>
          <p class="mt-1 font-body-sm text-body-sm text-on-surface-variant">{{ l('Finished deliveries are purged after 7 days.', 'Les livraisons terminées sont purgées après 7 jours.') }}</p>
        </div>
      </div>
    </section>

    <!-- 04 · Security -->
    <section id="security" class="scroll-mt-24 pb-space-2xl">
      <div class="mb-space-md flex items-center gap-space-sm">
        <span class="rounded bg-primary-container/20 px-space-xs py-0.5 font-code-inline text-code-inline text-rust-light">04</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">Security (SSRF &amp; Secrets)</h2>
      </div>
      <div class="rounded-xl border border-amber-spark/30 bg-surface-container-low p-space-lg shadow-sm">
        <ul class="list-inside list-disc font-body-md text-body-md text-on-surface-variant">
          <li>{{ l('Private/internal hosts are rejected at creation: 10/8, 172.16/12, 192.168/16, 169.254/16 (cloud metadata), *.internal, *.local and IPv6 ULA.', 'Les hôtes privés/interne sont rejetés à la création : 10/8, 172.16/12, 192.168/16, 169.254/16 (metadata cloud), *.internal, *.local et ULA IPv6.') }}</li>
          <li>{{ l('https required for public URLs (http is accepted only for 127.0.0.1/localhost — local development).', 'https requis pour les URL publiques (http accepté uniquement vers 127.0.0.1/localhost — développement local).') }}</li>
          <li>{{ l('Secrets are encrypted at rest (AES-256-GCM, derived per project) and never displayed again after creation.', 'Les secrets sont chiffrés au repos (AES-256-GCM, dérivée par projet) et jamais réaffichés après la création.') }}</li>
          <li>{{ l('Deliveries are fully asynchronous: a down receiver can never slow down or break your writes.', 'Les livraisons sont entièrement asynchrones : un récepteur en panne ne peut ni ralentir ni casser vos écritures.') }}</li>
        </ul>
      </div>
    </section>

    <!-- 05 · Endpoints -->
    <section id="endpoints" class="scroll-mt-24 pb-space-2xl">
      <div class="mb-space-md flex items-center gap-space-sm">
        <span class="rounded bg-primary-container/20 px-space-xs py-0.5 font-code-inline text-code-inline text-rust-light">05</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">Endpoints Reference</h2>
      </div>
      <div class="overflow-x-auto rounded-xl border border-steel-accent bg-charcoal-surface shadow-md">
        <table class="w-full min-w-[640px] text-left">
          <thead>
            <tr class="border-b border-steel-accent/60">
              <th class="px-space-md py-space-xs font-label-caps text-label-caps text-text-muted">Method</th>
              <th class="px-space-md py-space-xs font-label-caps text-label-caps text-text-muted">Path</th>
              <th class="px-space-md py-space-xs font-label-caps text-label-caps text-text-muted">{{ l('Description', 'Description') }}</th>
            </tr>
          </thead>
          <tbody class="font-body-sm text-body-sm">
            <tr class="border-b border-steel-accent/30"><td class="px-space-md py-space-xs font-code-inline text-code-inline text-rust-light">GET</td><td class="px-space-md py-space-xs font-code-inline text-code-inline text-on-surface">/console/webhooks?project={id}</td><td class="px-space-md py-space-xs text-on-surface-variant">{{ l('List endpoints', 'Liste des endpoints') }}</td></tr>
            <tr class="border-b border-steel-accent/30"><td class="px-space-md py-space-xs font-code-inline text-code-inline text-rust-light">POST</td><td class="px-space-md py-space-xs font-code-inline text-code-inline text-on-surface">/console/webhooks?project={id}</td><td class="px-space-md py-space-xs text-on-surface-variant">{{ l('Create — returns the secret once', 'Créer — retourne le secret une fois') }}</td></tr>
            <tr class="border-b border-steel-accent/30"><td class="px-space-md py-space-xs font-code-inline text-code-inline text-error">DELETE</td><td class="px-space-md py-space-xs font-code-inline text-code-inline text-on-surface">/console/webhooks/{id}?project={id}</td><td class="px-space-md py-space-xs text-on-surface-variant">{{ l('Delete endpoint', 'Supprimer l’endpoint') }}</td></tr>
            <tr class="border-b border-steel-accent/30"><td class="px-space-md py-space-xs font-code-inline text-code-inline text-rust-light">GET</td><td class="px-space-md py-space-xs font-code-inline text-code-inline text-on-surface">/console/webhooks/{id}/deliveries</td><td class="px-space-md py-space-xs text-on-surface-variant">{{ l('Last 30 deliveries', '30 dernières livraisons') }}</td></tr>
            <tr><td class="px-space-md py-space-xs font-code-inline text-code-inline text-rust-light">POST</td><td class="px-space-md py-space-xs font-code-inline text-code-inline text-on-surface">/console/webhooks/{id}/rotate</td><td class="px-space-md py-space-xs text-on-surface-variant">{{ l('Rotate secret (returned once)', 'Rotation du secret (retourné une fois)') }}</td></tr>
          </tbody>
        </table>
      </div>
    </section>
  </DocsShell>
</template>
