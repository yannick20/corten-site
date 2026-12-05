<script setup lang="ts">
definePageMeta({ layout: 'console' })

const route = useRoute()
const { l } = useI18n()
const {
  apiBase,
  authedFetch,
  isAuthenticated,
  projects,
  activeProject,
  isKycVerified,
  kycModalOpen,
  selectProject,
  fetchProjects,
  fetchProjectTelemetry,
  rotateKey,
  deleteProject,
} = useConsole()

const projectId = computed(() => String(route.params.id))
const project = computed(() => projects.value.find((p) => p.id === projectId.value) ?? null)

useHead({ title: computed(() =>
  project.value
    ? l(`${project.value.name} — Corten Console`, `${project.value.name} — Console Corten`)
    : l('Project — Corten Console', 'Projet — Console Corten'),
) })

// ---------------------------------------------------------------------------
// Usage + limites du plan de CE projet (fetch local, sans toucher l'état
// global du projet actif)
// ---------------------------------------------------------------------------
interface ProjectUsageDetail {
  requests: number
  documents: number
  storage_bytes: number
  pushes: number
  users: number
  ws_peak: number
  period: string
  plan_code: string
  max_requests: number
  max_documents: number
  max_storage_bytes: number
  max_users: number
  max_pushes: number
  max_ws_connections: number
}

const usage = ref<ProjectUsageDetail | null>(null)
const usageLoading = ref(false)
const usageError = ref<string | null>(null)

const fmtBytes = (b: number) => b >= 1_073_741_824 ? `${(b / 1_073_741_824).toFixed(1)} GB` : `${(b / 1_048_576).toFixed(1)} MB`

async function loadUsage() {
  if (!isAuthenticated.value || !projectId.value) return
  usageLoading.value = true
  usageError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/projects/${encodeURIComponent(projectId.value)}/usage`)
    if (res.ok) {
      const body = await res.json()
      usage.value = body?.data ?? null
    } else {
      usageError.value = `HTTP ${res.status}`
    }
  } catch {
    usageError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    usageLoading.value = false
  }
}

const usageCards = computed(() => {
  const u = usage.value
  if (!u) return []
  return [
    { label: l('API Requests', 'Requêtes API'), value: u.requests.toLocaleString(), cap: `/ ${u.max_requests.toLocaleString()}`, percent: Math.min((u.requests / u.max_requests) * 100, 100) },
    { label: l('Storage', 'Stockage'), value: fmtBytes(u.storage_bytes), cap: `/ ${fmtBytes(u.max_storage_bytes)}`, percent: Math.min((u.storage_bytes / u.max_storage_bytes) * 100, 100) },
    { label: l('Realtime Peak', 'Pic Temps Réel'), value: u.ws_peak.toLocaleString(), cap: `/ ${u.max_ws_connections.toLocaleString()}`, percent: Math.min((u.ws_peak / u.max_ws_connections) * 100, 100) },
    { label: l('Documents', 'Documents'), value: u.documents.toLocaleString(), cap: `/ ${u.max_documents.toLocaleString()}`, percent: Math.min((u.documents / u.max_documents) * 100, 100) },
    { label: l('Push', 'Push'), value: u.pushes.toLocaleString(), cap: `/ ${u.max_pushes.toLocaleString()}`, percent: Math.min((u.pushes / u.max_pushes) * 100, 100) },
    { label: l('Auth Users', 'Utilisateurs Auth'), value: u.users.toLocaleString(), cap: `/ ${u.max_users.toLocaleString()}`, percent: Math.min((u.users / u.max_users) * 100, 100) },
  ]
})

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------
const busy = ref<string | null>(null)
const actionError = ref<string | null>(null)
const newKey = ref<string | null>(null)
const keyCopied = ref(false)
const showDeleteModal = ref(false)
const deleting = ref(false)
const deleteError = ref<string | null>(null)

async function doArchive() {
  busy.value = 'archive'
  actionError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/projects/${encodeURIComponent(projectId.value)}/archive`, { method: 'POST' })
    if (!res.ok && res.status !== 204) actionError.value = `HTTP ${res.status}`
    await fetchProjects()
  } finally {
    busy.value = null
  }
}

async function doRestore() {
  busy.value = 'restore'
  actionError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/projects/${encodeURIComponent(projectId.value)}/restore`, { method: 'POST' })
    if (!res.ok && res.status !== 204) {
      let msg = `HTTP ${res.status}`
      try {
        const b = await res.json()
        msg = b?.message || b?.error || msg
      } catch { /* ignore */ }
      actionError.value = msg
    }
    await reloadAll()
  } finally {
    busy.value = null
  }
}

async function doRotate() {
  busy.value = 'rotate'
  actionError.value = null
  try {
    const key = await rotateKey(projectId.value)
    newKey.value = key
  } catch (e: any) {
    actionError.value = e?.message || `HTTP error`
  } finally {
    busy.value = null
  }
}

async function reloadAll() {
  await fetchProjects()
  await reloadProjectData()
}

async function copyKey() {
  if (!newKey.value) return
  try {
    await navigator.clipboard.writeText(newKey.value)
    keyCopied.value = true
    setTimeout(() => (keyCopied.value = false), 1500)
  } catch { /* clipboard indisponible */ }
}

async function doDelete() {
  deleting.value = true
  deleteError.value = null
  try {
    await deleteProject(projectId.value)
    await fetchProjects()
    navigateTo('/console/projects')
  } catch (e: any) {
    deleteError.value = e?.message || 'HTTP error'
  } finally {
    deleting.value = false
  }
}

// ---------------------------------------------------------------------------
// Membres du projet (ceux qui ont ce projet dans leurs accès assignés)
// ---------------------------------------------------------------------------
interface TeamMemberLite {
  id: string
  email: string
  role: string
  status: string
}

const projectMembers = ref<TeamMemberLite[]>([])
const membersLoading = ref(false)

async function loadProjectMembers() {
  if (!isAuthenticated.value) return
  membersLoading.value = true
  try {
    const res = await authedFetch(`${apiBase.value}/console/team`)
    const members: TeamMemberLite[] = res.ok ? ((await res.json())?.data ?? []) : []
    // Pour chaque membre confirmé : ses projets assignés → garde ce projet
    const confirmed = members.filter(m => m.status === 'active')
    const withAccess: TeamMemberLite[] = []
    await Promise.all(confirmed.map(async (m) => {
      try {
        const r = await authedFetch(`${apiBase.value}/console/team/members/${encodeURIComponent(m.id)}/projects`)
        if (!r.ok) return
        const assigned: string[] = (await r.json())?.data ?? []
        if (assigned.includes(projectId.value)) withAccess.push(m)
      } catch { /* ignore */ }
    }))
    // Le propriétaire a accès à tous les projets par défaut
    const owner = members.find(m => m.role === 'owner' && m.status === 'active')
    if (owner) withAccess.unshift(owner)
    projectMembers.value = withAccess
  } finally {
    membersLoading.value = false
  }
}

// ---------------------------------------------------------------------------
// Collections du projet — source : table documents (DISTINCT), + statut règle
// ---------------------------------------------------------------------------
interface CollectionLite {
  collection: string
  documents: number
  hasRule: boolean
  encrypted: boolean
}

const collections = ref<CollectionLite[]>([])
const collectionsLoading = ref(false)

async function loadCollections() {
  if (!isAuthenticated.value) return
  collectionsLoading.value = true
  try {
    const [colRes, ruleRes] = await Promise.all([
      authedFetch(`${apiBase.value}/console/collections?project=${encodeURIComponent(projectId.value)}`),
      authedFetch(`${apiBase.value}/console/rules?project=${encodeURIComponent(projectId.value)}`),
    ])
    const docCols: { collection: string, documents: number }[] = colRes.ok ? ((await colRes.json())?.data ?? []) : []
    const ruleList: { collection: string, encrypted: boolean }[] = ruleRes.ok ? ((await ruleRes.json())?.data ?? []) : []
    collections.value = docCols.map((c) => {
      const rule = ruleList.find((r) => r.collection === c.collection)
      return { collection: c.collection, documents: c.documents, hasRule: !!rule, encrypted: rule?.encrypted ?? false }
    })
  } finally {
    collectionsLoading.value = false
  }
}

// ---------------------------------------------------------------------------
// Tâches cron du projet
// ---------------------------------------------------------------------------
interface CronLite {
  id: string
  name: string
  schedule: string
  enabled: boolean
  last_status: string | null
}

const cronJobs = ref<CronLite[]>([])
const cronLoading = ref(false)

async function loadCron() {
  if (!isAuthenticated.value) return
  cronLoading.value = true
  try {
    const res = await authedFetch(`${apiBase.value}/console/cron?project=${encodeURIComponent(projectId.value)}`)
    cronJobs.value = res.ok ? ((await res.json())?.data ?? []) : []
  } finally {
    cronLoading.value = false
  }
}

// Onglet de détail : Collections / Tâches cron
const detailTab = ref<'collections' | 'cron'>('collections')

const roleLabels: Record<string, [string, string]> = {
  owner: ['Owner', 'Propriétaire'],
  admin: ['Admin', 'Admin'],
  developer: ['Developer', 'Développeur'],
  viewer: ['Viewer', 'Observateur'],
}

async function reloadProjectData() {
  await Promise.all([loadUsage(), loadProjectMembers(), loadCollections(), loadCron()])
}

onMounted(async () => {
  if (!projects.value.length) await fetchProjects()
  await reloadProjectData()
})
watch(isAuthenticated, (v) => {
  if (v) {
    fetchProjects()
    loadUsage()
  }
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- Introuvable -->
    <section
      v-if="projects.length && !project"
      class="flex flex-col items-center gap-3 rounded-xl border border-steel-accent bg-charcoal-surface p-space-xl text-center shadow-md"
    >
      <span class="font-code-inline text-[28px] text-error">⚠</span>
      <h1 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Project not found', 'Projet introuvable') }}</h1>
      <NuxtLink
        to="/console/projects"
        class="rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container hover:bg-rust-light"
      >
        {{ l('Back to My Projects', 'Retour à Mes Projets') }}
      </NuxtLink>
    </section>

    <template v-else-if="project">
      <!-- En-tête -->
      <section class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex flex-wrap items-center gap-3">
          <NuxtLink
            to="/console/projects"
            class="font-code-inline text-[16px] text-text-muted transition-colors hover:text-text-primary"
            :aria-label="l('Back', 'Retour')"
          >←</NuxtLink>
          <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ project.name }}</h1>
          <span
            class="rounded px-2 py-0.5 font-label-caps text-[10px] uppercase"
            :class="project.status === 'archived' ? 'bg-charcoal-base text-text-muted' : 'bg-emerald-400/15 text-emerald-400'"
          >{{ project.status === 'archived' ? l('Archived', 'Archivé') : l('Active', 'Actif') }}</span>
          <span
            v-if="usage?.plan_code"
            class="rounded bg-amber-spark/15 px-2 py-0.5 font-label-caps text-[10px] uppercase text-amber-spark"
          >{{ usage.plan_code.toUpperCase() }}</span>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button
            v-if="activeProject?.id !== project.id && project.status !== 'archived'"
            type="button"
            class="cursor-pointer rounded-lg border border-steel-accent bg-code-surface px-3 py-1.5 font-label-sm text-label-sm text-text-primary transition-colors hover:bg-surface-container"
            @click="selectProject(project.id)"
          >
            {{ l('Set as Active', 'Définir comme actif') }}
          </button>
          <span
            v-else-if="activeProject?.id === project.id"
            class="rounded bg-rust-core/15 px-3 py-1.5 font-label-sm text-label-sm text-rust-light"
          >✓ {{ l('Active project', 'Projet actif') }}</span>
          <button
            v-if="project.status === 'archived'"
            type="button"
            :disabled="busy === 'restore'"
            class="cursor-pointer rounded-lg border border-amber-spark/50 bg-amber-spark/10 px-3 py-1.5 font-label-sm text-label-sm text-amber-spark transition-colors hover:bg-amber-spark/20 disabled:opacity-50"
            @click="doRestore"
          >
            {{ busy === 'restore' ? '…' : l('Restore', 'Restaurer') }}
          </button>
          <button
            v-else
            type="button"
            :disabled="busy === 'archive'"
            class="cursor-pointer rounded-lg border border-steel-accent bg-code-surface px-3 py-1.5 font-label-sm text-label-sm text-text-muted transition-colors hover:text-text-primary disabled:opacity-50"
            @click="doArchive"
          >
            {{ busy === 'archive' ? '…' : l('Archive', 'Archiver') }}
          </button>
        </div>
      </section>

      <div v-if="actionError" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
        {{ actionError }}
      </div>

      <!-- Identité -->
      <section class="grid grid-cols-1 gap-4 rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md sm:grid-cols-3">
        <div>
          <div class="font-label-caps text-[10px] uppercase text-text-muted">Project ID</div>
          <code class="font-code-inline text-code-inline text-text-primary">{{ project.id }}</code>
        </div>
        <div>
          <div class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Created', 'Créé le') }}</div>
          <div class="font-body-md text-body-md text-text-primary">
            {{ project.created_at ? new Date(project.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—' }}
          </div>
        </div>
        <div>
          <div class="font-label-caps text-[10px] uppercase text-text-muted">API Key</div>
          <button
            type="button"
            :disabled="!isKycVerified || busy === 'rotate'"
            :title="!isKycVerified ? l('Complete KYC verification to unlock', 'Complétez votre vérification KYC pour débloquer') : ''"
            class="cursor-pointer rounded border border-steel-accent bg-code-surface px-2.5 py-1 font-label-sm text-label-sm text-text-primary transition-colors hover:border-rust-core disabled:cursor-not-allowed disabled:opacity-40"
            @click="doRotate"
          >
            ⟳ {{ busy === 'rotate' ? l('Rotating…', 'Rotation…') : l('Rotate API Key', 'Régénérer la clé API') }}
          </button>
        </div>
      </section>

      <!-- Nouvelle clé (affichée une seule fois) -->
      <section v-if="newKey" class="flex flex-col gap-2 rounded-xl border border-amber-spark/50 bg-amber-spark/10 p-space-lg">
        <p class="font-body-sm text-body-sm text-amber-spark">
          {{ l('Copy this key NOW — it will never be shown again.', 'Copiez cette clé MAINTENANT — elle ne sera plus jamais affichée.') }}
        </p>
        <div class="flex items-center gap-2">
          <code class="flex-1 overflow-x-auto rounded bg-code-surface px-3 py-2 font-code-inline text-code-inline text-text-primary">{{ newKey }}</code>
          <button
            type="button"
            class="shrink-0 cursor-pointer rounded border border-steel-accent bg-charcoal-surface px-2.5 py-1.5 font-label-sm text-label-sm text-text-primary hover:border-rust-core"
            @click="copyKey"
          >
            {{ keyCopied ? l('Copied ✓', 'Copié ✓') : l('Copy', 'Copier') }}
          </button>
        </div>
      </section>

      <!-- Usage + limites du plan de ce projet -->
      <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
        <div class="mb-4 flex items-center justify-between">
          <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Usage & Quotas', 'Usage & Quotas') }}</h2>
          <button
            type="button"
            class="cursor-pointer rounded border border-steel-accent bg-code-surface px-2.5 py-1 font-label-sm text-label-sm text-text-muted hover:text-text-primary"
            @click="loadUsage"
          >
            ⟳ {{ l('Refresh', 'Actualiser') }}
          </button>
        </div>

        <div v-if="usageLoading" class="rounded bg-code-surface p-4 text-center font-body-sm text-body-sm text-text-muted">
          {{ l('Loading…', 'Chargement…') }}
        </div>
        <div v-else-if="usageError" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
          {{ usageError }}
        </div>
        <div v-else class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <div
            v-for="card in usageCards"
            :key="card.label"
            class="flex flex-col gap-2 rounded-lg border border-steel-accent/60 bg-code-surface p-3"
          >
            <div class="flex items-center justify-between">
              <span class="font-label-md text-label-md text-text-muted">{{ card.label }}</span>
              <span class="font-code-inline font-label-md text-label-md font-semibold" :class="card.percent >= 75 ? 'text-amber-spark' : 'text-text-primary'">
                {{ card.percent.toFixed(1) }}%
              </span>
            </div>
            <div class="font-code-inline text-body-md text-text-primary">
              {{ card.value }} <span class="font-body-sm text-body-sm text-text-muted">{{ card.cap }}</span>
            </div>
            <div class="h-1.5 w-full overflow-hidden rounded-full bg-charcoal-base">
              <div
                class="h-full rounded-full transition-all duration-300"
                :class="card.percent >= 75 ? 'bg-amber-spark' : 'bg-rust-core'"
                :style="{ width: `${Math.max(card.percent, 1.5)}%` }"
              />
            </div>
          </div>
        </div>
      </section>

      <!-- Grille : onglets Collections/Crons à gauche, membres à droite -->
      <div class="grid grid-cols-1 gap-4 xl:grid-cols-12">
      <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md xl:col-span-8">
        <div class="mb-4 inline-flex rounded-lg border border-steel-accent bg-surface-container-low p-1" role="group">
          <button
            type="button"
            class="cursor-pointer rounded px-3 py-1.5 font-label-md text-label-md transition-colors"
            :class="detailTab === 'collections'
              ? 'border border-steel-accent bg-charcoal-surface text-text-primary'
              : 'text-text-muted hover:text-text-primary'"
            @click="detailTab = 'collections'"
          >
            ▦ {{ l('Collections', 'Collections') }} ({{ collections.length }})
          </button>
          <button
            type="button"
            class="cursor-pointer rounded px-3 py-1.5 font-label-md text-label-md transition-colors"
            :class="detailTab === 'cron'
              ? 'border border-steel-accent bg-charcoal-surface text-text-primary'
              : 'text-text-muted hover:text-text-primary'"
            @click="detailTab = 'cron'"
          >
            ⏱ {{ l('Cron Jobs', 'Tâches Cron') }} ({{ cronJobs.length }})
          </button>
        </div>

      <!-- Collections -->
      <section v-show="detailTab === 'collections'" class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
        <div v-if="collectionsLoading" class="rounded bg-code-surface p-3 text-center font-body-sm text-body-sm text-text-muted">
          {{ l('Loading…', 'Chargement…') }}
        </div>
        <div v-else-if="collections.length" class="flex flex-col gap-2">
          <div
            v-for="c in collections"
            :key="c.collection"
            class="flex items-center justify-between rounded-lg border border-steel-accent/60 bg-code-surface p-2.5"
          >
            <div class="flex items-center gap-2.5">
              <span class="font-code-inline text-[14px] text-amber-spark">▦</span>
              <code class="font-code-inline text-body-sm text-text-primary">{{ c.collection }}</code>
              <span class="rounded bg-charcoal-base px-1.5 py-0.5 font-code-inline text-[10px] text-text-muted">
                {{ c.documents }} {{ l('docs', 'docs') }}
              </span>
              <span
                v-if="c.hasRule"
                class="rounded bg-emerald-400/15 px-1.5 py-0.5 font-label-caps text-[10px] uppercase text-emerald-400"
              >✓ {{ l('Rules', 'Règles') }}</span>
              <span
                v-else
                class="rounded bg-charcoal-base px-1.5 py-0.5 font-label-caps text-[10px] uppercase text-text-muted"
              >{{ l('No rule', 'Sans règle') }}</span>
              <span
                v-if="c.encrypted"
                class="rounded bg-rust-core/15 px-1.5 py-0.5 font-label-caps text-[10px] uppercase text-rust-light"
              >🔒 {{ l('Encrypted', 'Chiffrée') }}</span>
            </div>
            <NuxtLink
              :to="`/console/rules?project=${projectId}`"
              class="font-body-sm text-[12px] text-text-muted transition-colors hover:text-rust-light"
            >
              {{ l('Manage rules', 'Gérer les règles') }} →
            </NuxtLink>
          </div>
        </div>
        <div v-else class="rounded bg-code-surface p-3 text-center font-body-sm text-body-sm text-text-muted">
          {{ l('No collection with security rules yet — create documents or add rules in Security Rules.', 'Aucune collection avec règles de sécurité — créez des documents ou ajoutez des règles dans Sécurité.') }}
        </div>
      </section>



      <!-- Tâches cron -->
      <section v-show="detailTab === 'cron'" class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
        <div v-if="cronLoading" class="rounded bg-code-surface p-3 text-center font-body-sm text-body-sm text-text-muted">
          {{ l('Loading…', 'Chargement…') }}
        </div>
        <div v-else-if="cronJobs.length" class="flex flex-col gap-2">
          <div
            v-for="job in cronJobs"
            :key="job.id"
            class="flex items-center justify-between rounded-lg border border-steel-accent/60 bg-code-surface p-2.5"
          >
            <div class="flex items-center gap-2.5">
              <span class="font-code-inline text-[14px] text-amber-spark">⏱</span>
              <div>
                <div class="font-code-inline text-body-sm font-medium text-text-primary">{{ job.name }}</div>
                <code class="font-code-inline text-[11px] text-text-muted">{{ job.schedule }}</code>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <span
                v-if="job.last_status"
                class="rounded px-1.5 py-0.5 font-code-inline text-[10px]"
                :class="job.last_status === 'success' ? 'bg-emerald-400/15 text-emerald-400' : 'bg-error-container/50 text-error'"
              >{{ job.last_status }}</span>
              <span
                class="rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase"
                :class="job.enabled ? 'bg-emerald-400/15 text-emerald-400' : 'bg-charcoal-base text-text-muted'"
              >{{ job.enabled ? l('Enabled', 'Active') : l('Disabled', 'Inactive') }}</span>
            </div>
          </div>
        </div>
        <div v-else class="rounded bg-code-surface p-3 text-center font-body-sm text-body-sm text-text-muted">
          {{ l('No cron job attached to this project — create one in Cron Jobs.', 'Aucune tâche cron rattachée à ce projet — créez-en une dans Tâches Cron.') }}
        </div>
      </section>

      </section>

      <!-- Membres du projet -->
      <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md xl:col-span-4">
        <div class="mb-4 flex items-center justify-between">
          <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Project Members', 'Membres du projet') }}</h2>
          <span
            v-if="projectMembers.length"
            class="rounded bg-charcoal-base px-1.5 py-0.5 font-code-inline text-[10px] text-amber-spark"
          >{{ projectMembers.length }}</span>
        </div>
        <div v-if="membersLoading" class="rounded bg-code-surface p-3 text-center font-body-sm text-body-sm text-text-muted">
          {{ l('Loading…', 'Chargement…') }}
        </div>
        <div v-else-if="projectMembers.length" class="flex flex-col gap-2">
          <div
            v-for="m in projectMembers"
            :key="m.id"
            class="flex items-center justify-between rounded-lg border border-steel-accent/60 bg-code-surface p-2.5"
          >
            <div class="flex items-center gap-2.5">
              <span class="flex h-8 w-8 items-center justify-center rounded-full bg-rust-core/20 font-code-inline text-[11px] font-semibold text-rust-light">
                {{ m.email.slice(0, 2).toUpperCase() }}
              </span>
              <span class="font-body-sm text-body-sm text-text-primary">{{ m.email }}</span>
            </div>
            <span
              class="rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase"
              :class="m.role === 'owner' ? 'bg-amber-spark/15 text-amber-spark' : 'bg-charcoal-base text-text-muted'"
            >{{ l(roleLabels[m.role]?.[0] ?? m.role, roleLabels[m.role]?.[1] ?? m.role) }}</span>
          </div>
          <p class="mt-1 font-body-sm text-[11px] text-text-muted">
            {{ l('The owner has access to all projects by default.', 'Le propriétaire a accès à tous les projets par défaut.') }}
          </p>
        </div>
        <div v-else class="rounded bg-code-surface p-3 text-center font-body-sm text-body-sm text-text-muted">
          {{ l('No member is assigned to this project — assign one from Settings → Team & Access.', 'Aucun membre n’est assigné à ce projet — assignez-en un depuis Paramètres → Équipe & Accès.') }}
        </div>
      </section>

      </div>

      <!-- Zone de danger -->
      <section class="rounded-xl border border-error/40 bg-error-container/10 p-space-lg">
        <h2 class="font-headline-sm text-headline-sm text-error">{{ l('Danger Zone', 'Zone de danger') }}</h2>
        <p class="mb-3 mt-1 font-body-sm text-body-sm text-text-muted">
          {{
            l('Deleting this project permanently removes its collections, users, files, functions, and cron jobs.',
              'Supprimer ce projet efface définitivement ses collections, utilisateurs, fichiers, fonctions et tâches cron.')
          }}
        </p>
        <button
          type="button"
          :disabled="!isKycVerified"
          :title="!isKycVerified ? l('Complete KYC verification to unlock', 'Complétez votre vérification KYC pour débloquer') : ''"
          class="cursor-pointer rounded-lg bg-error-container px-4 py-2 font-label-md text-label-md font-semibold text-error transition-colors hover:bg-error/30 disabled:cursor-not-allowed disabled:opacity-40"
          @click="showDeleteModal = true"
        >
          {{ l('Delete Project', 'Supprimer le projet') }}
        </button>
      </section>

      <!-- Modal suppression -->
      <Teleport to="body">
        <div
          v-if="showDeleteModal"
          class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          @click.self="showDeleteModal = false"
        >
          <div class="w-full max-w-md rounded-xl border border-error/50 bg-charcoal-surface p-6 shadow-2xl">
            <h3 class="mb-2 font-headline-sm text-headline-sm text-text-primary">{{ l('Delete Project?', 'Supprimer le projet ?') }}</h3>
            <p class="mb-4 font-body-sm text-body-sm text-text-muted">
              {{ l('Deleting', 'La suppression de') }}
              <code class="font-code-inline text-error">{{ project.name }}</code>
              {{ l('permanently removes its collections, users, files, functions, and cron jobs.', 'efface définitivement ses collections, utilisateurs, fichiers, fonctions et tâches cron.') }}
            </p>
            <div v-if="deleteError" class="mb-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
              {{ deleteError }}
            </div>
            <div class="flex justify-end gap-2">
              <button
                type="button"
                class="cursor-pointer rounded-lg border border-steel-accent px-4 py-2 font-label-md text-label-md text-text-muted hover:text-text-primary"
                @click="showDeleteModal = false"
              >
                {{ l('Cancel', 'Annuler') }}
              </button>
              <button
                type="button"
                :disabled="deleting || !isKycVerified"
                class="cursor-pointer rounded-lg bg-error-container px-4 py-2 font-label-md text-label-md font-semibold text-error hover:bg-error/30 disabled:opacity-50"
                @click="doDelete"
              >
                {{ deleting ? l('Deleting…', 'Suppression…') : l('Delete Project', 'Supprimer le projet') }}
              </button>
            </div>
          </div>
        </div>
      </Teleport>
    </template>
  </div>
</template>
