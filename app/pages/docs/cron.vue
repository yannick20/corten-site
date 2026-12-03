<script setup lang="ts">
import type { EndpointDoc } from '~/components/EndpointDetailModal.vue'
import { cronEndpoints } from '~/data/cronEndpoints'

useHead({ title: 'Docs — Cron Jobs & Scheduled Tasks — Corten' })
definePageMeta({ layout: 'docs' })

const toc = [
  { label: 'Overview', anchor: '#overview' },
  { label: '01 · Anatomy & Scheduling', anchor: '#anatomy' },
  { label: '02 · SDKs & cURL', anchor: '#sdk-usage' },
  { label: '03 · Execution & Retries', anchor: '#execution' },
  { label: '04 · Cron Endpoints', anchor: '#endpoints' },
  { label: '05 · Next Steps', anchor: '#next-steps-section' },
]

// Section 02: Multi-SDK tabs (real SDKs)
type LangTab = 'ts' | 'py' | 'dart' | 'curl'
const activeLang = ref<LangTab>('ts')
const codeCopied = ref(false)

const codeSnippets: Record<LangTab, { label: string; code: string }> = {
  ts: {
    label: 'TypeScript (@corten/sdk)',
    code: `import { init } from '@corten/sdk';

const corten = init({
  url: 'http://localhost:8080',
  apiKey: process.env.CORTEN_API_KEY,
});
corten.setConsoleToken(process.env.CORTEN_CONSOLE_JWT!); // console routes

// 1. Schedule a nightly webhook (5-field UTC cron expression)
const job = await corten.cron.create('PROJECT_ID', {
  name: 'nightly-cleanup',
  schedule: '0 3 * * *',
  target_type: 'http',
  target_url: 'https://api.example.com/cleanup',
  headers: { 'X-Webhook-Secret': 'shhh' },   // sealed AES-256-GCM
  payload: { dryRun: true },
});

// 2. Trigger immediately & inspect the run
const run = await corten.cron.triggerServer(job.name);  // api_key data-plane
console.log(run.status, run.duration_ms);  // "success" 42`,
  },
  py: {
    label: 'Python (corten-sdk)',
    code: `import os
from corten import init

async with init(
    url="http://localhost:8080",
    api_key=os.environ["CORTEN_API_KEY"],
) as corten:
    corten.set_console_token(os.environ["CORTEN_CONSOLE_JWT"])

    # 1. Schedule a recurring Edge Function call (Cloud)
    job = await corten.cron.create(
        "PROJECT_ID",
        name="hourly-report",
        schedule="0 * * * *",
        target_type="function",
        target_function="generate_report",
    )

    # 2. Server-to-server manual trigger (api_key data-plane)
    run = await corten.cron.trigger_server(job.name)
    print(run.status, run.http_status)`,
  },
  dart: {
    label: 'Flutter (corten_sdk_flutter)',
    code: `import 'package:corten_sdk_flutter/corten_sdk_flutter.dart';

final corten = Corten.init(
  url: 'http://localhost:8080',
  apiKey: const String.fromEnvironment('CORTEN_API_KEY'),
);
corten.setConsoleToken(const String.fromEnvironment('CORTEN_CONSOLE_JWT'));

// 1. Schedule a webhook every 15 minutes
final job = await corten.cron.create(
  'PROJECT_ID',
  const CreateCronJobInput(
    name: 'sync-inbox',
    schedule: '*/15 * * * *',
    targetUrl: 'https://api.example.com/sync',
  ),
);

// 2. Inspect execution history from the Console API
final runs = await corten.cron.runs('PROJECT_ID', job.id);
for (final run in runs) {
  debugPrint(run.status);
}`,
  },
  curl: {
    label: 'cURL',
    code: `# 1. Create a cron job (Console API — JWT développeur)
curl -X POST "$CORTEN_URL/console/cron?project=$PROJECT_ID" \\
  -H "Authorization: Bearer $CONSOLE_JWT" \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "nightly-cleanup",
    "schedule": "0 3 * * *",
    "target_type": "http",
    "target_url": "https://api.example.com/cleanup",
    "headers": { "X-Webhook-Secret": "shhh" }
  }'

# 2. Server-to-server immediate trigger (api_key)
curl -X POST "$CORTEN_URL/v1/cron/nightly-cleanup/trigger" \\
  -H "Authorization: Bearer $CORTEN_API_KEY"`,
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

const feedbackGiven = ref(false)
</script>

<template>
  <DocsShell :raw-body="true" :toc="toc" edit-path="app/pages/docs/cron.vue">
    <!-- Breadcrumb -->
    <nav id="overview" class="flex scroll-mt-24 flex-wrap items-center gap-space-xs pt-space-lg pb-space-md font-label-md text-label-md text-text-muted">
      <NuxtLink to="/docs" class="transition-colors hover:text-on-surface">Docs</NuxtLink>
      <span class="text-steel-accent">/</span>
      <NuxtLink to="/docs/data" class="transition-colors hover:text-on-surface">Core Services</NuxtLink>
      <span class="text-steel-accent">/</span>
      <span class="text-rust-light">Cron Jobs &amp; Scheduled Tasks</span>
    </nav>

    <!-- Page Header -->
    <header class="pb-space-2xl">
      <div class="mb-space-md flex flex-wrap items-center justify-between gap-space-md">
        <div class="flex flex-wrap items-center gap-space-sm">
          <span class="inline-flex items-center gap-1.5 rounded-full bg-surface-container-high px-space-sm py-1 font-label-caps text-label-caps text-amber-spark">
            <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-spark" />
            SKIP LOCKED · 5S TICK
          </span>
          <span class="rounded bg-surface-container-low px-space-sm py-1 font-label-caps text-label-caps text-on-surface-variant">ALL EDITIONS</span>
          <span class="rounded bg-surface-container-low px-space-sm py-1 font-label-caps text-label-caps text-on-surface-variant">WEBHOOK + EDGE TARGETS</span>
        </div>
        <div class="flex items-center gap-space-md rounded-lg bg-surface-container-low px-space-md py-space-xs shadow-sm">
          <div class="flex flex-col">
            <span class="font-label-caps text-label-caps text-text-muted">RETRY BACKOFF</span>
            <span class="font-code-inline text-code-inline text-amber-spark">exponential ×3</span>
          </div>
          <svg aria-hidden="true" class="h-7 w-20 text-rust-light" fill="none" viewBox="0 0 80 28">
            <path d="M2 22 L12 18 L22 20 L32 11 L42 14 L52 7 L62 12 L70 5 L78 8" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" />
            <circle cx="78" cy="8" fill="#F2A65A" r="2.5" />
          </svg>
        </div>
      </div>

      <h1 class="mb-space-md font-headline-lg text-headline-lg text-text-primary">Cron Jobs &amp; Scheduled Tasks</h1>
      <p class="max-w-3xl font-body-lg text-body-lg text-on-surface-variant">
        Standard 5-field UTC cron expressions executed by an internal <code class="font-code-inline text-amber-spark">SKIP LOCKED</code> worker — call webhooks or Cloud Edge Functions on schedule, with per-attempt timeout, exponential retries, and a full run history. Available in <strong class="text-text-primary">every edition</strong>, including the self-hosted Community binary.
      </p>
    </header>

    <!-- Section 1: Anatomy & Scheduling -->
    <section id="anatomy" class="flex flex-col gap-space-lg pb-space-3xl">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-primary-container/20 px-space-xs py-0.5 font-code-inline text-code-inline text-rust-light">01</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">1. Anatomy &amp; Scheduling</h2>
      </div>
      <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
        A cron job pairs a slug, a schedule and a target. The scheduler polls due jobs every 5 seconds with <code class="font-code-inline text-amber-spark">FOR UPDATE SKIP LOCKED</code> — safe across multiple instances — and computes <code class="font-code-inline text-amber-spark">next_run_at</code> from standard UNIX cron semantics (minute hour dom month dow, UTC).
      </p>

      <div class="grid grid-cols-1 gap-space-lg md:grid-cols-3">
        <div class="flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-colors hover:bg-surface-container">
          <div>
            <div class="mb-space-md flex items-center justify-between">
              <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-container-high font-code-inline text-[16px] text-rust-light">⏱</div>
              <span class="font-label-caps text-label-caps text-amber-spark">SCHEDULE</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">Standard cron, UTC</h3>
            <p class="font-body-sm text-body-sm text-on-surface-variant">
              <code class="font-code-inline text-amber-spark">0 3 * * *</code> nightly at 03:00 · <code class="font-code-inline text-amber-spark">*/15 * * * *</code> every 15 min · <code class="font-code-inline text-amber-spark">0 9 * * 1-5</code> weekdays at 09:00. Invalid expressions are rejected at creation (400).
            </p>
          </div>
          <div class="flex items-center justify-between rounded bg-surface-container-lowest/50 px-space-sm py-space-xs pt-space-sm">
            <span class="font-label-caps text-label-caps text-text-muted">VALIDATION</span>
            <span class="font-code-inline text-code-inline text-on-surface">at create + update</span>
          </div>
        </div>

        <div class="flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-colors hover:bg-surface-container">
          <div>
            <div class="mb-space-md flex items-center justify-between">
              <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-container-high font-code-inline text-[16px] text-rust-light">⇄</div>
              <span class="font-label-caps text-label-caps text-amber-spark">TARGETS</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">HTTP webhook or Edge Function</h3>
            <p class="font-body-sm text-body-sm text-on-surface-variant">
              <code class="font-code-inline text-amber-spark">http</code> targets receive the job payload as JSON with <code class="font-code-inline text-amber-spark">X-Corten-Cron-Job</code> and your sealed headers. <code class="font-code-inline text-amber-spark">function</code> targets invoke a deployed Edge Function (Cloud only).
            </p>
          </div>
          <div class="flex items-center justify-between rounded bg-surface-container-lowest/50 px-space-sm py-space-xs pt-space-sm">
            <span class="font-label-caps text-label-caps text-text-muted">HEADERS</span>
            <span class="font-code-inline text-code-inline text-on-surface">AES-256-GCM sealed</span>
          </div>
        </div>

        <div class="flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-colors hover:bg-surface-container">
          <div>
            <div class="mb-space-md flex items-center justify-between">
              <div class="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-container-high font-code-inline text-[16px] text-rust-light">◔</div>
              <span class="font-label-caps text-label-caps text-amber-spark">OBSERVABILITY</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">Full run history</h3>
            <p class="font-body-sm text-body-sm text-on-surface-variant">
              Every execution lands in <code class="font-code-inline text-amber-spark">cron_runs</code>: status, attempts, HTTP code, duration and a 2 KiB response preview — queryable via the Console API.
            </p>
          </div>
          <div class="flex items-center justify-between rounded bg-surface-container-lowest/50 px-space-sm py-space-xs pt-space-sm">
            <span class="font-label-caps text-label-caps text-text-muted">MANUAL RUN</span>
            <span class="font-code-inline text-code-inline text-on-surface">POST /trigger</span>
          </div>
        </div>
      </div>
    </section>

    <!-- Section 2: SDKs & cURL -->
    <section id="sdk-usage" class="flex flex-col gap-space-lg pb-space-3xl">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-primary-container/20 px-space-xs py-0.5 font-code-inline text-code-inline text-rust-light">02</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">2. SDKs &amp; cURL</h2>
      </div>
      <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
        Console routes (<code class="font-code-inline text-amber-spark">/console/cron</code>) require a developer Console JWT — set it once with <code class="font-code-inline text-amber-spark">setConsoleToken()</code>. Server-to-server triggers (<code class="font-code-inline text-amber-spark">/v1/cron</code>) authenticate with the project api_key.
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

    <!-- Section 3: Execution & Retries -->
    <section id="execution" class="flex flex-col gap-space-lg pb-space-3xl">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-primary-container/20 px-space-xs py-0.5 font-code-inline text-code-inline text-rust-light">03</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">3. Execution, Timeout &amp; Retries</h2>
      </div>

      <div class="grid grid-cols-1 gap-space-lg lg:grid-cols-12">
        <div class="flex flex-col justify-between gap-space-md rounded-xl bg-surface-container-low p-space-lg shadow-sm lg:col-span-7">
          <div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">Run lifecycle</h3>
            <p class="mb-space-md font-body-md text-body-md text-on-surface-variant">
              Each due job is claimed atomically (<code class="font-code-inline text-amber-spark">SKIP LOCKED</code>), <code class="font-code-inline text-amber-spark">next_run_at</code> advances immediately (no missed ticks), then the target is executed with up to <code class="font-code-inline text-amber-spark">max_retries</code> extra attempts on failure with exponential backoff (200 ms × 2ⁿ).
            </p>
          </div>
          <div class="grid grid-cols-2 gap-space-sm sm:grid-cols-4">
            <div class="rounded-lg bg-surface-container-lowest p-space-sm">
              <span class="mb-1 block font-code-inline text-code-inline text-amber-spark">success</span>
              <span class="font-body-sm text-body-sm text-text-muted">2xx from target</span>
            </div>
            <div class="rounded-lg bg-surface-container-lowest p-space-sm">
              <span class="mb-1 block font-code-inline text-code-inline text-rust-light">failed</span>
              <span class="font-body-sm text-body-sm text-text-muted">Retries exhausted</span>
            </div>
            <div class="rounded-lg bg-surface-container-lowest p-space-sm">
              <span class="mb-1 block font-code-inline text-code-inline text-primary">timeout_ms</span>
              <span class="font-body-sm text-body-sm text-text-muted">500–30000 / attempt</span>
            </div>
            <div class="rounded-lg bg-surface-container-lowest p-space-sm">
              <span class="mb-1 block font-code-inline text-code-inline text-error">409</span>
              <span class="font-body-sm text-body-sm text-text-muted">Duplicate slug</span>
            </div>
          </div>
        </div>

        <div class="flex flex-col justify-between gap-space-md rounded-xl bg-surface-container-low p-space-lg shadow-sm lg:col-span-5">
          <div>
            <div class="mb-space-xs flex items-center gap-space-xs">
              <span class="font-code-inline text-[18px] text-rust-light">✓</span>
              <h3 class="font-headline-sm text-headline-sm text-text-primary">Self-Hosted Included</h3>
            </div>
            <p class="font-body-md text-body-md text-on-surface-variant">
              The scheduler worker ships in <strong class="text-text-primary">all editions</strong> — Community self-hosted binaries run cron jobs locally with the same SKIP LOCKED semantics. Only the <code class="font-code-inline text-amber-spark">function</code> target type requires Cloud/Enterprise (Edge Functions module).
            </p>
          </div>
          <div class="flex items-center justify-between rounded bg-surface-container-lowest px-space-sm py-space-xs">
            <span class="font-label-caps text-label-caps text-text-muted">WORKER TICK</span>
            <span class="font-code-inline text-code-inline text-amber-spark">5s · SKIP LOCKED</span>
          </div>
        </div>
      </div>
    </section>

    <!-- Section 04 // API REFERENCE: Cron Endpoints -->
    <section id="endpoints" class="flex scroll-mt-24 flex-col gap-space-lg pb-space-3xl">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-primary-container/20 px-space-xs py-0.5 font-code-inline text-code-inline text-rust-light">04</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">4. Cron API Endpoints (8 Routes)</h2>
      </div>
      <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
        Complete reference of every cron route in <code class="font-code-inline text-amber-spark">corten-server</code>: 6 Console routes (CRUD, trigger, runs) and 2 server-to-server data-plane routes. <strong class="text-text-primary">Click any row</strong> to open the detail modal with URL, method, headers, params, body fields, response and errors.
      </p>

      <div class="overflow-x-auto rounded-xl bg-surface-container-low shadow-sm">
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
              v-for="ep in cronEndpoints"
              :key="ep.method + ep.path"
              role="button"
              tabindex="0"
              class="group cursor-pointer border-t border-surface-container-high/40 transition-colors hover:bg-primary/10"
              @click="selectedEndpoint = ep"
              @keydown.enter="selectedEndpoint = ep"
            >
              <td class="px-space-md py-space-sm">
                <span class="inline-block rounded px-2 py-0.5 font-code-inline text-[11px] font-bold" :class="methodBadgeClass(ep.method)">{{ ep.method }}</span>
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

    <!-- SECTION 05 // CONTINUATIONS & NEXT STEPS -->
    <section id="next-steps-section" class="mb-space-2xl scroll-mt-24">
      <div class="mb-space-xs flex items-center gap-space-xs">
        <span class="font-label-caps text-label-caps text-amber-spark">SECTION 05</span>
        <span class="text-steel-accent">/</span>
        <span class="font-label-caps text-label-caps text-text-muted">SYSTEM CONTINUATIONS</span>
      </div>
      <h2 class="mb-space-lg font-headline-md text-headline-md text-text-primary">Next Steps &amp; Related Architecture</h2>

      <div class="grid grid-cols-1 gap-space-md md:grid-cols-3">
        <NuxtLink to="/docs/functions" class="group flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
          <div>
            <div class="mb-space-sm flex items-center justify-between text-text-muted">
              <span class="font-label-caps text-label-caps uppercase">EDGE COMPUTE (CLOUD)</span>
              <span class="text-primary transition-transform group-hover:translate-x-1">→</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-primary">Edge Functions</h3>
            <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
              Deploy JS handlers in the embedded Boa sandbox and target them directly from cron jobs with <code class="font-code-inline text-amber-spark">target_type: "function"</code>.
            </p>
          </div>
          <div class="mt-space-lg font-code-inline text-code-inline text-amber-spark">
            Read: Edge Functions →
          </div>
        </NuxtLink>

        <NuxtLink to="/docs/push" class="group flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
          <div>
            <div class="mb-space-sm flex items-center justify-between text-text-muted">
              <span class="font-label-caps text-label-caps uppercase">NOTIFICATIONS (CLOUD)</span>
              <span class="text-rust-light transition-transform group-hover:translate-x-1">→</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-rust-light">Push Notifications</h3>
            <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
              Combine scheduled webhooks with rule-triggered pushes to send digests and reminders via APNs, FCM or Web Push.
            </p>
          </div>
          <div class="mt-space-lg font-code-inline text-code-inline text-rust-light">
            Read: Push Notifications →
          </div>
        </NuxtLink>

        <NuxtLink to="/docs/editions" class="group flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
          <div>
            <div class="mb-space-sm flex items-center justify-between text-text-muted">
              <span class="font-label-caps text-label-caps uppercase">EDITIONS</span>
              <span class="text-amber-spark transition-transform group-hover:translate-x-1">→</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-amber-spark">Self-Hosting &amp; Editions</h3>
            <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
              Compare what ships in the Community binary (cron included) against Cloud/Enterprise modules.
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
          <span class="font-body-md text-body-md text-text-primary">Was this cron jobs reference helpful?</span>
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
            href="https://github.com/yannick20/corten-site/blob/main/app/pages/docs/cron.vue"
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
