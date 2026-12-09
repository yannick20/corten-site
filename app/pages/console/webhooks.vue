<script setup lang="ts">
definePageMeta({ layout: 'console' })

const { l, locale } = useI18n()
const { apiBase, authedFetch } = useConsole()

useHead({ title: computed(() => l('Webhooks — Corten', 'Webhooks — Corten')) })

interface Endpoint {
  id: string
  url: string
  events: string[]
  active: boolean
  created_at: string
}
interface Delivery {
  id: string
  event: string
  status: string
  attempts: number
  last_status_code: number | null
  last_error: string | null
  created_at: string
}

const projects = ref<{ id: string; name: string }[]>([])
const projectId = ref('')
const endpoints = ref<Endpoint[]>([])
const loading = ref(false)
const error = ref<string | null>(null)

// Création
const showCreate = ref(false)
const newUrl = ref('')
const newEvents = ref('')
const creating = ref(false)
// Secret affiché une seule fois
const newSecret = ref<string | null>(null)

// Livraisons
const deliveriesOf = ref<string | null>(null)
const deliveries = ref<Delivery[]>([])
const deliveriesLoading = ref(false)

async function loadProjects() {
  try {
    const res = await authedFetch(`${apiBase.value}/console/projects`)
    if (res.ok) {
      projects.value = (await res.json())?.data ?? []
      if (projects.value.length) projectId.value = projects.value[0].id
    }
  } catch {
    error.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  }
}

async function loadEndpoints() {
  if (!projectId.value) return
  loading.value = true
  error.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/webhooks?project=${projectId.value}`)
    endpoints.value = res.ok ? ((await res.json())?.data ?? []) : []
    if (!res.ok) error.value = `HTTP ${res.status}`
  } catch {
    error.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    loading.value = false
  }
}
watch(projectId, loadEndpoints)
onMounted(loadProjects)

async function createEndpoint() {
  creating.value = true
  error.value = null
  try {
    const events = newEvents.value
      .split(',')
      .map((e) => e.trim())
      .filter(Boolean)
    const res = await authedFetch(`${apiBase.value}/console/webhooks?project=${projectId.value}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: newUrl.value.trim(), events }),
    })
    if (res.status === 201) {
      const d = (await res.json())?.data
      newSecret.value = d?.secret ?? null
      showCreate.value = false
      newUrl.value = ''
      newEvents.value = ''
      await loadEndpoints()
    } else if (res.status === 400) {
      const b = (await res.json()) as { message?: string }
      error.value = b.message ?? l('Invalid URL.', 'URL invalide.')
    } else {
      error.value = `HTTP ${res.status}`
    }
  } catch {
    error.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    creating.value = false
  }
}

async function deleteEndpoint(ep: Endpoint) {
  error.value = null
  try {
    const res = await authedFetch(
      `${apiBase.value}/console/webhooks/${ep.id}?project=${projectId.value}`,
      { method: 'DELETE' },
    )
    if (res.ok || res.status === 204) await loadEndpoints()
    else error.value = `HTTP ${res.status}`
  } catch {
    error.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  }
}

async function loadDeliveries(ep: Endpoint) {
  deliveriesOf.value = deliveriesOf.value === ep.id ? null : ep.id
  if (!deliveriesOf.value) return
  deliveriesLoading.value = true
  try {
    const res = await authedFetch(
      `${apiBase.value}/console/webhooks/${ep.id}/deliveries?project=${projectId.value}`,
    )
    deliveries.value = res.ok ? ((await res.json())?.data ?? []) : []
  } finally {
    deliveriesLoading.value = false
  }
}

function statusClass(status: string, code: number | null) {
  if (status === 'delivered') return 'text-emerald-400'
  if (status === 'pending') return 'text-amber-spark'
  return 'text-error'
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString(locale.value === 'fr' ? 'fr-FR' : 'en-US')
}
</script>

<template>
  <div class="flex flex-col gap-space-md">
    <header class="flex flex-wrap items-center justify-between gap-space-md">
      <div>
        <h1 class="font-headline-lg text-headline-lg text-text-primary">Webhooks</h1>
        <p class="font-body-sm text-body-sm text-text-muted">
          {{ l('Signed HTTP callbacks (HMAC-SHA256) on every data event.', 'Callbacks HTTP signés (HMAC-SHA256) à chaque événement data.') }}
        </p>
      </div>
      <div class="flex items-center gap-space-sm">
        <select
          v-model="projectId"
          class="rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-body-sm text-body-sm text-on-surface outline-none focus:border-amber-spark"
        >
          <option v-for="p in projects" :key="p.id" :value="p.id">{{ p.name }}</option>
        </select>
        <button
          type="button"
          class="cursor-pointer rounded-lg bg-primary px-space-md py-space-xs font-label-md text-label-md text-on-primary transition-opacity hover:opacity-90 disabled:opacity-50"
          :disabled="!projectId"
          @click="showCreate = true"
        >
          + {{ l('New webhook', 'Nouveau webhook') }}
        </button>
      </div>
    </header>

    <p v-if="error" class="rounded bg-error-container/40 px-space-sm py-space-xs font-body-sm text-body-sm text-error">{{ error }}</p>

    <div v-if="loading" class="font-body-md text-body-md text-text-muted">…</div>
    <div v-else-if="!endpoints.length" class="rounded-xl border border-dashed border-steel-accent p-space-xl text-center">
      <p class="font-body-md text-body-md text-text-muted">
        {{ l('No webhook yet — create one to receive data events.', 'Aucun webhook — créez-en un pour recevoir les événements data.') }}
      </p>
    </div>

    <div v-else class="flex flex-col gap-space-sm">
      <div
        v-for="ep in endpoints"
        :key="ep.id"
        class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-md shadow-sm"
      >
        <div class="flex flex-wrap items-center justify-between gap-space-sm">
          <div class="min-w-0">
            <p class="truncate font-code-inline text-code-inline text-on-surface">{{ ep.url }}</p>
            <p class="mt-0.5 font-body-sm text-body-sm text-text-muted">
              <span v-for="e in ep.events" :key="e" class="mr-1 rounded bg-surface-container-high px-1.5 py-0.5 font-code-inline text-code-inline text-amber-spark">{{ e }}</span>
            </p>
          </div>
          <div class="flex items-center gap-space-sm">
            <button
              type="button"
              class="cursor-pointer rounded-lg border border-steel-accent px-2 py-1 font-label-sm text-label-sm text-on-surface-variant hover:text-on-surface"
              @click="loadDeliveries(ep)"
            >
              {{ deliveriesOf === ep.id ? l('Hide deliveries', 'Masquer les livraisons') : l('Deliveries', 'Livraisons') }}
            </button>
            <button
              type="button"
              class="cursor-pointer rounded-lg border border-error/50 px-2 py-1 font-label-sm text-label-sm text-error hover:bg-error-container/30"
              @click="deleteEndpoint(ep)"
            >
              {{ l('Delete', 'Supprimer') }}
            </button>
          </div>
        </div>

        <div v-if="deliveriesOf === ep.id" class="mt-space-sm rounded-lg bg-surface-container-lowest p-space-sm">
          <div v-if="deliveriesLoading" class="font-body-sm text-body-sm text-text-muted">…</div>
          <p v-else-if="!deliveries.length" class="font-body-sm text-body-sm text-text-muted">
            {{ l('No deliveries yet.', 'Aucune livraison pour le moment.') }}
          </p>
          <div v-else class="flex flex-col gap-1">
            <div v-for="d in deliveries" :key="d.id" class="flex items-center justify-between gap-2 font-body-sm text-body-sm">
              <span class="font-code-inline text-code-inline text-on-surface-variant">{{ d.event }}</span>
              <span :class="statusClass(d.status, d.last_status_code)">
                {{ d.status }}<template v-if="d.last_status_code"> · {{ d.last_status_code }}</template><template v-if="d.attempts > 1"> · ×{{ d.attempts }}</template>
              </span>
              <span class="text-text-muted">{{ fmtDate(d.created_at) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal création -->
    <Teleport to="body">
      <div
        v-if="showCreate"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-space-lg"
        @click.self="showCreate = false"
      >
        <div class="w-full max-w-lg rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-xl">
          <h2 class="mb-space-sm font-headline-md text-headline-md text-text-primary">
            {{ l('New webhook', 'Nouveau webhook') }}
          </h2>
          <div class="flex flex-col gap-space-sm">
            <label class="font-label-sm text-label-sm text-text-muted">URL (https)</label>
            <input
              v-model="newUrl"
              placeholder="https://chez-moi.com/hooks/corten"
              class="rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-code-inline text-code-inline text-on-surface outline-none focus:border-amber-spark"
            />
            <label class="font-label-sm text-label-sm text-text-muted">
              {{ l('Events (comma-separated)', 'Événements (séparés par des virgules)') }}
            </label>
            <input
              v-model="newEvents"
              placeholder="notes:created, orders:*  —  or  *"
              class="rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-code-inline text-code-inline text-on-surface outline-none focus:border-amber-spark"
            />
            <button
              type="button"
              :disabled="creating || !newUrl.trim()"
              class="mt-1 cursor-pointer rounded-lg bg-primary px-space-md py-space-xs font-label-md text-label-md text-on-primary disabled:opacity-50"
              @click="createEndpoint"
            >
              {{ creating ? '…' : l('Create', 'Créer') }}
            </button>
          </div>
        </div>
      </div>

      <!-- Secret : affiché UNE fois -->
      <div
        v-if="newSecret"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-space-lg"
      >
        <div class="w-full max-w-lg rounded-xl border border-amber-spark/50 bg-charcoal-surface p-space-lg shadow-xl">
          <h2 class="mb-space-xs font-headline-md text-headline-md text-amber-spark">
            ⚠ {{ l('Save this secret now — shown only once', 'Sauvegardez ce secret maintenant — affiché une seule fois') }}
          </h2>
          <p class="mb-space-sm font-body-sm text-body-sm text-text-muted">
            {{ l('Verify deliveries with X-Corten-Signature: HMAC-SHA256(secret, "<t>.<body>").', 'Vérifiez les livraisons avec X-Corten-Signature : HMAC-SHA256(secret, « <t>.<body> »).') }}
          </p>
          <code class="block break-all rounded-lg bg-surface-container-lowest p-space-sm font-code-inline text-code-inline text-on-surface">{{ newSecret }}</code>
          <button
            type="button"
            class="mt-space-md cursor-pointer rounded-lg border border-steel-accent px-space-md py-space-xs font-label-md text-label-md text-on-surface-variant hover:text-on-surface"
            @click="newSecret = null"
          >
            {{ l('Done', 'Terminé') }}
          </button>
        </div>
      </div>
    </Teleport>
  </div>
</template>
