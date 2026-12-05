<script setup lang="ts">
definePageMeta({ layout: 'console' })

const { l } = useI18n()
const { apiBase, authedFetch, activeProject, fetchProjects, isAuthenticated, isKycVerified, kycModalOpen, usage, upgradeModalOpen } = useConsole()

useHead({ title: computed(() => l('Storage — Corten Console', 'Stockage — Console Corten')) })

// ---------------------------------------------------------------------------
// Fichiers du projet actif
// ---------------------------------------------------------------------------
interface FileEntry {
  id: string
  name: string
  size_bytes: number
  mime_type: string
  is_public: boolean
  created_at: string
}

const files = ref<FileEntry[]>([])
const totalBytes = ref(0)
const filesLoading = ref(false)
const filesError = ref<string | null>(null)

const fmtBytes = (b: number) => b >= 1_073_741_824 ? `${(b / 1_073_741_824).toFixed(1)} GB` : b >= 1_048_576 ? `${(b / 1_048_576).toFixed(1)} MB` : `${(b / 1024).toFixed(1)} KB`

const maxStorage = computed(() => usage.value?.max_storage_bytes ?? 1_073_741_824)
const storagePercent = computed(() => Math.min((totalBytes.value / maxStorage.value) * 100, 100))

async function loadFiles() {
  if (!isAuthenticated.value || !activeProject.value) return
  filesLoading.value = true
  filesError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/files?project=${encodeURIComponent(activeProject.value.id)}`)
    if (res.ok) {
      const body = await res.json()
      files.value = body?.data?.files ?? []
      totalBytes.value = body?.data?.total_bytes ?? 0
    } else {
      filesError.value = `HTTP ${res.status}`
    }
  } catch {
    filesError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    filesLoading.value = false
  }
}

// ---------------------------------------------------------------------------
// Upload (KYC requis — cohérent avec les autres actions fonctionnelles)
// ---------------------------------------------------------------------------
const fileInput = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
const uploadError = ref<string | null>(null)
const uploadSuccess = ref<string | null>(null)

function pickFile() {
  if (!isKycVerified.value) {
    kycModalOpen.value = true
    return
  }
  fileInput.value?.click()
}

async function onFileChange(e: Event) {
  uploadError.value = null
  uploadSuccess.value = null
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || !activeProject.value) return
  uploading.value = true
  try {
    const form = new FormData()
    form.append('file', file)
    const res = await authedFetch(`${apiBase.value}/console/files?project=${encodeURIComponent(activeProject.value.id)}`, {
      method: 'POST',
      body: form,
    })
    if (!res.ok) {
      let msg = `HTTP ${res.status}`
      try {
        const b = await res.json()
        msg = b?.message || b?.error || msg
      } catch { /* ignore */ }
      uploadError.value = msg
      return
    }
    const b = await res.json()
    uploadSuccess.value = l(`Uploaded ${b?.data?.name}.`, `${b?.data?.name} envoyé.`)
    await loadFiles()
    setTimeout(() => (uploadSuccess.value = null), 4000)
  } catch {
    uploadError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    uploading.value = false
  }
}

// ---------------------------------------------------------------------------
// Download / Delete
// ---------------------------------------------------------------------------
const deleting = ref<string | null>(null)

function downloadFile(f: FileEntry) {
  const url = `${apiBase.value}/console/files/${encodeURIComponent(f.id)}/download?project=${encodeURIComponent(activeProject.value?.id ?? '')}`
  const a = document.createElement('a')
  a.href = url
  a.download = f.name
  a.click()
}

async function deleteFile(f: FileEntry) {
  deleting.value = f.id
  filesError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/files/${encodeURIComponent(f.id)}?project=${encodeURIComponent(activeProject.value?.id ?? '')}`, { method: 'DELETE' })
    if (!res.ok && res.status !== 204) {
      filesError.value = `HTTP ${res.status}`
    }
    await loadFiles()
  } finally {
    deleting.value = null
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

// ---------------------------------------------------------------------------
// CLI quick-check
// ---------------------------------------------------------------------------
const cliCommand = computed(() =>
  `corten storage list --project ${activeProject.value?.name || 'my-project'}`,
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
  await fetchProjects()
  await loadFiles()
})
watch(() => activeProject.value?.id, () => loadFiles())
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- Page Header -->
    <section class="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div>
        <div class="flex flex-wrap items-center gap-3">
          <span class="font-code-inline text-[22px] text-amber-spark">▤</span>
          <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Storage', 'Stockage') }}</h1>
          <span
            v-if="activeProject"
            class="rounded border border-steel-accent bg-code-surface px-2 py-0.5 font-code-inline text-[11px] text-text-muted"
          >{{ activeProject.name }}</span>
        </div>
        <p class="max-w-2xl font-body-md text-body-md text-text-muted">
          {{
            l('Encrypted object storage (AES-256-GCM) — every file is sealed per project before hitting the bucket.',
              'Stockage d’objets chiffré (AES-256-GCM) — chaque fichier est scellé par projet avant d’atteindre le bucket.')
          }}
        </p>
      </div>
      <button
        v-if="isAuthenticated && activeProject"
        type="button"
        :disabled="!isKycVerified || uploading"
        :title="!isKycVerified ? l('Complete KYC verification to unlock', 'Complétez votre vérification KYC pour débloquer') : ''"
        class="shrink-0 cursor-pointer rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light disabled:cursor-not-allowed disabled:opacity-45"
        @click="pickFile"
      >
        {{ !isKycVerified ? '🔒' : '⬆' }} {{ uploading ? l('Uploading…', 'Envoi…') : l('Upload File', 'Envoyer un fichier') }}
      </button>
      <input
        ref="fileInput"
        type="file"
        class="hidden"
        @change="onFileChange"
      >
    </section>

    <!-- Non connecté -->
    <section
      v-if="!isAuthenticated"
      class="flex flex-col items-start justify-between gap-3 rounded-xl border border-rust-core/60 bg-rust-core/10 p-4 sm:flex-row sm:items-center"
    >
      <p class="font-body-md text-body-md text-text-primary">
        {{ l('Sign in to manage your project files.', 'Connectez-vous pour gérer les fichiers de vos projets.') }}
      </p>
      <NuxtLink
        to="/login"
        class="shrink-0 rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container hover:bg-rust-light"
      >
        {{ l('Sign in', 'Connexion') }}
      </NuxtLink>
    </section>

    <!-- État vide : aucun projet sélectionné -->
    <section
      v-else-if="!activeProject"
      class="flex flex-col items-center gap-3 rounded-xl border border-steel-accent bg-charcoal-surface p-space-xl text-center shadow-md"
    >
      <span class="font-code-inline text-[28px] text-amber-spark">▤</span>
      <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('No project selected', 'Aucun projet sélectionné') }}</h2>
      <p class="max-w-md font-body-md text-body-md text-text-muted">
        {{
          l('Files belong to projects. Select a project to manage its storage.',
            'Les fichiers appartiennent aux projets. Sélectionnez un projet pour gérer son stockage.')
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
      <!-- Carte quota stockage -->
      <section class="flex flex-col gap-3 rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
        <div class="flex items-center justify-between">
          <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Storage Usage', 'Utilisation du stockage') }}</h2>
          <span class="font-code-inline font-label-md text-label-md font-semibold" :class="storagePercent >= 75 ? 'text-amber-spark' : 'text-text-primary'">
            {{ storagePercent.toFixed(1) }}%
          </span>
        </div>
        <div class="font-code-inline font-headline-md text-headline-md text-text-primary">
          {{ fmtBytes(totalBytes) }} <span class="font-body-md text-body-md text-text-muted">/ {{ fmtBytes(maxStorage) }}</span>
        </div>
        <div class="h-2 w-full overflow-hidden rounded-full border border-steel-accent bg-charcoal-base">
          <div
            class="h-full rounded-full transition-all duration-300"
            :class="storagePercent >= 75 ? 'bg-amber-spark' : 'bg-rust-core'"
            :style="{ width: `${Math.max(storagePercent, 1.5)}%` }"
          />
        </div>
        <div class="flex items-center justify-between font-body-sm text-body-sm text-text-muted">
          <span>{{ files.length }} {{ l('files', 'fichiers') }}</span>
          <button
            type="button"
            class="cursor-pointer font-body-sm text-[12px] text-rust-light transition-colors hover:text-amber-spark"
            @click="upgradeModalOpen = true"
          >
            {{ l('Need more space? Upgrade to Pro', 'Besoin d’espace ? Passer en Pro') }}
          </button>
        </div>
      </section>

      <div v-if="uploadError" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
        {{ uploadError }}
      </div>
      <div v-if="uploadSuccess" class="rounded bg-emerald-400/10 px-3 py-2 font-body-sm text-body-sm text-emerald-400">
        ✓ {{ uploadSuccess }}
      </div>

      <!-- Table des fichiers -->
      <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
        <div class="mb-4 flex items-center justify-between">
          <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Files', 'Fichiers') }}</h2>
          <button
            type="button"
            class="cursor-pointer rounded border border-steel-accent bg-code-surface px-2.5 py-1 font-label-sm text-label-sm text-text-muted hover:text-text-primary"
            @click="loadFiles"
          >
            ⟳ {{ l('Refresh', 'Actualiser') }}
          </button>
        </div>

        <div v-if="filesLoading" class="rounded bg-code-surface p-4 text-center font-body-sm text-body-sm text-text-muted">
          {{ l('Loading…', 'Chargement…') }}
        </div>
        <template v-else>
          <div class="overflow-x-auto">
            <table class="w-full border-collapse text-left">
              <thead>
                <tr class="border-b border-steel-accent bg-charcoal-base font-label-caps text-label-caps uppercase text-text-muted">
                  <th class="px-4 py-3">{{ l('Name', 'Nom') }}</th>
                  <th class="px-4 py-3">{{ l('Size', 'Taille') }}</th>
                  <th class="px-4 py-3">{{ l('Type', 'Type') }}</th>
                  <th class="px-4 py-3">{{ l('Uploaded', 'Envoyé le') }}</th>
                  <th class="px-4 py-3 text-right">{{ l('Actions', 'Actions') }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-steel-accent/50 font-body-sm text-body-sm">
                <tr v-for="f in files" :key="f.id" class="transition-colors hover:bg-rust-core/5">
                  <td class="px-4 py-3">
                    <div class="flex items-center gap-2">
                      <span class="font-code-inline text-[13px] text-amber-spark">▤</span>
                      <span class="font-code-inline font-medium text-text-primary">{{ f.name }}</span>
                    </div>
                  </td>
                  <td class="px-4 py-3 font-code-inline text-text-muted">{{ fmtBytes(f.size_bytes) }}</td>
                  <td class="px-4 py-3 font-code-inline text-text-muted">{{ f.mime_type }}</td>
                  <td class="px-4 py-3 text-text-muted">{{ formatDate(f.created_at) }}</td>
                  <td class="px-4 py-3 text-right">
                    <div class="inline-flex items-center gap-3">
                      <button
                        type="button"
                        class="cursor-pointer font-body-sm text-body-sm text-rust-light transition-colors hover:text-amber-spark"
                        @click="downloadFile(f)"
                      >
                        {{ l('Download', 'Télécharger') }}
                      </button>
                      <button
                        type="button"
                        :disabled="deleting === f.id"
                        class="cursor-pointer font-body-sm text-body-sm text-text-muted transition-colors hover:text-error disabled:opacity-40"
                        @click="deleteFile(f)"
                      >
                        {{ deleting === f.id ? '…' : l('Delete', 'Supprimer') }}
                      </button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!files.length">
                  <td colspan="5" class="px-4 py-8 text-center font-body-sm text-body-sm text-text-muted">
                    {{
                      l('No files yet — upload your first file with the button above, or via POST /v1/storage/upload.',
                        'Aucun fichier — envoyez le premier avec le bouton ci-dessus, ou via POST /v1/storage/upload.')
                    }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
      </section>

      <!-- CLI quick-check -->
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
            <span class="font-code-inline text-[13px] text-amber-spark">{{ copied ? '✓' : '⧉' }}</span>
            {{ copied ? l('Copied', 'Copié') : l('Copy', 'Copier') }}
          </button>
        </div>
        <pre class="overflow-x-auto font-code-inline text-code-inline text-text-primary"><span class="text-rust-light">$</span> {{ cliCommand }}</pre>
      </section>
    </template>
  </div>
</template>
