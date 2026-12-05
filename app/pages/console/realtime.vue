<script setup lang="ts">
definePageMeta({ layout: 'console' })

const { l } = useI18n()
const { apiBase, authedFetch, activeProject, fetchProjects, isAuthenticated, usage } = useConsole()

useHead({ title: computed(() => l('Realtime — Corten Console', 'Temps réel — Console Corten')) })

// ---------------------------------------------------------------------------
// Collections du projet = canaux temps réel
// ---------------------------------------------------------------------------
interface DocCollection {
  collection: string
  documents: number
}

const collections = ref<DocCollection[]>([])
const collectionsLoading = ref(false)
const collectionsError = ref<string | null>(null)

async function loadCollections() {
  if (!isAuthenticated.value || !activeProject.value) return
  collectionsLoading.value = true
  collectionsError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/collections?project=${encodeURIComponent(activeProject.value.id)}`)
    if (res.ok) {
      collections.value = (await res.json())?.data ?? []
    } else {
      collectionsError.value = `HTTP ${res.status}`
    }
  } catch {
    collectionsError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    collectionsLoading.value = false
  }
}

// ---------------------------------------------------------------------------
// WS peak / limites
// ---------------------------------------------------------------------------
const maxWs = computed(() => usage.value?.max_ws_connections ?? 200)
const wsPeak = computed(() => usage.value?.ws_peak ?? 0)
const wsPercent = computed(() => Math.min((wsPeak.value / maxWs.value) * 100, 100))

// ---------------------------------------------------------------------------
// Exemple client WebSocket (copie)
// ---------------------------------------------------------------------------
const wsSnippet = computed(() => {
  const chans = collections.value.slice(0, 2).map((c) => `"${c.collection}"`).join(', ') || '"posts"'
  return `const ws = new WebSocket("wss://api.corten.dev/v1/realtime?token=<api_key_or_jwt>");

ws.onopen = () => {
  ws.send(JSON.stringify({
    type: "subscribe",
    collections: [${chans}]
  }));
};

ws.onmessage = (event) => {
  const change = JSON.parse(event.data);
  // change: { collection, action: created|updated|deleted, doc }
  console.log(change.collection, change.action, change.doc);
};`
})
const snippetCopied = ref(false)
async function copySnippet() {
  try {
    await navigator.clipboard.writeText(wsSnippet.value)
    snippetCopied.value = true
    setTimeout(() => (snippetCopied.value = false), 1500)
  } catch { /* clipboard indisponible */ }
}

const cliCommand = computed(() =>
  `corten realtime status --project ${activeProject.value?.name || 'my-project'}`,
)
const cliCopied = ref(false)
async function copyCli() {
  try {
    await navigator.clipboard.writeText(cliCommand.value)
    cliCopied.value = true
    setTimeout(() => (cliCopied.value = false), 1500)
  } catch { /* clipboard indisponible */ }
}

onMounted(async () => {
  await fetchProjects()
  await loadCollections()
})
watch(() => activeProject.value?.id, () => loadCollections())
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- 1. Page Header -->
    <section class="flex flex-col gap-1.5">
      <div class="flex flex-wrap items-center gap-3">
        <span class="font-code-inline text-[22px] text-amber-spark">⚡</span>
        <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Realtime', 'Temps réel') }}</h1>
        <span
          v-if="activeProject"
          class="rounded border border-steel-accent bg-code-surface px-2 py-0.5 font-code-inline text-[11px] text-text-muted"
        >{{ activeProject.name }}</span>
      </div>
      <p class="max-w-2xl font-body-md text-body-md text-text-muted">
        {{
          l('Live document streaming over WebSocket — changes broadcast instantly from PostgreSQL LISTEN/NOTIFY to every subscribed client for',
            'Diffusion de documents en direct par WebSocket — chaque modification est diffusée instantanément depuis PostgreSQL LISTEN/NOTIFY vers tous les clients abonnés de')
        }}
        <span class="font-code-inline text-code-inline text-text-primary">{{ activeProject?.name || l('your project', 'votre projet') }}</span>.
      </p>
    </section>

    <!-- Non connecté -->
    <section
      v-if="!isAuthenticated"
      class="flex flex-col items-start justify-between gap-3 rounded-xl border border-rust-core/60 bg-rust-core/10 p-4 sm:flex-row sm:items-center"
    >
      <p class="font-body-md text-body-md text-text-primary">
        {{ l('Sign in to view realtime channels and usage.', 'Connectez-vous pour voir les canaux temps réel et leur usage.') }}
      </p>
      <NuxtLink
        to="/login"
        class="shrink-0 rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container hover:bg-rust-light"
      >
        {{ l('Sign in', 'Connexion') }}
      </NuxtLink>
    </section>

    <!-- État vide : aucun projet -->
    <section
      v-else-if="!activeProject"
      class="flex flex-col items-center gap-3 rounded-xl border border-steel-accent bg-charcoal-surface p-space-xl text-center shadow-md"
    >
      <span class="font-code-inline text-[28px] text-amber-spark">⚡</span>
      <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('No project selected', 'Aucun projet sélectionné') }}</h2>
      <p class="max-w-md font-body-md text-body-md text-text-muted">
        {{
          l('Realtime channels are attached to projects. Select a project to view them.',
            'Les canaux temps réel sont rattachés aux projets. Sélectionnez un projet pour les voir.')
        }}
      </p>
      <NuxtLink
        to="/console"
        class="rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container hover:bg-rust-light"
      >
        {{ l('Go to Projects', 'Aller aux projets') }}
      </NuxtLink>
    </section>

    <template v-else>
      <div v-if="collectionsError" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
        {{ collectionsError }}
      </div>

      <!-- 2. KPI Cards -->
      <section class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" :aria-label="l('Realtime metrics', 'Métriques Temps réel')">
        <div class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-5">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('WS peak (period)', 'Pic WS (période)') }}</span>
            <span class="text-[16px] text-amber-spark">⚡</span>
          </div>
          <div class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ wsPeak.toLocaleString() }}</div>
          <div class="h-1.5 w-full overflow-hidden rounded-full bg-charcoal-surface">
            <div
              class="h-full rounded-full transition-all duration-300"
              :class="wsPercent >= 75 ? 'bg-amber-spark' : 'bg-rust-core'"
              :style="{ width: `${Math.max(wsPercent, 1.5)}%` }"
            />
          </div>
          <span class="font-body-sm text-body-sm text-text-muted">/ {{ maxWs.toLocaleString() }} {{ l('concurrent', 'simultanés') }} ({{ wsPercent.toFixed(1) }}%)</span>
        </div>
        <div class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-5">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Channels', 'Canaux') }}</span>
            <span class="text-[16px] text-rust-light">▦</span>
          </div>
          <div class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ collections.length }}</div>
          <span class="font-body-sm text-body-sm text-text-muted">{{ l('live collections', 'collections en direct') }}</span>
        </div>
        <div class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-5">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Documents', 'Documents') }}</span>
            <span class="text-[16px] text-rust-light">▦</span>
          </div>
          <div class="font-code-inline font-headline-md text-headline-md text-text-primary">
            {{ collections.reduce((acc, c) => acc + c.documents, 0).toLocaleString() }}
          </div>
          <span class="font-body-sm text-body-sm text-text-muted">{{ l('streamed across channels', 'diffusés sur tous les canaux') }}</span>
        </div>
        <div class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-5">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Transport', 'Transport') }}</span>
            <span class="text-[16px] text-amber-spark">⚙</span>
          </div>
          <div class="font-code-inline font-headline-md text-headline-md text-text-primary">LISTEN/NOTIFY</div>
          <span class="font-body-sm text-body-sm text-text-muted">PostgreSQL {{ l('doc_change channel', 'canal doc_change') }}</span>
        </div>
      </section>

      <!-- 3. Canaux temps réel -->
      <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
        <div class="mb-4 flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <span class="text-[18px] text-amber-spark">▦</span>
            <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Live Channels', 'Canaux en direct') }}</h2>
          </div>
          <button
            type="button"
            class="cursor-pointer rounded border border-steel-accent bg-code-surface px-2.5 py-1 font-label-sm text-label-sm text-text-muted hover:text-text-primary"
            @click="loadCollections"
          >
            ⟳ {{ l('Refresh', 'Actualiser') }}
          </button>
        </div>

        <div v-if="collectionsLoading" class="rounded bg-code-surface p-4 text-center font-body-sm text-body-sm text-text-muted">
          {{ l('Loading…', 'Chargement…') }}
        </div>
        <template v-else>
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <div
              v-for="c in collections"
              :key="c.collection"
              class="flex items-center justify-between rounded-lg border border-steel-accent/60 bg-code-surface p-3"
            >
              <div class="flex items-center gap-2.5">
                <span class="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                <code class="font-code-inline font-medium text-body-sm text-text-primary">{{ c.collection }}</code>
              </div>
              <span class="rounded bg-charcoal-base px-1.5 py-0.5 font-code-inline text-[10px] text-text-muted">
                {{ c.documents }} {{ l('docs', 'docs') }}
              </span>
            </div>
            <div v-if="!collections.length" class="rounded bg-code-surface p-4 text-center font-body-sm text-body-sm text-text-muted sm:col-span-2 xl:col-span-3">
              {{
                l('No live channel yet — create a document to open its collection channel.',
                  'Aucun canal en direct — créez un document pour ouvrir le canal de sa collection.')
              }}
            </div>
          </div>
          <p class="mt-3 font-body-sm text-[11px] text-text-muted">
            {{
              l('Every channel streams created / updated / deleted events for its collection, with payload encryption respected.',
                'Chaque canal diffuse les événements created / updated / deleted de sa collection, en respectant le chiffrement du payload.')
            }}
          </p>
        </template>
      </section>

      <!-- 4. Client WebSocket -->
      <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
        <div class="mb-4 flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <span class="text-[18px] text-rust-light">⌨</span>
            <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Connect a Client (WebSocket)', 'Connecter un client (WebSocket)') }}</h2>
          </div>
          <button
            type="button"
            class="flex items-center gap-1.5 rounded border border-steel-accent bg-charcoal-surface px-2.5 py-1 font-label-md text-label-md text-text-primary transition-colors hover:border-rust-core"
            @click="copySnippet"
          >
            <span class="font-code-inline text-[12px] text-amber-spark">{{ snippetCopied ? '✓' : '⧉' }}</span>
            {{ snippetCopied ? l('Copied', 'Copié') : l('Copy', 'Copier') }}
          </button>
        </div>
        <div class="overflow-hidden rounded-lg border border-steel-accent bg-code-surface">
          <div class="border-b border-steel-accent bg-charcoal-base px-3 py-2">
            <span class="font-code-inline text-[11px] text-text-muted">JavaScript — {{ l('native WebSocket', 'WebSocket natif') }}</span>
          </div>
          <pre class="overflow-x-auto p-4 font-code-inline font-body-sm text-body-sm text-text-primary">{{ wsSnippet }}</pre>
        </div>
        <p class="mt-2 font-body-sm text-[11px] text-text-muted">
          {{
            l('Authentication: pass the project api_key or a user JWT as the token query parameter (browser WebSockets cannot send headers).',
              'Authentification : passez la api_key du projet ou un JWT utilisateur en paramètre token (les WebSockets navigateur ne peuvent pas envoyer de headers).')
          }}
        </p>
      </section>

      <!-- 5. CLI -->
      <section class="flex flex-col gap-3 rounded-xl border border-steel-accent bg-code-surface p-5">
        <div class="flex items-center gap-2">
          <span class="h-2 w-2 rounded-full bg-amber-spark" />
          <span class="font-label-caps text-label-caps text-text-muted">CLI QUICK-CHECK</span>
        </div>
        <pre class="overflow-x-auto font-code-inline font-body-sm text-body-sm text-text-primary"><span class="text-rust-light">$</span> {{ cliCommand }}</pre>
      </section>
    </template>
  </div>
</template>
