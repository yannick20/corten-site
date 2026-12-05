<script setup lang="ts">
definePageMeta({ layout: 'admin' })

const { l } = useI18n()
const { apiBase, authedFetch } = useConsole()

useHead({ title: computed(() => l('Admin Dashboard — Corten Admin', 'Tableau de bord Admin — Admin Corten')) })

interface AdminStats {
  developers: number
  projects: number
  archived_projects: number
  users: number
  conversations: number
  messages: number
  pending_kyc: number
  active_subscriptions: number
  mrr_cents: number
}

const stats = ref<AdminStats | null>(null)
const error = ref<string | null>(null)
const loading = ref(false)

async function loadStats() {
  loading.value = true
  error.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/admin/stats`)
    if (res.ok) stats.value = (await res.json())?.data ?? null
    else error.value = `HTTP ${res.status}`
  } catch {
    error.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    loading.value = false
  }
}
onMounted(loadStats)

const cards = computed(() => [
  { label: l('Developers', 'Développeurs'), value: stats.value?.developers ?? 0, icon: '👥', to: '/console/admin/developers', hint: '' },
  { label: l('Projects', 'Projets'), value: stats.value?.projects ?? 0, icon: '▦', to: '/console/admin/projects', hint: `${stats.value?.archived_projects ?? 0} ${l('archived', 'archivés')}` },
  { label: l('End users', 'Users finaux'), value: stats.value?.users ?? 0, icon: '👤', to: '', hint: '' },
  { label: l('Pending KYC', 'KYC en attente'), value: stats.value?.pending_kyc ?? 0, icon: '🪪', to: '/console/admin/kyc', hint: stats.value?.pending_kyc ? l('to review', 'à examiner') : l('all clear', 'rien à faire') },
  { label: l('Conversations', 'Conversations'), value: stats.value?.conversations ?? 0, icon: '💬', to: '', hint: `${stats.value?.messages ?? 0} ${l('messages', 'messages')}` },
  { label: l('Active subscriptions', 'Abonnements actifs'), value: stats.value?.active_subscriptions ?? 0, icon: '💳', to: '/console/admin/subscriptions', hint: '' },
  { label: 'MRR', value: stats.value?.mrr_cents ?? 0, icon: '💰', to: '/console/admin/subscriptions', hint: l('monthly recurring', 'revenu récurrent mensuel') },
])

function fmtMoney(cents: number) {
  return `${(cents / 100).toLocaleString('fr-FR')} XAF`
}
function num(n: number) {
  return n.toLocaleString('fr-FR')
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- 1. Page Header -->
    <section class="flex flex-col gap-1.5">
      <div class="flex flex-wrap items-center gap-3">
        <span class="font-code-inline text-[22px] text-amber-spark">◧</span>
        <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Admin Dashboard', 'Tableau de bord Admin') }}</h1>
        <span class="rounded border border-steel-accent bg-code-surface px-2 py-0.5 font-code-inline text-[11px] text-text-muted">/console/admin/stats</span>
      </div>
      <p class="max-w-2xl font-body-md text-body-md text-text-muted">
        {{
          l('Platform-wide counters — developers, projects, end users, messaging activity, KYC queue and subscriptions.',
            'Compteurs globaux de la plateforme — développeurs, projets, users finaux, activité messagerie, file KYC et abonnements.')
        }}
      </p>
    </section>

    <div v-if="error" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">{{ error }}</div>
    <div v-if="loading && !stats" class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg text-center font-body-sm text-body-sm text-text-muted">
      {{ l('Loading…', 'Chargement…') }}
    </div>

    <!-- 2. KPI cards -->
    <section v-if="stats" class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" :aria-label="l('Platform metrics', 'Métriques plateforme')">
      <component
        :is="c.to ? 'NuxtLink' : 'div'"
        v-for="c in cards"
        :key="c.label"
        :to="c.to || undefined"
        class="flex flex-col justify-between gap-2 rounded-xl border border-steel-accent bg-charcoal-surface p-4"
        :class="c.to ? 'cursor-pointer transition-colors hover:border-amber-spark/60' : ''"
      >
        <div class="flex items-center justify-between">
          <span class="font-label-caps text-label-caps text-text-muted">{{ c.label }}</span>
          <span class="text-[16px] text-amber-spark">{{ c.icon }}</span>
        </div>
        <div class="font-code-inline font-headline-md text-headline-md text-text-primary">
          {{ c.label === 'MRR' ? fmtMoney(c.value) : num(c.value) }}
        </div>
        <span v-if="c.hint" class="font-body-sm text-[11px] text-text-muted">{{ c.hint }}</span>
      </component>
    </section>

    <!-- 3. Accès rapides -->
    <section v-if="stats" class="flex flex-wrap gap-3">
      <NuxtLink
        v-for="q in [
          { to: '/console/admin/kyc', label: l('Review KYC dossiers', 'Examiner les dossiers KYC'), icon: '🪪' },
          { to: '/console/admin/developers', label: l('Browse developers', 'Parcourir les développeurs'), icon: '👥' },
          { to: '/console/admin/projects', label: l('Browse projects', 'Parcourir les projets'), icon: '▦' },
          { to: '/console/admin/subscriptions', label: l('Browse subscriptions', 'Parcourir les abonnements'), icon: '💳' },
        ]"
        :key="q.to"
        :to="q.to"
        class="flex items-center gap-2 rounded-lg border border-steel-accent bg-charcoal-surface px-3.5 py-2 font-label-md text-label-md text-text-primary transition-colors hover:border-amber-spark/60"
      >
        <span>{{ q.icon }}</span>
        {{ q.label }}
        <span class="text-text-muted">→</span>
      </NuxtLink>
    </section>
  </div>
</template>
