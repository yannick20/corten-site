<script setup lang="ts">
definePageMeta({ layout: 'console' })

const { l } = useI18n()
const { apiBase, authedFetch, activeProject, fetchProjects, isAuthenticated, isKycVerified, kycModalOpen } = useConsole()

useHead({ title: computed(() => l('Edge Functions — Corten Console', 'Edge Functions — Console Corten')) })

// ---------------------------------------------------------------------------
// Fonctions
// ---------------------------------------------------------------------------
interface EdgeFunction {
  id: string
  name: string
  version: number
  verify_jwt: boolean
  timeout_ms: number
  secret_keys: string[]
  enabled: boolean
  created_at: string
  updated_at: string
}

interface FunctionLog {
  id: string
  status_code: number | null
  duration_ms: number | null
  logs: string | null
  error_message: string | null
  invoked_by: string | null
  created_at: string
}

const functions = ref<EdgeFunction[]>([])
const functionsLoading = ref(false)
const functionsError = ref<string | null>(null)

async function loadFunctions() {
  if (!isAuthenticated.value || !activeProject.value) return
  functionsLoading.value = true
  functionsError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/functions?project=${encodeURIComponent(activeProject.value.id)}`)
    if (res.ok) {
      functions.value = (await res.json())?.data ?? []
    } else {
      functionsError.value = `HTTP ${res.status}`
    }
  } catch {
    functionsError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    functionsLoading.value = false
  }
}

// ---------------------------------------------------------------------------
// Éditeur (déployer / modifier)
// ---------------------------------------------------------------------------
const showEditor = ref(false)
const editingName = ref<string | null>(null)
const fnName = ref('')
const fnCode = ref('function handler(req, ctx) {\n  return new Response(JSON.stringify({ ok: true }), {\n    headers: { "content-type": "application/json" },\n  });\n}')
const fnVerifyJwt = ref(true)
const fnTimeout = ref(5000)
const fnEnabled = ref(true)
const deployError = ref<string | null>(null)
const deploying = ref(false)
const deploySuccess = ref<string | null>(null)

function openCreate() {
  if (!isAuthenticated.value) {
    navigateTo('/login')
    return
  }
  if (!isKycVerified.value) {
    kycModalOpen.value = true
    return
  }
  editingName.value = null
  fnName.value = ''
  fnCode.value = 'function handler(req, ctx) {\n  return new Response(JSON.stringify({ ok: true }), {\n    headers: { "content-type": "application/json" },\n  });\n}'
  fnVerifyJwt.value = true
  fnTimeout.value = 5000
  fnEnabled.value = true
  deployError.value = null
  deploySuccess.value = null
  showEditor.value = true
}

function openEdit(fn: EdgeFunction) {
  editingName.value = fn.name
  fnName.value = fn.name
  // NOTE : le code n'est pas renvoyé par la liste — on préremplit un
  // handler de redéploiement ; le PUT remplacera le code stocké.
  fnCode.value = '// ' + l('Current code is stored server-side — redeploying replaces it.', 'Le code actuel est stocké côté serveur — un redéploiement le remplacera.') + '\n' + l('Write your new handler below.', 'Écrivez votre nouveau handler ci-dessous.') + '\n\nfunction handler(req, ctx) {\n  return new Response("ok");\n}'
  fnVerifyJwt.value = fn.verify_jwt
  fnTimeout.value = fn.timeout_ms
  fnEnabled.value = fn.enabled
  deployError.value = null
  deploySuccess.value = null
  showEditor.value = true
}

async function deployFunction() {
  deployError.value = null
  deploySuccess.value = null
  if (!activeProject.value) return
  if (!fnName.value.trim() || !/^[a-zA-Z0-9_-]+$/.test(fnName.value.trim())) {
    deployError.value = l('Invalid function name (alphanumeric, _ and - only).', 'Nom de fonction invalide (caractères alphanumériques, _ et - uniquement).')
    return
  }
  deploying.value = true
  try {
    const res = await authedFetch(`${apiBase.value}/console/functions/${encodeURIComponent(fnName.value.trim())}?project=${encodeURIComponent(activeProject.value.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: fnCode.value,
        verify_jwt: fnVerifyJwt.value,
        timeout_ms: Number(fnTimeout.value) || 5000,
        enabled: fnEnabled.value,
      }),
    })
    if (!res.ok) {
      let msg = `HTTP ${res.status}`
      try {
        const b = await res.json()
        msg = b?.message || b?.error || msg
      } catch { /* ignore */ }
      deployError.value = msg
      return
    }
    const prevVersion = functions.value.find((f) => f.name === fnName.value.trim())?.version ?? 0
    deploySuccess.value = l(`${fnName.value.trim()} deployed (v${prevVersion + 1}).`, `${fnName.value.trim()} déployée (v${prevVersion + 1}).`)
    showEditor.value = false
    await loadFunctions()
    setTimeout(() => (deploySuccess.value = null), 4000)
  } catch {
    deployError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    deploying.value = false
  }
}

// ---------------------------------------------------------------------------
// Secrets
// ---------------------------------------------------------------------------
const secretsFor = ref<string | null>(null)
const secretPairs = ref<{ key: string, value: string }[]>([])
const secretsSaving = ref(false)
const secretsError = ref<string | null>(null)
const secretsSaved = ref(false)

function openSecrets(fn: EdgeFunction) {
  secretsFor.value = fn.name
  secretPairs.value = fn.secret_keys.map((k) => ({ key: k, value: '' }))
  secretsError.value = null
  secretsSaved.value = false
}

function addSecret() {
  secretPairs.value.push({ key: '', value: '' })
}

function removeSecret(i: number) {
  secretPairs.value.splice(i, 1)
}

async function saveSecrets() {
  if (!activeProject.value || !secretsFor.value) return
  const pairs = secretPairs.value.filter((p) => p.key.trim() && p.value.trim())
  secretsError.value = null
  secretsSaved.value = false
  secretsSaving.value = true
  try {
    const res = await authedFetch(`${apiBase.value}/console/functions/${encodeURIComponent(secretsFor.value)}/secrets?project=${encodeURIComponent(activeProject.value.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secrets: Object.fromEntries(pairs.map((p) => [p.key.trim(), p.value])) }),
    })
    if (!res.ok) {
      let msg = `HTTP ${res.status}`
      try {
        const b = await res.json()
        msg = b?.message || b?.error || msg
      } catch { /* ignore */ }
      secretsError.value = msg
      return
    }
    secretsSaved.value = true
    secretsFor.value = null
    await loadFunctions()
    setTimeout(() => (secretsSaved.value = false), 3000)
  } finally {
    secretsSaving.value = false
  }
}

// ---------------------------------------------------------------------------
// Logs
// ---------------------------------------------------------------------------
const logsFor = ref<string | null>(null)
const logs = ref<FunctionLog[]>([])
const logsLoading = ref(false)

async function openLogs(fn: EdgeFunction) {
  logsFor.value = fn.name
  logs.value = []
  logsLoading.value = true
  try {
    const res = await authedFetch(`${apiBase.value}/console/functions/${encodeURIComponent(fn.name)}/logs?project=${encodeURIComponent(activeProject.value.id)}&limit=20`)
    if (res.ok) logs.value = (await res.json())?.data ?? []
  } finally {
    logsLoading.value = false
  }
}

// ---------------------------------------------------------------------------
// Delete
// ---------------------------------------------------------------------------
const deleting = ref<string | null>(null)
const deleteError = ref<string | null>(null)

// Modal d'avertissement avant suppression
const deleteTarget = ref<EdgeFunction | null>(null)

async function confirmDelete() {
  if (!deleteTarget.value) return
  await deleteFunction(deleteTarget.value)
  if (!deleteError.value) deleteTarget.value = null
}

async function deleteFunction(fn: EdgeFunction) {
  deleting.value = fn.name
  deleteError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/functions/${encodeURIComponent(fn.name)}?project=${encodeURIComponent(activeProject.value.id)}`, { method: 'DELETE' })
    if (!res.ok && res.status !== 204) {
      deleteError.value = `HTTP ${res.status}`
    }
    await loadFunctions()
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
// CLI
// ---------------------------------------------------------------------------
const cliCommand = computed(() =>
  `corten functions list --project ${activeProject.value?.name || 'my-project'}`,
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
  await loadFunctions()
})
watch(() => activeProject.value?.id, () => loadFunctions())
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- 1. Page Header -->
    <section class="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div>
        <div class="flex flex-wrap items-center gap-3">
          <span class="font-code-inline text-[22px] text-amber-spark">ƒ</span>
          <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Edge Functions', 'Edge Functions') }}</h1>
          <span
            v-if="activeProject"
            class="rounded border border-steel-accent bg-code-surface px-2 py-0.5 font-code-inline text-[11px] text-text-muted"
          >{{ activeProject.name }}</span>
        </div>
        <p class="max-w-2xl font-body-md text-body-md text-text-muted">
          {{
            l('Serverless JavaScript running in the embedded Boa sandbox — deploy, manage secrets, and inspect invocation logs for',
              'JavaScript serverless exécuté dans la sandbox Boa embarquée — déployez, gérez les secrets et inspectez les logs d’invocation pour')
          }}
          <span class="font-code-inline text-code-inline text-text-primary">{{ activeProject?.name || l('your project', 'votre projet') }}</span>.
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
        {{ !isKycVerified ? '🔒' : 'ƒ+' }} {{ l('New Function', 'Nouvelle fonction') }}
      </button>
    </section>

    <!-- Non connecté -->
    <section
      v-if="!isAuthenticated"
      class="flex flex-col items-start justify-between gap-3 rounded-xl border border-rust-core/60 bg-rust-core/10 p-4 sm:flex-row sm:items-center"
    >
      <p class="font-body-md text-body-md text-text-primary">
        {{ l('Sign in to manage your edge functions.', 'Connectez-vous pour gérer vos Edge Functions.') }}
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
      <span class="font-code-inline text-[28px] text-amber-spark">ƒ</span>
      <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('No project selected', 'Aucun projet sélectionné') }}</h2>
      <p class="max-w-md font-body-md text-body-md text-text-muted">
        {{
          l('Edge Functions are attached to projects. Select a project to manage them.',
            'Les Edge Functions sont rattachées aux projets. Sélectionnez un projet pour les gérer.')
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
      <div v-if="functionsError" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
        {{ functionsError }}
      </div>
      <div v-if="deleteError" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
        {{ deleteError }}
      </div>
      <div v-if="deploySuccess" class="rounded bg-emerald-400/10 px-3 py-2 font-body-sm text-body-sm text-emerald-400">
        ✓ {{ deploySuccess }}
      </div>

      <!-- 2. KPI Cards -->
      <section class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" :aria-label="l('Edge Functions metrics', 'Métriques Edge Functions')">
        <div class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-5">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Total functions', 'Fonctions totales') }}</span>
            <span class="text-[16px] text-amber-spark">ƒ</span>
          </div>
          <div class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ functions.length }}</div>
          <span class="font-body-sm text-body-sm text-text-muted">{{ l('across this project', 'sur ce projet') }}</span>
        </div>
        <div class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-5">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Enabled', 'Activées') }}</span>
            <span class="text-[16px] text-emerald-400">▶</span>
          </div>
          <div class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ functions.filter((f) => f.enabled).length }}</div>
          <span class="font-body-sm text-body-sm text-text-muted">{{ l('serving invocations', 'servant les invocations') }}</span>
        </div>
        <div class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-5">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('JWT verified', 'JWT vérifié') }}</span>
            <span class="text-[16px] text-rust-light">🔑</span>
          </div>
          <div class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ functions.filter((f) => f.verify_jwt).length }}</div>
          <span class="font-body-sm text-body-sm text-text-muted">{{ l('require auth on invoke', 'exigent l’auth à l’invocation') }}</span>
        </div>
        <div class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-5">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Sandbox', 'Sandbox') }}</span>
            <span class="text-[16px] text-amber-spark">⚙</span>
          </div>
          <div class="font-code-inline font-headline-md text-headline-md text-text-primary">Boa</div>
          <span class="font-body-sm text-body-sm text-text-muted">JS {{ l('embedded runtime', 'runtime embarqué') }}</span>
        </div>
      </section>

      <!-- 3. Functions table -->
      <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
        <div class="mb-4 flex items-center justify-between">
          <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Deployed Functions', 'Fonctions déployées') }}</h2>
          <button
            type="button"
            class="cursor-pointer rounded border border-steel-accent bg-code-surface px-2.5 py-1 font-label-sm text-label-sm text-text-muted hover:text-text-primary"
            @click="loadFunctions"
          >
            ⟳ {{ l('Refresh', 'Actualiser') }}
          </button>
        </div>

        <div v-if="functionsLoading" class="rounded bg-code-surface p-4 text-center font-body-sm text-body-sm text-text-muted">
          {{ l('Loading…', 'Chargement…') }}
        </div>
        <template v-else>
          <div class="overflow-x-auto">
            <table class="w-full border-collapse text-left">
              <thead>
                <tr class="border-b border-steel-accent bg-charcoal-base font-label-caps text-label-caps uppercase text-text-muted">
                  <th class="px-4 py-3">{{ l('Name', 'Nom') }}</th>
                  <th class="px-4 py-3">{{ l('Version', 'Version') }}</th>
                  <th class="px-4 py-3">JWT</th>
                  <th class="px-4 py-3">{{ l('Timeout', 'Timeout') }}</th>
                  <th class="px-4 py-3">{{ l('Secrets', 'Secrets') }}</th>
                  <th class="px-4 py-3">{{ l('Status', 'Statut') }}</th>
                  <th class="px-4 py-3">{{ l('Updated', 'Modifiée le') }}</th>
                  <th class="px-4 py-3 text-right">{{ l('Actions', 'Actions') }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-steel-accent/50 font-body-sm text-body-sm">
                <tr v-for="fn in functions" :key="fn.id" class="transition-colors hover:bg-rust-core/5">
                  <td class="px-4 py-3">
                    <div class="flex items-center gap-2">
                      <span class="font-code-inline text-[13px] text-amber-spark">ƒ</span>
                      <span class="font-code-inline font-medium text-text-primary">{{ fn.name }}</span>
                    </div>
                  </td>
                  <td class="px-4 py-3"><span class="rounded bg-charcoal-base px-1.5 py-0.5 font-code-inline text-[10px] text-amber-spark">v{{ fn.version }}</span></td>
                  <td class="px-4 py-3">
                    <span
                      class="rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase"
                      :class="fn.verify_jwt ? 'bg-rust-core/15 text-rust-light' : 'bg-charcoal-base text-text-muted'"
                    >{{ fn.verify_jwt ? l('Required', 'Requis') : l('Open', 'Ouvert') }}</span>
                  </td>
                  <td class="px-4 py-3 font-code-inline text-text-muted">{{ fn.timeout_ms }}ms</td>
                  <td class="px-4 py-3">
                    <span class="font-code-inline text-text-muted">{{ fn.secret_keys.length }} {{ l('keys', 'clés') }}</span>
                  </td>
                  <td class="px-4 py-3">
                    <span
                      class="rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase"
                      :class="fn.enabled ? 'bg-emerald-400/15 text-emerald-400' : 'bg-charcoal-base text-text-muted'"
                    >{{ fn.enabled ? l('Enabled', 'Activée') : l('Disabled', 'Inactive') }}</span>
                  </td>
                  <td class="px-4 py-3 text-text-muted">{{ formatDate(fn.updated_at) }}</td>
                  <td class="px-4 py-3 text-right">
                    <div class="inline-flex items-center gap-3">
                      <button
                        type="button"
                        class="cursor-pointer font-body-sm text-[12px] text-rust-light transition-colors hover:text-amber-spark"
                        @click="openLogs(fn)"
                      >
                        {{ l('Logs', 'Logs') }}
                      </button>
                      <button
                        type="button"
                        class="cursor-pointer font-body-sm text-[12px] text-rust-light transition-colors hover:text-amber-spark"
                        @click="openSecrets(fn)"
                      >
                        {{ l('Secrets', 'Secrets') }}
                      </button>
                      <button
                        type="button"
                        class="cursor-pointer font-body-sm text-[12px] text-text-muted transition-colors hover:text-text-primary"
                        @click="openEdit(fn)"
                      >
                        {{ l('Edit', 'Modifier') }}
                      </button>
                      <button
                        type="button"
                        :disabled="deleting === fn.name"
                        class="cursor-pointer font-body-sm text-body-sm text-text-muted transition-colors hover:text-error disabled:opacity-40"
                        @click="deleteTarget = fn"
                      >
                        {{ deleting === fn.name ? '…' : l('Delete', 'Supprimer') }}
                      </button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!functions.length">
                  <td colspan="8" class="px-4 py-8 text-center font-body-sm text-body-sm text-text-muted">
                    {{
                      l('No edge function yet — create one with the button above, or via PUT /console/functions/{name}.',
                        'Aucune Edge Function — créez-en une avec le bouton ci-dessus, ou via PUT /console/functions/{nom}.')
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

      <!-- Modal éditeur / déploiement -->
      <Teleport to="body">
        <div
          v-if="showEditor"
          class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          @click.self="showEditor = false"
        >
          <div class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-steel-accent bg-charcoal-surface p-6 shadow-2xl">
            <div class="mb-4 flex items-center justify-between">
              <h3 class="font-headline-sm text-headline-sm text-text-primary">
                {{ editingName ? l('Edit Function', 'Modifier la fonction') : l('Deploy New Function', 'Déployer une nouvelle fonction') }}
              </h3>
              <button type="button" class="cursor-pointer text-text-muted hover:text-text-primary" @click="showEditor = false">✕</button>
            </div>

            <div v-if="deployError" class="mb-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
              {{ deployError }}
            </div>

            <div class="flex flex-col gap-3">
              <div class="flex flex-col gap-1">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Function name', 'Nom de la fonction') }}</label>
                <input
                  v-model="fnName"
                  type="text"
                  :disabled="!!editingName"
                  :placeholder="l('e.g. send-welcome-email', 'ex. envoi-email-bienvenue')"
                  class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none disabled:opacity-60"
                >
                <span v-if="editingName" class="font-body-sm text-[11px] text-text-muted">
                  {{ l('The name is fixed when editing — redeploying replaces the code.', 'Le nom est fixe en modification — un redéploiement remplace le code.') }}
                </span>
              </div>
              <div class="flex flex-col gap-1">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Handler code (JS)', 'Code du handler (JS)') }}</label>
                <textarea
                  v-model="fnCode"
                  rows="10"
                  spellcheck="false"
                  class="w-full rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                />
                <span class="font-body-sm text-[11px] text-text-muted">
                  {{ l('Must export `function handler(req, ctx)` — runs in the embedded Boa sandbox.', 'Doit exporter `function handler(req, ctx)` — exécuté dans la sandbox Boa embarquée.') }}
                </span>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <label class="flex cursor-pointer items-center gap-2 rounded-lg border border-steel-accent bg-code-surface p-3 font-body-sm text-body-sm text-text-primary">
                  <input v-model="fnVerifyJwt" type="checkbox" class="h-4 w-4 accent-[#C0512F]">
                  JWT {{ l('required', 'requis') }}
                </label>
                <label class="flex cursor-pointer items-center gap-2 rounded-lg border border-steel-accent bg-code-surface p-3 font-body-sm text-body-sm text-text-primary">
                  <input v-model="fnEnabled" type="checkbox" class="h-4 w-4 accent-[#C0512F]">
                  {{ l('Enabled', 'Activée') }}
                </label>
              </div>
              <div class="flex flex-col gap-1">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Timeout (ms)', 'Timeout (ms)') }}</label>
                <input
                  v-model.number="fnTimeout"
                  type="number"
                  min="1000"
                  max="60000"
                  class="w-40 rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                >
              </div>

              <div class="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  class="cursor-pointer rounded-lg border border-steel-accent px-4 py-2 font-label-md text-label-md text-text-muted hover:text-text-primary"
                  @click="showEditor = false"
                >
                  {{ l('Cancel', 'Annuler') }}
                </button>
                <button
                  type="button"
                  :disabled="deploying || !isKycVerified"
                  class="cursor-pointer rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container hover:bg-rust-light disabled:opacity-50"
                  @click="deployFunction"
                >
                  {{ deploying ? l('Deploying…', 'Déploiement…') : l('Deploy Function', 'Déployer la fonction') }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Modal secrets -->
        <div
          v-if="secretsFor"
          class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          @click.self="secretsFor = null"
        >
          <div class="w-full max-w-md rounded-xl border border-steel-accent bg-charcoal-surface p-6 shadow-2xl">
            <div class="mb-1 flex items-center justify-between">
              <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Function Secrets', 'Secrets de la fonction') }}</h3>
              <button type="button" class="cursor-pointer text-text-muted hover:text-text-primary" @click="secretsFor = null">✕</button>
            </div>
            <p class="mb-3 font-body-sm text-body-sm text-text-muted">
              {{ secretsFor }} — {{ l('values are sealed AES-256-GCM, existing keys keep their values unless replaced.', 'les valeurs sont scellées AES-256-GCM, les clés existantes conservent leur valeur sauf remplacement.') }}
            </p>
            <div class="flex flex-col gap-2">
              <div v-for="(p, i) in secretPairs" :key="i" class="flex items-center gap-2">
                <input
                  v-model="p.key"
                  type="text"
                  :placeholder="l('KEY_NAME', 'NOM_DE_CLÉ')"
                  class="w-2/5 rounded border border-steel-accent bg-surface-dim px-2.5 py-1.5 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                >
                <input
                  v-model="p.value"
                  type="password"
                  :placeholder="l('value', 'valeur')"
                  class="flex-1 rounded border border-steel-accent bg-surface-dim px-2.5 py-1.5 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                >
                <button
                  type="button"
                  class="cursor-pointer font-body-sm text-text-muted hover:text-error"
                  @click="removeSecret(i)"
                >
                  ✕
                </button>
              </div>
              <button
                type="button"
                class="w-fit cursor-pointer rounded border border-dashed border-steel-accent px-2.5 py-1 font-label-md text-label-md text-text-muted hover:border-rust-core hover:text-text-primary"
                @click="addSecret"
              >
                + {{ l('Add secret', 'Ajouter un secret') }}
              </button>
            </div>

            <div v-if="secretsError" class="mt-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
              {{ secretsError }}
            </div>
            <div v-if="secretsSaved" class="mt-3 rounded bg-emerald-400/10 px-3 py-2 font-body-sm text-body-sm text-emerald-400">
              ✓ {{ l('Secrets saved', 'Secrets enregistrés') }}
            </div>

            <div class="mt-4 flex justify-end gap-2">
              <button
                type="button"
                class="cursor-pointer rounded-lg border border-steel-accent px-4 py-2 font-label-md text-label-md text-text-muted hover:text-text-primary"
                @click="secretsFor = null"
              >
                {{ l('Cancel', 'Annuler') }}
              </button>
              <button
                type="button"
                :disabled="secretsSaving"
                class="cursor-pointer rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container hover:bg-rust-light disabled:opacity-50"
                @click="saveSecrets"
              >
                {{ secretsSaving ? l('Saving…', 'Enregistrement…') : l('Save Secrets', 'Enregistrer les secrets') }}
              </button>
            </div>
          </div>
        </div>

        <!-- Modal logs -->
        <div
          v-if="logsFor"
          class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          @click.self="logsFor = null"
        >
          <div class="max-h-[80vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-steel-accent bg-charcoal-surface p-6 shadow-2xl">
            <div class="mb-4 flex items-center justify-between">
              <h3 class="font-headline-sm text-headline-sm text-text-primary">
                {{ l('Invocation Logs', 'Logs d’invocation') }} — <code class="font-code-inline">{{ logsFor }}</code>
              </h3>
              <button type="button" class="cursor-pointer text-text-muted hover:text-text-primary" @click="logsFor = null">✕</button>
            </div>
            <div v-if="logsLoading" class="rounded bg-code-surface p-4 text-center font-body-sm text-body-sm text-text-muted">
              {{ l('Loading…', 'Chargement…') }}
            </div>
            <div v-else class="flex flex-col gap-2 font-code-inline font-body-sm text-body-sm">
              <div
                v-for="log in logs"
                :key="log.id"
                class="rounded border border-steel-accent/60 bg-code-surface p-3"
              >
                <div class="flex items-center justify-between">
                  <span
                    class="rounded px-1.5 py-0.5 text-[10px] uppercase"
                    :class="log.status_code !== null && log.status_code < 400 ? 'bg-emerald-400/15 text-emerald-400' : 'bg-error-container/50 text-error'"
                  >{{ log.status_code ?? 'ERR' }}</span>
                  <span class="text-text-muted">{{ log.duration_ms !== null ? `${log.duration_ms}ms` : '—' }}</span>
                  <span class="text-text-muted">{{ formatDate(log.created_at) }}</span>
                </div>
                <pre v-if="log.logs" class="mt-2 overflow-x-auto rounded bg-surface-dim p-2 text-text-primary">{{ log.logs }}</pre>
                <p v-if="log.error_message" class="mt-1 text-error">{{ log.error_message }}</p>
              </div>
              <div v-if="!logs.length" class="rounded bg-surface-dim p-3 text-center text-text-muted">
                {{ l('No invocation recorded yet.', 'Aucune invocation enregistrée pour le moment.') }}
              </div>
            </div>
          </div>
        </div>
      <!-- Modal d'avertissement : suppression d'une Edge Function -->
      <div
        v-if="deleteTarget"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        @click.self="deleteTarget = null"
      >
        <div class="w-full max-w-md rounded-xl border border-error/50 bg-charcoal-surface p-6 shadow-2xl">
          <div class="mb-3 flex items-center gap-2.5">
            <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-error-container/50 font-code-inline text-[16px] text-error">⚠</span>
            <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Delete Edge Function?', 'Supprimer la Edge Function ?') }}</h3>
          </div>
          <p class="font-body-md text-body-md text-text-primary">
            {{ l('Permanently delete', 'Supprimer définitivement') }}
            <code class="font-code-inline text-error">{{ deleteTarget.name }}</code>
            {{ l('(v', '(v') }}{{ deleteTarget.version }}) ?
            {{ l('Invocation endpoints will return 404 immediately. This cannot be undone.', 'Les points d’invocation renverront 404 immédiatement. Cette action est irréversible.') }}
          </p>
          <div class="mt-2 flex items-center gap-2 rounded bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-muted">
            <span>ƒ</span>
            <span>v{{ deleteTarget.version }} · {{ deleteTarget.secret_keys.length }} {{ l('secrets', 'secrets') }} · {{ deleteTarget.timeout_ms }}ms</span>
          </div>
          <div v-if="deleteError" class="mt-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
            {{ deleteError }}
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
              {{ deleting !== null ? l('Deleting…', 'Suppression…') : l('Delete Function', 'Supprimer la fonction') }}
            </button>
          </div>
        </div>
      </div>
      </Teleport>
    </template>
  </div>
</template>
