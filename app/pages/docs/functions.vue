<script setup lang="ts">
import type { EndpointDoc } from '~/components/EndpointDetailModal.vue'
import { functionEndpoints } from '~/data/functionEndpoints'

useHead({ title: 'Docs — Edge Functions — Corten' })
definePageMeta({ layout: 'docs' })

const { l } = useI18n()

const toc = computed(() => [
  { label: l('Overview', 'Aperçu'), anchor: '#overview' },
  { label: l('01 · Handler Contract', '01 · Contrat du handler'), anchor: '#handler-contract' },
  { label: l('02 · SDKs & cURL', '02 · SDKs & cURL'), anchor: '#sdk-usage' },
  { label: l('03 · Sandbox & Secrets', '03 · Bac à sable & secrets'), anchor: '#sandbox' },
  { label: l('04 · Functions Endpoints', '04 · Endpoints des fonctions'), anchor: '#endpoints' },
  { label: l('05 · Next Steps', '05 · Pour aller plus loin'), anchor: '#next-steps-section' },
])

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

// 1. Deploy a JS handler (Boa sandbox — Cloud only)
await corten.functions.deploy('PROJECT_ID', 'hello', {
  code: \`
    function handler(req, ctx) {
      console.log('called by', ctx.userId);
      return { status: 200, body: { echo: req.body.name.toUpperCase() } };
    }
  \`,
  verify_jwt: true,
  timeout_ms: 5000,
});

// 2. Seal secrets — exposed to the handler via ctx.env
await corten.functions.setSecrets('PROJECT_ID', 'hello', {
  STRIPE_KEY: 'sk_live_…',
});

// 3. Invoke it (user JWT required when verify_jwt = true)
const res = await corten.functions.invoke('hello', { name: 'corten' });
console.log(res.body, res.logs);`,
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

    # 1. Deploy a JS handler (Boa sandbox — Cloud only)
    await corten.functions.deploy(
        "PROJECT_ID",
        "hello",
        code=(
            "function handler(req, ctx) {"
            "  return { status: 200, body: {'echo': req.body['name']} };"
            "}"
        ),
        verify_jwt=False,   # invoke with api_key only
    )

    # 2. Invoke server-to-server
    res = await corten.functions.invoke("hello", {"name": "corten"})
    print(res.status, res.body, res.logs)`,
  },
  dart: {
    label: 'Flutter (corten_sdk_flutter)',
    code: `import 'package:corten_sdk_flutter/corten_sdk_flutter.dart';

final corten = Corten.init(
  url: 'http://localhost:8080',
  apiKey: const String.fromEnvironment('CORTEN_API_KEY'),
);
corten.setConsoleToken(const String.fromEnvironment('CORTEN_CONSOLE_JWT'));

// 1. Deploy (after a console login on your admin app)
await corten.functions.deploy(
  'PROJECT_ID',
  'hello',
  const DeployFunctionInput(
    code: "function handler(req, ctx) { return { status: 200, body: req.body }; }",
  ),
);

// 2. Invoke with the logged-in user's JWT
final res = await corten.functions.invoke('hello', body: {'name': 'corten'});
debugPrint(res.logs.join('\\n'));`,
  },
  curl: {
    label: 'cURL',
    code: `# 1. Deploy a JS handler (Console API — JWT développeur)
curl -X PUT "$CORTEN_URL/console/functions/hello?project=$PROJECT_ID" \\
  -H "Authorization: Bearer $CONSOLE_JWT" \\
  -H "Content-Type: application/json" \\
  -d '{"code": "function handler(req, ctx) { return { status: 200, body: req.body }; }"}'

# 2. Seal secrets (AES-256-GCM — never readable again)
curl -X PUT "$CORTEN_URL/console/functions/hello/secrets?project=$PROJECT_ID" \\
  -H "Authorization: Bearer $CONSOLE_JWT" \\
  -H "Content-Type: application/json" \\
  -d '{"secrets": {"API_KEY": "super-secret"}}'

# 3. Invoke with a user JWT (verify_jwt = true)
curl -X POST "$CORTEN_URL/v1/functions/hello" \\
  -H "Authorization: Bearer $USER_JWT" \\
  -H "Content-Type: application/json" \\
  -d '{"name": "corten"}'`,
  },
}

async function copyActiveCode() {
  await navigator.clipboard.writeText(codeSnippets[activeLang.value].code)
  codeCopied.value = true
  setTimeout(() => (codeCopied.value = false), 1600)
}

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
  <DocsShell :raw-body="true" :toc="toc" edit-path="app/pages/docs/functions.vue">
    <!-- Breadcrumb -->
    <nav id="overview" class="flex scroll-mt-24 flex-wrap items-center gap-space-xs pt-space-lg pb-space-md font-label-md text-label-md text-text-muted">
      <NuxtLink to="/docs" class="transition-colors hover:text-on-surface">Docs</NuxtLink>
      <span class="text-steel-accent">/</span>
      <NuxtLink to="/docs/data" class="transition-colors hover:text-on-surface">{{ l('Core Services', 'Services cœur') }}</NuxtLink>
      <span class="text-steel-accent">/</span>
      <span class="text-rust-light">{{ l('Edge Functions', 'Fonctions Edge') }}</span>
    </nav>

    <!-- Page Header -->
    <header class="pb-space-2xl">
      <div class="mb-space-md flex flex-wrap items-center justify-between gap-space-md">
        <div class="flex flex-wrap items-center gap-space-sm">
          <span class="inline-flex items-center gap-1.5 rounded-full bg-surface-container-high px-space-sm py-1 font-label-caps text-label-caps text-amber-spark">
            <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-spark" />
            BOA SANDBOX · ZERO SIDE-CAR
          </span>
          <span class="rounded bg-surface-container-low px-space-sm py-1 font-label-caps text-label-caps text-on-surface-variant">CLOUD / ENTERPRISE</span>
          <span class="rounded bg-surface-container-low px-space-sm py-1 font-label-caps text-label-caps text-on-surface-variant">JS ESM·5.1</span>
        </div>
        <div class="flex items-center gap-space-md rounded-lg bg-surface-container-low px-space-md py-space-xs shadow-sm">
          <div class="flex flex-col">
            <span class="font-label-caps text-label-caps text-text-muted">{{ l('SANDBOX LIMITS', 'LIMITES DU SANDBOX') }}</span>
            <span class="font-code-inline text-code-inline text-amber-spark">timeout + loop cap</span>
          </div>
          <svg aria-hidden="true" class="h-7 w-20 text-rust-light" fill="none" viewBox="0 0 80 28">
            <path d="M2 22 L12 18 L22 20 L32 11 L42 14 L52 7 L62 12 L70 5 L78 8" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" />
            <circle cx="78" cy="8" fill="#F2A65A" r="2.5" />
          </svg>
        </div>
      </div>

      <h1 class="mb-space-md font-headline-lg text-headline-lg text-text-primary">{{ l('Edge Functions', 'Fonctions Edge') }}</h1>
      <p class="max-w-3xl font-body-lg text-body-lg text-on-surface-variant">
        {{ l('Deploy JavaScript handlers that run', 'Déployez des handlers JavaScript qui s’exécutent') }} <em>{{ l('inside', 'à l’intérieur de') }}</em> <code class="font-code-inline text-amber-spark">corten-server</code> {{ l('— no containers, no side-cars. Each invocation executes in a fresh Boa sandbox with strict timeout, loop limits, AES-256-GCM sealed secrets and captured', ' — sans conteneurs ni side-cars. Chaque invocation s’exécute dans un sandbox Boa neuf avec timeout strict, limites de boucles, secrets scellés en AES-256-GCM et sortie') }} <code class="font-code-inline text-amber-spark">console.*</code> {{ l('output.', 'capturée.') }}
      </p>

      <!-- Cloud edition warning -->
      <div class="mt-space-md flex items-start gap-space-md rounded-r-lg border-l-4 border-amber-spark bg-surface-container-low p-space-md">
        <span class="text-amber-spark">⚠</span>
        <p class="font-body-sm text-body-sm text-on-surface-variant">
          <strong class="text-text-primary">{{ l('Cloud / Enterprise edition only', 'Édition Cloud / Enterprise uniquement') }}</strong>{{ l(': the functions module is not compiled into the Community self-hosted binary — all functions routes return 404. Cron Jobs (which can target functions) remain available in every edition. See', ' : le module de fonctions n’est pas compilé dans le binaire Community auto-hébergé — toutes les routes de fonctions renvoient un 404. Les Cron Jobs (qui peuvent cibler des fonctions) restent disponibles dans toutes les éditions. Voir') }} <NuxtLink to="/docs/editions" class="text-amber-spark underline underline-offset-4">{{ l('Editions', 'Éditions') }}</NuxtLink>.
        </p>
      </div>
    </header>

    <!-- Section 1: Handler Contract -->
    <section id="handler-contract" class="flex flex-col gap-space-lg pb-space-3xl">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-primary-container/20 px-space-xs py-0.5 font-code-inline text-code-inline text-rust-light">01</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">{{ l('1. Handler Contract', '1. Contrat du handler') }}</h2>
      </div>
      <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
        {{ l('A function is a JavaScript source defining', 'Une fonction est un code source JavaScript définissant') }} <code class="font-code-inline text-amber-spark">function handler(req, ctx)</code>. {{ l('Return', 'Retournez') }} <code class="font-code-inline text-amber-spark">{ status, body }</code> {{ l('(or a bare value — 200 is implied). Syntax and the presence of', '(ou une valeur simple — 200 est implicite). La syntaxe et la présence de') }} <code class="font-code-inline text-amber-spark">handler</code> {{ l('are validated at deploy time.', 'sont validées au moment du déploiement.') }}
      </p>

      <div class="overflow-hidden rounded-xl bg-code-surface shadow-md">
        <div class="flex items-center justify-between bg-surface-container-lowest px-space-md py-space-sm">
          <div class="flex items-center gap-space-sm">
            <span class="h-2 w-2 animate-pulse rounded-full bg-amber-spark" />
            <span class="font-label-caps text-label-caps text-text-muted">HANDLER SIGNATURE &amp; CONTEXT</span>
          </div>
        </div>
        <div class="overflow-x-auto p-space-md font-code-inline text-code-inline leading-relaxed text-on-surface">
          <pre class="text-[13px] leading-6"><code>function handler(req, ctx) {
  // req  = { method, path, query, body }        — the HTTP invocation
  // ctx  = { projectId, userId?, version, env } — env = your sealed secrets
  console.log('hi from', ctx.projectId);   // captured in edge_function_logs
  return { status: 200, body: { ok: true } };
}</code></pre>
        </div>
      </div>
    </section>

    <!-- Section 2: SDKs & cURL -->
    <section id="sdk-usage" class="flex flex-col gap-space-lg pb-space-3xl">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-primary-container/20 px-space-xs py-0.5 font-code-inline text-code-inline text-rust-light">02</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">{{ l('2. SDKs & cURL', '2. SDKs & cURL') }}</h2>
      </div>

      <div class="overflow-hidden rounded-xl bg-code-surface shadow-md">
        <div class="flex flex-wrap items-center justify-between gap-space-xs bg-surface-container-lowest px-space-md py-space-sm">
          <div class="flex flex-wrap items-center gap-space-xs" role="tablist" :aria-label="l('SDK Language', 'Langage SDK')">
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
            <span :class="codeCopied ? 'text-amber-spark' : ''">{{ codeCopied ? l('Copied', 'Copié') : l('Copy', 'Copier') }}</span>
          </button>
        </div>

        <div class="overflow-x-auto p-space-md font-code-inline text-code-inline leading-relaxed text-on-surface">
          <pre class="text-[13px] leading-6"><code>{{ codeSnippets[activeLang].code }}</code></pre>
        </div>
      </div>
    </section>

    <!-- Section 3: Sandbox & Secrets -->
    <section id="sandbox" class="flex flex-col gap-space-lg pb-space-3xl">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-primary-container/20 px-space-xs py-0.5 font-code-inline text-code-inline text-rust-light">03</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">{{ l('3. Sandbox Isolation & Secrets', '3. Isolation du sandbox & secrets') }}</h2>
      </div>

      <div class="grid grid-cols-1 gap-space-lg lg:grid-cols-12">
        <div class="flex flex-col justify-between gap-space-md rounded-xl bg-surface-container-low p-space-lg shadow-sm lg:col-span-7">
          <div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">{{ l('Hard isolation per invocation', 'Isolation stricte à chaque invocation') }}</h3>
            <p class="mb-space-md font-body-md text-body-md text-on-surface-variant">
              {{ l('Every call gets a brand-new interpreter context — no shared state between invocations, projects or requests. CPU is bounded by a loop-iteration cap and recursion limit; wall-clock by', 'Chaque appel reçoit un tout nouveau contexte d’interpréteur — aucun état partagé entre invocations, projets ou requêtes. Le CPU est borné par un plafond d’itérations de boucle et une limite de récursion ; le temps réel par') }} <code class="font-code-inline text-amber-spark">timeout_ms</code> {{ l('(100–15000). A runaway', '(100–15000). Un') }} <code class="font-code-inline text-amber-spark">while(true)</code> {{ l('is killed without affecting the server.', 'déréglé est tué sans affecter le serveur.') }}
            </p>
          </div>
          <div class="grid grid-cols-2 gap-space-sm sm:grid-cols-4">
            <div class="rounded-lg bg-surface-container-lowest p-space-sm">
              <span class="mb-1 block font-code-inline text-code-inline text-amber-spark">fresh ctx</span>
              <span class="font-body-sm text-body-sm text-text-muted">{{ l('No state leaks', 'Aucune fuite d’état') }}</span>
            </div>
            <div class="rounded-lg bg-surface-container-lowest p-space-sm">
              <span class="mb-1 block font-code-inline text-code-inline text-primary">timeout_ms</span>
              <span class="font-body-sm text-body-sm text-text-muted">100–15000</span>
            </div>
            <div class="rounded-lg bg-surface-container-lowest p-space-sm">
              <span class="mb-1 block font-code-inline text-code-inline text-rust-light">loop cap</span>
              <span class="font-body-sm text-body-sm text-text-muted">{{ l('200k iterations', '200k itérations') }}</span>
            </div>
            <div class="rounded-lg bg-surface-container-lowest p-space-sm">
              <span class="mb-1 block font-code-inline text-code-inline text-error">256 KiB</span>
              <span class="font-body-sm text-body-sm text-text-muted">{{ l('Max source size', 'Taille max du source') }}</span>
            </div>
          </div>
        </div>

        <div class="flex flex-col justify-between gap-space-md rounded-xl bg-surface-container-low p-space-lg shadow-sm lg:col-span-5">
          <div>
            <div class="mb-space-xs flex items-center gap-space-xs">
              <span class="font-code-inline text-[18px] text-rust-light">🔒</span>
              <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Sealed Secrets', 'Secrets scellés') }}</h3>
            </div>
            <p class="font-body-md text-body-md text-on-surface-variant">
              {{ l('Secrets are encrypted with the project’s HKDF-SHA256 + AES-256-GCM key before storage — only key names are listed back, values are never readable again. Handlers receive them via', 'Les secrets sont chiffrés avec la clé HKDF-SHA256 + AES-256-GCM du projet avant stockage — seuls les noms de clés sont listés en retour, les valeurs ne sont plus jamais lisibles. Les handlers les reçoivent via') }} <code class="font-code-inline text-amber-spark">ctx.env</code>.
            </p>
          </div>
          <div class="flex items-center justify-between rounded bg-surface-container-lowest px-space-sm py-space-xs">
            <span class="font-label-caps text-label-caps text-text-muted">VERIFY_JWT</span>
            <span class="font-code-inline text-code-inline text-amber-spark">{{ l('user JWT gate', 'accès par JWT utilisateur') }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- Section 04 // API REFERENCE: Functions Endpoints -->
    <section id="endpoints" class="flex scroll-mt-24 flex-col gap-space-lg pb-space-3xl">
      <div class="flex items-center gap-space-sm">
        <span class="rounded bg-primary-container/20 px-space-xs py-0.5 font-code-inline text-code-inline text-rust-light">04</span>
        <h2 class="font-headline-md text-headline-md text-text-primary">{{ l('4. Edge Functions API Endpoints (6 Routes)', '4. Endpoints API des fonctions Edge (6 routes)') }}</h2>
      </div>
      <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
        {{ l('Complete reference of every functions route: 5 Console routes (list, deploy, delete, secrets, logs) and 1 data-plane invocation route.', 'Référence complète de chaque route de fonctions : 5 routes Console (liste, déploiement, suppression, secrets, logs) et 1 route d’invocation data-plane.') }} <strong class="text-text-primary">{{ l('Click any row', 'Cliquez sur une ligne') }}</strong> {{ l('to open the detail modal with URL, method, headers, params, body fields, response and errors.', 'pour ouvrir la fenêtre de détail avec URL, méthode, en-têtes, paramètres, champs du corps, réponses et erreurs.') }}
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
              v-for="ep in functionEndpoints"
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
              <td class="px-space-md py-space-sm font-code-inline text-[12px] text-amber-spark">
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
        <h2 class="mb-space-lg font-headline-md text-headline-md text-text-primary">{{ l('Next Steps & Related Architecture', 'Pour aller plus loin & architecture liée') }}</h2>

      <div class="grid grid-cols-1 gap-space-md md:grid-cols-3">
        <NuxtLink to="/docs/cron" class="group flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
          <div>
            <div class="mb-space-sm flex items-center justify-between text-text-muted">
              <span class="font-label-caps text-label-caps uppercase">SCHEDULING</span>
              <span class="text-primary transition-transform group-hover:translate-x-1">→</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-primary">{{ l('Cron Jobs & Scheduled Tasks', 'Cron Jobs & tâches planifiées') }}</h3>
            <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
              {{ l('Trigger your functions on a schedule with', 'Déclenchez vos fonctions à intervalles réguliers avec') }} <code class="font-code-inline text-amber-spark">target_type: "function"</code> {{ l('— SKIP LOCKED worker, retries and run history included.', ' — worker SKIP LOCKED, retries et historique d’exécution inclus.') }}
            </p>
          </div>
          <div class="mt-space-lg font-code-inline text-code-inline text-amber-spark">
            {{ l('Read: Cron Jobs →', 'Lire : Cron Jobs →') }}
          </div>
        </NuxtLink>

        <NuxtLink to="/docs/data" class="group flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
          <div>
            <div class="mb-space-sm flex items-center justify-between text-text-muted">
              <span class="font-label-caps text-label-caps uppercase">DATA ACCESS</span>
              <span class="text-rust-light transition-transform group-hover:translate-x-1">→</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-rust-light">{{ l('Real-Time Database', 'Base de données temps réel') }}</h3>
            <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
              {{ l('Read and write JSONB collections from your backend — pair documents with functions for derived views and validations.', 'Lisez et écrivez des collections JSONB depuis votre backend — associez documents et fonctions pour des vues dérivées et des validations.') }}
            </p>
          </div>
          <div class="mt-space-lg font-code-inline text-code-inline text-rust-light">
            {{ l('Read: Real-Time Database →', 'Lire : Base de données temps réel →') }}
          </div>
        </NuxtLink>

        <NuxtLink to="/docs/editions" class="group flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
          <div>
            <div class="mb-space-sm flex items-center justify-between text-text-muted">
              <span class="font-label-caps text-label-caps uppercase">EDITIONS</span>
              <span class="text-amber-spark transition-transform group-hover:translate-x-1">→</span>
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-amber-spark">{{ l('Self-Hosting & Editions', 'Auto-hébergement & éditions') }}</h3>
            <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
              {{ l('Edge Functions ship with Cloud/Enterprise; the Community binary keeps the same API surface minus this module.', 'Les fonctions Edge sont livrées avec Cloud/Enterprise ; le binaire Community conserve la même surface API, sans ce module.') }}
            </p>
          </div>
          <div class="mt-space-lg font-code-inline text-code-inline text-amber-spark">
            {{ l('Read: Self-Hosting & Editions →', 'Lire : Auto-hébergement & éditions →') }}
          </div>
        </NuxtLink>
      </div>

      <!-- Technical Feedback Box -->
      <div class="mt-space-xl flex flex-col items-center justify-between gap-space-md rounded-xl bg-surface-container-low p-space-md sm:flex-row">
        <div class="flex items-center gap-space-sm">
          <span class="font-code-inline text-[20px] text-amber-spark">▌_</span>
          <span class="font-body-md text-body-md text-text-primary">{{ l('Was this edge functions reference helpful?', 'Cette référence des fonctions Edge vous a-t-elle été utile ?') }}</span>
        </div>
        <div v-if="feedbackGiven" class="font-label-md text-label-md text-amber-spark">
          ✓ {{ l('Thank you for your feedback!', 'Merci pour votre retour !') }}
        </div>
        <div v-else class="flex items-center gap-space-xs">
          <button
            type="button"
            class="flex cursor-pointer items-center gap-1 rounded bg-surface-container-high px-space-sm py-1.5 font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container"
            @click="feedbackGiven = true"
          >
            <span class="text-amber-spark">👍</span>
            <span>{{ l('Yes', 'Oui') }}</span>
          </button>
          <button
            type="button"
            class="flex cursor-pointer items-center gap-1 rounded bg-surface-container-high px-space-sm py-1.5 font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container"
            @click="feedbackGiven = true"
          >
            <span class="text-text-muted">👎</span>
            <span>{{ l('No', 'Non') }}</span>
          </button>
          <a
            href="https://github.com/yannick20/corten-site/blob/main/app/pages/docs/functions.vue"
            target="_blank"
            rel="noopener noreferrer"
            class="ml-space-xs flex items-center gap-1 rounded bg-surface-container px-space-sm py-1.5 font-label-md text-label-md text-rust-light transition-colors hover:text-amber-spark"
          >
            <span>✎</span>
            <span>{{ l('Edit on GitHub', 'Modifier sur GitHub') }}</span>
          </a>
        </div>
      </div>
    </section>
  </DocsShell>
</template>
