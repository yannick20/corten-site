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
// Métriques GLOBALES du système (tous projets confondus) : séries par période
// ---------------------------------------------------------------------------
interface HistoryPoint {
  period: string
  requests: number
  documents: number
  storage_bytes: number
  pushes: number
}

const history = ref<HistoryPoint[]>([])
const globalLoading = ref(false)

async function loadHistory() {
  globalLoading.value = true
  try {
    const res = await authedFetch(`${apiBase.value}/console/admin/stats/history`)
    if (res.ok) history.value = (await res.json())?.data ?? []
  } catch { /* silencieux : les graphiques sont best-effort */ } finally {
    globalLoading.value = false
  }
}

const metric = ref<'requests' | 'pushes' | 'documents'>('requests')
const METRICS = computed(() => [
  { key: 'requests' as const, label: l('Requests', 'Requêtes') },
  { key: 'pushes' as const, label: 'Push' },
  { key: 'documents' as const, label: l('Documents', 'Documents') },
])

const bars = computed(() => {
  const max = Math.max(...history.value.map((h) => h[metric.value]), 1)
  return history.value.map((h) => ({
    period: h.period,
    value: h[metric.value],
    heightPct: Math.max((h[metric.value] / max) * 100, 2),
    label: new Date(`${h.period}T00:00`).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }),
  }))
})

const linePoints = computed(() => {
  const pts = history.value
  if (pts.length < 2) return ''
  const max = Math.max(...pts.map((h) => h.requests), 1)
  return pts
    .map((h, i) => `${((i / (pts.length - 1)) * 100).toFixed(2)},${(100 - (h.requests / max) * 100).toFixed(2)}`)
    .join(' ')
})
const lineMax = computed(() => Math.max(...history.value.map((h) => h.requests), 1))

const totals = computed(() => ({
  requests: history.value.reduce((a, h) => a + h.requests, 0),
  documents: history.value.reduce((a, h) => a + h.documents, 0),
  storage: Math.max(...history.value.map((h) => h.storage_bytes), 0),
  pushes: history.value.reduce((a, h) => a + h.pushes, 0),
}))

onMounted(loadHistory)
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

    <!-- 3. Métriques GLOBALES du système -->
    <section class="flex flex-col gap-6">
      <!-- KPI globaux (tous projets confondus) -->
      <div class="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <div class="flex flex-col gap-1.5 rounded-xl border border-steel-accent bg-charcoal-surface p-4">
          <span class="font-label-caps text-label-caps text-text-muted">{{ l('Total requests', 'Requêtes totales') }}</span>
          <span class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ fmtNum(totals.requests) }}</span>
          <span class="font-body-sm text-[11px] text-text-muted">{{ history.length }} {{ l('periods', 'périodes') }}</span>
        </div>
        <div class="flex flex-col gap-1.5 rounded-xl border border-steel-accent bg-charcoal-surface p-4">
          <span class="font-label-caps text-label-caps text-text-muted">{{ l('Total documents', 'Documents totaux') }}</span>
          <span class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ fmtNum(totals.documents) }}</span>
          <span class="font-body-sm text-[11px] text-text-muted">JSONB</span>
        </div>
        <div class="flex flex-col gap-1.5 rounded-xl border border-steel-accent bg-charcoal-surface p-4">
          <span class="font-label-caps text-label-caps text-text-muted">{{ l('Peak storage', 'Stockage max') }}</span>
          <span class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ fmtBytes(totals.storage) }}</span>
          <span class="font-body-sm text-[11px] text-text-muted">{{ l('single period peak', 'pic d’une période') }}</span>
        </div>
        <div class="flex flex-col gap-1.5 rounded-xl border border-steel-accent bg-charcoal-surface p-4">
          <span class="font-label-caps text-label-caps text-text-muted">{{ l('Total pushes', 'Push totaux') }}</span>
          <span class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ fmtNum(totals.pushes) }}</span>
          <span class="font-body-sm text-[11px] text-text-muted">Web Push</span>
        </div>
      </div>
      <div class="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <!-- Barres globales : métrique commutable par période -->
        <div class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-2.5">
              <span class="text-[18px] text-amber-spark">🌐</span>
              <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('System usage per period', 'Usage système par période') }}</h2>
            </div>
            <div class="flex items-center gap-1.5">
              <button
                v-for="m in METRICS"
                :key="m.key"
                type="button"
                class="cursor-pointer rounded border px-2 py-1 font-label-sm text-label-sm transition-colors"
                :class="metric === m.key
                  ? 'border-rust-core bg-rust-core/15 text-rust-light'
                  : 'border-steel-accent bg-charcoal-base text-text-muted hover:text-text-primary'"
                @click="metric = m.key"
              >
                {{ m.label }}
              </button>
            </div>
          </div>
          <div v-if="!bars.length" class="rounded bg-code-surface p-4 text-center font-body-sm text-body-sm text-text-muted">
            {{ l('No usage recorded yet.', 'Aucun usage enregistré pour l’instant.') }}
          </div>
          <div v-else class="flex h-48 items-end gap-2">
            <div
              v-for="b in bars"
              :key="b.period"
              class="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
            >
              <span class="font-code-inline text-[11px] text-text-primary">{{ fmtNum(b.value) }}</span>
              <div
                class="w-full max-w-14 rounded-t bg-rust-core/80 transition-all duration-300 hover:bg-rust-light"
                :style="{ height: `${b.heightPct}%` }"
              />
              <span class="font-code-inline text-[10px] text-text-muted">{{ b.label }}</span>
            </div>
          </div>
        </div>

        <!-- Courbe globale : requêtes dans le temps -->
        <div class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
          <div class="mb-4 flex items-center justify-between">
            <div class="flex items-center gap-2.5">
              <span class="text-[18px] text-rust-light">📈</span>
              <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Global requests trend', 'Tendance globale des requêtes') }}</h2>
            </div>
            <span class="font-code-inline text-[11px] text-text-muted">max {{ fmtNum(lineMax) }}</span>
          </div>
          <div v-if="history.length < 2" class="rounded bg-code-surface p-4 text-center font-body-sm text-body-sm text-text-muted">
            {{ l('Need at least 2 periods to draw the trend.', 'Il faut au moins 2 périodes pour tracer la tendance.') }}
          </div>
          <div v-else class="relative h-48">
            <svg class="h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              <defs>
                <linearGradient id="metrics-req-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#E8734A" stop-opacity="0.35" />
                  <stop offset="100%" stop-color="#E8734A" stop-opacity="0" />
                </linearGradient>
              </defs>
              <polygon points="0,100 {{ linePoints }} 100,100" fill="url(#metrics-req-fill)" />
              <polyline :points="linePoints" fill="none" stroke="#E8734A" stroke-width="1.5" vector-effect="non-scaling-stroke" />
            </svg>
            <div class="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between px-1">
              <span
                v-for="h in history"
                :key="h.period"
                class="font-code-inline text-[10px] text-text-muted"
              >{{ new Date(`${h.period}T00:00`).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }) }}</span>
            </div>
          </div>
          <p class="mt-2 font-body-sm text-[11px] text-text-muted">
            {{ l('All platform projects aggregated — global usage metrics.', 'Tous les projets de la plateforme agrégés — métriques d’usage globales.') }}
          </p>
        </div>
      </div>

    </section>

    <!-- 4. Détail par projet -->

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
