<script setup lang="ts">
definePageMeta({ layout: 'console' })

const { l } = useI18n()
const { apiBase, authedFetch, activeProject, fetchProjects, isAuthenticated } = useConsole()

useHead({ title: computed(() => l('Security Rules — Corten Console', 'Règles de sécurité — Console Corten')) })

// ---------------------------------------------------------------------------
// Chargement des collections + règles du projet actif
// ---------------------------------------------------------------------------
interface RuleEntry {
  collection: string
  rule_text: string
  encrypted: boolean
  updated_at: string
}

const rules = ref<RuleEntry[]>([])
const rulesLoading = ref(false)
const rulesError = ref<string | null>(null)

async function loadRules() {
  if (!isAuthenticated.value || !activeProject.value) return
  rulesLoading.value = true
  rulesError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/rules?project=${encodeURIComponent(activeProject.value.id)}`)
    if (res.ok) {
      rules.value = (await res.json())?.data ?? []
    } else {
      rulesError.value = `HTTP ${res.status}`
    }
  } catch {
    rulesError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    rulesLoading.value = false
  }
}

// ---------------------------------------------------------------------------
// Sélection + édition
// ---------------------------------------------------------------------------
const selected = ref<string | null>(null)
const editorText = ref('')
const editorEncrypted = ref(false)
const saving = ref(false)
const saveError = ref<string | null>(null)
const saved = ref(false)
const deleting = ref<string | null>(null)
const newCollectionInput = ref('')

const newCollectionName = computed(() =>
  selected.value === '__new__' ? newCollectionInput.value.trim() : (selected.value ?? ''),
)
const collectionNameValid = computed(() =>
  newCollectionName.value.length > 0 && /^[a-zA-Z0-9_-]+$/.test(newCollectionName.value),
)

function openRule(collection: string) {
  const r = rules.value.find((x) => x.collection === collection)
  if (!r) return
  selected.value = collection
  editorText.value = r.rule_text
  editorEncrypted.value = r.encrypted
  saveError.value = null
  saved.value = false
}

function newRule() {
  selected.value = '__new__'
  editorText.value = 'allow read: true\nallow write: auth != null'
  editorEncrypted.value = false
  newCollectionInput.value = ''
  saveError.value = null
  saved.value = false
}

async function saveRule() {
  saveError.value = null
  saved.value = false
  if (!activeProject.value) return
  if (!collectionNameValid.value) {
    saveError.value = l('Invalid collection name (alphanumeric, _ and - only).',
      'Nom de collection invalide (caractères alphanumériques, _ et - uniquement).')
    return
  }
  if (!editorText.value.trim()) {
    saveError.value = l('Rule text is required.', 'Le texte de la règle est requis.')
    return
  }
  saving.value = true
  try {
    const res = await authedFetch(`${apiBase.value}/console/rules?project=${encodeURIComponent(activeProject.value.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        collection: newCollectionName.value,
        rule_text: editorText.value,
        encrypted: editorEncrypted.value,
      }),
    })
    if (!res.ok) {
      let msg = `HTTP ${res.status}`
      try {
        const b = await res.json()
        msg = b?.message || b?.error || msg
      } catch { /* ignore */ }
      saveError.value = msg
      return
    }
    saved.value = true
    await loadRules()
    selected.value = newCollectionName.value
    setTimeout(() => (saved.value = false), 3000)
  } catch {
    saveError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    saving.value = false
  }
}

async function deleteRule(collection: string) {
  if (!activeProject.value) return
  deleting.value = collection
  try {
    const res = await authedFetch(`${apiBase.value}/console/rules?project=${encodeURIComponent(activeProject.value.id)}&collection=${encodeURIComponent(collection)}`, { method: 'DELETE' })
    if (!res.ok && res.status !== 204) {
      rulesError.value = `HTTP ${res.status}`
    }
    if (selected.value === collection) {
      selected.value = null
      editorText.value = ''
    }
    await loadRules()
  } finally {
    deleting.value = null
  }
}

// ---------------------------------------------------------------------------
// Conditions V1 supportées (aide syntaxe, cliquables pour insertion)
// ---------------------------------------------------------------------------
const syntaxHelp = [
  { op: 'allow read:', cond: 'true' },
  { op: 'allow write:', cond: 'false' },
  { op: 'allow read:', cond: 'auth != null' },
  { op: 'allow write:', cond: 'owner == auth.uid' },
]

// ---------------------------------------------------------------------------
// CLI quick-check
// ---------------------------------------------------------------------------
const cliCommand = computed(() =>
  `corten rules list --project ${activeProject.value?.name || 'my-project'}`,
)
const copied = ref(false)
async function copyCli() {
  try {
    await navigator.clipboard.writeText(cliCommand.value)
    copied.value = true
    setTimeout(() => (copied.value = false), 1500)
  } catch { /* clipboard indisponible */ }
}

let loadedOnce = false
onMounted(async () => {
  if (!loadedOnce) {
    loadedOnce = true
    await fetchProjects()
  }
  await loadRules()
})
watch(() => activeProject.value?.id, () => {
  selected.value = null
  loadRules()
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- Page Header -->
    <section class="flex flex-col gap-1.5">
      <div class="flex flex-wrap items-center gap-3">
        <span class="font-code-inline text-[22px] text-amber-spark">🛡</span>
        <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Security Rules', 'Règles de sécurité') }}</h1>
        <span
          v-if="activeProject"
          class="rounded border border-steel-accent bg-code-surface px-2 py-0.5 font-code-inline text-[11px] text-text-muted"
        >{{ activeProject.name }}</span>
      </div>
      <p class="max-w-2xl font-body-md text-body-md text-text-muted">
        {{
          l('Control who can read and write each collection — rules are enforced on every document operation, in every edition.',
            'Contrôlez qui peut lire et écrire chaque collection — les règles sont appliquées à chaque opération document, dans toutes les éditions.')
        }}
      </p>
    </section>

    <!-- Non connecté -->
    <section
      v-if="!isAuthenticated"
      class="flex flex-col items-start justify-between gap-3 rounded-xl border border-rust-core/60 bg-rust-core/10 p-4 sm:flex-row sm:items-center"
    >
      <p class="font-body-md text-body-md text-text-primary">
        {{ l('Sign in to manage your security rules.', 'Connectez-vous pour gérer vos règles de sécurité.') }}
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
      <span class="font-code-inline text-[28px] text-amber-spark">🛡</span>
      <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('No project selected', 'Aucun projet sélectionné') }}</h2>
      <p class="max-w-md font-body-md text-body-md text-text-muted">
        {{
          l('Security rules are defined per collection, per project. Select a project to manage its rules.',
            'Les règles de sécurité sont définies par collection, par projet. Sélectionnez un projet pour gérer ses règles.')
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
      <div v-if="rulesError" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
        {{ rulesError }}
      </div>

      <!-- Grille : liste à gauche, éditeur à droite -->
      <div class="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <!-- Liste des collections -->
        <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md lg:col-span-5">
          <div class="mb-4 flex items-center justify-between">
            <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Collections', 'Collections') }}</h2>
            <span
              v-if="rules.length"
              class="rounded bg-charcoal-base px-1.5 py-0.5 font-code-inline text-[10px] text-amber-spark"
            >{{ rules.length }}</span>
          </div>

          <div v-if="rulesLoading" class="rounded bg-code-surface p-3 text-center font-body-sm text-body-sm text-text-muted">
            {{ l('Loading…', 'Chargement…') }}
          </div>
          <template v-else>
            <div class="flex flex-col gap-2">
              <div
                v-for="r in rules"
                :key="r.collection"
                class="flex items-center justify-between rounded-lg border p-2.5 transition-colors"
                :class="selected === r.collection ? 'border-rust-core bg-rust-core/10' : 'border-steel-accent/60 bg-code-surface hover:border-rust-core/50'"
              >
                <button
                  type="button"
                  class="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                  @click="openRule(r.collection)"
                >
                  <span class="font-code-inline text-[14px] text-amber-spark">▦</span>
                  <code class="truncate font-code-inline text-body-sm text-text-primary">{{ r.collection }}</code>
                  <span
                    v-if="r.encrypted"
                    class="shrink-0 rounded bg-rust-core/15 px-1.5 py-0.5 font-label-caps text-[10px] uppercase text-rust-light"
                  >🔒</span>
                </button>
                <button
                  type="button"
                  :disabled="deleting === r.collection"
                  class="shrink-0 cursor-pointer font-body-sm text-[12px] text-text-muted transition-colors hover:text-error disabled:opacity-40"
                  @click="deleteRule(r.collection)"
                >
                  {{ deleting === r.collection ? '…' : l('Delete', 'Supprimer') }}
                </button>
              </div>
              <div v-if="!rules.length" class="rounded bg-code-surface p-3 text-center font-body-sm text-body-sm text-text-muted">
                {{ l('No collection with rules yet — add one below.', 'Aucune collection avec règles — ajoutez-en une ci-dessous.') }}
              </div>
            </div>

            <button
              type="button"
              class="mt-3 w-full cursor-pointer rounded-lg border border-dashed border-steel-accent bg-code-surface px-3 py-2 font-label-md text-label-md text-text-muted transition-colors hover:border-rust-core hover:text-text-primary"
              :class="selected === '__new__' ? 'border-rust-core text-text-primary' : ''"
              @click="newRule"
            >
              + {{ l('Add a collection rule', 'Ajouter une règle de collection') }}
            </button>
          </template>
        </section>

        <!-- Éditeur -->
        <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md lg:col-span-7">
          <template v-if="selected">
            <div class="mb-4 flex flex-wrap items-end gap-3">
              <div v-if="selected === '__new__'" class="flex flex-col gap-1">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Collection Name', 'Nom de la collection') }}</label>
                <input
                  v-model="newCollectionInput"
                  type="text"
                  :placeholder="l('e.g. posts', 'ex. articles')"
                  class="w-48 rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-code-inline text-text-primary focus:border-rust-core focus:outline-none"
                >
              </div>
              <div v-else class="flex flex-col gap-1">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Collection', 'Collection') }}</label>
                <code class="font-code-inline text-body-md text-text-primary">{{ selected }}</code>
              </div>
              <label class="ml-auto flex cursor-pointer items-center gap-2 font-body-sm text-body-sm text-text-muted">
                <input v-model="editorEncrypted" type="checkbox" class="h-4 w-4 accent-[#C0512F]">
                🔒 {{ l('Encrypted collection', 'Collection chiffrée') }}
              </label>
            </div>

            <div v-if="saveError" class="mb-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
              {{ saveError }}
            </div>
            <div v-if="saved" class="mb-3 rounded bg-emerald-400/10 px-3 py-2 font-body-sm text-body-sm text-emerald-400">
              ✓ {{ l('Rules saved', 'Règles enregistrées') }}
            </div>

            <div class="mb-2 flex items-center justify-between">
              <span class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Rule text', 'Texte de la règle') }}</span>
              <span class="font-code-inline text-[10px] text-text-muted">rules.language v1</span>
            </div>
            <textarea
              v-model="editorText"
              rows="8"
              spellcheck="false"
              class="w-full rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-code-inline text-text-primary focus:border-rust-core focus:outline-none"
            />

            <div class="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div class="flex flex-wrap items-center gap-1.5">
                <code
                  v-for="h in syntaxHelp"
                  :key="h.cond"
                  class="cursor-pointer rounded bg-charcoal-base px-2 py-1 font-code-inline text-[11px] text-text-muted transition-colors hover:text-text-primary"
                  :title="l('Click to insert', 'Cliquer pour insérer')"
                  @click="editorText += (editorText ? '\n' : '') + h.op + ' ' + h.cond"
                >{{ h.op }} {{ h.cond }}</code>
              </div>
              <button
                type="button"
                :disabled="saving"
                class="shrink-0 cursor-pointer rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light disabled:opacity-50"
                @click="saveRule"
              >
                {{ saving ? l('Saving…', 'Enregistrement…') : l('Save Rules', 'Enregistrer les règles') }}
              </button>
            </div>
            <p class="mt-2 font-body-sm text-[11px] text-text-muted">
              {{
                l('One operation per line: allow read / allow write (or allow for both). Invalid rules are rejected at save time — deny by default.',
                  'Une opération par ligne : allow read / allow write (ou allow pour les deux). Les règles invalides sont rejetées à l’enregistrement — refus par défaut.')
              }}
            </p>
          </template>
          <div v-else class="flex flex-col items-center gap-3 py-10 text-center">
            <span class="font-code-inline text-[24px] text-text-muted">🛡</span>
            <p class="font-body-md text-body-md text-text-muted">
              {{ l('Select a collection on the left, or add a new rule.', 'Sélectionnez une collection à gauche, ou ajoutez une nouvelle règle.') }}
            </p>
          </div>
        </section>
      </div>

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
