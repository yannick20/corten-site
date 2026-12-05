<script setup lang="ts">
definePageMeta({ layout: 'console' })

const { l } = useI18n()
const { apiBase, authedFetch, activeProject, fetchProjects, isAuthenticated, usage, upgradeModalOpen } = useConsole()

useHead({ title: computed(() => l('Push Notifications — Corten Console', 'Notifications Push — Console Corten')) })

// ---------------------------------------------------------------------------
// Config : VAPID + credentials (statuts réels — secrets jamais en clair)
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

const vapidCopied = ref(false)
async function copyVapid() {
  if (!vapidKey.value) return
  try {
    await navigator.clipboard.writeText(vapidKey.value)
    vapidCopied.value = true
    setTimeout(() => (vapidCopied.value = false), 1500)
  } catch { /* clipboard indisponible */ }
}

// ---------------------------------------------------------------------------
// Composer : titre / corps / deep link / users → curl honnête
// ---------------------------------------------------------------------------
const sendTitle = ref('')
const sendBody = ref('')
const sendDeepLink = ref('')
const sendUsers = ref('')

const maxPushes = computed(() => usage.value?.max_pushes ?? 50_000)
const pushesSent = computed(() => usage.value?.pushes ?? 0)
const pushPercent = computed(() => Math.min((pushesSent.value / maxPushes.value) * 100, 100))

const sendCurl = computed(() => {
  const users = sendUsers.value.trim()
    ? sendUsers.value.split(/[,\s]+/).filter(Boolean).map((u) => `"${u}"`).join(', ')
    : `<${l('user uuids', 'uuids utilisateurs')}>`
  const data: Record<string, string> = {}
  if (sendDeepLink.value.trim()) data.url = sendDeepLink.value.trim()
  const payload = JSON.stringify({
    user_ids: [users],
    title: sendTitle.value || l('Hello from Corten', 'Bonjour depuis Corten'),
    body: sendBody.value || l('Your first push notification', 'Votre première notification push'),
    data,
  }, null, 2).split('\n').join('\n  ')
  return `curl -X POST https://api.corten.dev/v1/push \\\n  -H "Authorization: Bearer <api_key>" \\\n  -H "Content-Type: application/json" \\\n  -d '${payload}'`
})
const sendCopied = ref(false)
async function copySendCurl() {
  try {
    await navigator.clipboard.writeText(sendCurl.value)
    sendCopied.value = true
    setTimeout(() => (sendCopied.value = false), 1500)
  } catch { /* clipboard indisponible */ }
}

// ---------------------------------------------------------------------------
// Credentials APNs / FCM (révélation à la demande — secrets jamais relus)
// ---------------------------------------------------------------------------
const showApnsForm = ref(false)
const showFcmForm = ref(false)
const apnsP8 = ref('')
const apnsKeyId = ref('')
const apnsTeamId = ref('')
const fcmJson = ref('')
const credsSaving = ref(false)
const credsError = ref<string | null>(null)
const credsSaved = ref(false)

function toggleApnsForm() {
  showApnsForm.value = !showApnsForm.value
  if (showFcmForm.value) showFcmForm.value = false
  credsError.value = null
}

function toggleFcmForm() {
  showFcmForm.value = !showFcmForm.value
  if (showApnsForm.value) showApnsForm.value = false
  credsError.value = null
}

async function saveCredentials() {
  credsError.value = null
  credsSaved.value = false
  if (!activeProject.value) return
  credsSaving.value = true
  try {
    const body: any = {}
    if (showApnsForm.value) {
      if (!apnsP8.value.trim() || !apnsKeyId.value.trim() || !apnsTeamId.value.trim()) {
        credsError.value = l('.p8 content, Key ID and Team ID are required.', 'Contenu .p8, Key ID et Team ID sont requis.')
        return
      }
      body.apns = { p8_content: apnsP8.value.trim(), key_id: apnsKeyId.value.trim(), team_id: apnsTeamId.value.trim() }
    }
    if (showFcmForm.value) {
      try {
        body.fcm = { service_account_json: JSON.parse(fcmJson.value) }
      } catch {
        credsError.value = l('FCM service account must be valid JSON.', 'Le compte de service FCM doit être un JSON valide.')
        return
      }
    }
    if (!Object.keys(body).length) {
      credsError.value = l('Nothing to save — open a provider form first.', 'Rien à enregistrer — ouvrez d’abord un formulaire de fournisseur.')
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
    showApnsForm.value = false
    showFcmForm.value = false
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
// Déclencheurs par règle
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

const cliCommand = computed(() =>
  `corten push send --project ${activeProject.value?.name || 'my-project'} --title "…" --users usr_1,usr_2`,
)
const cliCopied = ref(false)
async function copyCli() {
  try {
    await navigator.clipboard.writeText(cliCommand.value)
    cliCopied.value = true
    setTimeout(() => (cliCopied.value = false), 1500)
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
        <span class="rounded border border-steel-accent bg-charcoal-surface px-2 py-0.5 font-label-caps text-label-caps uppercase text-text-muted">
          {{ (usage?.plan_code ?? 'free').toUpperCase() }} {{ l('PLAN', 'PLAN') }}
        </span>
      </div>
      <p class="max-w-2xl font-body-md text-body-md text-text-muted">
        {{
          l('Send real-time push notifications across iOS (APNs), Android (FCM), and Web Push (VAPID) for',
            'Envoyez des notifications push temps réel sur iOS (APNs), Android (FCM) et Web Push (VAPID) pour')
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

    <!-- Self-hosted : module non compilé -->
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

      <!-- 2. KPI Cards (4) -->
      <section class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" :aria-label="l('Push Notification Metrics', 'Métriques des notifications push')">
        <!-- Push envoyés / quota -->
        <div class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-5">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Push sent (24h)', 'Push envoyés (24h)') }}</span>
            <span class="text-[16px] text-rust-light">📤</span>
          </div>
          <div class="flex items-baseline gap-2">
            <span class="font-code-inline font-headline-md text-headline-md text-text-primary">{{ pushesSent.toLocaleString() }}</span>
            <span class="font-code-inline font-body-sm text-body-sm text-text-muted">/ {{ maxPushes.toLocaleString() }}</span>
          </div>
          <div class="flex flex-col gap-1.5">
            <div class="h-1.5 w-full overflow-hidden rounded-full bg-charcoal-surface">
              <div
                class="h-full rounded-full transition-all duration-300"
                :class="pushPercent >= 75 ? 'bg-amber-spark' : 'bg-rust-core'"
                :style="{ width: `${Math.max(pushPercent, 1.5)}%` }"
              />
            </div>
            <span class="font-code-inline font-body-sm text-body-sm text-amber-spark">{{ pushPercent.toFixed(1) }}% {{ l('quota used', 'du quota utilisé') }}</span>
          </div>
        </div>
        <!-- Web Push VAPID -->
        <div class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-5">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">Web Push (VAPID)</span>
            <span class="text-[16px] text-amber-spark">🌐</span>
          </div>
          <div class="flex items-baseline gap-2">
            <span
              class="font-code-inline font-headline-md text-headline-md"
              :class="vapidKey ? 'text-emerald-400' : 'text-text-muted'"
            >{{ vapidKey ? l('Active', 'Actif') : l('—', '—') }}</span>
          </div>
          <span class="font-body-sm text-body-sm text-text-muted">{{ l('Keys auto-provisioned per project', 'Clés auto-provisionnées par projet') }}</span>
        </div>
        <!-- APNs -->
        <div class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-5">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">APNs (iOS)</span>
            <span class="text-[16px] text-rust-light">🍎</span>
          </div>
          <div class="flex items-baseline gap-2">
            <span
              class="font-code-inline font-headline-md text-headline-md"
              :class="apnsConfigured ? 'text-emerald-400' : 'text-text-muted'"
            >{{ apnsConfigured ? l('Configured', 'Configuré') : l('Not set', 'Non configuré') }}</span>
          </div>
          <span class="font-body-sm text-body-sm text-text-muted">.p8 {{ l('auth key — sealed', 'clé d’auth — scellée') }}</span>
        </div>
        <!-- FCM -->
        <div class="flex flex-col justify-between gap-3 rounded-xl border border-steel-accent bg-surface-container-low p-5">
          <div class="flex items-center justify-between">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">FCM (Android)</span>
            <span class="text-[16px] text-amber-spark">🤖</span>
          </div>
          <div class="flex items-baseline gap-2">
            <span
              class="font-code-inline font-headline-md text-headline-md"
              :class="fcmConfigured ? 'text-emerald-400' : 'text-text-muted'"
            >{{ fcmConfigured ? l('Configured', 'Configuré') : l('Not set', 'Non configuré') }}</span>
          </div>
          <span class="font-body-sm text-body-sm text-text-muted">{{ l('service account — sealed', 'compte de service — scellé') }}</span>
        </div>
      </section>

      <!-- 3. Deux colonnes : Composer (gauche) + Credentials (droite) -->
      <div class="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <!-- Composer -->
        <div class="overflow-hidden rounded-xl border border-steel-accent bg-surface-container-low lg:col-span-7">
          <div class="flex items-center justify-between border-b border-steel-accent bg-charcoal-base px-6 py-4">
            <div class="flex items-center gap-2.5">
              <span class="text-[16px] text-rust-light">✏️</span>
              <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Notification Composer', 'Compositeur de notification') }}</h2>
            </div>
            <span class="flex items-center gap-1.5 rounded-full border border-steel-accent bg-surface px-2.5 py-0.5 font-label-caps text-label-caps text-amber-spark">
              <span class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
              LIVE SYNC
            </span>
          </div>
          <div class="flex flex-col gap-5 p-6">
            <div class="flex flex-col gap-1.5">
              <label class="font-label-md text-label-md text-text-primary" for="push-title">{{ l('Notification Title', 'Titre de la notification') }}</label>
              <input
                id="push-title"
                v-model="sendTitle"
                type="text"
                :placeholder="l('Order #4092 Shipped', 'Commande #4092 expédiée')"
                class="w-full rounded-lg border border-steel-accent bg-charcoal-base px-3.5 py-2 font-body-md text-body-md text-text-primary focus:border-rust-core focus:outline-none focus:ring-1 focus:ring-rust-core"
              >
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="font-label-md text-label-md text-text-primary" for="push-body">{{ l('Message Body', 'Corps du message') }}</label>
              <textarea
                id="push-body"
                v-model="sendBody"
                rows="3"
                :placeholder="l('Your package is out for delivery.', 'Votre colis est en cours de livraison.')"
                class="w-full resize-none rounded-lg border border-steel-accent bg-charcoal-base px-3.5 py-2 font-body-md text-body-md text-text-primary focus:border-rust-core focus:outline-none focus:ring-1 focus:ring-rust-core"
              />
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="font-label-md text-label-md text-text-primary" for="push-deeplink">{{ l('Deep Link / URL', 'Lien profond / URL') }}</label>
              <input
                id="push-deeplink"
                v-model="sendDeepLink"
                type="text"
                placeholder="corten://orders/4092"
                class="w-full rounded-lg border border-steel-accent bg-charcoal-base px-3.5 py-2 font-code-inline font-body-sm text-body-sm text-amber-spark focus:border-rust-core focus:outline-none focus:ring-1 focus:ring-rust-core"
              >
            </div>
            <div class="flex flex-col gap-2">
              <span class="font-label-md text-label-md text-text-primary">{{ l('Target User IDs', 'Utilisateurs cibles') }}</span>
              <input
                v-model="sendUsers"
                type="text"
                :placeholder="l('usr_1, usr_2 (comma-separated) — targeted users', 'usr_1, usr_2 (séparés par des virgules) — utilisateurs ciblés')"
                class="w-full rounded-lg border border-steel-accent bg-charcoal-base px-3.5 py-2 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
              >
              <span class="font-body-sm text-[11px] text-text-muted">
                {{
                  l('Delivered to every registered device (iOS / Android / Web) of the targeted users.',
                    'Livrée sur tous les appareils enregistrés (iOS / Android / Web) des utilisateurs ciblés.')
                }}
              </span>
            </div>
            <!-- curl généré -->
            <div class="overflow-hidden rounded-lg border border-steel-accent bg-code-surface">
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
              <pre class="max-h-40 overflow-auto p-3 font-code-inline text-code-inline text-text-primary">{{ sendCurl }}</pre>
            </div>
          </div>
        </div>

        <!-- Credentials -->
        <div class="overflow-hidden rounded-xl border border-steel-accent bg-surface-container-low lg:col-span-5">
          <div class="flex items-center justify-between border-b border-steel-accent bg-charcoal-base px-6 py-4">
            <div class="flex items-center gap-2.5">
              <span class="text-[16px] text-amber-spark">🔑</span>
              <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Push Credentials & Keys', 'Identifiants & Clés Push') }}</h2>
            </div>
            <span class="font-label-caps text-label-caps text-text-muted">{{ l('ENCRYPTED', 'CHIFFRÉ') }}</span>
          </div>
          <div class="flex flex-col gap-4 p-6">
            <div v-if="credsError" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
              {{ credsError }}
            </div>
            <div v-if="credsSaved" class="rounded bg-emerald-400/10 px-3 py-2 font-body-sm text-body-sm text-emerald-400">
              ✓ {{ l('Credentials saved', 'Identifiants enregistrés') }}
            </div>

            <!-- APNs -->
            <div class="flex flex-col gap-3 rounded-lg border border-steel-accent bg-charcoal-base p-4">
              <div class="flex items-center justify-between">
                <span class="font-label-md font-semibold text-label-md text-text-primary">APNs (.p8 {{ l('Auth Key', 'clé d’auth') }})</span>
                <span
                  class="rounded-full border px-2 py-0.5 font-label-caps text-[10px] uppercase"
                  :class="apnsConfigured ? 'border-amber-spark/40 bg-amber-spark/15 text-amber-spark' : 'border-steel-accent bg-surface-dim text-text-muted'"
                >{{ apnsConfigured ? l('Active', 'Actif') : l('Not set', 'Non configuré') }}</span>
              </div>
              <div v-if="apnsConfigured" class="grid grid-cols-2 gap-2 font-body-sm text-body-sm">
                <div>
                  <span class="block text-text-muted">Key ID</span>
                  <span class="font-code-inline text-text-primary">••••••••</span>
                </div>
                <div>
                  <span class="block text-text-muted">Team ID</span>
                  <span class="font-code-inline text-text-primary">••••••••</span>
                </div>
              </div>
              <button
                type="button"
                class="w-fit cursor-pointer rounded-lg border border-steel-accent bg-charcoal-surface/60 px-3 py-1.5 font-label-md text-label-md text-text-primary transition-colors hover:border-rust-core"
                @click="toggleApnsForm"
              >
                {{ showApnsForm ? l('Close form', 'Fermer le formulaire') : l('Update .p8', 'Mettre à jour le .p8') }}
              </button>
              <div v-if="showApnsForm" class="flex flex-col gap-2">
                <textarea
                  v-model="apnsP8"
                  rows="3"
                  :placeholder="l('-----BEGIN PRIVATE KEY----- …', '-----BEGIN PRIVATE KEY----- …')"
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
            <div class="flex flex-col gap-3 rounded-lg border border-steel-accent bg-charcoal-base p-4">
              <div class="flex items-center justify-between">
                <span class="font-label-md font-semibold text-label-md text-text-primary">FCM (Firebase)</span>
                <span
                  class="rounded-full border px-2 py-0.5 font-label-caps text-[10px] uppercase"
                  :class="fcmConfigured ? 'border-amber-spark/40 bg-amber-spark/15 text-amber-spark' : 'border-steel-accent bg-surface-dim text-text-muted'"
                >{{ fcmConfigured ? l('Active', 'Actif') : l('Not set', 'Non configuré') }}</span>
              </div>
              <div v-if="fcmConfigured" class="font-body-sm text-body-sm">
                <span class="block text-text-muted">{{ l('Service Account', 'Compte de service') }}</span>
                <span class="font-code-inline text-text-primary">••••••••.json</span>
              </div>
              <button
                type="button"
                class="w-fit cursor-pointer rounded-lg border border-steel-accent bg-charcoal-surface/60 px-3 py-1.5 font-label-md text-label-md text-text-primary transition-colors hover:border-rust-core"
                @click="toggleFcmForm"
              >
                {{ showFcmForm ? l('Close form', 'Fermer le formulaire') : fcmConfigured ? l('Rotate service account', 'Rotation du compte de service') : l('Add service account JSON', 'Ajouter le JSON du compte de service') }}
              </button>
              <div v-if="showFcmForm" class="flex flex-col gap-2">
                <textarea
                  v-model="fcmJson"
                  rows="4"
                  :placeholder="l('Service account JSON — {project_id: …}', 'JSON du compte de service — {project_id: …}')"
                  class="w-full rounded border border-steel-accent bg-surface-dim px-2.5 py-1.5 font-code-inline font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
                />
              </div>
            </div>

            <!-- Web Push VAPID -->
            <div class="flex flex-col gap-3 rounded-lg border border-steel-accent bg-charcoal-base p-4">
              <div class="flex items-center justify-between">
                <span class="font-label-md font-semibold text-label-md text-text-primary">Web Push (VAPID)</span>
                <span class="rounded-full border border-amber-spark/40 bg-amber-spark/15 px-2 py-0.5 font-label-caps text-[10px] uppercase text-amber-spark">{{ l('Active', 'Actif') }}</span>
              </div>
              <div class="font-body-sm text-body-sm">
                <span class="mb-1 block text-text-muted">{{ l('Public Key', 'Clé publique') }}</span>
                <div class="flex items-center justify-between gap-2 rounded border border-steel-accent bg-code-surface px-3 py-1.5">
                  <span class="truncate font-code-inline font-body-sm text-body-sm text-amber-spark">{{ vapidKey || '…' }}</span>
                  <button
                    type="button"
                    class="shrink-0 cursor-pointer text-text-muted transition-colors hover:text-amber-spark"
                    :title="l('Copy Public Key', 'Copier la clé publique')"
                    @click="copyVapid"
                  >
                    {{ vapidCopied ? '✓' : '⧉' }}
                  </button>
                </div>
                <p class="mt-1.5 font-body-sm text-[11px] text-text-muted">
                  {{ l('Auto-provisioned per project — used by the Service Worker.', 'Auto-provisionnée par projet — utilisée par le Service Worker.') }}
                </p>
              </div>
            </div>

            <!-- Enregistrer (visible si un formulaire est ouvert) -->
            <button
              v-if="showApnsForm || showFcmForm"
              type="button"
              :disabled="credsSaving"
              class="w-full cursor-pointer rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light disabled:opacity-50"
              @click="saveCredentials"
            >
              {{ credsSaving ? l('Saving…', 'Enregistrement…') : l('Save Credentials', 'Enregistrer les identifiants') }}
            </button>
          </div>
        </div>
      </div>

      <!-- 4. Déclencheurs par règle -->
      <section class="rounded-xl border border-steel-accent bg-surface-container-low shadow-md">
        <div class="flex items-center justify-between border-b border-steel-accent px-6 py-4">
          <div class="flex items-center gap-2.5">
            <span class="text-[16px] text-amber-spark">⚡</span>
            <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Rule-based Triggers', 'Déclencheurs par règle') }}</h2>
          </div>
          <span class="font-body-sm text-body-sm text-text-muted">
            {{ l('Push automatically when a document changes', 'Pousser automatiquement quand un document change') }}
          </span>
        </div>
        <div class="p-6">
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

            <div class="flex flex-col gap-3 rounded-lg border border-steel-accent/60 bg-code-surface p-4">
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
        </div>
      </section>

      <!-- 5. Bas : historique honnête + CLI -->
      <section class="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div class="flex flex-col overflow-hidden rounded-xl border border-steel-accent bg-surface-container-low lg:col-span-7">
          <div class="flex items-center justify-between border-b border-steel-accent px-6 py-4">
            <div class="flex items-center gap-2.5">
              <span class="text-[16px] text-rust-light">🕘</span>
              <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Delivery History', 'Historique de livraison') }}</h2>
            </div>
            <span class="font-body-sm text-body-sm text-text-muted">{{ l('V1 — fire-and-forget dispatch', 'V1 — envoi sans accusé') }}</span>
          </div>
          <div class="p-6 text-center font-body-sm text-body-sm text-text-muted">
            {{
              l('Delivery history (sent / delivered counters, per-campaign tracking) ships with the billing release (Stripe V2). Pushes are dispatched immediately through APNs, FCM and Web Push.',
                'L’historique de livraison (compteurs envoyés / livrés, suivi par campagne) arrive avec la release facturation (Stripe V2). Les pushes sont envoyés immédiatement via APNs, FCM et Web Push.')
            }}
          </div>
        </div>

        <div class="flex flex-col justify-between gap-4 rounded-xl border border-steel-accent bg-surface-container-low p-5 lg:col-span-5">
          <div class="flex items-center justify-between border-b border-steel-accent/60 pb-3">
            <div class="flex items-center gap-2.5">
              <span class="text-[16px] text-amber-spark">⌨</span>
              <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('CLI Quick-Send', 'Envoi rapide CLI') }}</h2>
            </div>
            <span class="font-code-inline font-body-sm text-body-sm text-text-muted">corten-cli</span>
          </div>
          <div class="flex items-center justify-between gap-2 rounded-lg border border-steel-accent bg-code-surface px-3 py-2.5">
            <code class="truncate font-code-inline font-body-sm text-body-sm text-text-primary">{{ cliCommand }}</code>
            <button
              type="button"
              class="shrink-0 cursor-pointer rounded p-1 font-code-inline text-[12px] text-text-muted transition-colors hover:text-amber-spark"
              :title="l('Copy', 'Copier')"
              @click="copyCli"
            >
              {{ cliCopied ? '✓' : '⧉' }}
            </button>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>
