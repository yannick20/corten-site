<script setup lang="ts">
import type { EndpointDoc } from '~/components/EndpointDetailModal.vue'
import { consoleRulesEndpoints, dataApiEndpoints } from '~/data/dataEndpoints'

useHead({ title: 'Docs — Real-Time Database — Corten' })
definePageMeta({ layout: 'docs' })

const toc = [
  { label: 'Overview', anchor: '#overview' },
  { label: '01 · Collection & Queries', anchor: '#primitives' },
  { label: '02 · Engine Architecture', anchor: '#architecture' },
  { label: '03 · Stream Simulator', anchor: '#simulator' },
  { label: '04 · Write Pipeline', anchor: '#pipeline' },
  { label: '05 · Database Endpoints', anchor: '#endpoints' },
  { label: '06 · WebSocket Hub', anchor: '#websocket-hub' },
  { label: 'Next Subsystems', anchor: '#next-steps' },
]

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
          Real-Time Database &amp; Document Engine
        </h1>
        <p class="font-body-lg text-body-lg leading-relaxed text-on-surface-variant">
          Firestore-style JSONB collections backed by PostgreSQL 16, strictly isolated per <code class="font-code-inline text-amber-spark">project_id</code>. Every write is validated by server-side security rules and streamed immediately to subscribed WebSocket clients via <code class="font-code-inline text-amber-spark">LISTEN doc_change</code>.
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
          7 Ops <span class="font-label-md text-label-md text-amber-spark">+ Sort</span>
        </div>
        <p class="font-body-sm text-body-sm text-text-muted">
          <code class="font-code-inline text-on-surface">==</code>, <code class="font-code-inline text-on-surface">in</code>, <code class="font-code-inline text-on-surface">&lt;/&lt;=/&gt;/&gt;=</code>, <code class="font-code-inline text-on-surface">contains</code>, JSONB sorting &amp; pagination — alphanumeric fields, SQL-bound values.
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
          Dedicated Postgres <code class="font-code-inline text-on-surface">LISTEN doc_change</code> connection with auto-reconnect, fanning out <code class="font-code-inline text-on-surface">created</code> / <code class="font-code-inline text-on-surface">updated</code> / <code class="font-code-inline text-on-surface">deleted</code>.
        </p>
      </div>

      <div class="group relative overflow-hidden rounded bg-surface-container-low p-space-lg shadow-sm transition-colors hover:bg-surface-container">
        <div class="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-rust-light to-rust-core" />
        <div class="mb-space-xs flex items-center justify-between">
          <span class="font-label-caps text-label-caps text-text-muted">ISOLATION &amp; CRYPTO</span>
          <span class="font-code-inline text-[18px] text-rust-light">🛡</span>
        </div>
        <div class="mb-1 font-headline-lg text-headline-lg font-mono tracking-tight text-text-primary">
          Rules <span class="font-label-md text-label-md text-rust-light">+ AES-256</span>
        </div>
        <p class="font-body-sm text-body-sm text-text-muted">
          Deny-by-default collection rules enforced on every CRUD verb + optional per-collection AES-256-GCM encryption (Cloud edition).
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
          Collection Topology &amp; Reactive Query Syntax
        </h2>
        <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
          Corten organizes JSON documents inside named <code class="rounded bg-surface-container-high px-1 font-code-inline text-code-inline text-rust-light">collections</code> scoped to your project. Every <code class="font-code-inline text-amber-spark">POST</code>, <code class="font-code-inline text-amber-spark">PUT</code>, or <code class="font-code-inline text-amber-spark">DELETE</code> commits to PostgreSQL and immediately notifies subscribed clients.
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
              <span :class="copied ? 'text-amber-spark' : ''">{{ copied ? 'Copied!' : 'Copy' }}</span>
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
          Query Compilation, Security Rules &amp; Tenant Isolation
        </h2>
        <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
          Every query runs inside a strict <code class="font-code-inline text-amber-spark">WHERE project_id = $1</code> boundary (golden multi-tenant rule) with server-evaluated rules and zero string-interpolated user values.
        </p>
      </div>

      <div class="grid grid-cols-1 gap-space-md md:grid-cols-3">
        <div class="rounded bg-surface-container-low p-space-lg shadow-sm transition-shadow hover:shadow-md">
          <div class="mb-space-md flex h-10 w-10 items-center justify-center rounded bg-surface-container-high font-code-inline text-[20px] text-rust-light">
            ⌕
          </div>
          <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">Parameterized JSONB Filters</h3>
          <p class="font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
            Field paths are validated strictly as <code class="font-code-inline text-text-primary">[a-zA-Z0-9_]+</code> while filter values are bound as typed PostgreSQL parameters (<code class="font-code-inline text-text-primary">$n</code>), supporting <code class="font-code-inline text-amber-spark">?|</code> arrays, numeric casts, and <code class="font-code-inline text-amber-spark">ILIKE</code>.
          </p>
          <div class="mt-space-md rounded bg-surface-container-lowest p-space-xs font-code-inline text-body-sm text-amber-spark">
            f.priority.gte=3&amp;sort=created_at:desc
          </div>
        </div>

        <div class="rounded bg-surface-container-low p-space-lg shadow-sm transition-shadow hover:shadow-md">
          <div class="mb-space-md flex h-10 w-10 items-center justify-center rounded bg-surface-container-high font-code-inline text-[20px] text-amber-spark">
            🛡
          </div>
          <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">Declarative Security Rules</h3>
          <p class="font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
            Configure <code class="font-code-inline text-text-primary">allow read</code> and <code class="font-code-inline text-text-primary">allow write</code> per collection (<code class="font-code-inline text-amber-spark">true</code>, <code class="font-code-inline text-amber-spark">false</code>, <code class="font-code-inline text-amber-spark">auth != null</code>, <code class="font-code-inline text-amber-spark">owner == auth.uid</code>). Missing operations deny by default; enforced on GET, LIST, POST, PUT and DELETE.
          </p>
          <div class="mt-space-md rounded bg-surface-container-lowest p-space-xs font-code-inline text-body-sm text-rust-light">
            allow write: owner == auth.uid
          </div>
        </div>

        <div class="rounded bg-surface-container-low p-space-lg shadow-sm transition-shadow hover:shadow-md">
          <div class="mb-space-md flex h-10 w-10 items-center justify-center rounded bg-surface-container-high font-code-inline text-[20px] text-rust-core">
            ⚿
          </div>
          <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">Collection Encryption (Cloud)</h3>
          <p class="font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
            In Cloud &amp; Enterprise editions, collections marked <code class="font-code-inline text-text-primary">encrypted</code> seal document payloads as <code class="font-code-inline text-amber-spark">&#123;"_enc": "…"&#125;</code> with a per-project HKDF-derived AES-256-GCM key before hitting PostgreSQL.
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
          Interactive Real-Time Stream Inspector
        </h2>
        <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
          Preview the exact JSON WebSocket frames delivered by <code class="font-code-inline text-amber-spark">/v1/realtime</code> when documents in your collection are created, updated or deleted, and test reconnect behavior.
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
            <span class="font-code-inline text-body-sm text-text-muted">Collection: <span class="text-rust-light">todos</span></span>
          </div>
          <div class="flex flex-wrap items-center gap-space-xs">
            <button
              type="button"
              class="flex cursor-pointer items-center gap-1 rounded bg-primary-container px-space-sm py-1.5 font-label-md text-label-md text-on-primary-container transition-colors hover:bg-rust-light disabled:opacity-40"
              :disabled="isDisconnected"
              @click="triggerMutation"
            >
              <span>+ Emit Mutation</span>
            </button>
            <button
              type="button"
              class="flex cursor-pointer items-center gap-1 rounded px-space-sm py-1.5 font-label-md text-label-md transition-colors"
              :class="isDisconnected
                ? 'bg-error-container text-error'
                : 'bg-surface-container text-on-surface hover:bg-surface-container-high'"
              @click="toggleDisconnect"
            >
              <span>{{ isDisconnected ? 'Reconnect Socket' : 'Simulate Disconnect' }}</span>
            </button>
            <button
              type="button"
              class="flex cursor-pointer items-center gap-1 rounded bg-surface-container px-space-sm py-1.5 font-label-md text-label-md text-text-muted transition-colors hover:bg-surface-container-high hover:text-text-primary"
              @click="resetStream"
            >
              <span>Reset</span>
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
                  <div class="font-code-inline text-body-md font-bold text-amber-spark">{{ eventCounter }} frames</div>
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
              <span>The hub filters every broadcast by <code class="font-code-inline text-on-surface">project_id</code> and subscribed collection — cross-tenant leaks are blocked and verified in CI.</span>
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
              <span>Channel: todos ({{ simEvents.length }} logged)</span>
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
          End-to-End Document Write &amp; Broadcast Pipeline
        </h2>
        <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
          Every mutation follows a deterministic five-stage path inside <code class="font-code-inline text-amber-spark">corten-server</code> before returning to the client and waking live subscribers.
        </p>
      </div>

      <div class="grid grid-cols-1 gap-space-sm md:grid-cols-5">
        <div class="flex flex-col justify-between rounded bg-surface-container-low p-space-md shadow-sm">
          <div>
            <span class="font-label-caps text-label-caps text-rust-light">STAGE 01</span>
            <h4 class="mb-space-xs mt-1 font-headline-sm text-headline-sm text-text-primary">Auth &amp; Quota</h4>
            <p class="font-body-sm text-body-sm text-text-muted">
              Gateway verifies JWT or <code class="font-code-inline">api_key</code>, resolves <code class="font-code-inline">project_id</code>, and checks Redis request quota (Cloud).
            </p>
          </div>
          <div class="mt-space-md font-code-inline text-body-sm text-amber-spark">401 / 429 Guard</div>
        </div>

        <div class="flex flex-col justify-between rounded bg-surface-container-low p-space-md shadow-sm">
          <div>
            <span class="font-label-caps text-label-caps text-rust-light">STAGE 02</span>
            <h4 class="mb-space-xs mt-1 font-headline-sm text-headline-sm text-text-primary">Rule Check</h4>
            <p class="font-body-sm text-body-sm text-text-muted">
              Loads collection rule from <code class="font-code-inline">rules</code> and evaluates <code class="font-code-inline">allow write</code> against <code class="font-code-inline">owner_id</code>.
            </p>
          </div>
          <div class="mt-space-md font-code-inline text-body-sm text-rust-light">403 Deny Default</div>
        </div>

        <div class="flex flex-col justify-between rounded bg-surface-container-low p-space-md shadow-sm">
          <div>
            <span class="font-label-caps text-label-caps text-amber-spark">STAGE 03</span>
            <h4 class="mb-space-xs mt-1 font-headline-sm text-headline-sm text-text-primary">Encrypt (Cloud)</h4>
            <p class="font-body-sm text-body-sm text-text-muted">
              If <code class="font-code-inline">rules.encrypted</code> is true in Cloud edition, seals JSON with HKDF + AES-256-GCM.
            </p>
          </div>
          <div class="mt-space-md font-code-inline text-body-sm text-amber-spark">Per-Project Key</div>
        </div>

        <div class="flex flex-col justify-between rounded bg-surface-container-low p-space-md shadow-sm">
          <div>
            <span class="font-label-caps text-label-caps text-rust-light">STAGE 04</span>
            <h4 class="mb-space-xs mt-1 font-headline-sm text-headline-sm text-text-primary">Postgres JSONB</h4>
            <p class="font-body-sm text-body-sm text-text-muted">
              Persists row with UUIDv7 in <code class="font-code-inline">documents</code> scoped by <code class="font-code-inline">project_id</code>.
            </p>
          </div>
          <div class="mt-space-md font-code-inline text-body-sm text-text-primary">ACID Durable</div>
        </div>

        <div class="flex flex-col justify-between rounded bg-surface-container-low p-space-md shadow-sm">
          <div>
            <span class="font-label-caps text-label-caps text-rust-light">STAGE 05</span>
            <h4 class="mb-space-xs mt-1 font-headline-sm text-headline-sm text-text-primary">Live Fanout</h4>
            <p class="font-body-sm text-body-sm text-text-muted">
              Emits <code class="font-code-inline">pg_notify('doc_change')</code> to WebSocket hub + fires rule push triggers (Cloud).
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
            Real-Time Database &amp; Security Rules Endpoints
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
          >Documents &amp; Realtime (/v1/* · 6)</button>
          <button
            type="button"
            class="cursor-pointer rounded px-space-sm py-1.5 font-label-md text-label-md transition-colors"
            :class="activeEndpointScope === 'rules'
              ? 'bg-primary-container font-semibold text-on-primary-container'
              : 'text-text-muted hover:text-on-surface'"
            @click="activeEndpointScope = 'rules'"
          >Security Rules (/console/rules · 3)</button>
        </div>
      </div>

      <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
        Every route mounted for DATA, WebSocket streaming, and collection security rules. <strong class="text-text-primary">Click any row</strong> to open the scrollable detail modal with full URL, method, required/optional headers, params, body fields, response and error codes.
      </p>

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

      <!-- WebSocket Protocol Breakdown (Client -> Server & Server -> Client) -->
      <div class="grid grid-cols-1 gap-space-md lg:grid-cols-2">
        <div class="flex min-w-0 flex-col gap-space-sm rounded bg-surface-container-low p-space-md shadow-sm">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-rust-light">Client → Server (2 types)</span>
            <span class="font-code-inline text-[11px] text-text-muted">GET /v1/realtime</span>
          </div>
          <p class="font-body-sm text-body-sm text-text-muted">
            On a collection (e.g. <code class="font-code-inline text-amber-spark">todos</code>) or a private channel (<code class="font-code-inline text-amber-spark">conv:{id}</code>):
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
            <span class="font-label-caps text-label-caps uppercase text-amber-spark">Server → Client (4 types)</span>
            <span class="font-code-inline text-[11px] text-text-muted">Broadcast filtered by project_id</span>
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
          Realtime — WebSocket Hub (PostgreSQL LISTEN/NOTIFY)
        </h2>
        <p class="max-w-3xl font-body-md text-body-md text-on-surface-variant">
          Every mutation touching the Data store or Messaging service fans out in real time: PostgreSQL <code class="font-code-inline text-amber-spark">LISTEN/NOTIFY</code> feeds a bidirectional WebSocket hub (no SSE) with automatic server-side listener reconnect (1 s backoff).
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
          <span class="font-label-caps text-label-caps uppercase text-rust-light">Private Channels (Messaging)</span>
          <h3 class="font-headline-sm text-headline-sm text-text-primary">Participant-Scoped <code class="font-code-inline text-amber-spark">conv:{id}</code></h3>
          <p class="font-body-sm text-body-sm text-on-surface-variant">
            Conversation channels deliver <code class="font-code-inline text-text-primary">message</code> and <code class="font-code-inline text-text-primary">receipt</code> frames strictly to listed participants — validated by the hub before emitting every frame.
          </p>
          <pre class="mt-space-xs overflow-x-auto rounded bg-code-surface p-space-sm font-code-inline text-[12px] leading-relaxed text-text-primary"><code>{{ wsPrivateSnippet }}</code></pre>
        </div>

        <div class="flex min-w-0 flex-col gap-space-xs rounded bg-surface-container-low p-space-md shadow-sm">
          <span class="font-label-caps text-label-caps uppercase text-amber-spark">Resilience</span>
          <h3 class="font-headline-sm text-headline-sm text-text-primary">Reconnection &amp; Re-Subscribe</h3>
          <p class="font-body-sm text-body-sm text-on-surface-variant">
            Channel subscriptions are ephemeral in hub memory: after a network drop or server restart, refresh your JWT (15 min TTL) and re-send <code class="font-code-inline text-text-primary">subscribe</code> frames (handled automatically by all Corten SDKs).
          </p>
          <pre class="mt-space-xs overflow-x-auto rounded bg-code-surface p-space-sm font-code-inline text-[12px] leading-relaxed text-text-primary"><code>{{ wsReconnectSnippet }}</code></pre>
        </div>
      </div>

      <!-- Guaranteed Multi-Tenant Isolation Banner -->
      <div class="relative flex items-start gap-space-md overflow-hidden rounded bg-surface-container-low p-space-md">
        <div class="w-1 shrink-0 self-stretch rounded-full bg-gradient-to-b from-rust-core to-amber-spark" />
        <p class="font-body-sm text-body-sm leading-relaxed text-on-surface-variant">
          <strong class="text-text-primary">Guaranteed Multi-Tenant Isolation</strong> — No event ever crosses project boundaries (<code class="font-code-inline text-amber-spark">project_id</code> check in the socket send task) and private conversation channels verify <code class="font-code-inline text-amber-spark">participants</code> before dispatch. Verified on every push by a 3-client live WebSocket intrusion test in CI.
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
        <h3 class="mb-1 font-headline-sm text-headline-sm text-text-primary">Presence &amp; Messaging Channels</h3>
        <p class="font-body-sm text-body-sm text-text-muted">
          Persisted conversations, private <code class="font-code-inline text-amber-spark">conv:{id}</code> channels, read receipts and live online presence.
        </p>
      </NuxtLink>

      <NuxtLink to="/docs/push" class="group rounded bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
        <div class="mb-space-sm flex items-center justify-between">
          <span class="font-label-caps text-label-caps text-rust-light">AUTOMATION (CLOUD)</span>
          <span class="text-text-muted transition-transform group-hover:translate-x-1 group-hover:text-text-primary">→</span>
        </div>
        <h3 class="mb-1 font-headline-sm text-headline-sm text-text-primary">Rule-Triggered Push</h3>
        <p class="font-body-sm text-body-sm text-text-muted">
          Fire APNs, FCM or Web Push notifications automatically whenever a document is created or updated in a collection.
        </p>
      </NuxtLink>

      <NuxtLink to="/docs/editions" class="group rounded bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
        <div class="mb-space-sm flex items-center justify-between">
          <span class="font-label-caps text-label-caps text-text-muted">DEPLOYMENT</span>
          <span class="text-text-muted transition-transform group-hover:translate-x-1 group-hover:text-text-primary">→</span>
        </div>
        <h3 class="mb-1 font-headline-sm text-headline-sm text-text-primary">Self-Hosting &amp; Editions</h3>
        <p class="font-body-sm text-body-sm text-text-muted">
          DATA + Realtime + Security Rules are 100% included in Community self-hosted; collection encryption is Cloud/Enterprise.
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
          <h4 class="font-label-md text-label-md font-semibold text-text-primary">Was this database reference helpful?</h4>
          <p class="font-body-sm text-body-sm text-text-muted">Aligned 1:1 with corten-backend v1.</p>
        </div>
      </div>
      <div v-if="feedbackGiven" class="font-label-md text-label-md text-amber-spark">
        ✓ Thank you! Your feedback helps improve the Corten docs.
      </div>
      <div v-else class="flex items-center gap-space-xs">
        <button
          type="button"
          class="flex cursor-pointer items-center gap-1 rounded bg-surface-container px-space-sm py-1.5 font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container-high"
          @click="feedbackGiven = true"
        >
          <span class="text-amber-spark">👍</span>
          Yes
        </button>
        <button
          type="button"
          class="flex cursor-pointer items-center gap-1 rounded bg-surface-container px-space-sm py-1.5 font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container-high"
          @click="feedbackGiven = true"
        >
          <span class="text-text-muted">👎</span>
          No
        </button>
        <a
          href="https://github.com/yannick20/corten-site/blob/main/app/pages/docs/data.vue"
          target="_blank"
          rel="noopener noreferrer"
          class="flex items-center gap-1 rounded bg-surface-container px-space-sm py-1.5 font-label-md text-label-md text-rust-light transition-colors hover:bg-surface-container-high hover:text-amber-spark"
        >
          <span>✎</span>
          Edit on GitHub
        </a>
      </div>
    </section>
  </DocsShell>
</template>
