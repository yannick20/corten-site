<script setup lang="ts">
definePageMeta({ layout: 'admin' })

const { l } = useI18n()
const { apiBase, authedFetch } = useConsole()

useHead({ title: computed(() => l('Statistics — Corten Admin', 'Statistiques — Admin Corten')) })

interface AdminTopProject {
  project_id: string
  project_name: string | null
  period: string
  requests: number
  documents: number
  storage_bytes: number
  pushes: number
  ws_peak: number
}

interface AdminStats {
  developers: number
  projects: number
  users: number
  conversations: number
  messages: number
  active_subscriptions: number
  mrr_cents: number
  pending_kyc: number
}

interface HistoryPoint {
  period: string
  requests: number
  documents: number
  storage_bytes: number
  pushes: number
}

const top = ref<AdminTopProject[]>([])
const stats = ref<AdminStats | null>(null)
const history = ref<HistoryPoint[]>([])
const loading = ref(false)
const error = ref<string | null>(null)

async function loadStats() {
  loading.value = true
  error.value = null
  try {
    const [r1, r2, r3] = await Promise.all([
      authedFetch(`${apiBase.value}/console/admin/stats`),
      authedFetch(`${apiBase.value}/console/admin/stats/projects`),
      authedFetch(`${apiBase.value}/console/admin/stats/history`),
    ])
    if (r1.ok) stats.value = (await r1.json())?.data ?? null
    if (r2.ok) top.value = (await r2.json())?.data ?? []
    if (r3.ok) history.value = (await r3.json())?.data ?? []
    if (!r1.ok || !r2.ok || !r3.ok) error.value = `HTTP ${r1.status}/${r2.status}/${r3.status}`
  } catch {
    error.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    loading.value = false
  }
}
onMounted(loadStats)

// ---------------------------------------------------------------------------
// Graphiques SVG (sans dépendance) — séries usage_counters
// ---------------------------------------------------------------------------
const metric = ref<'requests' | 'pushes' | 'documents'>('requests')

const METRICS = computed(() => [
  { key: 'requests' as const, label: l('Requests', 'Requêtes'), color: '#E8734A' },
  { key: 'pushes' as const, label: 'Push', color: '#F2A65A' },
  { key: 'documents' as const, label: l('Documents', 'Documents'), color: '#C0512F' },
])

// Barres : une par période, hauteur proportionnelle à la métrique choisie.
const bars = computed(() => {
  const max = Math.max(...history.value.map((h) => h[metric.value]), 1)
  return history.value.map((h) => ({
    period: h.period,
    value: h[metric.value],
    heightPct: Math.max((h[metric.value] / max) * 100, 2),
    label: new Date(`${h.period}T00:00`).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }),
  }))
})

// Ligne cumulée des requêtes (courbe SVG polyligne).
const linePoints = computed(() => {
  const pts = history.value
  if (pts.length < 2) return ''
  const max = Math.max(...pts.map((h) => h.requests), 1)
  const W = 100
  const H = 100
  return pts
    .map((h, i) => {
      const x = (i / (pts.length - 1)) * W
      const y = H - (h.requests / max) * H
      return `${x.toFixed(2)},${y.toFixed(2)}`
    })
    .join(' ')
})
const lineMax = computed(() => Math.max(...history.value.map((h) => h.requests), 1))

const maxRequests = computed(() => Math.max(...top.value.map((t) => t.requests), 1))
function fmtBytes(b: number) {
  if (b >= 1 << 30) return `${(b / (1 << 30)).toFixed(1)} GiB`
  if (b >= 1 << 20) return `${(b / (1 << 20)).toFixed(0)} MiB`
  return `${b} B`
}
function fmtNum(n: number) {
  return n.toLocaleString('fr-FR')
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- 1. Page Header -->
    <section class="flex flex-col gap-1.5">
      <div class="flex flex-wrap items-center gap-3">
        <span class="font-code-inline text-[22px] text-amber-spark">📈</span>
        <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Statistics', 'Statistiques') }}</h1>
        <span class="rounded border border-steel-accent bg-code-surface px-2 py-0.5 font-code-inline text-[11px] text-text-muted">/console/admin/stats/*</span>
      </div>
      <p class="max-w-2xl font-body-md text-body-md text-text-muted">
        {{
          l('Platform totals and top projects by traffic on the latest usage period.',
            'Totaux de la plateforme et top projets par trafic sur la dernière période d’usage.')
        }}
      </p>
    </section>

    <div v-if="error" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">{{ error }}</div>
    <div v-if="loading && !stats" class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg text-center font-body-sm text-body-sm text-text-muted">
      {{ l('Loading…', 'Chargement…') }}
    </div>

    <!-- 2. Graphiques (usage_counters par période) -->
    <section class="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <!-- Barres : métrique choisie par période -->
      <div class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <span class="text-[18px] text-amber-spark">📊</span>
            <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Usage per period', 'Usage par période') }}</h2>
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

      <!-- Courbe : requêtes dans le temps -->
      <div class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
        <div class="mb-4 flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <span class="text-[18px] text-rust-light">📈</span>
            <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Requests trend', 'Tendance des requêtes') }}</h2>
          </div>
          <span class="font-code-inline text-[11px] text-text-muted">max {{ fmtNum(lineMax) }}</span>
        </div>

        <div v-if="history.length < 2" class="rounded bg-code-surface p-4 text-center font-body-sm text-body-sm text-text-muted">
          {{ l('Need at least 2 periods to draw the trend.', 'Il faut au moins 2 périodes pour tracer la tendance.') }}
        </div>
        <div v-else class="relative h-48">
          <svg class="h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              <linearGradient id="req-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#E8734A" stop-opacity="0.35" />
                <stop offset="100%" stop-color="#E8734A" stop-opacity="0" />
              </linearGradient>
            </defs>
            <polygon points="0,100 {{ linePoints }} 100,100" fill="url(#req-fill)" />
            <polyline
              :points="linePoints"
              fill="none"
              stroke="#E8734A"
              stroke-width="1.5"
              vector-effect="non-scaling-stroke"
            />
          </svg>
          <div class="pointer-events-none absolute inset-0 flex items-end justify-between px-1">
            <span
              v-for="h in history"
              :key="h.period"
              class="font-code-inline text-[10px] text-text-muted"
            >{{ new Date(`${h.period}T00:00`).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }) }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- 3. Totaux plateforme -->
    <section v-if="stats" class="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
      <div class="flex flex-col gap-1.5 rounded-xl border border-steel-accent bg-charcoal-surface p-4">
        <span class="font-label-caps text-label-caps text-text-muted">{{ l('Developers', 'Développeurs') }}</span>
        <span class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ fmtNum(stats.developers) }}</span>
      </div>
      <div class="flex flex-col gap-1.5 rounded-xl border border-steel-accent bg-charcoal-surface p-4">
        <span class="font-label-caps text-label-caps text-text-muted">{{ l('Projects', 'Projets') }}</span>
        <span class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ fmtNum(stats.projects) }}</span>
      </div>
      <div class="flex flex-col gap-1.5 rounded-xl border border-steel-accent bg-charcoal-surface p-4">
        <span class="font-label-caps text-label-caps text-text-muted">{{ l('End users', 'Users finaux') }}</span>
        <span class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ fmtNum(stats.users) }}</span>
      </div>
      <div class="flex flex-col gap-1.5 rounded-xl border border-steel-accent bg-charcoal-surface p-4">
        <span class="font-label-caps text-label-caps text-text-muted">{{ l('Conversations', 'Conversations') }}</span>
        <span class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ fmtNum(stats.conversations) }}</span>
      </div>
      <div class="flex flex-col gap-1.5 rounded-xl border border-steel-accent bg-charcoal-surface p-4">
        <span class="font-label-caps text-label-caps text-text-muted">{{ l('Messages', 'Messages') }}</span>
        <span class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ fmtNum(stats.messages) }}</span>
      </div>
      <div class="flex flex-col gap-1.5 rounded-xl border border-steel-accent bg-charcoal-surface p-4">
        <span class="font-label-caps text-label-caps text-text-muted">MRR</span>
        <span class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ fmtNum(stats.mrr_cents / 100) }} XAF</span>
      </div>
    </section>

    <!-- 3. Top projets -->
    <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
      <div class="mb-4 flex items-center justify-between">
        <div class="flex items-center gap-2.5">
          <span class="text-[18px] text-amber-spark">🏆</span>
          <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Top projects (latest period)', 'Top projets (dernière période)') }}</h2>
        </div>
        <button
          type="button"
          class="cursor-pointer rounded border border-steel-accent bg-code-surface px-2.5 py-1 font-label-sm text-label-sm text-text-muted hover:text-text-primary"
          @click="loadStats"
        >
          ⟳ {{ l('Refresh', 'Actualiser') }}
        </button>
      </div>

      <div v-if="!top.length" class="rounded bg-code-surface p-4 text-center font-body-sm text-body-sm text-text-muted">
        {{ l('No usage recorded yet.', 'Aucun usage enregistré pour l’instant.') }}
      </div>
      <div v-else class="flex flex-col gap-2.5">
        <div
          v-for="t in top"
          :key="t.project_id"
          class="flex flex-col gap-1.5 rounded-lg border border-steel-accent/60 bg-code-surface p-3"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span class="font-medium font-body-sm text-body-sm text-text-primary">{{ t.project_name || t.project_id.slice(0, 8) }}</span>
              <code class="font-code-inline text-[10px] text-text-muted">{{ t.period }}</code>
            </div>
            <span class="font-code-inline font-body-sm text-body-sm text-amber-spark">{{ fmtNum(t.requests) }} req</span>
          </div>
          <div class="h-1.5 w-full overflow-hidden rounded-full bg-charcoal-base">
            <div class="h-full rounded-full bg-rust-core" :style="{ width: `${Math.max((t.requests / maxRequests) * 100, 2)}%` }" />
          </div>
          <div class="flex flex-wrap gap-x-5 gap-y-0.5 font-body-sm text-[11px] text-text-muted">
            <span>{{ l('documents', 'documents') }} : <span class="text-text-primary">{{ fmtNum(t.documents) }}</span></span>
            <span>{{ l('storage', 'stockage') }} : <span class="text-text-primary">{{ fmtBytes(t.storage_bytes) }}</span></span>
            <span>push : <span class="text-text-primary">{{ fmtNum(t.pushes) }}</span></span>
            <span>WS peak : <span class="text-text-primary">{{ fmtNum(t.ws_peak) }}</span></span>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
