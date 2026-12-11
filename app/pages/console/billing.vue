<script setup lang="ts">
definePageMeta({ layout: 'console' })

const { l, locale } = useI18n()
const { apiBase, authedFetch, upgradeModalOpen } = useConsole()

useHead({ title: computed(() => l('Billing — Corten', 'Facturation — Corten')) })

interface Plan {
  code: string
  price_monthly_cents: number
}
interface Payment {
  id: string
  plan_code: string
  project_id: string | null
  amount: number
  currency: string
  country: string
  network: string
  phone: string
  status: string
  created_at: string
  paid_at: string | null
}

const projects = ref<{ id: string; name: string }[]>([])
const projectId = ref('')
const payments = ref<Payment[]>([])
const loading = ref(false)
const error = ref<string | null>(null)

// Ouverture du modal partagé « Choose Your Plan » + refresh de
// l'historique à la fermeture (le wizard enregistre les paiements).
watch(upgradeModalOpen, (open) => {
  if (!open) loadPayments()
})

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

async function loadPayments() {
  loading.value = true
  try {
    const res = await authedFetch(`${apiBase.value}/console/billing/payments`)
    payments.value = res.ok ? ((await res.json())?.data ?? []) : []
  } catch {
    /* silencieux */
  } finally {
    loading.value = false
  }
}
onMounted(() => {
  loadProjects()
  loadPayments()
})

function statusClass(status: string) {
  if (status === 'succeeded') return 'text-emerald-400'
  if (status === 'pending') return 'text-amber-spark'
  return 'text-error'
}

function fmtAmount(a: number, currency: string) {
  return `${a.toLocaleString(locale.value === 'fr' ? 'fr-FR' : 'en-US', { maximumFractionDigits: 0 })} ${currency}`
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString(locale.value === 'fr' ? 'fr-FR' : 'en-US')
}

function planPrice(code: string) {
  const p = plans.value.find((p) => p.code === code)
  if (!p) return ''
  return fmtAmount((p.price_monthly_cents / 100) * 600, 'XOF')
}
</script>

<template>
  <div class="flex flex-col gap-space-md">
    <header class="flex flex-wrap items-center justify-between gap-space-md">
      <div>
        <h1 class="font-headline-lg text-headline-lg text-text-primary">Billing</h1>
        <p class="font-body-sm text-body-sm text-text-muted">
          {{ l('Subscribe to Pro/Business plans via Mobile Money (push USSD on your phone).', 'Abonnez-vous aux plans Pro/Business via Mobile Money (push USSD sur votre téléphone).') }}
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
          @click="upgradeModalOpen = true"
        >
          {{ l('Subscribe', 'Souscrire') }}
        </button>
      </div>
    </header>

    <p v-if="error" class="rounded bg-error-container/40 px-space-sm py-space-xs font-body-sm text-body-sm text-error">{{ error }}</p>


    <h2 class="mt-space-sm font-headline-sm text-headline-sm text-text-primary">{{ l('Payment history', 'Historique des paiements') }}</h2>
    <div class="overflow-x-auto rounded-xl border border-steel-accent bg-charcoal-surface shadow-sm">
      <table class="w-full min-w-[640px] text-left">
        <thead>
          <tr class="border-b border-steel-accent/60">
            <th class="px-space-md py-space-xs font-label-caps text-label-caps text-text-muted">{{ l('Date', 'Date') }}</th>
            <th class="px-space-md py-space-xs font-label-caps text-label-caps text-text-muted">{{ l('Plan', 'Plan') }}</th>
            <th class="px-space-md py-space-xs font-label-caps text-label-caps text-text-muted">{{ l('Amount', 'Montant') }}</th>
            <th class="px-space-md py-space-xs font-label-caps text-label-caps text-text-muted">{{ l('Network', 'Réseau') }}</th>
            <th class="px-space-md py-space-xs font-label-caps text-label-caps text-text-muted">Status</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading"><td colspan="5" class="px-space-md py-space-lg text-center font-body-md text-body-md text-text-muted">…</td></tr>
          <tr v-else-if="!payments.length">
            <td colspan="5" class="px-space-md py-space-lg text-center font-body-md text-body-md text-text-muted">
              {{ l('No payments yet.', 'Aucun paiement pour le moment.') }}
            </td>
          </tr>
          <tr v-for="p in payments" :key="p.id" class="border-b border-steel-accent/30 last:border-0">
            <td class="whitespace-nowrap px-space-md py-space-xs font-body-sm text-body-sm text-text-muted">{{ fmtDate(p.created_at) }}</td>
            <td class="px-space-md py-space-xs font-code-inline text-code-inline text-on-surface">{{ p.plan_code }}</td>
            <td class="px-space-md py-space-xs font-body-sm text-body-sm text-on-surface">{{ fmtAmount(p.amount, p.currency) }}</td>
            <td class="px-space-md py-space-xs font-code-inline text-code-inline text-text-muted">{{ p.network }} · {{ p.phone }}</td>
            <td class="px-space-md py-space-xs font-body-sm text-body-sm font-semibold" :class="statusClass(p.status)">
              {{ p.status }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Modal « Choose Your Plan » partagé (wizard complet : plan → pays → réseau → coordonnées → résumé → paiement) -->
    <UpgradePlansModal />
  </div>
</template>
