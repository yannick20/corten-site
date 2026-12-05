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

// Collections RÉELLES du projet — source : table documents (DISTINCT).
// Une collection existe dès qu'un document est créé, avec ou sans règle.
interface DocCollection {
  collection: string
  documents: number
}

const docCollections = ref<DocCollection[]>([])

async function loadDocCollections() {
  if (!isAuthenticated.value || !activeProject.value) return
  try {
    const res = await authedFetch(`${apiBase.value}/console/collections?project=${encodeURIComponent(activeProject.value.id)}`)
    docCollections.value = res.ok ? ((await res.json())?.data ?? []) : []
  } catch { /* keep previous */ }
}

async function loadRules() {
  if (!isAuthenticated.value || !activeProject.value) return
  rulesLoading.value = true
  rulesError.value = null
  try {
    const [res] = await Promise.all([
      authedFetch(`${apiBase.value}/console/rules?project=${encodeURIComponent(activeProject.value.id)}`),
      loadDocCollections(),
    ])
    if (res.ok) {
      rules.value = (await res.json())?.data ?? []
      // garde la collection sélectionnée si elle existe encore (documents),
      // sinon sélectionne la première collection réelle
      const stillExists = docCollections.value.some((c) => c.collection === selected.value)
      if (!stillExists) {
        selected.value = docCollections.value[0]?.collection ?? null
        loadSelected()
      }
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
// Onglets de collections + édition
// ---------------------------------------------------------------------------
const selected = ref<string | null>(null)
const editorText = ref('')
const editorEncrypted = ref(false)
const saving = ref(false)
const saveError = ref<string | null>(null)
const saved = ref(false)
const deleting = ref<string | null>(null)
const newCollectionInput = ref('')
const creating = ref(false)

const newCollectionName = computed(() =>
  creating.value ? newCollectionInput.value.trim() : (selected.value ?? ''),
)
const collectionNameValid = computed(() =>
  newCollectionName.value.length > 0 && /^[a-zA-Z0-9_-]+$/.test(newCollectionName.value),
)

const lineNumbers = computed(() =>
  editorText.value.split('\n').map((_, i) => i + 1),
)

function selectCollection(collection: string) {
  creating.value = false
  editing.value = false
  selected.value = collection
  loadSelected()
  saveError.value = null
  saved.value = false
}

function loadSelected() {
  const r = rules.value.find((x) => x.collection === selected.value)
  if (r) {
    // règles existantes
    editorText.value = r.rule_text
    editorEncrypted.value = r.encrypted
  } else {
    // collection de documents sans règle : politique par défaut backend
    editorText.value = 'allow read: auth != null\nallow write: owner == auth.uid'
    editorEncrypted.value = false
  }
}

function startCreate() {
  creating.value = true
  editing.value = true
  selected.value = null
  // pré-sélectionner la première collection réelle (documents)
  newCollectionInput.value = docCollections.value[0]?.collection ?? ''
  editorText.value = 'allow read: true\nallow write: auth != null'
  editorEncrypted.value = false
  saveError.value = null
  saved.value = false
}

// ---------------------------------------------------------------------------
// Validation syntaxe locale (miroir du parseur V1 backend)
// ---------------------------------------------------------------------------
const CONDS = ['true', 'false', 'auth != null', 'owner == auth.uid']

interface SyntaxIssue { line: number | null, message: string }

function validateSyntax(text: string): SyntaxIssue[] {
  const issues: SyntaxIssue[] = []
  let hasOp = false
  text.split('\n').forEach((raw, i) => {
    const line = raw.trim()
    if (!line || line.startsWith('#') || line.startsWith('//')) return
    hasOp = true
    const sep = line.indexOf(':')
    if (sep === -1) {
      issues.push({ line: i + 1, message: l('expected `allow <op>: <condition>`', '`allow <op>: <condition>` attendu') })
      return
    }
    const op = line.slice(0, sep).trim()
    const cond = line.slice(sep + 1).trim()
    if (!['allow read', 'allow write', 'allow'].includes(op)) {
      issues.push({ line: i + 1, message: l('invalid operation — expected allow read / allow write / allow', 'opération invalide — attendu allow read / allow write / allow') })
    }
    const norm = cond.replace(/\s+/g, ' ')
    if (!CONDS.includes(norm)) {
      issues.push({ line: i + 1, message: l(`invalid condition — V1 supports: ${CONDS.join(', ')}`, `condition invalide — V1 supporte : ${CONDS.join(', ')}`) })
    }
  })
  if (!hasOp) issues.push({ line: null, message: l('no operation found — everything would be denied (deny by default)', 'aucune opération trouvée — tout serait refusé (refus par défaut)') })
  return issues
}

const syntaxIssues = computed(() => validateSyntax(editorText.value))
const syntaxValid = computed(() => syntaxIssues.value.length === 0)

const validatedFlash = ref(false)
function validateSyntaxNow() {
  validatedFlash.value = true
  setTimeout(() => (validatedFlash.value = false), 1500)
}

async function saveRules() {
  saveError.value = null
  saved.value = false
  if (!activeProject.value || !editing.value) return
  if (!collectionNameValid.value) {
    saveError.value = l('Invalid collection name (alphanumeric, _ and - only).',
      'Nom de collection invalide (caractères alphanumériques, _ et - uniquement).')
    return
  }
  if (!syntaxValid.value) {
    saveError.value = syntaxIssues.value[0]?.message ?? l('Invalid syntax.', 'Syntaxe invalide.')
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
    creating.value = false
    selected.value = newCollectionName.value
    await loadRules()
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
      selected.value = rules.value.find((r) => r.collection !== collection)?.collection ?? null
      loadSelected()
    }
    await loadRules()
  } finally {
    deleting.value = null
  }
}

// ---------------------------------------------------------------------------
// Simulateur de règles — évalue les conditions V1 localement (bac à sable)
// ---------------------------------------------------------------------------
const simOp = ref<'read' | 'write'>('read')
const simAuth = ref(true)
const simUid = ref('usr_4821')
const simResult = ref<{ verdict: string, allowed: boolean, trace: { ok: boolean, text: string }[] } | null>(null)

function runSimulation() {
  const r = rules.value.find((x) => x.collection === selected.value)
  if (!r || creating.value) {
    simResult.value = { verdict: 'NO RULES', allowed: false, trace: [{ ok: false, text: l('no rule for this collection', 'aucune règle pour cette collection') }] }
    return
  }
  const trace: { ok: boolean, text: string }[] = []
  let allowed = false
  for (const raw of r.rule_text.split('\n')) {
    const line = raw.trim()
    if (!line || line.startsWith('#') || line.startsWith('//')) continue
    const sep = line.indexOf(':')
    if (sep === -1) continue
    const op = line.slice(0, sep).trim()
    const cond = line.slice(sep + 1).trim().replace(/\s+/g, ' ')
    const opMatch = op === 'allow' || op === `allow ${simOp.value}`
    if (!opMatch) continue
    let val: boolean
    let note = ''
    if (cond === 'true') {
      val = true
    } else if (cond === 'false') {
      val = false
      note = l('(always false)', '(toujours faux)')
    } else if (cond === 'auth != null') {
      val = simAuth.value
      note = simAuth.value ? '' : l('(not authenticated)', '(non authentifié)')
    } else {
      // owner == auth.uid — dépend du document simulé
      val = simAuth.value
      note = simAuth.value ? l('(assumes simulated uid owns the document)', '(suppose que l’uid simulé possède le document)') : l('(not authenticated)', '(non authentifié)')
    }
    trace.push({ ok: val, text: `${line} → ${val ? 'true' : 'false'} ${note}`.trim() })
    if (val) {
      allowed = true
      break
    }
  }
  simResult.value = {
    verdict: allowed ? 'ALLOW' : 'DENY',
    allowed,
    trace,
  }
}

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

// En mode création : changer la collection sélectionnée charge ses règles
watch(newCollectionInput, (val) => {
  if (creating.value && val) {
    const r = rules.value.find((x) => x.collection === val)
    if (r) {
      editorText.value = r.rule_text
      editorEncrypted.value = r.encrypted
    }
  }
})

// Une règle n'est PAS obligatoire : sans règle, la politique par défaut
// du backend s'applique automatiquement (lecture authentifiée, écriture
// propriétaire). `editing` n'active l'éditeur qu'à la demande.
const editing = ref(false)

const selectedHasRule = computed(() =>
  rules.value.some((r) => r.collection === selected.value),
)

function enableEditing() {
  editing.value = true
  if (!editorText.value.trim()) {
    editorText.value = 'allow read: auth != null\nallow write: owner == auth.uid'
  }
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
  creating.value = false
  loadRules()
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- 1. Page Header + actions -->
    <section class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div class="flex flex-col gap-1">
        <div class="flex flex-wrap items-center gap-3">
          <span class="font-code-inline text-[22px] text-amber-spark">🛡</span>
          <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Security Rules', 'Règles de sécurité') }}</h1>
        </div>
        <p class="font-body-md text-body-md text-text-muted">
          {{
            l('Configure declarative access policies for', 'Configurez des politiques d’accès déclaratives pour')
          }}
          <span class="font-code-inline text-code-inline text-text-primary">{{ activeProject?.name || l('your project', 'votre projet') }}</span>.
        </p>
      </div>
      <div class="flex shrink-0 items-center gap-3">
        <button
          type="button"
          class="flex cursor-pointer items-center gap-2 rounded-lg border border-steel-accent bg-charcoal-surface/60 px-4 py-2 font-label-md text-label-md font-medium text-text-primary transition-colors duration-150 hover:border-rust-core hover:bg-charcoal-surface"
          @click="validateSyntaxNow"
        >
          <span class="font-code-inline text-[14px]" :class="validatedFlash ? 'text-emerald-400' : 'text-text-muted'">✓</span>
          {{ l('Validate Syntax', 'Valider la syntaxe') }}
        </button>
        <button
          type="button"
          :disabled="saving || !syntaxValid"
          class="flex cursor-pointer items-center gap-2 rounded-lg border border-rust-light/30 bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors duration-150 hover:bg-rust-light disabled:cursor-not-allowed disabled:opacity-50"
          :title="!syntaxValid ? l('Fix syntax issues before saving', 'Corrigez les problèmes de syntaxe avant d’enregistrer') : ''"
          @click="saveRules"
        >
          🚀 {{ saving ? l('Saving…', 'Enregistrement…') : l('Deploy Rules', 'Déployer les règles') }}
        </button>
      </div>
    </section>

    <!-- 2. Bandeau de statut -->
    <section class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-steel-accent bg-charcoal-surface px-4 py-2.5">
      <div class="flex flex-wrap items-center gap-3">
        <div class="flex items-center gap-2 rounded-full border border-steel-accent bg-surface-dim px-2.5 py-0.5">
          <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-spark" />
          <span class="font-label-caps text-label-caps uppercase text-amber-spark">
            {{ l('Rules Engine v1 Active', 'Moteur de règles v1 actif') }}
          </span>
        </div>
        <span class="font-body-sm font-code-inline text-body-sm text-text-muted">
          {{ l('enforced on every document operation', 'appliqué à chaque opération document') }}
        </span>
        <span class="text-steel-accent">•</span>
        <span class="font-body-sm text-body-sm text-text-muted">
          {{ docCollections.length }} {{ l('collections from documents', 'collections issues des documents') }}
        </span>
      </div>
      <div class="flex items-center gap-2">
        <span class="rounded border border-steel-accent bg-surface-dim px-2.5 py-0.5 font-label-caps text-label-caps uppercase text-text-primary">
          {{ l('Strict Mode', 'Mode strict') }}
        </span>
      </div>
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

      <!-- 3. Espace de travail 60/40 -->
      <div class="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <!-- Éditeur déclaratif (gauche) -->
        <section class="flex flex-col overflow-hidden rounded-xl border border-steel-accent bg-charcoal-surface xl:col-span-7">
          <!-- Onglets de collections -->
          <div class="flex items-center justify-between border-b border-steel-accent bg-charcoal-base px-4 pt-3">
            <div class="flex items-center gap-1 overflow-x-auto">
              <button
                v-for="c in docCollections"
                :key="c.collection"
                type="button"
                class="whitespace-nowrap border-b-2 px-3 py-2 font-label-md text-label-md transition-colors"
                :class="selected === c.collection && !creating
                  ? 'border-rust-core font-semibold text-rust-light'
                  : 'border-transparent text-text-muted hover:text-text-primary'"
                @click="selectCollection(c.collection)"
              >{{ c.collection }}
                <span
                  v-if="!rules.some((r) => r.collection === c.collection)"
                  class="ml-1 rounded bg-charcoal-base px-1 py-0.5 font-code-inline text-[9px] text-text-muted"
                >{{ l('no rule', 'sans règle') }}</span>
              </button>
              <button
                type="button"
                class="whitespace-nowrap border-b-2 px-3 py-2 font-label-md text-label-md transition-colors"
                :class="creating
                  ? 'border-rust-core font-semibold text-rust-light'
                  : 'border-transparent text-text-muted hover:text-text-primary'"
                @click="startCreate"
              >+ {{ l('New', 'Nouvelle') }}</button>
            </div>
            <div class="hidden items-center gap-2 pb-2 sm:flex">
              <span class="h-2 w-2 rounded-full" :class="syntaxValid ? 'bg-amber-spark' : 'bg-error'" />
              <span class="font-code-inline font-body-sm text-body-sm text-text-muted">rules.corten</span>
            </div>
          </div>

          <!-- Mode création : sélectionner une collection existante dans la liste -->
          <div v-if="creating" class="flex items-center gap-3 border-b border-steel-accent bg-code-surface px-4 py-2.5">
            <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Select existing collection', 'Sélectionner une collection existante') }}</label>
            <select
              v-if="docCollections.length"
              v-model="newCollectionInput"
              class="w-56 rounded border border-steel-accent bg-surface-dim px-2.5 py-1.5 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
            >
              <option
                v-for="c in docCollections"
                :key="c.collection"
                :value="c.collection"
              >{{ c.collection }} ({{ c.documents }} {{ l('docs', 'docs') }})</option>
            </select>
            <label class="ml-auto flex cursor-pointer items-center gap-2 font-body-sm text-body-sm text-text-muted">
              <input v-model="editorEncrypted" type="checkbox" class="h-4 w-4 accent-[#C0512F]">
              🔒 {{ l('Encrypted', 'Chiffrée') }}
            </label>
          </div>
          <label v-if="!creating" class="flex cursor-pointer items-center gap-2 border-b border-steel-accent bg-code-surface px-4 py-2 font-body-sm text-body-sm" :class="editing ? 'text-text-muted' : 'text-text-muted/70'">
            <input
              v-model="editorEncrypted"
              type="checkbox"
              :disabled="!editing"
              class="h-4 w-4 accent-[#C0512F]"
            >
            🔒 {{ l('Encrypted collection', 'Collection chiffrée') }}
          </label>

          <!-- Éditeur avec numéros de ligne (lecture seule si pas d'édition) -->
          <div class="flex bg-code-surface p-4 leading-relaxed">
            <div class="select-none border-r border-steel-accent/40 pr-2 text-right font-code-inline font-body-sm text-body-sm text-text-muted/50">
              <span v-for="n in lineNumbers" :key="n" class="block">{{ n }}</span>
            </div>
            <textarea
              v-model="editorText"
              rows="10"
              spellcheck="false"
              :readonly="!editing"
              class="flex-1 resize-y bg-transparent pl-4 font-code-inline font-body-sm text-text-primary focus:outline-none"
              :class="editing ? 'text-text-primary' : 'text-text-muted/70'"
            />
          </div>

          <!-- Sans règle : la politique par défaut suffit, créer une règle est OPTIONNEL -->
          <div
            v-if="!creating && !selectedHasRule && !editing"
            class="flex flex-col items-start gap-2 border-t border-steel-accent bg-code-surface px-4 py-3"
          >
            <p class="font-body-sm text-body-sm text-text-muted">
              🔓 {{ l('No rule created — the default policy applies automatically:', 'Aucune règle créée — la politique par défaut s’applique automatiquement :') }}
              <code class="font-code-inline text-text-primary">allow read: auth != null · allow write: owner == auth.uid</code>
            </p>
            <button
              type="button"
              class="cursor-pointer rounded-lg border border-dashed border-steel-accent px-3 py-1.5 font-label-md text-label-md text-text-muted transition-colors hover:border-rust-core hover:text-text-primary"
              @click="enableEditing"
            >
              + {{ l('Create a rule (optional)', 'Créer une règle (facultatif)') }}
            </button>
          </div>

          <!-- Erreur backend / succès -->
          <div v-if="saveError" class="border-t border-steel-accent bg-code-surface px-4 py-2.5 font-code-inline font-body-sm text-body-sm text-error">
            ✗ {{ saveError }}
          </div>
          <div v-if="saved" class="border-t border-steel-accent bg-code-surface px-4 py-2.5 font-code-inline font-body-sm text-body-sm text-emerald-400">
            ✓ {{ l('Rules saved', 'Règles enregistrées') }}
          </div>

          <!-- Pied de l'éditeur -->
          <div class="flex items-center justify-between border-t border-steel-accent bg-charcoal-base px-4 py-2 font-body-sm text-body-sm text-text-muted">
            <span>UTF-8 • LF • {{ l('Corten Rules DSL v1', 'DSL de règles Corten v1') }}</span>
            <span
              class="flex items-center gap-1.5 font-code-inline text-body-sm"
              :class="syntaxValid ? 'text-amber-spark' : 'text-error'"
            >
              {{ syntaxValid ? '✓' : '✗' }}
              {{ syntaxValid ? l('Syntax Validated', 'Syntaxe validée') : `${syntaxIssues.length} ${l('issue(s)', 'problème(s)')}` }}
            </span>
          </div>

          <!-- Enregistrer (uniquement en édition) -->
          <div v-if="editing" class="flex items-center justify-end border-t border-steel-accent bg-code-surface px-4 py-2.5">
            <button
              type="button"
              :disabled="saving || !syntaxValid"
              class="cursor-pointer rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light disabled:cursor-not-allowed disabled:opacity-50"
              :title="!syntaxValid ? l('Fix syntax issues before saving', 'Corrigez les problèmes de syntaxe avant d’enregistrer') : ''"
              @click="saveRules"
            >
              {{ saving ? l('Saving…', 'Enregistrement…') : l('Save Rules', 'Enregistrer les règles') }}
            </button>
          </div>

          <!-- Erreurs de syntaxe -->
          <div v-if="syntaxIssues.length" class="flex flex-col gap-1 border-t border-steel-accent bg-code-surface px-4 py-2.5 font-code-inline font-body-sm text-body-sm">
            <div v-for="(issue, i) in syntaxIssues" :key="i" class="flex items-center gap-2 text-error">
              <span>✗</span>
              <span>{{ issue.line ? `${l('Line', 'Ligne')} ${issue.line} : ` : '' }}{{ issue.message }}</span>
            </div>
          </div>

          <!-- Suppression -->
          <div
            v-if="selected && !creating"
            class="flex items-center justify-between border-t border-steel-accent bg-code-surface px-4 py-2.5"
          >
            <span class="font-body-sm text-body-sm text-text-muted">
              {{ l('Remove this collection and its rules', 'Retirer cette collection et ses règles') }}
            </span>
            <button
              type="button"
              :disabled="deleting === selected"
              class="cursor-pointer font-body-sm text-body-sm text-text-muted transition-colors hover:text-error disabled:opacity-40"
              @click="deleteRule(selected)"
            >
              {{ deleting === selected ? '…' : l('Delete Rules', 'Supprimer les règles') }}
            </button>
          </div>
        </section>

        <!-- Simulateur (droite) -->
        <section class="flex flex-col gap-5 rounded-xl border border-steel-accent bg-charcoal-surface p-5 xl:col-span-5">
          <div class="flex items-center justify-between border-b border-steel-accent pb-3">
            <div class="flex items-center gap-2">
              <span class="text-[18px] text-amber-spark">🧪</span>
              <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Rule Simulator', 'Simulateur de règles') }}</h2>
            </div>
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Sandbox', 'Bac à sable') }}</span>
          </div>

          <!-- Opération -->
          <div class="flex flex-col gap-2">
            <label class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Operation', 'Opération') }}</label>
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                class="cursor-pointer rounded-lg border py-1.5 font-code-inline font-body-sm font-semibold transition-colors"
                :class="simOp === 'read'
                  ? 'border-rust-light/40 bg-rust-core text-on-primary-container'
                  : 'border-steel-accent bg-surface-dim text-text-muted hover:text-text-primary'"
                @click="simOp = 'read'"
              >READ</button>
              <button
                type="button"
                class="cursor-pointer rounded-lg border py-1.5 font-code-inline font-body-sm font-semibold transition-colors"
                :class="simOp === 'write'
                  ? 'border-rust-light/40 bg-rust-core text-on-primary-container'
                  : 'border-steel-accent bg-surface-dim text-text-muted hover:text-text-primary'"
                @click="simOp = 'write'"
              >WRITE</button>
            </div>
          </div>

          <!-- État d'auth simulé -->
          <div class="flex flex-col gap-3 rounded-lg border border-steel-accent bg-surface-container-low p-3.5">
            <div class="flex items-center justify-between">
              <span class="font-label-md text-label-md font-medium text-text-primary">{{ l('Authenticated', 'Authentifié') }}</span>
              <button
                type="button"
                role="switch"
                :aria-checked="simAuth"
                class="inline-flex h-5 w-9 cursor-pointer items-center rounded-full border transition-colors"
                :class="simAuth ? 'border-transparent bg-rust-core' : 'border-steel-accent bg-charcoal-surface'"
                @click="simAuth = !simAuth"
              >
                <span
                  class="h-4 w-4 rounded-full bg-text-primary transition-transform"
                  :class="simAuth ? 'translate-x-4' : 'translate-x-0.5'"
                />
              </button>
            </div>
            <div class="flex flex-col gap-1">
              <span class="font-body-sm text-body-sm text-text-muted">uid</span>
              <input
                v-model="simUid"
                type="text"
                class="rounded border border-steel-accent bg-surface-dim px-2.5 py-1.5 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
              >
            </div>
          </div>

          <!-- Lancer la simulation -->
          <button
            type="button"
            class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-rust-core px-4 py-2.5 font-label-md text-label-md font-semibold text-on-primary-container transition-colors duration-150 hover:bg-rust-light"
            @click="runSimulation"
          >
            ▶ {{ l('Run Simulation', 'Lancer la simulation') }}
          </button>

          <!-- Résultat -->
          <div v-if="simResult" class="flex flex-col gap-3 rounded-lg border border-steel-accent bg-code-surface p-3.5">
            <div class="flex items-center justify-between">
              <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Evaluation Result', 'Résultat de l’évaluation') }}</span>
              <span
                class="rounded-full border px-2.5 py-0.5 font-code-inline font-body-sm font-semibold"
                :class="simResult.allowed ? 'border-amber-spark/50 bg-surface-dim text-amber-spark' : 'border-error/50 bg-surface-dim text-error'"
              >
                {{ simResult.verdict }} — {{ l('simulated', 'simulé') }}
              </span>
            </div>
            <div class="flex flex-col gap-1.5 font-code-inline font-body-sm text-body-sm text-text-muted">
              <div v-for="(t, i) in simResult.trace" :key="i" class="flex items-start gap-2">
                <span :class="t.ok ? 'text-emerald-400' : 'text-error'">{{ t.ok ? '✓' : '✗' }}</span>
                <span class="break-all">{{ t.text }}</span>
              </div>
              <div v-if="!simResult.trace.length" class="flex items-center gap-2">
                <span class="text-error">✗</span>
                <span>{{ l('No matching operation for this collection', 'Aucune opération correspondante pour cette collection') }}</span>
              </div>
            </div>
            <p class="font-body-sm text-[11px] text-text-muted">
              {{
                l('Local sandbox evaluation — the real enforcement happens server-side on every document operation.',
                  'Évaluation locale en bac à sable — l’application réelle se fait côté serveur à chaque opération document.')
              }}
            </p>
          </div>
        </section>
      </div>

      <!-- Référence des conditions -->
      <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
        <div class="mb-4 flex items-center justify-between">
          <div>
            <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Supported Conditions', 'Conditions supportées') }}</h3>
            <p class="font-body-sm text-body-sm text-text-muted">
              {{ l('Syntax: one operation per line — allow read / allow write / allow.', 'Syntaxe : une opération par ligne — allow read / allow write / allow.') }}
            </p>
          </div>
          <span class="font-code-inline text-[10px] text-text-muted">rules.language v1</span>
        </div>
        <table class="w-full border-collapse text-left">
          <thead>
            <tr class="border-b border-steel-accent bg-charcoal-base font-label-caps text-label-caps uppercase text-text-muted">
              <th class="px-4 py-2.5">{{ l('Condition', 'Condition') }}</th>
              <th class="px-4 py-2.5">{{ l('Meaning', 'Signification') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-steel-accent/50 font-body-sm text-body-sm">
            <tr
              v-for="c in [
                { cond: 'true', meaning: l('Everyone', 'Tout le monde') },
                { cond: 'false', meaning: l('No one (internal collection)', 'Personne (collection interne)') },
                { cond: 'auth != null', meaning: l('Any authenticated user', 'N’importe quel utilisateur authentifié') },
                { cond: 'owner == auth.uid', meaning: l('Document owner only', 'Le propriétaire du document uniquement') },
              ]"
              :key="c.cond"
              class="transition-colors hover:bg-rust-core/5"
            >
              <td class="px-4 py-2.5">
                <code class="rounded bg-code-surface px-2 py-1 font-code-inline text-code-inline text-amber-spark">{{ c.cond }}</code>
              </td>
              <td class="px-4 py-2.5 text-text-primary">{{ c.meaning }}</td>
            </tr>
          </tbody>
        </table>
        <p class="mt-3 font-body-sm text-[11px] text-text-muted">
          {{
            l('Operations: allow read / allow write / allow (both). A collection without rules uses the default policy — authenticated reads, owner-only writes.',
              'Opérations : allow read / allow write / allow (les deux). Une collection sans règles utilise la politique par défaut — lecture authentifiée, écriture par le propriétaire.')
          }}
        </p>
      </section>

      <!-- 4. Bas : historique + CLI -->
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section class="flex flex-col overflow-hidden rounded-xl border border-steel-accent bg-charcoal-surface lg:col-span-7">
          <div class="flex items-center justify-between border-b border-steel-accent px-5 py-3.5">
            <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Policy Deployment History', 'Historique des déploiements') }}</h3>
            <span class="font-body-sm text-body-sm text-text-muted">{{ l('Last revisions', 'Dernières révisions') }}</span>
          </div>
          <div class="p-5 text-center font-body-sm text-body-sm text-text-muted">
            {{
              l('Rules updates are applied immediately on save — per-revision history with rollback ships with the billing release (Stripe V2).',
                'Les mises à jour de règles sont appliquées immédiatement à l’enregistrement — l’historique par révision avec rollback arrive avec la release facturation (Stripe V2).')
            }}
          </div>
        </section>

        <section class="flex flex-col justify-between gap-4 rounded-xl border border-steel-accent bg-charcoal-surface p-5 lg:col-span-5">
          <div class="flex items-center justify-between">
            <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Deploy via CLI', 'Déploiement via CLI') }}</h3>
            <span class="text-[18px] text-amber-spark">✓</span>
          </div>
          <div class="flex items-center justify-between gap-2 rounded-lg border border-steel-accent bg-code-surface px-3 py-2.5">
            <code class="truncate font-code-inline font-body-sm text-body-sm text-text-primary">{{ cliCommand }}</code>
            <button
              type="button"
              class="shrink-0 cursor-pointer rounded p-1 text-text-muted transition-colors hover:text-amber-spark"
              :title="l('Copy CLI command', 'Copier la commande CLI')"
              @click="copyCli"
            >
              {{ copied ? '✓' : '⧉' }}
            </button>
          </div>
          <p class="font-body-sm text-[11px] text-text-muted">
            {{
              l('Deny by default: a collection without rules denies every read and write. Invalid rules are rejected at save time.',
                'Refus par défaut : une collection sans règle refuse toute lecture et écriture. Les règles invalides sont rejetées à l’enregistrement.')
            }}
          </p>
        </section>
      </div>
    </template>
  </div>
</template>
