<script setup lang="ts">
definePageMeta({ layout: 'console' })

const { l } = useI18n()
const { apiBase, authedFetch, activeProject, fetchProjects, isAuthenticated, isKycVerified, kycModalOpen, usage, upgradeModalOpen } = useConsole()

useHead({ title: computed(() => l('Database — Corten Console', 'Base de données — Console Corten')) })

// ---------------------------------------------------------------------------
// Collections réelles (documents) + règles associées
// ---------------------------------------------------------------------------
interface DocCollection {
  collection: string
  documents: number
}

interface RuleEntry {
  collection: string
  rule_text: string
  encrypted: boolean
  updated_at: string
}

interface CollectionRow {
  collection: string
  documents: number
  hasRule: boolean
  encrypted: boolean
}

interface ConsoleDoc {
  id: string
  owner_id: string | null
  data: any
  created_at: string
  updated_at: string
}

const collections = ref<CollectionRow[]>([])
const collectionFilter = ref('')
const filteredCollectionRows = computed(() => {
  const q = collectionFilter.value.trim().toLowerCase()
  return q ? collections.value.filter((c) => c.collection.toLowerCase().includes(q)) : collections.value
})
const selectedCollection = ref<string | null>(null)
const docs = ref<ConsoleDoc[]>([])
const docsLoading = ref(false)
const loading = ref(false)
const loadError = ref<string | null>(null)

const totalDocs = computed(() => collections.value.reduce((acc, c) => acc + c.documents, 0))
const encryptedCount = computed(() => collections.value.filter((c) => c.encrypted).length)

async function loadData() {
  if (!isAuthenticated.value || !activeProject.value) return
  loading.value = true
  loadError.value = null
  try {
    const pid = encodeURIComponent(activeProject.value.id)
    const [colRes, ruleRes] = await Promise.all([
      authedFetch(`${apiBase.value}/console/collections?project=${pid}`),
      authedFetch(`${apiBase.value}/console/rules?project=${pid}`),
    ])
    const docCols: DocCollection[] = colRes.ok ? ((await colRes.json())?.data ?? []) : []
    const ruleList: RuleEntry[] = ruleRes.ok ? ((await ruleRes.json())?.data ?? []) : []
    collections.value = docCols.map((c) => {
      const rule = ruleList.find((r) => r.collection === c.collection)
      return { collection: c.collection, documents: c.documents, hasRule: !!rule, encrypted: rule?.encrypted ?? false }
    })
    if (!collections.value.some((c) => c.collection === selectedCollection.value)) {
      selectedCollection.value = collections.value[0]?.collection ?? null
      docs.value = []
    }
  } catch {
    loadError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    loading.value = false
  }
}

// ---------------------------------------------------------------------------
// Documents de la collection sélectionnée
// ---------------------------------------------------------------------------
async function loadDocs() {
  if (!selectedCollection.value || !activeProject.value) return
  docsLoading.value = true
  try {
    const res = await authedFetch(`${apiBase.value}/console/documents?project=${encodeURIComponent(activeProject.value.id)}&collection=${encodeURIComponent(selectedCollection.value)}&limit=100`)
    if (res.ok) docs.value = (await res.json())?.data ?? []
  } finally {
    docsLoading.value = false
  }
}

watch(selectedCollection, (v) => {
  if (v && !creating.value) {
    docs.value = []
    selectedDocId.value = null
    loadDocs()
  }
})

// ---------------------------------------------------------------------------
// Filtre client (WHERE field == value sur le JSON chargé)
// ---------------------------------------------------------------------------
const filterField = ref('')
const filterValue = ref('')
const filteredDocs = computed(() => {
  const field = filterField.value.trim()
  const value = filterValue.value.trim().replace(/^"|"$/g, '')
  if (!field || !value) return docs.value
  return docs.value.filter((d) => {
    const v = d.data?.[field]
    return v !== undefined && String(v) === value
  })
})

function keyFields(data: any) {
  if (!data || typeof data !== 'object') return ''
  return Object.entries(data)
    .slice(0, 3)
    .map(([k, v]) => `${k}: ${typeof v === 'string' ? `"${v}"` : v}`)
    .join(', ')
}

function formatDate(iso?: string | null) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch {
    return iso.slice(0, 16)
  }
}

// ---------------------------------------------------------------------------
// Inspecteur JSON (Copy / Edit / Save / Delete)
// ---------------------------------------------------------------------------
const selectedDocId = ref<string | null>(null)
const inspectorJson = ref('')
const inspectorCopied = ref(false)
const inspectorError = ref<string | null>(null)

const selectedDoc = computed(() => docs.value.find((d) => d.id === selectedDocId.value) ?? null)
const selectedInfo = computed(() => collections.value.find((c) => c.collection === selectedCollection.value) ?? null)

function inspect(doc: ConsoleDoc) {
  selectedDocId.value = doc.id
  inspectorJson.value = JSON.stringify(doc.data, null, 2)
  inspectorError.value = null
}

async function copyInspector() {
  try {
    await navigator.clipboard.writeText(inspectorJson.value)
    inspectorCopied.value = true
    setTimeout(() => (inspectorCopied.value = false), 1500)
  } catch { /* clipboard indisponible */ }
}

async function saveInspector() {
  if (!selectedDocId.value || !activeProject.value) return
  let parsed: any
  try {
    parsed = JSON.parse(inspectorJson.value)
  } catch {
    inspectorError.value = l('Invalid JSON.', 'JSON invalide.')
    return
  }
  inspectorError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/documents/${encodeURIComponent(selectedDocId.value)}?project=${encodeURIComponent(activeProject.value.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: parsed }),
    })
    if (!res.ok && res.status !== 204) {
      let msg = `HTTP ${res.status}`
      try {
        const b = await res.json()
        msg = b?.message || b?.error || msg
      } catch { /* ignore */ }
      inspectorError.value = msg
      return
    }
    await loadDocs()
  } catch {
    inspectorError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  }
}

async function deleteSelectedDoc() {
  if (!selectedDocId.value || !activeProject.value) return
  inspectorError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/documents/${encodeURIComponent(selectedDocId.value)}?project=${encodeURIComponent(activeProject.value.id)}`, { method: 'DELETE' })
    if (!res.ok && res.status !== 204) {
      inspectorError.value = `HTTP ${res.status}`
      return
    }
    selectedDocId.value = null
    inspectorJson.value = ''
    await Promise.all([loadDocs(), loadData()])
  } catch {
    inspectorError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  }
}

function deleteDoc(doc: ConsoleDoc) {
  selectedDocId.value = doc.id
  inspect(doc)
  deleteSelectedDoc()
}

// ---------------------------------------------------------------------------
// Nouvelle collection / Import JSON
// ---------------------------------------------------------------------------
const showCreateModal = ref(false)
const createMode = ref<'new' | 'import'>('new')
const newCollectionName = ref('')
const newDocJson = ref('{\n  "name": "…"\n}')
const importCollection = ref('')
const importJson = ref('[\n  { "name": "…" }\n]')
const creating = ref(false)
const createError = ref<string | null>(null)
const createSuccess = ref<string | null>(null)

// v-model du modal selon le mode (new / import)
const modalCollectionName = computed({
  get: () => (createMode.value === 'new' ? newCollectionName.value : importCollection.value),
  set: (v: string) => {
    if (createMode.value === 'new') newCollectionName.value = v
    else importCollection.value = v
  },
})
const modalDocsJson = computed({
  get: () => (createMode.value === 'new' ? newDocJson.value : importJson.value),
  set: (v: string) => {
    if (createMode.value === 'new') newDocJson.value = v
    else importJson.value = v
  },
})

function openCreate(mode: 'new' | 'import') {
  if (!isAuthenticated.value) {
    navigateTo('/login')
    return
  }
  if (!isKycVerified.value) {
    kycModalOpen.value = true
    return
  }
  createMode.value = mode
  newCollectionName.value = ''
  importCollection.value = ''
  newDocJson.value = '{\n  "name": "…"\n}'
  importJson.value = '[\n  { "name": "…" }\n]'
  createError.value = null
  createSuccess.value = null
  showCreateModal.value = true
}

async function createDocs() {
  createError.value = null
  if (!activeProject.value) return
  const collection = createMode.value === 'new' ? newCollectionName.value.trim() : importCollection.value.trim()
  if (!collection.length || !/^[a-zA-Z0-9_-]+$/.test(collection)) {
    createError.value = l('Invalid collection name (alphanumeric, _ and - only).', 'Nom de collection invalide (caractères alphanumériques, _ et - uniquement).')
    return
  }
  let docsToCreate: any[]
  try {
    const parsed = JSON.parse(createMode.value === 'new' ? `[${newDocJson.value}]` : importJson.value)
    docsToCreate = Array.isArray(parsed) ? parsed : [parsed]
  } catch {
    createError.value = l('Invalid JSON.', 'JSON invalide.')
    return
  }
  creating.value = true
  try {
    let failures = 0
    for (const data of docsToCreate) {
      const res = await authedFetch(`${apiBase.value}/console/documents?project=${encodeURIComponent(activeProject.value.id)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collection, data }),
      })
      if (!res.ok) failures++
    }
    if (failures) {
      createError.value = l(`${failures} document(s) failed.`, `${failures} document(s) en échec.`)
      return
    }
    createSuccess.value = l(`${docsToCreate.length} document(s) created in "${collection}".`, `${docsToCreate.length} document(s) créés dans « ${collection} ».`)
    showCreateModal.value = false
    await loadData()
    if (selectedCollection.value === collection) await loadDocs()
    setTimeout(() => (createSuccess.value = null), 4000)
  } finally {
    creating.value = false
  }
}

// ---------------------------------------------------------------------------
// Quotas + helpers
// ---------------------------------------------------------------------------
const maxDocs = computed(() => usage.value?.max_documents ?? 10_000)
const docsPercent = computed(() => Math.min((totalDocs.value / maxDocs.value) * 100, 100))
const maxStorage = computed(() => usage.value?.max_storage_bytes ?? 1_073_741_824)
const storageBytes = computed(() => usage.value?.storage_bytes ?? 0)
const fmtBytesUsage = (b: number) => b >= 1_073_741_824 ? `${(b / 1_073_741_824).toFixed(1)} GB` : b >= 1_048_576 ? `${(b / 1_048_576).toFixed(1)} MB` : `${(b / 1024).toFixed(1)} KB`

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------
const cliCommand = computed(() =>
  `corten db query ${selectedCollection.value || '<collection>'} --limit 20 --project ${activeProject.value?.name || 'my-project'}`,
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
  await loadData()
})
watch(() => activeProject.value?.id, () => loadData())
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- 1. Page Header -->
    <section class="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div>
        <div class="flex flex-wrap items-center gap-3">
          <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Database', 'Base de données') }}</h1>
          <span class="rounded border border-steel-accent bg-charcoal-surface px-2 py-0.5 font-label-caps text-label-caps uppercase text-amber-spark">
            {{ (usage?.plan_code ?? 'free').toUpperCase() }} {{ l('PLAN', 'PLAN') }}
          </span>
        </div>
        <p class="mt-1 font-body-md text-body-md text-text-muted">
          {{
            l('Real-time document collections, AES-256 encrypted storage, and live query inspector for',
              'Collections de documents temps réel, stockage chiffré AES-256 et inspecteur de requêtes live pour')
          }}
          <span class="font-code-inline text-code-inline text-text-primary">{{ activeProject?.name || l('your project', 'votre projet') }}</span>.
        </p>
      </div>
      <div class="flex shrink-0 items-center gap-3">
        <button
          v-if="isAuthenticated && activeProject"
          type="button"
          class="flex cursor-pointer items-center gap-1.5 rounded-lg border border-steel-accent bg-charcoal-surface/60 px-3.5 py-2 font-label-md text-label-md font-semibold text-text-primary transition-colors duration-150 hover:border-rust-core hover:bg-charcoal-surface"
          @click="openCreate('import')"
        >
          ⬆ {{ l('Import JSON', 'Importer JSON') }}
        </button>
        <button
          v-if="isAuthenticated && activeProject"
          type="button"
          :disabled="!isKycVerified"
          :title="!isKycVerified ? l('Complete KYC verification to unlock', 'Complétez votre vérification KYC pour débloquer') : ''"
          class="rust-glow-hover flex cursor-pointer items-center gap-1.5 rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors duration-150 hover:bg-rust-light disabled:cursor-not-allowed disabled:opacity-45"
          @click="openCreate('new')"
        >
          {{ !isKycVerified ? '🔒' : '+' }} {{ l('New Collection', 'Nouvelle collection') }}
        </button>
      </div>
    </section>

    <!-- Non connecté -->
    <section
      v-if="!isAuthenticated"
      class="flex flex-col items-start justify-between gap-3 rounded-xl border border-rust-core/60 bg-rust-core/10 p-4 sm:flex-row sm:items-center"
    >
      <p class="font-body-md text-body-md text-text-primary">
        {{ l('Sign in to browse your database collections.', 'Connectez-vous pour parcourir vos collections.') }}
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
      <span class="font-code-inline text-[28px] text-amber-spark">▦</span>
      <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('No project selected', 'Aucun projet sélectionné') }}</h2>
      <p class="max-w-md font-body-md text-body-md text-text-muted">
        {{
          l('Collections are attached to projects. Select a project to browse them.',
            'Les collections sont rattachées aux projets. Sélectionnez un projet pour les parcourir.')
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
      <div v-if="loadError" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
        {{ loadError }}
      </div>
      <div v-if="createSuccess" class="rounded bg-emerald-400/10 px-3 py-2 font-body-sm text-body-sm text-emerald-400">
        ✓ {{ createSuccess }}
      </div>

      <!-- 2. KPI Cards -->
      <section class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" :aria-label="l('Database metrics', 'Métriques Base de données')">
        <div class="flex flex-col justify-between gap-2 rounded-xl border border-steel-accent bg-charcoal-surface p-4">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps text-text-muted">{{ l('Total documents', 'Total documents') }}</span>
            <span class="text-[16px] text-rust-light">▤</span>
          </div>
          <div class="flex items-baseline justify-between gap-2">
            <span class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ totalDocs.toLocaleString() }}</span>
          </div>
        </div>
        <div class="flex flex-col justify-between gap-2 rounded-xl border border-steel-accent bg-charcoal-surface p-4">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps text-text-muted">{{ l('Storage used', 'Stockage utilisé') }}</span>
            <span class="text-[16px] text-rust-light">▤</span>
          </div>
          <div>
            <div class="flex items-baseline justify-between gap-2">
              <span class="font-code-inline font-headline-md text-headline-md text-text-primary">
                {{ fmtBytesUsage(storageBytes) }} <span class="font-normal text-body-md text-text-muted">/ {{ fmtBytesUsage(maxStorage) }}</span>
              </span>
              <span class="font-code-inline font-body-sm text-body-sm text-text-muted">
                {{ maxStorage > 0 ? ((storageBytes / maxStorage) * 100).toFixed(1) : '0.0' }}%
              </span>
            </div>
            <div class="mt-2 h-1.5 w-full overflow-hidden rounded-full border border-steel-accent/50 bg-charcoal-base">
              <div
                class="h-full rounded-full bg-rust-core"
                :style="{ width: `${Math.min(maxStorage > 0 ? (storageBytes / maxStorage) * 100 : 0, 100)}%` }"
              />
            </div>
          </div>
        </div>
        <div class="flex flex-col justify-between gap-2 rounded-xl border border-steel-accent bg-charcoal-surface p-4">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps text-text-muted">{{ l('Rules configured', 'Règles configurées') }}</span>
            <span class="text-[16px] text-amber-spark">🛡</span>
          </div>
          <div class="flex items-baseline justify-between gap-2">
            <span class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ collections.filter((c) => c.hasRule).length }}</span>
          </div>
          <span class="font-body-sm text-body-sm text-text-muted">{{ l('deny by default otherwise', 'sinon refus par défaut') }}</span>
        </div>
        <div class="flex flex-col justify-between gap-2 rounded-xl border border-steel-accent bg-charcoal-surface p-4">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps text-text-muted">{{ l('Active collections', 'Collections actives') }}</span>
            <span class="text-[16px] text-rust-light">▦</span>
          </div>
          <div class="flex items-baseline justify-between gap-2">
            <span class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ collections.length }}</span>
            <span class="flex items-center gap-1 font-body-sm text-body-sm text-text-muted">
              🔒 {{ encryptedCount }} AES-256 {{ l('encrypted', 'chiffrées') }}
            </span>
          </div>
        </div>
      </section>

      <!-- 3. Explorateur deux volets -->
      <section class="flex min-h-[540px] flex-col overflow-hidden rounded-xl border border-steel-accent bg-surface-container-low lg:flex-row">
        <!-- Volet gauche : collections -->
        <div class="flex shrink-0 flex-col border-b border-steel-accent bg-charcoal-base/60 lg:w-[260px] lg:border-b-0 lg:border-r">
          <div class="flex items-center justify-between border-b border-steel-accent px-3.5 py-3">
            <span class="font-label-md font-semibold text-label-md text-text-primary">
              {{ l('Collections', 'Collections') }} ({{ collections.length }})
            </span>
            <button
              type="button"
              class="cursor-pointer text-text-muted transition-colors hover:text-text-primary"
              :title="l('Refresh collections', 'Actualiser les collections')"
              @click="loadData"
            >
              ⟳
            </button>
          </div>
          <div class="border-b border-steel-accent p-2.5">
            <input
              v-model="collectionFilter"
              type="text"
              :placeholder="l('Filter collections...', 'Filtrer les collections...')"
              class="w-full rounded-lg border border-steel-accent bg-surface-dim px-2.5 py-1.5 font-body-sm text-body-sm text-text-primary placeholder:text-text-muted focus:border-rust-core focus:outline-none"
            >
          </div>
          <ul class="flex flex-1 flex-col gap-1 overflow-y-auto p-2">
            <li v-for="c in filteredCollectionRows" :key="c.collection">
              <button
                type="button"
                class="w-full rounded-lg border p-2.5 text-left transition-colors duration-150"
                :class="selectedCollection === c.collection
                  ? 'border-rust-core bg-charcoal-surface'
                  : 'border-transparent hover:bg-charcoal-surface/50'"
                @click="selectedCollection = c.collection"
              >
                <div class="flex items-center justify-between gap-2">
                  <div class="flex min-w-0 items-center gap-2">
                    <span class="font-code-inline text-[13px] text-rust-light">▦</span>
                    <span
                      class="truncate font-code-inline font-body-md text-body-md"
                      :class="selectedCollection === c.collection ? 'font-semibold text-text-primary' : 'text-text-muted'"
                    >{{ c.collection }}</span>
                    <span v-if="c.encrypted" class="text-[12px] text-amber-spark" :title="l('AES-256 Encrypted', 'Chiffré AES-256')">🔒</span>
                  </div>
                  <span class="font-code-inline font-body-sm text-body-sm text-text-muted">{{ c.documents.toLocaleString() }}</span>
                </div>
              </button>
            </li>
            <li v-if="!filteredCollectionRows.length" class="p-2 text-center font-body-sm text-body-sm text-text-muted">
              {{ l('No collection.', 'Aucune collection.') }}
            </li>
          </ul>
        </div>

        <!-- Volet droit : filtre + table + inspecteur -->
        <div class="flex min-w-0 flex-1 flex-col">
          <!-- Barre de filtre -->
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-steel-accent bg-surface-container-low p-3">
            <div class="flex flex-wrap items-center gap-2">
              <div class="flex items-center overflow-hidden rounded-lg border border-steel-accent bg-surface-dim">
                <span class="border-r border-steel-accent bg-charcoal-base px-2.5 py-1.5 font-label-caps text-label-caps text-text-muted">WHERE</span>
                <input
                  v-model="filterField"
                  :aria-label="l('Filter field', 'Champ du filtre')"
                  :placeholder="l('field', 'champ')"
                  class="w-24 bg-transparent px-2.5 py-1.5 font-code-inline font-body-sm text-body-sm text-text-primary focus:outline-none"
                >
                <span class="border-x border-steel-accent bg-charcoal-base px-2 py-1.5 font-code-inline font-body-sm text-body-sm text-rust-light">==</span>
                <input
                  v-model="filterValue"
                  :aria-label="l('Filter value', 'Valeur du filtre')"
                  :placeholder="'&quot;value&quot;'"
                  class="w-28 bg-transparent px-2.5 py-1.5 font-code-inline font-body-sm text-body-sm text-amber-spark focus:outline-none"
                >
              </div>
              <button
                type="button"
                class="rounded-lg border border-steel-accent bg-charcoal-surface px-3 py-1.5 font-label-md text-label-md text-text-primary transition-colors duration-150 hover:border-rust-core"
                @click="loadDocs"
              >
                {{ l('Apply Filter', 'Appliquer le filtre') }}
              </button>
            </div>
            <button
              type="button"
              :disabled="!isKycVerified"
              :title="!isKycVerified ? l('Complete KYC verification to unlock', 'Complétez votre vérification KYC pour débloquer') : ''"
              class="flex cursor-pointer items-center gap-1.5 rounded-lg bg-rust-core px-3 py-1.5 font-label-md text-label-md font-semibold text-on-primary-container transition-colors duration-150 hover:bg-rust-light disabled:cursor-not-allowed disabled:opacity-45"
              @click="openCreate('new')"
            >
              {{ !isKycVerified ? '🔒' : '+' }} {{ l('Add Document', 'Ajouter un document') }}
            </button>
          </div>

          <!-- Split : table + inspecteur -->
          <div class="grid min-h-0 flex-1 grid-cols-1 xl:grid-cols-12">
            <!-- Table documents -->
            <div class="overflow-x-auto border-b border-steel-accent xl:col-span-7 xl:border-b-0 xl:border-r">
              <table class="w-full border-collapse text-left">
                <thead>
                  <tr class="border-b border-steel-accent bg-charcoal-base">
                    <th class="px-3.5 py-2.5 font-label-caps text-label-caps text-text-muted">Document ID</th>
                    <th class="px-3.5 py-2.5 font-label-caps text-label-caps text-text-muted">{{ l('Key Fields', 'Champs clés') }}</th>
                    <th class="px-3.5 py-2.5 font-label-caps text-label-caps text-text-muted">{{ l('Owner', 'Propriétaire') }}</th>
                    <th class="px-3.5 py-2.5 font-label-caps text-label-caps text-text-muted">{{ l('Updated At', 'Modifié le') }}</th>
                    <th class="px-3.5 py-2.5 text-right font-label-caps text-label-caps text-text-muted">{{ l('Actions', 'Actions') }}</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-steel-accent/50 font-body-sm text-body-sm">
                  <tr
                    v-for="doc in filteredDocs"
                    :key="doc.id"
                    class="cursor-pointer transition-colors duration-150"
                    :class="selectedDocId === doc.id ? 'border-l-2 border-l-rust-core bg-rust-core/10' : 'hover:bg-rust-core/5'"
                    @click="inspect(doc)"
                  >
                    <td class="whitespace-nowrap px-3.5 py-2.5 font-code-inline font-semibold text-rust-light">{{ doc.id.slice(0, 13) }}…</td>
                    <td class="px-3.5 py-2.5 font-code-inline text-text-primary">
                      <span class="text-text-muted">{{ keyFields(doc.data) }}</span>
                    </td>
                    <td class="whitespace-nowrap px-3.5 py-2.5 font-code-inline text-text-muted">{{ doc.owner_id ? doc.owner_id.slice(0, 8) : '—' }}</td>
                    <td class="whitespace-nowrap px-3.5 py-2.5 font-code-inline text-text-muted">{{ formatDate(doc.updated_at) }}</td>
                    <td class="whitespace-nowrap px-3.5 py-2.5 text-right">
                      <button
                        type="button"
                        class="cursor-pointer p-1 text-error transition-colors hover:opacity-80"
                        :title="l('Delete', 'Supprimer')"
                        @click.stop="deleteDoc(doc)"
                      >
                        🗑
                      </button>
                    </td>
                  </tr>
                  <tr v-if="!filteredDocs.length">
                    <td colspan="5" class="px-3.5 py-8 text-center font-body-sm text-body-sm text-text-muted">
                      {{
                        docsLoading
                          ? l('Loading…', 'Chargement…')
                          : l('No documents in this collection yet.', 'Aucun document dans cette collection pour le moment.')
                      }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Inspecteur JSON -->
            <div class="flex flex-col bg-code-surface xl:col-span-5">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-steel-accent bg-charcoal-base px-4 py-2.5">
                <div class="flex items-center gap-2">
                  <span class="font-code-inline font-semibold font-label-md text-label-md text-text-primary">
                    {{ l('Document Inspector', 'Inspecteur du document') }}: {{ selectedDocId ? selectedDocId.slice(0, 13) : '—' }}
                  </span>
                  <span
                    v-if="selectedInfo?.encrypted"
                    class="rounded border border-steel-accent bg-charcoal-surface px-1.5 py-0.5 font-label-caps text-label-caps text-amber-spark"
                  >AES-256-GCM</span>
                </div>
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    class="rounded border border-steel-accent bg-charcoal-surface px-2 py-1 font-body-sm text-body-sm text-text-primary transition-colors duration-150 hover:border-rust-core"
                    @click="copyInspector"
                  >
                    {{ inspectorCopied ? l('Copied ✓', 'Copié ✓') : l('Copy JSON', 'Copier le JSON') }}
                  </button>
                  <button
                    v-if="selectedDoc"
                    type="button"
                    class="rounded border border-steel-accent bg-charcoal-surface px-2 py-1 font-body-sm text-body-sm text-text-primary transition-colors duration-150 hover:border-rust-core"
                    @click="saveInspector"
                  >
                    {{ l('Save', 'Enregistrer') }}
                  </button>
                  <button
                    v-if="selectedDoc"
                    type="button"
                    class="rounded border border-error/50 bg-charcoal-surface px-2 py-1 font-body-sm text-body-sm text-error transition-colors duration-150 hover:border-error"
                    @click="deleteSelectedDoc"
                  >
                    {{ l('Delete', 'Supprimer') }}
                  </button>
                </div>
              </div>
              <div class="flex-1 overflow-auto p-4">
                <textarea
                  v-model="inspectorJson"
                  rows="14"
                  spellcheck="false"
                  class="w-full rounded border border-steel-accent bg-transparent font-code-inline font-body-sm leading-relaxed text-text-primary focus:border-rust-core focus:outline-none"
                  :readonly="!selectedDoc"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 5. CLI quick-query -->
      <section class="flex flex-col items-start justify-between gap-3 rounded-xl border border-steel-accent bg-code-surface p-3.5 sm:flex-row sm:items-center">
        <div class="flex min-w-0 w-full items-center gap-3">
          <span class="shrink-0 rounded border border-steel-accent bg-charcoal-surface px-2 py-0.5 font-label-caps text-label-caps text-rust-light">CLI</span>
          <code class="truncate font-code-inline font-body-sm text-body-sm text-text-primary">{{ cliCommand }}</code>
        </div>
        <button
          type="button"
          class="shrink-0 cursor-pointer rounded-lg border border-steel-accent bg-charcoal-surface px-3 py-1.5 font-label-md text-label-md text-text-primary transition-colors hover:border-rust-core"
          @click="copyCli"
        >
          {{ cliCopied ? l('Copied ✓', 'Copié ✓') : l('Copy', 'Copier') }}
        </button>
      </section>

      <!-- Modal création / import -->
      <Teleport to="body">
        <div
          v-if="showCreateModal"
          class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          @click.self="showCreateModal = false"
        >
          <div class="w-full max-w-lg rounded-xl border border-steel-accent bg-charcoal-surface p-6 shadow-2xl">
            <div class="mb-4 flex items-center justify-between">
              <h3 class="font-headline-sm text-headline-sm text-text-primary">
                {{ createMode === 'new' ? l('New Collection', 'Nouvelle collection') : l('Import JSON Documents', 'Importer des documents JSON') }}
              </h3>
              <button type="button" class="cursor-pointer text-text-muted hover:text-text-primary" @click="showCreateModal = false">✕</button>
            </div>

            <div v-if="createError" class="mb-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
              {{ createError }}
            </div>

            <div class="flex flex-col gap-3">
              <div class="flex flex-col gap-1">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Collection name', 'Nom de la collection') }}</label>
                <input
                  v-model="modalCollectionName"
                  type="text"
                  :placeholder="l('e.g. orders', 'ex. commandes')"
                  class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                >
              </div>
              <div class="flex flex-col gap-1">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">
                  {{ createMode === 'new' ? l('First document (JSON)', 'Premier document (JSON)') : l('Documents (JSON array)', 'Documents (tableau JSON)') }}
                </label>
                <textarea
                  v-model="modalDocsJson"
                  rows="6"
                  spellcheck="false"
                  class="w-full rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                />
              </div>

              <div class="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  class="cursor-pointer rounded-lg border border-steel-accent px-4 py-2 font-label-md text-label-md text-text-muted hover:text-text-primary"
                  @click="showCreateModal = false"
                >
                  {{ l('Cancel', 'Annuler') }}
                </button>
                <button
                  type="button"
                  :disabled="creating"
                  class="cursor-pointer rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container hover:bg-rust-light disabled:opacity-50"
                  @click="createDocs"
                >
                  {{ creating ? l('Creating…', 'Création…') : l('Create', 'Créer') }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </Teleport>
    </template>
  </div>
</template>
