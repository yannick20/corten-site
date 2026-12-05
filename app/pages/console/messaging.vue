<script setup lang="ts">
definePageMeta({ layout: 'console' })

const { l } = useI18n()
const { apiBase, activeProject, isAuthenticated, usage } = useConsole()

useHead({ title: computed(() => l('Presence & Private Messaging — Corten Console', 'Présence & Messagerie privée — Console Corten')) })

// ---------------------------------------------------------------------------
// Référence API (copiables)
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
    description: l('Create a conversation (participants = user uuids).', 'Crée une conversation (participants = uuids utilisateurs).'),
  },
  {
    method: 'GET',
    path: '/v1/conversations',
    description: l('List conversations where the authenticated user is a participant.', 'Liste les conversations dont l’utilisateur authentifié est participant.'),
  },
  {
    method: 'POST',
    path: '/v1/conversations/{id}/messages',
    description: l('Send a private message to the conversation.', 'Envoie un message privé dans la conversation.'),
  },
  {
    method: 'GET',
    path: '/v1/conversations/{id}/messages',
    description: l('List the messages of the conversation.', 'Liste les messages de la conversation.'),
  },
  {
    method: 'GET',
    path: '/v1/presence?user_ids=…',
    description: l('Presence of users — online state from the realtime hub (project-isolated).', 'Présence des utilisateurs — état en ligne depuis le hub temps réel (isolé par projet).'),
  },
  {
    method: 'POST',
    path: '/v1/conversations/{id}/read',
    description: l('Mark the conversation as read up to now.', 'Marque la conversation comme lue jusqu’à maintenant.'),
  },
  {
    method: 'GET',
    path: '/v1/conversations/{id}/receipts',
    description: l('Delivery / read receipts per participant.', 'Accusés de livraison / lecture par participant.'),
  },
])

const methodColor: Record<string, string> = {
  POST: 'bg-emerald-400/15 text-emerald-400',
  GET: 'bg-rust-core/15 text-rust-light',
}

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
// Documents + users (nb réaliste depuis usage)
// ---------------------------------------------------------------------------
const usersCount = computed(() => usage.value?.users ?? 0)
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
          l('User-to-user private conversations with delivery / read receipts, and live presence powered by the WebSocket hub — all project-isolated.',
            'Conversations privées entre utilisateurs avec accusés de livraison / lecture, et présence en direct via le hub WebSocket — le tout isolé par projet.')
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
          <span class="font-body-sm font-code-inline text-body-sm text-text-muted">
            {{ usersCount.toLocaleString() }} {{ l('users registered', 'utilisateurs enregistrés') }}
          </span>
          <span class="text-steel-accent">•</span>
          <span class="font-body-sm text-body-sm text-text-muted">PostgreSQL · participants JSONB</span>
        </div>
        <div class="flex items-center gap-2">
          <span class="rounded border border-steel-accent bg-surface-dim px-2.5 py-0.5 font-label-caps text-label-caps uppercase text-text-primary">
            {{ l('End-user JWT required', 'JWT utilisateur requis') }}
          </span>
        </div>
      </section>

      <!-- 3. Deux colonnes : Présence / API reference -->
      <div class="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <!-- Présence -->
        <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md xl:col-span-5">
          <div class="mb-4 flex items-center gap-2.5">
            <span class="text-[18px] text-amber-spark">◉</span>
            <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Presence', 'Présence') }}</h2>
          </div>
          <p class="mb-4 font-body-md text-body-md text-text-muted">
            {{
              l('A user is online while a WebSocket is open under their identity. Presence resolves only users of YOUR project — unknown ids are silently reported offline (project isolation).',
                'Un utilisateur est en ligne tant qu’un WebSocket est ouvert sous son identité. La présence ne résout que les utilisateurs de VOTRE projet — les ids inconnus sont silencieusement hors ligne (isolation par projet).')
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
              l('Response: [{ user_id, online, last_seen? }] — only ids belonging to the project are resolved.',
                'Réponse : [{ user_id, online, last_seen? }] — seuls les ids appartenant au projet sont résolus.')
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
            <span class="font-label-caps text-label-caps text-text-muted">{{ l('user JWT required', 'JWT utilisateur requis') }}</span>
          </div>
          <div class="flex flex-col gap-2">
            <div
              v-for="ref in apiRefs"
              :key="ref.path + ref.method"
              class="flex items-center justify-between gap-3 rounded-lg border border-steel-accent/60 bg-code-surface p-2.5"
            >
              <div class="flex min-w-0 items-center gap-2.5">
                <span
                  class="shrink-0 rounded px-2 py-0.5 font-code-inline text-[10px] font-semibold uppercase"
                  :class="methodColor[ref.method] ?? 'bg-charcoal-base text-text-muted'"
                >{{ ref.method }}</span>
                <code class="truncate font-code-inline font-body-sm text-text-primary">{{ ref.path }}</code>
              </div>
              <span class="shrink-0 text-right font-body-sm text-[11px] text-text-muted">{{ ref.description }}</span>
            </div>
          </div>
          <p class="mt-3 font-body-sm text-[11px] text-text-muted">
            {{
              l('All endpoints require a project api_key AND an end-user JWT — the messaging is scoped to the authenticated user (participant isolation).',
                'Tous les endpoints exigent une api_key projet ET un JWT utilisateur final — la messagerie est scoppée sur l’utilisateur authentifié (isolation par participant).')
            }}
          </p>
        </section>
      </div>

      <!-- 4. Exemple création conversation -->
      <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
        <div class="mb-4 flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <span class="text-[18px] text-rust-light">⌨</span>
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
      </section>

      <!-- 5. Flux temps réel -->
      <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
        <div class="mb-3 flex items-center gap-2.5">
          <span class="text-[18px] text-amber-spark">⚡</span>
          <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Realtime Delivery Flow', 'Flux de diffusion temps réel') }}</h2>
        </div>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div class="rounded-lg border border-steel-accent/60 bg-code-surface p-3">
            <div class="font-code-inline text-[10px] uppercase text-amber-spark">1</div>
            <div class="mt-1 font-body-sm text-body-sm text-text-primary">{{ l('Client sends message', 'Le client envoie le message') }}</div>
            <div class="mt-1 font-body-sm text-[11px] text-text-muted">POST /v1/conversations/{id}/messages</div>
          </div>
          <div class="rounded-lg border border-steel-accent/60 bg-code-surface p-3">
            <div class="font-code-inline text-[10px] uppercase text-amber-spark">2</div>
            <div class="mt-1 font-body-sm text-body-sm text-text-primary">{{ l('Persisted in PostgreSQL', 'Persisté dans PostgreSQL') }}</div>
            <div class="mt-1 font-body-sm text-[11px] text-text-muted">{{ l('messages table — project isolated', 'table messages — isolé par projet') }}</div>
          </div>
          <div class="rounded-lg border border-steel-accent/60 bg-code-surface p-3">
            <div class="font-code-inline text-[10px] uppercase text-amber-spark">3</div>
            <div class="mt-1 font-body-sm text-body-sm text-text-primary">{{ l('Broadcast to participants', 'Diffusion aux participants') }}</div>
            <div class="mt-1 font-body-sm text-[11px] text-text-muted">{{ l('WebSocket hub — presence-aware', 'hub WebSocket — avec présence') }}</div>
          </div>
          <div class="rounded-lg border border-steel-accent/60 bg-code-surface p-3">
            <div class="font-code-inline text-[10px] uppercase text-amber-spark">4</div>
            <div class="mt-1 font-body-sm text-body-sm text-text-primary">{{ l('Receipts updated', 'Accusés mis à jour') }}</div>
            <div class="mt-1 font-body-sm text-[11px] text-text-muted">GET /v1/conversations/{id}/receipts</div>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>
