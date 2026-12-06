<script setup lang="ts">
definePageMeta({ layout: 'admin' })

const { l, locale } = useI18n()
const { apiBase, authedFetch } = useConsole()

useHead({ title: computed(() => l('Usage Metrics — Corten Admin', 'Métriques d’usage — Admin Corten')) })

interface AdminMetric {
  project_id: string
  project_name: string | null
  period: string
  requests: number
  documents: number
  storage_bytes: number
  pushes: number
  users: number
  ws_peak: number
}

const search = ref('')
const page = ref(1)
const pages = ref(1)
const total = ref(0)
const metrics = ref<AdminMetric[]>([])
const loading = ref(false)
const error = ref<string | null>(null)

async function loadMetrics() {
  loading.value = true
  error.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/admin/metrics?search=${encodeURIComponent(search.value)}&page=${page.value}&per_page=25`)
    if (res.ok) {
      const d = (await res.json())?.data ?? {}
      metrics.value = d.items ?? []
      page.value = d.page ?? 1
      pages.value = d.pages ?? 1
      total.value = d.total ?? 0
    } else {
      error.value = `HTTP ${res.status}`
    }
  } catch {
    error.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    loading.value = false
  }
}
onMounted(loadMetrics)
let debounce: ReturnType<typeof setTimeout> | undefined
watch(search, () => {
  clearTimeout(debounce)
  debounce = setTimeout(() => {
    page.value = 1
    loadMetrics()
  }, 400)
})

function fmtBytes(b: number) {
  if (b >= 1 << 30) return `${(b / (1 << 30)).toFixed(1)} GiB`
  if (b >= 1 << 20) return `${(b / (1 << 20)).toFixed(0)} MiB`
  return `${b} B`
}
function fmtNum(n: number) {
  return n.toLocaleString('fr-FR')
}
function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString(locale.value === 'fr' ? 'fr-FR' : 'en-US')
}

// ---------------------------------------------------------------------------
// Graphiques (depuis les items de la page — comparaison entre projets)
// ---------------------------------------------------------------------------
const maxRequests = computed(() => Math.max(...metrics.value.map((m) => m.requests), 1))
const maxStorage = computed(() => Math.max(...metrics.value.map((m) => m.storage_bytes), 1))
function projName(m: AdminMetric) {
  return m.project_name || m.project_id.slice(0, 8)
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- 1. Page Header -->
    <section class="flex flex-col gap-1.5">
      <div class="flex flex-wrap items-center gap-3">
        <span class="font-code-inline text-[22px] text-amber-spark">📊</span>
        <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Usage Metrics', 'Métriques d’usage') }}</h1>
        <span class="rounded border border-steel-accent bg-code-surface px-2 py-0.5 font-code-inline text-[11px] text-text-muted">/console/admin/metrics</span>
      </div>
      <p class="max-w-2xl font-body-md text-body-md text-text-muted">
        {{
          l('Per-project usage counters (usage_counters) for the latest period — requests, documents, storage, pushes, users and WebSocket peak.',
            'Compteurs d’usage par projet (usage_counters) pour la dernière période — requêtes, documents, stockage, push, users et pic WebSocket.')
        }}
      </p>
    </section>

    <!-- 2. Recherche -->
    <section class="flex flex-wrap items-center justify-between gap-3">
      <input
        v-model="search"
        type="text"
        :placeholder="l('Search by project name…', 'Rechercher par nom de projet…')"
        class="w-full max-w-sm rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary placeholder:text-text-muted/50 focus:border-rust-core focus:outline-none"
      >
      <button
        type="button"
        class="cursor-pointer rounded border border-steel-accent bg-code-surface px-2.5 py-1 font-label-sm text-label-sm text-text-muted hover:text-text-primary"
        @click="loadMetrics"
      >
        ⟳ {{ l('Refresh', 'Actualiser') }}
      </button>
    </section>

    <div v-if="error" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">{{ error }}</div>

    <!-- 3. Graphiques comparatifs -->
    <section class="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <!-- Top projets par requêtes -->
      <div class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
        <div class="mb-4 flex items-center gap-2.5">
          <span class="text-[18px] text-amber-spark">🏆</span>
          <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Requests by project', 'Requêtes par projet') }}</h2>
        </div>
        <div v-if="!metrics.length" class="rounded bg-code-surface p-4 text-center font-body-sm text-body-sm text-text-muted">
          {{ l('No usage recorded yet.', 'Aucun usage enregistré pour l’instant.') }}
        </div>
        <div v-else class="flex flex-col gap-2.5">
          <div v-for="m in metrics" :key="`req-${m.project_id}`" class="flex flex-col gap-1">
            <div class="flex items-center justify-between gap-2">
              <span class="truncate font-body-sm text-body-sm text-text-primary">{{ projName(m) }}</span>
              <span class="font-code-inline font-body-sm text-body-sm text-amber-spark">{{ fmtNum(m.requests) }}</span>
            </div>
            <div class="h-1.5 w-full overflow-hidden rounded-full bg-charcoal-base">
              <div
                class="h-full rounded-full bg-rust-core transition-all duration-300"
                :style="{ width: `${Math.max((m.requests / maxRequests) * 100, 2)}%` }"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- Stockage par projet -->
      <div class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
        <div class="mb-4 flex items-center gap-2.5">
          <span class="text-[18px] text-rust-light">💾</span>
          <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Storage by project', 'Stockage par projet') }}</h2>
        </div>
        <div v-if="!metrics.length" class="rounded bg-code-surface p-4 text-center font-body-sm text-body-sm text-text-muted">
          {{ l('No usage recorded yet.', 'Aucun usage enregistré pour l’instant.') }}
        </div>
        <div v-else class="flex flex-col gap-2.5">
          <div v-for="m in metrics" :key="`sto-${m.project_id}`" class="flex flex-col gap-1">
            <div class="flex items-center justify-between gap-2">
              <span class="truncate font-body-sm text-body-sm text-text-primary">{{ projName(m) }}</span>
              <span class="font-code-inline font-body-sm text-body-sm text-amber-spark">{{ fmtBytes(m.storage_bytes) }}</span>
            </div>
            <div class="h-1.5 w-full overflow-hidden rounded-full bg-charcoal-base">
              <div
                class="h-full rounded-full bg-amber-spark/80 transition-all duration-300"
                :style="{ width: `${Math.max((m.storage_bytes / maxStorage) * 100, 2)}%` }"
              />
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 4. Table -->

    <!-- 3. Table -->
    <section class="overflow-hidden rounded-xl border border-steel-accent bg-charcoal-surface shadow-md">
      <div class="overflow-x-auto">
        <table class="w-full border-collapse text-left">
          <thead>
            <tr class="border-b border-steel-accent bg-charcoal-base font-label-caps text-label-caps uppercase text-text-muted">
              <th class="px-4 py-2.5">{{ l('Project', 'Projet') }}</th>
              <th class="px-4 py-2.5">{{ l('Period', 'Période') }}</th>
              <th class="px-4 py-2.5">{{ l('Requests', 'Requêtes') }}</th>
              <th class="px-4 py-2.5">{{ l('Documents', 'Documents') }}</th>
              <th class="px-4 py-2.5">{{ l('Storage', 'Stockage') }}</th>
              <th class="px-4 py-2.5">Push</th>
              <th class="px-4 py-2.5">{{ l('Users', 'Users') }}</th>
              <th class="px-4 py-2.5">WS peak</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-steel-accent/50 font-body-sm text-body-sm">
            <tr v-for="m in metrics" :key="`${m.project_id}-${m.period}`" class="transition-colors hover:bg-rust-core/5">
              <td class="px-4 py-2.5">
                <div class="font-medium text-text-primary">{{ m.project_name || m.project_id.slice(0, 8) }}</div>
                <code class="font-code-inline text-[11px] text-text-muted">{{ m.project_id.slice(0, 8) }}…</code>
              </td>
              <td class="px-4 py-2.5 font-code-inline text-[11px] text-text-muted">{{ fmtDate(m.period) }}</td>
              <td class="px-4 py-2.5 font-code-inline text-amber-spark">{{ fmtNum(m.requests) }}</td>
              <td class="px-4 py-2.5 font-code-inline text-text-primary">{{ fmtNum(m.documents) }}</td>
              <td class="px-4 py-2.5 font-code-inline text-text-primary">{{ fmtBytes(m.storage_bytes) }}</td>
              <td class="px-4 py-2.5 font-code-inline text-text-primary">{{ fmtNum(m.pushes) }}</td>
              <td class="px-4 py-2.5 font-code-inline text-text-primary">{{ fmtNum(m.users) }}</td>
              <td class="px-4 py-2.5 font-code-inline text-text-primary">{{ fmtNum(m.ws_peak) }}</td>
            </tr>
            <tr v-if="!loading && !metrics.length">
              <td colspan="8" class="px-4 py-4 text-center font-body-sm text-body-sm text-text-muted">
                {{ l('No usage recorded yet.', 'Aucun usage enregistré pour l’instant.') }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <AdminPagination :page="page" :pages="pages" :total="total" :per-page="25" @change="(p: number) => { page = p; loadMetrics() }" />
    </section>
  </div>
</template>
