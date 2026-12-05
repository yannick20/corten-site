<script setup lang="ts">
definePageMeta({ layout: 'console' })

const { l } = useI18n()
const { apiBase, authedFetch, activeProject, fetchProjects, isAuthenticated, isKycVerified, kycModalOpen } = useConsole()

useHead({ title: computed(() => l('Cron Jobs — Corten Console', 'Tâches Cron — Console Corten')) })

// ---------------------------------------------------------------------------
// Jobs
// ---------------------------------------------------------------------------
interface CronJob {
  id: string
  name: string
  schedule: string
  target_type: string
  target_url: string | null
  target_function: string | null
  http_method: string
  payload: any
  timeout_ms: number
  max_retries: number
  enabled: boolean
  next_run_at: string
  last_run_at: string | null
  last_status: string | null
  created_at: string
}

interface CronRun {
  id: string
  status: string
  attempt: number
  http_status: number | null
  duration_ms: number | null
  started_at: string
}

const jobs = ref<CronJob[]>([])
const jobsLoading = ref(false)
const jobsError = ref<string | null>(null)

async function loadJobs() {
  if (!isAuthenticated.value || !activeProject.value) return
  jobsLoading.value = true
  jobsError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/cron?project=${encodeURIComponent(activeProject.value.id)}`)
    if (res.ok) {
      jobs.value = (await res.json())?.data ?? []
    } else {
      jobsError.value = `HTTP ${res.status}`
    }
  } catch {
    jobsError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    jobsLoading.value = false
  }
}

const activeJobs = computed(() => jobs.value.filter((j) => j.enabled))
const nextRun = computed(() => {
  const sorted = [...activeJobs.value].sort((a, b) => a.next_run_at.localeCompare(b.next_run_at))
  return sorted[0]?.next_run_at ?? null
})

function timeUntil(iso: string | null) {
  if (!iso) return '—'
  const diff = new Date(iso).getTime() - Date.now()
  if (diff <= 0) return l('due now', 'imminent')
  const h = Math.floor(diff / 3_600_000)
  const m = Math.floor((diff % 3_600_000) / 60_000)
  if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h`
  return `${h}h ${String(m).padStart(2, '0')}m`
}

function formatDate(iso: string | null) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch {
    return iso.slice(0, 16)
  }
}

// ---------------------------------------------------------------------------
// Création / édition (modal)
// ---------------------------------------------------------------------------
const showJobModal = ref(false)
const editingId = ref<string | null>(null)
const form = ref({
  name: '',
  schedule: '0 * * * *',
  target_type: 'http',
  target_url: '',
  target_function: '',
  http_method: 'POST',
  payload: '{}',
  timeout_ms: 30000,
  max_retries: 3,
  enabled: true,
})
const formError = ref<string | null>(null)
const formSaving = ref(false)

function openCreate() {
  if (!isAuthenticated.value) {
    navigateTo('/login')
    return
  }
  if (!isKycVerified.value) {
    kycModalOpen.value = true
    return
  }
  editingId.value = null
  form.value = {
    name: '',
    schedule: '0 * * * *',
    target_type: 'http',
    target_url: '',
    target_function: '',
    http_method: 'POST',
    payload: '{}',
    timeout_ms: 30000,
    max_retries: 3,
    enabled: true,
  }
  formError.value = null
  showJobModal.value = true
}

function openEdit(job: CronJob) {
  editingId.value = job.id
  form.value = {
    name: job.name,
    schedule: job.schedule,
    target_type: job.target_type,
    target_url: job.target_url ?? '',
    target_function: job.target_function ?? '',
    http_method: job.http_method,
    payload: JSON.stringify(job.payload ?? {}, null, 0),
    timeout_ms: job.timeout_ms,
    max_retries: job.max_retries,
    enabled: job.enabled,
  }
  formError.value = null
  showJobModal.value = true
}

async function saveJob() {
  formError.value = null
  if (!activeProject.value) return
  if (!form.value.name.trim()) {
    formError.value = l('Job name is required.', 'Le nom du job est requis.')
    return
  }
  let payload: any = {}
  try {
    payload = JSON.parse(form.value.payload || '{}')
  } catch {
    formError.value = l('Payload must be valid JSON.', 'Le payload doit être un JSON valide.')
    return
  }
  formSaving.value = true
  try {
    const body: any = {
      name: form.value.name.trim(),
      schedule: form.value.schedule.trim(),
      target_type: form.value.target_type,
      http_method: form.value.http_method,
      payload,
      timeout_ms: Number(form.value.timeout_ms) || 30000,
      max_retries: Number(form.value.max_retries) || 0,
      enabled: form.value.enabled,
    }
    if (form.value.target_type === 'http') body.target_url = form.value.target_url.trim()
    else body.target_function = form.value.target_function.trim()

    const res = editingId.value
      ? await authedFetch(`${apiBase.value}/console/cron/${encodeURIComponent(editingId.value)}?project=${encodeURIComponent(activeProject.value.id)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
      : await authedFetch(`${apiBase.value}/console/cron?project=${encodeURIComponent(activeProject.value.id)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
    if (!res.ok) {
      let msg = `HTTP ${res.status}`
      try {
        const b = await res.json()
        msg = b?.message || b?.error || msg
      } catch { /* ignore */ }
      formError.value = msg
      return
    }
    showJobModal.value = false
    await loadJobs()
  } catch {
    formError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    formSaving.value = false
  }
}

// ---------------------------------------------------------------------------
// Trigger / Delete
// ---------------------------------------------------------------------------
const triggeringId = ref<string | null>(null)
const jobActionError = ref<string | null>(null)
const deleteTarget = ref<CronJob | null>(null)
const deleteBusy = ref(false)
const deleteError = ref<string | null>(null)

async function triggerJob(job: CronJob) {
  triggeringId.value = job.id
  jobActionError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/cron/${encodeURIComponent(job.id)}/trigger?project=${encodeURIComponent(activeProject.value?.id ?? '')}`, { method: 'POST' })
    if (!res.ok) {
      let msg = `HTTP ${res.status}`
      try {
        const b = await res.json()
        msg = b?.message || b?.error || msg
      } catch { /* ignore */ }
      jobActionError.value = msg
    }
    await loadJobs()
  } finally {
    triggeringId.value = null
  }
}

async function confirmDelete() {
  if (!deleteTarget.value || !activeProject.value) return
  deleteBusy.value = true
  deleteError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/cron/${encodeURIComponent(deleteTarget.value.id)}?project=${encodeURIComponent(activeProject.value.id)}`, { method: 'DELETE' })
    if (!res.ok && res.status !== 204) {
      let msg = `HTTP ${res.status}`
      try {
        const b = await res.json()
        msg = b?.message || b?.error || msg
      } catch { /* ignore */ }
      deleteError.value = msg
      return
    }
    deleteTarget.value = null
    await loadJobs()
  } finally {
    deleteBusy.value = false
  }
}

// ---------------------------------------------------------------------------
// Runs (panneau par job)
// ---------------------------------------------------------------------------
interface CronRun {
  id: string
  status: string
  attempt: number
  http_status: number | null
  duration_ms: number | null
  started_at: string
}

const runsJobId = ref<string | null>(null)
const runs = ref<CronRun[]>([])
const runsLoading = ref(false)

async function openRuns(job: CronJob) {
  runsJobId.value = job.id
  runs.value = []
  runsLoading.value = true
  try {
    const res = await authedFetch(`${apiBase.value}/console/cron/${encodeURIComponent(job.id)}/runs?project=${encodeURIComponent(activeProject.value?.id ?? '')}&limit=10`)
    if (res.ok) runs.value = (await res.json())?.data ?? []
  } finally {
    runsLoading.value = false
  }
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------
const cliCommand = computed(() =>
  `corten cron list --project ${activeProject.value?.name || 'my-project'}`,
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
  await loadJobs()
})
watch(() => activeProject.value?.id, () => loadJobs())
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- 1. Page Header -->
    <section class="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div>
        <div class="flex flex-wrap items-center gap-3">
          <span class="font-code-inline text-[22px] text-amber-spark">⏱</span>
          <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Cron Jobs', 'Tâches Cron') }}</h1>
          <span
            v-if="activeProject"
            class="rounded border border-steel-accent bg-code-surface px-2 py-0.5 font-code-inline text-[11px] text-text-muted"
          >{{ activeProject.name }}</span>
        </div>
        <p class="max-w-2xl font-body-md text-body-md text-text-muted">
          {{
            l('Schedule HTTP webhooks and Edge Functions with standard 5-field cron expressions (UTC), retries and run history.',
              'Planifiez des webhooks HTTP et des Edge Functions avec des expressions cron standard 5 champs (UTC), retries et historique d’exécution.')
          }}
        </p>
      </div>
      <button
        v-if="isAuthenticated && activeProject"
        type="button"
        :disabled="!isKycVerified"
        :title="!isKycVerified ? l('Complete KYC verification to unlock', 'Complétez votre vérification KYC pour débloquer') : ''"
        class="shrink-0 cursor-pointer rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light disabled:cursor-not-allowed disabled:opacity-45"
        @click="openCreate"
      >
        {{ !isKycVerified ? '🔒' : '+' }} {{ l('New Cron Job', 'Nouvelle tâche Cron') }}
      </button>
    </section>

    <!-- Non connecté -->
    <section
      v-if="!isAuthenticated"
      class="flex flex-col items-start justify-between gap-3 rounded-xl border border-rust-core/60 bg-rust-core/10 p-4 sm:flex-row sm:items-center"
    >
      <p class="font-body-md text-body-md text-text-primary">
        {{ l('Sign in to manage your cron jobs.', 'Connectez-vous pour gérer vos tâches cron.') }}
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
      <span class="font-code-inline text-[28px] text-amber-spark">⏱</span>
      <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('No project selected', 'Aucun projet sélectionné') }}</h2>
      <p class="max-w-md font-body-md text-body-md text-text-muted">
        {{
          l('Cron jobs are attached to projects. Select a project to manage them.',
            'Les tâches cron sont rattachées aux projets. Sélectionnez un projet pour les gérer.')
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
      <div v-if="jobsError" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
        {{ jobsError }}
      </div>
      <div v-if="jobActionError" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
        {{ jobActionError }}
      </div>

      <!-- 2. KPI Cards -->
      <section class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" :aria-label="l('Cron metrics', 'Métriques Cron')">
        <div class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-5">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Active jobs', 'Tâches actives') }}</span>
            <span class="text-[16px] text-emerald-400">▶</span>
          </div>
          <div class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ activeJobs.length }}</div>
          <span class="font-body-sm text-body-sm text-text-muted">{{ l('scheduled and enabled', 'planifiées et actives') }}</span>
        </div>
        <div class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-5">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Total jobs', 'Tâches totales') }}</span>
            <span class="text-[16px] text-amber-spark">⏱</span>
          </div>
          <div class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ jobs.length }}</div>
          <span class="font-body-sm text-body-sm text-text-muted">{{ l('across this project', 'sur ce projet') }}</span>
        </div>
        <div class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-5">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Next run', 'Prochaine exécution') }}</span>
            <span class="text-[16px] text-rust-light">🕘</span>
          </div>
          <div class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ timeUntil(nextRun) }}</div>
          <span class="font-body-sm text-body-sm text-text-muted">{{ formatDate(nextRun) }} UTC</span>
        </div>
        <div class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-5">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Scheduler', 'Planificateur') }}</span>
            <span class="text-[16px] text-amber-spark">⚙</span>
          </div>
          <div class="font-code-inline font-headline-md text-headline-md text-text-primary">5s</div>
          <span class="font-body-sm text-body-sm text-text-muted">{{ l('worker tick — SKIP LOCKED', 'tick du worker — SKIP LOCKED') }}</span>
        </div>
      </section>

      <!-- 3. Jobs table -->
      <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
        <div class="mb-4 flex items-center justify-between">
          <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Scheduled Jobs', 'Tâches planifiées') }}</h2>
          <button
            type="button"
            class="cursor-pointer rounded border border-steel-accent bg-code-surface px-2.5 py-1 font-label-sm text-label-sm text-text-muted hover:text-text-primary"
            @click="loadJobs"
          >
            ⟳ {{ l('Refresh', 'Actualiser') }}
          </button>
        </div>

        <div v-if="jobsLoading" class="rounded bg-code-surface p-4 text-center font-body-sm text-body-sm text-text-muted">
          {{ l('Loading…', 'Chargement…') }}
        </div>
        <template v-else>
          <div class="overflow-x-auto">
            <table class="w-full border-collapse text-left">
              <thead>
                <tr class="border-b border-steel-accent bg-charcoal-base font-label-caps text-label-caps uppercase text-text-muted">
                  <th class="px-4 py-3">{{ l('Name', 'Nom') }}</th>
                  <th class="px-4 py-3">{{ l('Schedule', 'Planification') }}</th>
                  <th class="px-4 py-3">{{ l('Target', 'Cible') }}</th>
                  <th class="px-4 py-3">{{ l('Last run', 'Dernière') }}</th>
                  <th class="px-4 py-3">{{ l('Next run', 'Prochaine') }}</th>
                  <th class="px-4 py-3">{{ l('Status', 'Statut') }}</th>
                  <th class="px-4 py-3 text-right">{{ l('Actions', 'Actions') }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-steel-accent/50 font-body-sm text-body-sm">
                <tr v-for="job in jobs" :key="job.id" class="transition-colors hover:bg-rust-core/5">
                  <td class="px-4 py-3">
                    <div class="flex items-center gap-2">
                      <span class="font-code-inline text-[13px] text-amber-spark">⏱</span>
                      <span class="font-code-inline font-medium text-text-primary">{{ job.name }}</span>
                    </div>
                  </td>
                  <td class="px-4 py-3"><code class="font-code-inline text-text-muted">{{ job.schedule }}</code></td>
                  <td class="px-4 py-3">
                    <span class="rounded bg-charcoal-base px-1.5 py-0.5 font-code-inline text-[10px] uppercase text-amber-spark">{{ job.target_type }}</span>
                  </td>
                  <td class="px-4 py-3">
                    <div class="flex items-center gap-2">
                      <span
                        v-if="job.last_status"
                        class="rounded px-1.5 py-0.5 font-code-inline text-[10px]"
                        :class="job.last_status === 'success' ? 'bg-emerald-400/15 text-emerald-400' : 'bg-error-container/50 text-error'"
                      >{{ job.last_status }}</span>
                      <span class="text-text-muted">{{ formatDate(job.last_run_at) }}</span>
                    </div>
                  </td>
                  <td class="px-4 py-3 text-text-muted">{{ timeUntil(job.next_run_at) }}</td>
                  <td class="px-4 py-3">
                    <span
                      class="rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase"
                      :class="job.enabled ? 'bg-emerald-400/15 text-emerald-400' : 'bg-charcoal-base text-text-muted'"
                    >{{ job.enabled ? l('Enabled', 'Active') : l('Disabled', 'Inactive') }}</span>
                  </td>
                  <td class="px-4 py-3 text-right">
                    <div class="inline-flex items-center gap-3">
                      <button
                        type="button"
                        :disabled="triggeringId === job.id"
                        class="cursor-pointer font-body-sm text-[12px] text-emerald-400 transition-colors hover:text-amber-spark disabled:opacity-40"
                        @click="triggerJob(job)"
                      >
                        {{ triggeringId === job.id ? '…' : l('Run', 'Exécuter') }}
                      </button>
                      <button
                        type="button"
                        class="cursor-pointer font-body-sm text-[12px] text-rust-light transition-colors hover:text-amber-spark"
                        @click="openRuns(job)"
                      >
                        {{ l('Runs', 'Exécutions') }}
                      </button>
                      <button
                        type="button"
                        class="cursor-pointer font-body-sm text-[12px] text-text-muted transition-colors hover:text-text-primary"
                        @click="openEdit(job)"
                      >
                        {{ l('Edit', 'Modifier') }}
                      </button>
                      <button
                        type="button"
                        :disabled="!isKycVerified"
                        :title="!isKycVerified ? l('Complete KYC verification to unlock', 'Complétez votre vérification KYC pour débloquer') : ''"
                        class="cursor-pointer font-body-sm text-body-sm text-text-muted transition-colors hover:text-error disabled:cursor-not-allowed disabled:opacity-40"
                        @click="deleteTarget = job"
                      >
                        {{ l('Delete', 'Supprimer') }}
                      </button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!jobs.length">
                  <td colspan="7" class="px-4 py-8 text-center font-body-sm text-body-sm text-text-muted">
                    {{
                      l('No cron job yet — create one with the button above, or via POST /console/cron.',
                        'Aucune tâche cron — créez-en une avec le bouton ci-dessus, ou via POST /console/cron.')
                    }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Runs du job sélectionné -->
          <div v-if="runsJobId" class="mt-4 rounded-lg border border-steel-accent/60 bg-code-surface p-3">
            <div class="mb-2 flex items-center justify-between">
              <span class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Last runs', 'Dernières exécutions') }}</span>
              <button
                type="button"
                class="cursor-pointer font-body-sm text-[12px] text-text-muted hover:text-text-primary"
                @click="runsJobId = null"
              >
                ✕
              </button>
            </div>
            <div v-if="runsLoading" class="p-2 text-center font-body-sm text-body-sm text-text-muted">
              {{ l('Loading…', 'Chargement…') }}
            </div>
            <div v-else class="flex flex-col gap-1.5 font-code-inline font-body-sm text-body-sm">
              <div v-for="run in runs" :key="run.id" class="flex items-center justify-between rounded bg-surface-dim px-2.5 py-1.5">
                <span
                  class="rounded px-1.5 py-0.5 text-[10px] uppercase"
                  :class="run.status === 'success' ? 'bg-emerald-400/15 text-emerald-400' : 'bg-error-container/50 text-error'"
                >{{ run.status }}</span>
                <span class="text-text-muted">HTTP {{ run.http_status ?? '—' }}</span>
                <span class="text-text-muted">{{ run.attempt }}× {{ l('attempt', 'tentative') }}</span>
                <span class="text-text-muted">{{ run.duration_ms !== null ? `${run.duration_ms}ms` : '—' }}</span>
                <span class="text-text-muted">{{ formatDate(run.started_at) }}</span>
              </div>
              <div v-if="!runs.length" class="p-2 text-center text-text-muted">
                {{ l('No run recorded yet — trigger one to populate.', 'Aucune exécution enregistrée — déclenchez-en une.') }}
              </div>
            </div>
          </div>
        </template>
      </section>

      <!-- 4. CLI -->
      <section class="flex flex-col gap-3 rounded-xl border border-steel-accent bg-code-surface p-5">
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
            <span class="font-code-inline text-[13px] text-amber-spark">{{ cliCopied ? '✓' : '⧉' }}</span>
            {{ cliCopied ? l('Copied', 'Copié') : l('Copy', 'Copier') }}
          </button>
        </div>
        <pre class="overflow-x-auto font-code-inline font-body-sm text-body-sm text-text-primary"><span class="text-rust-light">$</span> {{ cliCommand }}</pre>
      </section>

      <!-- Modal création / édition -->
      <Teleport to="body">
        <div
          v-if="showJobModal"
          class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          @click.self="showJobModal = false"
        >
          <div class="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-steel-accent bg-charcoal-surface p-6 shadow-2xl">
            <div class="mb-4 flex items-center justify-between">
              <h3 class="font-headline-sm text-headline-sm text-text-primary">
                {{ editingId ? l('Edit Cron Job', 'Modifier la tâche Cron') : l('Create Cron Job', 'Créer une tâche Cron') }}
              </h3>
              <button type="button" class="cursor-pointer text-text-muted hover:text-text-primary" @click="showJobModal = false">✕</button>
            </div>

            <div v-if="formError" class="mb-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
              {{ formError }}
            </div>

            <div class="flex flex-col gap-3">
              <div class="flex flex-col gap-1">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Job name', 'Nom du job') }}</label>
                <input
                  v-model="form.name"
                  type="text"
                  :placeholder="l('e.g. nightly-cleanup', 'ex. nettoyage-nocturne')"
                  class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                >
              </div>
              <div class="flex flex-col gap-1">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Cron schedule (UTC, 5 fields)', 'Planification cron (UTC, 5 champs)') }}</label>
                <input
                  v-model="form.schedule"
                  type="text"
                  placeholder="*/5 * * * *"
                  class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                >
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div class="flex flex-col gap-1">
                  <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Target type', 'Type de cible') }}</label>
                  <select
                    v-model="form.target_type"
                    class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                  >
                    <option value="http">HTTP {{ l('webhook', 'webhook') }}</option>
                    <option value="function">Edge Function</option>
                  </select>
                </div>
                <div class="flex flex-col gap-1">
                  <label class="font-label-caps text-[10px] uppercase text-text-muted">HTTP {{ l('Method', 'Méthode') }}</label>
                  <select
                    v-model="form.http_method"
                    class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                  >
                    <option>POST</option>
                    <option>GET</option>
                    <option>PUT</option>
                  </select>
                </div>
              </div>
              <div v-if="form.target_type === 'http'" class="flex flex-col gap-1">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Target URL', 'URL cible') }}</label>
                <input
                  v-model="form.target_url"
                  type="url"
                  placeholder="https://example.com/hook"
                  class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                >
              </div>
              <div v-else class="flex flex-col gap-1">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Edge Function name', 'Nom de la Edge Function') }}</label>
                <input
                  v-model="form.target_function"
                  type="text"
                  placeholder="my-function"
                  class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                >
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div class="flex flex-col gap-1">
                  <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Timeout (ms)', 'Timeout (ms)') }}</label>
                  <input
                    v-model.number="form.timeout_ms"
                    type="number"
                    min="1000"
                    max="300000"
                    class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                  >
                </div>
                <div class="flex flex-col gap-1">
                  <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Max retries', 'Max retries') }}</label>
                  <input
                    v-model.number="form.max_retries"
                    type="number"
                    min="0"
                    max="10"
                    class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                  >
                </div>
              </div>
              <div class="flex flex-col gap-1">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">Payload (JSON)</label>
                <textarea
                  v-model="form.payload"
                  rows="3"
                  spellcheck="false"
                  class="w-full rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                />
              </div>
              <label class="flex cursor-pointer items-center gap-2 font-body-sm text-body-sm text-text-muted">
                <input v-model="form.enabled" type="checkbox" class="h-4 w-4 accent-[#C0512F]">
                {{ l('Enabled', 'Active') }}
              </label>

              <div class="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  class="cursor-pointer rounded-lg border border-steel-accent px-4 py-2 font-label-md text-label-md text-text-muted hover:text-text-primary"
                  @click="showJobModal = false"
                >
                  {{ l('Cancel', 'Annuler') }}
                </button>
                <button
                  type="button"
                  :disabled="formSaving"
                  class="cursor-pointer rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container hover:bg-rust-light disabled:opacity-50"
                  @click="saveJob"
                >
                  {{ formSaving ? l('Saving…', 'Enregistrement…') : editingId ? l('Save Changes', 'Enregistrer') : l('Create Job', 'Créer la tâche') }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Modal suppression -->
        <div
          v-if="deleteTarget"
          class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          @click.self="deleteTarget = null"
        >
          <div class="w-full max-w-md rounded-xl border border-error/50 bg-charcoal-surface p-6 shadow-2xl">
            <h3 class="mb-2 font-headline-sm text-headline-sm text-text-primary">{{ l('Delete Cron Job?', 'Supprimer la tâche Cron ?') }}</h3>
            <p class="mb-4 font-body-sm text-body-sm text-text-muted">
              {{ l('Deleting', 'La suppression de') }}
              <code class="font-code-inline text-error">{{ deleteTarget.name }}</code>
              {{ l('cancels all its future scheduled runs.', 'annule toutes ses exécutions planifiées à venir.') }}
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
                :disabled="deleteBusy || !isKycVerified"
                class="cursor-pointer rounded-lg bg-error-container px-4 py-2 font-label-md text-label-md font-semibold text-error hover:bg-error/30 disabled:opacity-50"
                @click="confirmDelete"
              >
                {{ deleteBusy ? l('Deleting…', 'Suppression…') : l('Delete Job', 'Supprimer la tâche') }}
              </button>
            </div>
          </div>
        </div>
      </Teleport>
    </template>
  </div>
</template>
