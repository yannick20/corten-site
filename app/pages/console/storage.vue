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

// ---------------------------------------------------------------------------
// Filtre d'objets (toolbar)
// ---------------------------------------------------------------------------
const filterQuery = ref('')
const filteredFiles = computed(() => {
  const q = filterQuery.value.trim().toLowerCase()
  return q ? files.value.filter((f) => f.name.toLowerCase().includes(q)) : files.value
})

// ---------------------------------------------------------------------------
// Chargement
// ---------------------------------------------------------------------------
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

// Modal d'avertissement avant suppression (comme pour les membres d'équipe)
const deleteTarget = ref<FileEntry | null>(null)

async function confirmDelete() {
  if (!deleteTarget.value) return
  await deleteFile(deleteTarget.value)
  if (!filesError.value) deleteTarget.value = null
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

function fileIcon(mime: string) {
  if (mime.startsWith('image/')) return '🖼'
  if (mime.includes('pdf')) return '📄'
  if (mime.includes('json') || mime.includes('text')) return '{}'
  return '▤'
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
    <!-- 1. Page Header -->
    <section class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div>
        <div class="flex flex-wrap items-center gap-3">
          <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Storage', 'Stockage') }}</h1>
          <span class="rounded border border-steel-accent bg-charcoal-surface px-2 py-0.5 font-label-caps text-label-caps uppercase text-text-muted">
            {{ (usage?.plan_code ?? 'free').toUpperCase() }} {{ l('PLAN', 'PLAN') }}
          </span>
        </div>
        <p class="mt-1 font-body-md text-body-md text-text-muted">
          {{
            l('Manage S3-compatible object buckets, signed CDN URLs, and per-bucket encryption policies for',
              'Gérez les buckets d’objets compatibles S3, les URL CDN signées et les politiques de chiffrement par bucket pour')
          }}
          <span class="font-code-inline text-code-inline text-text-primary">{{ activeProject?.name || l('your project', 'votre projet') }}</span>.
        </p>
      </div>
      <div class="flex shrink-0 items-center gap-3">
        <button
          v-if="isAuthenticated && activeProject"
          type="button"
          :disabled="!isKycVerified || uploading"
          :title="!isKycVerified ? l('Complete KYC verification to unlock', 'Complétez votre vérification KYC pour débloquer') : ''"
          class="flex cursor-pointer items-center gap-1.5 rounded-lg border border-steel-accent bg-charcoal-surface/60 px-3.5 py-2 font-label-md text-label-md font-semibold text-text-primary transition-colors duration-150 hover:border-rust-core hover:bg-charcoal-surface disabled:cursor-not-allowed disabled:opacity-45"
          @click="pickFile"
        >
          <span class="font-code-inline text-[13px]">+</span>
          {{ l('Upload Files', 'Envoyer des fichiers') }}
        </button>
        <input
          ref="fileInput"
          type="file"
          class="hidden"
          @change="onFileChange"
        >
      </div>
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
      <!-- 2. Bandeau métriques (4 cartes compactes) -->
      <section class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <!-- Stockage total -->
        <div class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-4">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Total storage used', 'Stockage total utilisé') }}</span>
            <span class="text-[16px] text-rust-light">▤</span>
          </div>
          <div>
            <div class="font-code-inline font-headline-md text-headline-md text-text-primary">
              {{ fmtBytes(totalBytes) }} <span class="font-body-md font-normal text-body-md text-text-muted">/ {{ fmtBytes(maxStorage) }}</span>
            </div>
            <div class="mt-2.5 h-1.5 w-full overflow-hidden rounded-full border border-steel-accent/50 bg-surface">
              <div
                class="h-full rounded-full transition-all duration-300"
                :class="storagePercent >= 75 ? 'bg-amber-spark' : 'bg-rust-core'"
                :style="{ width: `${Math.max(storagePercent, 1.5)}%` }"
              />
            </div>
          </div>
        </div>
        <!-- Objets -->
        <div class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-4">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Total objects', 'Objets totaux') }}</span>
            <span class="text-[16px] text-amber-spark">▦</span>
          </div>
          <div>
            <div class="font-code-inline font-headline-md text-headline-md text-text-primary">
              {{ files.length.toLocaleString() }} <span class="font-body-md font-normal text-body-md text-text-muted">{{ l('files', 'fichiers') }}</span>
            </div>
            <div class="mt-1.5 font-body-sm text-body-sm text-text-muted">
              {{ l('Single encrypted bucket', 'Bucket unique chiffré') }}
            </div>
          </div>
        </div>
        <!-- Publics / privés -->
        <div class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-4">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Access split', 'Répartition d’accès') }}</span>
            <span class="text-[16px] text-rust-light">🔓</span>
          </div>
          <div>
            <div class="font-code-inline font-headline-md text-headline-md text-text-primary">
              {{ files.filter((f) => f.is_public).length }} <span class="font-body-md font-normal text-body-md text-text-muted">{{ l('public', 'publics') }}</span>
            </div>
            <div class="mt-1.5 font-body-sm text-body-sm text-text-muted">
              {{ files.filter((f) => !f.is_public).length }} {{ l('private — signed URLs only', 'privés — URL signées uniquement') }}
            </div>
          </div>
        </div>
        <!-- Chiffrement -->
        <div class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-4">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Encryption', 'Chiffrement') }}</span>
            <span class="text-[16px] text-amber-spark">🔒</span>
          </div>
          <div>
            <div class="font-code-inline font-headline-md text-headline-md text-text-primary">AES-256-GCM</div>
            <div class="mt-1.5 font-body-sm text-body-sm text-text-muted">
              {{ l('All files sealed per project key', 'Tous les fichiers scellés par clé projet') }}
            </div>
          </div>
        </div>
      </section>

      <div v-if="uploadError" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
        {{ uploadError }}
      </div>
      <div v-if="uploadSuccess" class="rounded bg-emerald-400/10 px-3 py-2 font-body-sm text-body-sm text-emerald-400">
        ✓ {{ uploadSuccess }}
      </div>

      <!-- 3. Navigateur d'objets : bucket à gauche, fichiers à droite -->
      <section class="flex flex-col overflow-hidden rounded-xl border border-steel-accent bg-surface-container-low lg:flex-row">
        <!-- Buckets (V1 : un seul bucket chiffré par projet) -->
        <div class="flex shrink-0 flex-col border-b border-steel-accent bg-charcoal-base/60 lg:w-[260px] lg:border-b-0 lg:border-r">
          <div class="flex items-center justify-between border-b border-steel-accent px-4 py-3">
            <span class="font-label-caps text-label-caps text-text-muted">{{ l('BUCKETS (1)', 'BUCKETS (1)') }}</span>
            <button
              type="button"
              class="text-text-muted transition-colors hover:text-text-primary"
              :title="l('Refresh', 'Actualiser')"
              @click="loadFiles"
            >
              ⟳
            </button>
          </div>
          <div class="flex flex-col gap-2 p-2.5">
            <div class="rounded-lg border border-rust-core bg-charcoal-surface p-3 text-left">
              <div class="flex items-center justify-between gap-2">
                <span class="truncate font-code-inline font-semibold text-code-inline text-text-primary">default</span>
                <span class="h-2 w-2 shrink-0 rounded-full bg-amber-spark" :title="l('Encrypted AES-256-GCM', 'Chiffré AES-256-GCM')" />
              </div>
              <div class="mt-1 font-body-sm text-body-sm text-rust-light">{{ l('Encrypted AES-256-GCM', 'Chiffré AES-256-GCM') }}</div>
              <div class="mt-1.5 font-code-inline text-[11px] text-text-muted">
                {{ fmtBytes(totalBytes) }} • {{ files.length }} {{ l('objects', 'objets') }}
              </div>
            </div>
          </div>
        </div>

        <!-- Navigateur de fichiers -->
        <div class="flex min-w-0 flex-1 flex-col">
          <!-- Toolbar -->
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-steel-accent bg-surface-container-low px-4 py-3">
            <div class="flex items-center gap-1.5 font-code-inline font-body-sm text-body-sm text-text-primary">
              <span class="text-[15px] text-rust-light">▤</span>
              <span class="font-semibold">{{ activeProject.name }}</span>
              <span class="text-text-muted">/</span>
              <span class="text-amber-spark">default</span>
            </div>
            <div class="relative">
              <span class="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted">⌕</span>
              <input
                v-model="filterQuery"
                type="text"
                :placeholder="l('Filter objects...', 'Filtrer les objets...')"
                class="w-44 rounded-lg border border-steel-accent bg-surface py-1.5 pl-8 pr-3 font-body-sm text-body-sm text-text-primary placeholder:text-text-muted focus:border-rust-core focus:outline-none focus:ring-1 focus:ring-rust-core sm:w-52"
              >
            </div>
          </div>

          <!-- Table des fichiers -->
          <div class="overflow-x-auto">
            <table class="w-full border-collapse text-left">
              <thead>
                <tr class="border-b border-steel-accent bg-charcoal-base font-label-caps text-label-caps uppercase text-text-muted">
                  <th class="px-4 py-2.5">{{ l('Name', 'Nom') }}</th>
                  <th class="px-4 py-2.5">{{ l('Type / MIME', 'Type / MIME') }}</th>
                  <th class="px-4 py-2.5">{{ l('Size', 'Taille') }}</th>
                  <th class="px-4 py-2.5">{{ l('Last modified', 'Dernière modification') }}</th>
                  <th class="px-4 py-2.5">{{ l('Access policy', 'Politique d’accès') }}</th>
                  <th class="px-4 py-2.5 text-right">{{ l('Actions', 'Actions') }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-steel-accent/40 font-body-md text-body-md">
                <tr v-for="f in filteredFiles" :key="f.id" class="transition-colors hover:bg-rust-core/5">
                  <td class="px-4 py-3">
                    <div class="flex items-center gap-2.5">
                      <span class="font-code-inline text-[14px] text-amber-spark">{{ fileIcon(f.mime_type) }}</span>
                      <span class="font-code-inline font-medium text-code-inline text-text-primary">{{ f.name }}</span>
                    </div>
                  </td>
                  <td class="px-4 py-3 font-code-inline text-code-inline text-text-muted">{{ f.mime_type }}</td>
                  <td class="px-4 py-3 font-code-inline font-medium text-code-inline text-text-primary">{{ fmtBytes(f.size_bytes) }}</td>
                  <td class="px-4 py-3 font-body-sm text-body-sm text-text-muted">{{ formatDate(f.created_at) }}</td>
                  <td class="px-4 py-3">
                    <span
                      class="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-body-sm text-body-sm"
                      :class="f.is_public
                        ? 'border-steel-accent bg-surface text-text-primary'
                        : 'border-rust-core/40 bg-rust-core/15 text-rust-light'"
                    >
                      <span class="text-[11px]">{{ f.is_public ? '🌐' : '🔒' }}</span>
                      {{ f.is_public ? l('Public', 'Public') : l('Private — signed URL', 'Privé — URL signée') }}
                    </span>
                  </td>
                  <td class="px-4 py-3 text-right">
                    <div class="inline-flex items-center gap-1">
                      <button
                        type="button"
                        class="cursor-pointer rounded p-1.5 font-body-sm text-[12px] text-rust-light transition-colors hover:text-amber-spark"
                        :title="l('Download', 'Télécharger')"
                        @click="downloadFile(f)"
                      >
                        ⬇
                      </button>
                      <button
                        type="button"
                        :disabled="deleting === f.id"
                        class="cursor-pointer rounded p-1.5 font-body-sm text-[12px] text-text-muted transition-colors hover:text-error disabled:opacity-40"
                        :title="l('Delete', 'Supprimer')"
                        @click="deleteTarget = f"
                      >
                        {{ deleting === f.id ? '…' : '🗑' }}
                      </button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!filteredFiles.length">
                  <td colspan="6" class="px-4 py-8 text-center font-body-sm text-body-sm text-text-muted">
                    {{
                      files.length
                        ? l('No objects match this filter.', 'Aucun objet ne correspond à ce filtre.')
                        : l('No files yet — upload your first file with the button above, or via POST /v1/storage/upload.',
                            'Aucun fichier — envoyez le premier avec le bouton ci-dessus, ou via POST /v1/storage/upload.')
                    }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- 4. Bas : chiffrement + CLI -->
      <section class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div class="flex flex-col justify-between gap-4 rounded-xl border border-steel-accent bg-charcoal-surface p-5">
          <div class="flex items-center justify-between border-b border-steel-accent/60 pb-3">
            <div class="flex items-center gap-2.5">
              <span class="text-[18px] text-rust-light">✓</span>
              <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Encryption & Access Policy', 'Politique de chiffrement & d’accès') }}</h2>
            </div>
            <span class="font-label-caps text-label-caps text-amber-spark">{{ l('ALWAYS ON', 'TOUJOURS ACTIF') }}</span>
          </div>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div class="rounded-lg border border-steel-accent/70 bg-surface p-3">
              <div class="font-label-caps text-label-caps text-text-muted">{{ l('CIPHER', 'CHIFFREMENT') }}</div>
              <div class="mt-1 font-code-inline font-body-sm text-body-sm text-text-primary">AES-256-GCM</div>
            </div>
            <div class="rounded-lg border border-steel-accent/70 bg-surface p-3">
              <div class="font-label-caps text-label-caps text-text-muted">{{ l('KEY DERIVATION', 'DÉRIVATION DE CLÉ') }}</div>
              <div class="mt-1 font-code-inline font-body-sm text-body-sm text-text-primary">HKDF-SHA256 · {{ l('per project', 'par projet') }}</div>
            </div>
          </div>
          <div class="flex items-center justify-between rounded-lg border border-steel-accent/70 bg-surface p-3">
            <div>
              <div class="font-label-md font-semibold text-label-md text-text-primary">{{ l('Signed URLs Enforcement', 'URLs signées obligatoires') }}</div>
              <div class="font-body-sm text-body-sm text-text-muted">
                {{ l('Private objects require an HMAC-SHA256 signed URL (1h TTL).', 'Les objets privés exigent une URL signée HMAC-SHA256 (TTL 1h).') }}
              </div>
            </div>
            <span class="flex h-6 w-11 shrink-0 items-center justify-end rounded-full bg-rust-core p-0.5">
              <span class="h-5 w-5 rounded-full bg-text-primary shadow-sm" />
            </span>
          </div>
        </div>

        <div class="flex flex-col justify-between gap-4 rounded-xl border border-steel-accent bg-charcoal-surface p-5">
          <div class="flex items-center justify-between border-b border-steel-accent/60 pb-3">
            <div class="flex items-center gap-2.5">
              <span class="text-[16px] text-amber-spark">⌨</span>
              <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('CLI Quick Sync', 'Synchronisation CLI') }}</h2>
            </div>
            <span class="font-code-inline font-body-sm text-body-sm text-text-muted">corten-cli</span>
          </div>
          <p class="font-body-md text-body-md text-text-muted">
            {{
              l('Synchronize local build artifacts directly to your project bucket using the CLI.',
                'Synchronisez vos artefacts locaux directement dans le bucket de votre projet via le CLI.')
            }}
          </p>
          <div class="overflow-hidden rounded-lg border border-steel-accent bg-code-surface">
            <div class="flex items-center justify-between border-b border-steel-accent bg-charcoal-base px-3 py-2">
              <div class="flex items-center gap-1.5">
                <span class="h-2.5 w-2.5 rounded-full bg-steel-accent" />
                <span class="h-2.5 w-2.5 rounded-full bg-steel-accent" />
                <span class="h-2.5 w-2.5 rounded-full bg-steel-accent" />
                <span class="ml-2 font-code-inline text-[11px] text-text-muted">bash</span>
              </div>
              <button
                type="button"
                class="flex items-center gap-1.5 rounded border border-steel-accent bg-charcoal-surface px-2.5 py-1 font-label-md text-label-md text-text-primary transition-colors hover:border-rust-core"
                @click="copyCli"
              >
                <span class="font-code-inline text-[12px] text-amber-spark">{{ copied ? '✓' : '⧉' }}</span>
                {{ copied ? l('Copied', 'Copié') : l('Copy', 'Copier') }}
              </button>
            </div>
            <div class="overflow-x-auto p-4 font-code-inline font-body-sm text-body-sm">
              <span class="select-none text-rust-light">$ </span><span class="text-text-primary">{{ cliCommand }}</span>
            </div>
          </div>
          <div class="flex items-center justify-between pt-1 font-body-sm text-body-sm text-text-muted">
            <span>
              {{ l('Uploads also available via', 'Envois aussi disponibles via') }}
              <code class="font-code-inline text-text-primary">POST /v1/storage/upload</code>
            </span>
          </div>
        </div>
      </section>
    <!-- Modal d'avertissement : suppression d'un fichier -->
    <div
      v-if="deleteTarget"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      @click.self="deleteTarget = null"
    >
      <div class="w-full max-w-md rounded-xl border border-error/40 bg-charcoal-surface p-6 shadow-2xl">
        <div class="mb-3 flex items-center gap-2.5">
          <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-error-container/50 font-code-inline text-[16px] text-error">⚠</span>
          <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Delete File?', 'Supprimer le fichier ?') }}</h3>
        </div>
        <p class="font-body-md text-body-md text-text-primary">
          {{
            l(`Permanently delete`, `Supprimer définitivement`)
          }}
          <code class="font-code-inline text-error">{{ deleteTarget.name }}</code>
          {{ l('from this project? This cannot be undone.', 'de ce projet ? Cette action est irréversible.') }}
        </p>
        <div class="mt-2 flex items-center gap-2 rounded bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-muted">
          <span>▤</span>
          <span>{{ fmtBytes(deleteTarget.size_bytes) }} · {{ deleteTarget.mime_type }}</span>
        </div>
        <div v-if="filesError" class="mt-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
          {{ filesError }}
        </div>
        <div class="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            class="cursor-pointer rounded-lg border border-steel-accent bg-code-surface px-4 py-2 font-label-md text-label-md text-text-muted hover:text-text-primary"
            @click="deleteTarget = null"
          >
            {{ l('Cancel', 'Annuler') }}
          </button>
          <button
            type="button"
            :disabled="deleting !== null"
            class="cursor-pointer rounded-lg bg-error-container px-4 py-2 font-label-md text-label-md font-semibold text-error transition-colors hover:bg-error/30 disabled:opacity-50"
            @click="confirmDelete"
          >
            {{ deleting !== null ? l('Deleting…', 'Suppression…') : l('Delete File', 'Supprimer le fichier') }}
          </button>
        </div>
      </div>
    </div>
    </template>
  </div>
</template>
