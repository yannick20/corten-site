<script setup lang="ts">
definePageMeta({ layout: 'admin' })

const { l } = useI18n()
const { apiBase, authedFetch } = useConsole()

useHead({ title: computed(() => l('Backups — Admin Corten', 'Sauvegardes — Admin Corten')) })

interface Destination {
  id: string
  kind: string
  name: string
  client_id: string | null
  folder_id: string | null
  enabled: boolean
  connected: boolean
}
interface Run {
  id: string
  project_id: string
  started_at: string
  status: string
  documents: number
  size_bytes: number
  location: string
  external_status: string | null
}

const destinations = ref<Destination[]>([])
const runs = ref<Run[]>([])
const loading = ref(false)
const error = ref<string | null>(null)

// Form destination
const name = ref('Backup Google Drive')
const clientId = ref('')
const clientSecret = ref('')
const folderId = ref('')
const saving = ref(false)

async function loadAll() {
  loading.value = true
  error.value = null
  try {
    const [d, r] = await Promise.all([
      authedFetch(`${apiBase.value}/console/admin/backups/destinations`),
      authedFetch(`${apiBase.value}/console/backups`),
    ])
    if (d.ok) destinations.value = (await d.json())?.data ?? []
    if (r.ok) runs.value = (await r.json())?.data ?? []
  } catch {
    error.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    loading.value = false
  }
}
onMounted(loadAll)

async function saveDestination() {
  saving.value = true
  error.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/admin/backups/destinations`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'gdrive',
        name: name.value,
        client_id: clientId.value || null,
        client_secret: clientSecret.value || null,
        folder_id: folderId.value || null,
      }),
    })
    if (!res.ok) {
      error.value = (await res.json())?.message ?? `HTTP ${res.status}`
      return
    }
    clientId.value = ''
    clientSecret.value = ''
    await loadAll()
  } finally {
    saving.value = false
  }
}

async function removeDestination(id: string) {
  await authedFetch(`${apiBase.value}/console/admin/backups/destinations/${id}`, { method: 'DELETE' })
  await loadAll()
}

const connectUrl = ref<string | null>(null)
async function connectDrive(dest: Destination) {
  const res = await authedFetch(`${apiBase.value}/console/admin/backups/destinations/${dest.id}/auth-url`)
  if (res.ok) {
    connectUrl.value = (await res.json())?.data?.url ?? null
    if (connectUrl.value) window.open(connectUrl.value, '_blank')
  }
}

async function triggerBackup(projectId: string) {
  await authedFetch(`${apiBase.value}/console/backups/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ project_id: projectId }),
  })
  setTimeout(loadAll, 4000)
}

function fmtSize(n: number) {
  if (n < 1024) return `${n} o`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} Ko`
  return `${(n / 1024 / 1024).toFixed(1)} Mo`
}
function statusClass(st: string | null) {
  if (st === 'succeeded' || st === 'uploaded') return 'text-emerald-400'
  if (st === 'running') return 'text-amber-spark'
  return 'text-error'
}
</script>

<template>
  <div class="flex flex-col gap-space-lg">
    <header>
      <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Managed Backups', 'Sauvegardes managées') }}</h1>
      <p class="font-body-sm text-body-sm text-text-muted">
        {{ l('Archive S3 + database to Google Drive. Configured here, runs daily at ~02:00 UTC.', 'Archive du bucket S3 + base de données vers Google Drive. Configuré ici, exécution quotidienne vers 02h00 UTC.') }}
      </p>
    </header>

    <p v-if="error" class="rounded bg-error-container/40 px-space-sm py-space-xs font-body-sm text-body-sm text-error">{{ error }}</p>

    <!-- Destinations externes -->
    <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg">
      <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('External destinations', 'Destinations externes') }}</h2>
      <div v-for="dest in destinations" :key="dest.id" class="mt-space-md flex flex-wrap items-center justify-between gap-space-md rounded-lg border border-steel-accent/60 p-space-md">
        <div>
          <div class="font-label-md text-label-md text-text-primary">{{ dest.name }} <span class="text-text-muted">· {{ dest.kind }}</span></div>
          <div class="font-body-sm text-body-sm text-text-muted">
            {{ dest.connected ? l('Connected', 'Connecté') : l('Not connected — connect Google Drive', 'Non connecté — connectez Google Drive') }}
            <template v-if="dest.folder_id"> · {{ l('folder', 'dossier') }} {{ dest.folder_id }}</template>
          </div>
        </div>
        <div class="flex items-center gap-space-sm">
          <button
            type="button"
            class="cursor-pointer rounded-lg bg-primary px-space-md py-space-xs font-label-md text-label-md text-on-primary hover:opacity-90"
            @click="connectDrive(dest)"
          >
            {{ dest.connected ? l('Reconnect', 'Reconnecter') : l('Connect Google Drive', 'Connecter Google Drive') }}
          </button>
          <button
            type="button"
            class="cursor-pointer rounded-lg border border-error px-space-md py-space-xs font-label-md text-label-md text-error hover:bg-error/10"
            @click="removeDestination(dest.id)"
          >
            {{ l('Delete', 'Supprimer') }}
          </button>
        </div>
      </div>

      <form class="mt-space-md grid grid-cols-1 gap-space-sm sm:grid-cols-2" @submit.prevent="saveDestination">
        <input v-model="name" :placeholder="l('Name', 'Nom')" class="rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-body-sm text-on-surface" required>
        <input v-model="clientId" :placeholder="l('Google OAuth client_id', 'client_id OAuth Google')" class="rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-body-sm text-on-surface">
        <input v-model="clientSecret" type="password" :placeholder="l('Google OAuth client_secret', 'client_secret OAuth Google')" class="rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-body-sm text-on-surface">
        <input v-model="folderId" :placeholder="l('Drive folder ID (optional)', 'ID du dossier Drive (optionnel)')" class="rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-body-sm text-on-surface">
        <button
          type="submit"
          class="cursor-pointer rounded-lg bg-primary px-space-md py-space-xs font-label-md text-label-md text-on-primary hover:opacity-90 disabled:opacity-50"
          :disabled="saving || !clientId || !clientSecret"
        >
          {{ saving ? '…' : l('Add destination', 'Ajouter la destination') }}
        </button>
      </form>
    </section>

    <!-- Historique -->
    <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg">
      <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Backup runs', 'Exécutions de sauvegarde') }}</h2>
      <div class="mt-space-md overflow-x-auto">
        <table class="w-full min-w-[720px] text-left">
          <thead>
            <tr class="border-b border-steel-accent/60">
              <th class="px-space-md py-space-xs font-label-caps text-label-caps text-text-muted">Date</th>
              <th class="px-space-md py-space-xs font-label-caps text-label-caps text-text-muted">{{ l('Project', 'Projet') }}</th>
              <th class="px-space-md py-space-xs font-label-caps text-label-caps text-text-muted">{{ l('Docs', 'Docs') }}</th>
              <th class="px-space-md py-space-xs font-label-caps text-label-caps text-text-muted">{{ l('Size', 'Taille') }}</th>
              <th class="px-space-md py-space-xs font-label-caps text-label-caps text-text-muted">{{ l('Local', 'Local') }}</th>
              <th class="px-space-md py-space-xs font-label-caps text-label-caps text-text-muted">{{ l('Google Drive', 'Google Drive') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading"><td colspan="6" class="py-space-lg text-center font-body-md text-text-muted">…</td></tr>
            <tr v-else-if="!runs.length">
              <td colspan="6" class="py-space-lg text-center font-body-md text-text-muted">{{ l('No backup yet.', 'Aucune sauvegarde pour le moment.') }}</td>
            </tr>
            <tr v-for="r in runs" :key="r.id" class="border-b border-steel-accent/30 last:border-0">
              <td class="whitespace-nowrap px-space-md py-space-xs font-body-sm text-text-muted">{{ new Date(r.started_at).toLocaleString() }}</td>
              <td class="px-space-md py-space-xs font-code-inline text-on-surface">{{ r.project_id.slice(0, 8) }}…</td>
              <td class="px-space-md py-space-xs font-body-sm text-on-surface">{{ r.documents }}</td>
              <td class="px-space-md py-space-xs font-body-sm text-on-surface">{{ fmtSize(r.size_bytes) }}</td>
              <td class="px-space-md py-space-xs font-body-sm font-semibold" :class="statusClass(r.status)">{{ r.status }}</td>
              <td class="px-space-md py-space-xs font-body-sm font-semibold" :class="r.external_status ? statusClass(r.external_status) : 'text-text-muted'">
                {{ r.external_status ?? '—' }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
