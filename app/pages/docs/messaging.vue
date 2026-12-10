<script setup lang="ts">
import type { EndpointDoc } from '~/components/EndpointDetailModal.vue'
import { messagingEndpoints } from '~/data/messagingEndpoints'

useHead({ title: 'Docs — Presence & Messaging — Corten' })
definePageMeta({ layout: 'docs' })

const { l } = useI18n()

const toc = computed(() => [
  { label: l('Overview', 'Aperçu'), anchor: '#overview' },
  { label: l('01 · Conversations & SDKs', '01 · Conversations et SDK'), anchor: '#primitives-section' },
  { label: l('02 · Architecture', '02 · Architecture'), anchor: '#architecture-section' },
  { label: l('03 · Live Simulator', '03 · Simulateur en direct'), anchor: '#playground-section' },
  { label: l('04 · API Endpoints', '04 · Endpoints API'), anchor: '#endpoints-section' },
  { label: l('05 · Comparison', '05 · Comparaison'), anchor: '#benchmark-section' },
  { label: l('06 · Next Steps', '06 · Pour aller plus loin'), anchor: '#next-steps-section' },
])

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
const lastMessage = ref({ sender: 'Alice', text: l('Did you check the PR?', 'Tu as vu la PR ?'), readByBob: true })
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
  l('Shipped messaging receipts!', 'Accusés de lecture de la messagerie livrés !'),
  l('WebSocket conv:{id} verified in CI', 'WebSocket conv:{id} vérifié en CI'),
  l('Bob just came back online', 'Bob vient de revenir en ligne'),
  l('All 7 messaging routes live', 'Les 7 routes de messagerie sont en production'),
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
  lastMessage.value = { sender: 'Alice', text: l('Did you check the PR?', 'Tu as vu la PR ?'), readByBob: true }
  logs.value = [
    { id: ++logSeq.value, time: new Date().toTimeString().split(' ')[0] || '14:22:00', type: 'RESET', typeClass: 'text-text-muted', message: l('Playground state reset', 'État du playground réinitialisé') },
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
      <NuxtLink to="/docs" class="transition-colors hover:text-on-surface">{{ l('Docs', 'Docs') }}</NuxtLink>
      <span>/</span>
      <NuxtLink to="/docs/data" class="transition-colors hover:text-on-surface">{{ l('Engine & Architecture', 'Moteur & Architecture') }}</NuxtLink>
      <span>/</span>
      <span class="font-medium text-primary">{{ l('Presence & Messaging', 'Présence & Messagerie') }}</span>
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
              {{ l('Presence & Private Messaging', 'Présence & messagerie privée') }}
            </h1>
            <p class="mt-space-xs font-body-lg text-body-lg text-text-muted">
              {{ l('Persisted JSONB conversations, participant-scoped WebSocket channels (', 'Conversations persistées en JSONB, canaux WebSocket à portée de participants (') }}<code class="font-code-inline text-amber-spark">conv:{id}</code>){{ l(', idempotent read receipts, and multi-tab online presence — built into both Community and Cloud editions.', ', accusés de lecture idempotents et présence multi-onglets — intégrés aux éditions Community et Cloud.') }}
            </p>
          </div>
          <div class="flex shrink-0 flex-wrap items-center gap-space-sm">
            <button
              type="button"
              class="flex cursor-pointer items-center gap-space-xs rounded bg-surface-container-high px-space-sm py-2 font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container-highest"
              @click="copyQuickInstall"
            >
              <span class="font-code-inline text-amber-spark">▌_</span>
              <code class="font-code-inline">{{ quickCopied ? l('Copied!', 'Copié !') : 'npm install @corten/sdk' }}</code>
            </button>
            <a
              href="#playground-section"
              class="flex items-center gap-space-xs rounded bg-primary-container px-space-md py-2 font-label-md text-label-md text-on-primary-container transition-colors hover:bg-rust-light"
            >
              <span>▶</span>
              <span>{{ l('Open Live Simulator', 'Ouvrir le simulateur en direct') }}</span>
            </a>
          </div>
        </div>

        <!-- STAT HIGHLIGHT METRIC PLATES -->
        <div class="mt-space-xl grid grid-cols-1 gap-space-md md:grid-cols-3">
          <div class="flex flex-col justify-between rounded-xl bg-surface-container-low p-space-md shadow-[0_1px_8px_rgba(0,0,0,0.08)]">
            <div class="mb-space-sm flex items-center justify-between text-text-muted">
              <span class="font-label-caps text-label-caps uppercase tracking-wider">{{ l('PRIVATE CHANNELS', 'CANAUX PRIVÉS') }}</span>
              <span class="font-code-inline text-[18px] text-amber-spark">🛡</span>
            </div>
            <div class="font-display-mobile text-display-mobile font-bold tracking-tight text-text-primary">
              conv:<span class="font-headline-sm text-headline-sm font-normal text-amber-spark">{id}</span>
            </div>
            <p class="mt-space-xs font-body-sm text-body-sm text-text-muted">
              {{ l('Messages and receipts fan out strictly to conversation participants — non-participants receive 404 on REST and zero frames on WebSocket.', 'Messages et accusés de lecture ne sont diffusés qu’aux participants de la conversation — les non-participants reçoivent 404 en REST et zéro frame en WebSocket.') }}
            </p>
            <div class="mt-space-md flex items-center justify-between pt-space-xs font-code-inline text-code-inline text-text-muted">
              <span>{{ l('Isolation: project_id', 'Isolation : project_id') }}</span>
              <span class="text-amber-spark">{{ l('CI intrusion-tested', 'Testé par intrusion en CI') }}</span>
            </div>
          </div>

          <div class="flex flex-col justify-between rounded-xl bg-surface-container-low p-space-md shadow-[0_1px_8px_rgba(0,0,0,0.08)]">
            <div class="mb-space-sm flex items-center justify-between text-text-muted">
              <span class="font-label-caps text-label-caps uppercase tracking-wider">{{ l('MULTI-TAB PRESENCE', 'PRÉSENCE MULTI-ONGLETS') }}</span>
              <span class="font-code-inline text-[18px] text-rust-light">●</span>
            </div>
            <div class="font-display-mobile text-display-mobile font-bold tracking-tight text-text-primary">
              {{ l('Ref-Counted', 'Comptage par référence') }}
            </div>
            <p class="mt-space-xs font-body-sm text-body-sm text-text-muted">
              {{ l('Tracked live in hub memory per', 'Suivi en direct dans la mémoire du hub par') }} <code class="font-code-inline text-on-surface">(project_id, user_id)</code>{{ l(': users go offline only when their last WebSocket tab closes.', ' : les utilisateurs passent hors ligne uniquement quand leur dernier onglet WebSocket se ferme.') }}
            </p>
            <div class="mt-space-md flex items-center justify-between pt-space-xs font-code-inline text-code-inline text-text-muted">
              <span>{{ l('REST + WS push', 'REST + push WS') }}</span>
              <span class="text-primary">GET /v1/presence</span>
            </div>
          </div>

          <div class="flex flex-col justify-between rounded-xl bg-surface-container-low p-space-md shadow-[0_1px_8px_rgba(0,0,0,0.08)]">
            <div class="mb-space-sm flex items-center justify-between text-text-muted">
              <span class="font-label-caps text-label-caps uppercase tracking-wider">{{ l('READ RECEIPTS', 'ACCUSÉS DE LECTURE') }}</span>
              <span class="font-code-inline text-[18px] text-primary">✓✓</span>
            </div>
            <div class="font-headline-md text-headline-md font-semibold tracking-tight text-text-primary">
              {{ l('Idempotent & Live', 'Idempotent & temps réel') }}
            </div>
            <p class="mt-space-xs font-body-sm text-body-sm text-text-muted">
              <code class="font-code-inline text-on-surface">POST /read</code> {{ l('stamps', 'horodate') }} <code class="font-code-inline text-amber-spark">delivered_at</code> &amp; <code class="font-code-inline text-amber-spark">read_at</code> {{ l('via upsert and emits a real-time', 'via un upsert et émet un événement') }} <code class="font-code-inline text-amber-spark">receipt</code> {{ l('event.', 'temps réel.') }}
            </p>
            <div class="mt-space-md flex items-center justify-between pt-space-xs font-code-inline text-code-inline text-text-muted">
              <span>{{ l('Table: message_receipts', 'Table : message_receipts') }}</span>
              <span class="text-amber-spark">{{ l('Sender-scoped', 'Limité à l’expéditeur') }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 01 // PRIMITIVES -->
      <section id="primitives-section" class="mb-space-3xl scroll-mt-24">
        <div class="mb-space-xs flex items-center gap-space-xs">
          <span class="font-label-caps text-label-caps text-amber-spark">SECTION 01</span>
          <span class="text-steel-accent">/</span>
          <span class="font-label-caps text-label-caps text-text-muted">{{ l('PRIMITIVES & SDKS', 'PRIMITIVES & SDK') }}</span>
        </div>
        <h2 class="mb-space-xs font-headline-md text-headline-md text-text-primary">
          {{ l('Conversations, Read Receipts & Presence Channels', 'Conversations, accusés de lecture et canaux de présence') }}
        </h2>
        <p class="mb-space-lg max-w-3xl font-body-md text-body-md text-text-muted">
          {{ l('Create private conversations between project users, stream messages and read receipts over', 'Créez des conversations privées entre utilisateurs du projet, streamez messages et accusés de lecture sur') }} <code class="font-code-inline text-code-inline text-primary">conv:{id}</code>, {{ l('and query or subscribe to live online presence using any official Corten SDK.', 'et interrogez ou souscrivez à la présence en ligne temps réel avec n’importe quel SDK officiel Corten.') }}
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
                <span :class="codeCopied ? 'text-amber-spark' : ''">{{ codeCopied ? l('Copied!', 'Copié !') : l('Copy', 'Copier') }}</span>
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
          <span class="font-label-caps text-label-caps text-text-muted">{{ l('ROUTING & ISOLATION', 'ROUTAGE & ISOLATION') }}</span>
        </div>
        <h2 class="mb-space-xs font-headline-md text-headline-md text-text-primary">
          {{ l('Private Channel Routing, Multi-Tab Presence & Receipts', 'Routage des canaux privés, présence multi-onglets et accusés de lecture') }}
        </h2>
        <p class="mb-space-lg max-w-3xl font-body-md text-body-md text-text-muted">
          {{ l('Messaging reuses the same PostgreSQL', 'La messagerie réutilise les mêmes') }} <code class="font-code-inline text-amber-spark">LISTEN/NOTIFY</code> {{ l('and WebSocket hub as Real-Time Database, adding participant-level authorization and in-memory connection counting.', 'mécanismes PostgreSQL et le même hub WebSocket que la Base de Données Temps Réel, en ajoutant une autorisation au niveau des participants et un comptage des connexions en mémoire.') }}
        </p>

        <div class="grid grid-cols-1 gap-space-md md:grid-cols-3">
          <div class="flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-[0_1px_8px_rgba(0,0,0,0.08)]">
            <div>
              <div class="mb-space-md flex h-10 w-10 items-center justify-center rounded bg-surface-container-high font-code-inline text-[20px] text-amber-spark">
                ●
              </div>
              <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">{{ l('Multi-Tab Presence Counting', 'Comptage de présence multi-onglets') }}</h3>
              <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
                {{ l('The hub maintains a reference count per', 'Le hub maintient un compteur de référence par') }} <code class="font-code-inline text-on-surface">(project_id, user_id)</code>. {{ l('Opening a second tab increments the counter without noise;', 'L’ouverture d’un second onglet incrémente le compteur sans bruit ;') }} <code class="font-code-inline text-amber-spark">online: false</code> {{ l('fires only when the final socket closes.', 'n’est émis qu’à la fermeture du dernier socket.') }}
              </p>
            </div>
            <div class="mt-space-lg pt-space-xs font-code-inline text-code-inline text-amber-spark">
              {{ l('Transitions: 0 → 1 & 1 → 0 only', 'Transitions : 0 → 1 & 1 → 0 uniquement') }}
            </div>
          </div>

          <div class="flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-[0_1px_8px_rgba(0,0,0,0.08)]">
            <div>
              <div class="mb-space-md flex h-10 w-10 items-center justify-center rounded bg-surface-container-high font-code-inline text-[20px] text-rust-light">
                ⇄
              </div>
              <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">{{ l('Persisted + Live Fanout', 'Persistance + diffusion temps réel') }}</h3>
              <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
                {{ l('Messages are stored in PostgreSQL (', 'Les messages sont stockés en PostgreSQL (') }}<code class="font-code-inline text-on-surface">messages</code> {{ l('JSONB with cursor pagination', 'JSONB avec pagination par curseur') }} <code class="font-code-inline text-on-surface">before=&lt;ISO&gt;</code>) {{ l('and published via', 'et publiés via') }} <code class="font-code-inline text-on-surface">pg_notify('doc_change')</code> {{ l('with the', 'avec le tableau') }} <code class="font-code-inline text-on-surface">participants</code> {{ l('array.', 'des participants.') }}
              </p>
            </div>
            <div class="mt-space-lg pt-space-xs font-code-inline text-code-inline text-rust-light">
              {{ l('Cloud: auto push via trigger "conversations"', 'Cloud : push auto via le déclencheur "conversations"') }}
            </div>
          </div>

          <div class="flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-[0_1px_8px_rgba(0,0,0,0.08)]">
            <div>
              <div class="mb-space-md flex h-10 w-10 items-center justify-center rounded bg-surface-container-high font-code-inline text-[20px] text-primary">
                🛡
              </div>
              <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">{{ l('404 Privacy & Sender Receipts', 'Confidentialité 404 et accusés côté expéditeur') }}</h3>
              <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
                {{ l('Non-participants and cross-project callers always receive', 'Les non-participants et les appelants inter-projets reçoivent toujours') }} <code class="font-code-inline text-on-surface">404</code> {{ l('(never', '(jamais') }} <code class="font-code-inline text-on-surface">403</code>) {{ l('so conversation existence is never leaked.', 'afin de ne jamais révéler l’existence d’une conversation.') }} <code class="font-code-inline text-on-surface">GET /receipts</code> {{ l('returns receipts only for messages authored by the caller.', 'ne renvoie les accusés que pour les messages écrits par l’appelant.') }}
              </p>
            </div>
            <div class="mt-space-lg pt-space-xs font-code-inline text-code-inline text-primary">
              {{ l('Zero existence leakage', 'Zéro fuite d’existence') }}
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
            <span class="font-label-caps text-label-caps text-text-muted">{{ l('INTERACTIVE SIMULATION', 'SIMULATION INTERACTIVE') }}</span>
          </div>
          <div class="flex items-center gap-space-xs">
            <span class="h-2 w-2 animate-ping rounded-full bg-amber-spark" />
            <span class="font-label-caps text-label-caps text-text-muted">{{ l('PRESENCE + CONV:{ID} SIMULATOR', 'SIMULATEUR PRÉSENCE + CONV:{ID}') }}</span>
          </div>
        </div>
        <h2 class="mb-space-xs font-headline-md text-headline-md text-text-primary">
          {{ l('Interactive Presence & Private Channel Playground', 'Playground interactif de présence et de canaux privés') }}
        </h2>
        <p class="mb-space-lg max-w-3xl font-body-md text-body-md text-text-muted">
          {{ l('Simulate multi-tab presence transitions, private conversation messages (filtered away from non-participant Claire), and live read receipts.', 'Simulez les transitions de présence multi-onglets, les messages de conversation privée (filtrés pour la non-participante Claire) et les accusés de lecture temps réel.') }}
        </p>

        <div class="overflow-hidden rounded-xl bg-surface-container-low shadow-xl">
          <!-- Top Action Bar -->
          <div class="flex flex-wrap items-center justify-between gap-space-md bg-surface-container p-space-md">
            <div class="flex flex-wrap items-center gap-space-md text-body-sm">
              <div class="flex items-center gap-space-xs">
                <span class="font-label-caps text-label-caps text-text-muted">{{ l('USER ID:', 'ID UTILISATEUR :') }}</span>
                <span class="rounded bg-surface-container-high px-space-xs py-0.5 font-code-inline text-code-inline text-primary">usr_alice</span>
              </div>
              <div class="flex items-center gap-space-xs">
                <span class="font-label-caps text-label-caps text-text-muted">{{ l('CHANNEL:', 'CANAL :') }}</span>
                <span class="font-code-inline text-code-inline text-amber-spark">conv:0193c610-aabb</span>
              </div>
              <div class="flex items-center gap-space-xs">
                <span class="font-label-caps text-label-caps text-text-muted">{{ l('PARTICIPANTS:', 'PARTICIPANTS :') }}</span>
                <span class="font-code-inline text-code-inline text-text-muted">Alice, Bob</span>
              </div>
            </div>
            <div class="flex items-center gap-space-xs">
              <div class="flex items-center gap-space-xs rounded bg-surface-container-high px-space-sm py-1">
                <span class="h-2 w-2 rounded-full bg-amber-spark" />
                <span class="font-label-caps text-label-caps text-on-surface">{{ onlineCount }} {{ l('USERS ONLINE', 'UTILISATEURS EN LIGNE') }}</span>
              </div>
            </div>
          </div>

          <!-- 3 / 6 / 3 Main Grid -->
          <div class="grid min-h-[440px] grid-cols-1 lg:grid-cols-12">
            <!-- Left Controls (3 cols) -->
            <div class="flex flex-col justify-between bg-surface-container-lowest p-space-md lg:col-span-3">
              <div class="space-y-space-md">
                <div>
                  <span class="mb-space-xs block font-label-caps text-label-caps uppercase tracking-wider text-text-muted">{{ l('Simulate Events', 'Simuler des événements') }}</span>
                  <p class="mb-space-sm font-body-sm text-body-sm text-text-muted">{{ l('Trigger real Corten messaging & presence transitions:', 'Déclenchez de vraies transitions de messagerie et de présence Corten :') }}</p>
                </div>
                <div class="flex flex-col gap-space-xs">
                  <button
                    type="button"
                    class="flex w-full cursor-pointer items-center justify-between rounded bg-surface-container px-space-sm py-2 text-left font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container-high"
                    @click="simSendMessage"
                  >
                    <span>{{ l('Send Message', 'Envoyer un message') }}</span>
                    <span class="font-code-inline text-primary">POST</span>
                  </button>
                  <button
                    type="button"
                    class="flex w-full cursor-pointer items-center justify-between rounded bg-surface-container px-space-sm py-2 text-left font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container-high"
                    @click="simMarkRead"
                  >
                    <span>{{ l('Bob Marks Read', 'Bob marque comme lu') }}</span>
                    <span class="font-code-inline text-amber-spark">✓✓</span>
                  </button>
                  <button
                    type="button"
                    class="flex w-full cursor-pointer items-center justify-between rounded bg-surface-container px-space-sm py-2 text-left font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container-high"
                    @click="simOpenTab"
                  >
                    <span>{{ l('Bob Opens Tab', 'Bob ouvre un onglet') }}</span>
                    <span class="font-code-inline text-secondary">+1</span>
                  </button>
                  <button
                    type="button"
                    class="flex w-full cursor-pointer items-center justify-between rounded bg-surface-container px-space-sm py-2 text-left font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container-high"
                    @click="simCloseTab"
                  >
                    <span>{{ l('Bob Closes Tab', 'Bob ferme un onglet') }}</span>
                    <span class="font-code-inline text-error">-1</span>
                  </button>
                </div>
              </div>

              <div class="pt-space-md">
                <button
                  type="button"
                  class="w-full cursor-pointer rounded bg-surface-container-high py-1.5 font-label-caps text-label-caps uppercase tracking-wider text-text-muted transition-colors hover:bg-surface-container hover:text-text-primary"
                  @click="resetPlayground"
                >{{ l('Reset Playground', 'Réinitialiser le playground') }}</button>
              </div>
            </div>

            <!-- Center Interactive Canvas (6 cols) -->
            <div
              class="relative flex min-h-[360px] cursor-crosshair select-none flex-col justify-between overflow-hidden bg-code-surface p-space-md lg:col-span-6"
              @mousemove="onCanvasMove"
            >
              <div class="pointer-events-none absolute inset-0 bg-[radial-gradient(#4A4A52_1px,transparent_1px)] opacity-25 [background-size:20px_20px]" />

              <div class="relative z-10 flex items-center justify-between text-body-sm text-text-muted">
                <span class="font-code-inline text-code-inline">{{ l('PROJECT PRESENCE ROOM', 'SALLE DE PRÉSENCE DU PROJET') }}</span>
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
                        {{ p.name }} · {{ p.online ? l(`online (${p.tabs} tab${p.tabs > 1 ? 's' : ''})`, `en ligne (${p.tabs} onglet${p.tabs > 1 ? 's' : ''})`) : l('offline', 'hors ligne') }}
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
                  <span class="rounded bg-primary-container px-1.5 py-0.5 font-label-caps text-label-caps text-on-primary-container shadow">{{ l('You (Alice)', 'Vous (Alice)') }}</span>
                </div>
              </div>

              <!-- Latest Message + Receipt Indicator -->
              <div class="relative z-10 flex flex-wrap items-center justify-between gap-space-xs rounded bg-surface-container-lowest/90 px-space-sm py-2 font-code-inline text-[12px]">
                <span class="text-on-surface">
                  <strong class="text-amber-spark">{{ lastMessage.sender }}:</strong> {{ lastMessage.text }}
                </span>
                <span :class="lastMessage.readByBob ? 'text-amber-spark' : 'text-text-muted'">
                  {{ lastMessage.readByBob ? l('✓✓ Read by Bob', '✓✓ Lu par Bob') : l('✓ Sent (unread)', '✓ Envoyé (non lu)') }}
                </span>
              </div>
            </div>

            <!-- Right Live Event Log (3 cols) -->
            <div class="flex min-w-0 flex-col justify-between bg-surface-container-lowest p-space-md lg:col-span-3">
              <div class="min-w-0">
                <div class="mb-space-sm flex items-center justify-between">
                  <span class="font-label-caps text-label-caps uppercase tracking-wider text-text-muted">{{ l('Live WS Log', 'Journal WS en direct') }}</span>
                  <button
                    type="button"
                    class="cursor-pointer font-code-inline text-code-inline text-text-muted hover:text-text-primary"
                    @click="logs = []"
                  >{{ l('Clear', 'Effacer') }}</button>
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
                <span>{{ l('Events:', 'Événements :') }} {{ logs.length }}</span>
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
          <span class="font-label-caps text-label-caps text-text-muted">{{ l('API REFERENCE', 'RÉFÉRENCE API') }}</span>
        </div>
        <h2 class="mb-space-xs font-headline-md text-headline-md text-text-primary">
          {{ l('Messaging & Presence Endpoints (8 Routes)', 'Endpoints de messagerie et de présence (8 routes)') }}
        </h2>
        <p class="mb-space-lg max-w-3xl font-body-md text-body-md text-text-muted">
          {{ l('Complete reference of every messaging, receipt, presence, and private WebSocket route in', 'Référence complète de toutes les routes de messagerie, d’accusés de lecture, de présence et de WebSocket privé de') }} <code class="font-code-inline text-amber-spark">corten-server</code>. <strong class="text-text-primary">{{ l('Click any row', 'Cliquez sur n’importe quelle ligne') }}</strong> {{ l('to inspect URL, method, required/optional headers, params, body fields, response and error codes.', 'pour consulter l’URL, la méthode, les en-têtes requis/optionnels, les paramètres, les champs du corps, les codes de réponse et d’erreur.') }}
        </p>

        <div class="overflow-x-auto rounded-xl bg-surface-container-low shadow-md">
          <table class="w-full text-left font-body-sm text-body-sm">
            <thead class="bg-surface-container-lowest font-label-caps text-label-caps text-text-muted">
              <tr>
                <th class="px-space-md py-space-sm">{{ l('METHOD', 'MÉTHODE') }}</th>
                <th class="px-space-md py-space-sm">{{ l('ENDPOINT', 'ENDPOINT') }}</th>
                <th class="px-space-md py-space-sm">{{ l('AUTH', 'AUTH') }}</th>
                <th class="px-space-md py-space-sm">{{ l('BODY / PARAMS', 'CORPS / PARAMS') }}</th>
                <th class="px-space-md py-space-sm">{{ l('STATUS', 'STATUT') }}</th>
                <th class="px-space-md py-space-sm">{{ l('DESCRIPTION', 'DESCRIPTION') }}</th>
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
                    <span class="shrink-0 font-label-caps text-[10px] text-rust-light opacity-70 transition-opacity group-hover:opacity-100">{{ l('DETAILS →', 'DÉTAILS →') }}</span>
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
          <span class="font-label-caps text-label-caps text-text-muted">{{ l('COMPARISON', 'COMPARAISON') }}</span>
        </div>
        <h2 class="mb-space-xs font-headline-md text-headline-md text-text-primary">
          {{ l('Built-in Messaging vs DIY & Third-Party Chat Layers', 'Messagerie intégrée vs solutions DIY et couches de chat tierces') }}
        </h2>
        <p class="mb-space-lg max-w-3xl font-body-md text-body-md text-text-muted">
          {{ l('Instead of stitching together a separate chat vendor, a Redis presence service, and custom auth webhooks, Corten ships conversations, receipts, and presence in the same single binary.', 'Plutôt que d’assembler un fournisseur de chat séparé, un service de présence Redis et des webhooks d’auth personnalisés, Corten fournit conversations, accusés de lecture et présence dans le même binaire unique.') }}
        </p>

        <div class="overflow-x-auto rounded-xl bg-surface-container-low shadow-md">
          <table class="w-full text-left font-body-sm text-body-sm">
            <thead>
              <tr class="bg-surface-container font-label-caps text-label-caps text-text-muted">
                <th class="p-space-md uppercase">{{ l('Capability', 'Capacité') }}</th>
                <th class="p-space-md uppercase text-amber-spark">CORTEN MESSAGING</th>
                <th class="p-space-md uppercase">DIY SOCKET.IO + REDIS</th>
                <th class="p-space-md uppercase">MANAGED CHAT (PUSHER / STREAM)</th>
              </tr>
            </thead>
            <tbody>
              <tr class="transition-colors hover:bg-surface-container-high/40">
                <td class="p-space-md font-medium text-text-primary">{{ l('Persisted History & Cursor Pagination', 'Historique persisté et pagination par curseur') }}</td>
                <td class="p-space-md font-code-inline text-code-inline font-bold text-amber-spark">{{ l('Built-in (PostgreSQL JSONB)', 'Intégré (PostgreSQL JSONB)') }}</td>
                <td class="p-space-md font-code-inline text-code-inline text-text-muted">{{ l('Build schema & API yourself', 'Schéma & API à construire soi-même') }}</td>
                <td class="p-space-md font-code-inline text-code-inline text-text-muted">{{ l('Vendor-locked storage', 'Stockage verrouillé chez le fournisseur') }}</td>
              </tr>
              <tr class="bg-surface-container/20 transition-colors hover:bg-surface-container-high/40">
                <td class="p-space-md font-medium text-text-primary">{{ l('Multi-Tab Online Presence', 'Présence en ligne multi-onglets') }}</td>
                <td class="p-space-md font-code-inline text-code-inline font-bold text-primary">{{ l('Ref-counted in WS Hub + REST', 'Comptage par référence dans le hub WS + REST') }}</td>
                <td class="p-space-md font-code-inline text-code-inline text-text-muted">{{ l('Manual Redis sets + TTL cleanup', 'Sets Redis manuels + nettoyage TTL') }}</td>
                <td class="p-space-md font-code-inline text-code-inline text-text-muted">{{ l('Included (metered per MAU)', 'Inclus (facturé par MAU)') }}</td>
              </tr>
              <tr class="transition-colors hover:bg-surface-container-high/40">
                <td class="p-space-md font-medium text-text-primary">{{ l('Read & Delivery Receipts', 'Accusés de lecture et de livraison') }}</td>
                <td class="p-space-md font-code-inline text-code-inline font-bold text-amber-spark">POST /read + live op="receipt"</td>
                <td class="p-space-md font-code-inline text-code-inline text-text-muted">{{ l('Custom table & fanout code', 'Table et code de fanout personnalisés') }}</td>
                <td class="p-space-md font-code-inline text-code-inline text-text-muted">{{ l('Included on paid tiers', 'Inclus dans les offres payantes') }}</td>
              </tr>
              <tr class="bg-surface-container/20 transition-colors hover:bg-surface-container-high/40">
                <td class="p-space-md font-medium text-text-primary">{{ l('Offline Push Notification Trigger', 'Déclencheur de push hors ligne') }}</td>
                <td class="p-space-md font-code-inline text-code-inline font-bold text-primary">{{ l('Native rule trigger "conversations"', 'Déclencheur de règle natif "conversations"') }}</td>
                <td class="p-space-md font-code-inline text-code-inline text-text-muted">{{ l('Separate worker + FCM/APNs SDK', 'Worker séparé + SDK FCM/APNs') }}</td>
                <td class="p-space-md font-code-inline text-code-inline text-text-muted">{{ l('Webhook integration', 'Intégration par webhook') }}</td>
              </tr>
              <tr class="transition-colors hover:bg-surface-container-high/40">
                <td class="p-space-md font-medium text-text-primary">{{ l('Self-Hosted Availability', 'Disponibilité en auto-hébergement') }}</td>
                <td class="p-space-md font-code-inline text-code-inline font-bold text-amber-spark">{{ l('100% included in Community', '100% inclus dans Community') }}</td>
                <td class="p-space-md font-code-inline text-code-inline text-text-muted">{{ l('Self-managed multi-service stack', 'Stack multi-services à gérer soi-même') }}</td>
                <td class="p-space-md font-code-inline text-code-inline text-text-muted">{{ l('Cloud SaaS only', 'Cloud SaaS uniquement') }}</td>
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
          <span class="font-label-caps text-label-caps text-text-muted">{{ l('SYSTEM CONTINUATIONS', 'SUITE DU SYSTÈME') }}</span>
        </div>
        <h2 class="mb-space-lg font-headline-md text-headline-md text-text-primary">{{ l('Next Steps & Related Architecture', 'Pour aller plus loin et architecture associée') }}</h2>

        <div class="grid grid-cols-1 gap-space-md md:grid-cols-3">
          <NuxtLink to="/docs/data" class="group flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
            <div>
              <div class="mb-space-sm flex items-center justify-between text-text-muted">
                <span class="font-label-caps text-label-caps uppercase">{{ l('DATA & HUB', 'DONNÉES & HUB') }}</span>
                <span class="text-primary transition-transform group-hover:translate-x-1">→</span>
              </div>
              <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-primary">{{ l('Real-Time Database & WS Hub', 'Base de données temps réel & hub WS') }}</h3>
              <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
                {{ l('Explore the underlying PostgreSQL LISTEN/NOTIFY bus, collection queries, and security rules.', 'Explorez le bus PostgreSQL LISTEN/NOTIFY sous-jacent, les requêtes de collections et les règles de sécurité.') }}
              </p>
            </div>
            <div class="mt-space-lg font-code-inline text-code-inline text-amber-spark">
              {{ l('Read: Real-Time Database →', 'Lire : Base de données temps réel →') }}
            </div>
          </NuxtLink>

          <NuxtLink to="/docs/push" class="group flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
            <div>
              <div class="mb-space-sm flex items-center justify-between text-text-muted">
                <span class="font-label-caps text-label-caps uppercase">{{ l('OFFLINE ALERTS (CLOUD)', 'ALERTES HORS LIGNE (CLOUD)') }}</span>
                <span class="text-rust-light transition-transform group-hover:translate-x-1">→</span>
              </div>
              <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-rust-light">{{ l('Push Triggers on Conversations', 'Déclencheurs push sur les conversations') }}</h3>
              <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
                {{ l('Configure a rule trigger on', 'Configurez un déclencheur de règle sur') }} <code class="font-code-inline text-amber-spark">conversations</code> {{ l('to notify offline recipients automatically via APNs, FCM or Web Push.', 'pour notifier automatiquement les destinataires hors ligne via APNs, FCM ou Web Push.') }}
              </p>
            </div>
            <div class="mt-space-lg font-code-inline text-code-inline text-rust-light">
              {{ l('Read: Push Notifications →', 'Lire : Notifications push →') }}
            </div>
          </NuxtLink>

          <NuxtLink to="/docs/storage" class="group flex flex-col justify-between rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-all hover:bg-surface-container">
            <div>
              <div class="mb-space-sm flex items-center justify-between text-text-muted">
                <span class="font-label-caps text-label-caps uppercase">{{ l('ATTACHMENTS', 'PIÈCES JOINTES') }}</span>
                <span class="text-amber-spark transition-transform group-hover:translate-x-1">→</span>
              </div>
              <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary transition-colors group-hover:text-amber-spark">{{ l('Encrypted File Storage', 'Stockage de fichiers chiffré') }}</h3>
              <p class="font-body-sm text-body-sm leading-relaxed text-text-muted">
                {{ l('Upload AES-256-GCM encrypted images or voice notes and embed HMAC signed URLs inside your message payloads.', 'Téléversez des images ou des notes vocales chiffrées en AES-256-GCM et intégrez des URLs signées HMAC dans vos payloads de messages.') }}
              </p>
            </div>
            <div class="mt-space-lg font-code-inline text-code-inline text-amber-spark">
              {{ l('Read: Storage →', 'Lire : Stockage →') }}
            </div>
          </NuxtLink>
        </div>

        <!-- Technical Feedback Box -->
        <div class="mt-space-xl flex flex-col items-center justify-between gap-space-md rounded-xl bg-surface-container-low p-space-md sm:flex-row">
          <div class="flex items-center gap-space-sm">
            <span class="font-code-inline text-[20px] text-amber-spark">▌_</span>
            <span class="font-body-md text-body-md text-text-primary">{{ l('Was this messaging & presence reference helpful?', 'Cette référence messagerie & présence vous a-t-elle été utile ?') }}</span>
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
              href="https://github.com/yannick20/corten-site/blob/main/app/pages/docs/messaging.vue"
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
    </div>
  </DocsShell>
</template>
