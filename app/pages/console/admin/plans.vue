<script setup lang="ts">
definePageMeta({ layout: 'admin' })

const { l } = useI18n()
const { apiBase, authedFetch } = useConsole()

useHead({ title: computed(() => l('Plans — Corten Admin', 'Plans — Admin Corten')) })

interface AdminPlan {
  code: string
  reset_period: string
  price_monthly_cents: number
  max_requests: number
  max_documents: number
  max_storage_bytes: number
  max_users: number
  max_pushes: number
  max_ws_connections: number
  active_subscriptions: number
}

const plans = ref<AdminPlan[]>([])
const loading = ref(false)
const error = ref<string | null>(null)

async function loadPlans() {
  loading.value = true
  error.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/admin/plans`)
    if (res.ok) plans.value = (await res.json())?.data ?? []
    else error.value = `HTTP ${res.status}`
  } catch {
    error.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    loading.value = false
  }
}
onMounted(loadPlans)

function fmtBytes(b: number) {
  if (b >= 1 << 30) return `${(b / (1 << 30)).toFixed(0)} GiB`
  if (b >= 1 << 20) return `${(b / (1 << 20)).toFixed(0)} MiB`
  return `${b} B`
}
function fmtPrice(cents: number) {
  return cents > 0 ? `${(cents / 100).toLocaleString('fr-FR')} XAF` : l('Free', 'Gratuit')
}
function fmtNum(n: number) {
  return n.toLocaleString('fr-FR')
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- 1. Page Header -->
    <section class="flex flex-col gap-1.5">
      <div class="flex flex-wrap items-center gap-3">
        <span class="font-code-inline text-[22px] text-amber-spark">📐</span>
        <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Plans', 'Plans') }}</h1>
        <span class="rounded border border-steel-accent bg-code-surface px-2 py-0.5 font-code-inline text-[11px] text-text-muted">/console/admin/plans</span>
      </div>
      <p class="max-w-2xl font-body-md text-body-md text-text-muted">
        {{
          l('All plans with their quotas and prices — subscription counts are live. Plan editing ships with Billing Stripe V2 (read-only for now).',
            'Tous les plans avec leurs quotas et prix — compteurs d’abonnements en direct. La modification des plans arrivera avec le Billing Stripe V2 (lecture seule pour l’instant).')
        }}
      </p>
    </section>

    <div v-if="error" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">{{ error }}</div>
    <div v-if="loading && !plans.length" class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg text-center font-body-sm text-body-sm text-text-muted">
      {{ l('Loading…', 'Chargement…') }}
    </div>

    <!-- 2. Cards -->
    <section class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      <div
        v-for="p in plans"
        :key="p.code"
        class="flex flex-col justify-between gap-3 rounded-xl border bg-surface-container-low p-5"
        :class="p.active_subscriptions > 0 ? 'border-amber-spark/50' : 'border-steel-accent'"
      >
        <div class="flex items-center justify-between">
          <div class="font-headline-sm font-semibold font-headline-sm text-text-primary">{{ p.code }}</div>
          <span class="rounded border border-steel-accent bg-charcoal-base px-1.5 py-0.5 font-code-inline text-[11px] text-text-primary">
            {{ fmtPrice(p.price_monthly_cents) }}{{ p.price_monthly_cents > 0 ? `/${l('mo', 'mois')}` : '' }}
          </span>
        </div>
        <div class="flex flex-col gap-1.5 rounded-lg border border-steel-accent bg-code-surface p-3 font-code-inline text-[11px]">
          <div class="flex justify-between gap-2"><span class="text-text-muted">{{ l('Requests', 'Requêtes') }}</span><span class="text-text-primary">{{ fmtNum(p.max_requests) }}</span></div>
          <div class="flex justify-between gap-2"><span class="text-text-muted">{{ l('Documents', 'Documents') }}</span><span class="text-text-primary">{{ fmtNum(p.max_documents) }}</span></div>
          <div class="flex justify-between gap-2"><span class="text-text-muted">{{ l('Storage', 'Stockage') }}</span><span class="text-text-primary">{{ fmtBytes(p.max_storage_bytes) }}</span></div>
          <div class="flex justify-between gap-2"><span class="text-text-muted">Push</span><span class="text-text-primary">{{ fmtNum(p.max_pushes) }}</span></div>
          <div class="flex justify-between gap-2"><span class="text-text-muted">WS</span><span class="text-text-primary">{{ fmtNum(p.max_ws_connections) }}</span></div>
        </div>
        <div class="flex items-center justify-between">
          <span class="font-label-caps text-label-caps text-text-muted">{{ l('Active subs', 'Abos actifs') }}</span>
          <span class="font-code-inline font-body-sm text-body-sm font-semibold" :class="p.active_subscriptions > 0 ? 'text-amber-spark' : 'text-text-muted'">
            {{ p.active_subscriptions }}
          </span>
        </div>
      </div>
    </section>
  </div>
</template>
