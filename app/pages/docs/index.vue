<script setup lang="ts">
import { init } from '@corten/sdk'

useHead({ title: 'Docs — Getting Started — Corten' })
definePageMeta({ layout: 'docs' })

const { l } = useI18n()

const toc = computed(() => [
  { label: l('Overview', 'Aperçu'), anchor: '#overview' },
  { label: l('Quickstart Walkthrough', 'Parcours de démarrage rapide'), anchor: '#quickstart-template' },
  { label: l('Engine Architecture', 'Architecture du moteur'), anchor: '#engine-architecture' },
  { label: l('Live Connection Playground', 'Test de connexion en direct'), anchor: '#live-playground' },
  { label: l('Next Steps', 'Étapes suivantes'), anchor: '#next-steps' },
])

// Language / Protocol tabs (incluant Flutter / Dart)
const langTabs = [
  { id: 'ts', label: 'TypeScript / Node' },
  { id: 'py', label: 'Python / FastAPI' },
  { id: 'dart', label: 'Flutter / Dart' },
  { id: 'curl', label: 'cURL / WS' },
]
const activeLang = ref('ts')

interface SnippetSet {
  step1Title: string
  step1Desc: string
  step1Badge: string
  installCmd: string
  installLabel: string
  initFile: string
  initCode: string
  insertFile: string
  insertCode: string
  subFile: string
  subCode: string
  plain: { init: string; insert: string; sub: string }
}

const snippets: Record<string, SnippetSet> = {
  ts: {
    step1Title: l('Install @corten/sdk', 'Installer @corten/sdk'),
    step1Desc: l('Install the official zero-dependency TypeScript SDK (ESM + CJS + full types, works in Browser, Node 20+, Bun and Deno).', 'Installez le SDK TypeScript officiel sans dépendance à l’exécution (ESM + CJS + types complets, fonctionne dans le navigateur, Node 20+, Bun et Deno).'),
    step1Badge: l('0 runtime deps', '0 dépendance à l’exécution'),
    installCmd: 'npm install @corten/sdk',
    installLabel: 'bash',
    initFile: 'lib/corten.ts',
    initCode: `<span class="text-rust-light">import</span> { init } <span class="text-rust-light">from</span> <span class="text-amber-spark">'@corten/sdk'</span>;

<span class="text-rust-light">export const</span> corten = <span class="text-secondary">init</span>({
  url: <span class="text-amber-spark">'http://localhost:8080'</span>,
  apiKey: process.env.<span class="text-secondary">CORTEN_API_KEY</span>, <span class="text-text-muted">// auto-refresh JWT on 401</span>
});

<span class="text-text-muted">// Sign in an end-user (Argon2id + rotating 30-day refresh token)</span>
<span class="text-rust-light">await</span> corten.auth.<span class="text-secondary">login</span>(<span class="text-amber-spark">'alice@example.com'</span>, <span class="text-amber-spark">'SuperSecret123!'</span>, {
  device_name: <span class="text-amber-spark">'web-app'</span>,
  platform: <span class="text-amber-spark">'web'</span>,
});`,
    insertFile: 'services/todos.ts',
    insertCode: `<span class="text-rust-light">interface</span> <span class="text-secondary">Todo</span> { text: <span class="text-secondary">string</span>; done: <span class="text-secondary">boolean</span>; priority: <span class="text-secondary">number</span> }

<span class="text-rust-light">const</span> todos = corten.db.<span class="text-secondary">collection</span>&lt;<span class="text-secondary">Todo</span>&gt;(<span class="text-amber-spark">'todos'</span>);

<span class="text-rust-light">const</span> doc = <span class="text-rust-light">await</span> todos.<span class="text-secondary">add</span>({ text: <span class="text-amber-spark">'Deploy Corten'</span>, done: <span class="text-rust-light">false</span>, priority: <span class="text-secondary">5</span> });

<span class="text-text-muted">// Chainable server-side filters &amp; sorting</span>
<span class="text-rust-light">const</span> open = <span class="text-rust-light">await</span> todos.<span class="text-secondary">where</span>(<span class="text-amber-spark">'done'</span>, <span class="text-amber-spark">'=='</span>, <span class="text-rust-light">false</span>).<span class="text-secondary">orderBy</span>(<span class="text-amber-spark">'created_at'</span>, <span class="text-amber-spark">'desc'</span>).<span class="text-secondary">get</span>();`,
    subFile: 'hooks/useRealtime.ts',
    subCode: `<span class="text-text-muted">// Initial load + live WebSocket updates (multiplexed, auto-reconnect)</span>
<span class="text-rust-light">const</span> unsubscribe = corten.db.<span class="text-secondary">collection</span>&lt;<span class="text-secondary">Todo</span>&gt;(<span class="text-amber-spark">'todos'</span>).<span class="text-secondary">onSnapshot</span>((docs) =&gt; {
  console.<span class="text-secondary">log</span>(<span class="text-amber-spark">'Live todos:'</span>, docs);
}, (error) =&gt; {
  console.<span class="text-secondary">error</span>(<span class="text-amber-spark">'Snapshot error:'</span>, error);
});`,
    plain: {
      init: `import { init } from '@corten/sdk';

export const corten = init({
  url: 'http://localhost:8080',
  apiKey: process.env.CORTEN_API_KEY,
});

await corten.auth.login('alice@example.com', 'SuperSecret123!', {
  device_name: 'web-app',
  platform: 'web',
});`,
      insert: `interface Todo { text: string; done: boolean; priority: number }

const todos = corten.db.collection<Todo>('todos');
const doc = await todos.add({ text: 'Deploy Corten', done: false, priority: 5 });

const open = await todos.where('done', '==', false).orderBy('created_at', 'desc').get();`,
      sub: `const unsubscribe = corten.db.collection<Todo>('todos').onSnapshot((docs) => {
  console.log('Live todos:', docs);
}, (error) => {
  console.error('Snapshot error:', error);
});`,
    },
  },
  py: {
    step1Title: l('Install corten-sdk (Python / FastAPI)', 'Installer corten-sdk (Python / FastAPI)'),
    step1Desc: l('Install the official async Python SDK (httpx + websockets, py.typed) with transparent 401 JWT refresh and async snapshot generators.', 'Installez le SDK Python asynchrone officiel (httpx + websockets, py.typed) avec rafraîchissement JWT 401 transparent et générateurs de snapshots asynchrones.'),
    step1Badge: l('Async native', 'Async natif'),
    installCmd: 'pip install "git+https://github.com/yannick20/corten-sdk-python.git"',
    installLabel: 'bash',
    initFile: 'app/corten.py',
    initCode: `<span class="text-rust-light">import</span> os
<span class="text-rust-light">from</span> corten <span class="text-rust-light">import</span> DeviceMetadata, init

corten = <span class="text-secondary">init</span>(
    url=<span class="text-amber-spark">"http://localhost:8080"</span>,
    api_key=os.environ[<span class="text-amber-spark">"CORTEN_API_KEY"</span>],
)

<span class="text-rust-light">await</span> corten.auth.<span class="text-secondary">login</span>(
    <span class="text-amber-spark">"alice@example.com"</span>,
    <span class="text-amber-spark">"SuperSecret123!"</span>,
    device=<span class="text-secondary">DeviceMetadata</span>(device_name=<span class="text-amber-spark">"fastapi-worker"</span>, platform=<span class="text-amber-spark">"python"</span>),
)`,
    insertFile: 'app/routes.py',
    insertCode: `todos = corten.db.<span class="text-secondary">collection</span>(<span class="text-amber-spark">"todos"</span>)

doc = <span class="text-rust-light">await</span> todos.<span class="text-secondary">add</span>({<span class="text-amber-spark">"text"</span>: <span class="text-amber-spark">"Ship FastAPI"</span>, <span class="text-amber-spark">"done"</span>: <span class="text-rust-light">False</span>, <span class="text-amber-spark">"priority"</span>: <span class="text-secondary">5</span>})

open_todos = <span class="text-rust-light">await</span> (
    todos.<span class="text-secondary">where</span>(<span class="text-amber-spark">"done"</span>, <span class="text-amber-spark">"=="</span>, <span class="text-rust-light">False</span>)
    .<span class="text-secondary">order_by</span>(<span class="text-amber-spark">"created_at"</span>, <span class="text-amber-spark">"desc"</span>)
    .<span class="text-secondary">limit</span>(<span class="text-secondary">20</span>)
    .<span class="text-secondary">get</span>()
)`,
    subFile: 'app/listener.py',
    subCode: `<span class="text-text-muted"># Initial load + live WebSocket updates as an async generator</span>
<span class="text-rust-light">async for</span> docs <span class="text-rust-light">in</span> corten.db.<span class="text-secondary">collection</span>(<span class="text-amber-spark">"todos"</span>).<span class="text-secondary">snapshots</span>():
    <span class="text-secondary">print</span>(<span class="text-amber-spark">f"Live todos: {len(docs)}"</span>)`,
    plain: {
      init: `import os
from corten import DeviceMetadata, init

corten = init(
    url="http://localhost:8080",
    api_key=os.environ["CORTEN_API_KEY"],
)

await corten.auth.login(
    "alice@example.com",
    "SuperSecret123!",
    device=DeviceMetadata(device_name="fastapi-worker", platform="python"),
)`,
      insert: `todos = corten.db.collection("todos")

doc = await todos.add({"text": "Ship FastAPI", "done": False, "priority": 5})

open_todos = await (
    todos.where("done", "==", False)
    .order_by("created_at", "desc")
    .limit(20)
    .get()
)`,
      sub: `async for docs in corten.db.collection("todos").snapshots():
    print(f"Live todos: {len(docs)}")`,
    },
  },
  dart: {
    step1Title: l('Install corten_sdk_flutter', 'Installer corten_sdk_flutter'),
    step1Desc: l('Add the official pure-Dart Flutter SDK (iOS, Android, Web, Desktop) with StreamBuilder-ready live snapshots and automatic JWT refresh.', 'Ajoutez le SDK Flutter 100 % Dart officiel (iOS, Android, Web, Desktop) avec des snapshots temps réel prêts pour StreamBuilder et le rafraîchissement JWT automatique.'),
    step1Badge: l('Flutter & Dart', 'Flutter & Dart'),
    installCmd: 'flutter pub add corten_sdk_flutter --git-url=https://github.com/yannick20/corten-sdk-flutter.git',
    installLabel: 'pubspec.yaml',
    initFile: 'lib/services/corten.dart',
    initCode: `<span class="text-rust-light">import</span> <span class="text-amber-spark">'package:corten_sdk_flutter/corten_sdk_flutter.dart'</span>;

<span class="text-rust-light">final</span> corten = Corten.<span class="text-secondary">init</span>(
  url: <span class="text-amber-spark">'http://localhost:8080'</span>,
  apiKey: <span class="text-rust-light">const</span> String.<span class="text-secondary">fromEnvironment</span>(<span class="text-amber-spark">'CORTEN_API_KEY'</span>),
);

<span class="text-rust-light">await</span> corten.auth.<span class="text-secondary">login</span>(
  email: <span class="text-amber-spark">'alice@example.com'</span>,
  password: <span class="text-amber-spark">'SuperSecret123!'</span>,
  device: <span class="text-rust-light">const</span> DeviceMetadata(deviceName: <span class="text-amber-spark">'iPhone 15'</span>, platform: <span class="text-amber-spark">'ios'</span>),
);`,
    insertFile: 'lib/services/todos.dart',
    insertCode: `<span class="text-rust-light">final</span> todos = corten.db.<span class="text-secondary">collection</span>(<span class="text-amber-spark">'todos'</span>);

<span class="text-rust-light">await</span> todos.<span class="text-secondary">add</span>({<span class="text-amber-spark">'text'</span>: <span class="text-amber-spark">'Ship Flutter app'</span>, <span class="text-amber-spark">'done'</span>: <span class="text-rust-light">false</span>, <span class="text-amber-spark">'priority'</span>: <span class="text-secondary">5</span>});

<span class="text-rust-light">final</span> open = <span class="text-rust-light">await</span> todos
    .<span class="text-secondary">where</span>(<span class="text-amber-spark">'done'</span>, WhereOp.eq, <span class="text-rust-light">false</span>)
    .<span class="text-secondary">orderBy</span>(<span class="text-amber-spark">'created_at'</span>, direction: SortDirection.desc)
    .<span class="text-secondary">get</span>();`,
    subFile: 'lib/widgets/todos_stream.dart',
    subCode: `<span class="text-text-muted">// Drop directly into a Flutter StreamBuilder</span>
StreamBuilder&lt;List&lt;CortenDocument&gt;&gt;(
  stream: corten.db.<span class="text-secondary">collection</span>(<span class="text-amber-spark">'todos'</span>).<span class="text-secondary">snapshots</span>(),
  builder: (context, snap) {
    <span class="text-rust-light">final</span> docs = snap.data ?? <span class="text-rust-light">const</span> [];
    <span class="text-rust-light">return</span> ListView.<span class="text-secondary">builder</span>(
      itemCount: docs.length,
      itemBuilder: (_, i) =&gt; Text(docs[i].data[<span class="text-amber-spark">'text'</span>] <span class="text-rust-light">as</span> String),
    );
  },
);`,
    plain: {
      init: `import 'package:corten_sdk_flutter/corten_sdk_flutter.dart';

final corten = Corten.init(
  url: 'http://localhost:8080',
  apiKey: const String.fromEnvironment('CORTEN_API_KEY'),
);

await corten.auth.login(
  email: 'alice@example.com',
  password: 'SuperSecret123!',
  device: const DeviceMetadata(deviceName: 'iPhone 15', platform: 'ios'),
);`,
      insert: `final todos = corten.db.collection('todos');

await todos.add({'text': 'Ship Flutter app', 'done': false, 'priority': 5});

final open = await todos
    .where('done', WhereOp.eq, false)
    .orderBy('created_at', direction: SortDirection.desc)
    .get();`,
      sub: `StreamBuilder<List<CortenDocument>>(
  stream: corten.db.collection('todos').snapshots(),
  builder: (context, snap) {
    final docs = snap.data ?? const [];
    return ListView.builder(
      itemCount: docs.length,
      itemBuilder: (_, i) => Text(docs[i].data['text'] as String),
    );
  },
);`,
    },
  },
  curl: {
    step1Title: l('Configure Endpoint & API Key', 'Configurer l’endpoint et la clé API'),
    step1Desc: l('No SDK or installation required — export your Corten API URL and project api_key, then check /healthz.', 'Aucun SDK ni installation requis — exportez l’URL API Corten et l’api_key de votre projet, puis testez /healthz.'),
    step1Badge: l('Zero install', 'Zéro installation'),
    installCmd: 'export CORTEN_URL=http://localhost:8080 CORTEN_API_KEY=corten_your_key && curl $CORTEN_URL/healthz',
    installLabel: 'terminal',
    initFile: 'auth-signup.sh',
    initCode: `<span class="text-text-muted"># Sign up an end-user inside your project (api_key in Bearer header)</span>
curl -X POST <span class="text-amber-spark">"$CORTEN_URL/v1/auth/signup"</span> \\
     -H <span class="text-amber-spark">"Authorization: Bearer $CORTEN_API_KEY"</span> \\
     -H <span class="text-amber-spark">"Content-Type: application/json"</span> \\
     -d <span class="text-amber-spark">'{"email":"user@example.com","password":"UserPass123!"}'</span>`,
    insertFile: 'create-doc.sh',
    insertCode: `curl -X POST <span class="text-amber-spark">"$CORTEN_URL/v1/docs"</span> \\
     -H <span class="text-amber-spark">"Authorization: Bearer $USER_JWT"</span> \\
     -H <span class="text-amber-spark">"Content-Type: application/json"</span> \\
     -d <span class="text-amber-spark">'{"collection":"todos","data":{"text":"Ma tâche","done":false}}'</span>`,
    subFile: 'ws-subscribe.sh',
    subCode: `<span class="text-text-muted"># Connect via websocat (or browser WebSocket) and subscribe</span>
websocat <span class="text-amber-spark">"ws://localhost:8080/v1/realtime?token=$USER_JWT"</span>
<span class="text-text-muted"># Send:</span> {"type":"subscribe","collection":"todos"}
<span class="text-text-muted"># Recv:</span> {"type":"subscribed","collection":"todos"}`,
    plain: {
      init: `curl -X POST "$CORTEN_URL/v1/auth/signup" \\
     -H "Authorization: Bearer $CORTEN_API_KEY" \\
     -H "Content-Type: application/json" \\
     -d '{"email":"user@example.com","password":"UserPass123!"}'`,
      insert: `curl -X POST "$CORTEN_URL/v1/docs" \\
     -H "Authorization: Bearer $USER_JWT" \\
     -H "Content-Type: application/json" \\
     -d '{"collection":"todos","data":{"text":"Ma tâche","done":false}}'`,
      sub: `websocat "ws://localhost:8080/v1/realtime?token=$USER_JWT"
# Send: {"type":"subscribe","collection":"todos"}`,
    },
  },
}

const snippet = computed(() => snippets[activeLang.value]!)

// Copy buttons
const copiedKey = ref('')
async function copySnippet(key: 'install' | 'init' | 'insert' | 'sub') {
  const text = key === 'install'
    ? snippet.value.installCmd
    : snippet.value.plain[key]
  await navigator.clipboard.writeText(text)
  copiedKey.value = key
  setTimeout(() => (copiedKey.value = ''), 1800)
}

// Live connection playground (vrai /healthz local avec fallback clair)
const pingState = ref<'idle' | 'running'>('idle')
const metricPing = ref('—')
const metricStatus = ref('READY')
const connStatus = ref('READY')
const connStatusClass = ref('text-secondary font-semibold')

const consoleLines = ref<{ time: string; label: string; labelClass: string; text: string }[]>([
  { time: '[00:00:01]', label: 'BOOT', labelClass: 'text-secondary', text: 'corten-server listening on http://localhost:8080 (REST + WebSocket)' },
  { time: '[00:00:01]', label: 'POSTGRES', labelClass: 'text-rust-light', text: 'LISTEN doc_change established on dedicated connection' },
  { time: '[00:00:02]', label: 'AUTH', labelClass: 'text-amber-spark', text: 'Argon2id + HS256 JWT (15m) + SHA-256 refresh rotation active' },
  { time: '[00:00:02]', label: 'WS_HUB', labelClass: 'text-text-primary', text: 'Ready for /v1/realtime?token=<JWT> subscriptions.' },
])

async function runPingTest() {
  pingState.value = 'running'
  connStatus.value = 'PINGING...'
  connStatusClass.value = 'text-amber-spark font-semibold'

  const now = new Date().toTimeString().split(' ')[0]
  consoleLines.value.push({
    time: `[${now}]`,
    label: 'HTTP_GET',
    labelClass: 'text-amber-spark',
    text: 'GET http://localhost:8080/healthz',
  })

  const start = performance.now()
  try {
    const client = init({ url: 'http://localhost:8080' })
    const body = await client.healthz()
    const elapsed = (performance.now() - start).toFixed(1)
    consoleLines.value.push({
      time: `[${now}]`,
      label: 'SDK_OK',
      labelClass: 'text-secondary',
      text: `@corten/sdk healthz() -> "${body}" (${elapsed} ms)`,
    })
    metricPing.value = `${elapsed} ms`
    metricStatus.value = '200 OK'
    connStatus.value = 'ONLINE'
    connStatusClass.value = 'text-secondary font-semibold'
  }
  catch {
    consoleLines.value.push({
      time: `[${now}]`,
      label: 'OFFLINE',
      labelClass: 'text-rust-light',
      text: 'Local server unreachable — run `docker compose up` on port 8080 to test live.',
    })
    metricPing.value = '—'
    metricStatus.value = 'LOCAL OFF'
    connStatus.value = 'UNREACHABLE'
    connStatusClass.value = 'text-rust-light font-semibold'
  }
  finally {
    pingState.value = 'idle'
  }
}

// Feedback
const feedbackGiven = ref(false)

// Architecture cards (100% fidèles au backend réel)
const archCards = [
  {
    icon: '▦',
    iconClass: 'text-rust-light',
    title: l('Memory-Safe Native Engine', 'Moteur natif memory-safe'),
    desc: l('Compiled single native binary with zero GC pauses and low idle RAM footprint.', 'Binaire natif unique compilé, sans aucune pause GC et avec une empreinte RAM au repos réduite.'),
    footLeft: 'STACK: NATIVE BINARY',
    footRight: '0ms GC PAUSE',
    footRightClass: 'text-amber-spark font-semibold',
  },
  {
    icon: '⇄',
    iconClass: 'text-amber-spark',
    title: l('Instant Live Sync', 'Synchronisation instantanée'),
    desc: l('Bidirectional WebSocket hub fed by PostgreSQL LISTEN/NOTIFY (doc_change), with tenant filtering and private conversation channels.', 'Hub WebSocket bidirectionnel alimenté par PostgreSQL LISTEN/NOTIFY (doc_change), avec filtrage par tenant et canaux de conversation privés.'),
    footLeft: 'WIRE: WEBSOCKET JSON',
    footRight: 'LISTEN/NOTIFY',
    footRightClass: 'text-rust-light font-semibold',
  },
  {
    icon: '◔',
    iconClass: 'text-secondary',
    title: l('Multi-Tenant & Quotas', 'Multi-tenant et quotas'),
    desc: l('Strict project_id isolation verified by automated intrusion tests in CI. Redis quotas + auto-reset in cloud; zero quotas in Community.', 'Isolation stricte par project_id vérifiée par des tests d’intrusion automatisés en CI. Quotas Redis + réinitialisation automatique dans le cloud ; aucun quota en Community.'),
    footLeft: 'RESET: 00:00 UTC',
    footRight: 'OSS: 0 QUOTA',
    footRightClass: 'text-text-primary font-semibold',
  },
]
</script>

<template>
  <DocsShell :raw-body="true" :toc="toc" edit-path="app/pages/docs/index.vue">
    <!-- Top Breadcrumb & Metadata Bar -->
    <div class="mb-space-lg flex flex-wrap items-center justify-between gap-space-sm border-b border-surface-container-high/60 pb-space-md">
      <nav class="font-body-sm text-body-sm flex items-center gap-space-xs text-text-muted">
        <NuxtLink to="/docs" class="flex items-center gap-1 transition-colors hover:text-on-surface">
          <span class="font-code-inline text-[15px]">▤</span> Docs
        </NuxtLink>
        <span class="text-steel-accent">/</span>
        <span class="text-text-muted">{{ l('Overview', 'Aperçu') }}</span>
        <span class="text-steel-accent">/</span>
        <span class="font-medium text-amber-spark">{{ l('Getting Started', 'Démarrage rapide') }}</span>
      </nav>
      <div class="flex items-center gap-space-xs">
        <span class="font-label-caps text-label-caps inline-flex items-center gap-1.5 rounded bg-surface-container-high px-2.5 py-1 text-on-surface-variant">
          <span class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
          API v1 • Rust Engine
        </span>
        <span class="font-code-inline hidden rounded bg-surface-container-low px-2 py-1 text-[11px] text-text-muted sm:inline-flex">
          corten-backend
        </span>
      </div>
    </div>

    <!-- Hero Header Block -->
    <div id="overview" class="relative mb-space-2xl scroll-mt-24 overflow-hidden rounded bg-surface-container-low p-space-lg lg:p-space-xl">
      <div class="pointer-events-none absolute -right-16 -top-16 h-80 w-80 rounded-full bg-rust-core/10 blur-3xl" />
      <div class="pointer-events-none absolute bottom-0 right-0 h-32 w-64 bg-gradient-to-t from-surface-container-lowest to-transparent opacity-40" />
      <div class="relative z-10 max-w-3xl">
        <div class="font-label-caps text-label-caps mb-space-sm inline-flex items-center gap-2 rounded bg-primary-container/20 px-2.5 py-1 text-rust-light">
          <span class="font-code-inline text-[14px]">⚡</span>
          HIGH-CONCURRENCY RUNTIME · POSTGRESQL
        </div>
        <h1 class="font-headline-lg text-headline-lg mb-space-sm tracking-tight text-text-primary">
          {{ l('Getting Started with Corten', 'Premiers pas avec Corten') }}
        </h1>
        <p class="font-body-lg text-body-lg mb-space-lg leading-relaxed text-on-surface-variant">
          {{ l('Set up Corten in less than 3 minutes. Launch a single native binary backed by PostgreSQL 16 and MinIO — then authenticate users, store JSONB documents, and stream real-time changes over WebSockets.', 'Installez Corten en moins de 3 minutes. Lancez un unique binaire natif adossé à PostgreSQL 16 et MinIO — puis authentifiez vos utilisateurs, stockez des documents JSONB et streamez les changements en temps réel via WebSocket.') }}
        </p>

        <!-- Quick Action Metrics Bar -->
        <div class="grid grid-cols-1 gap-space-sm border-t border-surface-container-high/40 pt-space-sm sm:grid-cols-3">
          <div class="flex items-center gap-space-xs rounded bg-surface-container/60 p-space-sm">
            <span class="font-code-inline text-[18px] text-amber-spark">◔</span>
            <div>
              <div class="font-label-caps text-label-caps text-text-muted">{{ l('SETUP TIME', 'TEMPS DE CONFIGURATION') }}</div>
              <div class="font-body-sm text-body-sm font-semibold text-text-primary">{{ l('< 3 mins', '< 3 min') }}</div>
            </div>
          </div>
          <div class="flex items-center gap-space-xs rounded bg-surface-container/60 p-space-sm">
            <span class="font-code-inline text-[18px] text-rust-light">▦</span>
            <div>
              <div class="font-label-caps text-label-caps text-text-muted">{{ l('PREREQUISITES', 'PRÉREQUIS') }}</div>
              <div class="font-body-sm text-body-sm font-semibold text-text-primary">Docker / Node 20+</div>
            </div>
          </div>
          <div class="flex items-center gap-space-xs rounded bg-surface-container/60 p-space-sm">
            <span class="font-code-inline text-[18px] text-secondary">▌_</span>
            <div>
              <div class="font-label-caps text-label-caps text-text-muted">{{ l('OFFICIAL SDK', 'SDK OFFICIEL') }}</div>
              <div class="font-body-sm text-body-sm font-semibold text-text-primary">@corten/sdk v0.1</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Interactive Quickstart Workspace -->
    <section id="quickstart-template" class="mb-space-2xl scroll-mt-24">
      <div class="mb-space-md flex flex-col justify-between gap-space-sm sm:flex-row sm:items-end">
        <div>
          <div class="font-label-caps text-label-caps mb-1 uppercase text-amber-spark">{{ l('Implementation Blueprint', 'Plan d’implémentation') }}</div>
          <h2 class="font-headline-md text-headline-md text-text-primary">{{ l('Quickstart Walkthrough', 'Parcours de démarrage rapide') }}</h2>
        </div>
        <!-- Language / Protocol Tabs -->
        <div class="inline-flex flex-wrap rounded bg-surface-container-low p-1 shadow-sm" role="tablist">
          <button
            v-for="t in langTabs"
            :key="t.id"
            class="cursor-pointer rounded px-3 py-1.5 font-label-md text-label-md transition-all"
            :class="activeLang === t.id
              ? 'bg-primary-container font-semibold text-on-primary-container'
              : 'text-on-surface-variant hover:text-on-surface'"
            @click="activeLang = t.id"
          >{{ t.label }}</button>
        </div>
      </div>

      <!-- Step 1 -->
      <div class="mb-space-lg rounded bg-surface-container-low p-space-md lg:p-space-lg">
        <div class="mb-space-sm flex items-center justify-between">
          <div class="flex items-center gap-space-sm">
            <span class="font-code-inline text-code-inline flex h-6 w-6 items-center justify-center rounded bg-primary-container font-bold text-on-primary-container">1</span>
            <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ snippet.step1Title }}</h3>
          </div>
          <span class="font-label-caps text-label-caps text-text-muted">{{ snippet.step1Badge }}</span>
        </div>
        <p class="font-body-md text-body-md mb-space-sm text-on-surface-variant">
          {{ snippet.step1Desc }}
        </p>
        <div class="overflow-hidden rounded bg-code-surface shadow-sm">
          <div class="font-code-inline text-body-sm flex items-center justify-between bg-surface-container-lowest px-space-md py-2 text-text-muted">
            <span class="flex items-center gap-2">
              <span class="font-code-inline text-[16px] text-rust-light">▌_</span>
              <span>{{ snippet.installLabel }}</span>
            </span>
            <button
              class="flex cursor-pointer items-center gap-1.5 rounded px-2 py-0.5 transition-colors hover:bg-surface-container-high hover:text-on-surface"
              :class="copiedKey === 'install' ? 'text-amber-spark' : ''"
              @click="copySnippet('install')"
            >
              <span class="font-label-caps text-label-caps">{{ copiedKey === 'install' ? l('Copied!', 'Copié !') : l('Copy', 'Copier') }}</span>
            </button>
          </div>
          <div class="font-code-inline text-code-inline overflow-x-auto p-space-md text-text-primary">
            <span class="text-steel-accent">$</span> <span class="font-medium text-amber-spark">{{ snippet.installCmd }}</span>
          </div>
        </div>
      </div>

      <!-- Step 2 -->
      <div class="mb-space-lg rounded bg-surface-container-low p-space-md lg:p-space-lg">
        <div class="mb-space-sm flex items-center justify-between">
          <div class="flex items-center gap-space-sm">
            <span class="font-code-inline text-code-inline flex h-6 w-6 items-center justify-center rounded bg-primary-container font-bold text-on-primary-container">2</span>
            <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Authenticate an End-User', 'Authentifier un utilisateur final') }}</h3>
          </div>
          <span class="font-label-caps text-label-caps flex items-center gap-1 text-amber-spark">
            <span class="h-1.5 w-1.5 animate-ping rounded-full bg-amber-spark" /> Argon2id + JWT
          </span>
        </div>
        <p class="font-body-md text-body-md mb-space-sm text-on-surface-variant">
          {{ l('Pass your project ', 'Transmettez l’') }}<code class="font-code-inline text-amber-spark">api_key</code>{{ l(' (created via ', ' de votre projet (créée via ') }}<code class="font-code-inline text-amber-spark">POST /console/projects</code>{{ l(') to sign up or log in a user and receive a 15-minute JWT + rotating 30-day refresh token.', ') pour inscrire ou connecter un utilisateur et recevoir un JWT de 15 minutes + un refresh token rotatif de 30 jours.') }}
        </p>
        <div class="overflow-hidden rounded bg-code-surface shadow-sm">
          <div class="font-code-inline text-body-sm flex items-center justify-between bg-surface-container-lowest px-space-md py-2 text-text-muted">
            <span class="flex items-center gap-2">
              <span class="h-2.5 w-2.5 rounded-full bg-rust-core" />
              <span>{{ snippet.initFile }}</span>
            </span>
            <button
              class="flex cursor-pointer items-center gap-1.5 rounded px-2 py-0.5 transition-colors hover:bg-surface-container-high hover:text-on-surface"
              :class="copiedKey === 'init' ? 'text-amber-spark' : ''"
              @click="copySnippet('init')"
            >
              <span class="font-label-caps text-label-caps">{{ copiedKey === 'init' ? l('Copied!', 'Copié !') : l('Copy', 'Copier') }}</span>
            </button>
          </div>
          <!-- eslint-disable-next-line vue/no-v-html — highlighted code snippet -->
          <pre class="font-code-inline text-code-inline overflow-x-auto p-space-md leading-relaxed text-text-primary"><code v-html="snippet.initCode" /></pre>
        </div>
      </div>

      <!-- Step 3 -->
      <div class="mb-space-lg rounded bg-surface-container-low p-space-md lg:p-space-lg">
        <div class="mb-space-sm flex items-center justify-between">
          <div class="flex items-center gap-space-sm">
            <span class="font-code-inline text-code-inline flex h-6 w-6 items-center justify-center rounded bg-primary-container font-bold text-on-primary-container">3</span>
            <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Insert and Mutate Documents', 'Insérer et modifier des documents') }}</h3>
          </div>
          <span class="font-label-caps text-label-caps text-text-muted">JSONB + Rules</span>
        </div>
        <p class="font-body-md text-body-md mb-space-sm text-on-surface-variant">
          {{ l('Write JSON documents into any collection. Security rules (', 'Écrivez des documents JSON dans n’importe quelle collection. Les règles de sécurité (') }}<code class="font-code-inline text-amber-spark">owner == auth.uid</code>{{ l(' by default) are evaluated server-side, and every write triggers ', ' par défaut) sont évaluées côté serveur, et chaque écriture déclenche ') }}<code class="font-code-inline text-amber-spark">pg_notify('doc_change')</code>{{ l('.', '.') }}
        </p>
        <div class="overflow-hidden rounded bg-code-surface shadow-sm">
          <div class="font-code-inline text-body-sm flex items-center justify-between bg-surface-container-lowest px-space-md py-2 text-text-muted">
            <span class="flex items-center gap-2">
              <span class="h-2.5 w-2.5 rounded-full bg-steel-accent" />
              <span>{{ snippet.insertFile }}</span>
            </span>
            <button
              class="flex cursor-pointer items-center gap-1.5 rounded px-2 py-0.5 transition-colors hover:bg-surface-container-high hover:text-on-surface"
              :class="copiedKey === 'insert' ? 'text-amber-spark' : ''"
              @click="copySnippet('insert')"
            >
              <span class="font-label-caps text-label-caps">{{ copiedKey === 'insert' ? l('Copied!', 'Copié !') : l('Copy', 'Copier') }}</span>
            </button>
          </div>
          <!-- eslint-disable-next-line vue/no-v-html — highlighted code snippet -->
          <pre class="font-code-inline text-code-inline overflow-x-auto p-space-md leading-relaxed text-text-primary"><code v-html="snippet.insertCode" /></pre>
        </div>
      </div>

      <!-- Step 4 -->
      <div class="mb-space-lg rounded bg-surface-container-low p-space-md lg:p-space-lg">
        <div class="mb-space-sm flex items-center justify-between">
          <div class="flex items-center gap-space-sm">
            <span class="font-code-inline text-code-inline flex h-6 w-6 items-center justify-center rounded bg-primary-container font-bold text-on-primary-container">4</span>
            <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Real-Time Streaming Listener', 'Écoute en streaming temps réel') }}</h3>
          </div>
          <span class="font-label-caps text-label-caps inline-flex items-center gap-1.5 rounded bg-surface-container px-2 py-0.5 text-amber-spark">
            <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-spark" />
            ACTIVE WEBSOCKET
          </span>
        </div>
        <p class="font-body-md text-body-md mb-space-sm text-on-surface-variant">
          {{ l('Open ', 'Ouvrez ') }}<code class="font-code-inline text-amber-spark">/v1/realtime?token=&lt;JWT&gt;</code>{{ l(' and subscribe to any collection or private conversation (', ' et abonnez-vous à n’importe quelle collection ou conversation privée (') }}<code class="font-code-inline text-amber-spark">conv:{id}</code>{{ l('). Changes fan out strictly inside your project.', '). Les changements se propagent strictement à l’intérieur de votre projet.') }}
        </p>
        <div class="overflow-hidden rounded bg-code-surface shadow-sm">
          <div class="font-code-inline text-body-sm flex items-center justify-between bg-surface-container-lowest px-space-md py-2 text-text-muted">
            <span class="flex items-center gap-2">
              <span class="h-2.5 w-2.5 rounded-full bg-rust-light" />
              <span>{{ snippet.subFile }}</span>
            </span>
            <button
              class="flex cursor-pointer items-center gap-1.5 rounded px-2 py-0.5 transition-colors hover:bg-surface-container-high hover:text-on-surface"
              :class="copiedKey === 'sub' ? 'text-amber-spark' : ''"
              @click="copySnippet('sub')"
            >
              <span class="font-label-caps text-label-caps">{{ copiedKey === 'sub' ? l('Copied!', 'Copié !') : l('Copy', 'Copier') }}</span>
            </button>
          </div>
          <!-- eslint-disable-next-line vue/no-v-html — highlighted code snippet -->
          <pre class="font-code-inline text-code-inline overflow-x-auto p-space-md leading-relaxed text-text-primary"><code v-html="snippet.subCode" /></pre>
        </div>
      </div>

      <!-- Native Engine Tip Callout -->
      <div class="relative flex items-start gap-space-md overflow-hidden rounded bg-surface-container-low p-space-md lg:p-space-lg">
        <div class="w-1 shrink-0 self-stretch rounded-full bg-gradient-to-b from-rust-core to-amber-spark" />
        <div class="flex-1">
          <div class="font-label-caps text-label-caps mb-1 flex items-center gap-space-xs text-amber-spark">
            <span class="font-code-inline text-[20px]">⚡</span>
            ZERO COLD STARTS • NATIVE ENGINE
          </div>
          <p class="font-body-md text-body-md leading-relaxed text-on-surface-variant">
            {{ l('Corten runs as a single compiled native binary with a dedicated PostgreSQL ', 'Corten s’exécute comme un unique binaire natif compilé avec une connexion PostgreSQL ') }}<code class="font-code-inline text-amber-spark">LISTEN/NOTIFY</code>{{ l(' connection and automatic reconnect. Explore a complete browser example in ', ' dédiée et une reconnexion automatique. Explorez un exemple complet pour le navigateur dans ') }}<a href="https://github.com/yannick20/corten-backend/tree/main/examples/todo-app" target="_blank" rel="noopener noreferrer" class="text-amber-spark underline underline-offset-4">examples/todo-app</a>{{ l('.', '.') }}
          </p>
        </div>
      </div>
    </section>

    <!-- Architecture & Core Concepts -->
    <section id="engine-architecture" class="mb-space-2xl scroll-mt-24">
      <div class="mb-space-lg">
        <div class="font-label-caps text-label-caps mb-1 uppercase text-amber-spark">{{ l('Structural Guarantees', 'Garanties structurelles') }}</div>
        <h2 class="font-headline-md text-headline-md text-text-primary">{{ l('Engine Architecture', 'Architecture du moteur') }}</h2>
      </div>
      <div class="grid grid-cols-1 gap-space-md md:grid-cols-3">
        <div v-for="c in archCards" :key="c.title" class="flex flex-col justify-between rounded bg-surface-container-low p-space-md transition-colors hover:bg-surface-container">
          <div>
            <div class="font-code-inline mb-space-sm flex h-10 w-10 items-center justify-center rounded bg-primary-container/20 text-[22px]" :class="c.iconClass">
              {{ c.icon }}
            </div>
            <h3 class="font-headline-sm text-headline-sm mb-space-xs text-text-primary">{{ c.title }}</h3>
            <p class="font-body-sm text-body-sm mb-space-md leading-relaxed text-on-surface-variant">{{ c.desc }}</p>
          </div>
          <div class="font-label-caps text-label-caps flex items-center justify-between border-t border-surface-container-high/40 pt-space-sm text-text-muted">
            <span>{{ c.footLeft }}</span>
            <span :class="c.footRightClass">{{ c.footRight }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- Interactive Sandbox / Live Test Console -->
    <section id="live-playground" class="mb-space-2xl scroll-mt-24 overflow-hidden rounded bg-surface-container-low">
      <div class="flex flex-col justify-between gap-space-md border-b border-surface-container-high/40 p-space-md md:flex-row md:items-center lg:p-space-lg">
        <div>
          <div class="font-label-caps text-label-caps mb-1 uppercase text-amber-spark">{{ l('Interactive Diagnostic', 'Diagnostic interactif') }}</div>
          <h2 class="font-headline-md text-headline-md text-text-primary">{{ l('Live Connection Playground', 'Test de connexion en direct') }}</h2>
          <p class="font-body-sm text-body-sm text-on-surface-variant">{{ l('Ping your local corten-server instance (', 'Envoyez un ping à votre instance corten-server locale (') }}<code class="font-code-inline text-amber-spark">http://localhost:8080/healthz</code>{{ l(') directly from the browser.', ') directement depuis le navigateur.') }}</p>
        </div>
        <button
          class="font-label-md text-label-md inline-flex cursor-pointer items-center gap-2 rounded bg-primary-container px-space-md py-2 font-semibold text-on-primary-container transition-all hover:bg-rust-light"
          :disabled="pingState === 'running'"
          @click="runPingTest"
        >
          <span class="font-code-inline text-[18px]" :class="pingState === 'running' ? 'animate-spin' : ''">◍</span>
          <span>{{ pingState === 'running' ? l('Pinging…', 'Test en cours…') : l('Test Connection', 'Tester la connexion') }}</span>
        </button>
      </div>

      <div class="grid grid-cols-1 bg-code-surface lg:grid-cols-12">
        <!-- Parameters -->
        <div class="flex flex-col justify-between border-b border-surface-container-high/40 p-space-md lg:col-span-5 lg:border-b-0 lg:border-r">
          <div class="space-y-space-sm">
            <div class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Connection Parameters', 'Paramètres de connexion') }}</div>
            <div class="font-code-inline space-y-1 rounded bg-surface-container-lowest p-space-xs text-[12px] text-on-surface-variant">
              <div class="flex justify-between">
                <span class="text-text-muted">HEALTHZ:</span>
                <span class="text-text-primary">http://localhost:8080/healthz</span>
              </div>
              <div class="flex justify-between">
                <span class="text-text-muted">REALTIME:</span>
                <span class="text-text-primary">ws://localhost:8080/v1/realtime</span>
              </div>
              <div class="flex justify-between">
                <span class="text-text-muted">CRYPTO:</span>
                <span class="text-secondary">Argon2id · AES-256-GCM</span>
              </div>
              <div class="flex justify-between">
                <span class="text-text-muted">PROTOCOL:</span>
                <span class="text-text-primary">REST JSON + WebSocket</span>
              </div>
            </div>
          </div>
          <div class="mt-space-md grid grid-cols-2 gap-space-xs">
            <div class="rounded bg-surface-container-lowest p-space-xs text-center">
              <div class="font-label-caps text-[10px] text-text-muted">{{ l('ROUND-TRIP', 'ALLER-RETOUR') }}</div>
              <div class="font-headline-sm text-headline-sm font-bold text-amber-spark">{{ metricPing }}</div>
            </div>
            <div class="rounded bg-surface-container-lowest p-space-xs text-center">
              <div class="font-label-caps text-[10px] text-text-muted">{{ l('RESPONSE', 'RÉPONSE') }}</div>
              <div class="font-headline-sm text-headline-sm font-bold text-rust-light">{{ metricStatus }}</div>
            </div>
          </div>
        </div>

        <!-- Console log -->
        <div class="font-code-inline flex min-h-[220px] flex-col justify-between p-space-md text-[12px] lg:col-span-7">
          <div>
            <div class="font-label-caps text-label-caps mb-2 flex items-center justify-between border-b border-surface-container-high/40 pb-2 uppercase text-text-muted">
              <span>DAEMON STREAM LOG</span>
              <span class="font-label-caps flex items-center gap-1.5 text-[10px] text-amber-spark">
                <span class="h-1.5 w-1.5 animate-ping rounded-full bg-amber-spark" />
                LIVE CHECK
              </span>
            </div>
            <div class="max-h-40 space-y-1.5 overflow-y-auto text-on-surface-variant">
              <div v-for="(line, i) in consoleLines" :key="i" class="text-text-muted">
                {{ line.time }} <span :class="line.labelClass">{{ line.label }}</span> {{ line.text }}
              </div>
            </div>
          </div>
          <div class="flex items-center justify-between pt-2 text-[11px] text-text-muted">
            <span>{{ l('Status:', 'Statut :') }} <span :class="connStatusClass">{{ connStatus }}</span></span>
            <span class="text-steel-accent">corten-server • v1</span>
          </div>
        </div>
      </div>
    </section>

    <!-- Next Steps Navigation & Feedback -->
    <section id="next-steps" class="mb-space-xl scroll-mt-24">
      <div class="mb-space-lg grid grid-cols-1 gap-space-md md:grid-cols-2">
        <NuxtLink to="/docs/auth" class="group flex flex-col justify-between rounded bg-surface-container-low p-space-md transition-all hover:bg-surface-container">
          <div>
            <div class="font-label-caps text-label-caps mb-1 uppercase text-text-muted">{{ l('Core Security', 'Sécurité fondamentale') }}</div>
            <h4 class="font-headline-sm text-headline-sm mb-space-xs flex items-center gap-1 text-text-primary transition-colors group-hover:text-amber-spark">
              {{ l('Authentication & Security Rules', 'Authentification et règles de sécurité') }}
              <span class="transition-transform group-hover:translate-x-1">→</span>
            </h4>
            <p class="font-body-sm text-body-sm text-on-surface-variant">
              {{ l('Configure Argon2id email/password, rotating refresh tokens, Google/Apple/GitHub OAuth, and declarative collection security rules.', 'Configurez Argon2id e-mail/mot de passe, les refresh tokens rotatifs, l’OAuth Google/Apple/GitHub et les règles de sécurité déclaratives des collections.') }}
            </p>
          </div>
          <div class="font-label-caps text-label-caps mt-space-md font-semibold text-amber-spark">EXPLORE AUTH GUIDE →</div>
        </NuxtLink>
        <NuxtLink to="/docs/editions" class="group flex flex-col justify-between rounded bg-surface-container-low p-space-md transition-all hover:bg-surface-container">
          <div>
            <div class="font-label-caps text-label-caps mb-1 uppercase text-text-muted">{{ l('Infrastructure', 'Infrastructure') }}</div>
            <h4 class="font-headline-sm text-headline-sm mb-space-xs flex items-center gap-1 text-text-primary transition-colors group-hover:text-amber-spark">
              {{ l('Self-Hosting & Editions', 'Auto-hébergement et éditions') }}
              <span class="transition-transform group-hover:translate-x-1">→</span>
            </h4>
            <p class="font-body-sm text-body-sm text-on-surface-variant">
              {{ l('Deploy the standalone Community edition with Docker Compose, or compare Community vs Cloud/Enterprise features.', 'Déployez l’édition Community autonome avec Docker Compose, ou comparez les fonctionnalités Community vs Cloud/Enterprise.') }}
            </p>
          </div>
          <div class="font-label-caps text-label-caps mt-space-md font-semibold text-rust-light">VIEW DEPLOY RECIPES →</div>
        </NuxtLink>
      </div>

      <!-- Feedback & Community Audit Block -->
      <div class="flex flex-col items-center justify-between gap-space-md rounded bg-surface-container-low p-space-md sm:flex-row">
        <div class="flex items-center gap-space-sm">
          <span class="font-code-inline text-[22px] text-text-muted">?</span>
          <div>
            <span class="font-body-md text-body-md font-medium text-text-primary">{{ l('Was this guide helpful?', 'Ce guide vous a-t-il été utile ?') }}</span>
            <p class="font-body-sm text-body-sm text-text-muted">{{ l('Help us hone Corten documentation for the community.', 'Aidez-nous à affiner la documentation Corten pour la communauté.') }}</p>
          </div>
        </div>
        <div v-if="feedbackGiven" class="font-label-md text-label-md flex items-center gap-1.5 text-amber-spark">
          <span>✓</span> {{ l('Thank you for your feedback!', 'Merci pour votre retour !') }}
        </div>
        <div v-else class="flex items-center gap-space-xs">
          <button class="font-label-md text-label-md flex cursor-pointer items-center gap-1.5 rounded bg-surface-container px-3 py-1.5 text-on-surface transition-colors hover:bg-surface-container-high" @click="feedbackGiven = true">
            <span class="text-amber-spark">👍</span> {{ l('Yes', 'Oui') }}
          </button>
          <button class="font-label-md text-label-md flex cursor-pointer items-center gap-1.5 rounded bg-surface-container px-3 py-1.5 text-on-surface transition-colors hover:bg-surface-container-high" @click="feedbackGiven = true">
            <span class="text-text-muted">👎</span> {{ l('No', 'Non') }}
          </button>
          <a href="https://github.com/yannick20/corten-site/blob/main/app/pages/docs/index.vue" target="_blank" rel="noopener noreferrer" class="font-label-md text-label-md ml-space-sm flex items-center gap-1 text-rust-light transition-colors hover:text-amber-spark">
            <span class="font-code-inline text-[16px]">✎</span> {{ l('Edit page on GitHub', 'Modifier cette page sur GitHub') }}
          </a>
        </div>
      </div>
    </section>
  </DocsShell>
</template>
