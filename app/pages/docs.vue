<script setup lang="ts">
useHead({ title: 'Docs — Getting Started — Corten' })
definePageMeta({ layout: 'docs' })

// Sidebar navigation
const docSections = [
  { label: 'Getting Started', id: 'getting-started', active: true },
  { label: 'Authentication', id: 'authentication', active: false },
  { label: 'Real-Time Database', id: 'real-time-database', active: false },
  { label: 'Presence & Messaging', id: 'presence-messaging', active: false },
  { label: 'Storage & CDN', id: 'storage-cdn', active: false },
  { label: 'Security Rules', id: 'security-rules', active: false },
  { label: 'Rust Engine & Architecture', id: 'rust-engine', active: false },
  { label: 'Self-Hosting & Docker', id: 'self-hosting-docker', active: false },
  { label: 'CLI Reference', id: 'cli-reference', active: false },
  { label: 'SDK Reference', id: 'sdk-reference', active: false },
]

const toc = [
  { label: 'Overview', anchor: '#overview' },
  { label: 'Quickstart Template', anchor: '#quickstart-template' },
  { label: 'Configuring Tokio Runtime', anchor: '#tokio-runtime' },
  { label: 'Zero-Copy Serialization', anchor: '#zero-copy-serialization' },
  { label: 'Next Steps', anchor: '#next-steps' },
]

// Language tabs
const langTabs = [
  { id: 'ts', label: 'TypeScript / Node' },
  { id: 'rust', label: 'Rust / Tokio' },
  { id: 'py', label: 'Python / FastAPI' },
  { id: 'dart', label: 'Flutter / Dart' },
  { id: 'curl', label: 'cURL / WS' },
]
const activeLang = ref('ts')

interface SnippetSet {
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
    installCmd: 'npm install @corten/sdk',
    installLabel: 'bash',
    initFile: 'lib/corten.ts',
    initCode: `<span class="text-rust-light">import</span> { corten } <span class="text-rust-light">from</span> <span class="text-amber-spark">'@corten/sdk'</span>;

<span class="text-rust-light">export const</span> db = corten.<span class="text-secondary">init</span>({
  projectId: <span class="text-amber-spark">'corten-prod-9812'</span>,
  apiKey: process.env.<span class="text-secondary">CORTEN_PUBLIC_KEY</span>,
  region: <span class="text-amber-spark">'tokyo-edge-01'</span>, <span class="text-text-muted">// ultra-low latency Tokio node</span>
  autoReconnect: <span class="text-rust-light">true</span>,
});`,
    insertFile: 'services/metrics.ts',
    insertCode: `<span class="text-text-muted">// Atomic document dispatch with instantaneous local-write ACK</span>
<span class="text-rust-light">const</span> record = <span class="text-rust-light">await</span> db.<span class="text-secondary">collection</span>(<span class="text-amber-spark">'live_telemetry'</span>).<span class="text-secondary">insert</span>({
  sensor_id: <span class="text-amber-spark">'vortex-alpha-4'</span>,
  load_factor: <span class="text-secondary">0.984</span>,
  status: <span class="text-amber-spark">'nominal'</span>,
  timestamp: Date.<span class="text-secondary">now</span>(),
});

console.<span class="text-secondary">log</span>(<span class="text-amber-spark">'Committed with WAL offset:'</span>, record.walSequence);`,
    subFile: 'hooks/useTelemetry.ts',
    subCode: `<span class="text-text-muted">// Subscribe to real-time updates via Tokio-backed binary stream</span>
<span class="text-rust-light">const</span> unsubscribe = db.<span class="text-secondary">collection</span>(<span class="text-amber-spark">'live_metrics'</span>).<span class="text-secondary">onSnapshot</span>((snapshot) => {
  console.<span class="text-secondary">log</span>(<span class="text-amber-spark">'Synchronized snapshot:'</span>, snapshot.docs);
  renderDashboard(snapshot.docs);
}, (error) => {
  console.<span class="text-secondary">error</span>(<span class="text-amber-spark">'Subscription error:'</span>, error);
});`,
    plain: {
      init: `import { corten } from '@corten/sdk';

export const db = corten.init({
  projectId: 'corten-prod-9812',
  apiKey: process.env.CORTEN_PUBLIC_KEY,
  region: 'tokyo-edge-01',
  autoReconnect: true,
});`,
      insert: `const record = await db.collection('live_telemetry').insert({
  sensor_id: 'vortex-alpha-4',
  load_factor: 0.984,
  status: 'nominal',
  timestamp: Date.now(),
});

console.log('Committed with WAL offset:', record.walSequence);`,
      sub: `const unsubscribe = db.collection('live_metrics').onSnapshot((snapshot) => {
  console.log('Synchronized snapshot:', snapshot.docs);
  renderDashboard(snapshot.docs);
}, (error) => {
  console.error('Subscription error:', error);
});`,
    },
  },
  rust: {
    installCmd: 'cargo add corten-client tokio --features full',
    installLabel: 'Cargo.toml',
    initFile: 'src/main.rs',
    initCode: `<span class="text-rust-light">use</span> corten_client::{CortenClient, Config};

<span class="text-secondary">#[tokio::main]</span>
<span class="text-rust-light">async fn</span> <span class="text-secondary">main</span>() -> Result&lt;, Box&lt;<span class="text-rust-light">dyn</span> std::error::Error&gt;&gt; {
    <span class="text-rust-light">let</span> db = CortenClient::<span class="text-secondary">connect</span>(Config {
        project_id: <span class="text-amber-spark">"corten-prod-9812"</span>.into(),
        api_key: std::env::<span class="text-secondary">var</span>(<span class="text-amber-spark">"CORTEN_SECRET_KEY"</span>)?,
        region: <span class="text-amber-spark">"tokyo-edge-01"</span>.into(),
    }).<span class="text-rust-light">await</span>?;
    Ok(())
}`,
    insertFile: 'src/worker.rs',
    insertCode: `<span class="text-rust-light">let</span> ack = db.<span class="text-secondary">collection</span>(<span class="text-amber-spark">"live_telemetry"</span>)
    .<span class="text-secondary">insert_typed</span>(&amp;TelemetryRecord {
        sensor_id: <span class="text-amber-spark">"vortex-alpha-4"</span>.into(),
        load_factor: <span class="text-secondary">0.984</span>,
        status: Status::Nominal,
    }).<span class="text-rust-light">await</span>?;

println!(<span class="text-amber-spark">"Committed sequence: {}"</span>, ack.wal_sequence);`,
    subFile: 'src/stream.rs',
    subCode: `<span class="text-rust-light">let mut</span> rx = db.<span class="text-secondary">subscribe</span>(<span class="text-amber-spark">"live_metrics"</span>).<span class="text-rust-light">await</span>?;

<span class="text-rust-light">while let</span> Some(event) = rx.<span class="text-secondary">recv</span>().<span class="text-rust-light">await</span> {
    println!(<span class="text-amber-spark">"Delta frame received: {:?}"</span>, event.delta);
}`,
    plain: {
      init: `use corten_client::{CortenClient, Config};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let db = CortenClient::connect(Config {
        project_id: "corten-prod-9812".into(),
        api_key: std::env::var("CORTEN_SECRET_KEY")?,
        region: "tokyo-edge-01".into(),
    }).await?;
    Ok(())
}`,
      insert: `let ack = db.collection("live_telemetry")
    .insert_typed(&TelemetryRecord {
        sensor_id: "vortex-alpha-4".into(),
        load_factor: 0.984,
        status: Status::Nominal,
    }).await?;

println!("Committed sequence: {}", ack.wal_sequence);`,
      sub: `let mut rx = db.subscribe("live_metrics").await?;

while let Some(event) = rx.recv().await {
    println!("Delta frame received: {:?}", event.delta);
}`,
    },
  },
  py: {
    installCmd: 'pip install corten-py httpx',
    installLabel: 'bash',
    initFile: 'app/corten.py',
    initCode: `<span class="text-rust-light">from</span> corten <span class="text-rust-light">import</span> AsyncCortenClient
<span class="text-rust-light">import</span> os

db = AsyncCortenClient(
    project_id=<span class="text-amber-spark">"corten-prod-9812"</span>,
    api_key=os.environ[<span class="text-amber-spark">"CORTEN_KEY"</span>],
    region=<span class="text-amber-spark">"tokyo-edge-01"</span>
)`,
    insertFile: 'app/routes.py',
    insertCode: `<span class="text-rust-light">await</span> db.collection(<span class="text-amber-spark">"live_telemetry"</span>).insert({
    <span class="text-amber-spark">"sensor_id"</span>: <span class="text-amber-spark">"vortex-alpha-4"</span>,
    <span class="text-amber-spark">"load_factor"</span>: <span class="text-secondary">0.984</span>,
    <span class="text-amber-spark">"status"</span>: <span class="text-amber-spark">"nominal"</span>
})`,
    subFile: 'app/listener.py',
    subCode: `<span class="text-rust-light">async for</span> delta <span class="text-rust-light">in</span> db.collection(<span class="text-amber-spark">"live_metrics"</span>).watch():
    print(<span class="text-amber-spark">f"Stream delta: {delta}"</span>)
    await websocket.send_json(delta)`,
    plain: {
      init: `from corten import AsyncCortenClient
import os

db = AsyncCortenClient(
    project_id="corten-prod-9812",
    api_key=os.environ["CORTEN_KEY"],
    region="tokyo-edge-01"
)`,
      insert: `await db.collection("live_telemetry").insert({
    "sensor_id": "vortex-alpha-4",
    "load_factor": 0.984,
    "status": "nominal"
})`,
      sub: `async for delta in db.collection("live_metrics").watch():
    print(f"Stream delta: {delta}")
    await websocket.send_json(delta)`,
    },
  },
  curl: {
    installCmd: 'curl -fsSL https://get.corten.io/cli.sh | sh',
    installLabel: 'terminal',
    initFile: 'ws-handshake.sh',
    initCode: `<span class="text-text-muted"># Upgrade HTTP to zero-copy WebSocket channel</span>
curl --include \\
     --no-buffer \\
     --header <span class="text-amber-spark">"Connection: Upgrade"</span> \\
     --header <span class="text-amber-spark">"Upgrade: websocket"</span> \\
     --header <span class="text-amber-spark">"Authorization: Bearer $CORTEN_API_KEY"</span> \\
     https://tokyo-edge-01.corten.io/v1/stream`,
    insertFile: 'insert-doc.sh',
    insertCode: `curl -X POST https://tokyo-edge-01.corten.io/v1/collections/telemetry/docs \\
     -H <span class="text-amber-spark">"Content-Type: application/json"</span> \\
     -H <span class="text-amber-spark">"Authorization: Bearer $CORTEN_API_KEY"</span> \\
     -d <span class="text-amber-spark">'{"sensor_id":"vortex-alpha-4","load_factor":0.984}'</span>`,
    subFile: 'sse-listen.sh',
    subCode: `<span class="text-text-muted"># Fallback HTTP/2 SSE live stream</span>
curl -N -H <span class="text-amber-spark">"Accept: text/event-stream"</span> \\
     -H <span class="text-amber-spark">"Authorization: Bearer $CORTEN_API_KEY"</span> \\
     https://tokyo-edge-01.corten.io/v1/collections/live_metrics/watch`,
    plain: {
      init: `curl --include \\
     --no-buffer \\
     --header "Connection: Upgrade" \\
     --header "Upgrade: websocket" \\
     --header "Authorization: Bearer $CORTEN_API_KEY" \\
     https://tokyo-edge-01.corten.io/v1/stream`,
      insert: `curl -X POST https://tokyo-edge-01.corten.io/v1/collections/telemetry/docs \\
     -H "Content-Type: application/json" \\
     -H "Authorization: Bearer $CORTEN_API_KEY" \\
     -d '{"sensor_id":"vortex-alpha-4","load_factor":0.984}'`,
      sub: `curl -N -H "Accept: text/event-stream" \\
     -H "Authorization: Bearer $CORTEN_API_KEY" \\
     https://tokyo-edge-01.corten.io/v1/collections/live_metrics/watch`,
    },
  },
  dart: {
    installCmd: 'flutter pub add corten_flutter',
    installLabel: 'pubspec.yaml',
    initFile: 'lib/corten_client.dart',
    initCode: `<span class="text-rust-light">import</span> <span class="text-amber-spark">'package:corten_flutter/corten_flutter.dart'</span>;

<span class="text-rust-light">final</span> db = Corten.<span class="text-secondary">init</span>(
  projectId: <span class="text-amber-spark">'corten-prod-9812'</span>,
  apiKey: <span class="text-rust-light">const</span> String.<span class="text-secondary">fromEnvironment</span>(<span class="text-amber-spark">'CORTEN_PUBLIC_KEY'</span>),
  region: <span class="text-amber-spark">'tokyo-edge-01'</span>, <span class="text-text-muted">// ultra-low latency Tokio node</span>
  autoReconnect: <span class="text-rust-light">true</span>,
);`,
    insertFile: 'lib/services/telemetry.dart',
    insertCode: `<span class="text-text-muted">// Atomic document dispatch with instantaneous local-write ACK</span>
<span class="text-rust-light">final</span> record = <span class="text-rust-light">await</span> db
    .<span class="text-secondary">collection</span>(<span class="text-amber-spark">'live_telemetry'</span>)
    .<span class="text-secondary">insert</span>({
  <span class="text-amber-spark">'sensor_id'</span>: <span class="text-amber-spark">'vortex-alpha-4'</span>,
  <span class="text-amber-spark">'load_factor'</span>: <span class="text-secondary">0.984</span>,
  <span class="text-amber-spark">'status'</span>: <span class="text-amber-spark">'nominal'</span>,
  <span class="text-amber-spark">'timestamp'</span>: DateTime.<span class="text-secondary">now</span>().millisecondsSinceEpoch,
});

print(<span class="text-amber-spark">'Committed with WAL offset: \${record.walSequence}'</span>);`,
    subFile: 'lib/hooks/telemetry_stream.dart',
    subCode: `<span class="text-text-muted">// Subscribe to real-time updates via Tokio-backed binary stream</span>
<span class="text-rust-light">final</span> unsubscribe = db
    .<span class="text-secondary">collection</span>(<span class="text-amber-spark">'live_metrics'</span>)
    .<span class="text-secondary">onSnapshot</span>((snapshot) {
  print(<span class="text-amber-spark">'Synchronized snapshot: \${snapshot.docs}'</span>);
  renderDashboard(snapshot.docs);
}, onError: (error) {
  print(<span class="text-amber-spark">'Subscription error: \$error'</span>);
});`,
    plain: {
      init: `import 'package:corten_flutter/corten_flutter.dart';

final db = Corten.init(
  projectId: 'corten-prod-9812',
  apiKey: const String.fromEnvironment('CORTEN_PUBLIC_KEY'),
  region: 'tokyo-edge-01',
  autoReconnect: true,
);`,
      insert: `final record = await db
    .collection('live_telemetry')
    .insert({
  'sensor_id': 'vortex-alpha-4',
  'load_factor': 0.984,
  'status': 'nominal',
  'timestamp': DateTime.now().millisecondsSinceEpoch,
});

print('Committed with WAL offset: \${record.walSequence}');`,
      sub: `final unsubscribe = db
    .collection('live_metrics')
    .onSnapshot((snapshot) {
  print('Synchronized snapshot: \${snapshot.docs}');
  renderDashboard(snapshot.docs);
}, onError: (error) {
  print('Subscription error: \$error');
});`,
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

// Live connection playground
const pingState = ref<'idle' | 'running' | 'online'>('idle')
const metricPing = ref('0.8 ms')
const metricHandshake = ref('4.2 ms')
const connStatus = ref('READY')
const connStatusClass = ref('text-secondary font-semibold')

const consoleLines = ref<{ time: string; label: string; labelClass: string; text: string }[]>([
  { time: '[00:00:01]', label: 'INIT', labelClass: 'text-secondary', text: 'Resolving Anycast route via DNS-over-HTTPS...' },
  { time: '[00:00:01]', label: 'NODE', labelClass: 'text-rust-light', text: 'Connected to tokyo-rust-01 (103.21.244.11)' },
  { time: '[00:00:02]', label: 'AUTH', labelClass: 'text-amber-spark', text: 'Session key verified. Read/Write channel established.' },
  { time: '[00:00:02]', label: 'WAL_SYNC', labelClass: 'text-text-primary', text: 'Synchronized at sequence #491,894,201. Ready.' },
])

function runPingTest() {
  pingState.value = 'running'
  connStatus.value = 'STREAMING...'
  connStatusClass.value = 'text-amber-spark font-semibold'

  const now = new Date().toTimeString().split(' ')[0]
  setTimeout(() => {
    consoleLines.value.push({
      time: `[${now}]`,
      label: 'FRAME_OUT',
      labelClass: 'text-amber-spark',
      text: 'PING payload (0x89) opcode dispatched',
    })
    setTimeout(() => {
      consoleLines.value.push({
        time: `[${now}]`,
        label: 'FRAME_IN',
        labelClass: 'text-secondary',
        text: 'PONG frame received from tokyo-rust-01 (CRC32: valid)',
      })
      metricPing.value = `${(0.6 + Math.random() * 0.4).toFixed(1)} ms`
      metricHandshake.value = `${(3.8 + Math.random() * 0.8).toFixed(1)} ms`
      pingState.value = 'idle'
      connStatus.value = 'ONLINE'
      connStatusClass.value = 'text-secondary font-semibold'
    }, 400)
  }, 250)
}

// Feedback
const feedbackGiven = ref(false)

// Architecture cards
const archCards = [
  {
    icon: '▦',
    iconClass: 'text-rust-light',
    title: 'Memory Safety & Tokio',
    desc: 'Built without Garbage Collection pauses. Predictable sub-millisecond P99 latencies under million-socket broadcast stress.',
    footLeft: 'ALLOCATOR: JEMALLOC',
    footRight: '0ms PAUSE',
    footRightClass: 'text-amber-spark font-semibold',
  },
  {
    icon: '⇄',
    iconClass: 'text-amber-spark',
    title: 'Instant Live Sync',
    desc: 'Bi-directional binary WebSocket protocol running on zero-copy ring buffers, seamlessly falling back to HTTP/2 SSE when restrictive corporate firewalls occur.',
    footLeft: 'WIRE: BINCODE / JSON',
    footRight: '120K MSG/SEC',
    footRightClass: 'text-rust-light font-semibold',
  },
  {
    icon: '◔',
    iconClass: 'text-secondary',
    title: 'Quota & Auto-Reset',
    desc: 'Developer sandbox tier includes 50,000 live operations per day. Limits reset automatically at 00:00 UTC without service interruption or database lockups.',
    footLeft: 'RESET: 00:00 UTC',
    footRight: 'TIER: FREE OSS',
    footRightClass: 'text-text-primary font-semibold',
  },
]
</script>

<template>
  <div class="flex w-full">
    <!-- Docs sidebar -->
    <aside class="fixed bottom-0 left-0 top-16 z-30 w-72 overflow-y-auto bg-surface-container-lowest p-space-md shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
      <div class="mb-space-sm flex items-center justify-between px-space-sm py-space-xs">
        <span class="font-label-caps text-label-caps uppercase text-text-muted">Engine &amp; Architecture</span>
        <span class="h-2 w-2 animate-pulse rounded-full bg-amber-spark" />
      </div>
      <nav class="flex flex-col gap-space-xs">
        <a
          v-for="s in docSections"
          :key="s.id"
          href="#"
          class="flex items-center justify-between rounded px-space-sm py-2 font-label-md text-label-md transition-colors"
          :class="s.active
            ? 'bg-primary-container text-on-primary-container'
            : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'"
        >
          <span>{{ s.label }}</span>
          <span v-if="s.active" class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
        </a>
      </nav>
      <div class="mt-space-lg rounded bg-surface-container-low p-space-sm">
        <div class="mb-space-xs flex items-center gap-space-xs">
          <span class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
          <span class="font-label-caps text-label-caps uppercase text-on-surface-variant">WebSocket Daemon</span>
        </div>
        <div class="font-code-inline text-code-inline text-text-muted">rustc 1.78-nightly</div>
      </div>
    </aside>

    <!-- Main content -->
    <main class="min-w-0 flex-1 pl-72">
      <div class="flex w-full">
        <div class="flex w-full flex-col px-space-lg pb-space-3xl pt-space-lg lg:px-space-xl">
          <!-- Breadcrumb -->
          <div class="mb-space-lg flex flex-wrap items-center justify-between gap-space-sm border-b border-surface-container-high/60 pb-space-md">
            <nav class="font-body-sm text-body-sm flex items-center gap-space-xs text-text-muted">
              <a class="flex items-center gap-1 transition-colors hover:text-on-surface" href="#">
                <span class="font-code-inline text-[15px]">▤</span> Docs
              </a>
              <span class="text-steel-accent">/</span>
              <span class="text-text-muted">Overview</span>
              <span class="text-steel-accent">/</span>
              <span class="font-medium text-amber-spark">Getting Started</span>
            </nav>
            <div class="flex items-center gap-space-xs">
              <span class="font-label-caps text-label-caps inline-flex items-center gap-1.5 rounded bg-surface-container-high px-2.5 py-1 text-on-surface-variant">
                <span class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
                SDK v1.0.4 • Rust Engine v1.37
              </span>
              <span class="font-code-inline hidden rounded bg-surface-container-low px-2 py-1 text-[11px] text-text-muted sm:inline-flex">
                rev: 9ef4b1a
              </span>
            </div>
          </div>

          <!-- Hero -->
          <div id="overview" class="relative mb-space-2xl scroll-mt-24 overflow-hidden rounded bg-surface-container-low p-space-lg lg:p-space-xl">
            <div class="pointer-events-none absolute -right-16 -top-16 h-80 w-80 rounded-full bg-rust-core/10 blur-3xl" />
            <div class="relative z-10 max-w-3xl">
              <div class="font-label-caps text-label-caps mb-space-sm inline-flex items-center gap-2 rounded bg-primary-container/20 px-2.5 py-1 text-rust-light">
                <span class="font-code-inline text-[14px]">⚡</span>
                HIGH-CONCURRENCY RUNTIME
              </div>
              <h1 class="font-headline-lg text-headline-lg mb-space-sm tracking-tight text-text-primary">
                Getting Started with Corten
              </h1>
              <p class="font-body-lg text-body-lg mb-space-lg leading-relaxed text-on-surface-variant">
                Set up Corten in less than 3 minutes. Connect your frontend or backend application to Corten's memory-safe, low-latency Rust infrastructure with zero manual server configuration.
              </p>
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
                    <div class="font-body-sm text-body-sm font-semibold text-text-primary">Node 18+ / Rust 1.75+</div>
                  </div>
                </div>
                <div class="flex items-center gap-space-xs rounded bg-surface-container/60 p-space-sm">
                  <span class="font-code-inline text-[18px] text-secondary">▌_</span>
                  <div>
                    <div class="font-label-caps text-label-caps text-text-muted">DEFAULT CRATE</div>
                    <div class="font-body-sm text-body-sm font-semibold text-text-primary">@corten/sdk</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Quickstart -->
          <section id="quickstart-template" class="mb-space-2xl scroll-mt-24">
            <div class="mb-space-md flex flex-col justify-between gap-space-sm sm:flex-row sm:items-end">
              <div>
                <div class="font-label-caps text-label-caps mb-1 uppercase text-amber-spark">Implementation Blueprint</div>
                <h2 class="font-headline-md text-headline-md text-text-primary">Quickstart Walkthrough</h2>
              </div>
              <div class="inline-flex rounded bg-surface-container-low p-1 shadow-sm">
                <button
                  v-for="t in langTabs"
                  :key="t.id"
                  class="rounded px-3 py-1.5 font-label-md text-label-md transition-all"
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
                  <h3 class="font-headline-sm text-headline-sm text-text-primary">Install the Client Library</h3>
                </div>
                <span class="font-label-caps text-label-caps text-text-muted">Zero C-bindings</span>
              </div>
              <p class="font-body-md text-body-md mb-space-sm text-on-surface-variant">
                Add the official Corten driver to your project dependencies. It exposes zero-allocation async streams directly mapped to your kernel sockets.
              </p>
              <div class="overflow-hidden rounded bg-code-surface shadow-sm">
                <div class="font-code-inline text-body-sm flex items-center justify-between bg-surface-container-lowest px-space-md py-2 text-text-muted">
                  <span class="flex items-center gap-2">
                    <span class="font-code-inline text-[16px] text-rust-light">▌_</span>
                    <span>{{ snippet.installLabel }}</span>
                  </span>
                  <button
                    class="flex items-center gap-1.5 rounded px-2 py-0.5 transition-colors hover:bg-surface-container-high hover:text-on-surface"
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
                  <h3 class="font-headline-sm text-headline-sm text-text-primary">Initialize Client Instance</h3>
                </div>
                <span class="font-label-caps text-label-caps flex items-center gap-1 text-amber-spark">
                  <span class="h-1.5 w-1.5 animate-ping rounded-full bg-amber-spark" /> Edge-ready
                </span>
              </div>
              <p class="font-body-md text-body-md mb-space-sm text-on-surface-variant">
                Instantiate the connection using your project credentials. The driver resolves edge endpoints via Anycast and establishes an active HTTP/3 or TCP channel.
              </p>
              <div class="overflow-hidden rounded bg-code-surface shadow-sm">
                <div class="font-code-inline text-body-sm flex items-center justify-between bg-surface-container-lowest px-space-md py-2 text-text-muted">
                  <span class="flex items-center gap-2">
                    <span class="h-2.5 w-2.5 rounded-full bg-rust-core" />
                    <span>{{ snippet.initFile }}</span>
                  </span>
                  <button
                    class="flex items-center gap-1.5 rounded px-2 py-0.5 transition-colors hover:bg-surface-container-high hover:text-on-surface"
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
                <span class="font-label-caps text-label-caps text-text-muted">P99 &lt; 1.2ms</span>
              </div>
              <p class="font-body-md text-body-md mb-space-sm text-on-surface-variant">
                Documents are serialized with zero-copy Bincode or JSON schemas and flushed immediately to the local engine WAL before global mesh propagation.
              </p>
              <div class="overflow-hidden rounded bg-code-surface shadow-sm">
                <div class="font-code-inline text-body-sm flex items-center justify-between bg-surface-container-lowest px-space-md py-2 text-text-muted">
                  <span class="flex items-center gap-2">
                    <span class="h-2.5 w-2.5 rounded-full bg-steel-accent" />
                    <span>{{ snippet.insertFile }}</span>
                  </span>
                  <button
                    class="flex items-center gap-1.5 rounded px-2 py-0.5 transition-colors hover:bg-surface-container-high hover:text-on-surface"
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
                Subscribe directly to query sets. State deltas are broadcast via Tokio async broadcast channels over optimized WebSocket frames.
              </p>
              <div class="overflow-hidden rounded bg-code-surface shadow-sm">
                <div class="font-code-inline text-body-sm flex items-center justify-between bg-surface-container-lowest px-space-md py-2 text-text-muted">
                  <span class="flex items-center gap-2">
                    <span class="h-2.5 w-2.5 rounded-full bg-rust-light" />
                    <span>{{ snippet.subFile }}</span>
                  </span>
                  <button
                    class="flex items-center gap-1.5 rounded px-2 py-0.5 transition-colors hover:bg-surface-container-high hover:text-on-surface"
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

            <!-- Rust tip callout -->
            <div class="relative flex items-start gap-space-md overflow-hidden rounded bg-surface-container-low p-space-md lg:p-space-lg">
              <div class="w-1 shrink-0 self-stretch rounded-full bg-gradient-to-b from-rust-core to-amber-spark" />
              <div class="flex-1">
                <div class="font-label-caps text-label-caps mb-1 flex items-center gap-space-xs text-amber-spark">
                  <span class="font-code-inline text-[20px]">⚡</span>
                  ZERO COLD STARTS • TOKIO NATIVE
                </div>
                <p class="font-body-md text-body-md leading-relaxed text-on-surface-variant">
                  Because Corten's Tokio async engine runs natively in compiled Rust without V8 or JVM sandboxing overhead, subscriptions connect in under <strong class="text-text-primary">8ms worldwide</strong> with absolute zero cold-start penalty.
                </p>
              </div>
            </div>
          </section>

          <!-- Architecture -->
          <section id="tokio-runtime" class="mb-space-2xl scroll-mt-24">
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

          <!-- Live playground -->
          <section id="zero-copy-serialization" class="mb-space-2xl scroll-mt-24 overflow-hidden rounded bg-surface-container-low">
            <div class="flex flex-col justify-between gap-space-md border-b border-surface-container-high/40 p-space-md md:flex-row md:items-center lg:p-space-lg">
              <div>
                <div class="font-label-caps text-label-caps mb-1 uppercase text-amber-spark">Interactive Diagnostic</div>
                <h2 class="font-headline-md text-headline-md text-text-primary">Live Connection Playground</h2>
                <p class="font-body-sm text-body-sm text-on-surface-variant">Ping our active Anycast test cluster to evaluate client handshakes in real time.</p>
              </div>
              <button
                class="font-label-md text-label-md inline-flex items-center gap-2 rounded bg-primary-container px-space-md py-2 font-semibold text-on-primary-container transition-all hover:bg-rust-light"
                :disabled="pingState === 'running'"
                @click="runPingTest"
              >
                <span class="font-code-inline text-[18px]" :class="pingState === 'running' ? 'animate-spin' : ''">◍</span>
                <span>{{ pingState === 'running' ? 'Handshaking…' : 'Test Connection' }}</span>
              </button>
            </div>

            <div class="grid grid-cols-1 bg-code-surface lg:grid-cols-12">
              <!-- Parameters -->
              <div class="flex flex-col justify-between border-b border-surface-container-high/40 p-space-md lg:col-span-5 lg:border-b-0 lg:border-r">
                <div class="space-y-space-sm">
                  <div class="font-label-caps text-label-caps uppercase text-text-muted">Connection Parameters</div>
                  <div class="font-code-inline space-y-1 rounded bg-surface-container-lowest p-space-xs text-[12px] text-on-surface-variant">
                    <div class="flex justify-between">
                      <span class="text-text-muted">ENDPOINT:</span>
                      <span class="text-text-primary">wss://sandbox.corten.io/v1</span>
                    </div>
                    <div class="flex justify-between">
                      <span class="text-text-muted">CLUSTER:</span>
                      <span class="text-text-primary">tokyo-edge-rust-01</span>
                    </div>
                    <div class="flex justify-between">
                      <span class="text-text-muted">ENCRYPTION:</span>
                      <span class="text-secondary">TLS 1.3 / ChaCha20</span>
                    </div>
                    <div class="flex justify-between">
                      <span class="text-text-muted">FRAME:</span>
                      <span class="text-text-primary">Binary (Bincode 2.0)</span>
                    </div>
                  </div>
                </div>
                <div class="mt-space-md grid grid-cols-2 gap-space-xs">
                  <div class="rounded bg-surface-container-lowest p-space-xs text-center">
                    <div class="font-label-caps text-[10px] text-text-muted">ROUND-TRIP</div>
                    <div class="font-headline-sm text-headline-sm font-bold text-amber-spark">{{ metricPing }}</div>
                  </div>
                  <div class="rounded bg-surface-container-lowest p-space-xs text-center">
                    <div class="font-label-caps text-[10px] text-text-muted">HANDSHAKE</div>
                    <div class="font-headline-sm text-headline-sm font-bold text-rust-light">{{ metricHandshake }}</div>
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
                      RECV PACKETS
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
                  <span class="text-steel-accent">Kernel: Linux 6.8.9-rust</span>
                </div>
              </div>
            </div>
          </section>

          <!-- Next steps -->
          <section id="next-steps" class="mb-space-xl scroll-mt-24">
            <div class="mb-space-lg grid grid-cols-1 gap-space-md md:grid-cols-2">
              <a href="#" class="group flex flex-col justify-between rounded bg-surface-container-low p-space-md transition-all hover:bg-surface-container">
                <div>
                  <div class="font-label-caps text-label-caps mb-1 uppercase text-text-muted">Core Security</div>
                  <h4 class="font-headline-sm text-headline-sm mb-space-xs flex items-center gap-1 text-text-primary transition-colors group-hover:text-amber-spark">
                    Authentication &amp; Security Rules
                    <span class="transition-transform group-hover:translate-x-1">→</span>
                  </h4>
                  <p class="font-body-sm text-body-sm text-on-surface-variant">
                    Define declarative row-level permissions compiled straight to WebAssembly filters with zero SQL injection vectors.
                  </p>
                </div>
                <div class="font-label-caps text-label-caps mt-space-md font-semibold text-amber-spark">EXPLORE AUTH GUIDE →</div>
              </a>
              <a href="#" class="group flex flex-col justify-between rounded bg-surface-container-low p-space-md transition-all hover:bg-surface-container">
                <div>
                  <div class="font-label-caps text-label-caps mb-1 uppercase text-text-muted">Infrastructure</div>
                  <h4 class="font-headline-sm text-headline-sm mb-space-xs flex items-center gap-1 text-text-primary transition-colors group-hover:text-amber-spark">
                    Self-Hosting with Docker Compose
                    <span class="transition-transform group-hover:translate-x-1">→</span>
                  </h4>
                  <p class="font-body-sm text-body-sm text-on-surface-variant">
                    Deploy the standalone Corten single-binary container on Hetzner, AWS, or Fly.io in one single shell command.
                  </p>
                </div>
                <div class="font-label-caps text-label-caps mt-space-md font-semibold text-rust-light">VIEW DEPLOY RECIPES →</div>
              </a>
            </div>

            <!-- Feedback -->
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
                <button class="font-label-md text-label-md flex items-center gap-1.5 rounded bg-surface-container px-3 py-1.5 text-on-surface transition-colors hover:bg-surface-container-high" @click="feedbackGiven = true">
                  <span class="text-amber-spark">👍</span> Yes
                </button>
                <button class="font-label-md text-label-md flex items-center gap-1.5 rounded bg-surface-container px-3 py-1.5 text-on-surface transition-colors hover:bg-surface-container-high" @click="feedbackGiven = true">
                  <span class="text-text-muted">👎</span> No
                </button>
                <a href="https://github.com/yannick20/corten-dev" target="_blank" rel="noopener noreferrer" class="font-label-md text-label-md ml-space-sm flex items-center gap-1 text-rust-light transition-colors hover:text-amber-spark">
                  <span class="font-code-inline text-[16px]">✎</span> Edit page on GitHub
                </a>
              </div>
            </div>
          </section>
        </div>

        <!-- Right TOC -->
        <aside class="hidden w-64 shrink-0 pr-space-lg xl:block">
          <div class="sticky top-20 pt-20">
            <div class="font-label-caps text-label-caps mb-space-sm uppercase text-text-muted">On this page</div>
            <nav class="flex flex-col gap-space-xs">
              <a v-for="t in toc" :key="t.label" :href="t.anchor" class="font-body-sm text-body-sm py-0.5 text-on-surface-variant transition-colors hover:text-on-surface">{{ t.label }}</a>
            </nav>
            <div class="mt-space-lg pt-space-md">
              <a href="https://github.com/yannick20/corten-dev" target="_blank" rel="noopener noreferrer" class="font-label-md text-label-md flex items-center gap-space-xs text-rust-light transition-colors hover:text-amber-spark">
                <span class="font-code-inline text-[16px]">✎</span>
                <span>Edit page on GitHub</span>
              </a>
            </div>
          </div>
        </aside>
      </div>

      <!-- Docs footer -->
      <footer class="mt-space-3xl w-full bg-surface-container-lowest px-space-lg py-space-lg lg:px-space-xl">
        <div class="flex w-full flex-col items-center justify-between gap-space-md md:flex-row">
          <div class="flex items-center gap-space-sm">
            <span class="font-label-caps text-label-caps text-on-surface-variant">CORTEN INFRASTRUCTURE INC.</span>
            <span class="text-steel-accent">•</span>
            <span class="font-body-sm text-body-sm text-text-muted">Apache 2.0 &amp; MIT Dual Licensed</span>
          </div>
          <div class="font-label-md text-label-md flex items-center gap-space-lg text-on-surface-variant">
            <a href="#" class="transition-colors hover:text-on-surface">Status</a>
            <a href="#" class="transition-colors hover:text-on-surface">Release Notes</a>
            <a href="#" class="transition-colors hover:text-on-surface">Security Policy</a>
            <a href="#" class="transition-colors hover:text-on-surface">Telemetry Notice</a>
          </div>
        </div>
      </footer>
    </main>
  </div>
</template>
