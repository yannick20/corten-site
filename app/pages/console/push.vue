<script setup lang="ts">
definePageMeta({ layout: 'console' })

const { l } = useI18n()
const { apiBase, authedFetch, activeProject, fetchProjects, isAuthenticated } = useConsole()

useHead({ title: computed(() => l('Push Notifications — Corten Console', 'Notifications Push — Console Corten')) })

// ---------------------------------------------------------------------------
// État global : VAPID, credentials, triggers
// ---------------------------------------------------------------------------
const vapidKey = ref<string | null>(null)
const apnsConfigured = ref(false)
const fcmConfigured = ref(false)
const pushLoading = ref(false)
const pushError = ref<string | null>(null)
const cloudOnly404 = ref(false)

async function loadPushConfig() {
  if (!isAuthenticated.value || !activeProject.value) return
  pushLoading.value = true
  pushError.value = null
  try {
    const pid = encodeURIComponent(activeProject.value.id)
    const [vapidRes, credRes] = await Promise.all([
      authedFetch(`${apiBase.value}/console/push/vapid?project=${pid}`),
      authedFetch(`${apiBase.value}/console/push/credentials?project=${pid}`),
    ])
    if (vapidRes.status === 404) cloudOnly404.value = true
    if (vapidRes.ok) vapidKey.value = (await vapidRes.json())?.data?.public_key ?? null
    if (credRes.ok) {
      const d = (await credRes.json())?.data ?? {}
      apnsConfigured.value = !!d.apns_configured
      fcmConfigured.value = !!d.fcm_configured
    }
  } catch {
    pushError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    pushLoading.value = false
  }
}

// ---------------------------------------------------------------------------
// Déclencheurs de push (règle document → notification)
// ---------------------------------------------------------------------------
interface Trigger {
  collection: string
  event: string
  title_template: string
  body_template: string
  enabled: boolean
}

const triggers = ref<Trigger[]>([])
const triggersLoading = ref(false)

async function loadTriggers() {
  if (!isAuthenticated.value || !activeProject.value) return
  triggersLoading.value = true
  try {
    const res = await authedFetch(`${apiBase.value}/console/push/triggers?project=${encodeURIComponent(activeProject.value.id)}`)
    triggers.value = res.ok ? ((await res.json())?.data ?? []) : []
  } finally {
    triggersLoading.value = false
  }
}

const triggerCollection = ref('')
const triggerEvent = ref<'created' | 'updated' | 'any'>('created')
const triggerTitle = ref('')
const triggerBody = ref('')
const triggerSaving = ref(false)
const triggerError = ref<string | null>(null)
const triggerSaved = ref(false)

async function saveTrigger() {
  triggerError.value = null
  triggerSaved.value = false
  if (!activeProject.value) return
  if (!triggerCollection.value.trim() || !triggerTitle.value.trim() || !triggerBody.value.trim()) {
    triggerError.value = l('Collection, title and body are required.', 'Collection, titre et corps sont requis.')
    return
  }
  triggerSaving.value = true
  try {
    const res = await authedFetch(`${apiBase.value}/console/push/triggers?project=${encodeURIComponent(activeProject.value.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        collection: triggerCollection.value.trim(),
        event: triggerEvent.value,
        title_template: triggerTitle.value,
        body_template: triggerBody.value,
      }),
    })
    if (!res.ok) {
      let msg = `HTTP ${res.status}`
      try {
        const b = await res.json()
        msg = b?.message || b?.error || msg
      } catch { /* ignore */ }
      triggerError.value = msg
      return
    }
    triggerSaved.value = true
    triggerCollection.value = ''
    triggerTitle.value = ''
    triggerBody.value = ''
    await loadTriggers()
    setTimeout(() => (triggerSaved.value = false), 3000)
  } catch {
    triggerError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    triggerSaving.value = false
  }
}

async function deleteTrigger(collection: string) {
  if (!activeProject.value) return
  try {
    const res = await authedFetch(`${apiBase.value}/console/push/triggers?project=${encodeURIComponent(activeProject.value.id)}&collection=${encodeURIComponent(collection)}`, { method: 'DELETE' })
    if (res.ok || res.status === 204) await loadTriggers()
  } catch { /* ignore */ }
}

function editTrigger(t: Trigger) {
  triggerCollection.value = t.collection
  triggerEvent.value = (t.event as any) ?? 'created'
  triggerTitle.value = t.title_template
  triggerBody.value = t.body_template
}

// ---------------------------------------------------------------------------
// Credentials APNs / FCM
// ---------------------------------------------------------------------------
const apnsP8 = ref('')
const apnsKeyId = ref('')
const apnsTeamId = ref('')
const fcmJson = ref('')
const credsSaving = ref(false)
const credsError = ref<string | null>(null)
const credsSaved = ref(false)

async function saveCredentials() {
  credsError.value = null
  credsSaved.value = false
  if (!activeProject.value) return
  credsSaving.value = true
  try {
    const body: any = {}
    if (apnsP8.value.trim()) body.apns = { p8_content: apnsP8.value.trim(), key_id: apnsKeyId.value.trim(), team_id: apnsTeamId.value.trim() }
    if (fcmJson.value.trim()) {
      try {
        body.fcm = { service_account_json: JSON.parse(fcmJson.value) }
      } catch {
        credsError.value = l('FCM service account must be valid JSON.', 'Le compte de service FCM doit être un JSON valide.')
        return
      }
    }
    if (!Object.keys(body).length) {
      credsError.value = l('Provide APNs or FCM credentials first.', 'Fournissez d’abord des identifiants APNs ou FCM.')
      return
    }
    const res = await authedFetch(`${apiBase.value}/console/push/credentials?project=${encodeURIComponent(activeProject.value.id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) {
      let msg = `HTTP ${res.status}`
      try {
        const b = await res.json()
        msg = b?.message || b?.error || msg
      } catch { /* ignore */ }
      credsError.value = msg
      return
    }
    credsSaved.value = true
    apnsP8.value = ''
    apnsKeyId.value = ''
    apnsTeamId.value = ''
    fcmJson.value = ''
    await loadPushConfig()
    setTimeout(() => (credsSaved.value = false), 3000)
  } catch {
    credsError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    credsSaving.value = false
  }
}

// ---------------------------------------------------------------------------
// Envoyer un push — génère la commande curl (/v1/push exige la clé API
// projet, que la console ne détient jamais)
// ---------------------------------------------------------------------------
const sendTitle = ref('')
const sendBody = ref('')
const sendUid = ref('')
const sendCurl = computed(() => {
  const proj = activeProject.value?.name || 'my-project'
  const payload = JSON.stringify({
    user_ids: ['<user_uuid>'],
    title: sendTitle.value || l('Hello from Corten', 'Bonjour depuis Corten'),
    body: sendBody.value || l('Your first push notification', 'Votre première notification push'),
    data: {},
  })
  return `curl -X POST https://api.corten.dev/v1/push \\\n  -H "Authorization: Bearer <api_key>" \\\n  -H "Content-Type: application/json" \\\n  -d '${payload}'  # ${proj}`
})
const sendCopied = ref(false)
async function copySendCurl() {
  try {
    await navigator.clipboard.writeText(sendCurl.value)
    sendCopied.value = true
    setTimeout(() => (sendCopied.value = false), 1500)
  } catch { /* clipboard indisponible */ }
}

const vapidCopied = ref(false)
async function copyVapid() {
  if (!vapidKey.value) return
  try {
    await navigator.clipboard.writeText(vapidKey.value)
    vapidCopied.value = true
    setTimeout(() => (vapidCopied.value = false), 1500)
  } catch { /* clipboard indisponible */ }
}

let loadedOnce = false
onMounted(async () => {
  if (!loadedOnce) {
    loadedOnce = true
    await fetchProjects()
  }
  await Promise.all([loadPushConfig(), loadTriggers()])
})
watch(() => activeProject.value?.id, () => {
  loadPushConfig()
  loadTriggers()
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- 1. Page Header -->
    <section class="flex flex-col gap-1.5">
      <div class="flex flex-wrap items-center gap-3">
        <span class="font-code-inline text-[22px] text-amber-spark">🔔</span>
        <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Push Notifications', 'Notifications Push') }}</h1>
        <span
          v-if="activeProject"
          class="rounded border border-steel-accent bg-code-surface px-2 py-0.5 font-code-inline text-[11px] text-text-muted"
        >{{ activeProject.name }}</span>
      </div>
      <p class="max-w-2xl font-body-md text-body-md text-text-muted">
        {{
          l('Web Push (VAPID), APNs and FCM — device registration, rule-based triggers, encrypted payloads for',
            'Web Push (VAPID), APNs et FCM — enregistrement d’appareils, déclencheurs par règle, payloads chiffrés pour')
        }}
        <span class="font-code-inline text-code-inline text-text-primary">{{ activeProject?.name || l('your project', 'votre projet') }}</span>.
      </p>
    </section>

    <!-- Non connecté -->
    <section
      v-if="!isAuthenticated"
      class="flex flex-col items-start justify-between gap-3 rounded-xl border border-rust-core/60 bg-rust-core/10 p-4 sm:flex-row sm:items-center"
    >
      <p class="font-body-md text-body-md text-text-primary">
        {{ l('Sign in to manage push notifications.', 'Connectez-vous pour gérer les notifications push.') }}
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
      <span class="font-code-inline text-[28px] text-amber-spark">🔔</span>
      <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('No project selected', 'Aucun projet sélectionné') }}</h2>
      <p class="max-w-md font-body-md text-body-md text-text-muted">
        {{
          l('Push notifications are configured per project. Select a project to manage them.',
            'Les notifications push sont configurées par projet. Sélectionnez un projet pour les gérer.')
        }}
      </p>
      <NuxtLink
        to="/console"
        class="rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container hover:bg-rust-light"
      >
        {{ l('Go to Projects', 'Aller aux projets') }}
      </NuxtLink>
    </section>

    <!-- Édition self-hosted : module non compilé (routes 404) -->
    <section
      v-else-if="cloudOnly404"
      class="flex flex-col items-center gap-3 rounded-xl border border-steel-accent bg-charcoal-surface p-space-xl text-center shadow-md"
    >
      <span class="font-code-inline text-[28px] text-text-muted">🔔</span>
      <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Cloud-only module', 'Module réservé au cloud') }}</h2>
      <p class="max-w-md font-body-md text-body-md text-text-muted">
        {{
          l('Push Notifications (VAPID, APNs, FCM, triggers) are not compiled into the Community/self-hosted edition — this module requires the Corten cloud.',
            'Les Notifications Push (VAPID, APNs, FCM, déclencheurs) ne sont pas compilées dans l’édition Community/self-hosted — ce module requiert le cloud Corten.')
        }}
      </p>
    </section>

    <template v-else>
      <div v-if="pushError" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
        {{ pushError }}
      </div>

      <!-- 2. Bandeau de statut -->
      <section class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-steel-accent bg-charcoal-surface px-4 py-2.5">
        <div class="flex flex-wrap items-center gap-3">
          <div class="flex items-center gap-2 rounded-full border border-steel-accent bg-surface-dim px-2.5 py-0.5">
            <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-spark" />
            <span class="font-label-caps text-label-caps uppercase text-amber-spark">Web Push VAPID</span>
          </div>
          <span class="font-code-inline font-body-sm text-body-sm text-text-muted">
            {{ vapidKey ? `${vapidKey.slice(0, 24)}…` : l('key unavailable', 'clé indisponible') }}
          </span>
          <button
            v-if="vapidKey"
            type="button"
            class="cursor-pointer rounded border border-steel-accent bg-charcoal-base px-2 py-0.5 font-code-inline text-[10px] text-text-muted hover:text-text-primary"
            @click="copyVapid"
          >
            {{ vapidCopied ? '✓' : l('Copy', 'Copier') }}
          </button>
        </div>
        <div class="flex items-center gap-2">
          <span
            class="flex items-center gap-1.5 rounded border px-2.5 py-0.5 font-label-caps text-label-caps uppercase"
            :class="apnsConfigured ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-400' : 'border-steel-accent bg-surface-dim text-text-muted'"
          >
            {{ apnsConfigured ? '✓' : '○' }} APNs
          </span>
          <span
            class="flex items-center gap-1.5 rounded border px-2.5 py-0.5 font-label-caps text-label-caps uppercase"
            :class="fcmConfigured ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-400' : 'border-steel-accent bg-surface-dim text-text-muted'"
          >
            {{ fcmConfigured ? '✓' : '○' }} FCM
          </span>
        </div>
      </section>

      <!-- 3. Grille : envoyer + déclencheurs / credentials -->
      <div class="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <div class="flex flex-col gap-6 xl:col-span-7">
          <!-- Envoyer un push -->
          <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
            <div class="mb-4 flex items-center gap-2.5">
              <span class="text-[18px] text-amber-spark">📤</span>
              <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Send a Push', 'Envoyer un push') }}</h2>
            </div>
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div class="flex flex-col gap-1">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Title', 'Titre') }}</label>
                <input
                  v-model="sendTitle"
                  type="text"
                  :placeholder="l('Hello from Corten', 'Bonjour depuis Corten')"
                  class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                >
              </div>
              <div class="flex flex-col gap-1">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">uid</label>
                <input
                  v-model="sendUid"
                  type="text"
                  placeholder="usr_4821"
                  class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                >
              </div>
              <div class="flex flex-col gap-1 sm:col-span-2">
                <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Body', 'Corps') }}</label>
                <input
                  v-model="sendBody"
                  type="text"
                  :placeholder="l('Your first push notification', 'Votre première notification push')"
                  class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                >
              </div>
            </div>
            <div class="mt-3 overflow-hidden rounded-lg border border-steel-accent bg-code-surface">
              <div class="flex items-center justify-between border-b border-steel-accent bg-charcoal-base px-3 py-2">
                <span class="font-code-inline text-[11px] text-text-muted">curl — POST /v1/push</span>
                <button
                  type="button"
                  class="flex items-center gap-1.5 rounded border border-steel-accent bg-charcoal-surface px-2.5 py-1 font-label-md text-label-md text-text-primary transition-colors hover:border-rust-core"
                  @click="copySendCurl"
                >
                  <span class="font-code-inline text-[12px] text-amber-spark">{{ sendCopied ? '✓' : '⧉' }}</span>
                  {{ sendCopied ? l('Copied', 'Copié') : l('Copy', 'Copier') }}
                </button>
              </div>
              <pre class="overflow-x-auto p-3 font-code-inline font-body-sm text-body-sm text-text-primary"><span class="select-none text-rust-light">$ </span>{{ sendCurl }}</pre>
            </div>
            <p class="mt-2 font-body-sm text-[11px] text-text-muted">
              {{
                l('Sending requires your project api_key — the console never stores it. Replace the Bearer placeholder with it.',
                  'L’envoi exige la api_key de votre projet — la console ne la stocke jamais. Remplacez le placeholder Bearer par celle-ci.')
              }}
            </p>
          </section>

          <!-- Déclencheurs -->
          <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">
            <div class="mb-4 flex items-center justify-between">
              <div class="flex items-center gap-2.5">
                <span class="text-[18px] text-amber-spark">⚡</span>
                <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Rule-based Triggers', 'Déclencheurs par règle') }}</h2>
              </div>
              <span
                v-if="triggers.length"
                class="rounded bg-charcoal-base px-1.5 py-0.5 font-code-inline text-[10px] text-amber-spark"
              >{{ triggers.length }}</span>
            </div>

            <div v-if="triggersLoading" class="rounded bg-code-surface p-3 text-center font-body-sm text-body-sm text-text-muted">
              {{ l('Loading…', 'Chargement…') }}
            </div>
            <template v-else>
              <div class="mb-4 flex flex-col gap-2">
                <div
                  v-for="t in triggers"
                  :key="t.collection"
                  class="flex items-center justify-between rounded-lg border border-steel-accent/60 bg-code-surface p-2.5"
                >
                  <div class="min-w-0">
                    <div class="flex items-center gap-2">
                      <code class="font-code-inline font-medium text-body-sm text-text-primary">{{ t.collection }}</code>
                      <span class="rounded bg-charcoal-base px-1.5 py-0.5 font-code-inline text-[10px] uppercase text-amber-spark">{{ t.event }}</span>
                      <span
                        class="rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase"
                        :class="t.enabled ? 'bg-emerald-400/15 text-emerald-400' : 'bg-charcoal-base text-text-muted'"
                      >{{ t.enabled ? l('Enabled', 'Active') : l('Disabled', 'Inactive') }}</span>
                    </div>
                    <div class="mt-1 truncate font-code-inline text-[11px] text-text-muted">
                      {{ t.title_template }} — {{ t.body_template }}
                    </div>
                  </div>
                  <div class="flex shrink-0 items-center gap-3">
                    <button
                      type="button"
                      class="cursor-pointer font-body-sm text-[12px] text-rust-light transition-colors hover:text-amber-spark"
                      @click="editTrigger(t)"
                    >
                      {{ l('Edit', 'Modifier') }}
                    </button>
                    <button
                      type="button"
                      class="cursor-pointer font-body-sm text-[12px] text-text-muted transition-colors hover:text-error"
                      @click="deleteTrigger(t.collection)"
                    >
                      {{ l('Delete', 'Supprimer') }}
                    </button>
                  </div>
                </div>
                <div v-if="!triggers.length" class="rounded bg-code-surface p-3 text-center font-body-sm text-body-sm text-text-muted">
                  {{
                    l('No trigger yet — add one below to push automatically when a document changes.',
                      'Aucun déclencheur — ajoutez-en un ci-dessous pour pousser automatiquement quand un document change.')
                  }}
                </div>
              </div>

              <div class="flex flex-col gap-3 rounded-lg border border-steel-accent/60 bg-code-surface p-3">
                <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div class="flex flex-col gap-1">
                    <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Collection', 'Collection') }}</label>
                    <input
                      v-model="triggerCollection"
                      type="text"
                      :placeholder="l('e.g. orders', 'ex. commandes')"
                      class="rounded-lg border border-steel-accent bg-surface-dim px-3 py-2 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                    >
                  </div>
                  <div class="flex flex-col gap-1">
                    <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Event', 'Événement') }}</label>
                    <select
                      v-model="triggerEvent"
                      class="rounded-lg border border-steel-accent bg-surface-dim px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                    >
                      <option value="created">{{ l('created', 'créé') }}</option>
                      <option value="updated">{{ l('updated', 'modifié') }}</option>
                      <option value="any">{{ l('any', 'les deux') }}</option>
                    </select>
                  </div>
                </div>
                <div class="flex flex-col gap-1">
                  <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Title template', 'Template de titre') }}</label>
                  <input
                    v-model="triggerTitle"
                    type="text"
                    :placeholder="l('New {{collection}}: {{doc_id}}', 'Nouveau {{collection}} : {{doc_id}}')"
                    class="rounded-lg border border-steel-accent bg-surface-dim px-3 py-2 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                  >
                </div>
                <div class="flex flex-col gap-1">
                  <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Body template', 'Template de corps') }}</label>
                  <input
                    v-model="triggerBody"
                    type="text"
                    :placeholder="l('A {{collection}} item was {{event}}', 'Un élément {{collection}} a été {{event}}')"
                    class="rounded-lg border border-steel-accent bg-surface-dim px-3 py-2 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                  >
                </div>

                <div v-if="triggerError" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
                  {{ triggerError }}
                </div>
                <div v-if="triggerSaved" class="rounded bg-emerald-400/10 px-3 py-2 font-body-sm text-body-sm text-emerald-400">
                  ✓ {{ l('Trigger saved', 'Déclencheur enregistré') }}
                </div>

                <button
                  type="button"
                  :disabled="triggerSaving"
                  class="w-fit cursor-pointer rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light disabled:opacity-50"
                  @click="saveTrigger"
                >
                  {{ triggerSaving ? l('Saving…', 'Enregistrement…') : triggers.some((t) => t.collection === triggerCollection.trim()) ? l('Update Trigger', 'Mettre à jour le déclencheur') : l('Add Trigger', 'Ajouter le déclencheur') }}
                </button>
              </div>
            </template>
          </section>
        </div>

        <!-- Credentials (colonne droite) -->
        <section class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md xl:col-span-5">
          <div class="mb-4 flex items-center justify-between">
            <div class="flex items-center gap-2.5">
              <span class="text-[18px] text-rust-light">🔑</span>
              <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Provider Credentials', 'Identifiants des fournisseurs') }}</h2>
            </div>
            <span
              class="font-label-caps text-label-caps"
              :class="credsSaved ? 'text-emerald-400' : 'text-text-muted'"
            >{{ credsSaved ? '✓ ' + l('Saved', 'Enregistré') : l('Secrets sealed', 'Secrets scellés') }}</span>
          </div>

          <div v-if="credsError" class="mb-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
            {{ credsError }}
          </div>

          <!-- APNs -->
          <div class="mb-4 rounded-lg border border-steel-accent/60 bg-code-surface p-3">
            <div class="mb-2 flex items-center justify-between">
              <span class="font-label-md font-semibold text-label-md text-text-primary">🍎 APNs (iOS)</span>
              <span
                class="rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase"
                :class="apnsConfigured ? 'bg-emerald-400/15 text-emerald-400' : 'bg-charcoal-base text-text-muted'"
              >{{ apnsConfigured ? l('Configured', 'Configuré') : l('Not configured', 'Non configuré') }}</span>
            </div>
            <div class="flex flex-col gap-2">
              <textarea
                v-model="apnsP8"
                rows="3"
                :placeholder="l('-----BEGIN PRIVATE KEY----- … (.p8 content)', '-----BEGIN PRIVATE KEY----- … (contenu .p8)')"
                class="w-full rounded border border-steel-accent bg-surface-dim px-2.5 py-1.5 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
              />
              <div class="grid grid-cols-2 gap-2">
                <input
                  v-model="apnsKeyId"
                  type="text"
                  :placeholder="l('Key ID', 'Key ID')"
                  class="rounded border border-steel-accent bg-surface-dim px-2.5 py-1.5 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                >
                <input
                  v-model="apnsTeamId"
                  type="text"
                  :placeholder="l('Team ID', 'Team ID')"
                  class="rounded border border-steel-accent bg-surface-dim px-2.5 py-1.5 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                >
              </div>
            </div>
          </div>

          <!-- FCM -->
          <div class="mb-4 rounded-lg border border-steel-accent/60 bg-code-surface p-3">
            <div class="mb-2 flex items-center justify-between">
              <span class="font-label-md font-semibold text-label-md text-text-primary">🤖 FCM (Android)</span>
              <span
                class="rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase"
                :class="fcmConfigured ? 'bg-emerald-400/15 text-emerald-400' : 'bg-charcoal-base text-text-muted'"
              >{{ fcmConfigured ? l('Configured', 'Configuré') : l('Not configured', 'Non configuré') }}</span>
            </div>
            <textarea
              v-model="fcmJson"
              rows="4"
              :placeholder="l('Service account JSON — {project_id: …}', 'JSON du compte de service — {project_id: …}')"
              class="w-full rounded border border-steel-accent bg-surface-dim px-2.5 py-1.5 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
            />
          </div>

          <button
            type="button"
            :disabled="credsSaving"
            class="w-full cursor-pointer rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light disabled:opacity-50"
            @click="saveCredentials"
          >
            {{ credsSaving ? l('Saving…', 'Enregistrement…') : l('Save Credentials', 'Enregistrer les identifiants') }}
          </button>
          <p class="mt-2 font-body-sm text-[11px] text-text-muted">
            {{
              l('Credentials are encrypted AES-256-GCM with the project key and are never returned in clear.',
                'Les identifiants sont chiffrés AES-256-GCM avec la clé du projet et ne sont jamais renvoyés en clair.')
            }}
          </p>
        </section>
      </div>

      <!-- CLI -->
      <section class="flex flex-col gap-3 rounded-xl border border-steel-accent bg-code-surface p-5">
        <div class="flex items-center gap-2">
          <span class="h-2 w-2 rounded-full bg-amber-spark" />
          <span class="font-label-caps text-label-caps text-text-muted">CLI QUICK-CHECK</span>
        </div>
        <pre class="overflow-x-auto font-code-inline font-body-sm text-body-sm text-text-primary"><span class="text-rust-light">$</span> corten push send --project {{ activeProject?.name || 'my-project' }} --title "…" --body "…" --users usr_1,usr_2</pre>
      </section>
    </template>
  </div>
</template>
