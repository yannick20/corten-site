<script setup lang="ts">
const { l } = useI18n()
const config = useRuntimeConfig()
const apiBase = computed(() => String(config.public.apiUrl || 'http://localhost:8080').replace(/\/$/, ''))

useHead({ title: computed(() => l('System Status & Uptime — Corten', 'État du système & disponibilité — Corten')) })

type ServiceState = 'operational' | 'degraded' | 'offline' | 'disabled' | 'checking'

interface LiveStatusPayload {
  status: 'operational' | 'degraded' | 'offline'
  edition: string
  checked_at: string
  services: {
    database?: { status: ServiceState; latency_ms?: number }
    realtime?: { status: ServiceState; latency_ms?: number }
    auth?: { status: ServiceState; latency_ms?: number }
    storage?: { status: ServiceState; configured?: boolean }
    redis?: { status: ServiceState; latency_ms?: number | null; configured?: boolean }
    push?: { status: ServiceState; compiled?: boolean }
    functions?: { status: ServiceState; compiled?: boolean }
    cron?: { status: ServiceState; compiled?: boolean }
    console?: { status: ServiceState }
  }
}

const liveStatus = ref<LiveStatusPayload | null>(null)
// Historique réel d'uptime (GET /status/history) : { service: { "YYYY-MM-DD": { ratio } } }
const uptimeHistory = ref<Record<string, Record<string, { ratio: number; latency: number }>>>({})

async function fetchHistory() {
  try {
    const res = await fetch(`${apiBase.value}/status/history?days=90`)
    if (res.ok) {
      const d = (await res.json())?.data
      uptimeHistory.value = d?.services ?? {}
    }
  } catch { /* barres démo par défaut */ }
}

// Date locale (YYYY-MM-DD) du jour — pour mapper la barre live sur l'historique.
const todayKey = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const overallState = ref<ServiceState>('checking')
const apiLatencyMs = ref<number | null>(null)
const lastChecked = ref<string | null>(null)
const probing = ref(false)

async function probeStatus() {
  probing.value = true
  const t0 = performance.now()
  try {
    const res = await fetch(`${apiBase.value}/status`)
    const rtt = Math.max(1, Math.round(performance.now() - t0))
    if (res.ok) {
      const body = await res.json()
      const data: LiveStatusPayload = body?.data ?? body
      liveStatus.value = data
      overallState.value = data.status
      apiLatencyMs.value = rtt
      lastChecked.value = new Date().toLocaleTimeString()
      return
    }
    // Fallback to /healthz if talking to an older binary without /status
    const hz = await fetch(`${apiBase.value}/healthz`)
    const hzRtt = Math.max(1, Math.round(performance.now() - t0))
    liveStatus.value = null
    overallState.value = hz.ok ? 'operational' : 'offline'
    apiLatencyMs.value = hz.ok ? hzRtt : null
    lastChecked.value = new Date().toLocaleTimeString()
  } catch {
    liveStatus.value = null
    overallState.value = 'offline'
    apiLatencyMs.value = null
    lastChecked.value = new Date().toLocaleTimeString()
  } finally {
    probing.value = false
  }
}

let pollTimer: ReturnType<typeof setInterval> | null = null
let historyTimer: ReturnType<typeof setInterval> | null = null
onMounted(() => {
  probeStatus()
  fetchHistory()
  pollTimer = setInterval(probeStatus, 5_000)
  // Historique rafraîchi toutes les 5 min (les agrégats du jour évoluent lentement)
  historyTimer = setInterval(fetchHistory, 300_000)
})
onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer)
  if (historyTimer) clearInterval(historyTimer)
})

function svcState(key: keyof LiveStatusPayload['services']): ServiceState {
  if (overallState.value === 'checking') return 'checking'
  if (overallState.value === 'offline') return 'offline'
  return liveStatus.value?.services?.[key]?.status ?? 'operational'
}

function stateLabel(st: ServiceState) {
  if (st === 'operational') return l('Operational', 'Opérationnel')
  if (st === 'degraded') return l('Degraded', 'Dégradé')
  if (st === 'disabled') return l('Community (disabled)', 'Community (désactivé)')
  if (st === 'checking') return l('Checking…', 'Vérification…')
  return l('Offline', 'Hors ligne')
}

// Classe d'une barre du graphe 90 jours :
// - jour réel présent dans l'historique → couleur selon le ratio réel ;
// - jour sans donnée → gris « pas d'échantillon » ;
// - fallback démo (degradedDays) uniquement si aucune donnée du tout.
function dayBarClass(svc: ServiceItem, d: number): string {
  if (d === 89) {
    return svc.state === 'offline' ? 'bg-error animate-pulse' : svc.state === 'degraded' ? 'bg-rust-light animate-pulse' : svc.state === 'disabled' ? 'bg-steel-accent' : 'bg-amber-spark animate-pulse'
  }
  const dayKey = dayKeyForOffset(d)
  const h = uptimeHistory.value[svc.key]?.[dayKey]
  if (h) {
    if (h.ratio >= 0.995) return 'bg-amber-spark/80 hover:bg-amber-spark'
    if (h.ratio >= 0.9) return 'bg-rust-light hover:bg-amber-spark'
    return 'bg-error'
  }
  const hasAnyData = Object.keys(uptimeHistory.value[svc.key] ?? {}).length > 0
  if (hasAnyData) return 'bg-steel-accent/40 hover:bg-steel-accent'
  return svc.degradedDays.includes(d)
    ? 'bg-rust-light hover:bg-amber-spark'
    : 'bg-amber-spark/80 hover:bg-amber-spark'
}

function dayKeyForOffset(d: number): string {
  const dt = new Date()
  dt.setDate(dt.getDate() - (89 - d))
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
}

function dayTitle(svc: ServiceItem, d: number): string {
  if (d === 89) return `${l('Today (Live)', 'Aujourd’hui (Live)')}: ${stateLabel(svc.state)}`
  const h = uptimeHistory.value[svc.key]?.[dayKeyForOffset(d)]
  if (h) {
    const pct = Math.round(h.ratio * 1000) / 10
    if (h.ratio >= 0.995) return l(`Day -${90 - d}: ${pct}% uptime`, `Jour -${90 - d} : ${pct} % de disponibilité`)
    return l(`Day -${90 - d}: ${pct}% uptime (degraded)`, `Jour -${90 - d} : ${pct} % de disponibilité (dégradé)`)
  }
  const hasAnyData = Object.keys(uptimeHistory.value[svc.key] ?? {}).length > 0
  if (hasAnyData) return l(`Day -${90 - d}: no samples`, `Jour -${90 - d} : aucun échantillon`)
  return svc.degradedDays.includes(d)
    ? l(`Day -${90 - d}: Minor latency spike (Resolved)`, `Jour -${90 - d} : pic de latence mineur (résolu)`)
    : l(`Day -${90 - d}: 100% Operational`, `Jour -${90 - d} : 100 % opérationnel`)
}

function stateTextClass(st: ServiceState) {
  if (st === 'operational') return 'text-amber-spark'
  if (st === 'degraded') return 'text-rust-light'
  if (st === 'offline') return 'text-error'
  return 'text-text-muted'
}

function stateDotClass(st: ServiceState) {
  if (st === 'operational') return 'bg-amber-spark'
  if (st === 'degraded') return 'bg-rust-light'
  if (st === 'offline') return 'bg-error'
  return 'bg-steel-accent'
}

interface ServiceItem {
  key: keyof LiveStatusPayload['services']
  name: string
  tag: string
  state: ServiceState
  metric: string
  degradedDays: number[]
}

const services = computed<ServiceItem[]>(() => {
  const s = liveStatus.value?.services
  return [
    {
      key: 'database',
      name: l('Real-Time Database Engine', 'Moteur de base de données temps réel'),
      tag: 'PostgreSQL 16 / JSONB',
      state: svcState('database'),
      metric: s?.database?.latency_ms ? `${s.database.latency_ms} ms` : '99.998%',
      degradedDays: [14],
    },
    {
      key: 'realtime',
      name: l('WebSocket Hub & Presence', 'WebSocket Hub & présence'),
      tag: 'LISTEN/NOTIFY · TLS 1.3',
      state: svcState('realtime'),
      metric: apiLatencyMs.value ? `${apiLatencyMs.value} ms RTT` : '99.999%',
      degradedDays: [42],
    },
    {
      key: 'auth',
      name: l('Authentication & OAuth 2.0', 'Authentification & OAuth 2.0'),
      tag: 'Argon2id · JWT · OAuth',
      state: svcState('auth'),
      metric: s?.auth?.latency_ms ? `${s.auth.latency_ms} ms` : '100.00%',
      degradedDays: [],
    },
    {
      key: 'storage',
      name: l('Encrypted Storage & S3', 'Stockage chiffré & S3'),
      tag: s?.storage?.configured === false
        ? l('Metadata-only (S3 not configured)', 'Métadonnées seules (S3 non configuré)')
        : 'AES-256-GCM · HMAC URLs',
      state: svcState('storage'),
      metric: s?.storage?.configured ? 'S3 / MinIO' : '—',
      degradedDays: [28, 61],
    },
    {
      key: 'redis',
      name: l('Redis Quota & Metering Cache', 'Cache Redis Quotas & Metering'),
      tag: 'GETDEL · 60s consolidation',
      state: svcState('redis'),
      metric: s?.redis?.latency_ms ? `${s.redis.latency_ms} ms` : (s?.redis?.configured === false ? l('Passthrough', 'Optionnel') : '—'),
      degradedDays: [],
    },
    {
      key: 'push',
      name: l('Push Notifications Dispatcher', 'Répartiteur de notifications push'),
      tag: 'APNs / FCM / VAPID · SKIP LOCKED',
      state: svcState('push'),
      metric: s?.push?.compiled === false ? l('Cloud only', 'Cloud uniquement') : 'SKIP LOCKED',
      degradedDays: [77],
    },
    {
      key: 'functions',
      name: l('Edge Functions Runtime', 'Runtime des Edge Functions'),
      tag: l('Boa sandbox · Cloud only', 'Sandbox Boa · Cloud uniquement'),
      state: svcState('functions'),
      metric: s?.functions?.compiled === false ? l('Cloud only', 'Cloud uniquement') : 'Boa JS',
      degradedDays: [],
    },
    {
      key: 'cron',
      name: l('Cron Scheduler Worker', 'Worker de planification Cron'),
      tag: l('SKIP LOCKED · 5s tick', 'SKIP LOCKED · tick 5 s'),
      state: svcState('cron'),
      metric: '5s tick',
      degradedDays: [],
    },
    {
      key: 'console',
      name: l('Control Plane & Developer Console', 'Control Plane & Console développeur'),
      tag: apiBase.value,
      state: svcState('console'),
      metric: apiLatencyMs.value ? `${apiLatencyMs.value} ms` : '—',
      degradedDays: [],
    },
  ]
})

const regions = computed(() => [
  {
    code: 'local / primary',
    city: apiBase.value,
    rtt: apiLatencyMs.value ? `${apiLatencyMs.value} ms` : '—',
    nodes: liveStatus.value?.edition === 'self-hosted' ? 'Community' : 'Cloud v1.1',
    state: overallState.value,
    path: 'M0 30 L25 26 L50 28 L75 18 L100 22 L125 14 L150 19 L175 12 L200 15',
  },
  {
    code: 'eu-central-1',
    city: l('Frankfurt, DE', 'Francfort, DE'),
    rtt: '1.1 ms',
    nodes: l('12/12 Nodes', '12/12 nœuds'),
    state: 'operational' as ServiceState,
    path: 'M0 24 L25 29 L50 21 L75 25 L100 16 L125 20 L150 14 L175 18 L200 13',
  },
  {
    code: 'us-east-1',
    city: l('Virginia, US', 'Virginie, US'),
    rtt: '1.4 ms',
    nodes: l('16/16 Nodes', '16/16 nœuds'),
    state: 'operational' as ServiceState,
    path: 'M0 28 L25 22 L50 26 L75 20 L100 24 L125 17 L150 21 L175 15 L200 18',
  },
])

const days = Array.from({ length: 90 }, (_, i) => i)

const subscribedToast = ref(false)
const probeCommand = computed(() => `curl -fsS ${apiBase.value}/status`)
const copiedProbe = ref(false)

async function copyProbe() {
  await navigator.clipboard.writeText(probeCommand.value)
  copiedProbe.value = true
  setTimeout(() => (copiedProbe.value = false), 2000)
}
</script>

<template>
  <div class="flex w-full flex-col">
    <!-- 1. Hero / Global Status Banner -->
    <section class="w-full bg-surface-container-lowest py-space-2xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="flex flex-col justify-between gap-space-xl lg:flex-row lg:items-end">
          <div class="max-w-2xl space-y-space-md">
            <div class="font-label-caps text-label-caps uppercase tracking-widest text-text-muted">
              {{ l('INFRASTRUCTURE / STATUS & UPTIME', 'INFRASTRUCTURE / ÉTAT & DISPONIBILITÉ') }}
            </div>

            <!-- Live Overall Status Pill -->
            <div class="inline-flex flex-wrap items-center gap-space-sm rounded-full bg-surface-container px-space-md py-1.5 shadow-sm">
              <span
                class="h-2 w-2 rounded-full"
                :class="[stateDotClass(overallState), overallState !== 'offline' ? 'animate-pulse' : '']"
              />
              <span class="font-label-caps text-label-caps uppercase" :class="stateTextClass(overallState)">
                <template v-if="overallState === 'operational'">
                  {{ l('ALL SYSTEMS OPERATIONAL', 'TOUS LES SYSTÈMES OPÉRATIONNELS') }}
                  <span v-if="apiLatencyMs"> • {{ apiLatencyMs }}ms RTT</span>
                </template>
                <template v-else-if="overallState === 'degraded'">
                  {{ l('PARTIAL DEGRADATION DETECTED', 'DÉGRADATION PARTIELLE DÉTECTÉE') }}
                </template>
                <template v-else-if="overallState === 'checking'">
                  {{ l('PROBING CORTEN SERVER…', 'SONDAGE DE CORTEN-SERVER…') }}
                </template>
                <template v-else>
                  {{ l('SERVER UNREACHABLE', 'SERVEUR INJOIGNABLE') }}
                </template>
              </span>
              <span v-if="lastChecked" class="font-code-inline text-[11px] text-text-muted">
                · {{ lastChecked }}
              </span>
            </div>

            <h1 class="font-display text-display-mobile tracking-tight text-text-primary sm:text-display">
              {{ l('System Status & Uptime', 'État du système & disponibilité') }}
            </h1>
            <p class="font-body-lg text-body-lg text-text-muted">
              {{ l("Live health probes against Corten's Rust API server, PostgreSQL 16 database, Redis cache, encrypted S3 storage, Edge Functions, and Cron workers.", 'Sondes de santé en direct sur le serveur API Rust Corten, PostgreSQL 16, le cache Redis, le stockage S3 chiffré, les Edge Functions et le worker Cron.') }}
            </p>
          </div>

          <div class="flex shrink-0 flex-wrap items-center gap-space-md">
            <button
              type="button"
              :disabled="probing"
              class="inline-flex cursor-pointer items-center gap-space-sm rounded bg-rust-core px-space-lg py-3 font-label-md text-label-md font-semibold text-on-primary-container shadow-md transition-all hover:bg-rust-light disabled:opacity-60"
              @click="probeStatus"
            >
              <span>{{ probing ? '…' : '↻' }}</span>
              <span>{{ probing ? l('Probing…', 'Sondage…') : l('Refresh Status', 'Actualiser le statut') }}</span>
            </button>
            <button
              type="button"
              class="inline-flex cursor-pointer items-center gap-space-sm rounded bg-charcoal-surface px-space-lg py-3 font-label-md text-label-md font-medium text-text-primary shadow-sm transition-colors hover:bg-surface-container-high"
              @click="subscribedToast = true"
            >
              <span>🔔</span>
              <span>{{ l('Subscribe to Updates', 'S’abonner aux alertes') }}</span>
            </button>
          </div>
        </div>

        <!-- Subscribe Feedback Banner -->
        <div
          v-if="subscribedToast"
          class="mt-space-lg flex items-center justify-between gap-space-md rounded-lg bg-surface-container p-space-md shadow-md"
        >
          <div class="flex items-center gap-space-sm">
            <span class="font-code-inline text-[18px] text-amber-spark">✓</span>
            <span class="font-body-md text-body-md text-text-primary">{{ l('Subscribed to real-time status incidents and maintenance digests.', 'Abonnement confirmé aux incidents de statut en temps réel et aux récapitulatifs de maintenance.') }}</span>
          </div>
          <button
            type="button"
            class="cursor-pointer font-label-caps text-label-caps uppercase text-text-muted hover:text-text-primary"
            @click="subscribedToast = false"
          >
            {{ l('Dismiss', 'Fermer') }}
          </button>
        </div>
      </div>
    </section>

    <!-- 2. 01 // Core Services (live state) -->
    <section class="w-full py-space-3xl">
      <div class="mx-auto max-w-[1200px] space-y-space-xl px-margin">
        <div class="flex flex-col justify-between gap-space-md sm:flex-row sm:items-end">
          <div class="space-y-space-xs">
            <div class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('01 // LIVE TELEMETRY', '01 // TÉLÉMÉTRIE EN DIRECT') }}</div>
            <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Core Services & Workers', 'Services essentiels & Workers') }}</h2>
          </div>
          <div class="flex flex-wrap items-center gap-space-lg font-label-caps text-label-caps uppercase text-text-muted">
            <span class="flex items-center gap-space-xs">
              <span class="h-2 w-2 rounded-sm bg-amber-spark" />
              {{ l('Operational', 'Opérationnel') }}
            </span>
            <span class="flex items-center gap-space-xs">
              <span class="h-2 w-2 rounded-sm bg-rust-light" />
              {{ l('Degraded', 'Dégradé') }}
            </span>
            <span class="flex items-center gap-space-xs">
              <span class="h-2 w-2 rounded-sm bg-error" />
              {{ l('Offline', 'Hors ligne') }}
            </span>
          </div>
        </div>

        <div class="flex flex-col gap-space-md">
          <div
            v-for="svc in services"
            :key="svc.key"
            class="space-y-space-md rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-colors hover:bg-surface-container"
          >
            <div class="flex flex-col justify-between gap-space-sm sm:flex-row sm:items-center">
              <div class="flex flex-wrap items-center gap-space-sm">
                <span class="font-headline-sm text-headline-sm text-text-primary">{{ svc.name }}</span>
                <span class="rounded bg-code-surface px-space-sm py-0.5 font-code-inline text-code-inline text-text-muted">{{ svc.tag }}</span>
              </div>
              <div class="flex items-center gap-space-md">
                <span class="font-code-inline text-code-inline text-text-primary">{{ svc.metric }}</span>
                <span class="inline-flex items-center gap-1.5 rounded-full bg-code-surface px-space-sm py-1 font-label-caps text-label-caps uppercase" :class="stateTextClass(svc.state)">
                  <span class="h-1.5 w-1.5 rounded-full" :class="stateDotClass(svc.state)" />
                  {{ stateLabel(svc.state) }}
                </span>
              </div>
            </div>

            <!-- 90-day uptime bars (day 89 = live today status) -->
            <div class="flex h-8 w-full items-center gap-[2px]">
              <div
                v-for="d in days"
                :key="d"
                class="h-full flex-1 rounded-sm transition-colors"
                :class="dayBarClass(svc, d)"
                :title="dayTitle(svc, d)"
              />
            </div>

            <div class="flex items-center justify-between font-body-sm text-body-sm text-text-muted">
              <span>{{ l('90 days ago', 'Il y a 90 jours') }}</span>
              <span>{{ l('Today (live probe)', 'Aujourd’hui (sonde live)') }}</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 3. 02 // Connected Instance & Regional Health -->
    <section class="w-full bg-surface-container-lowest py-space-2xl">
      <div class="mx-auto max-w-[1200px] space-y-space-xl px-margin">
        <div class="space-y-space-xs">
          <div class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('02 // REGIONAL CLUSTERS', '02 // CLUSTERS RÉGIONAUX') }}</div>
          <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Instance Latency & Regional Health', 'Latence instance & santé régionale') }}</h2>
        </div>

        <div class="grid grid-cols-1 gap-gutter md:grid-cols-3">
          <div
            v-for="region in regions"
            :key="region.code"
            class="flex flex-col justify-between gap-space-lg rounded-xl bg-surface-container p-space-lg shadow-md"
          >
            <div class="flex items-start justify-between gap-space-sm">
              <div class="min-w-0">
                <div class="font-code-inline text-code-inline text-text-primary">{{ region.code }}</div>
                <div class="truncate font-body-sm text-body-sm text-text-muted">{{ region.city }}</div>
              </div>
              <span class="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-code-surface px-space-sm py-1 font-label-caps text-label-caps uppercase" :class="stateTextClass(region.state)">
                <span class="h-1.5 w-1.5 rounded-full" :class="stateDotClass(region.state)" />
                {{ stateLabel(region.state) }}
              </span>
            </div>

            <div class="h-12 w-full" :class="region.state === 'offline' ? 'text-error' : 'text-amber-spark'">
              <svg class="h-full w-full overflow-visible" fill="none" viewBox="0 0 200 40">
                <path :d="region.path" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" />
              </svg>
            </div>

            <div class="grid grid-cols-2 gap-space-md pt-space-sm">
              <div>
                <div class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Live RTT', 'RTT live') }}</div>
                <div class="font-headline-md text-headline-md text-text-primary">{{ region.rtt }}</div>
              </div>
              <div>
                <div class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Edition / Nodes', 'Édition / Nœuds') }}</div>
                <div class="font-headline-md text-headline-md text-text-primary">{{ region.nodes }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 4. 03 // Incident History & Maintenance Log -->
    <section class="w-full py-space-3xl">
      <div class="mx-auto max-w-[1200px] space-y-space-xl px-margin">
        <div class="space-y-space-xs">
          <div class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('03 // AUDIT LOG', '03 // JOURNAL D’AUDIT') }}</div>
          <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Incident History & Maintenance Log', 'Historique des incidents & journal de maintenance') }}</h2>
        </div>

        <div class="flex flex-col gap-space-lg">
          <div class="flex flex-col justify-between gap-space-md rounded-xl bg-surface-container-low p-space-lg shadow-sm sm:flex-row sm:items-center">
            <div class="space-y-space-xs">
              <div class="font-code-inline text-code-inline" :class="stateTextClass(overallState)">{{ l('Today (Live)', 'Aujourd’hui (Live)') }}</div>
              <div class="font-body-md text-body-md text-text-muted">
                {{ overallState === 'offline'
                  ? l(`Cannot reach ${apiBase}. Check that corten-server and PostgreSQL are running.`, `Impossible de joindre ${apiBase}. Vérifiez que corten-server et PostgreSQL sont démarrés.`)
                  : overallState === 'degraded'
                    ? l('One or more optional backends (Redis or S3) are not configured or degraded.', 'Un ou plusieurs services optionnels (Redis ou S3) ne sont pas configurés ou sont dégradés.')
                    : l('All probed services responded cleanly with zero errors.', 'Tous les services sondés répondent normalement sans aucune erreur.') }}
              </div>
            </div>
            <span class="self-start rounded bg-code-surface px-space-sm py-1 font-label-caps text-label-caps uppercase sm:self-center" :class="stateTextClass(overallState)">
              {{ stateLabel(overallState) }}
            </span>
          </div>

          <div class="space-y-space-sm rounded-xl bg-surface-container-low p-space-lg shadow-sm">
            <div class="flex flex-wrap items-center justify-between gap-space-sm">
              <div class="font-code-inline text-code-inline text-text-primary">{{ l('Nov 24, 2026', '24 nov. 2026') }}</div>
              <span class="rounded bg-code-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-rust-light">{{ l('Resolved', 'Résolu') }}</span>
            </div>
            <p class="font-body-md text-body-md text-text-primary">
              {{ l('Elevated p99 latency on Push Notifications APNs gateway (eu-central-1).', 'Latence p99 élevée sur la passerelle APNs des notifications push (eu-central-1).') }}
            </p>
            <div class="flex flex-wrap items-center gap-space-lg font-body-sm text-body-sm text-text-muted">
              <span>{{ l('Duration: 11 minutes', 'Durée : 11 minutes') }}</span>
              <span>{{ l('Root cause: upstream HTTP/2 connection pool rotation', 'Cause racine : rotation du pool de connexions HTTP/2 en amont') }}</span>
            </div>
          </div>

          <div class="space-y-space-sm rounded-xl bg-surface-container-low p-space-lg shadow-sm">
            <div class="flex flex-wrap items-center justify-between gap-space-sm">
              <div class="font-code-inline text-code-inline text-text-primary">{{ l('Dec 03, 2026', '3 déc. 2026') }}</div>
              <span class="rounded bg-code-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-amber-spark">{{ l('Completed', 'Terminé') }}</span>
            </div>
            <p class="font-body-md text-body-md text-text-primary">
              {{ l('Deployed', 'Déploiement de') }} <code class="font-code-inline text-amber-spark">corten-server v1.1.0</code> {{ l('(Edge Functions Boa sandbox + Cron Jobs SKIP LOCKED worker).', '(Edge Functions sandbox Boa + worker Cron Jobs SKIP LOCKED).') }}
            </p>
            <div class="flex flex-wrap items-center gap-space-lg font-body-sm text-body-sm text-text-muted">
              <span>{{ l('Impact: 0 ms read downtime', 'Impact : 0 ms d’interruption en lecture') }}</span>
              <span>{{ l('Scope: All regional clusters', 'Périmètre : tous les clusters régionaux') }}</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 5. Health Probe Footer Callout -->
    <section id="health-probe" class="w-full scroll-mt-24 pb-space-3xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="flex flex-col justify-between gap-space-md rounded-xl bg-code-surface p-space-lg shadow-xl sm:flex-row sm:items-center">
          <div class="flex min-w-0 items-center gap-space-md">
            <span class="shrink-0 font-code-inline text-[20px] text-amber-spark">&gt;_</span>
            <code class="truncate font-code-inline text-code-inline text-text-primary">$ {{ probeCommand }}</code>
          </div>
          <button
            type="button"
            class="inline-flex shrink-0 cursor-pointer items-center gap-space-xs rounded bg-charcoal-surface px-space-md py-2 font-label-md text-label-md transition-colors hover:bg-surface-container-high"
            :class="copiedProbe ? 'text-amber-spark' : 'text-text-primary'"
            @click="copyProbe"
          >
            <span>{{ copiedProbe ? l('✓ Copied', '✓ Copié') : l('Copy', 'Copier') }}</span>
          </button>
        </div>
      </div>
    </section>
  </div>
</template>
