<script setup lang="ts">
definePageMeta({ layout: 'console' })

const { l } = useI18n()
const { apiBase, authedFetch, activeProject, fetchProjects, isAuthenticated, usage, upgradeModalOpen } = useConsole()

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

const collections = ref<CollectionRow[]>([])
const totalDocs = computed(() => collections.value.reduce((acc, c) => acc + c.documents, 0))
const loading = ref(false)
const loadError = ref<string | null>(null)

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
  } catch {
    loadError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    loading.value = false
  }
}

// ---------------------------------------------------------------------------
// Quota documents
// ---------------------------------------------------------------------------
const maxDocs = computed(() => usage.value?.max_documents ?? 10_000)
const docsPercent = computed(() => Math.min((totalDocs.value / maxDocs.value) * 100, 100))
const maxStorage = computed(() => usage.value?.max_storage_bytes ?? 1_073_741_824)
const storageBytes = computed(() => usage.value?.storage_bytes ?? 0)
const fmtBytes = (b: number) => b >= 1_073_741_824 ? `${(b / 1_073_741_824).toFixed(1)} GB` : b >= 1_048_576 ? `${(b / 1_048_576).toFixed(1)} MB` : `${(b / 1024).toFixed(1)} KB`

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------
const cliCommand = computed(() =>
  `corten docs list --collection <name> --project ${activeProject.value?.name || 'my-project'}`,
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
    <section class="flex flex-col gap-1.5">
      <div class="flex flex-wrap items-center gap-3">
        <span class="font-code-inline text-[22px] text-amber-spark">▦</span>
        <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Database', 'Base de données') }}</h1>
        <span
          v-if="activeProject"
          class="rounded border border-steel-accent bg-code-surface px-2 py-0.5 font-code-inline text-[11px] text-text-muted"
        >{{ activeProject.name }}</span>
      </div>
      <p class="max-w-2xl font-body-md text-body-md text-text-muted">
        {{
          l('Schema-less JSONB documents organized in collections — security rules enforced per collection, payloads optionally encrypted.',
            'Documents JSONB sans schéma organisés en collections — règles de sécurité appliquées par collection, payloads chiffrés en option.')
        }}
      </p>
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

      <!-- 2. KPI Cards -->
      <section class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" :aria-label="l('Database metrics', 'Métriques Base de données')">
        <div class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-5">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Collections', 'Collections') }}</span>
            <span class="text-[16px] text-amber-spark">▦</span>
          </div>
          <div class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ collections.length }}</div>
          <span class="font-body-sm text-body-sm text-text-muted">{{ l('from the documents table', 'issues de la table documents') }}</span>
        </div>
        <div class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-5">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Documents', 'Documents') }}</span>
            <span class="text-[16px] text-rust-light">▦</span>
          </div>
          <div class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ totalDocs.toLocaleString() }}</div>
          <div class="h-1.5 w-full overflow-hidden rounded-full bg-charcoal-surface">
            <div
              class="h-full rounded-full transition-all duration-300"
              :class="docsPercent >= 75 ? 'bg-amber-spark' : 'bg-rust-core'"
              :style="{ width: `${Math.max(docsPercent, 1.5)}%` }"
            />
          </div>
          <span class="font-body-sm text-body-sm text-text-muted">/ {{ maxDocs.toLocaleString() }} ({{ docsPercent.toFixed(1) }}%)</span>
        </div>
        <div class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-5">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Storage', 'Stockage') }}</span>
            <span class="text-[16px] text-rust-light">▤</span>
          </div>
          <div class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ fmtBytes(storageBytes) }}</div>
          <span class="font-body-sm text-body-sm text-text-muted">/ {{ fmtBytes(maxStorage) }} — {{ l('encrypted at rest', 'chiffré au repos') }}</span>
        </div>
        <div class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-5">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Encrypted collections', 'Collections chiffrées') }}</span>
            <span class="text-[16px] text-amber-spark">🔒</span>
          </div>
          <div class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ collections.filter((c) => c.encrypted).length }}</div>
          <span class="font-body-sm text-body-sm text-text-muted">AES-256-GCM — {{ l('payload level', 'niveau payload') }}</span>
        </div>
      </section>

      <!-- 3. Collections table -->
      <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
        <div class="mb-4 flex items-center justify-between">
          <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Collections', 'Collections') }}</h2>
          <button
            type="button"
            class="cursor-pointer rounded border border-steel-accent bg-code-surface px-2.5 py-1 font-label-sm text-label-sm text-text-muted hover:text-text-primary"
            @click="loadData"
          >
            ⟳ {{ l('Refresh', 'Actualiser') }}
          </button>
        </div>

        <div v-if="loading" class="rounded bg-code-surface p-4 text-center font-body-sm text-body-sm text-text-muted">
          {{ l('Loading…', 'Chargement…') }}
        </div>
        <template v-else>
          <div class="overflow-x-auto">
            <table class="w-full border-collapse text-left">
              <thead>
                <tr class="border-b border-steel-accent bg-charcoal-base font-label-caps text-label-caps uppercase text-text-muted">
                  <th class="px-4 py-3">{{ l('Collection', 'Collection') }}</th>
                  <th class="px-4 py-3">{{ l('Documents', 'Documents') }}</th>
                  <th class="px-4 py-3">{{ l('Security rule', 'Règle de sécurité') }}</th>
                  <th class="px-4 py-3">{{ l('Encryption', 'Chiffrement') }}</th>
                  <th class="px-4 py-3 text-right">{{ l('Actions', 'Actions') }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-steel-accent/50 font-body-sm text-body-sm">
                <tr v-for="c in collections" :key="c.collection" class="transition-colors hover:bg-rust-core/5">
                  <td class="px-4 py-3">
                    <div class="flex items-center gap-2">
                      <span class="font-code-inline text-[13px] text-amber-spark">▦</span>
                      <code class="font-code-inline font-medium text-body-sm text-text-primary">{{ c.collection }}</code>
                    </div>
                  </td>
                  <td class="px-4 py-3 font-code-inline text-text-primary">{{ c.documents.toLocaleString() }}</td>
                  <td class="px-4 py-3">
                    <span
                      class="rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase"
                      :class="c.hasRule ? 'bg-emerald-400/15 text-emerald-400' : 'bg-charcoal-base text-text-muted'"
                    >{{ c.hasRule ? l('Rules set', 'Règles définies') : l('Default policy', 'Politique par défaut') }}</span>
                  </td>
                  <td class="px-4 py-3">
                    <span
                      class="rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase"
                      :class="c.encrypted ? 'bg-rust-core/15 text-rust-light' : 'bg-charcoal-base text-text-muted'"
                    >{{ c.encrypted ? l('🔒 AES-256-GCM', '🔒 AES-256-GCM') : l('Plain JSONB', 'JSONB en clair') }}</span>
                  </td>
                  <td class="px-4 py-3 text-right">
                    <NuxtLink
                      :to="`/console/rules?project=${activeProject.id}`"
                      class="font-body-sm text-[12px] text-rust-light transition-colors hover:text-amber-spark"
                    >
                      {{ l('Manage rules', 'Gérer les règles') }} →
                    </NuxtLink>
                  </td>
                </tr>
                <tr v-if="!collections.length">
                  <td colspan="5" class="px-4 py-8 text-center font-body-sm text-body-sm text-text-muted">
                    {{
                      l('No collection yet — create a document via POST /v1/docs to open its collection.',
                        'Aucune collection — créez un document via POST /v1/docs pour ouvrir sa collection.')
                    }}
                  </td>
                </tr>
              </tbody>
            </table>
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

      <!-- CTA upgrade discret -->
      <div class="text-right">
        <button
          type="button"
          class="cursor-pointer font-body-sm text-[12px] text-rust-light transition-colors hover:text-amber-spark"
          @click="upgradeModalOpen = true"
        >
          {{ l('Need more documents or storage? Upgrade to Pro', 'Besoin de plus de documents ou de stockage ? Passer en Pro') }}
        </button>
      </div>
    </template>
  </div>
</template>
