<script setup lang="ts">
definePageMeta({ layout: 'console' })

const { l } = useI18n()
const { apiBase, authedFetch, activeProject, fetchProjects, isAuthenticated, usage } = useConsole()

useHead({ title: computed(() => l('Presence & Private Messaging — Corten Console', 'Présence & Messagerie privée — Console Corten')) })

// ---------------------------------------------------------------------------
// Users (compteur réel depuis usage)
// ---------------------------------------------------------------------------
const usersCount = computed(() => usage.value?.users ?? 0)

// ---------------------------------------------------------------------------
// Données console réelles : conversations, messages, présence
// ---------------------------------------------------------------------------
interface ConsoleConversation {
  id: string
  participants: string[]
  messages: number
  created_at: string
}
interface ConsoleMessage {
  id: string
  sender_id: string
  data: Record<string, unknown>
  created_at: string
}
interface ConsolePresence {
  user_id: string
  online: boolean
}

const conversations = ref<ConsoleConversation[]>([])
const presence = ref<ConsolePresence[]>([])
const messages = ref<ConsoleMessage[]>([])
const selectedConv = ref<string | null>(null)
const liveLoading = ref(false)
const liveError = ref<string | null>(null)

async function loadConversations() {
  if (!isAuthenticated.value || !activeProject.value) return
  liveLoading.value = true
  liveError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/conversations?project=${encodeURIComponent(activeProject.value.id)}`)
    if (res.ok) conversations.value = (await res.json())?.data ?? []
    else liveError.value = `HTTP ${res.status}`
  } catch {
    liveError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    liveLoading.value = false
  }
}

async function loadPresence() {
  if (!isAuthenticated.value || !activeProject.value) return
  try {
    const res = await authedFetch(`${apiBase.value}/console/presence?project=${encodeURIComponent(activeProject.value.id)}`)
    if (res.ok) presence.value = (await res.json())?.data ?? []
  } catch { /* silencieux : la présence est best-effort */ }
}

async function selectConversation(id: string) {
  selectedConv.value = id
  if (!activeProject.value) return
  try {
    const res = await authedFetch(`${apiBase.value}/console/conversations/${id}/messages?project=${encodeURIComponent(activeProject.value.id)}`)
    if (res.ok) messages.value = (await res.json())?.data ?? []
  } catch { /* silencieux */ }
}

function reloadLive() {
  loadConversations()
  loadPresence()
  if (selectedConv.value) selectConversation(selectedConv.value)
}

const totalMessages = computed(() => conversations.value.reduce((acc, c) => acc + c.messages, 0))
const onlineCount = computed(() => presence.value.filter((p) => p.online).length)

function shortId(id: string) {
  return `usr_${id.slice(0, 6)}`
}
function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}
function fmtPayload(data: Record<string, unknown>) {
  return JSON.stringify(data).slice(0, 90)
}

onMounted(async () => {
  await fetchProjects()
  reloadLive()
})
watch(() => activeProject.value?.id, () => {
  selectedConv.value = null
  messages.value = []
  reloadLive()
})

// ---------------------------------------------------------------------------
// Référence API (endpoints réels — messaging.rs)
// ---------------------------------------------------------------------------
interface ApiRef {
  method: string
  path: string
  description: string
}

const apiRefs = computed<ApiRef[]>(() => [
  {
    method: 'POST',
    path: '/v1/conversations',
    description: l('Create a conversation — min 2 participants (project users), sender auto-added.', 'Crée une conversation — min 2 participants (users du projet), émetteur ajouté automatiquement.'),
  },
  {
    method: 'GET',
    path: '/v1/conversations',
    description: l('Conversations where the authenticated user is a participant (JSONB containment).', 'Conversations dont l’utilisateur authentifié est participant (containment JSONB).'),
  },
  {
    method: 'POST',
    path: '/v1/conversations/{id}/messages',
    description: l('Send a message — persisted + broadcast in realtime + push trigger (cloud).', 'Envoie un message — persisté + diffusion temps réel + déclencheur push (cloud).'),
  },
  {
    method: 'GET',
    path: '/v1/conversations/{id}/messages',
    description: l('History — cursor pagination ?limit= (1-200) & ?before=<created_at>.', 'Historique — pagination curseur ?limit= (1-200) & ?before=<created_at>.'),
  },
  {
    method: 'GET',
    path: '/v1/presence?user_ids=a,b',
    description: l('Online state from the WS hub — unknown ids are silently reported offline.', 'État en ligne depuis le hub WS — les ids inconnus sont silencieusement hors ligne.'),
  },
  {
    method: 'POST',
    path: '/v1/conversations/{id}/read',
    description: l('Mark read — sets delivered_at/read_at, broadcasts a `receipt` event.', 'Marque lu — pose delivered_at/read_at, diffuse un événement `receipt`.'),
  },
  {
    method: 'GET',
    path: '/v1/conversations/{id}/receipts',
    description: l('Delivery / read receipts — only for messages YOU sent.', 'Accusés de livraison / lecture — uniquement pour VOS propres messages.'),
  },
])

const methodColor: Record<string, string> = {
  POST: 'bg-emerald-400/15 text-emerald-400',
  GET: 'bg-rust-core/15 text-rust-light',
}

// ---------------------------------------------------------------------------
// Snippets (copiables)
// ---------------------------------------------------------------------------
const sendCurl = computed(() => {
  const proj = activeProject.value?.name || 'my-project'
  return `curl -X POST https://api.corten.dev/v1/conversations \\
  -H "Authorization: Bearer <user_jwt>" \\
  -H "Content-Type: application/json" \\
  -d '{"participants": ["<usr_a>", "<usr_b>"]}'  # ${proj}`
})

const presenceCurl = computed(() =>
  `curl "https://api.corten.dev/v1/presence?user_ids=<usr_a>,<usr_b>" \\\n  -H "Authorization: Bearer <user_jwt>"`,
)

const wsSnippet = computed(() => {
  const proj = activeProject.value?.name || 'my-project'
  return `// ${proj} — realtime channel of a conversation: conv:{conversation_id}
const ws = new WebSocket("wss://api.corten.dev/v1/realtime?token=<user_jwt>");

ws.onopen = () => {
  ws.send(JSON.stringify({
    type: "subscribe",
    collections: ["conv:<conversation_id>"]
  }));
};

ws.onmessage = (event) => {
  const evt = JSON.parse(event.data);
  if (evt.op === "message") {
    // evt.doc: { id, conversation_id, sender_id, data, created_at }
    render(evt.doc);
  } else if (evt.op === "receipt") {
    // evt.doc: { user_id, marked, read_at } — someone read up to now
    showReadReceipt(evt.doc);
  }
};`
})

// ---------------------------------------------------------------------------
// Copies
// ---------------------------------------------------------------------------
const copiedKey = ref<string | null>(null)
async function copyText(key: string, text: string) {
  try {
    await navigator.clipboard.writeText(text)
    copiedKey.value = key
    setTimeout(() => (copiedKey.value = null), 1500)
  } catch { /* clipboard indisponible */ }
}

// ---------------------------------------------------------------------------
// Flux temps réel (réel : pg_notify → hub → conv:{id} + push trigger)
// ---------------------------------------------------------------------------
const flow = [
  {
    step: '1',
    title: l('Client sends message', 'Le client envoie le message'),
    text: 'POST /v1/conversations/{id}/messages',
  },
  {
    step: '2',
    title: l('Persisted in PostgreSQL', 'Persisté dans PostgreSQL'),
    text: l('messages table — project isolated, participant verified', 'table messages — isolé par projet, participant vérifié'),
  },
  {
    step: '3',
    title: l('pg_notify → hub → conv:{id}', 'pg_notify → hub → conv:{id}'),
    text: l('op "message" broadcast to subscribed participants', 'op « message » diffusé aux participants abonnés'),
  },
  {
    step: '4',
    title: l('Push trigger + receipts', 'Déclencheur push + accusés'),
    text: l('Push to participants (excluding sender, cloud) — POST /read broadcasts op "receipt"', 'Push aux participants (hors émetteur, cloud) — POST /read diffuse op « receipt »'),
  },
]

// ---------------------------------------------------------------------------
// Règles d'isolation (réelles dans messaging.rs)
// ---------------------------------------------------------------------------
const isolationRules = [
  {
    icon: '🔒',
    text: l('Only PARTICIPANTS access a conversation — everything filtered by project_id.', 'Seuls les PARTICIPANTS accèdent à une conversation — tout filtré par project_id.'),
  },
  {
    icon: '🎭',
    text: l('Non-participants get 404 (not 403) — the existence of a conversation is never revealed.', 'Les non-participants reçoivent 404 (pas 403) — l’existence d’une conversation n’est jamais révélée.'),
  },
  {
    icon: '👥',
    text: l('Sender is auto-added on creation; all participants must be users of the project.', 'L’émetteur est ajouté automatiquement ; tous les participants doivent être des users du projet.'),
  },
  {
    icon: '🛰',
    text: l('Presence resolves only YOUR project users — foreign ids silently offline.', 'La présence ne résout que les users de VOTRE projet — les ids étrangers silencieusement hors ligne.'),
  },
]
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- 1. Page Header -->
    <section class="flex flex-col gap-1.5">
      <div class="flex flex-wrap items-center gap-3">
        <span class="font-code-inline text-[22px] text-amber-spark">💬</span>
        <h1 class="font-headline-lg text-headline-lg text-text-primary">
          {{ l('Presence & Private Messaging', 'Présence & Messagerie privée') }}
        </h1>
        <span
          v-if="activeProject"
          class="rounded border border-steel-accent bg-code-surface px-2 py-0.5 font-code-inline text-[11px] text-text-muted"
        >{{ activeProject.name }}</span>
      </div>
      <p class="max-w-2xl font-body-md text-body-md text-text-muted">
        {{
          l('User-to-user private conversations persisted in PostgreSQL, broadcast in realtime on the conv:{id} channel, with delivery / read receipts and live presence — all participant- and project-isolated.',
            'Conversations privées entre utilisateurs persistées dans PostgreSQL, diffusées en temps réel sur le canal conv:{id}, avec accusés de livraison / lecture et présence en direct — le tout isolé par participant et par projet.')
        }}
      </p>
    </section>

    <!-- Non connecté -->
    <section
      v-if="!isAuthenticated"
      class="flex flex-col items-start justify-between gap-3 rounded-xl border border-rust-core/60 bg-rust-core/10 p-4 sm:flex-row sm:items-center"
    >
      <p class="font-body-md text-body-md text-text-primary">
        {{ l('Sign in to explore the messaging APIs.', 'Connectez-vous pour explorer les APIs de messagerie.') }}
      </p>
      <NuxtLink
        to="/login"
        class="shrink-0 rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container hover:bg-rust-light"
      >
        {{ l('Sign in', 'Connexion') }}
      </NuxtLink>
    </section>

    <template v-else>
      <!-- 2. Bandeau de statut -->
      <section class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-steel-accent bg-charcoal-surface px-4 py-2.5">
        <div class="flex flex-wrap items-center gap-3">
          <div class="flex items-center gap-2 rounded-full border border-steel-accent bg-surface-dim px-2.5 py-0.5">
            <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            <span class="font-label-caps text-label-caps uppercase text-emerald-400">{{ l('Messaging engine active', 'Moteur de messagerie actif') }}</span>
          </div>
          <span class="font-code-inline font-body-sm text-body-sm text-text-muted">
            {{ usersCount.toLocaleString() }} {{ l('users registered', 'utilisateurs enregistrés') }}
          </span>
          <span class="text-steel-accent">•</span>
          <span class="font-code-inline font-body-sm text-body-sm text-text-muted">PostgreSQL · participants JSONB <code class="text-amber-spark">@></code></span>
          <span class="text-steel-accent">•</span>
          <span class="font-code-inline font-body-sm text-body-sm text-text-muted">canal <code class="text-amber-spark">conv:{id}</code></span>
        </div>
        <div class="flex items-center gap-2">
          <span class="rounded border border-steel-accent bg-surface-dim px-2.5 py-0.5 font-label-caps text-label-caps uppercase text-text-primary">
            {{ l('End-user JWT required', 'JWT utilisateur requis') }}
          </span>
        </div>
      </section>

      <!-- 3. KPI Cards -->
      <section class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" :aria-label="l('Messaging metrics', 'Métriques Messagerie')">
        <div class="flex flex-col gap-2 rounded-xl border border-steel-accent bg-surface-container-low p-4">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps text-text-muted">{{ l('Registered users', 'Utilisateurs enregistrés') }}</span>
            <span class="text-[16px] text-rust-light">👥</span>
          </div>
          <div class="flex items-baseline justify-between gap-2">
            <span class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ usersCount.toLocaleString() }}</span>
          </div>
        </div>
        <div class="flex flex-col gap-2 rounded-xl border border-steel-accent bg-surface-container-low p-4">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps text-text-muted">{{ l('Conversations', 'Conversations') }}</span>
            <span class="text-[16px] text-rust-light">💬</span>
          </div>
          <div class="flex items-baseline justify-between gap-2">
            <span class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ conversations.length }}</span>
            <span class="font-body-sm text-body-sm text-text-muted">conv:{id}</span>
          </div>
        </div>
        <div class="flex flex-col gap-2 rounded-xl border border-steel-accent bg-surface-container-low p-4">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps text-text-muted">{{ l('Messages', 'Messages') }}</span>
            <span class="text-[16px] text-rust-light">✉</span>
          </div>
          <div class="flex items-baseline justify-between gap-2">
            <span class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ totalMessages.toLocaleString() }}</span>
            <span class="font-body-sm text-body-sm text-text-muted">PostgreSQL JSONB</span>
          </div>
        </div>
        <div class="flex flex-col gap-2 rounded-xl border border-steel-accent bg-surface-container-low p-4">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps text-text-muted">{{ l('Online now', 'En ligne') }}</span>
            <span class="text-[16px] text-amber-spark">◉</span>
          </div>
          <div class="flex items-baseline justify-between gap-2">
            <span class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ onlineCount }}</span>
            <span class="font-body-sm text-body-sm text-amber-spark">WebSocket hub</span>
          </div>
        </div>
      </section>

      <!-- 4. Deux volets : conversations actives / présence + flux -->
      <section class="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <!-- Volet gauche : conversations actives -->
        <div class="flex flex-col overflow-hidden rounded-xl border border-steel-accent bg-surface-container-low lg:col-span-5">
          <div class="flex items-center justify-between border-b border-steel-accent p-4">
            <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Active Conversations', 'Conversations actives') }}</h2>
            <div class="flex items-center gap-2">
              <span class="rounded bg-charcoal-surface px-2 py-0.5 font-code-inline font-body-sm text-body-sm text-text-muted">{{ conversations.length }} {{ l('active', 'actives') }}</span>
              <button
                type="button"
                class="cursor-pointer rounded border border-steel-accent bg-code-surface px-2 py-1 font-label-sm text-label-sm text-text-muted hover:text-text-primary"
                @click="reloadLive"
              >⟳</button>
            </div>
          </div>
          <div v-if="liveError" class="m-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">{{ liveError }}</div>
          <div v-if="liveLoading" class="p-4 text-center font-body-sm text-body-sm text-text-muted">{{ l('Loading…', 'Chargement…') }}</div>
          <div v-else class="divide-y divide-steel-accent/60">
            <button
              v-for="c in conversations"
              :key="c.id"
              type="button"
              class="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors duration-150"
              :class="selectedConv === c.id ? 'border-l-2 border-rust-core bg-charcoal-surface/70' : 'border-l-2 border-transparent hover:bg-charcoal-surface/40'"
              @click="selectConversation(c.id)"
            >
              <div class="flex min-w-0 items-center gap-2.5">
                <span class="h-2 w-2 shrink-0 rounded-full" :class="c.messages > 0 ? 'animate-pulse bg-amber-spark' : 'bg-steel-accent'" />
                <div class="min-w-0">
                  <div class="truncate font-code-inline text-body-sm text-text-primary">conv:{{ c.id.slice(0, 12) }}…</div>
                  <div class="font-body-sm text-body-sm text-text-muted">
                    {{ c.participants.length }} {{ l('participants', 'participants') }} · {{ fmtTime(c.created_at) }}
                  </div>
                </div>
              </div>
              <span class="shrink-0 font-code-inline font-body-sm text-body-sm" :class="c.messages > 0 ? 'text-amber-spark' : 'text-text-muted'">
                {{ c.messages }} msg
              </span>
            </button>
            <div v-if="!conversations.length" class="p-4 text-center font-body-sm text-body-sm text-text-muted">
              {{
                l('No conversation yet — your app creates one via POST /v1/conversations.',
                  'Aucune conversation — votre app en crée via POST /v1/conversations.')
              }}
            </div>
          </div>
        </div>

        <!-- Volet droit : roster présence + flux de messages -->
        <div class="flex flex-col gap-6 lg:col-span-7">
          <!-- Roster présence -->
          <div class="overflow-hidden rounded-xl border border-steel-accent bg-surface-container-low">
            <div class="flex items-center justify-between border-b border-steel-accent bg-charcoal-base px-4 pt-3 pb-3">
              <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Presence Roster', 'Présence') }}</h2>
              <div class="flex items-center gap-1.5 pb-0">
                <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-spark" />
                <span class="font-label-caps text-label-caps text-text-muted">LIVE SYNC</span>
              </div>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full border-collapse text-left">
                <thead>
                  <tr class="border-b border-steel-accent bg-charcoal-base font-label-caps text-label-caps text-text-muted">
                    <th class="px-4 py-2.5">User / UID</th>
                    <th class="px-4 py-2.5">State</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-steel-accent/50 font-body-sm text-body-sm">
                  <tr v-for="p in presence.slice(0, 10)" :key="p.user_id" class="transition-colors duration-150 hover:bg-rust-core/5">
                    <td class="px-4 py-2.5">
                      <div class="font-medium text-text-primary">{{ shortId(p.user_id) }}</div>
                      <div class="font-code-inline text-[11px] text-text-muted">{{ p.user_id }}</div>
                    </td>
                    <td class="px-4 py-2.5">
                      <span
                        class="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-label-caps text-label-caps"
                        :class="p.online ? 'border-steel-accent bg-charcoal-surface text-amber-spark' : 'border-steel-accent bg-charcoal-base text-text-muted'"
                      >
                        <span class="h-1.5 w-1.5 rounded-full" :class="p.online ? 'bg-amber-spark' : 'bg-text-muted'" />
                        {{ p.online ? 'Online' : 'Offline' }}
                      </span>
                    </td>
                  </tr>
                  <tr v-if="!presence.length">
                    <td colspan="2" class="px-4 py-3 text-center font-body-sm text-body-sm text-text-muted">
                      {{ l('No user yet — users appear at first signup.', 'Aucun user — ils apparaissent à la première inscription.') }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p class="px-4 py-2 font-body-sm text-[11px] text-text-muted">
              {{
                l('V1: online state only (WebSocket open = online) — typing indicators and last_seen are on the V2 roadmap.',
                  'V1 : état en ligne uniquement (WebSocket ouvert = en ligne) — typing indicators et last_seen sont sur la roadmap V2.')
              }}
            </p>
          </div>

          <!-- Flux de messages de la conversation sélectionnée -->
          <div class="flex flex-col overflow-hidden rounded-xl border border-steel-accent bg-code-surface">
            <div class="flex items-center justify-between border-b border-steel-accent bg-charcoal-base px-4 py-3">
              <div class="flex items-center gap-2">
                <span class="text-[16px] text-amber-spark">🔐</span>
                <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Message Stream', 'Flux de messages') }}</h3>
                <span class="rounded border border-steel-accent bg-charcoal-surface px-2 py-0.5 font-label-caps text-label-caps uppercase text-amber-spark">
                  {{ selectedConv ? l('owner view', 'vue propriétaire') : l('select a conversation', 'sélectionnez une conversation') }}
                </span>
              </div>
              <span class="font-code-inline font-body-sm text-body-sm text-text-muted">JSONB · 100 {{ l('latest', 'derniers') }}</span>
            </div>
            <div class="flex flex-col gap-2.5 p-4 font-code-inline font-body-sm text-body-sm">
              <template v-if="selectedConv">
                <div v-for="m in messages.slice(0, 12)" :key="m.id" class="flex items-start gap-3">
                  <span class="shrink-0 text-text-muted">{{ fmtTime(m.created_at) }}</span>
                  <span class="shrink-0 text-rust-light">{{ shortId(m.sender_id) }}</span>
                  <span class="text-text-primary">{{ fmtPayload(m.data) }}</span>
                </div>
                <div v-if="!messages.length" class="text-center text-text-muted">
                  {{ l('No message in this conversation yet.', 'Aucun message dans cette conversation.') }}
                </div>
              </template>
              <div v-else class="py-2 text-center text-text-muted">
                {{
                  l('Select a conversation on the left to audit its messages (developer owner view).',
                    'Sélectionnez une conversation à gauche pour auditer ses messages (vue propriétaire développeur).')
                }}
              </div>
            </div>
            <div class="flex items-center justify-between border-t border-steel-accent bg-charcoal-base px-4 py-2.5">
              <code class="font-code-inline text-[11px] text-text-muted">GET /console/conversations/{id}/messages</code>
              <span class="font-body-sm text-[11px] text-text-muted">{{ l('developer owner view — bypasses participant isolation', 'vue propriétaire développeur — hors isolation participant') }}</span>
            </div>
          </div>
        </div>
      </section>
      <div class="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <!-- Présence -->
        <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md xl:col-span-5">
          <div class="mb-4 flex items-center gap-2.5">
            <span class="text-[18px] text-amber-spark">◉</span>
            <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Presence', 'Présence') }}</h2>
          </div>
          <p class="mb-4 font-body-md text-body-md text-text-muted">
            {{
              l('A user is online while a WebSocket is open under their identity — truth comes from the realtime hub (in-memory, V1 mono-instance). Presence resolves only users of YOUR project: unknown ids are absent from the response, never "online".',
                'Un utilisateur est en ligne tant qu’un WebSocket est ouvert sous son identité — la vérité vient du hub temps réel (en mémoire, V1 mono-instance). La présence ne résout que les users de VOTRE projet : les ids inconnus sont absents de la réponse, jamais « en ligne ».')
            }}
          </p>
          <div class="overflow-hidden rounded-lg border border-steel-accent bg-code-surface">
            <div class="flex items-center justify-between border-b border-steel-accent bg-charcoal-base px-3 py-2">
              <span class="font-code-inline text-[11px] text-text-muted">curl — GET /v1/presence</span>
              <button
                type="button"
                class="flex items-center gap-1.5 rounded border border-steel-accent bg-charcoal-surface px-2.5 py-1 font-label-md text-label-md text-text-primary transition-colors hover:border-rust-core"
                @click="copyText('presence', presenceCurl)"
              >
                <span class="font-code-inline text-[12px] text-amber-spark">{{ copiedKey === 'presence' ? '✓' : '⧉' }}</span>
                {{ copiedKey === 'presence' ? l('Copied', 'Copié') : l('Copy', 'Copier') }}
              </button>
            </div>
            <pre class="overflow-x-auto p-3 font-code-inline font-body-sm text-body-sm text-text-primary">{{ presenceCurl }}</pre>
          </div>
          <p class="mt-2 font-body-sm text-[11px] text-text-muted">
            {{
              l('Response: [{ user_id, online }] — ids outside the project are silently ignored.',
                'Réponse : [{ user_id, online }] — les ids hors projet sont silencieusement ignorés.')
            }}
          </p>
        </section>

        <!-- Référence API -->
        <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md xl:col-span-7">
          <div class="mb-4 flex items-center justify-between">
            <div class="flex items-center gap-2.5">
              <span class="text-[18px] text-rust-light">📨</span>
              <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Messaging API Reference', 'Référence API Messagerie') }}</h2>
            </div>
            <span class="font-label-caps text-label-caps text-text-muted">{{ l('api_key + user JWT required', 'api_key + JWT utilisateur requis') }}</span>
          </div>
          <div class="flex flex-col gap-2">
            <div
              v-for="ref in apiRefs"
              :key="ref.path + ref.method"
              class="flex items-start gap-2.5 rounded-lg border border-steel-accent/60 bg-code-surface p-2.5"
            >
              <span
                class="shrink-0 rounded px-2 py-0.5 font-code-inline text-[10px] font-semibold uppercase"
                :class="methodColor[ref.method] ?? 'bg-charcoal-base text-text-muted'"
              >{{ ref.method }}</span>
              <div class="flex min-w-0 flex-col gap-0.5">
                <code class="truncate font-code-inline font-body-sm text-text-primary">{{ ref.path }}</code>
                <span class="font-body-sm text-[11px] text-text-muted">{{ ref.description }}</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      <!-- 4. Canal temps réel conv:{id} -->
      <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
        <div class="mb-4 flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <span class="text-[18px] text-rust-light">⌨</span>
            <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Realtime Channel: conv:{id}', 'Canal temps réel : conv:{id}') }}</h2>
          </div>
          <button
            type="button"
            class="flex items-center gap-1.5 rounded border border-steel-accent bg-charcoal-surface px-2.5 py-1 font-label-md text-label-md text-text-primary transition-colors hover:border-rust-core"
            @click="copyText('ws', wsSnippet)"
          >
            <span class="font-code-inline text-[12px] text-amber-spark">{{ copiedKey === 'ws' ? '✓' : '⧉' }}</span>
            {{ copiedKey === 'ws' ? l('Copied', 'Copié') : l('Copy', 'Copier') }}
          </button>
        </div>
        <div class="overflow-hidden rounded-lg border border-steel-accent bg-code-surface">
          <div class="border-b border-steel-accent bg-charcoal-base px-3 py-2">
            <span class="font-code-inline text-[11px] text-text-muted">JavaScript — {{ l('subscribe to a conversation', 's’abonner à une conversation') }}</span>
          </div>
          <pre class="overflow-x-auto p-4 font-code-inline font-body-sm text-body-sm text-text-primary">{{ wsSnippet }}</pre>
        </div>
        <p class="mt-2 font-body-sm text-[11px] text-text-muted">
          {{
            l('Two event ops on the channel: "message" (new message) and "receipt" (a participant marked the conversation read). Same WebSocket hub as the Database realtime — subscribe with the conversation channel instead of a collection.',
              'Deux op d’événements sur le canal : « message » (nouveau message) et « receipt » (un participant a marqué la conversation lue). Même hub WebSocket que le temps réel Database — abonnez-vous au canal de la conversation au lieu d’une collection.')
          }}
        </p>
      </section>

      <!-- 5. Exemple création conversation -->
      <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
        <div class="mb-4 flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <span class="text-[18px] text-amber-spark">➕</span>
            <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Create a Conversation (curl)', 'Créer une conversation (curl)') }}</h2>
          </div>
          <button
            type="button"
            class="flex items-center gap-1.5 rounded border border-steel-accent bg-charcoal-surface px-2.5 py-1 font-label-md text-label-md text-text-primary transition-colors hover:border-rust-core"
            @click="copyText('conv', sendCurl)"
          >
            <span class="font-code-inline text-[12px] text-amber-spark">{{ copiedKey === 'conv' ? '✓' : '⧉' }}</span>
            {{ copiedKey === 'conv' ? l('Copied', 'Copié') : l('Copy', 'Copier') }}
          </button>
        </div>
        <div class="overflow-hidden rounded-lg border border-steel-accent bg-code-surface">
          <div class="border-b border-steel-accent bg-charcoal-base px-3 py-2">
            <span class="font-code-inline text-[11px] text-text-muted">bash — POST /v1/conversations</span>
          </div>
          <pre class="overflow-x-auto p-4 font-code-inline font-body-sm text-body-sm text-text-primary">{{ sendCurl }}</pre>
        </div>
        <p class="mt-2 font-body-sm text-[11px] text-text-muted">
          {{
            l('Validation: at least 2 DISTINCT participants, all users of the project — the sender is added automatically (deduplicated).',
              'Validation : au moins 2 participants DISTINCTS, tous users du projet — l’émetteur est ajouté automatiquement (dédupliqué).')
          }}
        </p>
      </section>

      <!-- 6. Flux temps réel -->
      <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
        <div class="mb-3 flex items-center gap-2.5">
          <span class="text-[18px] text-amber-spark">⚡</span>
          <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Realtime Delivery Flow', 'Flux de diffusion temps réel') }}</h2>
        </div>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div v-for="f in flow" :key="f.step" class="rounded-lg border border-steel-accent/60 bg-code-surface p-3">
            <div class="font-code-inline text-[10px] uppercase text-amber-spark">{{ f.step }}</div>
            <div class="mt-1 font-medium font-body-sm text-body-sm text-text-primary">{{ f.title }}</div>
            <div class="mt-1 font-body-sm text-[11px] text-text-muted">{{ f.text }}</div>
          </div>
        </div>
      </section>

      <!-- 7. Isolation & receipts -->
      <div class="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
          <div class="mb-3 flex items-center gap-2.5">
            <span class="text-[18px] text-amber-spark">🛡</span>
            <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Isolation Rules', 'Règles d’isolation') }}</h2>
          </div>
          <div class="flex flex-col gap-2">
            <div
              v-for="(r, i) in isolationRules"
              :key="i"
              class="flex items-start gap-2.5 rounded-lg border border-steel-accent/60 bg-code-surface p-2.5"
            >
              <span class="text-[14px]">{{ r.icon }}</span>
              <span class="font-body-sm text-body-sm text-text-muted">{{ r.text }}</span>
            </div>
          </div>
        </section>

        <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
          <div class="mb-3 flex items-center gap-2.5">
            <span class="text-[18px] text-rust-light">✓✓</span>
            <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Delivery & Read Receipts', 'Accusés de livraison & lecture') }}</h2>
          </div>
          <div class="flex flex-col gap-2 font-body-sm text-body-sm text-text-muted">
            <div class="rounded-lg border border-steel-accent/60 bg-code-surface p-2.5">
              <code class="font-code-inline text-amber-spark">POST /v1/conversations/{id}/read</code>
              <p class="mt-1">
                {{
                  l('Sets delivered_at (if absent) + read_at on every message not sent by you, then broadcasts a "receipt" event to participants.',
                    'Pose delivered_at (si absent) + read_at sur tous les messages qui ne viennent pas de vous, puis diffuse un événement « receipt » aux participants.')
                }}
              </p>
            </div>
            <div class="rounded-lg border border-steel-accent/60 bg-code-surface p-2.5">
              <code class="font-code-inline text-amber-spark">GET /v1/conversations/{id}/receipts</code>
              <p class="mt-1">
                {{
                  l('Returns receipts for YOUR OWN messages only — [{ message_id, user_id, delivered_at, read_at }].',
                    'Renvoie les accusés de VOS propres messages uniquement — [{ message_id, user_id, delivered_at, read_at }].')
                }}
              </p>
            </div>
            <div class="rounded-lg border border-steel-accent/60 bg-code-surface p-2.5">
              <code class="font-code-inline text-amber-spark">GET …/messages?limit=50&amp;before=&lt;created_at&gt;</code>
              <p class="mt-1">
                {{
                  l('Cursor pagination, newest first — pass the oldest created_at to load history.',
                    'Pagination curseur, du plus récent au plus ancien — passez le created_at le plus ancien pour charger l’historique.')
                }}
              </p>
            </div>
          </div>
        </section>
      </div>
    </template>
  </div>
</template>
