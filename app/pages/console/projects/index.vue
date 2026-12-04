<script setup lang="ts">
definePageMeta({ layout: 'console' })

const { l } = useI18n()
const {
  apiBase,
  authedFetch,
  isAuthenticated,
  projects,
  projectsError,
  activeProject,
  isKycVerified,
  kycModalOpen,
  selectProject,
  fetchProjects,
  createProject,
  deleteProject,
} = useConsole()

useHead({ title: computed(() => l('Mes Projets — Corten Console', 'Mes Projets — Console Corten')) })

// ---------------------------------------------------------------------------
// Filtre : Actifs / Archivés / Tous
// ---------------------------------------------------------------------------
type Filter = 'active' | 'archived' | 'all'
const filter = ref<Filter>('active')
const filteredProjects = computed(() =>
  filter.value === 'all'
    ? projects.value
    : projects.value.filter((p) => p.status === filter.value),
)

const activeCount = computed(() => projects.value.filter((p) => p.status !== 'archived').length)
const archivedCount = computed(() => projects.value.filter((p) => p.status === 'archived').length)
// ---------------------------------------------------------------------------
// Création (KYC requis, comme sur le Tableau de bord)
// ---------------------------------------------------------------------------
const showCreateModal = ref(false)
const newName = ref('')
const creating = ref(false)
const createError = ref<string | null>(null)

function openCreate() {
  if (!isAuthenticated.value) {
    navigateTo('/login')
    return
  }
  if (!isKycVerified.value) {
    kycModalOpen.value = true
    return
  }
  showCreateModal.value = true
}

async function handleCreate() {
  if (!newName.value.trim()) return
  creating.value = true
  createError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newName.value }),
    })
    if (!res.ok) {
      let msg = `HTTP ${res.status}`
      try {
        const b = await res.json()
        msg = b?.message || b?.error || msg
      } catch { /* ignore */ }
      createError.value = msg
      return
    }
    newName.value = ''
    showCreateModal.value = false
    await fetchProjects()
  } catch {
    createError.value = l('Failed to create project', 'Échec de la création du projet')
  } finally {
    creating.value = false
  }
}

// ---------------------------------------------------------------------------
// Sélection / archivage / restauration / suppression
// ---------------------------------------------------------------------------
const busyId = ref<string | null>(null)
const actionError = ref<string | null>(null)
const deleteTarget = ref<ConsoleProject | null>(null)
const deleting = ref(false)
const deleteError = ref<string | null>(null)

interface ConsoleProject {
  id: string
  name: string
  status?: string
}

async function archiveProject(p: ConsoleProject) {
  busyId.value = p.id
  actionError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/projects/${encodeURIComponent(p.id)}/archive`, { method: 'POST' })
    if (!res.ok && res.status !== 204) actionError.value = `HTTP ${res.status}`
    await fetchProjects()
  } finally {
    busyId.value = null
  }
}

async function restoreProject(p: ConsoleProject) {
  busyId.value = p.id
  actionError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/projects/${encodeURIComponent(p.id)}/restore`, { method: 'POST' })
    if (!res.ok && res.status !== 204) {
      let msg = `HTTP ${res.status}`
      try {
        const b = await res.json()
        msg = b?.message || b?.error || msg
      } catch { /* ignore */ }
      actionError.value = msg
    }
    await fetchProjects()
  } finally {
    busyId.value = null
  }
}

async function confirmDelete() {
  if (!deleteTarget.value) return
  deleting.value = true
  deleteError.value = null
  try {
    await deleteProject(deleteTarget.value.id)
    deleteTarget.value = null
    await fetchProjects()
  } catch (e: any) {
    deleteError.value = e?.message || 'HTTP error'
  } finally {
    deleting.value = false
  }
}

function formatDate(iso?: string | null) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
  } catch {
    return iso.slice(0, 10)
  }
}

onMounted(() => {
  if (isAuthenticated.value) fetchProjects()
})
watch(isAuthenticated, (v) => {
  if (v) fetchProjects()
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- Page Header -->
    <section class="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div>
        <div class="flex flex-wrap items-center gap-3">
          <span class="font-code-inline text-[22px] text-amber-spark">▦</span>
          <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Mes Projets', 'Mes Projets') }}</h1>
          <span
            v-if="isAuthenticated"
            class="rounded border border-steel-accent bg-code-surface px-2 py-0.5 font-code-inline text-[11px] text-text-muted"
          >
            {{ l(`${activeCount} active`, `${activeCount} actif(s)`) }} · {{ l(`${archivedCount} archived`, `${archivedCount} archivé(s)`) }}
          </span>
        </div>
        <p class="max-w-2xl font-body-md text-body-md text-text-muted">
          {{
            l('Manage all your projects — Free plan includes 5 active projects; archived ones free up a slot.',
              'Gérez tous vos projets — le plan Gratuit inclut 5 projets actifs ; les archivés libèrent un slot.')
          }}
        </p>
      </div>
      <button
        v-if="isAuthenticated"
        type="button"
        :disabled="!isKycVerified"
        :title="!isKycVerified ? l('Complete KYC verification to unlock', 'Complétez votre vérification KYC pour débloquer') : ''"
        class="shrink-0 cursor-pointer rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light disabled:cursor-not-allowed disabled:opacity-45"
        @click="openCreate"
      >
        {{ !isKycVerified ? '🔒' : '+' }} {{ l('New Project', 'Nouveau projet') }}
      </button>
    </section>

    <template v-if="isAuthenticated">
      <!-- Filtres -->
      <div class="inline-flex w-fit rounded-lg border border-steel-accent bg-surface-container-low p-1" role="group">
        <button
          v-for="f in [
            { key: 'active', label: l('Active', 'Actifs'), count: activeCount },
            { key: 'archived', label: l('Archived', 'Archivés'), count: archivedCount },
            { key: 'all', label: l('All', 'Tous'), count: projects.length },
          ]"
          :key="f.key"
          type="button"
          class="cursor-pointer rounded px-3 py-1.5 font-label-md text-label-md transition-colors"
          :class="filter === f.key
            ? 'border border-steel-accent bg-charcoal-surface text-text-primary'
            : 'text-text-muted hover:text-text-primary'"
          @click="filter = f.key as any"
        >
          {{ f.label }} ({{ f.count }})
        </button>
      </div>

      <div v-if="projectsError" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
        {{ projectsError }}
      </div>
      <div v-if="actionError" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
        {{ actionError }}
      </div>

      <!-- Table -->
      <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
        <div class="overflow-x-auto">
          <table class="w-full border-collapse text-left">
            <thead>
              <tr class="border-b border-steel-accent bg-charcoal-base">
                <th class="px-5 py-3 font-label-caps text-label-caps uppercase text-text-muted">{{ l('Project', 'Projet') }}</th>
                <th class="px-4 py-3 font-label-caps text-label-caps uppercase text-text-muted">ID</th>
                <th class="px-4 py-3 font-label-caps text-label-caps uppercase text-text-muted">{{ l('Created', 'Créé le') }}</th>
                <th class="px-4 py-3 font-label-caps text-label-caps uppercase text-text-muted">{{ l('Status', 'Statut') }}</th>
                <th class="px-5 py-3 text-right font-label-caps text-label-caps uppercase text-text-muted">{{ l('Actions', 'Actions') }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-steel-accent/50">
              <tr
                v-for="proj in filteredProjects"
                :key="proj.id"
                class="transition-colors hover:bg-rust-core/5"
                :class="activeProject?.id === proj.id ? 'bg-rust-core/10' : ''"
              >
                <td class="px-5 py-3">
                  <div class="flex items-center gap-2">
                    <span class="h-2 w-2 rounded-full" :class="activeProject?.id === proj.id ? 'bg-amber-spark' : 'bg-steel-accent'" />
                    <NuxtLink
                      :to="`/console/projects/${proj.id}`"
                      class="font-code-inline text-body-md font-medium text-text-primary transition-colors hover:text-rust-light"
                    >{{ proj.name }}</NuxtLink>
                    <span
                      v-if="proj.status === 'archived'"
                      class="rounded bg-charcoal-base px-1.5 py-0.5 font-label-caps text-[10px] uppercase text-text-muted"
                    >{{ l('Archived', 'Archivé') }}</span>
                  </div>
                </td>
                <td class="px-4 py-3 font-code-inline text-body-sm text-text-muted">{{ proj.id.slice(0, 13) }}…</td>
                <td class="px-4 py-3 font-body-sm text-body-sm text-text-muted">{{ formatDate(proj.created_at) }}</td>
                <td class="px-4 py-3">
                  <span
                    class="rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase"
                    :class="proj.status === 'archived' ? 'bg-charcoal-base text-text-muted' : 'bg-emerald-400/15 text-emerald-400'"
                  >{{ proj.status === 'archived' ? l('Archived', 'Archivé') : l('Active', 'Actif') }}</span>
                </td>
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
                      :disabled="busyId === proj.id"
                      class="cursor-pointer font-body-sm text-body-sm text-amber-spark transition-colors hover:text-rust-light disabled:opacity-40"
                      @click="restoreProject(proj)"
                    >
                      {{ busyId === proj.id ? '…' : l('Restore', 'Restaurer') }}
                    </button>
                    <button
                      v-else
                      type="button"
                      :disabled="busyId === proj.id"
                      class="cursor-pointer font-body-sm text-body-sm text-text-muted transition-colors hover:text-amber-spark disabled:opacity-40"
                      @click="archiveProject(proj)"
                    >
                      {{ busyId === proj.id ? '…' : l('Archive', 'Archiver') }}
                    </button>
                    <button
                      type="button"
                      :disabled="!isKycVerified"
                      :title="!isKycVerified ? l('Complete KYC verification to unlock', 'Complétez votre vérification KYC pour débloquer') : ''"
                      class="cursor-pointer font-body-sm text-body-sm text-text-muted transition-colors hover:text-error disabled:cursor-not-allowed disabled:opacity-40"
                      @click="deleteTarget = proj"
                    >
                      {{ l('Delete', 'Supprimer') }}
                    </button>
                  </div>
                </td>
              </tr>
              <tr v-if="!filteredProjects.length">
                <td colspan="5" class="px-5 py-8 text-center font-body-sm text-body-sm text-text-muted">
                  {{
                    filter === 'archived'
                      ? l('No archived projects.', 'Aucun projet archivé.')
                      : filter === 'active'
                        ? l('No active projects — create one or restore an archived one.', 'Aucun projet actif — créez-en un ou restaurez un projet archivé.')
                        : l('No projects yet.', 'Aucun projet pour le moment.')
                  }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Modal création -->
      <Teleport to="body">
        <div
          v-if="showCreateModal"
          class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          @click.self="showCreateModal = false"
        >
          <div class="w-full max-w-md rounded-xl border border-steel-accent bg-charcoal-surface p-6 shadow-2xl">
            <div class="mb-4 flex items-center justify-between">
              <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Create New Project', 'Créer un nouveau projet') }}</h3>
              <button type="button" class="cursor-pointer text-text-muted hover:text-text-primary" @click="showCreateModal = false">✕</button>
            </div>
            <div v-if="createError" class="mb-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
              {{ createError }}
            </div>
            <form class="flex flex-col gap-4" @submit.prevent="handleCreate">
              <div class="flex flex-col gap-1.5">
                <label for="mp-proj-name" class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Project Name', 'Nom du projet') }}</label>
                <input
                  id="mp-proj-name"
                  v-model="newName"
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
                  @click="showCreateModal = false"
                >
                  {{ l('Cancel', 'Annuler') }}
                </button>
                <button
                  type="submit"
                  :disabled="creating"
                  class="cursor-pointer rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container hover:bg-rust-light disabled:opacity-50"
                >
                  {{ creating ? l('Creating…', 'Création…') : l('Create Project', 'Créer le projet') }}
                </button>
              </div>
            </form>
          </div>
        </div>

        <!-- Modal suppression -->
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
                :disabled="deleting || !isKycVerified"
                class="cursor-pointer rounded-lg bg-error-container px-4 py-2 font-label-md text-label-md font-semibold text-error hover:bg-error/30 disabled:opacity-50"
                @click="confirmDelete"
              >
                {{ deleting ? l('Deleting…', 'Suppression…') : l('Delete Project', 'Supprimer le projet') }}
              </button>
            </div>
          </div>
        </div>
      </Teleport>
    </template>

    <!-- Non connecté -->
    <section
      v-else
      class="flex flex-col items-start justify-between gap-3 rounded-xl border border-rust-core/60 bg-rust-core/10 p-4 sm:flex-row sm:items-center"
    >
      <p class="font-body-md text-body-md text-text-primary">
        {{ l('Sign in to manage your projects.', 'Connectez-vous pour gérer vos projets.') }}
      </p>
      <NuxtLink
        to="/login"
        class="shrink-0 rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container hover:bg-rust-light"
      >
        {{ l('Sign in', 'Connexion') }}
      </NuxtLink>
    </section>
  </div>
</template>
