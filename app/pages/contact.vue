<script setup lang="ts">
const { l } = useI18n()
const config = useRuntimeConfig()
const apiBase = computed(() => String(config.public.apiUrl || 'http://localhost:8080').replace(/\/$/, ''))

useHead({ title: computed(() => l('Contact & Enterprise — Corten', 'Contact & Entreprise — Corten')) })

type TopicKey = 'enterprise' | 'selfhosted' | 'migration' | 'security'

const topics = computed(() => [
  { key: 'enterprise' as const, label: l('Enterprise Sales', 'Ventes Entreprise') },
  { key: 'selfhosted' as const, label: l('Self-Hosted & Air-Gap', 'Auto-hébergé & Air-Gap') },
  { key: 'migration' as const, label: l('Migration Support', 'Support Migration') },
  { key: 'security' as const, label: l('Security / DPA', 'Sécurité / DPA') },
])

const selectedTopic = ref<TopicKey>('enterprise')
const fullName = ref('')
const workEmail = ref('')
const company = ref('')
const scale = ref('10M - 100M req/mo')
const deployment = ref('Corten Cloud')
const message = ref('')
const requestNda = ref(false)
const submittedTicket = ref<{ id: string; topicKey: TopicKey } | null>(null)
const submitting = ref(false)
const submitError = ref<string | null>(null)

function getTopicLabel(key: TopicKey) {
  return topics.value.find(t => t.key === key)?.label ?? key
}

async function handleSubmit() {
  submitError.value = null
  const trimmedEmail = workEmail.value.trim()
  if (!trimmedEmail || !trimmedEmail.includes('@')) {
    submitError.value = l(
      'Please enter a valid email address.',
      'Veuillez saisir une adresse e-mail valide.',
    )
    return
  }
  if (!fullName.value.trim() || !company.value.trim() || !message.value.trim()) {
    submitError.value = l(
      'Name, company and message are required.',
      'Nom, société et message sont requis.',
    )
    return
  }

  submitting.value = true
  try {
    const res = await fetch(`${apiBase.value}/contact/inquiry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic: selectedTopic.value,
        full_name: fullName.value.trim(),
        work_email: trimmedEmail,
        company: company.value.trim(),
        scale: scale.value,
        deployment: deployment.value,
        message: message.value.trim(),
        nda_requested: requestNda.value,
      }),
    })
    if (!res.ok) {
      let msg = ''
      try {
        const b = await res.json()
        msg = b?.message || b?.error || ''
      } catch {
        // ignore
      }
      submitError.value = msg || l(`Server error (HTTP ${res.status}).`, `Erreur serveur (HTTP ${res.status}).`)
      return
    }
    const body = await res.json()
    const data = body?.data ?? body
    submittedTicket.value = {
      id: data.ticket_number || 'CRT-0000',
      topicKey: selectedTopic.value,
    }
    fullName.value = ''
    workEmail.value = ''
    company.value = ''
    message.value = ''
    requestNda.value = false
  } catch {
    submitError.value = l(
      `Cannot reach Corten server at ${apiBase.value}. Make sure corten-server is running.`,
      `Impossible de joindre le serveur Corten à ${apiBase.value}. Vérifiez que corten-server est démarré.`,
    )
  } finally {
    submitting.value = false
  }
}

const directEmails = computed(() => [
  { label: l('Enterprise Sales', 'Ventes Entreprise'), address: 'enterprise@corten.dev' },
  { label: l('Security & PGP', 'Sécurité & PGP'), address: 'security@corten.dev' },
  { label: l('Legal & DPA', 'Juridique & DPA'), address: 'legal@corten.dev' },
])

const diagCmd = 'curl -fsS http://localhost:8080/healthz && docker compose logs --tail=50 corten'
const copiedKey = ref<string | null>(null)

async function copyValue(key: string, val: string) {
  await navigator.clipboard.writeText(val)
  copiedKey.value = key
  setTimeout(() => {
    if (copiedKey.value === key) copiedKey.value = null
  }, 1500)
}
</script>

<template>
  <div class="flex w-full flex-col">
    <!-- Section 1: Hero Header (2-Column) -->
    <section class="relative w-full overflow-hidden py-space-3xl">
      <!-- Subtle atmospheric rust & amber glow -->
      <div class="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-rust-core/10 blur-3xl" />
      <div class="pointer-events-none absolute -left-24 top-1/2 h-72 w-72 rounded-full bg-amber-spark/5 blur-3xl" />

      <div class="relative mx-auto max-w-[1200px] px-margin">
        <div class="grid grid-cols-1 items-start gap-gutter lg:grid-cols-12">
          <!-- Left Column (7 cols) -->
          <div class="flex flex-col gap-space-lg lg:col-span-7">
            <div class="flex flex-wrap items-center gap-space-sm">
              <span class="font-label-caps text-label-caps uppercase tracking-widest text-amber-spark">
                {{ l('COMPANY / CONTACT & ENTERPRISE', 'ENTREPRISE / CONTACT & ENTREPRISE') }}
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-space-sm">
              <span class="inline-flex items-center gap-space-xs rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps uppercase text-amber-spark">
                <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-spark" />
                SLA &lt; 15 MIN
              </span>
              <span class="inline-flex items-center rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-primary">
                {{ l('DEDICATED CLUSTERS', 'CLUSTERS DÉDIÉS') }}
              </span>
              <span class="inline-flex items-center rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-primary">
                {{ l('AIR-GAPPED READY', 'PRÊT POUR AIR-GAP') }}
              </span>
            </div>

            <h1 class="font-display text-display-mobile tracking-tight text-text-primary sm:text-display">
              {{ l('Talk to our systems engineers.', 'Parlez à nos ingénieurs systèmes.') }}
            </h1>

            <p class="max-w-2xl font-body-lg text-body-lg text-text-muted">
              {{ l(
                'Whether you are migrating collections from Firebase or Supabase, deploying an air-gapped self-hosted binary, or configuring custom enterprise SLAs — connect directly with the team that builds Corten.',
                'Que vous migriez des collections depuis Firebase ou Supabase, déployiez un binaire auto-hébergé air-gapped ou configuriez un SLA entreprise sur mesure — échangez directement avec l’équipe qui construit Corten.',
              ) }}
            </p>
          </div>

          <!-- Right Column (5 cols): Live Response & Routing Telemetry Card -->
          <div class="lg:col-span-5">
            <div class="flex flex-col gap-space-lg rounded-xl bg-surface-container p-space-lg shadow-xl">
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-space-sm">
                  <span class="h-2.5 w-2.5 animate-pulse rounded-full bg-amber-spark" />
                  <span class="font-label-caps text-label-caps uppercase text-text-primary">
                    {{ l('ENTERPRISE DESK • ONLINE', 'DESK ENTREPRISE • EN LIGNE') }}
                  </span>
                </div>
                <span class="font-code-inline text-code-inline text-amber-spark">UTC+01:00</span>
              </div>

              <div class="grid grid-cols-2 gap-space-md">
                <div class="flex flex-col gap-space-xs rounded-lg bg-code-surface p-space-md">
                  <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('AVG RESPONSE', 'RÉPONSE MOY.') }}</span>
                  <span class="font-headline-lg text-headline-lg text-amber-spark">&lt; 15 min</span>
                  <span class="font-body-sm text-body-sm text-text-muted">{{ l('Direct to L3 Engineer', 'Direct ingénieur N3') }}</span>
                </div>
                <div class="flex flex-col justify-between gap-space-xs rounded-lg bg-code-surface p-space-md">
                  <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('QUEUE LATENCY', 'LATENCE FILE') }}</span>
                  <svg aria-hidden="true" class="h-10 w-full text-amber-spark" fill="none" viewBox="0 0 140 36">
                    <path d="M2 28 L22 24 L42 26 L62 16 L82 19 L102 10 L122 13 L138 6" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" />
                    <circle cx="138" cy="6" fill="currentColor" r="3" />
                  </svg>
                  <span class="font-body-sm text-body-sm text-text-muted">{{ l('99.4% within SLA', '99,4 % dans le SLA') }}</span>
                </div>
              </div>

              <div class="flex flex-col gap-space-xs rounded-lg bg-surface-container-low p-space-md">
                <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('ACTIVE ENGINEERING REGIONS', 'RÉGIONS D’INGÉNIERIE ACTIVES') }}</span>
                <div class="flex items-center justify-between pt-space-xs">
                  <span class="font-body-md text-body-md font-medium text-text-primary">Paris • San Francisco • Tokyo</span>
                  <span class="font-code-inline text-[18px] text-amber-spark">🌐</span>
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-space-sm pt-space-xs">
                <span class="inline-flex items-center gap-space-xs rounded bg-code-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-muted">
                  <span class="text-rust-light">✓</span>
                  {{ l('GDPR / DPA', 'RGPD / DPA') }}
                </span>
                <span class="inline-flex items-center gap-space-xs rounded bg-code-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-muted">
                  <span class="text-rust-light">✓</span>
                  AES-256-GCM
                </span>
                <span class="inline-flex items-center gap-space-xs rounded bg-code-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-muted">
                  <span class="text-rust-light">✓</span>
                  {{ l('AIR-GAP READY', 'PRÊT AIR-GAP') }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Section 2: Main 2-Column Content (Form + Direct Channels) -->
    <section class="w-full pb-space-3xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="grid grid-cols-1 items-start gap-gutter lg:grid-cols-12">
          <!-- Left (7 cols): Interactive Enterprise & Contact Form -->
          <div class="lg:col-span-7">
            <div class="rounded-xl bg-surface-container p-space-xl shadow-xl">
              <div class="flex flex-col gap-space-xs pb-space-lg">
                <span class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('DIRECT INTAKE', 'PRISE EN CHARGE DIRECTE') }}</span>
                <h2 class="font-headline-md text-headline-md text-text-primary">{{ l('Route your architecture inquiry', 'Orientez votre demande d’architecture') }}</h2>
              </div>

              <form class="flex flex-col gap-space-lg" @submit.prevent="handleSubmit">
                <!-- Topic Selector Pills -->
                <div class="flex flex-col gap-space-sm">
                  <label class="font-label-md text-label-md text-text-primary">{{ l('Inquiry Topic', 'Sujet de la demande') }}</label>
                  <div class="flex flex-wrap gap-space-sm">
                    <button
                      v-for="t in topics"
                      :key="t.key"
                      type="button"
                      class="cursor-pointer rounded px-space-md py-2 font-label-md text-label-md transition-all"
                      :class="selectedTopic === t.key
                        ? 'bg-rust-core text-on-primary-container'
                        : 'bg-surface-container-low text-text-muted hover:bg-surface-container-high hover:text-text-primary'"
                      @click="selectedTopic = t.key"
                    >
                      {{ t.label }}
                    </button>
                  </div>
                </div>

                <!-- Name & Email -->
                <div class="grid grid-cols-1 gap-space-md sm:grid-cols-2">
                  <div class="flex flex-col gap-space-xs">
                    <label class="font-label-md text-label-md text-text-primary" for="full-name">{{ l('Full Name', 'Nom complet') }}</label>
                    <input
                      id="full-name"
                      v-model="fullName"
                      type="text"
                      required
                      placeholder="Elena Vance"
                      class="w-full rounded bg-charcoal-base px-space-md py-2.5 font-body-md text-body-md text-text-primary transition-colors placeholder:text-text-muted/60 focus:bg-code-surface focus:outline-none"
                    >
                  </div>
                  <div class="flex flex-col gap-space-xs">
                    <label class="font-label-md text-label-md text-text-primary" for="work-email">{{ l('Work Email', 'E-mail professionnel') }}</label>
                    <input
                      id="work-email"
                      v-model="workEmail"
                      type="email"
                      required
                      placeholder="elena@acme-systems.io"
                      class="w-full rounded bg-charcoal-base px-space-md py-2.5 font-body-md text-body-md text-text-primary transition-colors placeholder:text-text-muted/60 focus:bg-code-surface focus:outline-none"
                    >
                  </div>
                </div>

                <!-- Company -->
                <div class="flex flex-col gap-space-xs">
                  <label class="font-label-md text-label-md text-text-primary" for="company">{{ l('Company / Organization', 'Entreprise / Organisation') }}</label>
                  <input
                    id="company"
                    v-model="company"
                    type="text"
                    required
                    placeholder="Acme Distributed Systems Inc."
                    class="w-full rounded bg-charcoal-base px-space-md py-2.5 font-body-md text-body-md text-text-primary transition-colors placeholder:text-text-muted/60 focus:bg-code-surface focus:outline-none"
                  >
                </div>

                <!-- Estimated Scale & Deployment Model -->
                <div class="grid grid-cols-1 gap-space-md sm:grid-cols-2">
                  <div class="flex flex-col gap-space-xs">
                    <label class="font-label-md text-label-md text-text-primary" for="scale">{{ l('Estimated Scale', 'Volume estimé') }}</label>
                    <select
                      id="scale"
                      v-model="scale"
                      class="w-full rounded bg-charcoal-base px-space-md py-2.5 font-body-md text-body-md text-text-primary transition-colors focus:bg-code-surface focus:outline-none"
                    >
                      <option value="< 10M req/mo">{{ l('< 10M req/mo', '< 10 M req/mois') }}</option>
                      <option value="10M - 100M req/mo">{{ l('10M - 100M req/mo', '10 M - 100 M req/mois') }}</option>
                      <option value="100M+ req/mo / Dedicated">{{ l('100M+ req/mo / Dedicated', '100 M+ req/mois / Dédié') }}</option>
                    </select>
                  </div>
                  <div class="flex flex-col gap-space-xs">
                    <label class="font-label-md text-label-md text-text-primary" for="deployment">{{ l('Deployment Model', 'Modèle de déploiement') }}</label>
                    <select
                      id="deployment"
                      v-model="deployment"
                      class="w-full rounded bg-charcoal-base px-space-md py-2.5 font-body-md text-body-md text-text-primary transition-colors focus:bg-code-surface focus:outline-none"
                    >
                      <option value="Corten Cloud">Corten Cloud</option>
                      <option value="Self-Hosted Docker / K8s">{{ l('Self-Hosted Docker / K8s', 'Auto-hébergé Docker / K8s') }}</option>
                      <option value="Air-Gapped Sovereign">{{ l('Air-Gapped Sovereign', 'Souverain Air-Gapped') }}</option>
                    </select>
                  </div>
                </div>

                <!-- Message -->
                <div class="flex flex-col gap-space-xs">
                  <label class="font-label-md text-label-md text-text-primary" for="message">{{ l('Architecture & Workload Details', 'Détails d’architecture & charge') }}</label>
                  <textarea
                    id="message"
                    v-model="message"
                    rows="4"
                    required
                    :placeholder="l('Tell us about your current data volume, latency targets, or compliance requirements...', 'Parlez-nous de votre volume de données, objectifs de latence ou exigences de conformité...')"
                    class="w-full resize-none rounded bg-charcoal-base px-space-md py-2.5 font-body-md text-body-md text-text-primary transition-colors placeholder:text-text-muted/60 focus:bg-code-surface focus:outline-none"
                  />
                </div>

                <!-- Mutual NDA Checkbox -->
                <label class="flex cursor-pointer select-none items-center gap-space-sm">
                  <input
                    v-model="requestNda"
                    type="checkbox"
                    class="h-4 w-4 cursor-pointer rounded bg-charcoal-base accent-rust-core"
                  >
                  <span class="font-body-md text-body-md text-text-muted">{{ l('Request a signed Mutual NDA & Security Architecture Dossier', 'Demander un NDA mutuel signé & le dossier d’architecture sécurité') }}</span>
                </label>

                <!-- Submit CTA -->
                <div class="flex flex-col justify-between gap-space-md pt-space-sm sm:flex-row sm:items-center">
                  <button
                    type="submit"
                    class="inline-flex cursor-pointer items-center justify-center gap-space-sm rounded bg-rust-core px-space-lg py-3 font-label-md text-label-md font-semibold text-on-primary-container shadow-md transition-all hover:bg-rust-light"
                  >
                    <span>{{ l('Send Inquiry to Engineering', 'Envoyer la demande à l’ingénierie') }}</span>
                    <span>→</span>
                  </button>
                  <span class="font-body-sm text-body-sm text-text-muted">
                    {{ l('No SDRs. Replies come directly from solutions engineers.', 'Pas de SDR. Les réponses viennent directement des ingénieurs solutions.') }}
                  </span>
                </div>

                <!-- Error Banner -->
                <div
                  v-if="submitError"
                  class="rounded-lg bg-error-container/50 px-space-md py-space-sm font-body-sm text-body-sm text-error"
                >
                  {{ submitError }}
                </div>

                <!-- Form Confirmation Banner -->
                <div
                  v-if="submittedTicket"
                  class="flex items-center gap-space-md rounded-lg bg-code-surface p-space-md"
                >
                  <span class="font-code-inline text-[22px] text-amber-spark">✓</span>
                  <div class="flex flex-col">
                    <span class="font-label-md text-label-md text-text-primary">{{ l(`Inquiry routed to L3 Engineering Desk (${getTopicLabel(submittedTicket.topicKey)})`, `Demande transmise au Desk Ingénierie N3 (${getTopicLabel(submittedTicket.topicKey)})`) }}</span>
                    <span class="font-body-sm text-body-sm text-text-muted">{{ l(`Ticket #${submittedTicket.id} created. Expect a response within 15 minutes.`, `Ticket #${submittedTicket.id} créé. Réponse attendue sous 15 minutes.`) }}</span>
                  </div>
                </div>
              </form>
            </div>
          </div>

          <!-- Right (5 cols): Direct Engineering Channels & Offices -->
          <div class="flex flex-col gap-gutter lg:col-span-5">
            <!-- Card 1: Direct Email Routing -->
            <div class="flex flex-col gap-space-md rounded-xl bg-surface-container p-space-lg shadow-md">
              <div class="flex items-center justify-between">
                <span class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('DIRECT EMAIL ROUTING', 'ROUTAGE E-MAIL DIRECT') }}</span>
                <span class="font-code-inline text-[18px] text-text-muted">@</span>
              </div>
              <div class="flex flex-col gap-space-sm">
                <div
                  v-for="item in directEmails"
                  :key="item.address"
                  class="flex items-center justify-between rounded-lg bg-code-surface px-space-md py-2.5"
                >
                  <div class="flex min-w-0 flex-col">
                    <span class="font-body-sm text-body-sm text-text-muted">{{ item.label }}</span>
                    <a
                      :href="`mailto:${item.address}`"
                      class="truncate font-code-inline text-code-inline text-text-primary transition-colors hover:text-amber-spark"
                    >{{ item.address }}</a>
                  </div>
                  <button
                    type="button"
                    :aria-label="l(`Copy ${item.address}`, `Copier ${item.address}`)"
                    class="cursor-pointer rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps transition-colors hover:bg-surface-container-high"
                    :class="copiedKey === item.address ? 'text-amber-spark' : 'text-text-muted hover:text-amber-spark'"
                    @click="copyValue(item.address, item.address)"
                  >
                    {{ copiedKey === item.address ? '✓' : l('COPY', 'COPIER') }}
                  </button>
                </div>
              </div>
            </div>

            <!-- Card 2: Global Engineering Hubs -->
            <div class="flex flex-col gap-space-md rounded-xl bg-surface-container p-space-lg shadow-md">
              <div class="flex items-center justify-between">
                <span class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('GLOBAL ENGINEERING HUBS', 'BUREAUX D’INGÉNIERIE') }}</span>
                <span class="font-code-inline text-[16px] text-text-muted">⌖</span>
              </div>
              <div class="grid grid-cols-1 gap-space-md sm:grid-cols-2">
                <div class="flex flex-col gap-space-xs rounded-lg bg-surface-container-low p-space-md">
                  <span class="font-headline-sm text-headline-sm text-text-primary">Paris Foundry</span>
                  <span class="font-body-sm text-body-sm text-text-muted">14 Rue de Turbigo<br>75001 Paris, France</span>
                  <span class="pt-space-xs font-code-inline text-code-inline text-amber-spark">EU-WEST-1</span>
                </div>
                <div class="flex flex-col gap-space-xs rounded-lg bg-surface-container-low p-space-md">
                  <span class="font-headline-sm text-headline-sm text-text-primary">San Francisco</span>
                  <span class="font-body-sm text-body-sm text-text-muted">548 Market St<br>San Francisco, CA 94104</span>
                  <span class="pt-space-xs font-code-inline text-code-inline text-amber-spark">US-WEST-2</span>
                </div>
              </div>
            </div>

            <!-- Card 3: Diagnostics Quick-Check -->
            <div class="flex flex-col gap-space-md rounded-xl bg-code-surface p-space-lg shadow-md">
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-space-sm">
                  <span class="h-2 w-2 animate-pulse rounded-full bg-amber-spark" />
                  <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('DIAGNOSTICS QUICK-CHECK', 'DIAGNOSTIC RAPIDE') }}</span>
                </div>
                <button
                  type="button"
                  class="inline-flex cursor-pointer items-center gap-space-xs rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps uppercase transition-colors hover:bg-surface-container-high"
                  :class="copiedKey === 'diag' ? 'text-amber-spark' : 'text-text-muted hover:text-amber-spark'"
                  @click="copyValue('diag', diagCmd)"
                >
                  <span>{{ copiedKey === 'diag' ? l('✓ COPIED', '✓ COPIÉ') : l('COPY', 'COPIER') }}</span>
                </button>
              </div>
              <div class="overflow-x-auto rounded bg-charcoal-base p-space-md">
                <code class="whitespace-nowrap font-code-inline text-code-inline text-amber-spark">
                  $ {{ diagCmd }}
                </code>
              </div>
              <p class="font-body-sm text-body-sm text-text-muted">
                {{ l('Capture your instance health probe and recent', 'Capturez la sonde de santé de votre instance et les journaux récents') }}
                <code class="font-code-inline text-text-primary">corten-server</code>
                {{ l('logs to attach with a priority engineering inquiry.', 'pour les joindre à une demande prioritaire.') }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Section 3: Enterprise Guarantees (3-Column Grid) -->
    <section class="w-full bg-surface-container-low py-space-3xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="flex flex-col gap-space-xs pb-space-xl">
          <span class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('ENTERPRISE GUARANTEES', 'GARANTIES ENTREPRISE') }}</span>
          <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Engineered for zero-downtime workloads.', 'Conçu pour les charges sans interruption.') }}</h2>
        </div>

        <div class="grid grid-cols-1 gap-gutter md:grid-cols-3">
          <div class="flex flex-col gap-space-md rounded-xl bg-surface-container p-space-xl shadow-md transition-colors hover:bg-surface-container-high">
            <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-code-surface font-code-inline text-[20px] text-amber-spark">
              ⚡
            </div>
            <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('99.995% Uptime SLA', 'SLA de disponibilité 99,995 %') }}</h3>
            <p class="font-body-md text-body-md text-text-muted">
              {{ l(
                'Backed by contractual service credits and redundant PostgreSQL + S3-compatible clusters across isolated availability zones.',
                'Garanti par des crédits de service contractuels et des clusters PostgreSQL + S3 redondants sur des zones de disponibilité isolées.',
              ) }}
            </p>
          </div>

          <div class="flex flex-col gap-space-md rounded-xl bg-surface-container p-space-xl shadow-md transition-colors hover:bg-surface-container-high">
            <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-code-surface font-code-inline text-[20px] text-rust-light">
              ⇄
            </div>
            <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Zero-Lock-In Migration', 'Migration sans verrouillage') }}</h3>
            <p class="font-body-md text-body-md text-text-muted">
              {{ l(
                'Dedicated engineering support for live Firebase & Supabase cutovers with zero-downtime dual-writes and standard JSONB/S3 exports.',
                'Support ingénierie dédié pour vos bascules Firebase & Supabase à chaud avec double-écriture 0-downtime et exports JSONB/S3 standards.',
              ) }}
            </p>
          </div>

          <div class="flex flex-col gap-space-md rounded-xl bg-surface-container p-space-xl shadow-md transition-colors hover:bg-surface-container-high">
            <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-code-surface font-code-inline text-[20px] text-amber-spark">
              🔒
            </div>
            <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Sovereign & Air-Gapped', 'Souverain & Air-Gapped') }}</h3>
            <p class="font-body-md text-body-md text-text-muted">
              {{ l(
                'Single static Rust binary with per-project HKDF-SHA256 + AES-256-GCM encryption, zero telemetry, and full self-hosted autonomy.',
                'Binaire statique Rust unique avec chiffrement HKDF-SHA256 + AES-256-GCM par projet, zéro télémétrie et autonomie complète en auto-hébergement.',
              ) }}
            </p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
