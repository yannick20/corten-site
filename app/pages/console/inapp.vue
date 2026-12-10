<script setup lang="ts">
definePageMeta({ layout: 'console' })

const { l, locale } = useI18n()
const { apiBase, authedFetch } = useConsole()

useHead({ title: computed(() => l('In-App Messaging — Corten', 'In-App Messaging — Corten')) })

interface Campaign {
  id: string
  name: string
  trigger: { type: string; collection?: string; op?: string }
  audience: { all?: boolean; user_ids?: string[] }
  content: { title: string; body: string; cta_label?: string; cta_url?: string; layout?: string }
  frequency_cap: number
  active: boolean
  created_at: string
  impressions: number
  clicks: number
}

const projects = ref<{ id: string; name: string }[]>([])
const projectId = ref('')
const campaigns = ref<Campaign[]>([])
const loading = ref(false)
const error = ref<string | null>(null)

const showCreate = ref(false)
const newName = ref('')
const newTriggerType = ref<'app_open' | 'event'>('app_open')
const newCollection = ref('')
const newOp = ref('created')
const newAudience = ref<'all' | 'user_ids'>('all')
const newUserIds = ref('')
const newTitle = ref('')
const newBody = ref('')
const newCtaLabel = ref('')
const newCtaUrl = ref('')
const newCap = ref(1)
const creating = ref(false)

async function loadProjects() {
  try {
    const res = await authedFetch(`${apiBase.value}/console/projects`)
    if (res.ok) {
      projects.value = (await res.json())?.data ?? []
      if (projects.value.length) projectId.value = projects.value[0].id
    }
  } catch {
    error.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  }
}

async function loadCampaigns() {
  if (!projectId.value) return
  loading.value = true
  error.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/inapp?project=${projectId.value}`)
    campaigns.value = res.ok ? ((await res.json())?.data ?? []) : []
    if (!res.ok) error.value = `HTTP ${res.status}`
  } catch {
    error.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    loading.value = false
  }
}
watch(projectId, loadCampaigns)
onMounted(loadProjects)

async function createCampaign() {
  creating.value = true
  error.value = null
  try {
    const trigger =
      newTriggerType.value === 'app_open'
        ? { type: 'app_open' }
        : { type: 'event', collection: newCollection.value.trim(), op: newOp.value }
    const audience =
      newAudience.value === 'all'
        ? { all: true }
        : { user_ids: newUserIds.value.split(',').map((u) => u.trim()).filter(Boolean) }
    const content: Record<string, unknown> = {
      title: newTitle.value.trim(),
      body: newBody.value.trim(),
      layout: 'card',
    }
    if (newCtaLabel.value.trim()) content.cta_label = newCtaLabel.value.trim()
    if (newCtaUrl.value.trim()) content.cta_url = newCtaUrl.value.trim()

    const res = await authedFetch(`${apiBase.value}/console/inapp?project=${projectId.value}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newName.value.trim(),
        trigger,
        audience,
        content,
        frequency_cap: newCap.value,
      }),
    })
    if (res.status === 201) {
      showCreate.value = false
      newName.value = newTitle.value = newBody.value = newCtaLabel.value = newCtaUrl.value = ''
      newUserIds.value = ''
      await loadCampaigns()
    } else {
      const b = (await res.json()) as { message?: string }
      error.value = b.message ?? `HTTP ${res.status}`
    }
  } catch {
    error.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    creating.value = false
  }
}

async function toggleCampaign(c: Campaign) {
  error.value = null
  try {
    const res = await authedFetch(
      `${apiBase.value}/console/inapp/${c.id}/toggle?project=${projectId.value}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !c.active }),
      },
    )
    if (res.ok || res.status === 204) await loadCampaigns()
    else error.value = `HTTP ${res.status}`
  } catch {
    error.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  }
}

async function deleteCampaign(c: Campaign) {
  error.value = null
  try {
    const res = await authedFetch(
      `${apiBase.value}/console/inapp/${c.id}?project=${projectId.value}`,
      { method: 'DELETE' },
    )
    if (res.ok || res.status === 204) await loadCampaigns()
    else error.value = `HTTP ${res.status}`
  } catch {
    error.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  }
}

function triggerLabel(c: Campaign) {
  if (c.trigger?.type === 'app_open') return l('App open', 'Ouverture de l’app')
  return `${c.trigger?.collection}:${c.trigger?.op ?? '*'}`
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString(locale.value === 'fr' ? 'fr-FR' : 'en-US')
}
</script>

<template>
  <div class="flex flex-col gap-space-md">
    <header class="flex flex-wrap items-center justify-between gap-space-md">
      <div>
        <h1 class="font-headline-lg text-headline-lg text-text-primary">In-App Messaging</h1>
        <p class="font-body-sm text-body-sm text-text-muted">
          {{ l('Targeted in-app campaigns (cards/banners) — no notification permission required.', 'Campagnes ciblées affichées dans l’app (cartes/bannières) — sans permission notifications.') }}
        </p>
      </div>
      <div class="flex items-center gap-space-sm">
        <select
          v-model="projectId"
          class="rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-body-sm text-body-sm text-on-surface outline-none focus:border-amber-spark"
        >
          <option v-for="p in projects" :key="p.id" :value="p.id">{{ p.name }}</option>
        </select>
        <button
          type="button"
          class="cursor-pointer rounded-lg bg-primary px-space-md py-space-xs font-label-md text-label-md text-on-primary transition-opacity hover:opacity-90 disabled:opacity-50"
          :disabled="!projectId"
          @click="showCreate = true"
        >
          + {{ l('New campaign', 'Nouvelle campagne') }}
        </button>
      </div>
    </header>

    <p v-if="error" class="rounded bg-error-container/40 px-space-sm py-space-xs font-body-sm text-body-sm text-error">{{ error }}</p>

    <div v-if="loading" class="font-body-md text-body-md text-text-muted">…</div>
    <div v-else-if="!campaigns.length" class="rounded-xl border border-dashed border-steel-accent p-space-xl text-center">
      <p class="font-body-md text-body-md text-text-muted">
        {{ l('No campaign yet — create one to target your users in-app.', 'Aucune campagne — créez-en une pour cibler vos utilisateurs in-app.') }}
      </p>
    </div>

    <div v-else class="flex flex-col gap-space-sm">
      <div
        v-for="c in campaigns"
        :key="c.id"
        class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-md shadow-sm"
      >
        <div class="flex flex-wrap items-start justify-between gap-space-sm">
          <div class="min-w-0">
            <p class="flex items-center gap-2 font-label-md text-label-md text-on-surface">
              {{ c.name }}
              <span
                class="rounded-full px-2 py-0.5 font-label-caps text-label-caps"
                :class="c.active ? 'bg-emerald-900/40 text-emerald-400' : 'bg-surface-container-high text-text-muted'"
              >
                {{ c.active ? l('Active', 'Active') : l('Paused', 'En pause') }}
              </span>
            </p>
            <p class="mt-0.5 font-body-sm text-body-sm text-text-muted">
              <span class="rounded bg-surface-container-high px-1.5 py-0.5 font-code-inline text-code-inline text-amber-spark">{{ triggerLabel(c) }}</span>
              · {{ l('Cap', 'Plafond') }} {{ c.frequency_cap || '∞' }} · {{ fmtDate(c.created_at) }}
            </p>
            <p class="mt-1 font-body-sm text-body-sm text-on-surface-variant">
              <strong class="text-text-primary">{{ c.content?.title }}</strong> — {{ c.content?.body }}
              <template v-if="c.content?.cta_label"> · <span class="text-amber-spark">{{ c.content.cta_label }}</span></template>
            </p>
          </div>
          <div class="flex items-center gap-space-sm">
            <div class="text-right font-body-sm text-body-sm">
              <span class="font-code-inline text-code-inline text-primary">{{ c.impressions }}</span>
              <span class="text-text-muted">{{ l('impr.', 'impr.') }}</span>
              ·
              <span class="font-code-inline text-code-inline text-emerald-400">{{ c.clicks }}</span>
              <span class="text-text-muted">{{ l('clicks', 'clics') }}</span>
            </div>
            <button
              type="button"
              class="cursor-pointer rounded-lg border border-steel-accent px-2 py-1 font-label-sm text-label-sm text-on-surface-variant hover:text-on-surface"
              @click="toggleCampaign(c)"
            >
              {{ c.active ? l('Pause', 'Mettre en pause') : l('Resume', 'Reprendre') }}
            </button>
            <button
              type="button"
              class="cursor-pointer rounded-lg border border-error/50 px-2 py-1 font-label-sm text-label-sm text-error hover:bg-error-container/30"
              @click="deleteCampaign(c)"
            >
              {{ l('Delete', 'Supprimer') }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal création -->
    <Teleport to="body">
      <div
        v-if="showCreate"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-space-lg"
        @click.self="showCreate = false"
      >
        <div class="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-xl">
          <h2 class="mb-space-sm font-headline-md text-headline-md text-text-primary">
            {{ l('New in-app campaign', 'Nouvelle campagne in-app') }}
          </h2>
          <div class="flex flex-col gap-space-sm">
            <label class="font-label-sm text-label-sm text-text-muted">{{ l('Name', 'Nom') }}</label>
            <input
              v-model="newName"
              class="rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-body-sm text-body-sm text-on-surface outline-none focus:border-amber-spark"
            />

            <label class="font-label-sm text-label-sm text-text-muted">{{ l('Trigger', 'Déclencheur') }}</label>
            <select
              v-model="newTriggerType"
              class="rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-body-sm text-body-sm text-on-surface outline-none focus:border-amber-spark"
            >
              <option value="app_open">{{ l('App open', 'Ouverture de l’app') }}</option>
              <option value="event">{{ l('Data event', 'Événement data') }}</option>
            </select>
            <div v-if="newTriggerType === 'event'" class="flex gap-space-sm">
              <input
                v-model="newCollection"
                :placeholder="l('Collection (e.g. orders)', 'Collection (ex. orders)')"
                class="w-1/2 rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-code-inline text-code-inline text-on-surface outline-none focus:border-amber-spark"
              />
              <select
                v-model="newOp"
                class="w-1/2 rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-body-sm text-body-sm text-on-surface outline-none focus:border-amber-spark"
              >
                <option value="created">created</option>
                <option value="updated">updated</option>
                <option value="deleted">deleted</option>
                <option value="*">*</option>
              </select>
            </div>

            <label class="font-label-sm text-label-sm text-text-muted">{{ l('Audience', 'Audience') }}</label>
            <select
              v-model="newAudience"
              class="rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-body-sm text-body-sm text-on-surface outline-none focus:border-amber-spark"
            >
              <option value="all">{{ l('All users', 'Tous les utilisateurs') }}</option>
              <option value="user_ids">{{ l('Specific users (comma-separated IDs)', 'Utilisateurs spécifiques (IDs, virgules)') }}</option>
            </select>
            <input
              v-if="newAudience === 'user_ids'"
              v-model="newUserIds"
              class="rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-code-inline text-code-inline text-on-surface outline-none focus:border-amber-spark"
            />

            <label class="font-label-sm text-label-sm text-text-muted">{{ l('Content', 'Contenu') }}</label>
            <input
              v-model="newTitle"
              :placeholder="l('Title', 'Titre')"
              class="rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-body-sm text-body-sm text-on-surface outline-none focus:border-amber-spark"
            />
            <input
              v-model="newBody"
              :placeholder="l('Body', 'Corps')"
              class="rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-body-sm text-body-sm text-on-surface outline-none focus:border-amber-spark"
            />
            <div class="flex gap-space-sm">
              <input
                v-model="newCtaLabel"
                :placeholder="l('CTA label (optional)', 'Libellé CTA (facultatif)')"
                class="w-1/2 rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-body-sm text-body-sm text-on-surface outline-none focus:border-amber-spark"
              />
              <input
                v-model="newCtaUrl"
                placeholder="https://…"
                class="w-1/2 rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-code-inline text-code-inline text-on-surface outline-none focus:border-amber-spark"
              />
            </div>

            <label class="font-label-sm text-label-sm text-text-muted">
              {{ l('Frequency cap (impressions per user, 0 = unlimited)', 'Plafond de fréquence (impressions par user, 0 = illimité)') }}
            </label>
            <input
              v-model.number="newCap"
              type="number"
              min="0"
              class="w-24 rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-code-inline text-code-inline text-on-surface outline-none focus:border-amber-spark"
            />

            <button
              type="button"
              :disabled="creating || !newName.trim() || !newTitle.trim() || !newBody.trim()"
              class="mt-1 cursor-pointer rounded-lg bg-primary px-space-md py-space-xs font-label-md text-label-md text-on-primary disabled:opacity-50"
              @click="createCampaign"
            >
              {{ creating ? '…' : l('Create', 'Créer') }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
