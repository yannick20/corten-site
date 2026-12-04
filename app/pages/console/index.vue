<script setup lang="ts">
import type { ConsoleProject } from '~/composables/useConsole'

definePageMeta({ layout: 'console' })

const { l } = useI18n()
const {
  isAuthenticated,
  projects,
  projectsLoading,
  projectsError,
  activeProject,
  activeApiKey,
  usage,
  usageRequestsPercent,
  functionsList,
  functionsAvailable,
  cronJobs,
  rulesList,
  sessions,
  health,
  isKycVerified,
  kycModalOpen,
  dashboardLoading,
  selectProject,
  fetchProjects,
  fetchProjectTelemetry,
  createProject,
  deleteProject,
  rotateKey,
  apiBase,
  authedFetch,
} = useConsole()

useHead({ title: computed(() => l('Dashboard — Corten Console', 'Tableau de bord — Corten Console')) })

// Real KPI computed values
const requestsCount = computed(() => usage.value?.requests ?? 0)
const requestsLimit = computed(() => {
  const max = usage.value?.max_requests ?? 100_000
  return max >= 1_000_000 ? `${Math.round(max / 1_000_000)}M` : `${Math.round(max / 1000)}k`
})
const documentsCount = computed(() => usage.value?.documents ?? 0)
const usersCount = computed(() => usage.value?.users ?? 0)
const wsPeak = computed(() => usage.value?.ws_peak ?? 0)
const pushesCount = computed(() => usage.value?.pushes ?? 0)
const storageBytes = computed(() => usage.value?.storage_bytes ?? 0)
const activeCronCount = computed(() => cronJobs.value.filter((j) => j.enabled).length)
const enabledFunctionsCount = computed(() => functionsList.value.filter((f) => f.enabled).length)

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

const storageQuotaPercent = computed(() =>
  Math.min(Math.round((storageBytes.value / (1024 * 1024 * 1024)) * 1000) / 10, 100),
)

function formatDate(iso?: string | null) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return iso.slice(0, 10)
  }
}

function formatTimeAgo(iso?: string | null) {
  if (!iso) return ''
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.max(0, Math.round(diff / 60_000))
  if (mins < 1) return l('now', 'maintenant')
  if (mins < 60) return `${mins}m`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h`
  return `${Math.round(hours / 24)}d`
}

// Live resource breakdown bars for the middle-left panel
const resourceMetrics = computed(() => [
  {
    label: l('API Requests (Free: 100k / day)', 'Requêtes API (Gratuit : 100k / jour)'),
    value: requestsCount.value.toLocaleString(),
    pct: usageRequestsPercent.value,
    barClass: 'bg-rust-core',
  },
  {
    label: l('Encrypted Storage (Free: 1 GB)', 'Stockage chiffré (Gratuit : 1 Go)'),
    value: formatBytes(storageBytes.value),
    pct: storageQuotaPercent.value,
    barClass: 'bg-amber-spark',
  },
  {
    label: l('JSONB Documents', 'Documents JSONB'),
    value: documentsCount.value.toLocaleString(),
    pct: Math.min(documentsCount.value > 0 ? Math.max(4, Math.round((documentsCount.value / 10_000) * 100)) : 0, 100),
    barClass: 'bg-rust-light',
  },
  {
    label: l('Push Notifications (Period)', 'Notifications Push (Période)'),
    value: pushesCount.value.toLocaleString(),
    pct: Math.min(Math.round((pushesCount.value / 1000) * 100), 100),
    barClass: 'bg-primary',
  },
])

// Real activity items derived from live API state (functions, crons, rules, sessions)
interface ActivityItem {
  id: string
  icon: string
  iconClass: string
  title: string
  sub: string
  time: string
}

const liveActivity = computed<ActivityItem[]>(() => {
  const items: ActivityItem[] = []
  for (const fn of functionsList.value.slice(0, 3)) {
    items.push({
      id: `fn-${fn.id}`,
      icon: 'ƒ',
      iconClass: 'text-rust-light',
      title: `${l('Edge Function', 'Edge Function')} ${fn.name}`,
      sub: `v${fn.version} • ${fn.verify_jwt ? 'JWT' : 'api_key'} • ${fn.timeout_ms}ms`,
      time: formatTimeAgo(fn.updated_at),
    })
  }
  for (const job of cronJobs.value.slice(0, 3)) {
    items.push({
      id: `cron-${job.id}`,
      icon: '⏱',
      iconClass: job.last_status === 'failed' ? 'text-error' : 'text-amber-spark',
      title: `${l('Cron Job', 'Tâche Cron')} ${job.name}`,
      sub: `${job.schedule} • ${job.target_type} • ${job.last_status ?? (job.enabled ? l('scheduled', 'planifié') : l('paused', 'en pause'))}`,
      time: formatTimeAgo(job.last_run_at),
    })
  }
  for (const rule of rulesList.value.slice(0, 2)) {
    items.push({
      id: `rule-${rule.collection}`,
      icon: '🛡',
      iconClass: 'text-amber-spark',
      title: `${l('Security Rule', 'Règle sécurité')} "${rule.collection}"`,
      sub: rule.encrypt ? 'AES-256-GCM encrypted' : l('Collection rule configured', 'Règle configurée'),
      time: '',
    })
  }
  if (!items.length && sessions.value.length) {
    const s = sessions.value[0]!
    items.push({
      id: `sess-${s.id}`,
      icon: '🔑',
      iconClass: 'text-amber-spark',
      title: l('Active Console Session', 'Session Console active'),
      sub: `${s.device_name || 'Web'} • ${s.platform || 'web'}`,
      time: formatTimeAgo(s.created_at),
    })
  }
  return items.slice(0, 5)
})

// New Project Modal (gated behind KYC verified)
const showNewProjectModal = ref(false)
const newProjectName = ref('')
const creatingProject = ref(false)
const createError = ref<string | null>(null)

function openNewProject() {
  if (!isAuthenticated.value) {
    navigateTo('/login')
    return
  }
  if (!isKycVerified.value) {
    kycModalOpen.value = true
    return
  }
  showNewProjectModal.value = true
}

async function handleCreateProject() {
  if (!isKycVerified.value || !newProjectName.value.trim()) return
  creatingProject.value = true
  createError.value = null
  try {
    await createProject(newProjectName.value)
    newProjectName.value = ''
    showNewProjectModal.value = false
  } catch (e: any) {
    createError.value = e?.message || l('Failed to create project', 'Échec de la création du projet')
  } finally {
    creatingProject.value = false
  }
}

// Archive / Restore (les archivés libèrent le slot du plan Free — 5 actifs max)
const archivingId = ref<string | null>(null)

async function archiveProject(p: ConsoleProject) {
  archivingId.value = p.id
  try {
    const res = await authedFetch(`${apiBase.value}/console/projects/${encodeURIComponent(p.id)}/archive`, { method: 'POST' })
    if (res.ok || res.status === 204) await fetchProjects()
  } finally {
    archivingId.value = null
  }
}

async function restoreProject(p: ConsoleProject) {
  archivingId.value = p.id
  try {
    const res = await authedFetch(`${apiBase.value}/console/projects/${encodeURIComponent(p.id)}/restore`, { method: 'POST' })
    if (!res.ok && res.status !== 204) {
      let msg = `HTTP ${res.status}`
      try {
        const b = await res.json()
        msg = b?.message || b?.error || msg
      } catch { /* ignore */ }
      projectsError.value = msg
    }
    await fetchProjects()
  } finally {
    archivingId.value = null
  }
}

// Delete Project Modal (gated behind KYC verified)
const deleteTarget = ref<ConsoleProject | null>(null)
const deleting = ref(false)
const deleteError = ref<string | null>(null)

function openDeleteModal(p: ConsoleProject) {
  if (!isKycVerified.value) return
  deleteTarget.value = p
  deleteError.value = null
}

async function confirmDeleteProject() {
  if (!isKycVerified.value || !deleteTarget.value) return
  deleting.value = true
  deleteError.value = null
  try {
    await deleteProject(deleteTarget.value.id)
    deleteTarget.value = null
  } catch (e: any) {
    deleteError.value = e?.message || l('Failed to delete project', 'Échec de la suppression du projet')
  } finally {
    deleting.value = false
  }
}

// Copy / Rotate API Key
const copiedKey = ref(false)
const rotatingKey = ref(false)

async function copyApiKey() {
  const key = activeApiKey.value
  if (!key) return
  await navigator.clipboard.writeText(key)
  copiedKey.value = true
  setTimeout(() => (copiedKey.value = false), 1800)
}

async function handleRotateKey() {
  if (!isKycVerified.value || !activeProject.value) return
  rotatingKey.value = true
  try {
    await rotateKey(activeProject.value.id)
  } finally {
    rotatingKey.value = false
  }
}

const maskedKey = computed(() => {
  const k = activeApiKey.value
  if (k) return `${k.slice(0, 14)}…${k.slice(-4)}`
  return activeProject.value
    ? l('Hashed — click Rotate to generate a new key', 'Hachée — cliquez sur Rotation pour générer une clé')
    : l('No project selected', 'Aucun projet sélectionné')
})

async function refreshAll() {
  await fetchProjects()
  if (activeProject.value) {
    await fetchProjectTelemetry(activeProject.value.id)
  }
}

onMounted(() => {
  fetchProjects()
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- Auth Banner if not signed in -->
    <div
      v-if="!isAuthenticated"
      class="flex flex-col items-start justify-between gap-3 rounded-xl border border-rust-core/60 bg-rust-core/10 p-4 sm:flex-row sm:items-center"
    >
      <div>
        <div class="font-label-md text-label-md font-semibold text-text-primary">
          {{ l('Sign in to access your projects', 'Connectez-vous pour accéder à vos projets') }}
        </div>
        <p class="font-body-sm text-body-sm text-text-muted">
          {{ l('Authenticate with your Developer Console account to create projects, rotate API keys, deploy Edge Functions, and schedule Cron Jobs.', 'Authentifiez-vous avec votre compte Console pour créer des projets, gérer vos clés API, déployer des Edge Functions et planifier des tâches Cron.') }}
        </p>
      </div>
      <div class="flex shrink-0 items-center gap-2">
        <NuxtLink to="/login" class="rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container hover:bg-rust-light">
          {{ l('Sign in', 'Connexion') }}
        </NuxtLink>
        <NuxtLink to="/register" class="rounded-lg border border-steel-accent bg-charcoal-surface px-4 py-2 font-label-md text-label-md text-text-primary hover:border-rust-core">
          {{ l('Create account', 'Créer un compte') }}
        </NuxtLink>
      </div>
    </div>

    <!-- Error banner if backend call failed -->
    <div
      v-if="projectsError"
      class="flex items-center justify-between gap-3 rounded-xl border border-error/40 bg-error-container/30 px-4 py-3 font-body-sm text-body-sm text-error"
    >
      <span>{{ projectsError }} — {{ l('check your session or server connection.', 'vérifiez votre session ou la connexion au serveur.') }}</span>
      <NuxtLink v-if="projectsError === 'Session expired'" to="/login" class="underline">{{ l('Sign in again', 'Se reconnecter') }}</NuxtLink>
    </div>

    <!-- 1. Page Header -->
    <section class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div class="flex flex-col gap-1.5">
        <div class="flex flex-wrap items-center gap-3">
          <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Dashboard', 'Tableau de bord') }}</h1>
          <div class="inline-flex items-center gap-2 rounded-full border border-steel-accent bg-charcoal-surface px-2.5 py-1">
            <span class="h-1.5 w-1.5 rounded-full" :class="health.ok ? 'animate-pulse bg-amber-spark' : 'bg-error'" />
            <span class="font-label-caps text-[10px]" :class="health.ok ? 'text-amber-spark' : 'text-error'">
              {{ health.ok
                ? `CORTEN SERVER • ${health.latencyMs ?? 1}ms RTT`
                : l('SERVER UNREACHABLE', 'SERVEUR INJOIGNABLE') }}
            </span>
          </div>
        </div>
        <p class="font-body-md text-body-md text-text-muted">
          <template v-if="activeProject">
            {{ l('Live data for project', 'Données en direct du projet') }}
            <code class="font-code-inline text-amber-spark">{{ activeProject.name }}</code>
            <span v-if="usage?.period"> · {{ l('period', 'période') }} {{ usage.period }}</span>
          </template>
          <template v-else>
            {{ l('Create your first project to start tracking usage, functions, and cron jobs.', 'Créez votre premier projet pour suivre l’usage, vos Edge Functions et vos tâches Cron.') }}
          </template>
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <button
          v-if="isAuthenticated"
          type="button"
          class="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-steel-accent bg-charcoal-surface/60 px-3.5 py-2 font-label-md text-label-md text-text-primary transition-colors duration-150 hover:border-rust-core hover:bg-charcoal-surface"
          @click="refreshAll"
        >
          <span>{{ dashboardLoading || projectsLoading ? '…' : '↻' }}</span>
          <span>{{ l('Refresh', 'Actualiser') }}</span>
        </button>
        <button
          type="button"
          :disabled="isAuthenticated && !isKycVerified"
          :title="isAuthenticated && !isKycVerified ? l('Complete KYC verification to unlock', 'Complétez votre vérification KYC pour débloquer') : ''"
          class="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors duration-150 hover:bg-rust-light disabled:cursor-not-allowed disabled:opacity-45"
          @click="openNewProject"
        >
          <span>{{ isAuthenticated && !isKycVerified ? '🔒' : '+' }}</span>
          <span>{{ l('New Project', 'Nouveau projet') }}</span>
        </button>
      </div>
    </section>

    <!-- 2. 4 Live KPI Telemetry Cards -->
    <section class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <!-- KPI 1: API Requests -->
      <div class="rust-glow flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-charcoal-surface p-4 transition-all duration-150">
        <div class="flex items-center justify-between">
          <span class="font-label-md text-label-md text-text-muted">{{ l('API Requests', 'Requêtes API') }}</span>
          <span class="rounded-full border border-rust-core/40 bg-rust-core/15 px-2 py-0.5 font-code-inline text-[11px] text-amber-spark">{{ usageRequestsPercent }}%</span>
        </div>
        <div class="flex items-baseline gap-2">
          <span class="font-code-inline text-headline-md font-bold text-text-primary">{{ requestsCount.toLocaleString() }}</span>
          <span class="font-body-sm text-body-sm text-text-muted">{{ l(`/ ${requestsLimit} limit`, `/ ${requestsLimit} limite`) }}</span>
        </div>
        <div class="flex flex-col gap-1.5">
          <div class="h-1.5 w-full overflow-hidden rounded-full bg-code-surface">
            <div class="h-full rounded-full bg-rust-core transition-all duration-300" :style="{ width: `${usageRequestsPercent}%` }" />
          </div>
          <span class="font-label-caps text-[10px] text-text-muted">{{ usage?.period ? `${l('PERIOD', 'PÉRIODE')} ${usage.period}` : l('NO TRAFFIC YET', 'AUCUN TRAFIC') }}</span>
        </div>
      </div>

      <!-- KPI 2: Users & WebSockets -->
      <div class="rust-glow flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-charcoal-surface p-4 transition-all duration-150">
        <div class="flex items-center justify-between">
          <span class="font-label-md text-label-md text-text-muted">{{ l('Users & Realtime', 'Utilisateurs & Temps réel') }}</span>
          <span class="inline-flex items-center gap-1.5 rounded-full border border-steel-accent bg-code-surface px-2 py-0.5 font-label-caps text-[10px] text-amber-spark">
            <span class="h-1.5 w-1.5 rounded-full" :class="health.ok ? 'animate-pulse bg-amber-spark' : 'bg-steel-accent'" />
            WS PEAK: {{ wsPeak }}
          </span>
        </div>
        <div class="flex items-baseline gap-2">
          <span class="font-code-inline text-headline-md font-bold text-text-primary">{{ usersCount.toLocaleString() }}</span>
          <span class="font-body-sm text-body-sm text-text-muted">{{ l('end-users', 'utilisateurs') }}</span>
        </div>
        <div class="flex items-center justify-between border-t border-steel-accent/50 pt-1">
          <span class="font-body-sm text-body-sm text-text-muted">{{ l('JSONB Documents', 'Documents JSONB') }}</span>
          <span class="font-code-inline text-body-sm text-amber-spark">{{ documentsCount.toLocaleString() }}</span>
        </div>
      </div>

      <!-- KPI 3: Edge Functions & Cron -->
      <div class="rust-glow flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-charcoal-surface p-4 transition-all duration-150">
        <div class="flex items-center justify-between">
          <span class="font-label-md text-label-md text-text-muted">{{ l('Edge & Cron', 'Edge & Cron') }}</span>
          <span class="font-code-inline text-[15px] text-rust-light">ƒ / ⏱</span>
        </div>
        <div class="flex items-baseline gap-2">
          <span class="font-code-inline text-headline-md font-bold text-text-primary">{{ functionsList.length }}</span>
          <span class="font-body-sm text-body-sm text-text-muted">
            {{ functionsAvailable ? l('functions', 'fonctions') : l('Cloud only', 'Cloud uniquement') }}
          </span>
        </div>
        <div class="flex items-center justify-between border-t border-steel-accent/50 pt-1">
          <span class="font-body-sm text-body-sm text-text-muted">{{ l('Scheduled Cron Jobs', 'Tâches Cron') }}</span>
          <span class="font-code-inline text-body-sm text-text-primary">{{ activeCronCount }} / {{ cronJobs.length }} {{ l('active', 'actifs') }}</span>
        </div>
      </div>

      <!-- KPI 4: Storage & Push -->
      <div class="rust-glow flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-charcoal-surface p-4 transition-all duration-150">
        <div class="flex items-center justify-between">
          <span class="font-label-md text-label-md text-text-muted">{{ l('Storage & Push', 'Stockage & Push') }}</span>
          <span class="font-code-inline text-[15px] text-text-muted">▤</span>
        </div>
        <div class="flex items-baseline gap-2">
          <span class="font-code-inline text-headline-md font-bold text-text-primary">{{ formatBytes(storageBytes) }}</span>
          <span class="font-body-sm text-body-sm text-text-muted">/ {{ l('1 GB', '1 Go') }}</span>
        </div>
        <div class="flex items-center justify-between border-t border-steel-accent/50 pt-1">
          <span class="font-body-sm text-body-sm text-text-muted">{{ l('Pushes sent', 'Push envoyés') }}</span>
          <span class="font-code-inline text-body-sm text-amber-spark">{{ pushesCount.toLocaleString() }}</span>
        </div>
      </div>
    </section>

    <!-- 3. Middle Section (8 cols Live Quota Breakdown + 4 cols Server & Module Health) -->
    <section class="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <!-- Real Quota & Resource Breakdown -->
      <div class="flex flex-col justify-between gap-4 rounded-xl border border-steel-accent bg-charcoal-surface p-5 lg:col-span-8">
        <div class="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Project Quotas & Resource Usage', 'Quotas & Consommation du projet') }}</h2>
            <p class="font-body-sm text-body-sm text-text-muted">
              {{ activeProject
                ? l('Consolidated from PostgreSQL usage_counters and live project modules.', 'Consolidé depuis usage_counters PostgreSQL et les modules actifs du projet.')
                : l('Select or create a project to inspect its real-time usage.', 'Sélectionnez ou créez un projet pour consulter sa consommation.') }}
            </p>
          </div>
          <span class="self-start rounded border border-steel-accent bg-code-surface px-2.5 py-1 font-code-inline text-[11px] text-amber-spark">
            {{ rulesList.length }} {{ l('security rule(s)', 'règle(s) sécurité') }}
          </span>
        </div>

        <div class="flex flex-col gap-4 rounded-lg border border-steel-accent/70 bg-code-surface p-4">
          <div v-for="m in resourceMetrics" :key="m.label" class="flex flex-col gap-1.5">
            <div class="flex items-center justify-between font-body-sm text-body-sm">
              <span class="text-text-muted">{{ m.label }}</span>
              <span class="font-code-inline font-semibold text-text-primary">{{ m.value }}</span>
            </div>
            <div class="h-2 w-full overflow-hidden rounded-full bg-charcoal-surface">
              <div
                class="h-full rounded-full transition-all duration-300"
                :class="m.barClass"
                :style="{ width: `${Math.max(m.pct, m.value !== '0' && m.value !== '0 B' ? 2 : 0)}%` }"
              />
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3 border-t border-steel-accent/50 pt-3 font-body-sm text-body-sm text-text-muted">
          <span>{{ l('Active Console Sessions:', 'Sessions Console actives :') }} <strong class="font-code-inline text-text-primary">{{ sessions.length }}</strong></span>
          <span>{{ l('Enabled Edge Functions:', 'Edge Functions actives :') }} <strong class="font-code-inline text-text-primary">{{ enabledFunctionsCount }}</strong></span>
          <span>{{ l('Active Cron Jobs:', 'Tâches Cron actives :') }} <strong class="font-code-inline text-text-primary">{{ activeCronCount }}</strong></span>
        </div>
      </div>

      <!-- Server & Services Health (real probe) -->
      <div class="flex flex-col justify-between gap-4 rounded-xl border border-steel-accent bg-charcoal-surface p-5 lg:col-span-4">
        <div class="flex items-center justify-between">
          <div>
            <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Server & Modules Status', 'Statut Serveur & Modules') }}</h2>
            <p class="font-body-sm text-body-sm text-text-muted">{{ l('Live probe against corten-server', 'Sonde en direct sur corten-server') }}</p>
          </div>
          <span
            class="rounded border border-steel-accent bg-code-surface px-2 py-0.5 font-label-caps text-[10px]"
            :class="health.ok ? 'text-amber-spark' : 'text-error'"
          >{{ health.ok ? 'ONLINE' : 'OFFLINE' }}</span>
        </div>

        <div class="flex flex-col gap-2.5">
          <div class="flex items-center justify-between rounded-lg border border-rust-core/60 bg-code-surface p-3">
            <div class="flex items-center gap-2.5">
              <span class="h-2 w-2 rounded-full" :class="health.ok ? 'bg-amber-spark' : 'bg-error'" />
              <div>
                <div class="font-code-inline text-label-md font-semibold text-text-primary">GET /healthz</div>
                <span class="font-body-sm text-body-sm text-text-muted">
                  {{ health.checkedAt ? `${l('Checked at', 'Vérifié à')} ${health.checkedAt}` : l('Not checked yet', 'En attente') }}
                </span>
              </div>
            </div>
            <span class="font-code-inline text-body-sm font-semibold text-amber-spark">
              {{ health.latencyMs ? `${health.latencyMs}ms` : '—' }}
            </span>
          </div>

          <div class="flex items-center justify-between rounded-lg border border-steel-accent bg-code-surface p-3">
            <div class="flex items-center gap-2.5">
              <span class="h-2 w-2 rounded-full" :class="functionsAvailable ? 'bg-amber-spark' : 'bg-steel-accent'" />
              <div>
                <div class="font-code-inline text-label-md font-semibold text-text-primary">Edge Functions</div>
                <span class="font-body-sm text-body-sm text-text-muted">
                  {{ functionsAvailable ? l('Boa JS sandbox compiled', 'Sandbox JS Boa compilée') : l('Community edition (404)', 'Édition Community (404)') }}
                </span>
              </div>
            </div>
            <span class="font-code-inline text-body-sm text-text-primary">{{ functionsList.length }}</span>
          </div>

          <div class="flex items-center justify-between rounded-lg border border-steel-accent bg-code-surface p-3">
            <div class="flex items-center gap-2.5">
              <span class="h-2 w-2 rounded-full bg-amber-spark" />
              <div>
                <div class="font-code-inline text-label-md font-semibold text-text-primary">Cron Scheduler</div>
                <span class="font-body-sm text-body-sm text-text-muted">SKIP LOCKED • 5s tick</span>
              </div>
            </div>
            <span class="font-code-inline text-body-sm text-text-primary">{{ cronJobs.length }}</span>
          </div>
        </div>

        <div class="flex items-center justify-between rounded-lg border border-steel-accent/70 bg-surface-container-low p-3">
          <span class="font-body-sm text-body-sm text-text-muted">{{ l('Security Rules', 'Règles de sécurité') }}</span>
          <span class="font-code-inline text-body-sm text-text-primary">{{ rulesList.length }} {{ l('collections', 'collections') }}</span>
        </div>
      </div>
    </section>

    <!-- 4. Bottom Section (7 cols Real Projects Table + 5 cols Live Activity & API Key) -->
    <section class="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <!-- Active Projects Table -->
      <div class="flex flex-col overflow-hidden rounded-xl border border-steel-accent bg-charcoal-surface lg:col-span-7">
        <div class="flex items-center justify-between border-b border-steel-accent px-5 py-4">
          <div>
            <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Active Projects', 'Projets actifs') }}</h2>
            <p class="font-body-sm text-body-sm text-text-muted">
              {{ projects.length }} {{ l('project(s) in your workspace', 'projet(s) dans votre espace') }}
            </p>
          </div>
          <button
            v-if="isAuthenticated"
            type="button"
            :disabled="!isKycVerified"
            :title="!isKycVerified ? l('Complete KYC verification to unlock', 'Complétez votre vérification KYC pour débloquer') : ''"
            class="cursor-pointer font-label-md text-label-md text-rust-light transition-colors hover:text-amber-spark disabled:cursor-not-allowed disabled:opacity-45"
            @click="openNewProject"
          >
            {{ !isKycVerified ? '🔒' : '+' }} {{ l('New', 'Nouveau') }}
          </button>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-left">
            <thead>
              <tr class="border-b border-steel-accent bg-charcoal-base">
                <th class="px-5 py-2.5 font-label-caps text-[10px] text-text-muted">{{ l('Project', 'Projet') }}</th>
                <th class="px-4 py-2.5 font-label-caps text-[10px] text-text-muted">ID</th>
                <th class="px-4 py-2.5 font-label-caps text-[10px] text-text-muted">{{ l('Created', 'Créé le') }}</th>
                <th class="px-5 py-2.5 text-right font-label-caps text-[10px] text-text-muted">{{ l('Actions', 'Actions') }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-steel-accent/50">
              <tr
                v-for="proj in projects"
                :key="proj.id"
                class="transition-colors hover:bg-rust-core/5"
                :class="activeProject?.id === proj.id ? 'bg-rust-core/10' : ''"
              >
                <td class="px-5 py-3">
                  <div class="flex items-center gap-2">
                    <span class="h-2 w-2 rounded-full" :class="activeProject?.id === proj.id ? 'bg-amber-spark' : 'bg-steel-accent'" />
                    <span class="font-code-inline text-body-md font-medium text-text-primary">{{ proj.name }}</span>
                    <span
                      v-if="proj.status === 'archived'"
                      class="rounded bg-charcoal-base px-1.5 py-0.5 font-label-caps text-[10px] uppercase text-text-muted"
                    >{{ l('Archived', 'Archivé') }}</span>
                  </div>
                </td>
                <td class="px-4 py-3 font-code-inline text-body-sm text-text-muted">{{ proj.id.slice(0, 13) }}…</td>
                <td class="px-4 py-3 font-body-sm text-body-sm text-text-muted">{{ formatDate(proj.created_at) }}</td>
                <td class="px-5 py-3 text-right">
                  <div class="inline-flex items-center gap-3">
                    <button
                      v-if="proj.status !== 'archived'"
                      type="button"
                      class="cursor-pointer font-body-sm text-body-sm text-rust-light transition-colors hover:text-amber-spark"
                      @click="selectProject(proj.id)"
                    >
                      {{ activeProject?.id === proj.id ? l('Selected', 'Actif') : l('Select', 'Sélectionner') }}
                    </button>
                    <button
                      v-if="proj.status === 'archived'"
                      type="button"
                      :disabled="archivingId === proj.id"
                      class="cursor-pointer font-body-sm text-body-sm text-amber-spark transition-colors hover:text-rust-light disabled:opacity-40"
                      @click="restoreProject(proj)"
                    >
                      {{ archivingId === proj.id ? '…' : l('Restore', 'Restaurer') }}
                    </button>
                    <button
                      v-else
                      type="button"
                      :disabled="archivingId === proj.id"
                      class="cursor-pointer font-body-sm text-body-sm text-text-muted transition-colors hover:text-amber-spark disabled:opacity-40"
                      @click="archiveProject(proj)"
                    >
                      {{ archivingId === proj.id ? '…' : l('Archive', 'Archiver') }}
                    </button>
                    <button
                      type="button"
                      :disabled="!isKycVerified"
                      :title="!isKycVerified ? l('Complete KYC verification to unlock', 'Complétez votre vérification KYC pour débloquer') : ''"
                      class="cursor-pointer font-body-sm text-body-sm text-text-muted transition-colors hover:text-error disabled:cursor-not-allowed disabled:opacity-40"
                      @click="openDeleteModal(proj)"
                    >
                      {{ l('Delete', 'Supprimer') }}
                    </button>
                  </div>
                </td>
              </tr>
              <tr v-if="!projects.length">
                <td colspan="4" class="px-5 py-8 text-center font-body-sm text-body-sm text-text-muted">
                  {{ isAuthenticated
                    ? l('No projects yet. Click "+ New Project" to create your first project.', 'Aucun projet pour le moment. Cliquez sur « + Nouveau projet » pour commencer.')
                    : l('Sign in to list and manage your Corten projects.', 'Connectez-vous pour lister et gérer vos projets Corten.') }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Right (5 cols): Live Project Resources + Project API Key -->
      <div class="flex flex-col gap-4 lg:col-span-5">
        <div class="flex flex-col gap-3.5 rounded-xl border border-steel-accent bg-charcoal-surface p-5">
          <div class="flex items-center justify-between">
            <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Project Resources & Activity', 'Ressources & Activité') }}</h2>
            <span class="font-label-caps text-[10px] text-text-muted">LIVE</span>
          </div>

          <div v-if="liveActivity.length" class="flex flex-col gap-2.5">
            <div
              v-for="item in liveActivity"
              :key="item.id"
              class="flex items-start justify-between gap-3 rounded-lg border border-steel-accent/60 bg-code-surface p-2.5"
            >
              <div class="flex items-start gap-2.5">
                <span class="mt-0.5 font-code-inline text-[14px]" :class="item.iconClass">{{ item.icon }}</span>
                <div>
                  <p class="font-body-sm text-body-sm text-text-primary">{{ item.title }}</p>
                  <span class="font-body-sm text-[11px] text-text-muted">{{ item.sub }}</span>
                </div>
              </div>
              <span v-if="item.time" class="shrink-0 font-code-inline text-[11px] text-text-muted">{{ item.time }}</span>
            </div>
          </div>
          <div v-else class="rounded-lg border border-steel-accent/50 bg-code-surface p-4 text-center font-body-sm text-body-sm text-text-muted">
            {{ l('No functions, cron jobs, or custom rules deployed on this project yet.', 'Aucune Edge Function, tâche Cron ou règle personnalisée sur ce projet pour le moment.') }}
          </div>
        </div>

        <!-- Project API Key Card -->
        <div class="flex flex-col gap-2 rounded-xl border border-steel-accent bg-charcoal-surface p-4">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-[10px] text-text-muted">{{ l('PROJECT API KEY', 'CLÉ API DU PROJET') }}</span>
            <span v-if="activeProject" class="font-body-sm text-[11px] text-amber-spark">{{ activeProject.name }}</span>
          </div>
          <div class="flex items-center justify-between gap-2 rounded-lg border border-steel-accent bg-code-surface px-3 py-2">
            <code class="truncate font-code-inline text-code-inline text-text-primary">{{ maskedKey }}</code>
            <div class="flex shrink-0 items-center gap-1.5">
              <button
                v-if="activeApiKey"
                type="button"
                class="cursor-pointer rounded border border-steel-accent bg-charcoal-surface px-2 py-1 font-body-sm text-[12px] text-text-muted transition-colors hover:border-rust-core hover:text-text-primary"
                @click="copyApiKey"
              >
                {{ copiedKey ? l('✓ Copied', '✓ Copié') : l('Copy', 'Copier') }}
              </button>
              <button
                v-if="activeProject"
                type="button"
                :disabled="rotatingKey || !isKycVerified"
                :title="!isKycVerified ? l('Complete KYC verification to unlock', 'Complétez votre vérification KYC pour débloquer') : ''"
                class="cursor-pointer rounded border border-rust-core/60 bg-rust-core/15 px-2 py-1 font-body-sm text-[12px] text-rust-light transition-colors hover:bg-rust-core hover:text-on-primary-container disabled:cursor-not-allowed disabled:opacity-45"
                @click="handleRotateKey"
              >
                {{ rotatingKey ? '…' : (!isKycVerified ? '🔒 ' : '') + l('Rotate', 'Rotation') }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- New Project Modal -->
    <Teleport to="body">
      <div
        v-if="showNewProjectModal"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        @click.self="showNewProjectModal = false"
      >
        <div class="w-full max-w-md rounded-xl border border-steel-accent bg-charcoal-surface p-6 shadow-2xl">
          <div class="mb-4 flex items-center justify-between">
            <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Create New Project', 'Créer un nouveau projet') }}</h3>
            <button type="button" class="cursor-pointer text-text-muted hover:text-text-primary" @click="showNewProjectModal = false">✕</button>
          </div>

          <div v-if="createError" class="mb-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
            {{ createError }}
          </div>

          <form class="flex flex-col gap-4" @submit.prevent="handleCreateProject">
            <div class="flex flex-col gap-1.5">
              <label for="new-proj-name" class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Project Name', 'Nom du projet') }}</label>
              <input
                id="new-proj-name"
                v-model="newProjectName"
                type="text"
                required
                :placeholder="l('e.g. my-app', 'ex. mon-app')"
                class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-code-inline text-text-primary focus:border-rust-core focus:outline-none"
              >
            </div>
            <div class="flex justify-end gap-2">
              <button
                type="button"
                class="cursor-pointer rounded-lg border border-steel-accent px-4 py-2 font-label-md text-label-md text-text-muted hover:text-text-primary"
                @click="showNewProjectModal = false"
              >
                {{ l('Cancel', 'Annuler') }}
              </button>
              <button
                type="submit"
                :disabled="creatingProject"
                class="cursor-pointer rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container hover:bg-rust-light disabled:opacity-50"
              >
                {{ creatingProject ? l('Creating…', 'Création…') : l('Create Project', 'Créer le projet') }}
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Delete Project Confirmation Modal -->
      <div
        v-if="deleteTarget"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        @click.self="deleteTarget = null"
      >
        <div class="w-full max-w-md rounded-xl border border-error/50 bg-charcoal-surface p-6 shadow-2xl">
          <h3 class="mb-2 font-headline-sm text-headline-sm text-text-primary">{{ l('Delete Project?', 'Supprimer le projet ?') }}</h3>
          <p class="mb-4 font-body-sm text-body-sm text-text-muted">
            {{ l('Deleting', 'La suppression de') }}
            <code class="font-code-inline text-error">{{ deleteTarget.name }}</code>
            {{ l('permanently removes its collections, users, files, functions, and cron jobs.', 'efface définitivement ses collections, utilisateurs, fichiers, fonctions et tâches cron.') }}
          </p>
          <div v-if="deleteError" class="mb-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
            {{ deleteError }}
          </div>
          <div class="flex justify-end gap-2">
            <button
              type="button"
              class="cursor-pointer rounded-lg border border-steel-accent px-4 py-2 font-label-md text-label-md text-text-muted hover:text-text-primary"
              @click="deleteTarget = null"
            >
              {{ l('Cancel', 'Annuler') }}
            </button>
            <button
              type="button"
              :disabled="deleting"
              class="cursor-pointer rounded-lg bg-error-container px-4 py-2 font-label-md text-label-md font-semibold text-error hover:brightness-110 disabled:opacity-50"
              @click="confirmDeleteProject"
            >
              {{ deleting ? l('Deleting…', 'Suppression…') : l('Delete permanently', 'Supprimer définitivement') }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.rust-glow:hover {
  box-shadow: 0 0 0 1px #C0512F, 0 8px 24px -4px rgba(192, 81, 47, 0.25);
}
</style>
