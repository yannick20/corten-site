<script setup lang="ts">
import { init } from '@corten/sdk'

useHead({ title: 'Docs — Getting Started — Corten' })
definePageMeta({ layout: 'docs' })

const toc = [
  { label: 'Overview', anchor: '#overview' },
  { label: 'Quickstart Walkthrough', anchor: '#quickstart-template' },
  { label: 'Engine Architecture', anchor: '#engine-architecture' },
  { label: 'Live Connection Playground', anchor: '#live-playground' },
  { label: 'Next Steps', anchor: '#next-steps' },
]

// Language / Protocol tabs (incluant Flutter / Dart)
const langTabs = [
  { id: 'ts', label: 'TypeScript / Node' },
  { id: 'rust', label: 'Rust / Tokio' },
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
    step1Title: 'Install @corten/sdk',
    step1Desc: 'Install the official zero-dependency TypeScript SDK (ESM + CJS + full types, works in Browser, Node 20+, Bun and Deno).',
    step1Badge: '0 runtime deps',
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
  rust: {
    step1Title: 'Add HTTP & WebSocket Crates',
    step1Desc: 'Connect to Corten from any Rust / Tokio service using standard reqwest and tokio-tungstenite against the /v1 REST and WebSocket endpoints.',
    step1Badge: 'Zero C-bindings',
    installCmd: 'cargo add reqwest tokio-tungstenite serde_json tokio --features tokio/full,reqwest/json',
    installLabel: 'Cargo.toml',
    initFile: 'src/auth.rs',
    initCode: `<span class="text-rust-light">let</span> res: serde_json::Value = reqwest::Client::<span class="text-secondary">new</span>()
    .<span class="text-secondary">post</span>(<span class="text-amber-spark">"http://localhost:8080/v1/auth/login"</span>)
    .<span class="text-secondary">bearer_auth</span>(std::env::<span class="text-secondary">var</span>(<span class="text-amber-spark">"CORTEN_API_KEY"</span>)?)
    .<span class="text-secondary">json</span>(&amp;serde_json::<span class="text-secondary">json!</span>({
        <span class="text-amber-spark">"email"</span>: <span class="text-amber-spark">"user@example.com"</span>,
        <span class="text-amber-spark">"password"</span>: <span class="text-amber-spark">"UserPass123!"</span>
    }))
    .<span class="text-secondary">send</span>().<span class="text-rust-light">await</span>?.<span class="text-secondary">json</span>().<span class="text-rust-light">await</span>?;
<span class="text-rust-light">let</span> jwt = res[<span class="text-amber-spark">"data"</span>][<span class="text-amber-spark">"access_token"</span>].<span class="text-secondary">as_str</span>().<span class="text-secondary">unwrap</span>();`,
    insertFile: 'src/docs.rs',
    insertCode: `<span class="text-rust-light">let</span> doc: serde_json::Value = client
    .<span class="text-secondary">post</span>(<span class="text-amber-spark">"http://localhost:8080/v1/docs"</span>)
    .<span class="text-secondary">bearer_auth</span>(jwt)
    .<span class="text-secondary">json</span>(&amp;serde_json::<span class="text-secondary">json!</span>({
        <span class="text-amber-spark">"collection"</span>: <span class="text-amber-spark">"todos"</span>,
        <span class="text-amber-spark">"data"</span>: { <span class="text-amber-spark">"text"</span>: <span class="text-amber-spark">"Ship V1"</span>, <span class="text-amber-spark">"done"</span>: <span class="text-rust-light">false</span> }
    }))
    .<span class="text-secondary">send</span>().<span class="text-rust-light">await</span>?.<span class="text-secondary">json</span>().<span class="text-rust-light">await</span>?;`,
    subFile: 'src/realtime.rs',
    subCode: `<span class="text-rust-light">let</span> (<span class="text-rust-light">mut</span> ws, _) = tokio_tungstenite::<span class="text-secondary">connect_async</span>(
    <span class="text-secondary">format!</span>(<span class="text-amber-spark">"ws://localhost:8080/v1/realtime?token={jwt}"</span>)
).<span class="text-rust-light">await</span>?;

ws.<span class="text-secondary">send</span>(Message::<span class="text-secondary">Text</span>(
    <span class="text-amber-spark">r#"{"type":"subscribe","collection":"todos"}"#</span>.<span class="text-secondary">into</span>()
)).<span class="text-rust-light">await</span>?;`,
    plain: {
      init: `let res: serde_json::Value = reqwest::Client::new()
    .post("http://localhost:8080/v1/auth/login")
    .bearer_auth(std::env::var("CORTEN_API_KEY")?)
    .json(&serde_json::json!({
        "email": "user@example.com",
        "password": "UserPass123!"
    }))
    .send().await?.json().await?;
let jwt = res["data"]["access_token"].as_str().unwrap();`,
      insert: `let doc: serde_json::Value = client
    .post("http://localhost:8080/v1/docs")
    .bearer_auth(jwt)
    .json(&serde_json::json!({
        "collection": "todos",
        "data": { "text": "Ship V1", "done": false }
    }))
    .send().await?.json().await?;`,
      sub: `let (mut ws, _) = tokio_tungstenite::connect_async(
    format!("ws://localhost:8080/v1/realtime?token={jwt}")
).await?;

ws.send(Message::Text(
    r#"{"type":"subscribe","collection":"todos"}"#.into()
)).await?;`,
    },
  },
  py: {
    step1Title: 'Install Async HTTP & WebSocket Clients',
    step1Desc: 'Talk directly to Corten REST and WebSocket endpoints from Python or FastAPI using httpx and websockets.',
    step1Badge: 'Async native',
    installCmd: 'pip install httpx websockets',
    installLabel: 'bash',
    initFile: 'app/corten.py',
    initCode: `<span class="text-rust-light">import</span> httpx, os

<span class="text-rust-light">async with</span> httpx.<span class="text-secondary">AsyncClient</span>(base_url=<span class="text-amber-spark">"http://localhost:8080"</span>) <span class="text-rust-light">as</span> client:
    r = <span class="text-rust-light">await</span> client.<span class="text-secondary">post</span>(
        <span class="text-amber-spark">"/v1/auth/login"</span>,
        headers={<span class="text-amber-spark">"Authorization"</span>: <span class="text-amber-spark">f"Bearer {os.environ['CORTEN_API_KEY']}"</span>},
        json={<span class="text-amber-spark">"email"</span>: <span class="text-amber-spark">"user@example.com"</span>, <span class="text-amber-spark">"password"</span>: <span class="text-amber-spark">"UserPass123!"</span>},
    )
    jwt = r.<span class="text-secondary">json</span>()[<span class="text-amber-spark">"data"</span>][<span class="text-amber-spark">"access_token"</span>]`,
    insertFile: 'app/routes.py',
    insertCode: `res = <span class="text-rust-light">await</span> client.<span class="text-secondary">post</span>(
    <span class="text-amber-spark">"/v1/docs"</span>,
    headers={<span class="text-amber-spark">"Authorization"</span>: <span class="text-amber-spark">f"Bearer {jwt}"</span>},
    json={<span class="text-amber-spark">"collection"</span>: <span class="text-amber-spark">"todos"</span>, <span class="text-amber-spark">"data"</span>: {<span class="text-amber-spark">"text"</span>: <span class="text-amber-spark">"Hello Corten"</span>, <span class="text-amber-spark">"done"</span>: <span class="text-rust-light">False</span>}},
)`,
    subFile: 'app/listener.py',
    subCode: `<span class="text-rust-light">import</span> json, websockets

<span class="text-rust-light">async with</span> websockets.<span class="text-secondary">connect</span>(<span class="text-amber-spark">f"ws://localhost:8080/v1/realtime?token={jwt}"</span>) <span class="text-rust-light">as</span> ws:
    <span class="text-rust-light">await</span> ws.<span class="text-secondary">send</span>(json.<span class="text-secondary">dumps</span>({<span class="text-amber-spark">"type"</span>: <span class="text-amber-spark">"subscribe"</span>, <span class="text-amber-spark">"collection"</span>: <span class="text-amber-spark">"todos"</span>}))
    <span class="text-rust-light">async for</span> raw <span class="text-rust-light">in</span> ws:
        <span class="text-secondary">print</span>(json.<span class="text-secondary">loads</span>(raw))`,
    plain: {
      init: `import httpx, os

async with httpx.AsyncClient(base_url="http://localhost:8080") as client:
    r = await client.post(
        "/v1/auth/login",
        headers={"Authorization": f"Bearer {os.environ['CORTEN_API_KEY']}"},
        json={"email": "user@example.com", "password": "UserPass123!"},
    )
    jwt = r.json()["data"]["access_token"]`,
      insert: `res = await client.post(
    "/v1/docs",
    headers={"Authorization": f"Bearer {jwt}"},
    json={"collection": "todos", "data": {"text": "Hello Corten", "done": False}},
)`,
      sub: `import json, websockets

async with websockets.connect(f"ws://localhost:8080/v1/realtime?token={jwt}") as ws:
    await ws.send(json.dumps({"type": "subscribe", "collection": "todos"}))
    async for raw in ws:
        print(json.loads(raw))`,
    },
  },
  dart: {
    step1Title: 'Add HTTP & WebSocket Packages',
    step1Desc: 'Connect Flutter / Dart apps directly to Corten /v1 endpoints with standard http and web_socket_channel packages (dedicated SDK planned for V2).',
    step1Badge: 'Flutter & Dart',
    installCmd: 'flutter pub add http web_socket_channel',
    installLabel: 'pubspec.yaml',
    initFile: 'lib/services/corten_auth.dart',
    initCode: `<span class="text-rust-light">import</span> <span class="text-amber-spark">'dart:convert'</span>;
<span class="text-rust-light">import</span> <span class="text-amber-spark">'package:http/http.dart'</span> <span class="text-rust-light">as</span> http;

<span class="text-rust-light">final</span> res = <span class="text-rust-light">await</span> http.<span class="text-secondary">post</span>(
  Uri.<span class="text-secondary">parse</span>(<span class="text-amber-spark">'http://localhost:8080/v1/auth/login'</span>),
  headers: {
    <span class="text-amber-spark">'Authorization'</span>: <span class="text-amber-spark">'Bearer \$apiKey'</span>,
    <span class="text-amber-spark">'Content-Type'</span>: <span class="text-amber-spark">'application/json'</span>,
  },
  body: <span class="text-secondary">jsonEncode</span>({<span class="text-amber-spark">'email'</span>: email, <span class="text-amber-spark">'password'</span>: password, <span class="text-amber-spark">'platform'</span>: <span class="text-amber-spark">'ios'</span>}),
);
<span class="text-rust-light">final</span> jwt = <span class="text-secondary">jsonDecode</span>(res.body)[<span class="text-amber-spark">'data'</span>][<span class="text-amber-spark">'access_token'</span>];`,
    insertFile: 'lib/services/todos.dart',
    insertCode: `<span class="text-rust-light">await</span> http.<span class="text-secondary">post</span>(
  Uri.<span class="text-secondary">parse</span>(<span class="text-amber-spark">'http://localhost:8080/v1/docs'</span>),
  headers: {
    <span class="text-amber-spark">'Authorization'</span>: <span class="text-amber-spark">'Bearer \$jwt'</span>,
    <span class="text-amber-spark">'Content-Type'</span>: <span class="text-amber-spark">'application/json'</span>,
  },
  body: <span class="text-secondary">jsonEncode</span>({
    <span class="text-amber-spark">'collection'</span>: <span class="text-amber-spark">'todos'</span>,
    <span class="text-amber-spark">'data'</span>: {<span class="text-amber-spark">'text'</span>: <span class="text-amber-spark">'Test Flutter'</span>, <span class="text-amber-spark">'done'</span>: <span class="text-rust-light">false</span>},
  }),
);`,
    subFile: 'lib/services/realtime_stream.dart',
    subCode: `<span class="text-rust-light">import</span> <span class="text-amber-spark">'package:web_socket_channel/web_socket_channel.dart'</span>;

<span class="text-rust-light">final</span> channel = WebSocketChannel.<span class="text-secondary">connect</span>(
  Uri.<span class="text-secondary">parse</span>(<span class="text-amber-spark">'ws://localhost:8080/v1/realtime?token=\$jwt'</span>),
);
channel.sink.<span class="text-secondary">add</span>(<span class="text-secondary">jsonEncode</span>({<span class="text-amber-spark">'type'</span>: <span class="text-amber-spark">'subscribe'</span>, <span class="text-amber-spark">'collection'</span>: <span class="text-amber-spark">'todos'</span>}));
channel.stream.<span class="text-secondary">listen</span>((msg) =&gt; <span class="text-secondary">print</span>(<span class="text-secondary">jsonDecode</span>(msg)));`,
    plain: {
      init: `import 'dart:convert';
import 'package:http/http.dart' as http;

final res = await http.post(
  Uri.parse('http://localhost:8080/v1/auth/login'),
  headers: {
    'Authorization': 'Bearer \$apiKey',
    'Content-Type': 'application/json',
  },
  body: jsonEncode({'email': email, 'password': password, 'platform': 'ios'}),
);
final jwt = jsonDecode(res.body)['data']['access_token'];`,
      insert: `await http.post(
  Uri.parse('http://localhost:8080/v1/docs'),
  headers: {
    'Authorization': 'Bearer \$jwt',
    'Content-Type': 'application/json',
  },
  body: jsonEncode({
    'collection': 'todos',
    'data': {'text': 'Test Flutter', 'done': false},
  }),
);`,
      sub: `import 'package:web_socket_channel/web_socket_channel.dart';

final channel = WebSocketChannel.connect(
  Uri.parse('ws://localhost:8080/v1/realtime?token=\$jwt'),
);
channel.sink.add(jsonEncode({'type': 'subscribe', 'collection': 'todos'}));
channel.stream.listen((msg) => print(jsonDecode(msg)));`,
    },
  },
  curl: {
    step1Title: 'Start Corten with Docker Compose',
    step1Desc: 'Launch PostgreSQL 16, MinIO, Redis and corten-server locally, then verify /healthz.',
    step1Badge: 'Zero install',
    installCmd: 'git clone https://github.com/yannick20/corten-backend && cd corten-backend && docker compose up -d && curl http://localhost:8080/healthz',
    installLabel: 'terminal',
    initFile: 'auth-signup.sh',
    initCode: `<span class="text-text-muted"># Sign up an end-user inside your project (api_key in Bearer header)</span>
curl -X POST http://localhost:8080/v1/auth/signup \\
     -H <span class="text-amber-spark">"Authorization: Bearer $CORTEN_API_KEY"</span> \\
     -H <span class="text-amber-spark">"Content-Type: application/json"</span> \\
     -d <span class="text-amber-spark">'{"email":"user@example.com","password":"UserPass123!"}'</span>`,
    insertFile: 'create-doc.sh',
    insertCode: `curl -X POST http://localhost:8080/v1/docs \\
     -H <span class="text-amber-spark">"Authorization: Bearer $USER_JWT"</span> \\
     -H <span class="text-amber-spark">"Content-Type: application/json"</span> \\
     -d <span class="text-amber-spark">'{"collection":"todos","data":{"text":"Ma tâche","done":false}}'</span>`,
    subFile: 'ws-subscribe.sh',
    subCode: `<span class="text-text-muted"># Connect via websocat (or browser WebSocket) and subscribe</span>
websocat <span class="text-amber-spark">"ws://localhost:8080/v1/realtime?token=$USER_JWT"</span>
<span class="text-text-muted"># Send:</span> {"type":"subscribe","collection":"todos"}
<span class="text-text-muted"># Recv:</span> {"type":"subscribed","collection":"todos"}`,
    plain: {
      init: `curl -X POST http://localhost:8080/v1/auth/signup \\
     -H "Authorization: Bearer $CORTEN_API_KEY" \\
     -H "Content-Type: application/json" \\
     -d '{"email":"user@example.com","password":"UserPass123!"}'`,
      insert: `curl -X POST http://localhost:8080/v1/docs \\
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
  { time: '[00:00:01]', label: 'BOOT', labelClass: 'text-secondary', text: 'corten-server listening on http://localhost:8080 (Axum + Tokio)' },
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
    title: 'Memory Safety & Tokio',
    desc: 'Compiled Rust single binary powered by Axum and Tokio async runtime. Zero GC pauses and low idle RAM footprint.',
    footLeft: 'STACK: RUST + AXUM',
    footRight: '0ms GC PAUSE',
    footRightClass: 'text-amber-spark font-semibold',
  },
  {
    icon: '⇄',
    iconClass: 'text-amber-spark',
    title: 'Instant Live Sync',
    desc: 'Bidirectional WebSocket hub fed by PostgreSQL LISTEN/NOTIFY (doc_change), with tenant filtering and private conversation channels.',
    footLeft: 'WIRE: WEBSOCKET JSON',
    footRight: 'LISTEN/NOTIFY',
    footRightClass: 'text-rust-light font-semibold',
  },
  {
    icon: '◔',
    iconClass: 'text-secondary',
    title: 'Multi-Tenant & Quotas',
    desc: 'Strict project_id isolation verified by automated intrusion tests in CI. Redis quotas + auto-reset in cloud; zero quotas in Community.',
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
        <span class="text-text-muted">Overview</span>
        <span class="text-steel-accent">/</span>
        <span class="font-medium text-amber-spark">Getting Started</span>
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
          RUST · AXUM · TOKIO · POSTGRESQL
        </div>
        <h1 class="font-headline-lg text-headline-lg mb-space-sm tracking-tight text-text-primary">
          Getting Started with Corten
        </h1>
        <p class="font-body-lg text-body-lg mb-space-lg leading-relaxed text-on-surface-variant">
          Set up Corten in less than 3 minutes. Launch a single Rust binary backed by PostgreSQL 16 and MinIO — then authenticate users, store JSONB documents, and stream real-time changes over WebSockets.
        </p>

        <!-- Quick Action Metrics Bar -->
        <div class="grid grid-cols-1 gap-space-sm border-t border-surface-container-high/40 pt-space-sm sm:grid-cols-3">
          <div class="flex items-center gap-space-xs rounded bg-surface-container/60 p-space-sm">
            <span class="font-code-inline text-[18px] text-amber-spark">◔</span>
            <div>
              <div class="font-label-caps text-label-caps text-text-muted">SETUP TIME</div>
              <div class="font-body-sm text-body-sm font-semibold text-text-primary">&lt; 3 mins</div>
            </div>
          </div>
          <div class="flex items-center gap-space-xs rounded bg-surface-container/60 p-space-sm">
            <span class="font-code-inline text-[18px] text-rust-light">▦</span>
            <div>
              <div class="font-label-caps text-label-caps text-text-muted">PREREQUISITES</div>
              <div class="font-body-sm text-body-sm font-semibold text-text-primary">Docker / Rust 1.80+</div>
            </div>
          </div>
          <div class="flex items-center gap-space-xs rounded bg-surface-container/60 p-space-sm">
            <span class="font-code-inline text-[18px] text-secondary">▌_</span>
            <div>
              <div class="font-label-caps text-label-caps text-text-muted">OFFICIAL SDK</div>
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
          <div class="font-label-caps text-label-caps mb-1 uppercase text-amber-spark">Implementation Blueprint</div>
          <h2 class="font-headline-md text-headline-md text-text-primary">Quickstart Walkthrough</h2>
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
              <span class="font-label-caps text-label-caps">{{ copiedKey === 'install' ? 'Copied!' : 'Copy' }}</span>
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
            <h3 class="font-headline-sm text-headline-sm text-text-primary">Authenticate an End-User</h3>
          </div>
          <span class="font-label-caps text-label-caps flex items-center gap-1 text-amber-spark">
            <span class="h-1.5 w-1.5 animate-ping rounded-full bg-amber-spark" /> Argon2id + JWT
          </span>
        </div>
        <p class="font-body-md text-body-md mb-space-sm text-on-surface-variant">
          Pass your project <code class="font-code-inline text-amber-spark">api_key</code> (created via <code class="font-code-inline text-amber-spark">POST /console/projects</code>) to sign up or log in a user and receive a 15-minute JWT + rotating 30-day refresh token.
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
              <span class="font-label-caps text-label-caps">{{ copiedKey === 'init' ? 'Copied!' : 'Copy' }}</span>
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
            <h3 class="font-headline-sm text-headline-sm text-text-primary">Insert and Mutate Documents</h3>
          </div>
          <span class="font-label-caps text-label-caps text-text-muted">JSONB + Rules</span>
        </div>
        <p class="font-body-md text-body-md mb-space-sm text-on-surface-variant">
          Write JSON documents into any collection. Security rules (<code class="font-code-inline text-amber-spark">owner == auth.uid</code> by default) are evaluated server-side, and every write triggers <code class="font-code-inline text-amber-spark">pg_notify('doc_change')</code>.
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
              <span class="font-label-caps text-label-caps">{{ copiedKey === 'insert' ? 'Copied!' : 'Copy' }}</span>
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
            <h3 class="font-headline-sm text-headline-sm text-text-primary">Real-Time Streaming Listener</h3>
          </div>
          <span class="font-label-caps text-label-caps inline-flex items-center gap-1.5 rounded bg-surface-container px-2 py-0.5 text-amber-spark">
            <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-spark" />
            ACTIVE WEBSOCKET
          </span>
        </div>
        <p class="font-body-md text-body-md mb-space-sm text-on-surface-variant">
          Open <code class="font-code-inline text-amber-spark">/v1/realtime?token=&lt;JWT&gt;</code> and subscribe to any collection or private conversation (<code class="font-code-inline text-amber-spark">conv:{id}</code>). Changes fan out strictly inside your project.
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
              <span class="font-label-caps text-label-caps">{{ copiedKey === 'sub' ? 'Copied!' : 'Copy' }}</span>
            </button>
          </div>
          <!-- eslint-disable-next-line vue/no-v-html — highlighted code snippet -->
          <pre class="font-code-inline text-code-inline overflow-x-auto p-space-md leading-relaxed text-text-primary"><code v-html="snippet.subCode" /></pre>
        </div>
      </div>

      <!-- Industrial Rust Tip Callout -->
      <div class="relative flex items-start gap-space-md overflow-hidden rounded bg-surface-container-low p-space-md lg:p-space-lg">
        <div class="w-1 shrink-0 self-stretch rounded-full bg-gradient-to-b from-rust-core to-amber-spark" />
        <div class="flex-1">
          <div class="font-label-caps text-label-caps mb-1 flex items-center gap-space-xs text-amber-spark">
            <span class="font-code-inline text-[20px]">⚡</span>
            ZERO COLD STARTS • TOKIO NATIVE
          </div>
          <p class="font-body-md text-body-md leading-relaxed text-on-surface-variant">
            Corten runs as a single compiled Rust binary (<strong class="text-text-primary">Axum + Tokio + sqlx</strong>) with a dedicated PostgreSQL <code class="font-code-inline text-amber-spark">LISTEN/NOTIFY</code> connection and automatic reconnect. Explore a complete browser example in <a href="https://github.com/yannick20/corten-backend/tree/main/examples/todo-app" target="_blank" rel="noopener noreferrer" class="text-amber-spark underline underline-offset-4">examples/todo-app</a>.
          </p>
        </div>
      </div>
    </section>

    <!-- Architecture & Core Concepts -->
    <section id="engine-architecture" class="mb-space-2xl scroll-mt-24">
      <div class="mb-space-lg">
        <div class="font-label-caps text-label-caps mb-1 uppercase text-amber-spark">Structural Guarantees</div>
        <h2 class="font-headline-md text-headline-md text-text-primary">Engine Architecture</h2>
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
          <div class="font-label-caps text-label-caps mb-1 uppercase text-amber-spark">Interactive Diagnostic</div>
          <h2 class="font-headline-md text-headline-md text-text-primary">Live Connection Playground</h2>
          <p class="font-body-sm text-body-sm text-on-surface-variant">Ping your local corten-server instance (<code class="font-code-inline text-amber-spark">http://localhost:8080/healthz</code>) directly from the browser.</p>
        </div>
        <button
          class="font-label-md text-label-md inline-flex cursor-pointer items-center gap-2 rounded bg-primary-container px-space-md py-2 font-semibold text-on-primary-container transition-all hover:bg-rust-light"
          :disabled="pingState === 'running'"
          @click="runPingTest"
        >
          <span class="font-code-inline text-[18px]" :class="pingState === 'running' ? 'animate-spin' : ''">◍</span>
          <span>{{ pingState === 'running' ? 'Pinging…' : 'Test Connection' }}</span>
        </button>
      </div>

      <div class="grid grid-cols-1 bg-code-surface lg:grid-cols-12">
        <!-- Parameters -->
        <div class="flex flex-col justify-between border-b border-surface-container-high/40 p-space-md lg:col-span-5 lg:border-b-0 lg:border-r">
          <div class="space-y-space-sm">
            <div class="font-label-caps text-label-caps uppercase text-text-muted">Connection Parameters</div>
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
              <div class="font-label-caps text-[10px] text-text-muted">ROUND-TRIP</div>
              <div class="font-headline-sm text-headline-sm font-bold text-amber-spark">{{ metricPing }}</div>
            </div>
            <div class="rounded bg-surface-container-lowest p-space-xs text-center">
              <div class="font-label-caps text-[10px] text-text-muted">RESPONSE</div>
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
            <span>Status: <span :class="connStatusClass">{{ connStatus }}</span></span>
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
            <div class="font-label-caps text-label-caps mb-1 uppercase text-text-muted">Core Security</div>
            <h4 class="font-headline-sm text-headline-sm mb-space-xs flex items-center gap-1 text-text-primary transition-colors group-hover:text-amber-spark">
              Authentication &amp; Security Rules
              <span class="transition-transform group-hover:translate-x-1">→</span>
            </h4>
            <p class="font-body-sm text-body-sm text-on-surface-variant">
              Configure Argon2id email/password, rotating refresh tokens, Google/Apple/GitHub OAuth, and declarative collection security rules.
            </p>
          </div>
          <div class="font-label-caps text-label-caps mt-space-md font-semibold text-amber-spark">EXPLORE AUTH GUIDE →</div>
        </NuxtLink>
        <NuxtLink to="/docs/editions" class="group flex flex-col justify-between rounded bg-surface-container-low p-space-md transition-all hover:bg-surface-container">
          <div>
            <div class="font-label-caps text-label-caps mb-1 uppercase text-text-muted">Infrastructure</div>
            <h4 class="font-headline-sm text-headline-sm mb-space-xs flex items-center gap-1 text-text-primary transition-colors group-hover:text-amber-spark">
              Self-Hosting &amp; Editions
              <span class="transition-transform group-hover:translate-x-1">→</span>
            </h4>
            <p class="font-body-sm text-body-sm text-on-surface-variant">
              Deploy the standalone Community edition with Docker Compose, or compare Community vs Cloud/Enterprise features.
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
            <span class="font-body-md text-body-md font-medium text-text-primary">Was this guide helpful?</span>
            <p class="font-body-sm text-body-sm text-text-muted">Help us hone Corten documentation for the community.</p>
          </div>
        </div>
        <div v-if="feedbackGiven" class="font-label-md text-label-md flex items-center gap-1.5 text-amber-spark">
          <span>✓</span> Thank you for your feedback!
        </div>
        <div v-else class="flex items-center gap-space-xs">
          <button class="font-label-md text-label-md flex cursor-pointer items-center gap-1.5 rounded bg-surface-container px-3 py-1.5 text-on-surface transition-colors hover:bg-surface-container-high" @click="feedbackGiven = true">
            <span class="text-amber-spark">👍</span> Yes
          </button>
          <button class="font-label-md text-label-md flex cursor-pointer items-center gap-1.5 rounded bg-surface-container px-3 py-1.5 text-on-surface transition-colors hover:bg-surface-container-high" @click="feedbackGiven = true">
            <span class="text-text-muted">👎</span> No
          </button>
          <a href="https://github.com/yannick20/corten-site/blob/main/app/pages/docs/index.vue" target="_blank" rel="noopener noreferrer" class="font-label-md text-label-md ml-space-sm flex items-center gap-1 text-rust-light transition-colors hover:text-amber-spark">
            <span class="font-code-inline text-[16px]">✎</span> Edit page on GitHub
          </a>
        </div>
      </div>
    </section>
  </DocsShell>
</template>
