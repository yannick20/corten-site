<script setup lang="ts">
const { l, formatCurrency } = useI18n()
const { apiBase, authedFetch, upgradeModalOpen } = useConsole()

interface ProviderCountry {
  id: string
  iso_code: string
  name: string
  default_currency: string
}
interface ProviderNetwork {
  id: string
  code: string
  name: string
  country: string
}

const upgradePlans = computed(() => [
  {
    key: 'pro',
    name: 'Pro',
    label: l('Independent Devs', 'Développeurs indépendants'),
    monthly: 12500 / 600,
    features: [
      { strong: '2,000,000', rest: l(' req / day', ' req / jour') },
      { strong: l('50 GB', '50 Go'), rest: l(' encrypted NVMe', ' NVMe chiffré') },
      { strong: '10,000', rest: l(' concurrent sockets', ' sockets simultanés') },
      { strong: '', rest: l('Custom domain with auto-TLS', 'Domaine personnalisé avec TLS automatique') },
      { strong: '', rest: l('24h support SLA via email', 'SLA de support 24h par e-mail') },
    ],
    featured: false,
  },
  {
    key: 'business',
    name: 'Business',
    label: l('Fast-Growing Teams', 'Équipes en forte croissance'),
    monthly: 45500 / 600,
    features: [
      { strong: '10,000,000', rest: l(' req / day', ' req / jour') },
      { strong: l('250 GB', '250 Go'), rest: l(' redundant NVMe', ' NVMe redondant') },
      { strong: l('Unlimited', 'Illimité'), rest: l(' concurrent sockets', ' sockets simultanés') },
      { strong: '', rest: l('5 Team seats & RBAC privileges', '5 sièges d’équipe & privilèges RBAC') },
      { strong: l('1-hour', '1 heure'), rest: l(' urgent SLA response', ' de réponse SLA urgente') },
    ],
    featured: true,
  },
  {
    key: 'enterprise',
    name: 'Enterprise',
    label: l('Mission Critical', 'Critique'),
    monthly: null,
    features: [
      { strong: l('Unlimited', 'Illimité'), rest: l(' requests & bandwidth', ' en requêtes & bande passante') },
      { strong: '', rest: l('Dedicated isolated Rust clusters', 'Clusters Rust dédiés et isolés') },
      { strong: '', rest: 'SOC2 Type II & HIPAA BAA' },
      { strong: '99.99%', rest: l(' financial uptime SLA', ' SLA de disponibilité financier') },
    ],
    featured: false,
  },
])

function planPriceTag(p: (typeof upgradePlans.value)[number]) {
  if (p.key === 'enterprise') return l('Custom', 'Sur mesure')
  return formatCurrency(p.monthly!)
}

// Wizard : 1 plan → 2 pays → 3 réseau → 4 infos client → 5 résumé → 6 paiement initié
const step = ref<1 | 2 | 3 | 4 | 5 | 6>(1)
const selectedPlanKey = ref<string | null>(null)
const selectedPlan = computed(() => upgradePlans.value.find((p) => p.key === selectedPlanKey.value) ?? null)
const projectId = ref('')

// Étape 2 : pays
const countries = ref<ProviderCountry[]>([])
const countrySearch = ref('')
const countriesLoading = ref(false)
const selectedCountry = ref<ProviderCountry | null>(null)

const filteredCountries = computed(() => {
  const q = countrySearch.value.trim().toLowerCase()
  if (!q) return countries.value
  return countries.value.filter(
    (c) => c.name.toLowerCase().includes(q) || c.iso_code.toLowerCase().includes(q),
  )
})

// Pagination : 12 pays par page (barre de recherche → retour page 1).
const COUNTRIES_PER_PAGE = 12
const countriesPage = ref(1)
const countriesPages = computed(() =>
  Math.max(1, Math.ceil(filteredCountries.value.length / COUNTRIES_PER_PAGE)),
)
const paginatedCountries = computed(() =>
  filteredCountries.value.slice(
    (countriesPage.value - 1) * COUNTRIES_PER_PAGE,
    countriesPage.value * COUNTRIES_PER_PAGE,
  ),
)
watch([countrySearch, countriesPages], () => {
  if (countriesPage.value > countriesPages.value) countriesPage.value = countriesPages.value
})

// Étape 3 : réseaux (paginés, filtrés par le pays sélectionné)
const networks = ref<ProviderNetwork[]>([])
const networksSearch = ref('')
const networksPage = ref(1)
const networksCount = ref(0)
const networksLoading = ref(false)
const networksError = ref<string | null>(null)
const selectedNetwork = ref<ProviderNetwork | null>(null)

const filteredNetworks = computed(() => {
  const q = networksSearch.value.trim().toLowerCase()
  if (!q) return networks.value
  return networks.value.filter(
    (n) => n.name.toLowerCase().includes(q) || n.code.toLowerCase().includes(q),
  )
})

// Cycle de facturation : mensuel ou annuel (×12, −20%)
const billingCycle = ref<'monthly' | 'yearly'>('monthly')
// Montants XOF réellement débités (taux site : 1 USD = 600 XAF)
const monthlyXof = computed(() => (selectedPlan.value?.monthly ?? 0) * 600)
const cycleXof = computed(() =>
  billingCycle.value === 'yearly' ? monthlyXof.value * 12 * 0.8 : monthlyXof.value,
)

// Étape 4 : infos client + projet cible
const payFirstName = ref('')
const payLastName = ref('')
const payPhone = ref('')
const projects = ref<{ id: string; name: string }[]>([])
const payError = ref<string | null>(null)
const payBusy = ref(false)

// Étape 6 : paiement initié
const initiated = ref<{ idempotency_key: string; amount: number; currency: string } | null>(null)
const verifyState = ref<string | null>(null)
const verifying = ref(false)

async function loadProjects() {
  try {
    const res = await authedFetch(`${apiBase.value}/console/projects`)
    if (res.ok) {
      projects.value = (await res.json())?.data ?? []
      if (projects.value.length) projectId.value = projects.value[0].id
    }
  } catch {
    /* non bloquant */
  }
}

async function loadCountries() {
  countriesLoading.value = true
  try {
    const res = await authedFetch(`${apiBase.value}/console/billing/countries`)
    if (res.ok) {
      const body = (await res.json()) as { data?: ProviderCountry[] }
      // Réponse provider relayée telle quelle : { success, code, data: [ … ] }
      countries.value = body?.data ?? []
    }
  } catch {
    /* silencieux — la barre de recherche reste vide */
  } finally {
    countriesLoading.value = false
  }
}

async function loadNetworks() {
  if (!selectedCountry.value) return
  networksLoading.value = true
  networksError.value = null
  try {
    const res = await authedFetch(
      `${apiBase.value}/console/billing/networks?country=${encodeURIComponent(
        selectedCountry.value.id,
      )}&search=${encodeURIComponent(networksSearch.value.trim())}&page=${networksPage.value}`,
    )
    if (res.ok) {
      const body = (await res.json()) as { data?: { results?: ProviderNetwork[]; count?: number } }
      networks.value = body?.data?.results ?? []
      networksCount.value = body?.data?.count ?? 0
    } else {
      // Erreur visible (ex. clé provider invalide/absente) — pas un simple
      // "aucun réseau", sinon le problème passe inaperçu.
      const b = (await res.json().catch(() => null)) as { message?: string } | null
      networksError.value =
        b?.message ?? `HTTP ${res.status}`
    }
  } catch {
    networksError.value = l(
      'Cannot reach Corten server.',
      'Impossible de joindre le serveur Corten.',
    )
  } finally {
    networksLoading.value = false
  }
}

function openPlan(key: string) {
  selectedPlanKey.value = key
  if (key === 'enterprise') {
    upgradeModalOpen.value = false
    navigateTo('/contact')
    return
  }
  step.value = 1
  selectedCountry.value = null
  selectedNetwork.value = null
  payError.value = null
  initiated.value = null
  idempotencyKey.value = null
  upgradeModalOpen.value = true
  loadProjects()
}

// Le modal peut s'ouvrir directement (bouton Upgrade de la sidebar/
// settings) sans passer par openPlan — charger les projets aussi là.
watch(upgradeModalOpen, (open) => {
  if (open) loadProjects()
})

function pickCountry(c: ProviderCountry) {
  selectedCountry.value = c
  selectedNetwork.value = null
  networksSearch.value = ''
  networksPage.value = 1
  step.value = 3
  loadNetworks()
}

function pickNetwork(n: ProviderNetwork) {
  selectedNetwork.value = n
  step.value = 4
}

function canGoStep4() {
  return (
    payFirstName.value.trim().length >= 2 &&
    payLastName.value.trim().length >= 2 &&
    payPhone.value.replace(/\D/g, '').length >= 8 &&
    projectId.value
  )
}

function goToSummary() {
  payError.value = null
  if (!canGoStep4()) {
    payError.value = l(
      'Fill in your name, a valid phone number and pick a project.',
      'Remplissez votre nom, un numéro valide et choisissez un projet.',
    )
    return
  }
  step.value = 5
}

// Idempotency-Key : générée à l'étape résumé et renvoyée en cas de retry
// (un timeout réseau n'est pas un échec — le serveur renvoie la commande
// d'origine au lieu de pousser un second paiement).
const idempotencyKey = ref<string | null>(null)

async function submitPayment() {
  payBusy.value = true
  payError.value = null
  try {
    if (!idempotencyKey.value) idempotencyKey.value = crypto.randomUUID()
    const res = await authedFetch(`${apiBase.value}/console/billing/subscribe`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey.value,
      },
      body: JSON.stringify({
        plan_code: selectedPlanKey.value,
        project_id: projectId.value,
        country_id: selectedCountry.value?.id,
        country: selectedCountry.value?.iso_code,
        network_id: selectedNetwork.value?.id,
        network: selectedNetwork.value?.code,
        phone: payPhone.value.trim(),
        first_name: payFirstName.value.trim(),
        last_name: payLastName.value.trim(),
        billing_cycle: billingCycle.value,
        idempotency_key: idempotencyKey.value,
      }),
    })
    const d = (await res.json()) as { data?: SubscribeResultData; message?: string }
    if (res.status === 201 && d.data) {
      initiated.value = {
        idempotency_key: d.data.idempotency_key,
        amount: d.data.amount,
        currency: d.data.currency,
      }
      step.value = 6
    } else {
      payError.value = d.message ?? `HTTP ${res.status}`
    }
  } catch {
    payError.value = l(
      'Network error — your payment was NOT duplicated: retry keeps the same idempotency key.',
      'Erreur réseau — votre paiement n’a PAS été dupliqué : le retry conserve la même clé d’idempotence.',
    )
  } finally {
    payBusy.value = false
  }
}

interface SubscribeResultData {
  idempotency_key: string
  amount: number
  currency: string
}

async function verifyPayment() {
  if (!initiated.value) return
  verifying.value = true
  try {
    const id = idempotencyVerifyId.value
    if (!id) return
    const res = await authedFetch(
      `${apiBase.value}/console/billing/payments/${id}/verify`,
      { method: 'POST' },
    )
    if (res.ok) {
      const d = (await res.json())?.data
      verifyState.value = d?.status ?? null
    }
  } finally {
    verifying.value = false
  }
}

// Id du paiement créé à l'étape 6 (réutilisé pour verify)
const idempotencyVerifyId = ref<string | null>(null)
watch(
  () => initiated.value,
  async (v) => {
    if (!v) return
    idempotencyVerifyId.value = null
    // retrouver l'id du paiement via l'historique (dernier pending)
    try {
      const res = await authedFetch(`${apiBase.value}/console/billing/payments`)
      if (res.ok) {
        const list = (await res.json())?.data ?? []
        const pending = list.find((p: { status: string }) => p.status === 'pending')
        if (pending) idempotencyVerifyId.value = pending.id
      }
    } catch {
      /* silencieux */
    }
  },
)

</script>

<template>
  <div
    v-if="upgradeModalOpen"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    @click.self="upgradeModalOpen = false"
  >
    <div class="max-h-[90vh] w-full overflow-y-auto rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-xl" :class="step === 1 ? 'max-w-5xl' : 'max-w-2xl'">
      <div class="mb-4 flex items-center justify-between">
        <div class="flex items-center gap-2.5">
          <span class="font-code-inline text-[16px] text-amber-spark">💳</span>
          <h2 class="font-headline-sm text-headline-sm text-text-primary">
            {{ step === 1 ? l('Choose Your Plan', 'Choisissez votre plan')
              : step === 2 ? l('Select Your Country', 'Choisissez votre pays')
              : step === 3 ? l('Select Your Network', 'Choisissez votre réseau')
              : step === 4 ? l('Your Details', 'Vos coordonnées')
              : step === 5 ? l('Review & Pay', 'Vérifiez & payez')
              : l('Payment Sent', 'Paiement envoyé') }}
          </h2>
        </div>
        <button
          type="button"
          class="cursor-pointer rounded p-1 font-code-inline text-[18px] text-text-muted transition-colors hover:bg-charcoal-base hover:text-text-primary"
          :aria-label="l('Close', 'Fermer')"
          @click="upgradeModalOpen = false"
        >✕</button>
      </div>

      <!-- Fil d'étapes -->
      <div class="mb-4 flex flex-wrap items-center gap-1.5">
        <template v-for="(label, i) in [
          l('1 Plan', '1 Plan'),
          l('2 Country', '2 Pays'),
          l('3 Network', '3 Réseau'),
          l('4 Details', '4 Coordonnées'),
          l('5 Summary', '5 Résumé'),
        ]" :key="i">
          <button
            v-if="i < 5"
            type="button"
            class="flex items-center gap-1.5 rounded-full px-3 py-1 font-label-caps text-[10px] uppercase"
            :class="step === i + 1 ? 'bg-rust-core text-on-primary-container' : 'bg-charcoal-base text-text-muted cursor-pointer hover:text-text-primary'"
            :disabled="step < i + 1"
            @click="step > i + 1 && (step = (i + 1) as 1 | 2 | 3 | 4 | 5)"
          >{{ label }}</button>
          <span v-if="i < 4" class="h-px w-4 bg-steel-accent" />
        </template>
        <span
          v-if="step === 6"
          class="flex items-center gap-1.5 rounded-full bg-rust-core px-3 py-1 font-label-caps text-[10px] uppercase text-on-primary-container"
        >6 — {{ l('Payment sent', 'Paiement envoyé') }}</span>
      </div>

      <!-- ÉTAPE 1 : plan -->
      <template v-if="step === 1">
        <p class="mb-4 font-body-sm text-body-sm text-text-muted">
          {{ l('Upgrade unlocks higher quotas, custom domains, team seats and priority support — paid in XOF via Mobile Money.', 'L’upgrade débloque des quotas supérieurs, domaines personnalisés, sièges d’équipe et support prioritaire — payé en XOF via Mobile Money.') }}
        </p>
        <div class="grid grid-cols-1 gap-3 lg:grid-cols-3">
          <div
            v-for="p in upgradePlans"
            :key="p.key"
            class="flex flex-col rounded-xl border p-4"
            :class="p.featured ? 'border-rust-core bg-rust-core/10 shadow-[0_0_0_1px_#C0512F,0_4px_16px_-2px_rgba(192,81,47,0.4)]' : 'border-steel-accent bg-code-surface'"
          >
            <div class="flex items-center justify-between">
              <span class="font-headline-sm text-headline-sm text-text-primary">{{ p.name }}</span>
              <span v-if="p.featured" class="rounded bg-rust-core/30 px-2 py-0.5 font-label-caps text-[10px] uppercase text-amber-spark">{{ l('Popular', 'Populaire') }}</span>
            </div>
            <span class="mt-0.5 font-label-caps text-[10px] uppercase text-text-muted">{{ p.label }}</span>
            <div class="mt-3 flex items-baseline gap-1">
              <span class="font-headline-sm text-[24px] font-extrabold text-text-primary">{{ planPriceTag(p) }}</span>
              <span v-if="p.monthly" class="font-body-sm text-[11px] text-text-muted">{{ l('/ month', '/ mois') }}</span>
            </div>
            <ul class="mt-3 flex flex-1 flex-col gap-1.5">
              <li v-for="(f, i) in p.features" :key="i" class="flex items-start gap-1.5 font-body-sm text-[12px] text-text-primary">
                <span class="text-amber-spark">✓</span>
                <span><b v-if="f.strong">{{ f.strong }}</b>{{ f.rest }}</span>
              </li>
            </ul>
            <button
              v-if="p.key === 'enterprise'"
              type="button"
              class="mt-4 cursor-pointer rounded-lg bg-surface-container px-4 py-2 text-center font-label-md text-label-md font-semibold text-text-primary transition-colors hover:bg-surface-bright"
              @click="openPlan('enterprise')"
            >
              {{ l('Contact Sales', 'Contacter les ventes') }}
            </button>
            <button
              v-else
              type="button"
              class="mt-4 cursor-pointer rounded-lg px-4 py-2 text-center font-label-md text-label-md font-semibold transition-colors"
              :class="p.featured ? 'bg-rust-core text-on-primary-container hover:bg-rust-light' : 'bg-surface-bright text-text-primary hover:bg-steel-accent'"
              @click="selectedPlanKey = p.key; step = 2; loadCountries()"
            >
              {{ p.key === 'pro' ? l('Deploy Pro', 'Déployer Pro') : l('Get Business', 'Choisir Business') }}
              <span class="ml-1">→</span>
            </button>
          </div>
        </div>
      </template>

      <!-- ÉTAPE 2 : pays -->
      <template v-else-if="step === 2">
        <label class="mb-1 block font-label-caps text-[10px] uppercase text-text-muted">
          {{ l('Search a country', 'Rechercher un pays') }}
        </label>
        <input
          v-model="countrySearch"
          @input="countriesPage = 1"
          type="search"
          :placeholder="l('Bénin, Côte d’Ivoire, Togo…', 'Bénin, Côte d’Ivoire, Togo…')"
          class="mb-3 w-full rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
        >
        <div v-if="countriesLoading" class="py-6 text-center font-body-sm text-body-sm text-text-muted">…</div>
        <div v-else-if="!filteredCountries.length" class="py-6 text-center font-body-sm text-body-sm text-text-muted">
          {{ l('No country found.', 'Aucun pays trouvé.') }}
        </div>
        <div v-else class="grid max-h-72 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
          <button
            v-for="c in paginatedCountries"
            :key="c.id"
            type="button"
            class="flex cursor-pointer items-center justify-between rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary transition-colors hover:border-rust-core"
            @click="pickCountry(c)"
          >
            <span class="truncate">{{ c.name }}</span>
            <span class="ml-1 font-code-inline text-[10px] text-text-muted">{{ c.iso_code }}</span>
          </button>
        </div>

        <!-- Pagination : 12 pays par page — toutes les pages affichées -->
        <div
          v-if="countriesPages > 1"
          class="mt-3 flex flex-wrap items-center justify-center gap-1.5"
        >
          <button
            type="button"
            class="cursor-pointer rounded-lg border border-steel-accent px-2.5 py-1 font-label-sm text-label-sm text-text-muted transition-colors hover:text-text-primary disabled:opacity-40"
            :disabled="countriesPage <= 1"
            @click="countriesPage--"
          >←</button>
          <button
            v-for="pnb in countriesPages"
            :key="pnb"
            type="button"
            class="cursor-pointer rounded-lg px-2.5 py-1 font-label-sm text-label-sm font-semibold transition-colors"
            :class="countriesPage === pnb
              ? 'bg-rust-core text-on-primary-container'
              : 'border border-steel-accent bg-code-surface text-text-muted hover:text-text-primary'"
            @click="countriesPage = pnb"
          >{{ pnb }}</button>
          <button
            type="button"
            class="cursor-pointer rounded-lg border border-steel-accent px-2.5 py-1 font-label-sm text-label-sm text-text-muted transition-colors hover:text-text-primary disabled:opacity-40"
            :disabled="countriesPage >= countriesPages"
            @click="countriesPage++"
          >→</button>
        </div>
        <button
          type="button"
          class="mt-4 cursor-pointer font-label-md text-label-md text-text-muted hover:text-text-primary"
          @click="step = 1"
        >← {{ l('Back to plans', 'Retour aux plans') }}</button>
      </template>

      <!-- ÉTAPE 3 : réseau -->
      <template v-else-if="step === 3">
        <p class="mb-2 font-body-sm text-body-sm text-text-muted">
          {{ l('Mobile Money networks available in', 'Réseaux Mobile Money disponibles en') }}
          <strong class="text-text-primary">{{ selectedCountry?.name }}</strong>
        </p>
        <label class="mb-1 block font-label-caps text-[10px] uppercase text-text-muted">
          {{ l('Search a network', 'Rechercher un réseau') }}
        </label>
        <input
          v-model="networksSearch"
          type="search"
          :placeholder="l('MTN, Moov, Orange…', 'MTN, Moov, Orange…')"
          class="mb-3 w-full rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
        >
        <div v-if="networksError" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">{{ networksError }}</div>
        <div v-if="networksLoading" class="py-6 text-center font-body-sm text-body-sm text-text-muted">…</div>
        <div v-else-if="!filteredNetworks.length" class="py-6 text-center font-body-sm text-body-sm text-text-muted">
          {{ l('No network found for this country.', 'Aucun réseau trouvé pour ce pays.') }}
        </div>
        <div v-else class="flex max-h-64 flex-col gap-2 overflow-y-auto pr-1">
          <button
            v-for="n in filteredNetworks"
            :key="n.id"
            type="button"
            class="flex cursor-pointer items-center justify-between rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary transition-colors hover:border-rust-core"
            @click="pickNetwork(n)"
          >
            <span>{{ n.name }}</span>
            <span class="font-code-inline text-[10px] text-text-muted">{{ n.code }}</span>
          </button>
        </div>
        <p v-if="networksCount > networks.length" class="mt-2 font-body-sm text-[11px] text-text-muted">
          {{ networksCount }} {{ l('networks total — refine your search.', 'réseaux au total — affinez votre recherche.') }}
        </p>
        <button
          type="button"
          class="mt-4 cursor-pointer font-label-md text-label-md text-text-muted hover:text-text-primary"
          @click="step = 2"
        >← {{ l('Back to countries', 'Retour aux pays') }}</button>
      </template>

      <!-- ÉTAPE 4 : infos client -->
      <template v-else-if="step === 4">
        <div class="flex flex-col gap-3">
          <div class="flex flex-col gap-1">
            <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('First name', 'Prénom') }}</label>
            <input v-model="payFirstName" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
          </div>
          <div class="flex flex-col gap-1">
            <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Last name', 'Nom') }}</label>
            <input v-model="payLastName" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
          </div>
          <div class="flex flex-col gap-1">
            <label class="font-label-caps text-[10px] uppercase text-text-muted">
              {{ l('Phone (USSD push)', 'Téléphone (push USSD)') }}
            </label>
            <input
              v-model="payPhone"
              type="tel"
              :placeholder="`+229 97 50 50 50 (${selectedNetwork?.name})`"
              class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
            >
          </div>
          <div class="flex flex-col gap-1">
            <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Project to upgrade', 'Projet à upgrader') }}</label>
            <select
              v-model="projectId"
              class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
            >
              <option v-for="p in projects" :key="p.id" :value="p.id">{{ p.name }}</option>
            </select>
          </div>
        </div>
        <div class="flex flex-col gap-1">
          <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Billing cycle', 'Cycle de facturation') }}</label>
          <div class="flex rounded-lg border border-steel-accent bg-code-surface p-0.5">
            <button
              type="button"
              class="flex-1 cursor-pointer rounded-md px-2.5 py-1 font-label-caps text-[10px] uppercase"
              :class="billingCycle === 'monthly' ? 'bg-rust-core text-on-primary-container' : 'text-text-muted'"
              @click="billingCycle = 'monthly'"
            >{{ l('Monthly', 'Mensuel') }}</button>
            <button
              type="button"
              class="flex-1 cursor-pointer rounded-md px-2.5 py-1 font-label-caps text-[10px] uppercase"
              :class="billingCycle === 'yearly' ? 'bg-rust-core text-on-primary-container' : 'text-text-muted'"
              @click="billingCycle = 'yearly'"
            >{{ l('Yearly −20%', 'Annuel −20%') }}</button>
          </div>
        </div>
        <div v-if="payError" class="mt-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">{{ payError }}</div>
        <div class="mt-4 flex items-center justify-between">
          <button
            type="button"
            class="cursor-pointer font-label-md text-label-md text-text-muted hover:text-text-primary"
            @click="step = 3"
          >← {{ l('Back to networks', 'Retour aux réseaux') }}</button>
          <button
            type="button"
            :disabled="!canGoStep4()"
            class="cursor-pointer rounded-lg bg-rust-core px-5 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light disabled:opacity-50"
            @click="goToSummary"
          >
            {{ l('Review & pay', 'Vérifier & payer') }} →
          </button>
        </div>
      </template>

      <!-- ÉTAPE 5 : résumé -->
      <template v-else-if="step === 5 && selectedPlan">
        <div class="flex flex-col gap-2 rounded-lg border border-rust-core/50 bg-rust-core/10 p-4 font-body-sm text-body-sm">
          <div class="flex justify-between">
            <span class="text-text-muted">{{ l('Plan', 'Plan') }}</span>
            <span class="font-semibold text-text-primary">{{ selectedPlan.name }} — {{ selectedCountry?.name }} ({{ selectedNetwork?.name }})</span>
          </div>
          <div class="flex justify-between">
            <span class="text-text-muted">{{ l('Amount', 'Montant') }}</span>
            <span class="font-headline-sm text-[16px] font-extrabold text-amber-spark">
              {{ cycleXof.toLocaleString() }} XOF
              <span class="font-label-sm text-[11px] text-text-muted">
                {{ billingCycle === 'yearly' ? l('/ year −20%', '/ an −20%') : l('/ month', '/ mois') }}
              </span>
            </span>
          </div>
          <div class="flex justify-between">
            <span class="text-text-muted">{{ l('Customer', 'Client') }}</span>
            <span class="text-text-primary">{{ payFirstName }} {{ payLastName }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-text-muted">{{ l('Phone', 'Téléphone') }}</span>
            <span class="font-code-inline text-text-primary">{{ payPhone }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-text-muted">{{ l('Project', 'Projet') }}</span>
            <span class="text-text-primary">{{ projects.find(p => p.id === projectId)?.name }}</span>
          </div>
        </div>
        <p class="mt-3 font-body-sm text-[11px] text-text-muted">
          {{ l('You will receive a USSD push on your phone — validate with your Mobile Money PIN.', 'Vous recevrez un push USSD sur votre téléphone — validez avec votre code Mobile Money.') }}
        </p>
        <div v-if="payError" class="mt-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">{{ payError }}</div>
        <div class="mt-4 flex items-center justify-between">
          <button
            type="button"
            class="cursor-pointer font-label-md text-label-md text-text-muted hover:text-text-primary"
            @click="step = 4"
          >← {{ l('Edit details', 'Modifier les coordonnées') }}</button>
          <button
            type="button"
            :disabled="payBusy"
            class="cursor-pointer rounded-lg bg-rust-core px-5 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light disabled:opacity-50"
            @click="submitPayment"
          >
            {{ payBusy
              ? l('Processing…', 'Traitement…')
              : l(`Pay ${Math.round(cycleXof).toLocaleString()} XOF via ${selectedNetwork?.name}`, `Payer ${Math.round(cycleXof).toLocaleString()} XOF via ${selectedNetwork?.name}`) }}
          </button>
        </div>
      </template>

      <!-- ÉTAPE 6 : paiement initié -->
      <template v-else-if="step === 6 && initiated">
        <div class="flex flex-col items-center gap-3 py-6 text-center">
          <span class="font-code-inline text-[40px]">📲</span>
          <h3 class="font-headline-md text-headline-md text-text-primary">
            {{ l('Payment pushed — validate on your phone', 'Paiement envoyé — validez sur votre téléphone') }}
          </h3>
          <p class="max-w-md font-body-sm text-body-sm text-text-muted">
            {{ l('A USSD prompt has been pushed to your phone. Validate with your Mobile Money PIN. Status:', 'Un push USSD a été envoyé sur votre téléphone. Validez avec votre code Mobile Money. Statut :') }}
            <strong class="text-amber-spark">{{ verifyState ?? 'PENDING' }}</strong>
          </p>
          <p class="font-body-sm text-[11px] text-text-muted">
            {{ l('Idempotency key (saved):', 'Clé d’idempotence (conservée) :') }}
            <code class="font-code-inline text-amber-spark">{{ initiated.idempotency_key }}</code>
            — {{ l('a network retry will never duplicate this payment.', 'un retry réseau ne dupliquera jamais ce paiement.') }}
          </p>
          <button
            type="button"
            :disabled="verifying"
            class="cursor-pointer rounded-lg border border-steel-accent bg-code-surface px-4 py-2 font-label-md text-label-md text-text-primary transition-colors hover:border-rust-core disabled:opacity-50"
            @click="verifyPayment"
          >
            {{ verifying ? '…' : l('Check payment status', 'Vérifier le statut du paiement') }}
          </button>
          <span
            v-if="verifyState"
            class="font-body-sm text-body-sm"
            :class="verifyState === 'succeeded' ? 'text-emerald-400' : verifyState === 'failed' ? 'text-error' : 'text-amber-spark'"
          >
            {{ verifyState === 'succeeded'
              ? l('✓ Payment confirmed — subscription active!', '✓ Paiement confirmé — abonnement actif !')
              : verifyState === 'failed'
                ? l('✗ Payment failed — you can retry safely.', '✗ Paiement échoué — vous pouvez réessayer sans doublon.')
                : l('Still pending on the gateway — try again shortly.', 'Encore en attente côté gateway — réessayez dans un instant.') }}
          </span>
        </div>
        <div class="flex justify-center">
          <button
            type="button"
            class="cursor-pointer font-label-md text-label-md text-text-muted hover:text-text-primary"
            @click="upgradeModalOpen = false"
          >
            {{ l('Close', 'Fermer') }}
          </button>
        </div>
      </template>
    </div>
  </div>
</template>
