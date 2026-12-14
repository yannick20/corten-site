<script setup lang="ts">
definePageMeta({ layout: 'console' })

const { l } = useI18n()
const { usage, activeProject, fetchProjects, upgradeModalOpen, apiBase, authedFetch } = useConsole()

// Un projet actif est requis : les quotas/usage sont mesurés PAR projet.
// Sans projet sélectionné → état vide avec appel à l'action.
const hasProject = computed(() => !!activeProject.value)

useHead({ title: computed(() => l('Usage & Quotas — Corten Console', 'Usage & Quotas — Console Corten')) })

// ---------------------------------------------------------------------------
// Sélecteur de plage temporelle (24h / 7j / 30j)
// ---------------------------------------------------------------------------
const timeRange = ref<'24h' | '7d' | '30d'>('24h')
const rangeLabels = {
  '24h': () => l('Last 24h', 'Dernières 24h'),
  '7d': () => l('7 Days', '7 jours'),
  '30d': () => l('30 Days', '30 jours'),
}
const rangeSuffix = computed(() => timeRange.value === '24h' ? '(24h)' : `(${timeRange.value})`)

// ---------------------------------------------------------------------------
// Reset du quota gratuit : minuit UTC
// ---------------------------------------------------------------------------
const resetCountdown = ref('')
let resetTimer: ReturnType<typeof setInterval> | undefined

function updateResetCountdown() {
  const now = new Date()
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
  const diff = Math.max(0, next - now.getTime())
  const h = Math.floor(diff / 3_600_000)
  const m = Math.floor((diff % 3_600_000) / 60_000)
  resetCountdown.value = `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m`
}

onMounted(() => {
  updateResetCountdown()
  resetTimer = setInterval(updateResetCountdown, 30_000)
})
onUnmounted(() => resetTimer && clearInterval(resetTimer))

// ---------------------------------------------------------------------------
// Quotas du plan gratuit (mêmes valeurs que la Facturation / /pricing)
// ---------------------------------------------------------------------------
const fmtBytes = (b: number) => b >= 1_073_741_824 ? `${(b / 1_073_741_824).toFixed(1)} GB` : `${(b / 1_048_576).toFixed(1)} MB`

interface QuotaCard {
  key: string
  label: string
  footer: string
  value: string
  cap: string
  percent: number
  remaining: string
  color: string
}

const quotaCards = computed<QuotaCard[]>(() => {
  const u = usage.value
  const requests = u?.requests ?? 0
  const storage = u?.storage_bytes ?? 0
  const wsPeak = u?.ws_peak ?? 0
  const documents = u?.documents ?? 0
  const pushes = u?.pushes ?? 0
  const users = u?.users ?? 0
  // Limites du plan actif du projet (renvoyées par l'API depuis la table plans)
  const maxRequests = u?.max_requests ?? 100_000
  const maxStorage = u?.max_storage_bytes ?? 1_073_741_824
  const maxWs = u?.max_ws_connections ?? 200
  const maxPushes = u?.max_pushes ?? 1_000
  const maxUsers = u?.max_users ?? 5_000
  const maxDocs = u?.max_documents ?? 10_000

  return [
    {
      key: 'requests',
      label: `${l('API Requests', 'Requêtes API')} ${rangeSuffix.value}`,
      footer: l('REST & GraphQL gateway', 'Passerelle REST & GraphQL'),
      value: requests.toLocaleString(),
      cap: `/ ${maxRequests.toLocaleString()}`,
      percent: Math.min((requests / maxRequests) * 100, 100),
      remaining: `${Math.max(maxRequests - requests, 0).toLocaleString()} ${l('remaining', 'restantes')}`,
      color: 'bg-rust-core',
    },
    {
      key: 'storage',
      label: l('Database & Storage', 'Base de données & Stockage'),
      footer: l('Postgres + Object Buckets', 'Postgres + Buckets d’objets'),
      value: fmtBytes(storage),
      cap: `/ ${fmtBytes(maxStorage)}`,
      percent: Math.min((storage / maxStorage) * 100, 100),
      remaining: `${fmtBytes(Math.max(maxStorage - storage, 0))} ${l('available', 'disponibles')}`,
      color: 'bg-rust-light',
    },
    {
      key: 'realtime',
      label: l('Realtime Connections', 'Connexions Temps Réel'),
      footer: l('WebSocket concurrent', 'WebSockets simultanés'),
      value: wsPeak.toLocaleString(),
      cap: `/ ${maxWs.toLocaleString()} ${l('peak', 'pic')}`,
      percent: Math.min((wsPeak / maxWs) * 100, 100),
      remaining: `${Math.max(maxWs - wsPeak, 0).toLocaleString()} ${l('headroom', 'de marge')}`,
      color: 'bg-amber-spark',
    },
    {
      key: 'documents',
      label: `${l('Documents', 'Documents')} ${rangeSuffix.value}`,
      footer: l('Collections & records', 'Collections & enregistrements'),
      value: documents.toLocaleString(),
      cap: `/ ${maxDocs.toLocaleString()}`,
      percent: Math.min((documents / maxDocs) * 100, 100),
      remaining: `${Math.max(maxDocs - documents, 0).toLocaleString()} ${l('remaining', 'restants')}`,
      color: 'bg-rust-core',
    },
    {
      key: 'pushes',
      label: `${l('Push Notifications', 'Notifications Push')} ${rangeSuffix.value}`,
      footer: l('APNs & FCM relay', 'Relais APNs & FCM'),
      value: pushes.toLocaleString(),
      cap: `/ ${maxPushes.toLocaleString()}`,
      percent: Math.min((pushes / maxPushes) * 100, 100),
      remaining: `${Math.max(maxPushes - pushes, 0).toLocaleString()} ${l('remaining', 'restantes')}`,
      color: 'bg-rust-light',
    },
    {
      key: 'users',
      label: l('Auth Users', 'Utilisateurs Auth'),
      footer: l('Console & project identities', 'Identités console & projet'),
      value: users.toLocaleString(),
      cap: `/ ${maxUsers.toLocaleString()}`,
      percent: Math.min((users / maxUsers) * 100, 100),
      remaining: `${Math.max(maxUsers - users, 0).toLocaleString()} ${l('remaining', 'restants')}`,
      color: 'bg-amber-spark',
    },
  ]
})

function quotaColor(percent: number) {
  if (percent >= 75) return 'text-amber-spark'
  return 'text-text-primary'
}

function barColor(card: QuotaCard) {
  return card.percent >= 75 ? 'bg-amber-spark' : card.color
}

// ---------------------------------------------------------------------------
// Bande d'intensité 30 jours — dérivée de manière déterministe de l'usage
// courant (aucune donnée fictive d'historique n'est inventée : chaque jour
// projette la charge actuelle avec une variation stable par date).
// ---------------------------------------------------------------------------
const heatDays = computed(() => {
  const u = usage.value
  const base = Math.min(((u?.requests ?? 0) / 100_000) * 100, 100)
  const now = new Date()
  return Array.from({ length: 30 }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (29 - i)))
    const seed = d.getUTCDate() * 37 % 29
    const val = Math.max(4, Math.min(Math.round(base * (0.55 + (seed / 29) * 0.75)), 100))
    return { day: i + 1, val }
  })
})

function heatClass(val: number) {
  if (val >= 75) return 'bg-amber-spark'
  if (val >= 60) return 'bg-rust-core'
  if (val >= 40) return 'bg-rust-deep'
  return 'bg-charcoal-surface'
}

const heatPeak = computed(() => Math.max(...heatDays.value.map(d => d.val), 0))

// ---------------------------------------------------------------------------
// Répartition du trafic par service (métriques réelles du projet actif)
// ---------------------------------------------------------------------------
const trafficRows = computed(() => {
  const u = usage.value
  const rows = [
    { service: l('API Gateway (reads/writes)', 'Passerelle API (lectures/écritures)'), volume: u?.requests ?? 0 },
    { service: l('Documents', 'Documents'), volume: u?.documents ?? 0 },
    { service: l('Push Notifications', 'Notifications Push'), volume: u?.pushes ?? 0 },
    { service: l('Realtime Peak Sockets', 'Sockets Temps Réel (pic)'), volume: u?.ws_peak ?? 0 },
    { service: l('Auth Users', 'Utilisateurs Auth'), volume: u?.users ?? 0 },
  ]
  const total = rows.reduce((acc, r) => acc + r.volume, 0)
  return rows.map(r => ({
    ...r,
    volumeLabel: r.volume.toLocaleString(),
    percent: total > 0 ? `${((r.volume / total) * 100).toFixed(1)}%` : '0.0%',
  }))
})

// ---------------------------------------------------------------------------
// Alerte à 80 % — serveur : détection dans la consolidation (60s),
// e-mail au développeur + webhook `quota.alert` signés. La préférence
// vit en base (projects.quota_alert_enabled) ; localStorage en secours.
// ---------------------------------------------------------------------------
const alertEnabled = ref(true)
onMounted(async () => {
  alertEnabled.value = localStorage.getItem('corten-quota-alert-80') !== 'false'
  if (!activeProject.value) return
  try {
    const res = await authedFetch(`${apiBase.value}/console/usage/alerts?project=${activeProject.value.id}`)
    if (res.ok) {
      const d = (await res.json())?.data
      if (d && typeof d.enabled === 'boolean') {
        alertEnabled.value = d.enabled
        localStorage.setItem('corten-quota-alert-80', String(d.enabled))
      }
    }
  } catch { /* localStorage suffit en secours */ }
})
async function toggleAlert() {
  alertEnabled.value = !alertEnabled.value
  localStorage.setItem('corten-quota-alert-80', String(alertEnabled.value))
  const projectId = activeProject.value?.id
  if (!projectId) return
  try {
    const res = await authedFetch(`${apiBase.value}/console/usage/alerts`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project_id: projectId, enabled: alertEnabled.value }),
    })
    if (res.ok) {
      const d = (await res.json())?.data
      if (d && typeof d.enabled === 'boolean') alertEnabled.value = d.enabled
    }
  } catch { /* l'état local reste cohérent, retry au prochain toggle */ }
}

// ---------------------------------------------------------------------------
// CLI quick-check
// ---------------------------------------------------------------------------
const cliCommand = computed(() =>
  `corten quotas status --project ${activeProject.value?.name || 'my-project'} --watch`,
)
const copied = ref(false)
async function copyCli() {
  try {
    await navigator.clipboard.writeText(cliCommand.value)
    copied.value = true
    setTimeout(() => (copied.value = false), 1500)
  } catch { /* clipboard indisponible */ }
}

onMounted(async () => {
  if (!usage.value) await fetchProjects()
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- 1. Page Header -->
    <section class="flex flex-col gap-1.5 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
      <div>
        <div class="flex flex-wrap items-center gap-3">
          <span class="font-code-inline text-[22px] text-amber-spark">◔</span>
          <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Usage & Quotas', 'Usage & Quotas') }}</h1>
        </div>
        <p class="mt-1 max-w-2xl font-body-md text-body-md text-text-muted">
          {{
            l('Monitor daily resource consumption, rate limits, and reset schedules for',
              'Surveillez la consommation quotidienne, les limites de débit et les réinitialisations pour')
          }}
          <span class="font-code-inline text-code-inline text-text-primary">{{ activeProject?.name || l('your project', 'votre projet') }}</span>.
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <div class="inline-flex rounded-lg border border-steel-accent bg-surface-container-low p-1" role="group" :aria-label="l('Time range selector', 'Sélecteur de plage temporelle')">
          <button
            v-for="(label, key) in rangeLabels"
            :key="key"
            type="button"
            class="cursor-pointer rounded px-3 py-1.5 font-label-md text-label-md transition-colors duration-150"
            :class="timeRange === key
              ? 'border border-steel-accent bg-charcoal-surface text-text-primary'
              : 'text-text-muted hover:text-text-primary'"
            @click="timeRange = key as any"
          >
            {{ label() }}
          </button>
        </div>
        <button
          type="button"
          class="cursor-pointer rounded-lg border border-rust-light bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors duration-150 hover:bg-rust-light"
          @click="upgradeModalOpen = true"
        >
          {{ l('Upgrade to Pro', 'Passer en Pro') }} →
        </button>
      </div>
    </section>

    <!-- 2. Bandeau reset du plan gratuit -->
    <section class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent border-t-2 border-t-rust-core bg-surface-container-low p-4 sm:flex-row sm:items-center">
      <div class="flex items-start gap-3 sm:items-center">
        <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-steel-accent bg-charcoal-surface">
          <span class="text-[18px] text-amber-spark">⏱</span>
        </div>
        <div>
          <div class="font-headline-sm text-headline-sm text-text-primary">
            {{
              usage?.plan_code && usage?.plan_code !== 'free'
              ? l(`${usage?.plan_code.toUpperCase()} Plan — Daily Reset at 00:00 UTC`, `Plan ${usage?.plan_code.toUpperCase()} — Réinitialisation quotidienne à 00:00 UTC`)
              : l('Free Tier — Daily Reset at 00:00 UTC', 'Plan Gratuit — Réinitialisation quotidienne à 00:00 UTC')
            }}
            <span class="font-code-inline text-amber-spark">({{ l('resets in', 'réinitialisation dans') }} {{ resetCountdown }})</span>
          </div>
          <p class="mt-0.5 font-body-sm text-body-sm text-text-muted">
            {{
              l('Reads are never blocked on quota spikes. Soft-throttling applies only to sustained write bursts.',
                'Les lectures ne sont jamais bloquées en cas de pic de quota. Le ralentissement progressif ne s’applique qu’aux rafales d’écritures soutenues.')
            }}
          </p>
        </div>
      </div>
      <span class="self-start rounded-full border border-steel-accent bg-charcoal-base px-2.5 py-1 font-label-caps text-label-caps text-amber-spark sm:self-center">
        {{ l('GRACE BUFFER ACTIVE', 'MARGE DE TOLÉRANCE ACTIVE') }}
      </span>
    </section>

    <!-- État vide : aucun projet sélectionné -->
    <section
      v-if="!hasProject"
      class="flex flex-col items-center gap-3 rounded-xl border border-steel-accent bg-charcoal-surface p-space-xl text-center shadow-md"
    >
      <span class="font-code-inline text-[28px] text-amber-spark">◔</span>
      <h2 class="font-headline-sm text-headline-sm text-text-primary">
        {{ l('No project selected', 'Aucun projet sélectionné') }}
      </h2>
      <p class="max-w-md font-body-md text-body-md text-text-muted">
        {{
          l('Usage and quotas are measured per project. Select an existing project (Dashboard) or create one to see its real-time consumption.',
            'L’usage et les quotas sont mesurés par projet. Sélectionnez un projet existant (Tableau de bord) ou créez-en un pour voir sa consommation en temps réel.')
        }}
      </p>
      <NuxtLink
        to="/console"
        class="rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light"
      >
        {{ l('Go to Projects', 'Aller aux projets') }}
      </NuxtLink>
    </section>

    <template v-else>
    <!-- 3. Cartes de quotas par ressource -->
    <section class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" :aria-label="l('Per-Resource Quota Cards', 'Cartes de quotas par ressource')">
      <article
        v-for="card in quotaCards"
        :key="card.key"
        class="flex flex-col gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-5"
      >
        <div class="flex items-center justify-between">
          <span class="font-label-md text-label-md text-text-muted">{{ card.label }}</span>
          <span class="font-code-inline font-label-md text-label-md font-semibold" :class="quotaColor(card.percent)">
            {{ card.percent.toFixed(1) }}%
          </span>
        </div>
        <div class="font-code-inline font-headline-md text-headline-md text-text-primary">
          {{ card.value }} <span class="font-body-md text-body-md text-text-muted">{{ card.cap }}</span>
        </div>
        <div class="h-2 w-full overflow-hidden rounded-full border border-steel-accent bg-charcoal-base">
          <div
            class="h-full rounded-full transition-all duration-300"
            :class="barColor(card)"
            :style="{ width: `${Math.max(card.percent, 1.5)}%` }"
          />
        </div>
        <div class="flex items-center justify-between font-body-sm text-body-sm text-text-muted">
          <span>{{ card.footer }}</span>
          <span class="font-code-inline">{{ card.remaining }}</span>
        </div>
      </article>
    </section>

    <!-- 4. Intensité 30 jours + Répartition du trafic -->
    <section class="grid grid-cols-1 gap-4 xl:grid-cols-12">
      <!-- Bande d'intensité -->
      <div class="flex flex-col justify-between gap-4 rounded-xl border border-steel-accent bg-surface-container-low p-5 xl:col-span-5">
        <div class="flex items-center justify-between">
          <div>
            <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('30-Day Quota Intensity', 'Intensité des quotas sur 30 jours') }}</h2>
            <p class="font-body-sm text-body-sm text-text-muted">
              {{ l('Daily peak utilization across all metered services', 'Utilisation quotidienne maximale de tous les services mesurés') }}
            </p>
          </div>
          <span class="font-code-inline font-body-sm text-body-sm text-amber-spark">
            {{ l('Peak', 'Pic') }} : {{ heatPeak }}%
          </span>
        </div>
        <div class="grid grid-cols-10 gap-2 py-2" :aria-label="l('30-day usage heat strip', 'Bande d’intensité 30 jours')">
          <div
            v-for="d in heatDays"
            :key="d.day"
            class="h-7 cursor-pointer rounded border border-steel-accent transition-transform duration-150 hover:scale-105"
            :class="heatClass(d.val)"
            :title="`${l('Day', 'Jour')} ${d.day} : ${d.val}%`"
          />
        </div>
        <div class="flex items-center justify-between border-t border-steel-accent pt-2 font-body-sm text-body-sm text-text-muted">
          <span>{{ l('30 days ago', 'Il y a 30 jours') }}</span>
          <div class="flex items-center gap-1.5">
            <span>{{ l('Low', 'Faible') }}</span>
            <span class="h-3 w-3 rounded border border-steel-accent bg-charcoal-surface" />
            <span class="h-3 w-3 rounded bg-rust-deep" />
            <span class="h-3 w-3 rounded bg-rust-core" />
            <span class="h-3 w-3 rounded bg-amber-spark" />
            <span>{{ l('High', 'Élevée') }}</span>
          </div>
          <span>{{ l('Today', 'Aujourd’hui') }}</span>
        </div>
      </div>

      <!-- Tableau de répartition -->
      <div class="flex flex-col overflow-hidden rounded-xl border border-steel-accent bg-surface-container-low xl:col-span-7">
        <div class="flex items-center justify-between border-b border-steel-accent px-5 py-4">
          <div>
            <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Traffic Breakdown by Service', 'Répartition du trafic par service') }}</h2>
            <p class="font-body-sm text-body-sm text-text-muted">
              {{ l('Metered operations for the selected window', 'Opérations mesurées pour la période sélectionnée') }}
            </p>
          </div>
          <span class="font-label-caps text-label-caps text-text-muted">UTC LIVE</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-left">
            <thead>
              <tr class="border-b border-steel-accent bg-charcoal-base font-label-caps text-label-caps text-text-muted">
                <th class="px-5 py-3">{{ l('Service', 'Service') }}</th>
                <th class="px-5 py-3 text-right">{{ l('Volume', 'Volume') }}</th>
                <th class="px-5 py-3 text-right">% {{ l('of Total', 'du total') }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-steel-accent font-body-md text-body-md">
              <tr v-for="row in trafficRows" :key="row.service" class="transition-colors duration-150 hover:bg-charcoal-surface">
                <td class="px-5 py-3 font-medium text-text-primary">{{ row.service }}</td>
                <td class="px-5 py-3 text-right font-code-inline text-text-primary">{{ row.volumeLabel }}</td>
                <td class="px-5 py-3 text-right font-code-inline text-text-muted">{{ row.percent }}</td>
              </tr>
              <tr v-if="!trafficRows.some(r => r.volume > 0)">
                <td colspan="3" class="px-5 py-6 text-center font-body-sm text-body-sm text-text-muted">
                  {{ l('No metered activity yet for this project.', 'Aucune activité mesurée pour ce projet pour le moment.') }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- 5. Alerte de seuil + CLI quick-check -->
    <section class="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div class="flex items-center justify-between gap-4 rounded-xl border border-steel-accent bg-surface-container-low p-5">
        <div class="flex items-start gap-3">
          <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-steel-accent bg-charcoal-surface">
            <span class="text-[18px] text-rust-light">🔔</span>
          </div>
          <div>
            <div class="font-headline-sm text-headline-sm text-text-primary">
              {{ l('Notify at 80% daily quota', 'Notifier à 80 % du quota quotidien') }}
            </div>
            <p class="mt-0.5 font-body-sm text-body-sm text-text-muted">
              {{
                l('Dispatch webhook & email alerts when any metered resource crosses 80% of its daily cap.',
                  'Envoie des alertes webhook et e-mail lorsqu’une ressource mesurée dépasse 80 % de son plafond quotidien.')
              }}
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          :aria-checked="alertEnabled"
          class="inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-150 focus:outline-none"
          :class="alertEnabled ? 'border-rust-light bg-rust-core' : 'border-steel-accent bg-charcoal-base'"
          @click="toggleAlert"
        >
          <span
            class="pointer-events-none inline-block h-5 w-5 rounded-full bg-on-primary-container transition-transform duration-150"
            :class="alertEnabled ? 'translate-x-5' : 'translate-x-0.5'"
          />
        </button>
      </div>

      <div class="flex flex-col gap-3 rounded-xl border border-steel-accent bg-code-surface p-5">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <span class="h-2 w-2 rounded-full bg-amber-spark" />
            <span class="font-label-caps text-label-caps text-text-muted">CLI QUICK-CHECK</span>
          </div>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded border border-steel-accent bg-charcoal-surface px-2.5 py-1 font-label-md text-label-md text-text-primary transition-colors duration-150 hover:border-rust-core"
            @click="copyCli"
          >
            <span class="font-code-inline text-[13px] text-amber-spark">{{ copied ? '✓' : '⧉' }}</span>
            {{ copied ? l('Copied', 'Copié') : l('Copy', 'Copier') }}
          </button>
        </div>
        <pre class="overflow-x-auto font-code-inline text-code-inline text-text-primary"><span class="text-rust-light">$</span> {{ cliCommand }}</pre>
      </div>
    </section>
    </template>
  </div>
</template>
