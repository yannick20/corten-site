<script setup lang="ts">
useHead({ title: 'Docs — In-App Messaging — Corten' })
definePageMeta({ layout: 'docs' })

const { l } = useI18n()

const toc = computed(() => [
  { label: l('Overview', 'Aperçu'), anchor: '#overview' },
  { label: l('01 · Create a Campaign', '01 · Créer une campagne'), anchor: '#create-campaign' },
  { label: l('02 · Fetch & Render in the App', '02 · Récupérer et afficher dans l’app'), anchor: '#fetch-render' },
  { label: l('03 · Trigger Types', '03 · Types de déclencheurs'), anchor: '#triggers' },
  { label: l('04 · Frequency Cap & Audience', '04 · Plafond de fréquence & audience'), anchor: '#frequency' },
  { label: l('05 · Endpoints Reference', '05 · Référence API'), anchor: '#endpoints' },
])

const codeSnippets = [
  {
    label: 'TypeScript (@corten/sdk)',
    badge: '@corten/sdk',
    code: `import { init } from '@corten/sdk';

const corten = init({
  url: 'http://localhost:8080',
  apiKey: process.env.CORTEN_API_KEY,
});

// 1. Manage campaigns (console JWT required)
corten.setConsoleToken(process.env.CORTEN_CONSOLE_TOKEN!);

const campaign = await corten.inapp.create(projectId, {
  name: 'Welcome',
  trigger: { type: 'app_open' },
  audience: { all: true },
  content: {
    title: 'Welcome 🎉',
    body: 'Create your first document',
    cta_label: 'Get started',
    layout: 'card',
  },
  frequency_cap: 1,
});

await corten.inapp.list(projectId);
await corten.inapp.toggle(projectId, campaign.id, false);

// 2. In the app — fetch targeted messages at the trigger point
const messages = await corten.inapp.messages();   // GET /v1/inapp (user JWT)
for (const m of messages) {
  renderCard(m.content);                          // { title, body, cta_label, … }
  await corten.inapp.track(m.id);                 // mark the click
}`,
  },
  {
    label: 'Python (corten-sdk)',
    badge: 'corten-sdk',
    code: `import os
from corten import AsyncCortenClient

client = AsyncCortenClient(url="http://localhost:8080", api_key="corten_…")

# 1. Manage campaigns (console JWT required)
client.set_console_token(os.environ["CORTEN_CONSOLE_TOKEN"])

campaign = await client.inapp.create(
    project_id,
    name="Welcome",
    trigger={"type": "app_open"},
    audience={"all": True},
    content={
        "title": "Bienvenue 🎉",
        "body": "Créez votre premier document",
        "cta_label": "Commencer",
        "layout": "card",
    },
    frequency_cap=1,
)

# 2. In the app — fetch targeted messages at the trigger point
messages = await client.inapp.messages()   # GET /v1/inapp (JWT utilisateur)
for m in messages:
    render_card(m.content)
    await client.inapp.track(m.id)         # marque le clic`,
  },
  {
    label: 'Flutter (corten_sdk_flutter)',
    badge: 'corten_sdk_flutter',
    code: `import 'package:corten_sdk_flutter/corten_sdk_flutter.dart';

final corten = CortenClient(url: 'http://localhost:8080', apiKey: 'corten_…');

// 1. Manage campaigns (console JWT required)
corten.setConsoleToken(consoleJwt);

final campaign = await corten.inapp.create(
  projectId,
  CreateInAppCampaignInput(
    name: 'Welcome',
    trigger: {'type': 'app_open'},
    audience: {'all': true},
    content: {
      'title': 'Welcome 🎉',
      'body': 'Create your first document',
      'cta_label': 'Get started',
      'layout': 'card',
    },
    frequency_cap: 1,
  ),
);

// 2. In the app — fetch targeted messages at the trigger point
final messages = await corten.inapp.messages();   // GET /v1/inapp
for (final m in messages) {
  renderCard(m.content);                          // { title, body, … }
  await corten.inapp.track(m.id);                 // mark the click
}`,
  },
]

const activeLang = ref('TypeScript (@corten/sdk)')
const codeCopied = ref(false)
async function copyActiveCode() {
  const snip = codeSnippets.find((s) => s.label === activeLang.value)
  if (snip) await navigator.clipboard.writeText(snip.code)
  codeCopied.value = true
  setTimeout(() => (codeCopied.value = false), 1600)
}
</script>

<template>
  <DocsShell :raw-body="true" :toc="toc" edit-path="app/pages/docs/inapp.vue">
    <!-- Technical Spec Pills -->
    <div id="overview" class="flex scroll-mt-24 flex-wrap items-center gap-space-xs pt-space-xs">
      <div class="flex items-center gap-1.5 rounded bg-surface-container-low px-space-sm py-1 shadow-sm">
        <span class="h-1.5 w-1.5 animate-ping rounded-full bg-amber-spark" />
        <span class="font-label-caps text-label-caps text-text-muted">PROTOCOL:</span>
        <span class="font-code-inline text-code-inline text-text-primary">REST + JWT utilisateur</span>
      </div>
      <div class="flex items-center gap-1.5 rounded bg-surface-container-low px-space-sm py-1 shadow-sm">
        <span class="font-code-inline text-[14px] text-rust-light">⚡</span>
        <span class="font-label-caps text-label-caps text-text-muted">TRIGGER:</span>
        <span class="font-code-inline text-code-inline text-amber-spark">App Open · Data Event</span>
      </div>
      <div class="flex items-center gap-1.5 rounded bg-surface-container-low px-space-sm py-1 shadow-sm">
        <span class="font-code-inline text-[14px] text-text-muted">🔕</span>
        <span class="font-label-caps text-label-caps text-text-muted">PERMISSION:</span>
        <span class="font-code-inline text-code-inline text-text-primary">Not required</span>
      </div>
      <div class="flex items-center gap-1.5 rounded bg-surface-container-low px-space-sm py-1 shadow-sm">
        <span class="font-code-inline text-[14px] text-rust-core">🛡</span>
        <span class="font-label-caps text-label-caps text-text-muted">CAP:</span>
        <span class="font-code-inline text-code-inline text-text-primary">Per-user frequency cap</span>
      </div>
    </div>

    <!-- Header Banner -->
    <header class="relative mb-space-2xl mt-space-md overflow-hidden rounded bg-surface-container-low p-space-lg shadow-md lg:p-space-xl">
      <div class="pointer-events-none absolute -right-16 -top-16 h-96 w-96 rounded-full bg-gradient-to-br from-primary-container/20 to-transparent blur-3xl" />
      <div class="relative z-10 max-w-4xl">
        <div class="mb-space-sm flex items-center gap-space-xs">
          <span class="rounded bg-surface-container-high px-space-xs py-0.5 font-label-caps text-label-caps text-amber-spark">
            CORE SUBSYSTEM :: IN-APP MESSAGING
          </span>
          <span class="font-code-inline text-body-sm text-text-muted">API v1</span>
        </div>
        <h1 class="mb-space-sm font-headline-lg text-headline-lg tracking-tight text-text-primary">
          In-App Messaging
        </h1>
        <p class="font-body-lg text-body-lg leading-relaxed text-on-surface-variant">
          Targeted campaigns rendered <strong class="text-text-primary">inside your app</strong> — cards, banners and modals triggered by app open or data events, with per-user frequency caps and impression/click analytics. <strong class="text-text-primary">No notification permission required</strong>: delivery rides on the API your app already talks to.
        </p>
      </div>
    </header>

    <!-- Quick Metric Stat Grid -->
    <section class="mb-space-2xl grid grid-cols-1 gap-space-md md:grid-cols-3">
      <div class="group relative overflow-hidden rounded bg-surface-container-low p-space-lg shadow-sm transition-colors hover:bg-surface-container">
        <div class="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-rust-core to-amber-spark" />
        <div class="mb-space-xs flex items-center justify-between">
          <span class="font-label-caps text-label-caps text-text-muted">TRIGGERS</span>
          <span class="font-code-inline text-[18px] text-rust-light">⚡</span>
        </div>
        <div class="mb-1 font-headline-lg text-headline-lg font-mono tracking-tight text-text-primary">
          2 <span class="font-label-md text-label-md text-amber-spark">Types</span>
        </div>
        <p class="font-body-sm text-body-sm text-text-muted">
          <code class="font-code-inline text-on-surface">app_open</code> (pull at launch) and <code class="font-code-inline text-on-surface">event:collection:op</code> (reserved by every matching write).
        </p>
      </div>

      <div class="group relative overflow-hidden rounded bg-surface-container-low p-space-lg shadow-sm transition-colors hover:bg-surface-container">
        <div class="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-amber-spark to-rust-light" />
        <div class="mb-space-xs flex items-center justify-between">
          <span class="font-label-caps text-label-caps text-text-muted">AUDIENCE</span>
          <span class="font-code-inline text-[18px] text-amber-spark">◎</span>
        </div>
        <div class="mb-1 font-headline-lg text-headline-lg font-mono tracking-tight text-text-primary">
          All <span class="font-label-md text-label-md text-rust-light">/ user_ids</span>
        </div>
        <p class="font-body-sm text-body-sm text-text-muted">
          Target everyone or an explicit user list. Server-side resolution — the client never chooses.
        </p>
      </div>

      <div class="group relative overflow-hidden rounded bg-surface-container-low p-space-lg shadow-sm transition-colors hover:bg-surface-container">
        <div class="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-rust-light to-rust-core" />
        <div class="mb-space-xs flex items-center justify-between">
          <span class="font-label-caps text-label-caps text-text-muted">ANALYTICS</span>
          <span class="font-code-inline text-[18px] text-rust-light">📊</span>
        </div>
        <div class="mb-1 font-headline-lg text-headline-lg font-mono tracking-tight text-text-primary">
          Impr <span class="font-label-md text-label-md text-rust-light">+ Clicks</span>
        </div>
        <p class="font-body-sm text-body-sm text-text-muted">
          Unique impressions and clicks per campaign, aggregated in the console — the frequency cap uses the same counter.
        </p>
      </div>
    </section>

    <!-- Section 01: Create a Campaign -->
    <section id="create-campaign" class="mb-space-3xl flex scroll-mt-24 flex-col gap-space-md">
      <div class="flex flex-col gap-space-xs">
        <div class="flex items-center gap-2">
          <span class="font-label-caps text-label-caps uppercase text-amber-spark">01 // CREATE</span>
          <span class="h-px flex-1 bg-surface-container-high" />
        </div>
        <h2 class="font-headline-md text-headline-md text-text-primary">
          Create a Campaign
        </h2>
        <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
          Manage campaigns in the console (<NuxtLink to="/console/inapp" class="text-amber-spark hover:underline">Console → In-App Messaging</NuxtLink>) or via the SDKs. A campaign combines a trigger, an audience, JSONB content (title, body, CTA, layout) and a per-user frequency cap.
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
    </section>

    <!-- Section 02: Fetch & Render -->
    <section id="fetch-render" class="mb-space-3xl flex scroll-mt-24 flex-col gap-space-lg">
      <div class="flex flex-col gap-space-xs">
        <div class="flex items-center gap-2">
          <span class="font-label-caps text-label-caps uppercase text-amber-spark">02 // DATA PLANE</span>
          <span class="h-px flex-1 bg-surface-container-high" />
        </div>
        <h2 class="font-headline-md text-headline-md text-text-primary">
          Fetch &amp; Render in the App
        </h2>
        <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
          <code class="font-code-inline text-amber-spark">GET /v1/inapp</code> (end-user JWT) returns the campaigns currently visible to this user and records the impression server-side. Render the content with your own UI, then call <code class="font-code-inline text-code-inline">POST /v1/inapp/track</code> on click — impressions and clicks are aggregated per campaign in the console.
        </p>
      </div>
      <div class="rounded bg-surface-container-low p-space-lg shadow-sm">
        <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">{{ l('Delivery payload', 'Contenu de livraison') }}</h3>
        <div class="rounded bg-code-surface p-space-md font-code-inline text-code-inline text-on-surface">
{ "id": "01a2…",<br />&nbsp;&nbsp;"name": "Welcome",<br />&nbsp;&nbsp;"trigger": { "type": "app_open" },<br />&nbsp;&nbsp;"content": { "title": "…", "body": "…", "cta_label": "…", "layout": "card" } }
        </div>
      </div>
    </section>

    <!-- Section 03: Trigger Types -->
    <section id="triggers" class="mb-space-3xl flex scroll-mt-24 flex-col gap-space-lg">
      <div class="flex flex-col gap-space-xs">
        <div class="flex items-center gap-2">
          <span class="font-label-caps text-label-caps uppercase text-amber-spark">03 // TRIGGERS</span>
          <span class="h-px flex-1 bg-surface-container-high" />
        </div>
        <h2 class="font-headline-md text-headline-md text-text-primary">
          Trigger Types
        </h2>
        <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
          Two trigger families — pick per campaign.
        </p>
      </div>
      <div class="grid grid-cols-1 gap-space-md md:grid-cols-2">
        <div class="rounded bg-surface-container-low p-space-lg shadow-sm transition-shadow hover:shadow-md">
          <span class="font-code-inline text-code-inline text-amber-spark">{"type":"app_open"}</span>
          <h3 class="mt-space-xs mb-space-xs font-headline-sm text-headline-sm text-text-primary">{{ l('Pull at launch', 'Pull au lancement') }}</h3>
          <p class="font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
            {{ l('The SDK fetches visible campaigns at launch (or whenever you call messages()). Simplest integration — works everywhere, even offline-first apps.', 'Le SDK récupère les campagnes visibles au lancement (ou quand vous appelez messages()). Intégration la plus simple — fonctionne partout, y compris en offline-first.') }}
          </p>
        </div>
        <div class="rounded bg-surface-container-low p-space-lg shadow-sm transition-shadow hover:shadow-md">
          <span class="font-code-inline text-code-inline text-rust-light">{"type":"event","collection":"orders","op":"created"}</span>
          <h3 class="mt-space-xs mb-space-xs font-headline-sm text-headline-sm text-text-primary">{{ l('Reserved by data writes', 'Réservé par les écritures data') }}</h3>
          <p class="font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
            {{ l('Every matching write reserves an impression for the document owner — the campaign appears at the next fetch, capped exactly once per user.', 'Chaque écriture correspondante réserve une impression pour le propriétaire du document — la campagne apparaît au prochain fetch, plafonnée exactement une fois par utilisateur.') }}
          </p>
        </div>
      </div>
    </section>

    <!-- Section 04: Frequency Cap & Audience -->
    <section id="frequency" class="mb-space-3xl flex scroll-mt-24 flex-col gap-space-lg">
      <div class="flex flex-col gap-space-xs">
        <div class="flex items-center gap-2">
          <span class="font-label-caps text-label-caps uppercase text-amber-spark">04 // CAP &amp; AUDIENCE</span>
          <span class="h-px flex-1 bg-surface-container-high" />
        </div>
        <h2 class="font-headline-md text-headline-md text-text-primary">
          Frequency Cap &amp; Audience
        </h2>
        <div class="grid grid-cols-1 gap-space-md md:grid-cols-2">
          <div class="rounded bg-surface-container-low p-space-md shadow-sm">
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">{{ l('Per-user frequency cap', 'Plafond de fréquence par utilisateur') }}</h3>
            <p class="font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
              <code class="font-code-inline text-amber-spark">frequency_cap</code> limits how many times EACH user sees a campaign (unique index campaign × user server-side). <code class="font-code-inline text-on-surface">0</code> = unlimited.
            </p>
          </div>
          <div class="rounded bg-surface-container-low p-space-md shadow-sm">
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">{{ l('Audience', 'Audience') }}</h3>
            <p class="font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
              <code class="font-code-inline text-amber-spark">{"all":true}</code> or <code class="font-code-inline text-on-surface">{"user_ids":["…"]}</code> — resolved server-side on every fetch; the client never chooses the targeting.
            </p>
          </div>
        </div>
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
          Endpoints
        </h2>
        <div class="overflow-x-auto rounded bg-surface-container-low shadow-sm">
          <table class="w-full min-w-[640px] text-left">
            <thead>
              <tr class="border-b border-surface-container-high">
                <th class="px-space-md py-space-xs font-label-caps text-label-caps text-text-muted">Method</th>
                <th class="px-space-md py-space-xs font-label-caps text-label-caps text-text-muted">Path</th>
                <th class="px-space-md py-space-xs font-label-caps text-label-caps text-text-muted">{{ l('Auth', 'Authentification') }}</th>
                <th class="px-space-md py-space-xs font-label-caps text-label-caps text-text-muted">{{ l('Description', 'Description') }}</th>
              </tr>
            </thead>
            <tbody class="font-body-sm text-body-sm">
              <tr class="border-b border-surface-container-high/50"><td class="px-space-md py-space-xs font-code-inline text-code-inline text-rust-light">GET</td><td class="px-space-md py-space-xs font-code-inline text-code-inline text-on-surface">/v1/inapp</td><td class="px-space-md py-space-xs font-code-inline text-code-inline text-amber-spark">{{ l('User JWT', 'JWT utilisateur') }}</td><td class="px-space-md py-space-xs text-on-surface-variant">{{ l('Targeted visible campaigns + impression', 'Campagnes ciblées visibles + impression') }}</td></tr>
              <tr class="border-b border-surface-container-high/50"><td class="px-space-md py-space-xs font-code-inline text-code-inline text-rust-light">POST</td><td class="px-space-md py-space-xs font-code-inline text-code-inline text-on-surface">/v1/inapp/track</td><td class="px-space-md py-space-xs font-code-inline text-code-inline text-amber-spark">{{ l('User JWT', 'JWT utilisateur') }}</td><td class="px-space-md py-space-xs text-on-surface-variant">{{ l('Mark a click', 'Marquer un clic') }}</td></tr>
              <tr class="border-b border-surface-container-high/50"><td class="px-space-md py-space-xs font-code-inline text-code-inline text-rust-light">GET</td><td class="px-space-md py-space-xs font-code-inline text-code-inline text-on-surface">/console/inapp?project={id}</td><td class="px-space-md py-space-xs font-code-inline text-code-inline text-amber-spark">{{ l('Console JWT', 'JWT console') }}</td><td class="px-space-md py-space-xs text-on-surface-variant">{{ l('Campaigns + impression/click stats', 'Campagnes + stats impressions/clics') }}</td></tr>
              <tr class="border-b border-surface-container-high/50"><td class="px-space-md py-space-xs font-code-inline text-code-inline text-rust-light">POST</td><td class="px-space-md py-space-xs font-code-inline text-code-inline text-on-surface">/console/inapp?project={id}</td><td class="px-space-md py-space-xs font-code-inline text-code-inline text-amber-spark">{{ l('Console JWT', 'JWT console') }}</td><td class="px-space-md py-space-xs text-on-surface-variant">{{ l('Create a campaign', 'Créer une campagne') }}</td></tr>
              <tr class="border-b border-surface-container-high/50"><td class="px-space-md py-space-xs font-code-inline text-code-inline text-error">DELETE</td><td class="px-space-md py-space-xs font-code-inline text-code-inline text-on-surface">/console/inapp/{id}?project={id}</td><td class="px-space-md py-space-xs font-code-inline text-code-inline text-amber-spark">{{ l('Console JWT', 'JWT console') }}</td><td class="px-space-md py-space-xs text-on-surface-variant">{{ l('Delete a campaign', 'Supprimer une campagne') }}</td></tr>
              <tr><td class="px-space-md py-space-xs font-code-inline text-code-inline text-rust-light">POST</td><td class="px-space-md py-space-xs font-code-inline text-code-inline text-on-surface">/console/inapp/{id}/toggle</td><td class="px-space-md py-space-xs font-code-inline text-code-inline text-amber-spark">{{ l('Console JWT', 'JWT console') }}</td><td class="px-space-md py-space-xs text-on-surface-variant">{{ l('Pause / resume', 'Pause / reprise') }}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- Section 06: Explore -->
    <section id="explore" class="mb-space-2xl scroll-mt-24">
      <div class="mb-space-xs flex items-center gap-space-xs">
        <span class="font-label-caps text-label-caps text-amber-spark">SECTION 06</span>
        <span class="text-steel-accent">/</span>
        <span class="font-label-caps text-label-caps text-text-muted">EXPLORE</span>
      </div>
      <h2 class="mb-space-lg font-headline-md text-headline-md text-text-primary">{{ l('Next Steps & Related Modules', 'Prochaines étapes & modules liés') }}</h2>

      <div class="grid grid-cols-1 gap-space-md md:grid-cols-3">
        <NuxtLink to="/docs/push" class="group flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
          <div>
            <div class="mb-space-sm flex items-center justify-between text-text-muted">
              <span class="font-label-caps text-label-caps uppercase">PUSH (CLOUD)</span>
              <span class="text-primary transition-transform group-hover:translate-x-1">→</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-primary">{{ l('Reach devices, not screens', 'Toucher les devices, pas les écrans') }}</h3>
            <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
              {{ l('In-app messaging needs no permission; push reaches users wherever they are — combine both with rule triggers on the same collections.', 'L’in-app ne demande aucune permission ; le push touche les utilisateurs partout — combinez les deux avec les déclencheurs sur les mêmes collections.') }}
            </p>
          </div>
          <div class="mt-space-lg font-code-inline text-code-inline text-amber-spark">
            {{ l('Read: Push Notifications', 'Lire : Notifications Push') }} →
          </div>
        </NuxtLink>

        <NuxtLink to="/docs/webhooks" class="group flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
          <div>
            <div class="mb-space-sm flex items-center justify-between text-text-muted">
              <span class="font-label-caps text-label-caps uppercase">YOUR SERVERS</span>
              <span class="text-rust-light transition-transform group-hover:translate-x-1">→</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-rust-light">Webhooks</h3>
            <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
              {{ l('Same event engine, different destination: signed HMAC POSTs to your own infrastructure with retries and dead-letter.', 'Même moteur d’événements, destination différente : POST signés HMAC vers votre infrastructure avec retries et dead-letter.') }}
            </p>
          </div>
          <div class="mt-space-lg font-code-inline text-code-inline text-rust-light">
            {{ l('Read: Webhooks', 'Lire : Webhooks') }} →
          </div>
        </NuxtLink>

        <NuxtLink to="/docs/data" class="group flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
          <div>
            <div class="mb-space-sm flex items-center justify-between text-text-muted">
              <span class="font-label-caps text-label-caps uppercase">EVENT SOURCE</span>
              <span class="text-amber-spark transition-transform group-hover:translate-x-1">→</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-amber-spark">Real-Time Database</h3>
            <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
              {{ l('Event-driven campaigns ride on the same JSONB writes — queries, security rules and encryption apply.', 'Les campagnes événementielles s’appuient sur les mêmes écritures JSONB — requêtes, règles de sécurité et chiffrement s’appliquent.') }}
            </p>
          </div>
          <div class="mt-space-lg font-code-inline text-code-inline text-amber-spark">
            {{ l('Read: Real-Time Database', 'Lire : Base temps réel') }} →
          </div>
        </NuxtLink>
      </div>
    </section>
  </DocsShell>
</template>
