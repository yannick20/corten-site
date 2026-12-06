<script setup lang="ts">
definePageMeta({ layout: 'admin' })

const { l, locale } = useI18n()
const { apiBase, authedFetch } = useConsole()

useHead({ title: computed(() => l('Subscriptions — Corten Admin', 'Abonnements — Admin Corten')) })

interface AdminSubscription {
  id: string
  project_name: string | null
  plan_code: string
  status: string
  price_monthly_cents: number
  period_start: string
  period_end: string
  activated_by: string
}

const search = ref('')
const page = ref(1)
const pages = ref(1)
const total = ref(0)
const subscriptions = ref<AdminSubscription[]>([])
const loading = ref(false)
const error = ref<string | null>(null)

async function loadSubscriptions() {
  loading.value = true
  error.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/admin/subscriptions?search=${encodeURIComponent(search.value)}&page=${page.value}&per_page=25`)
    if (res.ok) {
        const d = (await res.json())?.data ?? {}
        subscriptions.value = d.items ?? []
        page.value = d.page ?? 1
        pages.value = d.pages ?? 1
        total.value = d.total ?? 0
      }
    else error.value = `HTTP ${res.status}`
  } catch {
    error.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    loading.value = false
  }
}
onMounted(loadSubscriptions)
let debounce: ReturnType<typeof setTimeout> | undefined
watch(search, () => {
  clearTimeout(debounce)
  debounce = setTimeout(() => { page.value = 1; loadSubscriptions() }, 400)
})

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString(locale.value === 'fr' ? 'fr-FR' : 'en-US')
}
function fmtPrice(cents: number) {
  return cents > 0 ? `${(cents / 100).toLocaleString('fr-FR')} XAF` : l('Free', 'Gratuit')
}
function statusBadge(s: string) {
  if (s === 'active') return 'bg-emerald-400/15 text-emerald-400'
  if (s === 'canceled') return 'bg-error-container/60 text-error'
  return 'bg-charcoal-base text-text-muted'
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- 1. Page Header -->
    <section class="flex flex-col gap-1.5">
      <div class="flex flex-wrap items-center gap-3">
        <span class="font-code-inline text-[22px] text-amber-spark">💳</span>
        <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Subscriptions', 'Abonnements') }}</h1>
        <span class="rounded border border-steel-accent bg-code-surface px-2 py-0.5 font-code-inline text-[11px] text-text-muted">/console/admin/subscriptions</span>
      </div>
      <p class="max-w-2xl font-body-md text-body-md text-text-muted">
        {{
          l('All project subscriptions with plan pricing and period — per-project model (one active subscription per project).',
            'Tous les abonnements projets avec tarif du plan et période — modèle par projet (un abonnement actif par projet).')
        }}
      </p>
    </section>

    <!-- 2. Recherche -->
    <section class="flex flex-wrap items-center justify-between gap-3">
      <input
        v-model="search"
        type="text"
        :placeholder="l('Search by project or plan…', 'Rechercher par projet ou plan…')"
        class="w-full max-w-sm rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary placeholder:text-text-muted/50 focus:border-rust-core focus:outline-none"
      >
      <button
        type="button"
        class="cursor-pointer rounded border border-steel-accent bg-code-surface px-2.5 py-1 font-label-sm text-label-sm text-text-muted hover:text-text-primary"
        @click="loadSubscriptions"
      >
        ⟳ {{ l('Refresh', 'Actualiser') }}
      </button>
    </section>

    <div v-if="error" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">{{ error }}</div>

    <!-- 3. Table -->
    <section class="overflow-hidden rounded-xl border border-steel-accent bg-charcoal-surface shadow-md">
      <div class="overflow-x-auto">
        <table class="w-full border-collapse text-left">
          <thead>
            <tr class="border-b border-steel-accent bg-charcoal-base font-label-caps text-label-caps uppercase text-text-muted">
              <th class="px-4 py-2.5">{{ l('Project', 'Projet') }}</th>
              <th class="px-4 py-2.5">{{ l('Plan', 'Plan') }}</th>
              <th class="px-4 py-2.5">{{ l('Price', 'Prix') }}</th>
              <th class="px-4 py-2.5">{{ l('Status', 'Statut') }}</th>
              <th class="px-4 py-2.5">{{ l('Period', 'Période') }}</th>
              <th class="px-4 py-2.5">{{ l('Activated by', 'Activé par') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-steel-accent/50 font-body-sm text-body-sm">
            <tr v-for="s in subscriptions" :key="s.id" class="transition-colors hover:bg-rust-core/5">
              <td class="px-4 py-2.5 font-medium text-text-primary">{{ s.project_name || '—' }}</td>
              <td class="px-4 py-2.5">
                <span class="rounded border border-steel-accent bg-charcoal-base px-1.5 py-0.5 font-code-inline text-[11px] text-text-primary">{{ s.plan_code }}</span>
              </td>
              <td class="px-4 py-2.5 font-code-inline text-text-primary">{{ fmtPrice(s.price_monthly_cents) }}</td>
              <td class="px-4 py-2.5">
                <span class="rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase" :class="statusBadge(s.status)">
                  {{ s.status }}
                </span>
              </td>
              <td class="px-4 py-2.5 font-body-sm text-text-muted">{{ fmtDate(s.period_start) }} → {{ fmtDate(s.period_end) }}</td>
              <td class="px-4 py-2.5 font-code-inline text-[11px] text-text-muted">{{ s.activated_by }}</td>
            </tr>
            <tr v-if="!loading && !subscriptions.length">
              <td colspan="6" class="px-4 py-4 text-center font-body-sm text-body-sm text-text-muted">
                {{ l('No subscription matches this search.', 'Aucun abonnement ne correspond à cette recherche.') }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <AdminPagination :page="page" :pages="pages" :total="total" :per-page="25" @change="(p: number) => { page = p; loadSubscriptions() }" />
    </section>
  </div>
</template>
