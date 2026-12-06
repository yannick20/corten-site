<script setup lang="ts">
definePageMeta({ layout: 'admin' })

const { l, locale } = useI18n()
const { apiBase, authedFetch } = useConsole()

useHead({ title: computed(() => l('Usage Metrics — Corten Admin', 'Métriques d’usage — Admin Corten')) })

interface AdminMetric {
  project_id: string
  project_name: string | null
  plan_code: string | null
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
const projectHistory = ref<HistoryPoint[]>([])
const globalLoading = ref(false)

// Plans (limites) pour l'inspecteur de quotas + projet sélectionné
interface AdminPlan {
  code: string
  max_requests: number
  max_documents: number
  max_storage_bytes: number
  max_users: number
  max_pushes: number
  max_ws_connections: number
}
const plans = ref<AdminPlan[]>([])
const selected = ref<AdminMetric | null>(null)

// Sélecteur de projet (filtre la table via la recherche par nom)
interface AdminProjectLite {
  id: string
  name: string
}
const projectOptions = ref<AdminProjectLite[]>([])
const selectedProjectName = ref('')

async function loadProjectOptions() {
  try {
    const res = await authedFetch(`${apiBase.value}/console/admin/projects?per_page=100`)
    if (res.ok) {
      const d = (await res.json())?.data ?? {}
      projectOptions.value = (d.items ?? []).map((p: { name: string }) => ({ id: p.id, name: p.name }))
    }
  } catch { /* best-effort */ }
}

// Le sélecteur NE touche PAS à la table « Top projets par usage » :
// il filtre uniquement KPI, graphiques et inspecteur (séries du projet).
async function onProjectFilter(name: string) {
  selectedProjectName.value = name
  await loadHistory(name)
  const match = metrics.value.find((m) => m.project_name === name)
  selected.value = match ?? null
}

function selectProject(m: AdminMetric) {
  selected.value = m
}

function planOf(m: AdminMetric | null): AdminPlan | undefined {
  if (!m?.plan_code) return undefined
  return plans.value.find((p) => p.code === m.plan_code)
}

function pct(value: number, max?: number) {
  if (!max || max <= 0) return 0
  return Math.min((value / max) * 100, 100)
}

// Séries doubles (requests rust / pushes ambre) pour le graphique mockup
const maxRequestsSeries = computed(() => Math.max(...displayHistory.value.map((h) => h.requests), 1))
const maxPushesSeries = computed(() => Math.max(...displayHistory.value.map((h) => h.pushes), 1))

function seriesPoints(key: 'requests' | 'pushes', max: number) {
  const pts = displayHistory.value
  if (pts.length < 2) return { line: '', area: '' }
  const W = 720
  const H = 180
  const line = pts
    .map((h, i) => {
      const x = (i / (pts.length - 1)) * W
      const y = H - (h[key] / max) * (H - 20)
      return `${x.toFixed(0)},${y.toFixed(0)}`
    })
    .join(' L')
  return { line: `M${line}`, area: `M${line} L${W},${H} L0,${H} Z` }
}

const requestsSeries = computed(() => seriesPoints('requests', maxRequestsSeries.value))
const pushesSeries = computed(() => seriesPoints('pushes', maxPushesSeries.value))

async function loadHistory(project = '') {
  globalLoading.value = true
  try {
    const [r1, r2] = await Promise.all([
      authedFetch(`${apiBase.value}/console/admin/stats/history?search=${encodeURIComponent(project)}`),
      authedFetch(`${apiBase.value}/console/admin/plans`),
    ])
    const d = (await r1.json())?.data ?? []
    if (project) projectHistory.value = d
    else history.value = d
    if (r2.ok) plans.value = (await r2.json())?.data ?? []
  } catch { /* silencieux : les graphiques sont best-effort */ } finally {
    globalLoading.value = false
  }
}

// Séries affichées : filtrées par projet si un projet est sélectionné, sinon global
const displayHistory = computed(() => (selectedProjectName.value ? projectHistory.value : history.value))

const metric = ref<'requests' | 'pushes' | 'documents'>('requests')
const METRICS = computed(() => [
  { key: 'requests' as const, label: l('Requests', 'Requêtes') },
  { key: 'pushes' as const, label: 'Push' },
  { key: 'documents' as const, label: l('Documents', 'Documents') },
])

const bars = computed(() => {
  const max = Math.max(...displayHistory.value.map((h) => h[metric.value]), 1)
  return displayHistory.value.map((h) => ({
    period: h.period,
    value: h[metric.value],
    heightPct: Math.max((h[metric.value] / max) * 100, 2),
    label: new Date(`${h.period}T00:00`).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }),
  }))
})

const linePoints = computed(() => {
  const pts = displayHistory.value
  if (pts.length < 2) return ''
  const max = Math.max(...pts.map((h) => h.requests), 1)
  return pts
    .map((h, i) => `${((i / (pts.length - 1)) * 100).toFixed(2)},${(100 - (h.requests / max) * 100).toFixed(2)}`)
    .join(' ')
})
const lineMax = computed(() => Math.max(...displayHistory.value.map((h) => h.requests), 1))

const totals = computed(() => ({
  requests: displayHistory.value.reduce((a, h) => a + h.requests, 0),
  documents: displayHistory.value.reduce((a, h) => a + h.documents, 0),
  storage: Math.max(...displayHistory.value.map((h) => h.storage_bytes), 0),
  pushes: displayHistory.value.reduce((a, h) => a + h.pushes, 0),
}))

onMounted(() => {
  loadHistory()
  loadProjectOptions()
})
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
      <div class="flex items-center gap-2">
        <select
          :value="selectedProjectName"
          class="cursor-pointer rounded-lg border border-steel-accent bg-code-surface px-2.5 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
          :aria-label="l('Filter by project', 'Filtrer par projet')"
          @change="onProjectFilter(($event.target as HTMLSelectElement).value)"
        >
          <option value="">🌐 {{ l('All projects', 'Tous les projets') }}</option>
          <option v-for="p in projectOptions" :key="p.id" :value="p.name">{{ p.name }}</option>
        </select>
        <button
          type="button"
          class="cursor-pointer rounded border border-steel-accent bg-code-surface px-2.5 py-1 font-label-sm text-label-sm text-text-muted hover:text-text-primary"
          @click="loadMetrics"
        >
          ⟳ {{ l('Refresh', 'Actualiser') }}
        </button>
      </div>
    </section>

    <div v-if="error" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">{{ error }}</div>

    <!-- 3. KPI globaux -->
    <section class="grid grid-cols-2 gap-4 xl:grid-cols-4">
      <div class="flex flex-col gap-1.5 rounded-xl border border-steel-accent bg-charcoal-surface p-4">
        <div class="mb-2 flex items-center justify-between">
          <span class="font-label-md text-label-md text-text-muted">{{ l('Total requests', 'Requêtes totales') }}</span>
          <span class="text-[14px] text-amber-spark">⚡</span>
        </div>
        <div class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ fmtNum(totals.requests) }}</div>
        <div class="mt-2 font-body-sm text-[11px] text-text-muted">{{ history.length }} {{ l('periods', 'périodes') }}</div>
      </div>
      <div class="flex flex-col gap-1.5 rounded-xl border border-steel-accent bg-charcoal-surface p-4">
        <div class="mb-2 flex items-center justify-between">
          <span class="font-label-md text-label-md text-text-muted">{{ l('Total documents', 'Documents totaux') }}</span>
          <span class="text-[14px] text-text-muted">▦</span>
        </div>
        <div class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ fmtNum(totals.documents) }}</div>
        <div class="mt-2 font-body-sm text-[11px] text-text-muted">JSONB</div>
      </div>
      <div class="flex flex-col gap-1.5 rounded-xl border border-steel-accent bg-charcoal-surface p-4">
        <div class="mb-2 flex items-center justify-between">
          <span class="font-label-md text-label-md text-text-muted">{{ l('Peak storage', 'Stockage max') }}</span>
          <span class="text-[14px] text-text-muted">▤</span>
        </div>
        <div class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ fmtBytes(totals.storage) }}</div>
        <div class="mt-2 font-body-sm text-[11px] text-text-muted">{{ l('single period peak', 'pic d’une période') }}</div>
      </div>
      <div class="flex flex-col gap-1.5 rounded-xl border border-steel-accent bg-charcoal-surface p-4">
        <div class="mb-2 flex items-center justify-between">
          <span class="font-label-md text-label-md text-text-muted">{{ l('Total pushes', 'Push totaux') }}</span>
          <span class="text-[14px] text-rust-light">🔔</span>
        </div>
        <div class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ fmtNum(totals.pushes) }}</div>
        <div class="mt-2 font-body-sm text-[11px] text-rust-light">Web Push</div>
      </div>
    </section>

    <!-- 4. Deux colonnes : trafic global + table sélectionnable / inspecteur quotas -->
    <section class="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
      <!-- Gauche (8) -->
      <div class="flex flex-col gap-6 xl:col-span-8">
        <!-- Graphique SVG double série (mockup : aires rust/ambre + grille) -->
        <div class="rounded-xl border border-steel-accent bg-charcoal-surface p-5">
          <div class="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Global traffic & consumption', 'Trafic global & consommation') }}</h2>
              <p class="mt-0.5 font-body-sm text-body-sm text-text-muted">
                {{ l('Requests and Web Push aggregated across all projects, per period', 'Requêtes et Web Push agrégés de tous les projets, par période') }}
              </p>
            </div>
            <span class="inline-flex items-center gap-1.5 rounded border border-steel-accent bg-code-surface px-2 py-0.5 font-label-caps text-label-caps text-amber-spark">
              <span class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
              LIVE SYNC
            </span>
          </div>
          <!-- Légende -->
          <div class="mb-4 flex flex-wrap items-center gap-5 font-body-sm text-body-sm">
            <div class="flex items-center gap-2">
              <span class="h-2.5 w-2.5 rounded-sm bg-rust-core" />
              <span class="text-text-primary">{{ l('Requests', 'Requêtes') }}</span>
            </div>
            <div class="flex items-center gap-2">
              <span class="h-2.5 w-2.5 rounded-sm bg-amber-spark" />
              <span class="text-text-primary">Web Push</span>
            </div>
          </div>
          <div class="rounded-lg border border-steel-accent bg-code-surface p-4">
            <div v-if="history.length < 2" class="p-4 text-center font-body-sm text-body-sm text-text-muted">
              {{ l('Need at least 2 periods to draw the chart.', 'Il faut au moins 2 périodes pour tracer le graphique.') }}
            </div>
            <div v-else class="relative h-56 w-full">
              <svg class="h-full w-full overflow-visible" viewBox="0 0 720 200" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="rustGrad" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stop-color="#C0512F" stop-opacity="0.45" />
                    <stop offset="100%" stop-color="#C0512F" stop-opacity="0.02" />
                  </linearGradient>
                  <linearGradient id="amberGrad" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stop-color="#F2A65A" stop-opacity="0.3" />
                    <stop offset="100%" stop-color="#F2A65A" stop-opacity="0" />
                  </linearGradient>
                </defs>
                <line stroke="#4A4A52" stroke-dasharray="3 3" stroke-opacity="0.35" x1="0" x2="720" y1="30" y2="30" />
                <line stroke="#4A4A52" stroke-dasharray="3 3" stroke-opacity="0.35" x1="0" x2="720" y1="80" y2="80" />
                <line stroke="#4A4A52" stroke-dasharray="3 3" stroke-opacity="0.35" x1="0" x2="720" y1="130" y2="130" />
                <line stroke="#4A4A52" stroke-opacity="0.6" x1="0" x2="720" y1="180" y2="180" />
                <path :d="pushesSeries.area" fill="url(#amberGrad)" />
                <path :d="pushesSeries.line" fill="none" stroke="#F2A65A" stroke-width="2" vector-effect="non-scaling-stroke" />
                <path :d="requestsSeries.area" fill="url(#rustGrad)" />
                <path :d="requestsSeries.line" fill="none" stroke="#E8734A" stroke-width="2.5" vector-effect="non-scaling-stroke" />
              </svg>
            </div>
            <div class="mt-2 flex items-center justify-between font-code-inline font-body-sm text-[11px] text-text-muted">
              <span v-for="b in bars" :key="b.period">{{ b.label }}</span>
            </div>
          </div>
        </div>

        <!-- Table top projets (lignes sélectionnables) -->
        <div class="overflow-hidden rounded-xl border border-steel-accent bg-charcoal-surface">
          <div class="flex items-center justify-between border-b border-steel-accent px-5 py-4">
            <div>
              <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Top projects by usage', 'Top projets par usage') }}</h2>
              <p class="mt-0.5 font-body-sm text-body-sm text-text-muted">
                {{ l('Select a row to inspect its quota utilization', 'Sélectionnez une ligne pour inspecter son utilisation de quota') }}
              </p>
            </div>
            <span class="font-code-inline font-body-sm text-body-sm text-text-muted">
              {{ l('page', 'page') }} {{ page }}/{{ pages }} · {{ total }} {{ l('projects', 'projets') }}
            </span>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full border-collapse text-left">
              <thead>
                <tr class="border-b border-steel-accent bg-charcoal-base font-label-caps text-label-caps uppercase text-text-muted">
                  <th class="px-4 py-3">{{ l('Project', 'Projet') }}</th>
                  <th class="px-4 py-3">{{ l('Requests', 'Requêtes') }}</th>
                  <th class="px-4 py-3">{{ l('Documents', 'Documents') }}</th>
                  <th class="px-4 py-3">{{ l('Storage', 'Stockage') }}</th>
                  <th class="px-4 py-3">{{ l('Quota req.', 'Quota req.') }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-steel-accent font-body-md text-body-md">
                <tr
                  v-for="m in metrics"
                  :key="m.project_id"
                  class="cursor-pointer transition-colors"
                  :class="selected?.project_id === m.project_id
                    ? 'border-l-2 border-l-rust-core bg-charcoal-base'
                    : 'hover:bg-charcoal-base'"
                  @click="selectProject(m)"
                >
                  <td class="px-4 py-3">
                    <div class="font-semibold" :class="selected?.project_id === m.project_id ? 'text-rust-light' : 'text-text-primary'">
                      {{ m.project_name || m.project_id.slice(0, 8) }}
                    </div>
                    <code class="font-code-inline text-[11px] text-text-muted">{{ m.project_id.slice(0, 10) }}…{{ m.plan_code ? ` · ${m.plan_code}` : '' }}</code>
                  </td>
                  <td class="px-4 py-3 font-code-inline text-text-primary">{{ fmtNum(m.requests) }}</td>
                  <td class="px-4 py-3 font-code-inline text-text-muted">{{ fmtNum(m.documents) }}</td>
                  <td class="px-4 py-3 font-code-inline text-text-muted">{{ fmtBytes(m.storage_bytes) }}</td>
                  <td class="px-4 py-3">
                    <div class="flex items-center gap-2.5">
                      <div class="h-1.5 w-24 overflow-hidden rounded-full border border-steel-accent bg-code-surface">
                        <div
                          class="h-full"
                          :class="pct(m.requests, planOf(m)?.max_requests) >= 90 ? 'bg-rust-light' : 'bg-amber-spark'"
                          :style="{ width: `${Math.max(pct(m.requests, planOf(m)?.max_requests), 2)}%` }"
                        />
                      </div>
                      <span class="font-code-inline text-body-sm" :class="pct(m.requests, planOf(m)?.max_requests) >= 90 ? 'text-rust-light font-semibold' : 'text-text-primary'">
                        {{ pct(m.requests, planOf(m)?.max_requests).toFixed(0) }}%
                      </span>
                    </div>
                  </td>
                </tr>
                <tr v-if="!metrics.length">
                  <td colspan="5" class="px-4 py-4 text-center font-body-sm text-body-sm text-text-muted">
                    {{ l('No usage recorded yet.', 'Aucun usage enregistré pour l’instant.') }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <AdminPagination :page="page" :pages="pages" :total="total" :per-page="25" @change="(p: number) => { page = p; loadMetrics() }" />
        </div>
      </div>

      <!-- Droite (4) : inspecteur quotas du projet sélectionné -->
      <div class="flex flex-col gap-5 rounded-xl border border-steel-accent bg-charcoal-surface p-5 xl:col-span-4">
        <div class="flex items-center justify-between border-b border-steel-accent pb-3">
          <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Quota inspector', 'Inspecteur de quotas') }}</h2>
          <span class="text-[16px] text-rust-light">⚙</span>
        </div>

        <template v-if="selected">
          <div class="rounded-lg border border-rust-core bg-code-surface p-3.5">
            <div class="flex items-center justify-between">
              <span class="font-semibold font-label-md text-label-md text-text-primary">
                {{ selected.project_name || selected.project_id.slice(0, 8) }} · {{ selected.plan_code || l('no plan', 'sans plan') }}
              </span>
              <span class="h-2 w-2 animate-pulse rounded-full bg-amber-spark" />
            </div>
            <div class="mt-1 font-code-inline font-body-sm text-body-sm text-text-muted">{{ selected.project_id.slice(0, 12) }}…</div>
          </div>

          <div class="flex flex-col gap-3.5">
            <div>
              <div class="mb-1 flex items-center justify-between font-body-sm text-body-sm">
                <span class="text-text-muted">{{ l('Requests', 'Requêtes') }}</span>
                <span class="font-code-inline text-text-primary">
                  {{ fmtNum(selected.requests) }} / {{ fmtNum(planOf(selected)?.max_requests ?? 0) }}
                </span>
              </div>
              <div class="h-1.5 w-full overflow-hidden rounded-full border border-steel-accent bg-code-surface">
                <div class="h-full bg-rust-light" :style="{ width: `${Math.max(pct(selected.requests, planOf(selected)?.max_requests), 1)}%` }" />
              </div>
            </div>
            <div>
              <div class="mb-1 flex items-center justify-between font-body-sm text-body-sm">
                <span class="text-text-muted">{{ l('Documents', 'Documents') }}</span>
                <span class="font-code-inline text-text-primary">
                  {{ fmtNum(selected.documents) }} / {{ fmtNum(planOf(selected)?.max_documents ?? 0) }}
                </span>
              </div>
              <div class="h-1.5 w-full overflow-hidden rounded-full border border-steel-accent bg-code-surface">
                <div class="h-full bg-amber-spark" :style="{ width: `${Math.max(pct(selected.documents, planOf(selected)?.max_documents), 1)}%` }" />
              </div>
            </div>
            <div>
              <div class="mb-1 flex items-center justify-between font-body-sm text-body-sm">
                <span class="text-text-muted">{{ l('Storage', 'Stockage') }}</span>
                <span class="font-code-inline text-text-primary">
                  {{ fmtBytes(selected.storage_bytes) }} / {{ fmtBytes(planOf(selected)?.max_storage_bytes ?? 0) }}
                </span>
              </div>
              <div class="h-1.5 w-full overflow-hidden rounded-full border border-steel-accent bg-code-surface">
                <div class="h-full bg-rust-light" :style="{ width: `${Math.max(pct(selected.storage_bytes, planOf(selected)?.max_storage_bytes), 1)}%` }" />
              </div>
            </div>
            <div>
              <div class="mb-1 flex items-center justify-between font-body-sm text-body-sm">
                <span class="text-text-muted">{{ l('Users', 'Users') }}</span>
                <span class="font-code-inline text-text-primary">
                  {{ fmtNum(selected.users) }} / {{ fmtNum(planOf(selected)?.max_users ?? 0) }}
                </span>
              </div>
              <div class="h-1.5 w-full overflow-hidden rounded-full border border-steel-accent bg-code-surface">
                <div class="h-full bg-amber-spark" :style="{ width: `${Math.max(pct(selected.users, planOf(selected)?.max_users), 1)}%` }" />
              </div>
            </div>
            <div>
              <div class="mb-1 flex items-center justify-between font-body-sm text-body-sm">
                <span class="text-text-muted">WS {{ l('peak', 'pic') }}</span>
                <span class="font-code-inline text-text-primary">
                  {{ fmtNum(selected.ws_peak) }} / {{ fmtNum(planOf(selected)?.max_ws_connections ?? 0) }}
                </span>
              </div>
              <div class="h-1.5 w-full overflow-hidden rounded-full border border-steel-accent bg-code-surface">
                <div class="h-full bg-rust-light" :style="{ width: `${Math.max(pct(selected.ws_peak, planOf(selected)?.max_ws_connections), 1)}%` }" />
              </div>
            </div>
          </div>
          <p class="font-body-sm text-[11px] text-text-muted">
            {{ l('Limits come from the project active plan (read-only V1 — quota overrides ship with Billing V2).', 'Limites issues du plan actif du projet (lecture seule V1 — les overrides arriveront avec le Billing V2).') }}
          </p>
        </template>
        <div v-else class="rounded bg-code-surface p-4 text-center font-body-sm text-body-sm text-text-muted">
          {{ l('Select a project row to inspect its quotas.', 'Sélectionnez une ligne projet pour inspecter ses quotas.') }}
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
