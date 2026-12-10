<script setup lang="ts">
definePageMeta({ layout: 'console' })

const { l, locale } = useI18n()
const { apiBase, authedFetch } = useConsole()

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
const plans = ref<Plan[]>([])
const projectId = ref('')
const payments = ref<Payment[]>([])
const loading = ref(false)
const error = ref<string | null>(null)

const showPay = ref(false)
const payPlan = ref('pro')
const payCountry = ref('BJ')
const payNetwork = ref('mtn_bj')
const payPhone = ref('')
const payFirstName = ref('')
const payLastName = ref('')
const paying = ref(false)
const lastPayment = ref<{ status: string; amount: number; currency: string } | null>(null)

const NETWORKS = [
  { code: 'mtn_bj', label: 'MTN Bénin', country: 'BJ' },
  { code: 'moov_bj', label: 'Moov Bénin', country: 'BJ' },
  { code: 'mtn_ci', label: 'MTN Côte d’Ivoire', country: 'CI' },
  { code: 'orange_ci', label: 'Orange Côte d’Ivoire', country: 'CI' },
  { code: 'moov_tg', label: 'Moov Togo', country: 'TG' },
  { code: 'togocom', label: 'Togocom Togo', country: 'TG' },
]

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

async function loadPlans() {
  try {
    const res = await fetch(`${apiBase.value}/v1/plans`)
    if (res.ok) {
      plans.value = ((await res.json())?.data ?? []).filter((p: Plan) => p.price_monthly_cents > 0)
    }
  } catch {
    /* non bloquant */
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
  loadPlans()
  loadPayments()
})

function onNetworkChange() {
  const n = NETWORKS.find((n) => n.code === payNetwork.value)
  if (n) payCountry.value = n.country
}

async function pay() {
  paying.value = true
  error.value = null
  lastPayment.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/billing/subscribe?project=${projectId.value}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        plan_code: payPlan.value,
        project_id: projectId.value,
        country: payCountry.value,
        network: payNetwork.value,
        phone: payPhone.value.trim(),
        first_name: payFirstName.value.trim(),
        last_name: payLastName.value.trim(),
      }),
    })
    const d = (await res.json()) as { data?: { payment_id: string; status: string; amount: number; currency: string }; message?: string; code?: string }
    if (res.status === 201 && d.data) {
      lastPayment.value = { status: d.data.status, amount: d.data.amount, currency: d.data.currency }
      showPay.value = false
      payPhone.value = ''
      await loadPayments()
    } else {
      error.value = d.message ?? `HTTP ${res.status}`
    }
  } catch {
    error.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    paying.value = false
  }
}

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
          :disabled="!projectId || !plans.length"
          @click="showPay = true"
        >
          {{ l('Subscribe', 'Souscrire') }}
        </button>
      </div>
    </header>

    <p v-if="error" class="rounded bg-error-container/40 px-space-sm py-space-xs font-body-sm text-body-sm text-error">{{ error }}</p>

    <div
      v-if="lastPayment"
      class="rounded-lg border border-amber-spark/40 bg-surface-container-lowest p-space-md"
    >
      <p class="font-label-md text-label-md text-amber-spark">
        ⏳ {{ l('Payment pending — validate the push on your phone', 'Paiement en attente — validez le push sur votre téléphone') }}
      </p>
      <p class="mt-1 font-body-sm text-body-sm text-text-muted">
        {{ fmtAmount(lastPayment.amount, lastPayment.currency) }} — {{ l('refresh this page to see the confirmation.', 'rafraîchissez cette page pour voir la confirmation.') }}
      </p>
    </div>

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

    <!-- Modal souscription -->
    <Teleport to="body">
      <div
        v-if="showPay"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-space-lg"
        @click.self="showPay = false"
      >
        <div class="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-xl">
          <h2 class="mb-space-sm font-headline-md text-headline-md text-text-primary">
            {{ l('Subscribe via Mobile Money', 'Souscrire via Mobile Money') }}
          </h2>
          <div class="flex flex-col gap-space-sm">
            <label class="font-label-sm text-label-sm text-text-muted">{{ l('Plan', 'Plan') }}</label>
            <select
              v-model="payPlan"
              class="rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-body-sm text-body-sm text-on-surface outline-none focus:border-amber-spark"
            >
              <option v-for="p in plans" :key="p.code" :value="p.code">
                {{ p.code }} — {{ planPrice(p.code) }}/mo
              </option>
            </select>

            <label class="font-label-sm text-label-sm text-text-muted">{{ l('Mobile network', 'Réseau Mobile Money') }}</label>
            <select
              v-model="payNetwork"
              class="rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-body-sm text-body-sm text-on-surface outline-none focus:border-amber-spark"
              @change="onNetworkChange"
            >
              <option v-for="n in NETWORKS" :key="n.code" :value="n.code">{{ n.label }}</option>
            </select>

            <div class="flex gap-space-sm">
              <input
                v-model="payFirstName"
                :placeholder="l('First name', 'Prénom')"
                class="w-1/2 rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-body-sm text-body-sm text-on-surface outline-none focus:border-amber-spark"
              />
              <input
                v-model="payLastName"
                :placeholder="l('Last name', 'Nom')"
                class="w-1/2 rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-body-sm text-body-sm text-on-surface outline-none focus:border-amber-spark"
              />
            </div>

            <label class="font-label-sm text-label-sm text-text-muted">{{ l('Phone (push USSD)', 'Téléphone (push USSD)') }}</label>
            <input
              v-model="payPhone"
              placeholder="+229 97 50 50 50"
              class="rounded-lg border border-steel-accent bg-surface-container-lowest px-space-sm py-space-xs font-code-inline text-code-inline text-on-surface outline-none focus:border-amber-spark"
            />

            <button
              type="button"
              :disabled="paying || !payPhone.trim() || !payFirstName.trim() || !payLastName.trim()"
              class="mt-1 cursor-pointer rounded-lg bg-primary px-space-md py-space-xs font-label-md text-label-md text-on-primary disabled:opacity-50"
              @click="pay"
            >
              {{ paying ? '…' : `${l('Pay', 'Payer')} ${planPrice(payPlan)}` }}
            </button>
            <p class="font-body-sm text-[11px] text-text-muted">
              {{ l('You will receive a USSD push on your phone — validate with your Mobile Money PIN.', 'Vous recevrez un push USSD sur votre téléphone — validez avec votre code Mobile Money.') }}
            </p>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
