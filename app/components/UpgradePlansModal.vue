<script setup lang="ts">
const { l, formatCurrency } = useI18n()
const { apiBase, authedFetch, upgradeModalOpen } = useConsole()


const upgradePlans = computed(() => [
  {
    key: 'pro',
    name: 'Pro',
    label: l('Independent Devs', 'Développeurs indépendants'),
    // Montants XAF de référence (formatCurrency convertit USD → XAF ×600)
    monthly: 12500 / 600, // 12 500 XAF
    yearly: 10000 / 600, // 10 000 XAF/mois facturé annuellement −20%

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
    monthly: 45500 / 600, // 45 500 XAF
    yearly: 36400 / 600, // 36 400 XAF/mois facturé annuellement −20%

    features: [
      { strong: '10,000,000', rest: l(' req / day', ' req / jour') },
      { strong: l('250 GB', '250 Go'), rest: l(' redundant NVMe', ' NVMe redondant') },
      { strong: l('Unlimited', 'Illimité'), rest: l(' concurrent sockets', ' de sockets simultanés') },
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
    yearly: null,
    features: [
      { strong: l('Unlimited', 'Illimité'), rest: l(' requests & bandwidth', ' en requêtes & bande passante') },
      { strong: '', rest: l('Dedicated isolated Rust clusters', 'Clusters Rust dédiés et isolés') },
      { strong: '', rest: 'SOC2 Type II & HIPAA BAA' },
      { strong: '99.99%', rest: l(' financial uptime SLA', ' SLA de disponibilité financier') },
    ],
    featured: false,
  },
])

function planPriceTag(p: typeof upgradePlans.value[number]) {
  if (p.key === 'enterprise') return l('Custom', 'Sur mesure')
  return formatCurrency(p.monthly!)
}

// Étape 2 : moyen de paiement après choix du plan.
const upgradeStep = ref<1 | 2>(1)
const selectedPlanKey = ref<string | null>(null)
const billingCycle = ref<'monthly' | 'yearly'>('yearly')
const payMethod = ref<'card' | 'mtn_momo' | 'airtel_momo'>('card')
const payError = ref<string | null>(null)
const payNotice = ref<string | null>(null)
const payBusy = ref(false)

// Champs carte (validation Luhn côté client, jamais persistés ici)
const cardNumber = ref('')
const cardName = ref('')
const cardExpiry = ref('')
const cardCvc = ref('')
// Mobile Money
const momoNumber = ref('')

const selectedPlan = computed(() => upgradePlans.value.find(p => p.key === selectedPlanKey.value) ?? null)

const cyclePrice = computed(() => {
  const p = selectedPlan.value
  if (!p || !p.monthly) return null
  return billingCycle.value === 'monthly' ? p.monthly : p.yearly
})

// Montant total annuel (prix mensuel réduit × 12) quand on est en annuel.
const annualTotal = computed(() => {
  const p = selectedPlan.value
  if (!p || !p.yearly || billingCycle.value !== 'yearly') return null
  return p.yearly * 12
})

function openPlan(key: string) {
  selectedPlanKey.value = key
  upgradeStep.value = 2
  payError.value = null
  payNotice.value = null
  if (key === 'enterprise') {
    // Enterprise : pas de self-serve — directement le pas suivant Contact Sales
    upgradeModalOpen.value = false
    navigateTo('/contact')
    return
  }
  upgradeModalOpen.value = true
}

function validLuhn(num: string) {
  const digits = num.replace(/\D/g, '')
  if (digits.length < 12 || digits.length > 19) return false
  let sum = 0
  let dbl = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i])
    if (dbl) {
      d *= 2
      if (d > 9) d -= 9
    }
    sum += d
    dbl = !dbl
  }
  return sum % 10 === 0
}

function validatePayment() {
  payError.value = null
  if (payMethod.value === 'card') {
    if (!validLuhn(cardNumber.value)) return l('Enter a valid card number.', 'Saisissez un numéro de carte valide.')
    if (!/^\d{2}\s*\/\s*\d{2}$/.test(cardExpiry.value)) return l('Expiry must be MM/YY.', 'La date d’expiration doit être MM/AA.')
    const [mm] = cardExpiry.value.split('/').map(s => Number(s.trim()))
    if (!mm || mm < 1 || mm > 12) return l('Expiry month must be 01–12.', 'Le mois d’expiration doit être 01–12.')
    if (!/^\d{3,4}$/.test(cardCvc.value)) return l('CVC must be 3–4 digits.', 'Le CVC doit contenir 3 à 4 chiffres.')
    if (cardName.value.trim().length < 3) return l('Enter the cardholder name.', 'Saisissez le nom du titulaire.')
  }
  else {
    const digits = momoNumber.value.replace(/\D/g, '')
    if (digits.length < 8 || digits.length > 12) {
      return l('Enter a valid Mobile Money number (8–12 digits).', 'Saisissez un numéro Mobile Money valide (8 à 12 chiffres).')
    }
  }
  return null
}

async function submitUpgrade() {
  payNotice.value = null
  const err = validatePayment()
  if (err) {
    payError.value = err
    return
  }
  payBusy.value = true
  try {
    // Le traitement réel des paiements n'est pas encore branché : on
    // enregistre la demande côté serveur si disponible, sinon on reste
    // honnête côté client.
    const res = await authedFetch(`${apiBase.value}/console/billing/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        plan: selectedPlanKey.value,
        cycle: billingCycle.value,
        method: payMethod.value,
      }),
    }).catch(() => null)

    if (res && res.ok) {
      payNotice.value = l('Subscription confirmed — thank you!', 'Abonnement confirmé — merci !')
      upgradeStep.value = 1
      selectedPlanKey.value = null
    }
    else {
      payError.value = l(
        'Online payment is not enabled yet on this server. Your plan choice is noted — payment activation is coming in the next release.',
        'Le paiement en ligne n’est pas encore activé sur ce serveur. Votre choix de plan est noté — l’activation arrive dans la prochaine version.',
      )
    }
  } finally {
    payBusy.value = false
  }
}

</script>

<template>
    <!-- Modal : changer de plan — étape 1 (plan) puis étape 2 (paiement) -->
    <div
      v-if="upgradeModalOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      @click.self="upgradeModalOpen = false"
    >
      <div class="max-h-[90vh] w-full overflow-y-auto rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-xl" :class="upgradeStep === 1 ? 'max-w-5xl' : 'max-w-2xl'">
        <div class="mb-4 flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <span class="font-code-inline text-[16px] text-amber-spark">💳</span>
            <h2 class="font-headline-sm text-headline-sm text-text-primary">
              {{ upgradeStep === 1 ? l('Choose Your Plan', 'Choisissez votre plan') : l('Payment Method', 'Moyen de paiement') }}
            </h2>
          </div>
          <button
            type="button"
            class="cursor-pointer rounded p-1 font-code-inline text-[18px] text-text-muted transition-colors hover:bg-charcoal-base hover:text-text-primary"
            :aria-label="l('Close', 'Fermer')"
            @click="upgradeModalOpen = false"
          >✕</button>
        </div>

        <!-- Étapes -->
        <div class="mb-4 flex items-center gap-2">
          <button
            type="button"
            class="flex items-center gap-1.5 rounded-full px-3 py-1 font-label-caps text-[10px] uppercase"
            :class="upgradeStep === 1 ? 'bg-rust-core text-on-primary-container' : 'bg-charcoal-base text-text-muted cursor-pointer hover:text-text-primary'"
            @click="upgradeStep === 2 && selectedPlanKey && (upgradeStep = 1)"
          >
            <span>1</span> {{ l('Plan', 'Plan') }}
          </button>
          <span class="h-px w-6 bg-steel-accent" />
          <span
            class="flex items-center gap-1.5 rounded-full px-3 py-1 font-label-caps text-[10px] uppercase"
            :class="upgradeStep === 2 ? 'bg-rust-core text-on-primary-container' : 'bg-charcoal-base text-text-muted'"
          >
            <span>2</span> {{ l('Payment', 'Paiement') }}
          </span>
        </div>

        <!-- ÉTAPE 1 : les 3 plans payants -->
        <template v-if="upgradeStep === 1">
          <p class="mb-4 font-body-sm text-body-sm text-text-muted">
            {{ l('Upgrade unlocks higher quotas, custom domains, team seats and priority support — billed in USD or XAF according to your language.', 'L’upgrade débloque des quotas supérieurs, domaines personnalisés, sièges d’équipe et support prioritaire — facturé en USD ou XAF selon votre langue.') }}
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
                <span
                  v-if="p.featured"
                  class="rounded bg-rust-core/30 px-2 py-0.5 font-label-caps text-[10px] uppercase text-amber-spark"
                >{{ l('Popular', 'Populaire') }}</span>
              </div>
              <span class="mt-0.5 font-label-caps text-[10px] uppercase text-text-muted">{{ p.label }}</span>
              <div class="mt-3 flex items-baseline gap-1">
                <span class="font-headline-sm text-[24px] font-extrabold text-text-primary">{{ planPriceTag(p) }}</span>
                <span
                  v-if="p.monthly"
                  class="font-body-sm text-[11px] text-text-muted"
                >{{ l('/ month', '/ mois') }}</span>
              </div>
              <span v-if="p.yearly" class="font-code-inline text-[10px] text-amber-spark">
                {{ l(`or ${formatCurrency(p.yearly)}/mo billed annually`, `ou ${formatCurrency(p.yearly)}/mois facturé annuellement`) }}
              </span>
              <ul class="mt-3 flex flex-1 flex-col gap-1.5">
                <li
                  v-for="(f, i) in p.features"
                  :key="i"
                  class="flex items-start gap-1.5 font-body-sm text-[12px] text-text-primary"
                >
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
                :class="p.featured
                  ? 'bg-rust-core text-on-primary-container hover:bg-rust-light'
                  : 'bg-surface-bright text-text-primary hover:bg-steel-accent'"
                @click="openPlan(p.key)"
              >
                {{ p.key === 'pro' ? l('Deploy Pro', 'Déployer Pro') : l('Get Business', 'Choisir Business') }}
                <span class="ml-1">→</span>
              </button>
            </div>
          </div>
          <p class="mt-4 text-center font-body-sm text-[11px] text-text-muted">
            {{ l('All plans include unlimited bandwidth, edge functions, cron jobs and the full realtime engine.', 'Tous les plans incluent la bande passante illimitée, les Edge Functions, les Cron Jobs et le moteur realtime complet.') }}
          </p>
        </template>

        <!-- ÉTAPE 2 : moyen de paiement -->
        <template v-else-if="selectedPlan">
          <!-- Récapitulatif du plan choisi -->
          <div class="mb-4 flex flex-col gap-1.5 rounded-lg border border-rust-core/50 bg-rust-core/10 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span class="font-label-md text-label-md font-semibold text-text-primary">{{ selectedPlan.name }}</span>
              <span class="ml-2 font-label-caps text-[10px] uppercase text-text-muted">{{ selectedPlan.label }}</span>
            </div>
            <div class="flex items-center gap-2">
              <div class="flex rounded-lg border border-steel-accent bg-code-surface p-0.5">
                <button
                  type="button"
                  class="cursor-pointer rounded-md px-2.5 py-1 font-label-caps text-[10px] uppercase"
                  :class="billingCycle === 'monthly' ? 'bg-rust-core text-on-primary-container' : 'text-text-muted'"
                  @click="billingCycle = 'monthly'"
                >{{ l('Monthly', 'Mensuel') }}</button>
                <button
                  type="button"
                  class="cursor-pointer rounded-md px-2.5 py-1 font-label-caps text-[10px] uppercase"
                  :class="billingCycle === 'yearly' ? 'bg-rust-core text-on-primary-container' : 'text-text-muted'"
                  @click="billingCycle = 'yearly'"
                >{{ l('Yearly −20%', 'Annuel −20%') }}</button>
              </div>
              <span class="text-right">
                <span class="block font-headline-sm text-[18px] font-extrabold text-amber-spark">
                  {{ cyclePrice !== null ? `${formatCurrency(cyclePrice)}${billingCycle === 'monthly' ? l('', '') : l('/mo', '/mois')}` : l('Custom', 'Sur mesure') }}
                </span>
                <span v-if="annualTotal !== null" class="block font-code-inline text-[10px] text-text-muted">
                  {{ l(`Total ${formatCurrency(annualTotal)}/year`, `Total ${formatCurrency(annualTotal)}/an`) }}
                </span>
              </span>
            </div>
          </div>

          <!-- Choix du moyen -->
          <div class="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button
              v-for="m in [
                { key: 'card', icon: '▤', label: l('Card', 'Carte') },
                { key: 'mtn_momo', icon: '📱', label: 'MTN MoMo' },
                { key: 'airtel_momo', icon: '📱', label: 'Airtel MoMo' },
              ]"
              :key="m.key"
              type="button"
              class="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2 py-2 font-label-sm text-label-sm transition-colors"
              :class="payMethod === m.key
                ? 'border-rust-core bg-rust-core/15 text-text-primary'
                : 'border-steel-accent bg-code-surface text-text-muted hover:text-text-primary'"
              @click="payMethod = m.key as any"
            >
              <span class="font-code-inline text-[13px]">{{ m.icon }}</span>
              {{ m.label }}
            </button>
          </div>

          <!-- Formulaire selon le moyen -->
          <form v-if="payMethod === 'card'" class="grid grid-cols-1 gap-3 sm:grid-cols-2" @submit.prevent="submitUpgrade">
            <div class="flex flex-col gap-1 sm:col-span-2">
              <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Card Number', 'Numéro de carte') }}</label>
              <input v-model="cardNumber" type="text" inputmode="numeric" autocomplete="cc-number" placeholder="4242 4242 4242 4242" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
            </div>
            <div class="flex flex-col gap-1">
              <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Expiry (MM/YY)', 'Expiration (MM/AA)') }}</label>
              <input v-model="cardExpiry" type="text" autocomplete="cc-exp" placeholder="12/28" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
            </div>
            <div class="flex flex-col gap-1">
              <label class="font-label-caps text-[10px] uppercase text-text-muted">CVC</label>
              <input v-model="cardCvc" type="password" inputmode="numeric" autocomplete="cc-csc" placeholder="•••" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
            </div>
            <div class="flex flex-col gap-1 sm:col-span-2">
              <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Cardholder Name', 'Nom du titulaire') }}</label>
              <input v-model="cardName" type="text" autocomplete="cc-name" :placeholder="l('Alex Moreau', 'Alex Moreau')" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
            </div>
          </form>
          <form v-else class="flex flex-col gap-1" @submit.prevent="submitUpgrade">
            <label class="font-label-caps text-[10px] uppercase text-text-muted">
              {{ payMethod === 'mtn_momo' ? l('MTN Mobile Money Number', 'Numéro MTN Mobile Money') : l('Airtel Mobile Money Number', 'Numéro Airtel Mobile Money') }}
            </label>
            <input v-model="momoNumber" type="tel" placeholder="+237 6XX XX XX XX" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
            <span class="mt-1 font-body-sm text-[11px] text-text-muted">
              {{ l('You will receive a payment prompt (USSD push) on this number to confirm.', 'Vous recevrez une demande de paiement (push USSD) sur ce numéro pour confirmer.') }}
            </span>
          </form>

          <div v-if="payError" class="mt-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
            {{ payError }}
          </div>

          <div class="mt-4 flex items-center justify-between gap-3">
            <button
              type="button"
              class="cursor-pointer font-label-md text-label-md text-text-muted transition-colors hover:text-text-primary"
              @click="upgradeStep = 1"
            >
              ← {{ l('Back to plans', 'Retour aux plans') }}
            </button>
            <button
              type="button"
              :disabled="payBusy"
              class="cursor-pointer rounded-lg bg-rust-core px-5 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light disabled:opacity-50"
              @click="submitUpgrade"
            >
              {{ payBusy
                ? l('Processing…', 'Traitement…')
                : billingCycle === 'yearly' && annualTotal !== null
                  ? l(`Subscribe — ${formatCurrency(annualTotal)}/yr`, `S’abonner — ${formatCurrency(annualTotal)}/an`)
                  : l(`Subscribe — ${cyclePrice !== null ? formatCurrency(cyclePrice) : ''}/mo`, `S’abonner — ${cyclePrice !== null ? formatCurrency(cyclePrice) : ''}/mois`) }}
            </button>
          </div>
        </template>
      </div>
    </div>
</template>
