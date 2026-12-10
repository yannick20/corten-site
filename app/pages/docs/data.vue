<script setup lang="ts">
import type { EndpointDoc } from '~/components/EndpointDetailModal.vue'
import { consoleRulesEndpoints, dataApiEndpoints } from '~/data/dataEndpoints'

const { l } = useI18n()

useHead({ title: 'Docs — Real-Time Database — Corten' })
definePageMeta({ layout: 'docs' })

const toc = computed(() => [
  { label: l('Overview', 'Aperçu'), anchor: '#overview' },
  { label: l('01 · Collection & Queries', '01 · Collections et requêtes'), anchor: '#primitives' },
  { label: l('02 · Engine Architecture', '02 · Architecture du moteur'), anchor: '#architecture' },
  { label: l('03 · Stream Simulator', '03 · Simulateur de flux'), anchor: '#simulator' },
  { label: l('04 · Write Pipeline', '04 · Pipeline d’écriture'), anchor: '#pipeline' },
  { label: l('05 · Database Endpoints', '05 · Référence API'), anchor: '#endpoints' },
  { label: l('06 · WebSocket Hub', '06 · Hub WebSocket'), anchor: '#websocket-hub' },
  { label: l('Next Subsystems', 'Prochaines étapes'), anchor: '#next-steps' },
])

// Section 06: WebSocket Hub snippets (merged from Realtime Hub page)
const wsSdkSnippet = `import { init } from '@corten/sdk';

const corten = init({ url: 'http://localhost:8080', apiKey: 'corten_...' });

// Single multiplexed WebSocket, exponential backoff + auto JWT refresh
const unsubDocs = corten.realtime.subscribe('todos', (ev) => {
  console.log(ev.op, ev.doc); // created | updated | deleted
});

const unsubPresence = corten.realtime.onPresence((ev) => {
  console.log(ev.user_id, ev.online ? 'online' : 'offline');
});

// Cleanly unsubscribes and closes socket once no listeners remain
unsubDocs();
unsubPresence();`

const wsBrowserSnippet = `// Pass JWT in query param (browsers forbid custom headers on WS handshake)
const ws = new WebSocket('ws://localhost:8080/v1/realtime?token=<USER_JWT>');

ws.onopen = () => {
  ws.send(JSON.stringify({ type: 'subscribe', collection: 'todos' }));
};

ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.type === 'event') console.log(msg.collection, msg.op, msg.doc);
  if (msg.type === 'presence') console.log(msg.user_id, msg.online);
};`

const wsPrivateSnippet = `// Messaging: each conversation uses private channel conv:{id}
ws.send(JSON.stringify({
  type: 'subscribe',
  collection: 'conv:0193aabb-ccdd-eeff-0011-223344556677',
}));
// "message" and "receipt" events are delivered ONLY to participants —
// non-participants in the same project receive NOTHING (server-side filter).
// A server-to-server api_key receives all channels inside its project.`

const wsReconnectSnippet = `ws.onclose = async () => {
  // Subscriptions live in memory on the hub: re-subscribe on reconnect
  await refreshToken();          // JWT may have expired (15 min TTL)
  setTimeout(connect, 2000);     // exponential backoff handled automatically by SDKs
};`

// Section 01: Multi-SDK Code Tabs (TypeScript, Python, Flutter, cURL — real SDKs)
type LangTab = 'ts' | 'py' | 'dart' | 'sh'
const activeTab = ref<LangTab>('ts')
const copied = ref(false)

const codeSnippets: Record<LangTab, { label: string; badge: string; code: string }> = {
  ts: {
    label: 'TypeScript (@corten/sdk)',
    badge: '@corten/sdk',
    code: `import { init } from '@corten/sdk';

interface Todo { text: string; done: boolean; priority: number }

const corten = init({
  url: 'http://localhost:8080',
  apiKey: process.env.CORTEN_API_KEY,
});

// 1. Chainable query with parameterized JSONB filters + sort
const todos = corten.db.collection<Todo>('todos');
const highPriority = await todos
  .where('done', '==', false)
  .where('priority', '>=', 3)
  .where('text', 'contains', 'corten')
  .orderBy('created_at', 'desc')
  .limit(20)
  .get();

// 2. Live WebSocket snapshot (initial fetch + created/updated/deleted events)
const unsubscribe = todos.onSnapshot((docs) => {
  console.log('Live todos:', docs.length);
});

// 3. Atomic document write -> persists to PostgreSQL + pg_notify('doc_change')
const created = await todos.add({ text: 'Ship Corten V1', done: false, priority: 5 });
await todos.update(created.id, { text: 'Ship Corten V1', done: true, priority: 5 });`,
  },
  py: {
    label: 'Python (corten-sdk)',
    badge: 'corten-sdk',
    code: `import os
from corten import init

async with init(
    url="http://localhost:8080",
    api_key=os.environ["CORTEN_API_KEY"],
) as corten:
    todos = corten.db.collection("todos")

    # 1. Create + query with parameterized JSONB filters
    doc = await todos.add({"text": "Ship Corten V1", "done": False, "priority": 5})

    open_todos = await (
        todos.where("done", "==", False)
        .where("priority", ">=", 3)
        .order_by("created_at", "desc")
        .limit(20)
        .get()
    )

    # 2. Live snapshots over WebSocket as an async generator
    async for docs in todos.snapshots():
        print(f"Live todos: {len(docs)}")`,
  },
  dart: {
    label: 'Flutter (corten_sdk_flutter)',
    badge: 'corten_sdk_flutter',
    code: `import 'package:corten_sdk_flutter/corten_sdk_flutter.dart';

final corten = Corten.init(
  url: 'http://localhost:8080',
  apiKey: const String.fromEnvironment('CORTEN_API_KEY'),
);

final todos = corten.db.collection('todos');

// 1. Query with filters, sort & pagination
final open = await todos
    .where('done', WhereOp.eq, false)
    .where('priority', WhereOp.gte, 3)
    .orderBy('created_at', direction: SortDirection.desc)
    .limit(20)
    .get();

// 2. Drop snapshots() straight into a Flutter StreamBuilder
StreamBuilder<List<CortenDocument>>(
  stream: todos.snapshots(),
  builder: (context, snap) {
    final docs = snap.data ?? const [];
    return ListView.builder(
      itemCount: docs.length,
      itemBuilder: (_, i) => Text(docs[i].data['text'] as String),
    );
  },
);`,
  },
  sh: {
    label: 'cURL / WebSocket',
    badge: 'REST + WS',
    code: `# 1. Create a document
curl -X POST "$CORTEN_URL/v1/docs" \\
  -H "Authorization: Bearer $USER_JWT" \\
  -H "Content-Type: application/json" \\
  -d '{"collection":"todos","data":{"text":"Deploy Corten","done":false,"priority":5}}'

# 2. Query with advanced filters & sort (all values SQL-bound)
curl "$CORTEN_URL/v1/docs?collection=todos&f.done=false&f.priority.gte=3&sort=created_at:desc&limit=20" \\
  -H "Authorization: Bearer $USER_JWT"

# 3. Subscribe to live updates via WebSocket
websocat "ws://localhost:8080/v1/realtime?token=$USER_JWT"
# Send: {"type":"subscribe","collection":"todos"}`,
  },
}

async function copyActiveSnippet() {
  await navigator.clipboard.writeText(codeSnippets[activeTab.value].code)
  copied.value = true
  setTimeout(() => (copied.value = false), 1600)
}

// Section 03: Interactive Real-Time Stream Simulator (real Corten WS JSON frames)
interface SimEvent {
  seq: number
  op: 'created' | 'updated' | 'deleted' | 'system'
  docId: string
  payload: string
  time: string
}

const isDisconnected = ref(false)
const eventCounter = ref(3)
const simEvents = ref<SimEvent[]>([
  {
    seq: 1,
    op: 'created',
    docId: '0193c5a1-8e2f',
    payload: '{"text": "Deploy Corten", "done": false, "priority": 5}',
    time: '14:20:01',
  },
  {
    seq: 2,
    op: 'updated',
    docId: '0193c5a1-8e2f',
    payload: '{"text": "Deploy Corten", "done": true, "priority": 5}',
    time: '14:20:04',
  },
  {
    seq: 3,
    op: 'created',
    docId: '0193c5b4-19a0',
    payload: '{"text": "Configure security rules", "done": false, "priority": 4}',
    time: '14:20:09',
  },
])

const sampleTasks = [
  'Add Google OAuth credentials',
  'Enable collection encryption',
  'Review KYC queue in Console',
  'Test multi-tab WebSocket sync',
  'Publish @corten/sdk v0.1.0',
]

function triggerMutation() {
  if (isDisconnected.value) return
  eventCounter.value += 1
  const now = new Date().toTimeString().split(' ')[0] || '14:21:00'
  const ops: Array<'created' | 'updated' | 'deleted'> = ['created', 'updated', 'deleted']
  const op = ops[eventCounter.value % ops.length]!
  const id = `0193c5${Math.random().toString(16).slice(2, 6)}`
  const task = sampleTasks[eventCounter.value % sampleTasks.length]!
  const priority = 3 + (eventCounter.value % 3)

  simEvents.value.push({
    seq: eventCounter.value,
    op,
    docId: id,
    payload: op === 'deleted'
      ? '{}'
      : JSON.stringify({ text: task, done: op === 'updated', priority }),
    time: now,
  })
}

function toggleDisconnect() {
  isDisconnected.value = !isDisconnected.value
  const now = new Date().toTimeString().split(' ')[0] || '14:21:00'
  eventCounter.value += 1
  simEvents.value.push({
    seq: eventCounter.value,
    op: 'system',
    docId: 'ws-hub',
    payload: isDisconnected.value
      ? 'Socket closed — exponential backoff armed (1s → 2s → 4s…)'
      : 'Reconnected & re-subscribed to collection "todos" (JWT refreshed)',
    time: now,
  })
}

function resetStream() {
  isDisconnected.value = false
  eventCounter.value = 1
  simEvents.value = [
    {
      seq: 1,
      op: 'system',
      docId: 'ws-hub',
      payload: '{"type": "subscribed", "collection": "todos"}',
      time: new Date().toTimeString().split(' ')[0] || '14:20:00',
    },
  ]
}

// Section 05: Endpoints table + modal
const activeEndpointScope = ref<'data' | 'rules'>('data')
const selectedEndpoint = ref<EndpointDoc | null>(null)

const activeEndpoints = computed(() =>
  activeEndpointScope.value === 'data' ? dataApiEndpoints : consoleRulesEndpoints,
)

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
  <DocsShell :raw-body="true" :toc="toc" edit-path="app/pages/docs/data.vue">
    <!-- Section: Breadcrumbs & Metadata Bar -->
    <div id="overview" class="mb-space-lg flex scroll-mt-24 flex-col gap-space-sm">
      <nav class="flex flex-wrap items-center gap-space-xs font-label-caps text-label-caps text-text-muted">
        <NuxtLink to="/docs" class="transition-colors hover:text-primary">DOCS</NuxtLink>
        <span>/</span>
        <span>ENGINE &amp; ARCHITECTURE</span>
        <span>/</span>
        <span class="text-rust-light">REAL-TIME DATABASE</span>
      </nav>

      <!-- Technical Spec Pills -->
      <div class="flex flex-wrap items-center gap-space-xs pt-space-xs">
        <div class="flex items-center gap-1.5 rounded bg-surface-container-low px-space-sm py-1 shadow-sm">
          <span class="h-1.5 w-1.5 animate-ping rounded-full bg-amber-spark" />
          <span class="font-label-caps text-label-caps text-text-muted">PROTOCOL:</span>
          <span class="font-code-inline text-code-inline text-text-primary">REST JSON + WebSocket</span>
        </div>
        <div class="flex items-center gap-1.5 rounded bg-surface-container-low px-space-sm py-1 shadow-sm">
          <span class="font-code-inline text-[14px] text-rust-light">⚡</span>
          <span class="font-label-caps text-label-caps text-text-muted">LIVE BUS:</span>
          <span class="font-code-inline text-code-inline text-amber-spark">PostgreSQL LISTEN/NOTIFY</span>
        </div>
        <div class="flex items-center gap-1.5 rounded bg-surface-container-low px-space-sm py-1 shadow-sm">
          <span class="font-code-inline text-[14px] text-text-muted">▦</span>
          <span class="font-label-caps text-label-caps text-text-muted">STORAGE:</span>
          <span class="font-code-inline text-code-inline text-text-primary">PostgreSQL 16 JSONB</span>
        </div>
        <div class="flex items-center gap-1.5 rounded bg-surface-container-low px-space-sm py-1 shadow-sm">
          <span class="font-code-inline text-[14px] text-rust-core">🛡</span>
          <span class="font-label-caps text-label-caps text-text-muted">SECURITY:</span>
          <span class="font-code-inline text-code-inline text-text-primary">Deny-by-Default Rules</span>
        </div>
      </div>
    </div>

    <!-- Section: Header Banner -->
    <header class="relative mb-space-2xl overflow-hidden rounded bg-surface-container-low p-space-lg shadow-md lg:p-space-xl">
      <div class="pointer-events-none absolute -right-16 -top-16 h-96 w-96 rounded-full bg-gradient-to-br from-primary-container/20 to-transparent blur-3xl" />
      <div class="relative z-10 max-w-4xl">
        <div class="mb-space-sm flex items-center gap-space-xs">
          <span class="rounded bg-surface-container-high px-space-xs py-0.5 font-label-caps text-label-caps text-amber-spark">
            CORE SUBSYSTEM :: DATA + REALTIME
          </span>
          <span class="font-code-inline text-body-sm text-text-muted">API v1</span>
        </div>
        <h1 class="mb-space-sm font-headline-lg text-headline-lg tracking-tight text-text-primary">
          {{ l('Real-Time Database & Document Engine', 'Base de données temps réel & moteur de documents') }}
        </h1>
        <p class="font-body-lg text-body-lg leading-relaxed text-on-surface-variant">
          {{ l('Firestore-style JSONB collections backed by PostgreSQL 16, strictly isolated per', 'Collections JSONB à la Firestore reposant sur PostgreSQL 16, strictement isolées par') }} <code class="font-code-inline text-amber-spark">project_id</code>. {{ l('Every write is validated by server-side security rules and streamed immediately to subscribed WebSocket clients via', 'Chaque écriture est validée par des règles de sécurité côté serveur et diffusée immédiatement aux clients WebSocket abonnés via') }} <code class="font-code-inline text-amber-spark">LISTEN doc_change</code>.
        </p>
      </div>
    </header>

    <!-- Section: Quick Metric Stat Grid -->
    <section class="mb-space-2xl grid grid-cols-1 gap-space-md md:grid-cols-3">
      <div class="group relative overflow-hidden rounded bg-surface-container-low p-space-lg shadow-sm transition-colors hover:bg-surface-container">
        <div class="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-rust-core to-amber-spark" />
        <div class="mb-space-xs flex items-center justify-between">
          <span class="font-label-caps text-label-caps text-text-muted">QUERY ENGINE</span>
          <span class="font-code-inline text-[18px] text-rust-light">⌕</span>
        </div>
        <div class="mb-1 font-headline-lg text-headline-lg font-mono tracking-tight text-text-primary">
          {{ l('7 Ops', '7 opérateurs') }} <span class="font-label-md text-label-md text-amber-spark">{{ l('+ Sort', '+ tri') }}</span>
        </div>
        <p class="font-body-sm text-body-sm text-text-muted">
          <code class="font-code-inline text-on-surface">==</code>, <code class="font-code-inline text-on-surface">in</code>, <code class="font-code-inline text-on-surface">&lt;/&lt;=/&gt;/&gt;=</code>, <code class="font-code-inline text-on-surface">contains</code>, {{ l('JSONB sorting & pagination — alphanumeric fields, SQL-bound values.', 'tri &amp; pagination JSONB — champs alphanumériques, valeurs liées côté SQL.') }}
        </p>
      </div>

      <div class="group relative overflow-hidden rounded bg-surface-container-low p-space-lg shadow-sm transition-colors hover:bg-surface-container">
        <div class="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-amber-spark to-rust-light" />
        <div class="mb-space-xs flex items-center justify-between">
          <span class="font-label-caps text-label-caps text-text-muted">LIVE STREAMING</span>
          <span class="font-code-inline text-[18px] text-amber-spark">⇄</span>
        </div>
        <div class="mb-1 font-headline-lg text-headline-lg font-mono tracking-tight text-text-primary">
          WebSocket <span class="font-label-md text-label-md text-text-muted">/ JSON</span>
        </div>
        <p class="font-body-sm text-body-sm text-text-muted">
          {{ l('Dedicated Postgres', 'Connexion Postgres dédiée') }} <code class="font-code-inline text-on-surface">LISTEN doc_change</code> {{ l('connection with auto-reconnect, fanning out', 'avec reconnexion automatique, qui diffuse les événements') }} <code class="font-code-inline text-on-surface">created</code> / <code class="font-code-inline text-on-surface">updated</code> / <code class="font-code-inline text-on-surface">deleted</code>.
        </p>
      </div>

      <div class="group relative overflow-hidden rounded bg-surface-container-low p-space-lg shadow-sm transition-colors hover:bg-surface-container">
        <div class="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-rust-light to-rust-core" />
        <div class="mb-space-xs flex items-center justify-between">
          <span class="font-label-caps text-label-caps text-text-muted">ISOLATION &amp; CRYPTO</span>
          <span class="font-code-inline text-[18px] text-rust-light">🛡</span>
        </div>
        <div class="mb-1 font-headline-lg text-headline-lg font-mono tracking-tight text-text-primary">
          {{ l('Rules', 'Règles') }} <span class="font-label-md text-label-md text-rust-light">+ AES-256</span>
        </div>
        <p class="font-body-sm text-body-sm text-text-muted">
          {{ l('Deny-by-default collection rules enforced on every CRUD verb + optional per-collection AES-256-GCM encryption (Cloud edition).', 'Règles de collection refusant par défaut appliquées à chaque verbe CRUD + chiffrement AES-256-GCM optionnel par collection (édition Cloud).') }}
        </p>
      </div>
    </section>

    <!-- Section 01: Collection Topology & Multi-Lang Query SDK -->
    <section id="primitives" class="mb-space-3xl flex scroll-mt-24 flex-col gap-space-md">
      <div class="flex flex-col gap-space-xs">
        <div class="flex items-center gap-2">
          <span class="font-label-caps text-label-caps uppercase text-amber-spark">01 // PRIMITIVES</span>
          <span class="h-px flex-1 bg-surface-container-high" />
        </div>
        <h2 class="font-headline-md text-headline-md text-text-primary">
          {{ l('Collection Topology & Reactive Query Syntax', 'Topologie des collections & syntaxe de requêtes réactives') }}
        </h2>
        <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
          {{ l('Corten organizes JSON documents inside named', 'Corten organise les documents JSON dans des') }} <code class="rounded bg-surface-container-high px-1 font-code-inline text-code-inline text-rust-light">collections</code> {{ l('scoped to your project. Every', 'nommées, limitées à votre projet. Chaque') }} <code class="font-code-inline text-amber-spark">POST</code>, <code class="font-code-inline text-amber-spark">PUT</code> {{ l('or', 'ou') }} <code class="font-code-inline text-amber-spark">DELETE</code> {{ l('commits to PostgreSQL and immediately notifies subscribed clients.', 'est validé en base PostgreSQL et notifie immédiatement les clients abonnés.') }}
        </p>
      </div>

      <div class="overflow-hidden rounded bg-code-surface shadow-lg">
        <div class="flex flex-wrap items-center justify-between gap-space-xs bg-surface-container-lowest px-space-md py-space-sm">
          <div class="flex flex-wrap items-center gap-space-xs">
            <button
              v-for="tab in (['ts', 'py', 'dart', 'sh'] as LangTab[])"
              :key="tab"
              type="button"
              class="cursor-pointer rounded px-space-sm py-1 font-label-md text-label-md transition-colors"
              :class="activeTab === tab
                ? 'bg-primary-container text-on-primary-container'
                : 'text-text-muted hover:text-text-primary'"
              @click="activeTab = tab"
            >{{ codeSnippets[tab].label }}</button>
          </div>
          <div class="flex items-center gap-space-sm">
            <span class="flex items-center gap-1 font-code-inline text-body-sm text-text-muted">
              <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-spark" />
              {{ codeSnippets[activeTab].badge }}
            </span>
            <button
              type="button"
              class="flex cursor-pointer items-center gap-1 rounded bg-surface-container px-2 py-1 font-label-md text-label-md text-text-muted transition-colors hover:bg-surface-container-high hover:text-text-primary"
              @click="copyActiveSnippet"
            >
              <span :class="copied ? 'text-amber-spark' : ''">{{ copied ? l('Copied!', 'Copié !') : l('Copy', 'Copier') }}</span>
            </button>
          </div>
        </div>
        <div class="overflow-x-auto p-space-lg font-code-inline text-code-inline leading-relaxed text-on-surface">
          <pre><code>{{ codeSnippets[activeTab].code }}</code></pre>
        </div>
      </div>
    </section>

    <!-- Section 02: Engine Architecture -->
    <section id="architecture" class="mb-space-3xl flex scroll-mt-24 flex-col gap-space-lg">
      <div class="flex flex-col gap-space-xs">
        <div class="flex items-center gap-2">
          <span class="font-label-caps text-label-caps uppercase text-amber-spark">02 // ARCHITECTURE</span>
          <span class="h-px flex-1 bg-surface-container-high" />
        </div>
        <h2 class="font-headline-md text-headline-md text-text-primary">
          {{ l('Query Compilation, Security Rules & Tenant Isolation', 'Compilation des requêtes, règles de sécurité & isolation multi-tenant') }}
        </h2>
        <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
          {{ l('Every query runs inside a strict', 'Chaque requête s’exécute dans une frontière stricte') }} <code class="font-code-inline text-amber-spark">WHERE project_id = $1</code> {{ l('boundary (golden multi-tenant rule) with server-evaluated rules and zero string-interpolated user values.', '(règle d’or du multi-tenant), avec des règles évaluées côté serveur et aucune valeur utilisateur interpolée en chaîne de caractères.') }}
        </p>
      </div>

      <div class="grid grid-cols-1 gap-space-md md:grid-cols-3">
        <div class="rounded bg-surface-container-low p-space-lg shadow-sm transition-shadow hover:shadow-md">
          <div class="mb-space-md flex h-10 w-10 items-center justify-center rounded bg-surface-container-high font-code-inline text-[20px] text-rust-light">
            ⌕
          </div>
          <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">{{ l('Parameterized JSONB Filters', 'Filtres JSONB paramétrés') }}</h3>
          <p class="font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
            {{ l('Field paths are validated strictly as', 'Les chemins de champs sont validés strictement selon') }} <code class="font-code-inline text-text-primary">[a-zA-Z0-9_]+</code> {{ l('while filter values are bound as typed PostgreSQL parameters (', 'et les valeurs de filtre sont liées comme paramètres PostgreSQL typés (') }}<code class="font-code-inline text-text-primary">$n</code>{{ l('), supporting', '), avec prise en charge des tableaux') }} <code class="font-code-inline text-amber-spark">?|</code>{{ l('arrays, numeric casts, and', ', des conversions numériques et de') }} <code class="font-code-inline text-amber-spark">ILIKE</code>.
          </p>
          <div class="mt-space-md rounded bg-surface-container-lowest p-space-xs font-code-inline text-body-sm text-amber-spark">
            f.priority.gte=3&amp;sort=created_at:desc
          </div>
        </div>

        <div class="rounded bg-surface-container-low p-space-lg shadow-sm transition-shadow hover:shadow-md">
          <div class="mb-space-md flex h-10 w-10 items-center justify-center rounded bg-surface-container-high font-code-inline text-[20px] text-amber-spark">
            🛡
          </div>
          <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">{{ l('Declarative Security Rules', 'Règles de sécurité déclaratives') }}</h3>
          <p class="font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
            {{ l('Configure', 'Configurez') }} <code class="font-code-inline text-text-primary">allow read</code> {{ l('and', 'et') }} <code class="font-code-inline text-text-primary">allow write</code> {{ l('per collection (', 'par collection (') }}<code class="font-code-inline text-amber-spark">true</code>, <code class="font-code-inline text-amber-spark">false</code>, <code class="font-code-inline text-amber-spark">auth != null</code>, <code class="font-code-inline text-amber-spark">owner == auth.uid</code>{{ l('). Missing operations deny by default; enforced on GET, LIST, POST, PUT and DELETE.', '). Les opérations non définies sont refusées par défaut ; appliqué sur GET, LIST, POST, PUT et DELETE.') }}
          </p>
          <div class="mt-space-md rounded bg-surface-container-lowest p-space-xs font-code-inline text-body-sm text-rust-light">
            allow write: owner == auth.uid
          </div>
        </div>

        <div class="rounded bg-surface-container-low p-space-lg shadow-sm transition-shadow hover:shadow-md">
          <div class="mb-space-md flex h-10 w-10 items-center justify-center rounded bg-surface-container-high font-code-inline text-[20px] text-rust-core">
            ⚿
          </div>
          <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">{{ l('Collection Encryption (Cloud)', 'Chiffrement des collections (Cloud)') }}</h3>
          <p class="font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
            {{ l('In Cloud & Enterprise editions, collections marked', 'Dans les éditions Cloud & Enterprise, les collections marquées') }} <code class="font-code-inline text-text-primary">encrypted</code> {{ l('seal document payloads as', 'chiffrent les payloads des documents sous la forme') }} <code class="font-code-inline text-amber-spark">&#123;"_enc": "…"&#125;</code> {{ l('with a per-project HKDF-derived AES-256-GCM key before hitting PostgreSQL.', 'avec une clé AES-256-GCM dérivée par HKDF pour chaque projet, avant l’écriture en base PostgreSQL.') }}
          </p>
          <div class="mt-space-md rounded bg-surface-container-lowest p-space-xs font-code-inline text-body-sm text-text-muted">
            HKDF-SHA256 + AES-256-GCM
          </div>
        </div>
      </div>
    </section>

    <!-- Section 03: Interactive Real-Time Stream Simulator -->
    <section id="simulator" class="mb-space-3xl flex scroll-mt-24 flex-col gap-space-md">
      <div class="flex flex-col gap-space-xs">
        <div class="flex items-center gap-2">
          <span class="font-label-caps text-label-caps uppercase text-amber-spark">03 // SIMULATOR &amp; PLAYGROUND</span>
          <span class="h-px flex-1 bg-surface-container-high" />
        </div>
        <h2 class="font-headline-md text-headline-md text-text-primary">
          {{ l('Interactive Real-Time Stream Inspector', 'Inspecteur interactif du flux temps réel') }}
        </h2>
        <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
          {{ l('Preview the exact JSON WebSocket frames delivered by', 'Visualisez les trames JSON WebSocket exactes envoyées par') }} <code class="font-code-inline text-amber-spark">/v1/realtime</code> {{ l('when documents in your collection are created, updated or deleted, and test reconnect behavior.', 'lors de la création, la mise à jour ou la suppression de documents dans votre collection, et testez le comportement de reconnexion.') }}
        </p>
      </div>

      <div class="overflow-hidden rounded bg-charcoal-base shadow-2xl">
        <!-- Toolbar -->
        <div class="flex flex-wrap items-center justify-between gap-space-sm bg-surface-container-low p-space-md">
          <div class="flex items-center gap-space-sm">
            <span
              class="h-2.5 w-2.5 rounded-full"
              :class="isDisconnected ? 'bg-error' : 'animate-ping bg-amber-spark'"
            />
            <span class="font-code-inline text-code-inline font-bold text-text-primary">
              {{ isDisconnected ? 'WS_RECONNECTING' : 'WS_SUBSCRIBED' }}
            </span>
            <span class="text-body-sm text-text-muted">|</span>
            <span class="font-code-inline text-body-sm text-text-muted">{{ l('Collection:', 'Collection :') }} <span class="text-rust-light">todos</span></span>
          </div>
          <div class="flex flex-wrap items-center gap-space-xs">
            <button
              type="button"
              class="flex cursor-pointer items-center gap-1 rounded bg-primary-container px-space-sm py-1.5 font-label-md text-label-md text-on-primary-container transition-colors hover:bg-rust-light disabled:opacity-40"
              :disabled="isDisconnected"
              @click="triggerMutation"
            >
              <span>{{ l('+ Emit Mutation', '+ Émettre une mutation') }}</span>
            </button>
            <button
              type="button"
              class="flex cursor-pointer items-center gap-1 rounded px-space-sm py-1.5 font-label-md text-label-md transition-colors"
              :class="isDisconnected
                ? 'bg-error-container text-error'
                : 'bg-surface-container text-on-surface hover:bg-surface-container-high'"
              @click="toggleDisconnect"
            >
              <span>{{ isDisconnected ? l('Reconnect Socket', 'Reconnecter le socket') : l('Simulate Disconnect', 'Simuler une déconnexion') }}</span>
            </button>
            <button
              type="button"
              class="flex cursor-pointer items-center gap-1 rounded bg-surface-container px-space-sm py-1.5 font-label-md text-label-md text-text-muted transition-colors hover:bg-surface-container-high hover:text-text-primary"
              @click="resetStream"
            >
              <span>{{ l('Reset', 'Réinitialiser') }}</span>
            </button>
          </div>
        </div>

        <!-- Split Screen -->
        <div class="grid grid-cols-1 lg:grid-cols-12">
          <!-- Left: Subscription Parameters -->
          <div class="flex min-w-0 flex-col gap-space-md bg-surface-container-lowest p-space-md lg:col-span-5 lg:p-space-lg">
            <div>
              <label class="mb-1 block font-label-caps text-label-caps text-text-muted">TARGET WEBSOCKET ENDPOINT</label>
              <div class="flex items-center gap-2 overflow-x-auto whitespace-nowrap rounded bg-charcoal-base px-space-sm py-1.5 font-code-inline text-body-sm text-amber-spark">
                <span>ws://localhost:8080/v1/realtime?token=&lt;JWT&gt;</span>
              </div>
            </div>

            <div>
              <label class="mb-1 block font-label-caps text-label-caps text-text-muted">INITIAL SNAPSHOT QUERY</label>
              <div class="overflow-x-auto rounded bg-charcoal-base p-space-sm font-code-inline text-code-inline text-on-surface">
                <span class="text-rust-light">GET</span> /v1/docs?collection=<span class="text-amber-spark">todos</span><br>
                &amp;f.done=<span class="text-amber-spark">false</span>&amp;f.priority.gte=<span class="text-amber-spark">3</span><br>
                &amp;sort=<span class="text-amber-spark">created_at:desc</span>&amp;limit=<span class="text-amber-spark">20</span>
              </div>
            </div>

            <div class="flex flex-col gap-space-xs">
              <span class="font-label-caps text-label-caps text-text-muted">HUB &amp; SUBSCRIBER STATE</span>
              <div class="grid grid-cols-2 gap-space-xs">
                <div class="rounded bg-charcoal-base p-space-sm">
                  <div class="font-label-caps text-label-caps text-text-muted">EVENTS SEEN</div>
                  <div class="font-code-inline text-body-md font-bold text-amber-spark">{{ eventCounter }} {{ l('frames', 'trames') }}</div>
                </div>
                <div class="rounded bg-charcoal-base p-space-sm">
                  <div class="font-label-caps text-label-caps text-text-muted">NOTIFY CHANNEL</div>
                  <div class="font-code-inline text-body-md font-bold text-rust-light">doc_change</div>
                </div>
                <div class="rounded bg-charcoal-base p-space-sm">
                  <div class="font-label-caps text-label-caps text-text-muted">ISOLATION</div>
                  <div class="font-code-inline text-body-md font-bold text-text-primary">project_id</div>
                </div>
                <div class="rounded bg-charcoal-base p-space-sm">
                  <div class="font-label-caps text-label-caps text-text-muted">BACKOFF</div>
                  <div class="font-code-inline text-body-md font-bold text-text-primary">1s → 30s</div>
                </div>
              </div>
            </div>

            <div class="mt-auto flex items-start gap-2 rounded bg-surface-container-low p-space-sm text-body-sm text-text-muted">
              <span class="shrink-0 text-amber-spark">ℹ</span>
              <span>{{ l('The hub filters every broadcast by', 'Le hub filtre chaque diffusion par') }} <code class="font-code-inline text-on-surface">project_id</code> {{ l('and subscribed collection — cross-tenant leaks are blocked and verified in CI.', 'et par collection abonnée — les fuites inter-tenants sont bloquées et vérifiées en CI.') }}</span>
            </div>
          </div>

          <!-- Right: Live Frame Log -->
          <div class="flex min-h-[380px] min-w-0 flex-col justify-between bg-code-surface p-space-md lg:col-span-7 lg:p-space-lg">
            <div class="mb-space-xs flex items-center justify-between pb-space-xs">
              <span class="font-label-caps text-label-caps uppercase text-text-muted">LIVE FRAME LOG (WEBSOCKET JSON)</span>
              <span
                class="font-code-inline text-body-sm"
                :class="isDisconnected ? 'animate-pulse text-error' : 'text-rust-light'"
              >{{ isDisconnected ? 'DISCONNECTED' : 'STREAM ACTIVE' }}</span>
            </div>

            <div class="max-h-[340px] flex-1 space-y-2.5 overflow-y-auto pr-1 font-code-inline text-code-inline">
              <div
                v-for="ev in simEvents"
                :key="ev.seq"
                class="rounded bg-surface-container-lowest p-2"
              >
                <div class="flex items-center justify-between text-body-sm text-text-muted">
                  <span class="text-amber-spark">[SEQ #{{ ev.seq }} · {{ ev.op.toUpperCase() }}]</span>
                  <span>{{ ev.time }}</span>
                </div>
                <div class="mt-1 text-text-primary">
                  <span class="text-rust-light">todos/{{ ev.docId }}</span>
                </div>
                <div class="mt-0.5 break-all pl-3 text-[12px] text-on-surface-variant">
                  {{ ev.payload }}
                </div>
              </div>
            </div>

            <div class="flex items-center justify-between pt-space-sm font-code-inline text-body-sm text-text-muted">
              <span>{{ l(`Channel: todos (${simEvents.length} logged)`, `Canal : todos (${simEvents.length} événements enregistrés)`) }}</span>
              <span class="text-amber-spark">PostgreSQL LISTEN/NOTIFY</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Section 04: End-to-End Document Write Pipeline -->
    <section id="pipeline" class="mb-space-3xl flex scroll-mt-24 flex-col gap-space-md">
      <div class="flex flex-col gap-space-xs">
        <div class="flex items-center gap-2">
          <span class="font-label-caps text-label-caps uppercase text-amber-spark">04 // WRITE PIPELINE</span>
          <span class="h-px flex-1 bg-surface-container-high" />
        </div>
        <h2 class="font-headline-md text-headline-md text-text-primary">
          {{ l('End-to-End Document Write & Broadcast Pipeline', 'Chaîne complète d’écriture & de diffusion des documents') }}
        </h2>
        <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
          {{ l('Every mutation follows a deterministic five-stage path inside', 'Chaque mutation suit un chemin déterministe en cinq étapes dans') }} <code class="font-code-inline text-amber-spark">corten-server</code> {{ l('before returning to the client and waking live subscribers.', 'avant de revenir au client et de réveiller les abonnés en temps réel.') }}
        </p>
      </div>

      <div class="grid grid-cols-1 gap-space-sm md:grid-cols-5">
        <div class="flex flex-col justify-between rounded bg-surface-container-low p-space-md shadow-sm">
          <div>
            <span class="font-label-caps text-label-caps text-rust-light">STAGE 01</span>
            <h4 class="mb-space-xs mt-1 font-headline-sm text-headline-sm text-text-primary">{{ l('Auth & Quota', 'Authentification & quota') }}</h4>
            <p class="font-body-sm text-body-sm text-text-muted">
              {{ l('Gateway verifies JWT or', 'La passerelle vérifie le JWT ou') }} <code class="font-code-inline">api_key</code>{{ l(', resolves', ', résout le') }} <code class="font-code-inline">project_id</code>{{ l(', and checks Redis request quota (Cloud).', ' et contrôle le quota de requêtes dans Redis (Cloud).') }}
            </p>
          </div>
          <div class="mt-space-md font-code-inline text-body-sm text-amber-spark">401 / 429 Guard</div>
        </div>

        <div class="flex flex-col justify-between rounded bg-surface-container-low p-space-md shadow-sm">
          <div>
            <span class="font-label-caps text-label-caps text-rust-light">STAGE 02</span>
            <h4 class="mb-space-xs mt-1 font-headline-sm text-headline-sm text-text-primary">{{ l('Rule Check', 'Vérification des règles') }}</h4>
            <p class="font-body-sm text-body-sm text-text-muted">
              {{ l('Loads collection rule from', 'Charge la règle de la collection depuis') }} <code class="font-code-inline">rules</code> {{ l('and evaluates', 'et évalue') }} <code class="font-code-inline">allow write</code> {{ l('against', 'par rapport à') }} <code class="font-code-inline">owner_id</code>.
            </p>
          </div>
          <div class="mt-space-md font-code-inline text-body-sm text-rust-light">403 Deny Default</div>
        </div>

        <div class="flex flex-col justify-between rounded bg-surface-container-low p-space-md shadow-sm">
          <div>
            <span class="font-label-caps text-label-caps text-amber-spark">STAGE 03</span>
            <h4 class="mb-space-xs mt-1 font-headline-sm text-headline-sm text-text-primary">{{ l('Encrypt (Cloud)', 'Chiffrement (Cloud)') }}</h4>
            <p class="font-body-sm text-body-sm text-text-muted">
              {{ l('If', 'Si') }} <code class="font-code-inline">rules.encrypted</code> {{ l('is true in Cloud edition, seals JSON with HKDF + AES-256-GCM.', 'est vrai en édition Cloud, chiffre le JSON avec HKDF + AES-256-GCM.') }}
            </p>
          </div>
          <div class="mt-space-md font-code-inline text-body-sm text-amber-spark">Per-Project Key</div>
        </div>

        <div class="flex flex-col justify-between rounded bg-surface-container-low p-space-md shadow-sm">
          <div>
            <span class="font-label-caps text-label-caps text-rust-light">STAGE 04</span>
            <h4 class="mb-space-xs mt-1 font-headline-sm text-headline-sm text-text-primary">Postgres JSONB</h4>
            <p class="font-body-sm text-body-sm text-text-muted">
              {{ l('Persists row with UUIDv7 in', 'Persiste la ligne avec un UUIDv7 dans') }} <code class="font-code-inline">documents</code> {{ l('scoped by', 'limitée par') }} <code class="font-code-inline">project_id</code>.
            </p>
          </div>
          <div class="mt-space-md font-code-inline text-body-sm text-text-primary">ACID Durable</div>
        </div>

        <div class="flex flex-col justify-between rounded bg-surface-container-low p-space-md shadow-sm">
          <div>
            <span class="font-label-caps text-label-caps text-rust-light">STAGE 05</span>
            <h4 class="mb-space-xs mt-1 font-headline-sm text-headline-sm text-text-primary">{{ l('Live Fanout', 'Diffusion en direct') }}</h4>
            <p class="font-body-sm text-body-sm text-text-muted">
              {{ l('Emits', 'Émet') }} <code class="font-code-inline">pg_notify('doc_change')</code> {{ l('to WebSocket hub + fires rule push triggers (Cloud).', 'vers le hub WebSocket + déclenche les notifications push des règles (Cloud).') }}
            </p>
          </div>
          <div class="mt-space-md font-code-inline text-body-sm text-rust-light">WS + Push Rules</div>
        </div>
      </div>
    </section>

    <!-- Section 05: Real-Time Database & Rules API Endpoints Reference -->
    <section id="endpoints" class="mb-space-3xl flex scroll-mt-24 flex-col gap-space-md">
      <div class="flex flex-wrap items-center justify-between gap-space-sm">
        <div class="flex flex-col gap-space-xs">
          <div class="flex items-center gap-2">
            <span class="font-label-caps text-label-caps uppercase text-amber-spark">05 // API REFERENCE</span>
          </div>
          <h2 class="font-headline-md text-headline-md text-text-primary">
            {{ l('Real-Time Database & Security Rules Endpoints', 'Points d’accès Base de données temps réel & règles de sécurité') }}
          </h2>
        </div>

        <div class="inline-flex rounded bg-surface-container-low p-1 shadow-sm">
          <button
            type="button"
            class="cursor-pointer rounded px-space-sm py-1.5 font-label-md text-label-md transition-colors"
            :class="activeEndpointScope === 'data'
              ? 'bg-primary-container font-semibold text-on-primary-container'
              : 'text-text-muted hover:text-on-surface'"
            @click="activeEndpointScope = 'data'"
          >{{ l('Documents & Realtime (/v1/* · 6)', 'Documents & temps réel (/v1/* · 6)') }}</button>
          <button
            type="button"
            class="cursor-pointer rounded px-space-sm py-1.5 font-label-md text-label-md transition-colors"
            :class="activeEndpointScope === 'rules'
              ? 'bg-primary-container font-semibold text-on-primary-container'
              : 'text-text-muted hover:text-on-surface'"
            @click="activeEndpointScope = 'rules'"
          >{{ l('Security Rules (/console/rules · 3)', 'Règles de sécurité (/console/rules · 3)') }}</button>
        </div>
      </div>

      <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
        {{ l('Every route mounted for DATA, WebSocket streaming, and collection security rules.', 'Toutes les routes montées pour DATA, le streaming WebSocket et les règles de sécurité des collections.') }} <strong class="text-text-primary">{{ l('Click any row', 'Cliquez sur n’importe quelle ligne') }}</strong> {{ l('to open the scrollable detail modal with full URL, method, required/optional headers, params, body fields, response and error codes.', 'pour ouvrir la modale de détail défilante avec URL complète, méthode, en-têtes requis/optionnels, paramètres, champs du corps, réponses et codes d’erreur.') }}
      </p>

      <div class="overflow-x-auto rounded bg-surface-container-low shadow-sm">
        <table class="w-full text-left font-body-sm text-body-sm">
          <thead class="bg-surface-container-lowest font-label-caps text-label-caps text-text-muted">
            <tr>
              <th class="px-space-md py-space-sm">{{ l('METHOD', 'MÉTHODE') }}</th>
              <th class="px-space-md py-space-sm">{{ l('ENDPOINT', 'POINT D’ACCÈS') }}</th>
              <th class="px-space-md py-space-sm">{{ l('AUTH', 'AUTH') }}</th>
              <th class="px-space-md py-space-sm">{{ l('BODY / PARAMS', 'CORPS / PARAMÈTRES') }}</th>
              <th class="px-space-md py-space-sm">{{ l('STATUS', 'STATUT') }}</th>
              <th class="px-space-md py-space-sm">{{ l('DESCRIPTION', 'DESCRIPTION') }}</th>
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
                  <span class="shrink-0 font-label-caps text-[10px] text-rust-light opacity-70 transition-opacity group-hover:opacity-100">{{ l('DETAILS →', 'DÉTAILS →') }}</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- WebSocket Protocol Breakdown (Client -> Server & Server -> Client) -->
      <div class="grid grid-cols-1 gap-space-md lg:grid-cols-2">
        <div class="flex min-w-0 flex-col gap-space-sm rounded bg-surface-container-low p-space-md shadow-sm">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-rust-light">{{ l('Client → Server (2 types)', 'Client → serveur (2 types)') }}</span>
            <span class="font-code-inline text-[11px] text-text-muted">GET /v1/realtime</span>
          </div>
          <p class="font-body-sm text-body-sm text-text-muted">
            {{ l('On a collection (e.g.', 'Sur une collection (ex.') }} <code class="font-code-inline text-amber-spark">todos</code>{{ l(') or a private channel (', ') ou un canal privé (') }}<code class="font-code-inline text-amber-spark">conv:{id}</code>{{ l('):', ' ) :') }}
          </p>
          <div class="space-y-1.5 font-code-inline text-[12px]">
            <div class="overflow-x-auto rounded bg-code-surface p-space-xs text-text-primary">
              <span class="font-bold text-rust-light">subscribe</span> — <span class="text-on-surface-variant">&#123; "type": "subscribe", "collection": "todos" | "conv:&#123;id&#125;" &#125;</span>
            </div>
            <div class="overflow-x-auto rounded bg-code-surface p-space-xs text-text-primary">
              <span class="font-bold text-rust-light">unsubscribe</span> — <span class="text-on-surface-variant">&#123; "type": "unsubscribe", "collection": "todos" &#125;</span>
            </div>
          </div>
        </div>

        <div class="flex min-w-0 flex-col gap-space-sm rounded bg-surface-container-low p-space-md shadow-sm">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('Server → Client (4 types)', 'Serveur → client (4 types)') }}</span>
            <span class="font-code-inline text-[11px] text-text-muted">{{ l('Broadcast filtered by project_id', 'Diffusion filtrée par project_id') }}</span>
          </div>
          <div class="space-y-1.5 font-code-inline text-[12px]">
            <div class="overflow-x-auto rounded bg-code-surface p-space-xs text-text-primary">
              <span class="font-bold text-amber-spark">subscribed</span> — <span class="text-on-surface-variant">&#123; "type": "subscribed", "collection": "todos" &#125;</span>
            </div>
            <div class="overflow-x-auto rounded bg-code-surface p-space-xs text-text-primary">
              <span class="font-bold text-amber-spark">unsubscribed</span> — <span class="text-on-surface-variant">&#123; "type": "unsubscribed", "collection": "todos" &#125;</span>
            </div>
            <div class="overflow-x-auto rounded bg-code-surface p-space-xs text-text-primary">
              <span class="font-bold text-primary">event</span> — <span class="text-on-surface-variant">op: created | updated | deleted | message | receipt (+ doc)</span>
            </div>
            <div class="overflow-x-auto rounded bg-code-surface p-space-xs text-text-primary">
              <span class="font-bold text-secondary">presence</span> — <span class="text-on-surface-variant">&#123; "type": "presence", "user_id": "…", "online": true | false &#125;</span>
            </div>
          </div>
        </div>
      </div>

      <EndpointDetailModal :endpoint="selectedEndpoint" @close="selectedEndpoint = null" />
    </section>

    <!-- Section 06: WebSocket Hub (LISTEN/NOTIFY, Private Channels & Reconnection) -->
    <section id="websocket-hub" class="mb-space-3xl flex scroll-mt-24 flex-col gap-space-md">
      <div class="flex flex-col gap-space-xs">
        <div class="flex items-center gap-2">
          <span class="font-label-caps text-label-caps uppercase text-amber-spark">06 // WEBSOCKET HUB</span>
          <span class="h-px flex-1 bg-surface-container-high" />
        </div>
        <h2 class="font-headline-md text-headline-md text-text-primary">
          {{ l('Realtime — WebSocket Hub (PostgreSQL LISTEN/NOTIFY)', 'Temps réel — Hub WebSocket (PostgreSQL LISTEN/NOTIFY)') }}
        </h2>
        <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
          {{ l('Every mutation touching the Data store or Messaging service fans out in real time: PostgreSQL', 'Chaque mutation touchant le magasin de données ou le service de messagerie est diffusée en temps réel : PostgreSQL') }} <code class="font-code-inline text-amber-spark">LISTEN/NOTIFY</code> {{ l('feeds a bidirectional WebSocket hub (no SSE) with automatic server-side listener reconnect (1 s backoff).', 'alimente un hub WebSocket bidirectionnel (sans SSE) avec reconnexion automatique des listeners côté serveur (backoff d’1 s).') }}
        </p>
      </div>

      <!-- SDK vs Raw Browser WebSocket -->
      <div class="grid grid-cols-1 gap-space-md lg:grid-cols-2">
        <div class="flex min-w-0 flex-col overflow-hidden rounded bg-code-surface shadow-sm">
          <div class="flex items-center justify-between bg-surface-container-lowest px-space-md py-space-xs">
            <span class="font-label-caps text-label-caps text-rust-light">MULTIPLEXED CLIENT (@corten/sdk)</span>
            <span class="font-code-inline text-[11px] text-amber-spark">auto-reconnect + JWT refresh</span>
          </div>
          <pre class="overflow-x-auto p-space-md font-code-inline text-[12px] leading-relaxed text-text-primary"><code>{{ wsSdkSnippet }}</code></pre>
        </div>

        <div class="flex min-w-0 flex-col overflow-hidden rounded bg-code-surface shadow-sm">
          <div class="flex items-center justify-between bg-surface-container-lowest px-space-md py-space-xs">
            <span class="font-label-caps text-label-caps text-amber-spark">RAW BROWSER WEBSOCKET</span>
            <span class="font-code-inline text-[11px] text-text-muted">?token=&lt;JWT&gt;</span>
          </div>
          <pre class="overflow-x-auto p-space-md font-code-inline text-[12px] leading-relaxed text-text-primary"><code>{{ wsBrowserSnippet }}</code></pre>
        </div>
      </div>

      <!-- Private Channels & Reconnection -->
      <div class="grid grid-cols-1 gap-space-md lg:grid-cols-2">
        <div class="flex min-w-0 flex-col gap-space-xs rounded bg-surface-container-low p-space-md shadow-sm">
          <span class="font-label-caps text-label-caps uppercase text-rust-light">{{ l('Private Channels (Messaging)', 'Canaux privés (messagerie)') }}</span>
          <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Participant-Scoped', 'Limités aux participants') }} <code class="font-code-inline text-amber-spark">conv:{id}</code></h3>
          <p class="font-body-sm text-body-sm text-on-surface-variant">
            {{ l('Conversation channels deliver', 'Les canaux de conversation délivrent les trames') }} <code class="font-code-inline text-text-primary">message</code> {{ l('and', 'et') }} <code class="font-code-inline text-text-primary">receipt</code> {{ l('frames strictly to listed participants — validated by the hub before emitting every frame.', 'strictement aux participants listés — validés par le hub avant l’émission de chaque trame.') }}
          </p>
          <pre class="mt-space-xs overflow-x-auto rounded bg-code-surface p-space-sm font-code-inline text-[12px] leading-relaxed text-text-primary"><code>{{ wsPrivateSnippet }}</code></pre>
        </div>

        <div class="flex min-w-0 flex-col gap-space-xs rounded bg-surface-container-low p-space-md shadow-sm">
          <span class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('Resilience', 'Résilience') }}</span>
          <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Reconnection & Re-Subscribe', 'Reconnexion & re-abonnement') }}</h3>
          <p class="font-body-sm text-body-sm text-on-surface-variant">
            {{ l('Channel subscriptions are ephemeral in hub memory: after a network drop or server restart, refresh your JWT (15 min TTL) and re-send', 'Les abonnements aux canaux sont éphémères dans la mémoire du hub : après une coupure réseau ou un redémarrage du serveur, rafraîchissez votre JWT (TTL de 15 min) et renvoyez les trames') }} <code class="font-code-inline text-text-primary">subscribe</code> {{ l('frames (handled automatically by all Corten SDKs).', '(géré automatiquement par tous les SDK Corten).') }}
          </p>
          <pre class="mt-space-xs overflow-x-auto rounded bg-code-surface p-space-sm font-code-inline text-[12px] leading-relaxed text-text-primary"><code>{{ wsReconnectSnippet }}</code></pre>
        </div>
      </div>

      <!-- Guaranteed Multi-Tenant Isolation Banner -->
      <div class="relative flex items-start gap-space-md overflow-hidden rounded bg-surface-container-low p-space-md">
        <div class="w-1 shrink-0 self-stretch rounded-full bg-gradient-to-b from-rust-core to-amber-spark" />
        <p class="font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
          <strong class="text-text-primary">{{ l('Guaranteed Multi-Tenant Isolation', 'Isolation multi-tenant garantie') }}</strong> — {{ l('No event ever crosses project boundaries (', 'Aucun événement ne franchit jamais les frontières de projet (') }}<code class="font-code-inline text-amber-spark">project_id</code> {{ l('check in the socket send task) and private conversation channels verify', 'vérifié dans la tâche d’envoi du socket) et les canaux de conversation privés vérifient les') }} <code class="font-code-inline text-amber-spark">participants</code> {{ l('before dispatch. Verified on every push by a 3-client live WebSocket intrusion test in CI.', 'avant la diffusion. Vérifié à chaque push par un test d’intrusion WebSocket en direct avec 3 clients en CI.') }}
        </p>
      </div>
    </section>

    <!-- Section: Technical Cross-Links & Navigation -->
    <section id="next-steps" class="mb-space-2xl grid scroll-mt-24 grid-cols-1 gap-space-md md:grid-cols-3">
      <NuxtLink to="/docs/messaging" class="group rounded bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
        <div class="mb-space-sm flex items-center justify-between">
          <span class="font-label-caps text-label-caps text-amber-spark">NEXT SUBSYSTEM</span>
          <span class="text-text-muted transition-transform group-hover:translate-x-1 group-hover:text-text-primary">→</span>
        </div>
        <h3 class="mb-1 font-headline-sm text-headline-sm text-text-primary">{{ l('Presence & Messaging Channels', 'Présence & canaux de messagerie') }}</h3>
        <p class="font-body-sm text-body-sm text-text-muted">
          {{ l('Persisted conversations, private', 'Conversations persistées, canaux privés') }} <code class="font-code-inline text-amber-spark">conv:{id}</code>{{ l('channels, read receipts and live online presence.', ', accusés de lecture et présence en ligne en temps réel.') }}
        </p>
      </NuxtLink>

      <NuxtLink to="/docs/push" class="group rounded bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
        <div class="mb-space-sm flex items-center justify-between">
          <span class="font-label-caps text-label-caps text-rust-light">AUTOMATION (CLOUD)</span>
          <span class="text-text-muted transition-transform group-hover:translate-x-1 group-hover:text-text-primary">→</span>
        </div>
        <h3 class="mb-1 font-headline-sm text-headline-sm text-text-primary">{{ l('Rule-Triggered Push', 'Push déclenché par règles') }}</h3>
        <p class="font-body-sm text-body-sm text-text-muted">
          {{ l('Fire APNs, FCM or Web Push notifications automatically whenever a document is created or updated in a collection.', 'Déclenche automatiquement des notifications APNs, FCM ou Web Push dès qu’un document est créé ou mis à jour dans une collection.') }}
        </p>
      </NuxtLink>

      <NuxtLink to="/docs/editions" class="group rounded bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
        <div class="mb-space-sm flex items-center justify-between">
          <span class="font-label-caps text-label-caps text-text-muted">DEPLOYMENT</span>
          <span class="text-text-muted transition-transform group-hover:translate-x-1 group-hover:text-text-primary">→</span>
        </div>
        <h3 class="mb-1 font-headline-sm text-headline-sm text-text-primary">{{ l('Self-Hosting & Editions', 'Auto-hébergement & éditions') }}</h3>
        <p class="font-body-sm text-body-sm text-text-muted">
          {{ l('DATA + Realtime + Security Rules are 100% included in Community self-hosted; collection encryption is Cloud/Enterprise.', 'DATA + Realtime + Security Rules sont inclus à 100 % dans l’auto-hébergé Community ; le chiffrement des collections est réservé aux éditions Cloud/Enterprise.') }}
        </p>
      </NuxtLink>
    </section>

    <!-- Section: Feedback & Editorial Help Block -->
    <section class="flex flex-col items-center justify-between gap-space-md rounded bg-surface-container-low p-space-lg shadow-sm sm:flex-row">
      <div class="flex items-center gap-space-md">
        <div class="flex h-10 w-10 items-center justify-center rounded bg-surface-container-high font-code-inline text-[20px] text-amber-spark">
          ?
        </div>
        <div>
          <h4 class="font-label-md text-label-md font-semibold text-text-primary">{{ l('Was this database reference helpful?', 'Cette référence de la base de données vous a-t-elle été utile ?') }}</h4>
          <p class="font-body-sm text-body-sm text-text-muted">{{ l('Aligned 1:1 with corten-backend v1.', 'Alignée au 1:1 sur corten-backend v1.') }}</p>
        </div>
      </div>
      <div v-if="feedbackGiven" class="font-label-md text-label-md text-amber-spark">
        ✓ {{ l('Thank you! Your feedback helps improve the Corten docs.', 'Merci ! Votre retour aide à améliorer la documentation Corten.') }}
      </div>
      <div v-else class="flex items-center gap-space-xs">
        <button
          type="button"
          class="flex cursor-pointer items-center gap-1 rounded bg-surface-container px-space-sm py-1.5 font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container-high"
          @click="feedbackGiven = true"
        >
          <span class="text-amber-spark">👍</span>
          {{ l('Yes', 'Oui') }}
        </button>
        <button
          type="button"
          class="flex cursor-pointer items-center gap-1 rounded bg-surface-container px-space-sm py-1.5 font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container-high"
          @click="feedbackGiven = true"
        >
          <span class="text-text-muted">👎</span>
          {{ l('No', 'Non') }}
        </button>
        <a
          href="https://github.com/yannick20/corten-site/blob/main/app/pages/docs/data.vue"
          target="_blank"
          rel="noopener noreferrer"
          class="flex items-center gap-1 rounded bg-surface-container px-space-sm py-1.5 font-label-md text-label-md text-rust-light transition-colors hover:bg-surface-container-high hover:text-amber-spark"
        >
          <span>✎</span>
          {{ l('Edit on GitHub', 'Modifier sur GitHub') }}
        </a>
      </div>
    </section>
  </DocsShell>
</template>
