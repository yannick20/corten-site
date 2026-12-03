<script setup lang="ts">
import type { EndpointDoc } from '~/components/EndpointDetailModal.vue'
import { messagingEndpoints } from '~/data/messagingEndpoints'

useHead({ title: 'Docs — Presence & Messaging — Corten' })
definePageMeta({ layout: 'docs' })

const toc = [
  { label: 'Overview', anchor: '#overview' },
  { label: '01 · Conversations & SDKs', anchor: '#primitives-section' },
  { label: '02 · Architecture', anchor: '#architecture-section' },
  { label: '03 · Live Simulator', anchor: '#playground-section' },
  { label: '04 · API Endpoints', anchor: '#endpoints-section' },
  { label: '05 · Comparison', anchor: '#benchmark-section' },
  { label: '06 · Next Steps', anchor: '#next-steps-section' },
]

// Quick install copy
const quickCopied = ref(false)
async function copyQuickInstall() {
  await navigator.clipboard.writeText('npm install @corten/sdk')
  quickCopied.value = true
  setTimeout(() => (quickCopied.value = false), 1500)
}

// Section 01: Multi-SDK Code Tabs (TS, Python, Flutter, cURL/WS — real SDKs)
type LangTab = 'ts' | 'py' | 'dart' | 'curl'
const activeLang = ref<LangTab>('ts')
const codeCopied = ref(false)

const codeSnippets: Record<LangTab, { label: string; badge: string; code: string }> = {
  ts: {
    label: 'TYPESCRIPT (@corten/sdk)',
    badge: '@corten/sdk',
    code: `import { init } from '@corten/sdk';

const corten = init({ url: 'http://localhost:8080', apiKey: process.env.CORTEN_API_KEY });

// 1. Create a private conversation (>= 2 project users; caller added automatically)
const conv = await corten.messaging.createConversation([bobUserId]);

// 2. Subscribe to private channel conv:{id} for live messages & read receipts
const unsubConv = corten.messaging.subscribeConversation<{ text: string }>(conv.id, {
  onMessage: (msg) => console.log('[message]', msg.sender_id, msg.data.text),
  onReceipt: (r) => console.log('[read]', r.user_id, r.marked, r.read_at),
});

// 3. Track live project-wide presence (multi-tab ref-counted)
const unsubPresence = corten.messaging.onPresence((ev) => {
  console.log('[presence]', ev.user_id, ev.online ? 'online' : 'offline');
});

// 4. Send message, mark read, inspect receipts & presence snapshot
await corten.messaging.sendMessage(conv.id, { text: 'Hello Bob!' });
await corten.messaging.markRead(conv.id);
const receipts = await corten.messaging.listReceipts(conv.id);
const online = await corten.messaging.presence([bobUserId]);`,
  },
  py: {
    label: 'PYTHON (corten-sdk)',
    badge: 'corten-sdk',
    code: `import os
from corten import init

async with init(url="http://localhost:8080", api_key=os.environ["CORTEN_API_KEY"]) as corten:
    # 1. Create or list conversations
    conv = await corten.messaging.create_conversation([bob_user_id])
    await corten.messaging.send_message(conv.id, {"text": "Hello from Python!"})

    # 2. Mark conversation read & query sender receipts
    await corten.messaging.mark_read(conv.id)
    receipts = await corten.messaging.list_receipts(conv.id)

    # 3. REST presence snapshot (cross-project user IDs silently ignored)
    entries = await corten.messaging.presence([bob_user_id])

    # 4. Async generator for live messages on conv:{id}
    async for msg in corten.messaging.conversation_messages(conv.id):
        print(msg.sender_id, msg.data["text"])`,
  },
  dart: {
    label: 'FLUTTER (corten_sdk_flutter)',
    badge: 'corten_sdk_flutter',
    code: `import 'package:corten_sdk_flutter/corten_sdk_flutter.dart';

final corten = Corten.init(
  url: 'http://localhost:8080',
  apiKey: const String.fromEnvironment('CORTEN_API_KEY'),
);

// 1. Create conversation & send message
final conv = await corten.messaging.createConversation([bobUserId]);
await corten.messaging.sendMessage(conv.id, {'text': 'Hello from Flutter!'});

// 2. Live message & receipt streams (StreamBuilder-ready)
corten.messaging.conversationMessages(conv.id).listen((msg) {
  print('New message: \${msg.data['text']}');
});

corten.messaging.conversationReceipts(conv.id).listen((r) {
  print('Read by \${r.userId} at \${r.readAt}');
});

// 3. Mark read & query online presence
await corten.messaging.markRead(conv.id);
final online = await corten.messaging.presence([bobUserId]);`,
  },
  curl: {
    label: 'CURL / RAW WS',
    badge: 'REST + WS',
    code: `# 1. Create a conversation
curl -X POST "$CORTEN_URL/v1/conversations" \\
  -H "Authorization: Bearer $USER_JWT" \\
  -H "Content-Type: application/json" \\
  -d '{"participants":["0193c4d9-7711-7a22-9b33-112233445566"]}'

# 2. Send a message (persisted in Postgres + broadcast on conv:{id})
curl -X POST "$CORTEN_URL/v1/conversations/$CONV_ID/messages" \\
  -H "Authorization: Bearer $USER_JWT" \\
  -H "Content-Type: application/json" \\
  -d '{"data":{"text":"Hello!"}}'

# 3. Mark conversation read (idempotent + broadcasts op="receipt")
curl -X POST "$CORTEN_URL/v1/conversations/$CONV_ID/read" \\
  -H "Authorization: Bearer $USER_JWT"

# 4. Presence snapshot
curl "$CORTEN_URL/v1/presence?user_ids=$ALICE_ID,$BOB_ID" \\
  -H "Authorization: Bearer $USER_JWT"

# 5. Live WebSocket frame (Client -> Server)
{ "type": "subscribe", "collection": "conv:0193c610-aabb-7ccd-8eef-001122334455" }`,
  },
}

async function copyActiveCode() {
  await navigator.clipboard.writeText(codeSnippets[activeLang.value].code)
  codeCopied.value = true
  setTimeout(() => (codeCopied.value = false), 1600)
}

// Section 03: Interactive Presence & Private Conversation Playground (3 / 6 / 3 layout)
interface SimPeer {
  id: string
  name: string
  role: string
  online: boolean
  tabs: number
  top: number
  left: number
  colorClass: string
  badgeClass: string
}

interface SimLog {
  id: number
  time: string
  type: string
  typeClass: string
  message: string
}

const peers = ref<SimPeer[]>([
  { id: 'usr_alice', name: 'Alice', role: 'Participant', online: true, tabs: 2, top: 22, left: 26, colorClass: 'text-amber-spark', badgeClass: 'text-amber-spark bg-surface-container-highest' },
  { id: 'usr_bob', name: 'Bob', role: 'Participant', online: true, tabs: 1, top: 56, left: 62, colorClass: 'text-primary', badgeClass: 'text-primary bg-surface-container-highest' },
  { id: 'usr_claire', name: 'Claire', role: 'Non-Participant', online: true, tabs: 1, top: 68, left: 16, colorClass: 'text-rust-light', badgeClass: 'text-rust-light bg-surface-container-highest' },
])

const selfPos = ref({ x: 48, y: 42, px: 380, py: 210 })
const lastMessage = ref({ sender: 'Alice', text: 'Did you check the PR?', readByBob: true })
const logSeq = ref(4)
const logs = ref<SimLog[]>([
  { id: 4, time: '14:22:04', type: 'EVENT:receipt', typeClass: 'text-amber-spark', message: 'conv:0193c610 -> user=usr_bob marked=1' },
  { id: 3, time: '14:22:02', type: 'EVENT:message', typeClass: 'text-primary', message: 'conv:0193c610 -> "Did you check the PR?" (Claire filtered out)' },
  { id: 2, time: '14:22:01', type: 'PRESENCE', typeClass: 'text-secondary', message: 'usr_bob online=true (tabs: 1)' },
  { id: 1, time: '14:22:00', type: 'SUBSCRIBED', typeClass: 'text-rust-light', message: 'collection=conv:0193c610-aabb' },
])

const onlineCount = computed(() => peers.value.filter(p => p.online).length + 1)

function pushLog(type: string, message: string, typeClass = 'text-text-primary') {
  logSeq.value += 1
  const now = new Date().toTimeString().split(' ')[0] || '14:22:10'
  logs.value.unshift({ id: logSeq.value, time: now, type, typeClass, message })
  if (logs.value.length > 25) logs.value.pop()
}

function onCanvasMove(e: MouseEvent) {
  const target = e.currentTarget as HTMLElement | null
  if (!target) return
  const rect = target.getBoundingClientRect()
  const px = Math.max(0, Math.min(rect.width, e.clientX - rect.left))
  const py = Math.max(0, Math.min(rect.height, e.clientY - rect.top))
  selfPos.value = {
    x: (px / rect.width) * 100,
    y: (py / rect.height) * 100,
    px: Math.round(px),
    py: Math.round(py),
  }
}

const sampleMsgs = [
  'Shipped messaging receipts!',
  'WebSocket conv:{id} verified in CI',
  'Bob just came back online',
  'All 7 messaging routes live',
]

function simSendMessage() {
  const text = sampleMsgs[logSeq.value % sampleMsgs.length]!
  lastMessage.value = { sender: 'You', text, readByBob: false }
  pushLog('EVENT:message', `conv:0193c610 -> "${text}" (delivered to Alice & Bob only)`, 'text-primary')
}

function simMarkRead() {
  lastMessage.value = { ...lastMessage.value, readByBob: true }
  pushLog('EVENT:receipt', 'POST /read -> user=usr_bob marked=1 read_at=now()', 'text-amber-spark')
}

function simOpenTab() {
  const bob = peers.value[1]!
  const wasOffline = !bob.online
  bob.tabs += 1
  bob.online = true
  pushLog(
    'PRESENCE',
    wasOffline
      ? `usr_bob online=true (0 -> 1 tab, broadcast emitted)`
      : `usr_bob opened tab #${bob.tabs} (already online, no duplicate broadcast)`,
    'text-secondary',
  )
}

function simCloseTab() {
  const bob = peers.value[1]!
  if (bob.tabs <= 0) return
  bob.tabs -= 1
  if (bob.tabs === 0) {
    bob.online = false
    pushLog('PRESENCE', 'usr_bob online=false (last tab closed -> offline broadcast)', 'text-error')
  }
  else {
    pushLog('PRESENCE', `usr_bob closed a tab (${bob.tabs} still open -> stays online)`, 'text-text-muted')
  }
}

function resetPlayground() {
  peers.value[0]!.tabs = 2
  peers.value[0]!.online = true
  peers.value[1]!.tabs = 1
  peers.value[1]!.online = true
  peers.value[2]!.tabs = 1
  peers.value[2]!.online = true
  lastMessage.value = { sender: 'Alice', text: 'Did you check the PR?', readByBob: true }
  logs.value = [
    { id: ++logSeq.value, time: new Date().toTimeString().split(' ')[0] || '14:22:00', type: 'RESET', typeClass: 'text-text-muted', message: 'Playground state reset' },
  ]
}

// Section 04: Endpoints table + modal
const selectedEndpoint = ref<EndpointDoc | null>(null)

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
  <DocsShell :raw-body="true" :toc="toc" edit-path="app/pages/docs/messaging.vue">
    <!-- Breadcrumbs -->
    <div id="overview" class="mb-space-lg flex scroll-mt-24 flex-wrap items-center gap-space-xs font-body-sm text-text-muted">
      <NuxtLink to="/docs" class="transition-colors hover:text-on-surface">Docs</NuxtLink>
      <span>/</span>
      <NuxtLink to="/docs/data" class="transition-colors hover:text-on-surface">Engine &amp; Architecture</NuxtLink>
      <span>/</span>
      <span class="font-medium text-primary">Presence &amp; Messaging</span>
    </div>

    <div class="flex w-full flex-col">
      <!-- PAGE HEADER & HIGH-DENSITY METADATA -->
      <section class="relative mb-space-2xl">
        <div class="mb-space-sm flex flex-wrap items-center gap-space-xs">
          <span class="rounded bg-surface-container-high px-space-xs py-0.5 font-label-caps text-label-caps text-amber-spark">CHANNEL: CONV:{ID} PRIVATE</span>
          <span class="rounded bg-surface-container-high px-space-xs py-0.5 font-label-caps text-label-caps text-primary">PRESENCE: MULTI-TAB TRACKING</span>
          <span class="rounded bg-surface-container-high px-space-xs py-0.5 font-label-caps text-label-caps text-text-muted">RECEIPTS: DELIVERED + READ</span>
          <span class="rounded bg-surface-container-high px-space-xs py-0.5 font-label-caps text-label-caps text-rust-light">STORAGE: POSTGRESQL JSONB</span>
        </div>

        <div class="flex flex-col justify-between gap-space-md lg:flex-row lg:items-end">
          <div class="max-w-3xl">
            <h1 class="font-headline-lg text-headline-lg tracking-tight text-text-primary">
              Presence &amp; Private Messaging
            </h1>
            <p class="mt-space-xs font-body-lg text-body-lg text-text-muted">
              Persisted JSONB conversations, participant-scoped WebSocket channels (<code class="font-code-inline text-amber-spark">conv:{id}</code>), idempotent read receipts, and multi-tab online presence — built into both Community and Cloud editions.
            </p>
          </div>
          <div class="flex shrink-0 flex-wrap items-center gap-space-sm">
            <button
              type="button"
              class="flex cursor-pointer items-center gap-space-xs rounded bg-surface-container-high px-space-sm py-2 font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container-highest"
              @click="copyQuickInstall"
            >
              <span class="font-code-inline text-amber-spark">▌_</span>
              <code class="font-code-inline">{{ quickCopied ? 'Copied!' : 'npm install @corten/sdk' }}</code>
            </button>
            <a
              href="#playground-section"
              class="flex items-center gap-space-xs rounded bg-primary-container px-space-md py-2 font-label-md text-label-md text-on-primary-container transition-colors hover:bg-rust-light"
            >
              <span>▶</span>
              <span>Open Live Simulator</span>
            </a>
          </div>
        </div>

        <!-- STAT HIGHLIGHT METRIC PLATES -->
        <div class="mt-space-xl grid grid-cols-1 gap-space-md md:grid-cols-3">
          <div class="flex flex-col justify-between rounded-xl bg-surface-container-low p-space-md shadow-[0_1px_8px_rgba(0,0,0,0.08)]">
            <div class="mb-space-sm flex items-center justify-between text-text-muted">
              <span class="font-label-caps text-label-caps uppercase tracking-wider">PRIVATE CHANNELS</span>
              <span class="font-code-inline text-[18px] text-amber-spark">🛡</span>
            </div>
            <div class="font-display-mobile text-display-mobile font-bold tracking-tight text-text-primary">
              conv:<span class="font-headline-sm text-headline-sm font-normal text-amber-spark">{id}</span>
            </div>
            <p class="mt-space-xs font-body-sm text-body-sm text-text-muted">
              Messages and receipts fan out strictly to conversation participants — non-participants receive 404 on REST and zero frames on WebSocket.
            </p>
            <div class="mt-space-md flex items-center justify-between pt-space-xs font-code-inline text-code-inline text-text-muted">
              <span>Isolation: project_id</span>
              <span class="text-amber-spark">CI intrusion-tested</span>
            </div>
          </div>

          <div class="flex flex-col justify-between rounded-xl bg-surface-container-low p-space-md shadow-[0_1px_8px_rgba(0,0,0,0.08)]">
            <div class="mb-space-sm flex items-center justify-between text-text-muted">
              <span class="font-label-caps text-label-caps uppercase tracking-wider">MULTI-TAB PRESENCE</span>
              <span class="font-code-inline text-[18px] text-rust-light">●</span>
            </div>
            <div class="font-display-mobile text-display-mobile font-bold tracking-tight text-text-primary">
              Ref-Counted
            </div>
            <p class="mt-space-xs font-body-sm text-body-sm text-text-muted">
              Tracked live in hub memory per <code class="font-code-inline text-on-surface">(project_id, user_id)</code>: users go offline only when their last WebSocket tab closes.
            </p>
            <div class="mt-space-md flex items-center justify-between pt-space-xs font-code-inline text-code-inline text-text-muted">
              <span>REST + WS push</span>
              <span class="text-primary">GET /v1/presence</span>
            </div>
          </div>

          <div class="flex flex-col justify-between rounded-xl bg-surface-container-low p-space-md shadow-[0_1px_8px_rgba(0,0,0,0.08)]">
            <div class="mb-space-sm flex items-center justify-between text-text-muted">
              <span class="font-label-caps text-label-caps uppercase tracking-wider">READ RECEIPTS</span>
              <span class="font-code-inline text-[18px] text-primary">✓✓</span>
            </div>
            <div class="font-headline-md text-headline-md font-semibold tracking-tight text-text-primary">
              Idempotent &amp; Live
            </div>
            <p class="mt-space-xs font-body-sm text-body-sm text-text-muted">
              <code class="font-code-inline text-on-surface">POST /read</code> stamps <code class="font-code-inline text-amber-spark">delivered_at</code> &amp; <code class="font-code-inline text-amber-spark">read_at</code> via upsert and emits a real-time <code class="font-code-inline text-amber-spark">receipt</code> event.
            </p>
            <div class="mt-space-md flex items-center justify-between pt-space-xs font-code-inline text-code-inline text-text-muted">
              <span>Table: message_receipts</span>
              <span class="text-amber-spark">Sender-scoped</span>
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 01 // PRIMITIVES -->
      <section id="primitives-section" class="mb-space-3xl scroll-mt-24">
        <div class="mb-space-xs flex items-center gap-space-xs">
          <span class="font-label-caps text-label-caps text-amber-spark">SECTION 01</span>
          <span class="text-steel-accent">/</span>
          <span class="font-label-caps text-label-caps text-text-muted">PRIMITIVES &amp; SDKS</span>
        </div>
        <h2 class="mb-space-xs font-headline-md text-headline-md text-text-primary">
          Conversations, Read Receipts &amp; Presence Channels
        </h2>
        <p class="mb-space-lg max-w-3xl font-body-md text-body-md text-text-muted">
          Create private conversations between project users, stream messages and read receipts over <code class="font-code-inline text-code-inline text-primary">conv:{id}</code>, and query or subscribe to live online presence using any official Corten SDK.
        </p>

        <div class="overflow-hidden rounded-xl bg-code-surface shadow-lg">
          <div class="flex flex-wrap items-center justify-between gap-space-xs bg-surface-container-lowest px-space-md py-space-xs">
            <div class="flex flex-wrap items-center gap-space-xs">
              <div class="mr-space-sm hidden items-center gap-1.5 sm:flex">
                <span class="h-2.5 w-2.5 rounded-full bg-surface-variant" />
                <span class="h-2.5 w-2.5 rounded-full bg-surface-variant" />
                <span class="h-2.5 w-2.5 rounded-full bg-surface-variant" />
              </div>
              <div class="flex flex-wrap items-center gap-1">
                <button
                  v-for="tab in (['ts', 'py', 'dart', 'curl'] as LangTab[])"
                  :key="tab"
                  type="button"
                  class="cursor-pointer rounded px-space-sm py-1 font-label-caps text-label-caps transition-colors"
                  :class="activeLang === tab
                    ? 'bg-primary-container text-on-primary-container'
                    : 'text-text-muted hover:bg-surface-container-high hover:text-on-surface'"
                  @click="activeLang = tab"
                >{{ codeSnippets[tab].label }}</button>
              </div>
            </div>
            <div class="flex items-center gap-space-sm">
              <div class="hidden items-center gap-space-xs sm:flex">
                <span class="h-2 w-2 animate-pulse rounded-full bg-amber-spark" />
                <span class="font-label-caps text-label-caps text-text-muted">{{ codeSnippets[activeLang].badge }}</span>
              </div>
              <button
                type="button"
                class="flex cursor-pointer items-center gap-1 rounded bg-surface-container-low px-space-xs py-1 font-label-md text-label-md text-text-muted transition-colors hover:text-text-primary"
                @click="copyActiveCode"
              >
                <span :class="codeCopied ? 'text-amber-spark' : ''">{{ codeCopied ? 'Copied!' : 'Copy' }}</span>
              </button>
            </div>
          </div>

          <div class="overflow-x-auto p-space-md font-code-inline text-code-inline leading-relaxed text-on-surface">
            <pre class="text-[13px] leading-6"><code>{{ codeSnippets[activeLang].code }}</code></pre>
          </div>
        </div>
      </section>

      <!-- SECTION 02 // ARCHITECTURE -->
      <section id="architecture-section" class="mb-space-3xl scroll-mt-24">
        <div class="mb-space-xs flex items-center gap-space-xs">
          <span class="font-label-caps text-label-caps text-amber-spark">SECTION 02</span>
          <span class="text-steel-accent">/</span>
          <span class="font-label-caps text-label-caps text-text-muted">ROUTING &amp; ISOLATION</span>
        </div>
        <h2 class="mb-space-xs font-headline-md text-headline-md text-text-primary">
          Private Channel Routing, Multi-Tab Presence &amp; Receipts
        </h2>
        <p class="mb-space-lg max-w-3xl font-body-md text-body-md text-text-muted">
          Messaging reuses the same PostgreSQL <code class="font-code-inline text-amber-spark">LISTEN/NOTIFY</code> and WebSocket hub as Real-Time Database, adding participant-level authorization and in-memory connection counting.
        </p>

        <div class="grid grid-cols-1 gap-space-md md:grid-cols-3">
          <div class="flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-[0_1px_8px_rgba(0,0,0,0.08)]">
            <div>
              <div class="mb-space-md flex h-10 w-10 items-center justify-center rounded bg-surface-container-high font-code-inline text-[20px] text-amber-spark">
                ●
              </div>
              <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">Multi-Tab Presence Counting</h3>
              <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
                The hub maintains a reference count per <code class="font-code-inline text-on-surface">(project_id, user_id)</code>. Opening a second tab increments the counter without noise; <code class="font-code-inline text-amber-spark">online: false</code> fires only when the final socket closes.
              </p>
            </div>
            <div class="mt-space-lg pt-space-xs font-code-inline text-code-inline text-amber-spark">
              Transitions: 0 → 1 &amp; 1 → 0 only
            </div>
          </div>

          <div class="flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-[0_1px_8px_rgba(0,0,0,0.08)]">
            <div>
              <div class="mb-space-md flex h-10 w-10 items-center justify-center rounded bg-surface-container-high font-code-inline text-[20px] text-rust-light">
                ⇄
              </div>
              <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">Persisted + Live Fanout</h3>
              <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
                Messages are stored in PostgreSQL (<code class="font-code-inline text-on-surface">messages</code> JSONB with cursor pagination <code class="font-code-inline text-on-surface">before=&lt;ISO&gt;</code>) and published via <code class="font-code-inline text-on-surface">pg_notify('doc_change')</code> with the <code class="font-code-inline text-on-surface">participants</code> array.
              </p>
            </div>
            <div class="mt-space-lg pt-space-xs font-code-inline text-code-inline text-rust-light">
              Cloud: auto push via trigger "conversations"
            </div>
          </div>

          <div class="flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-[0_1px_8px_rgba(0,0,0,0.08)]">
            <div>
              <div class="mb-space-md flex h-10 w-10 items-center justify-center rounded bg-surface-container-high font-code-inline text-[20px] text-primary">
                🛡
              </div>
              <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">404 Privacy &amp; Sender Receipts</h3>
              <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
                Non-participants and cross-project callers always receive <code class="font-code-inline text-on-surface">404</code> (never <code class="font-code-inline text-on-surface">403</code>) so conversation existence is never leaked. <code class="font-code-inline text-on-surface">GET /receipts</code> returns receipts only for messages authored by the caller.
              </p>
            </div>
            <div class="mt-space-lg pt-space-xs font-code-inline text-code-inline text-primary">
              Zero existence leakage
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 03 // INTERACTIVE SIMULATION (3 / 6 / 3 Stitch Layout) -->
      <section id="playground-section" class="mb-space-3xl scroll-mt-24">
        <div class="mb-space-xs flex flex-wrap items-center justify-between gap-space-sm">
          <div class="flex items-center gap-space-xs">
            <span class="font-label-caps text-label-caps text-amber-spark">SECTION 03</span>
            <span class="text-steel-accent">/</span>
            <span class="font-label-caps text-label-caps text-text-muted">INTERACTIVE SIMULATION</span>
          </div>
          <div class="flex items-center gap-space-xs">
            <span class="h-2 w-2 animate-ping rounded-full bg-amber-spark" />
            <span class="font-label-caps text-label-caps text-text-muted">PRESENCE + CONV:{ID} SIMULATOR</span>
          </div>
        </div>
        <h2 class="mb-space-xs font-headline-md text-headline-md text-text-primary">
          Interactive Presence &amp; Private Channel Playground
        </h2>
        <p class="mb-space-lg max-w-3xl font-body-md text-body-md text-text-muted">
          Simulate multi-tab presence transitions, private conversation messages (filtered away from non-participant Claire), and live read receipts.
        </p>

        <div class="overflow-hidden rounded-xl bg-surface-container-low shadow-xl">
          <!-- Top Action Bar -->
          <div class="flex flex-wrap items-center justify-between gap-space-md bg-surface-container p-space-md">
            <div class="flex flex-wrap items-center gap-space-md text-body-sm">
              <div class="flex items-center gap-space-xs">
                <span class="font-label-caps text-label-caps text-text-muted">USER ID:</span>
                <span class="rounded bg-surface-container-high px-space-xs py-0.5 font-code-inline text-code-inline text-primary">usr_alice</span>
              </div>
              <div class="flex items-center gap-space-xs">
                <span class="font-label-caps text-label-caps text-text-muted">CHANNEL:</span>
                <span class="font-code-inline text-code-inline text-amber-spark">conv:0193c610-aabb</span>
              </div>
              <div class="flex items-center gap-space-xs">
                <span class="font-label-caps text-label-caps text-text-muted">PARTICIPANTS:</span>
                <span class="font-code-inline text-code-inline text-text-muted">Alice, Bob</span>
              </div>
            </div>
            <div class="flex items-center gap-space-xs">
              <div class="flex items-center gap-space-xs rounded bg-surface-container-high px-space-sm py-1">
                <span class="h-2 w-2 rounded-full bg-amber-spark" />
                <span class="font-label-caps text-label-caps text-on-surface">{{ onlineCount }} USERS ONLINE</span>
              </div>
            </div>
          </div>

          <!-- 3 / 6 / 3 Main Grid -->
          <div class="grid min-h-[440px] grid-cols-1 lg:grid-cols-12">
            <!-- Left Controls (3 cols) -->
            <div class="flex flex-col justify-between bg-surface-container-lowest p-space-md lg:col-span-3">
              <div class="space-y-space-md">
                <div>
                  <span class="mb-space-xs block font-label-caps text-label-caps uppercase tracking-wider text-text-muted">Simulate Events</span>
                  <p class="mb-space-sm font-body-sm text-body-sm text-text-muted">Trigger real Corten messaging &amp; presence transitions:</p>
                </div>
                <div class="flex flex-col gap-space-xs">
                  <button
                    type="button"
                    class="flex w-full cursor-pointer items-center justify-between rounded bg-surface-container px-space-sm py-2 text-left font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container-high"
                    @click="simSendMessage"
                  >
                    <span>Send Message</span>
                    <span class="font-code-inline text-primary">POST</span>
                  </button>
                  <button
                    type="button"
                    class="flex w-full cursor-pointer items-center justify-between rounded bg-surface-container px-space-sm py-2 text-left font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container-high"
                    @click="simMarkRead"
                  >
                    <span>Bob Marks Read</span>
                    <span class="font-code-inline text-amber-spark">✓✓</span>
                  </button>
                  <button
                    type="button"
                    class="flex w-full cursor-pointer items-center justify-between rounded bg-surface-container px-space-sm py-2 text-left font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container-high"
                    @click="simOpenTab"
                  >
                    <span>Bob Opens Tab</span>
                    <span class="font-code-inline text-secondary">+1</span>
                  </button>
                  <button
                    type="button"
                    class="flex w-full cursor-pointer items-center justify-between rounded bg-surface-container px-space-sm py-2 text-left font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container-high"
                    @click="simCloseTab"
                  >
                    <span>Bob Closes Tab</span>
                    <span class="font-code-inline text-error">-1</span>
                  </button>
                </div>
              </div>

              <div class="pt-space-md">
                <button
                  type="button"
                  class="w-full cursor-pointer rounded bg-surface-container-high py-1.5 font-label-caps text-label-caps uppercase tracking-wider text-text-muted transition-colors hover:bg-surface-container hover:text-text-primary"
                  @click="resetPlayground"
                >Reset Playground</button>
              </div>
            </div>

            <!-- Center Interactive Canvas (6 cols) -->
            <div
              class="relative flex min-h-[360px] cursor-crosshair select-none flex-col justify-between overflow-hidden bg-code-surface p-space-md lg:col-span-6"
              @mousemove="onCanvasMove"
            >
              <div class="pointer-events-none absolute inset-0 bg-[radial-gradient(#4A4A52_1px,transparent_1px)] opacity-25 [background-size:20px_20px]" />

              <div class="relative z-10 flex items-center justify-between text-body-sm text-text-muted">
                <span class="font-code-inline text-code-inline">PROJECT PRESENCE ROOM</span>
                <span class="font-code-inline text-code-inline text-primary">Self: x:{{ selfPos.px }}, y:{{ selfPos.py }}</span>
              </div>

              <!-- Peers & Live Message Bubble -->
              <div class="pointer-events-none relative z-10 my-space-sm h-full flex-1">
                <div
                  v-for="p in peers"
                  :key="p.id"
                  class="absolute transition-all duration-300 ease-out"
                  :style="{ top: `${p.top}%`, left: `${p.left}%` }"
                >
                  <div class="flex items-start gap-1">
                    <span class="mt-0.5 h-2.5 w-2.5 rounded-full" :class="p.online ? 'bg-amber-spark' : 'bg-steel-accent'" />
                    <div class="flex flex-col gap-0.5">
                      <span class="rounded px-1.5 py-0.5 font-label-caps text-label-caps shadow" :class="p.badgeClass">
                        {{ p.name }} · {{ p.online ? `online (${p.tabs} tab${p.tabs > 1 ? 's' : ''})` : 'offline' }}
                      </span>
                      <span class="font-code-inline text-[10px] text-text-muted">{{ p.role }}</span>
                    </div>
                  </div>
                </div>

                <!-- Self cursor -->
                <div
                  class="absolute transition-transform duration-75 ease-out"
                  :style="{ top: `${selfPos.y}%`, left: `${selfPos.x}%` }"
                >
                  <span class="rounded bg-primary-container px-1.5 py-0.5 font-label-caps text-label-caps text-on-primary-container shadow">You (Alice)</span>
                </div>
              </div>

              <!-- Latest Message + Receipt Indicator -->
              <div class="relative z-10 flex flex-wrap items-center justify-between gap-space-xs rounded bg-surface-container-lowest/90 px-space-sm py-2 font-code-inline text-[12px]">
                <span class="text-on-surface">
                  <strong class="text-amber-spark">{{ lastMessage.sender }}:</strong> {{ lastMessage.text }}
                </span>
                <span :class="lastMessage.readByBob ? 'text-amber-spark' : 'text-text-muted'">
                  {{ lastMessage.readByBob ? '✓✓ Read by Bob' : '✓ Sent (unread)' }}
                </span>
              </div>
            </div>

            <!-- Right Live Event Log (3 cols) -->
            <div class="flex min-w-0 flex-col justify-between bg-surface-container-lowest p-space-md lg:col-span-3">
              <div class="min-w-0">
                <div class="mb-space-sm flex items-center justify-between">
                  <span class="font-label-caps text-label-caps uppercase tracking-wider text-text-muted">Live WS Log</span>
                  <button
                    type="button"
                    class="cursor-pointer font-code-inline text-code-inline text-text-muted hover:text-text-primary"
                    @click="logs = []"
                  >Clear</button>
                </div>
                <div class="max-h-[340px] space-y-space-xs overflow-y-auto pr-1 font-code-inline text-[11px] leading-tight">
                  <div
                    v-for="item in logs"
                    :key="item.id"
                    class="break-words rounded bg-surface-container-low p-1.5 text-text-muted"
                  >
                    <span class="text-amber-spark">[{{ item.time }}]</span>
                    <span class="ml-1 font-semibold" :class="item.typeClass">{{ item.type }}:</span>
                    <span class="ml-1">{{ item.message }}</span>
                  </div>
                </div>
              </div>
              <div class="mt-space-md flex items-center justify-between pt-space-xs text-body-sm text-text-muted">
                <span>Events: {{ logs.length }}</span>
                <span class="font-code-inline text-code-inline text-amber-spark">conv:{id} filtered</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 04 // API ENDPOINTS REFERENCE -->
      <section id="endpoints-section" class="mb-space-3xl scroll-mt-24">
        <div class="mb-space-xs flex items-center gap-space-xs">
          <span class="font-label-caps text-label-caps text-amber-spark">SECTION 04</span>
          <span class="text-steel-accent">/</span>
          <span class="font-label-caps text-label-caps text-text-muted">API REFERENCE</span>
        </div>
        <h2 class="mb-space-xs font-headline-md text-headline-md text-text-primary">
          Messaging &amp; Presence Endpoints (8 Routes)
        </h2>
        <p class="mb-space-lg max-w-3xl font-body-md text-body-md text-text-muted">
          Complete reference of every messaging, receipt, presence, and private WebSocket route in <code class="font-code-inline text-amber-spark">corten-server</code>. <strong class="text-text-primary">Click any row</strong> to inspect URL, method, required/optional headers, params, body fields, response and error codes.
        </p>

        <div class="overflow-x-auto rounded-xl bg-surface-container-low shadow-md">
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
                v-for="ep in messagingEndpoints"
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

      <!-- SECTION 05 // PROTOCOL COMPARISON -->
      <section id="benchmark-section" class="mb-space-3xl scroll-mt-24">
        <div class="mb-space-xs flex items-center gap-space-xs">
          <span class="font-label-caps text-label-caps text-amber-spark">SECTION 05</span>
          <span class="text-steel-accent">/</span>
          <span class="font-label-caps text-label-caps text-text-muted">COMPARISON</span>
        </div>
        <h2 class="mb-space-xs font-headline-md text-headline-md text-text-primary">
          Built-in Messaging vs DIY &amp; Third-Party Chat Layers
        </h2>
        <p class="mb-space-lg max-w-3xl font-body-md text-body-md text-text-muted">
          Instead of stitching together a separate chat vendor, a Redis presence service, and custom auth webhooks, Corten ships conversations, receipts, and presence in the same single binary.
        </p>

        <div class="overflow-x-auto rounded-xl bg-surface-container-low shadow-md">
          <table class="w-full text-left font-body-sm text-body-sm">
            <thead>
              <tr class="bg-surface-container font-label-caps text-label-caps text-text-muted">
                <th class="p-space-md uppercase">Capability</th>
                <th class="p-space-md uppercase text-amber-spark">CORTEN MESSAGING</th>
                <th class="p-space-md uppercase">DIY SOCKET.IO + REDIS</th>
                <th class="p-space-md uppercase">MANAGED CHAT (PUSHER / STREAM)</th>
              </tr>
            </thead>
            <tbody>
              <tr class="transition-colors hover:bg-surface-container-high/40">
                <td class="p-space-md font-medium text-text-primary">Persisted History &amp; Cursor Pagination</td>
                <td class="p-space-md font-code-inline text-code-inline font-bold text-amber-spark">Built-in (PostgreSQL JSONB)</td>
                <td class="p-space-md font-code-inline text-code-inline text-text-muted">Build schema &amp; API yourself</td>
                <td class="p-space-md font-code-inline text-code-inline text-text-muted">Vendor-locked storage</td>
              </tr>
              <tr class="bg-surface-container/20 transition-colors hover:bg-surface-container-high/40">
                <td class="p-space-md font-medium text-text-primary">Multi-Tab Online Presence</td>
                <td class="p-space-md font-code-inline text-code-inline font-bold text-primary">Ref-counted in WS Hub + REST</td>
                <td class="p-space-md font-code-inline text-code-inline text-text-muted">Manual Redis sets + TTL cleanup</td>
                <td class="p-space-md font-code-inline text-code-inline text-text-muted">Included (metered per MAU)</td>
              </tr>
              <tr class="transition-colors hover:bg-surface-container-high/40">
                <td class="p-space-md font-medium text-text-primary">Read &amp; Delivery Receipts</td>
                <td class="p-space-md font-code-inline text-code-inline font-bold text-amber-spark">POST /read + live op="receipt"</td>
                <td class="p-space-md font-code-inline text-code-inline text-text-muted">Custom table &amp; fanout code</td>
                <td class="p-space-md font-code-inline text-code-inline text-text-muted">Included on paid tiers</td>
              </tr>
              <tr class="bg-surface-container/20 transition-colors hover:bg-surface-container-high/40">
                <td class="p-space-md font-medium text-text-primary">Offline Push Notification Trigger</td>
                <td class="p-space-md font-code-inline text-code-inline font-bold text-primary">Native rule trigger "conversations"</td>
                <td class="p-space-md font-code-inline text-code-inline text-text-muted">Separate worker + FCM/APNs SDK</td>
                <td class="p-space-md font-code-inline text-code-inline text-text-muted">Webhook integration</td>
              </tr>
              <tr class="transition-colors hover:bg-surface-container-high/40">
                <td class="p-space-md font-medium text-text-primary">Self-Hosted Availability</td>
                <td class="p-space-md font-code-inline text-code-inline font-bold text-amber-spark">100% included in Community</td>
                <td class="p-space-md font-code-inline text-code-inline text-text-muted">Self-managed multi-service stack</td>
                <td class="p-space-md font-code-inline text-code-inline text-text-muted">Cloud SaaS only</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- SECTION 06 // CONTINUATIONS & NEXT STEPS -->
      <section id="next-steps-section" class="mb-space-2xl scroll-mt-24">
        <div class="mb-space-xs flex items-center gap-space-xs">
          <span class="font-label-caps text-label-caps text-amber-spark">SECTION 06</span>
          <span class="text-steel-accent">/</span>
          <span class="font-label-caps text-label-caps text-text-muted">SYSTEM CONTINUATIONS</span>
        </div>
        <h2 class="mb-space-lg font-headline-md text-headline-md text-text-primary">Next Steps &amp; Related Architecture</h2>

        <div class="grid grid-cols-1 gap-space-md md:grid-cols-3">
          <NuxtLink to="/docs/data" class="group flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
            <div>
              <div class="mb-space-sm flex items-center justify-between text-text-muted">
                <span class="font-label-caps text-label-caps uppercase">DATA &amp; HUB</span>
                <span class="text-primary transition-transform group-hover:translate-x-1">→</span>
              </div>
              <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-primary">Real-Time Database &amp; WS Hub</h3>
              <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
                Explore the underlying PostgreSQL LISTEN/NOTIFY bus, collection queries, and security rules.
              </p>
            </div>
            <div class="mt-space-lg font-code-inline text-code-inline text-amber-spark">
              Read: Real-Time Database →
            </div>
          </NuxtLink>

          <NuxtLink to="/docs/push" class="group flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
            <div>
              <div class="mb-space-sm flex items-center justify-between text-text-muted">
                <span class="font-label-caps text-label-caps uppercase">OFFLINE ALERTS (CLOUD)</span>
                <span class="text-rust-light transition-transform group-hover:translate-x-1">→</span>
              </div>
              <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-rust-light">Push Triggers on Conversations</h3>
              <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
                Configure a rule trigger on <code class="font-code-inline text-amber-spark">conversations</code> to notify offline recipients automatically via APNs, FCM or Web Push.
              </p>
            </div>
            <div class="mt-space-lg font-code-inline text-code-inline text-rust-light">
              Read: Push Notifications →
            </div>
          </NuxtLink>

          <NuxtLink to="/docs/storage" class="group flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
            <div>
              <div class="mb-space-sm flex items-center justify-between text-text-muted">
                <span class="font-label-caps text-label-caps uppercase">ATTACHMENTS</span>
                <span class="text-amber-spark transition-transform group-hover:translate-x-1">→</span>
              </div>
              <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-amber-spark">Encrypted File Storage</h3>
              <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
                Upload AES-256-GCM encrypted images or voice notes and embed HMAC signed URLs inside your message payloads.
              </p>
            </div>
            <div class="mt-space-lg font-code-inline text-code-inline text-amber-spark">
              Read: Storage →
            </div>
          </NuxtLink>
        </div>

        <!-- Technical Feedback Box -->
        <div class="mt-space-xl flex flex-col items-center justify-between gap-space-md rounded-xl bg-surface-container-low p-space-md sm:flex-row">
          <div class="flex items-center gap-space-sm">
            <span class="font-code-inline text-[20px] text-amber-spark">▌_</span>
            <span class="font-body-md text-body-md text-text-primary">Was this messaging &amp; presence reference helpful?</span>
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
              href="https://github.com/yannick20/corten-site/blob/main/app/pages/docs/messaging.vue"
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
    </div>
  </DocsShell>
</template>
