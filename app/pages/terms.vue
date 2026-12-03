<script setup lang="ts">
const { l } = useI18n()

useHead({ title: computed(() => l('Terms of Service — Corten', 'Conditions d’utilisation — Corten')) })

const tocItems = computed(() => [
  { id: 'section-01', num: '01.', label: l('Acceptance & Account Terms', 'Acceptation & conditions de compte') },
  { id: 'section-02', num: '02.', label: l('Free Tier & Quotas', 'Offre gratuite & quotas') },
  { id: 'section-03', num: '03.', label: l('Billing & Subscriptions', 'Facturation & abonnements') },
  { id: 'section-04', num: '04.', label: l('Acceptable Use Policy', 'Politique d’utilisation acceptable') },
  { id: 'section-05', num: '05.', label: l('Service Level Agreement (SLA)', 'Accord de niveau de service (SLA)') },
  { id: 'section-06', num: '06.', label: l('Intellectual Property & Open Source', 'Propriété intellectuelle & open source') },
  { id: 'section-07', num: '07.', label: l('Limitation of Liability', 'Limitation de responsabilité') },
])

const activeSection = ref('section-01')
const copiedLegal = ref(false)

async function copyLegalEmail() {
  await navigator.clipboard.writeText('legal@corten.dev')
  copiedLegal.value = true
  setTimeout(() => (copiedLegal.value = false), 1800)
}

let observer: IntersectionObserver | null = null

onMounted(() => {
  const articles = document.querySelectorAll('article[id^="section-"]')
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute('id')
          if (id) activeSection.value = id
        }
      }
    },
    { rootMargin: '-20% 0px -65% 0px', threshold: 0 },
  )
  articles.forEach((el) => observer?.observe(el))
})

onUnmounted(() => {
  observer?.disconnect()
})
</script>

<template>
  <div class="flex w-full flex-col">
    <!-- Hero Header -->
    <section class="relative w-full overflow-hidden bg-surface-container-low py-space-3xl">
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-br from-rust-core/10 via-transparent to-amber-spark/5" />
      <div class="relative z-10 mx-auto max-w-[1200px] px-margin">
        <!-- Breadcrumb -->
        <nav aria-label="Breadcrumb" class="mb-space-lg flex items-center gap-space-sm">
          <NuxtLink to="/privacy" class="font-label-caps text-label-caps uppercase text-text-muted transition-colors hover:text-text-primary">{{ l('Legal', 'Juridique') }}</NuxtLink>
          <span class="font-code-inline text-code-inline text-steel-accent">/</span>
          <span class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('Terms of Service', 'Conditions d’utilisation') }}</span>
        </nav>

        <!-- Metadata Badges -->
        <div class="mb-space-lg flex flex-wrap items-center gap-space-sm">
          <span class="inline-flex items-center gap-space-xs rounded bg-code-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-amber-spark shadow-sm">
            <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-spark" />
            {{ l('EFFECTIVE: DEC 2026', 'EN VIGUEUR : DÉC. 2026') }}
          </span>
          <span class="inline-flex items-center rounded bg-charcoal-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-primary shadow-sm">
            {{ l('VERSION 2.4', 'VERSION 2.4') }}
          </span>
          <span class="inline-flex items-center rounded bg-charcoal-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-rust-light shadow-sm">
            APACHE 2.0 / MIT (OSS)
          </span>
        </div>

        <!-- Title & Subtitle -->
        <div class="max-w-3xl space-y-space-md">
          <h1 class="font-display text-display-mobile tracking-tight text-text-primary sm:text-display">{{ l('Terms of Service', 'Conditions d’utilisation') }}</h1>
          <p class="font-body-lg text-body-lg text-text-muted">
            {{ l('Governing your use of the Corten Cloud platform, developer console (', 'Régissant votre utilisation de la plateforme Corten Cloud, de la console développeur (') }}<span class="rounded bg-code-surface px-1.5 py-0.5 font-code-inline text-code-inline text-rust-light">app.corten.dev</span>), {{ l('official SDKs, and enterprise SLA agreements.', 'des SDKs officiels et des accords SLA entreprise.') }}
          </p>
        </div>
      </div>
    </section>

    <!-- Main Two-Column Legal Layout -->
    <section class="w-full py-space-3xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="grid grid-cols-1 items-start gap-space-2xl lg:grid-cols-12">
          <!-- Left Sticky Table of Contents -->
          <aside class="space-y-space-lg lg:sticky lg:top-24 lg:col-span-4">
            <div class="rounded-xl bg-surface-container-low p-space-lg shadow-md">
              <div class="mb-space-md flex items-center justify-between">
                <span class="font-label-caps text-label-caps uppercase tracking-widest text-text-muted">{{ l('ON THIS PAGE', 'SUR CETTE PAGE') }}</span>
                <span class="font-code-inline text-[16px] text-rust-light">≡</span>
              </div>
              <nav class="flex flex-col gap-space-xs">
                <a
                  v-for="item in tocItems"
                  :key="item.id"
                  :href="`#${item.id}`"
                  class="group flex items-center gap-space-sm rounded-lg px-space-sm py-2 font-label-md text-label-md transition-all"
                  :class="activeSection === item.id
                    ? 'bg-charcoal-surface text-text-primary'
                    : 'text-text-muted hover:bg-charcoal-surface/50 hover:text-text-primary'"
                >
                  <span
                    class="font-code-inline text-code-inline"
                    :class="activeSection === item.id ? 'text-amber-spark' : 'text-rust-light group-hover:text-amber-spark'"
                  >{{ item.num }}</span>
                  <span class="truncate">{{ item.label }}</span>
                </a>
              </nav>
            </div>

            <!-- Quick Legal Metadata Card -->
            <div class="space-y-space-sm rounded-xl bg-code-surface p-space-lg shadow-sm">
              <div class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('DOCUMENT HASH (SHA-256)', 'EMPREINTE DU DOCUMENT (SHA-256)') }}</div>
              <div class="break-all font-code-inline text-code-inline text-rust-light">
                8f4e2a9c1b7d03e6...94a1c8f2
              </div>
              <div class="flex items-center justify-between pt-space-xs">
                <span class="font-body-sm text-body-sm text-text-muted">{{ l('Jurisdiction', 'Juridiction') }}</span>
                <span class="font-label-md text-label-md text-text-primary">{{ l('Delaware, USA', 'Delaware, États-Unis') }}</span>
              </div>
            </div>
          </aside>

          <!-- Right Main Legal Content Area -->
          <div class="space-y-space-3xl lg:col-span-8">
            <!-- Section 01 -->
            <article id="section-01" class="scroll-mt-24 space-y-space-md">
              <div class="flex items-center gap-space-sm">
                <span class="rounded bg-code-surface px-space-sm py-1 font-code-inline text-code-inline text-amber-spark">01 //</span>
                <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Acceptance & Account Terms', 'Acceptation & conditions de compte') }}</h2>
              </div>
              <p class="font-body-lg text-body-lg text-on-surface">
                {{ l('By accessing or using the Corten Cloud platform, the developer console at', 'En accédant ou en utilisant la plateforme Corten Cloud, la console développeur à l’adresse') }} <span class="font-code-inline text-code-inline text-rust-light">app.corten.dev</span>, {{ l('our REST and WebSocket APIs, or any official Corten client SDKs (', 'nos API REST et WebSocket, ou tout SDK client Corten officiel (') }}<code class="font-code-inline text-amber-spark">@corten/sdk</code>, <code class="font-code-inline text-amber-spark">corten-sdk</code>, <code class="font-code-inline text-amber-spark">corten_sdk_flutter</code>{{ l(' — collectively, the “Services”), you agree to be bound by these Terms of Service (“Terms”) on behalf of yourself or the legal entity you represent.', ' — collectivement, les « Services »), vous acceptez d’être lié par les présentes Conditions d’utilisation (« Conditions ») pour votre compte ou celui de l’entité légale que vous représentez.') }}
              </p>
              <p class="font-body-md text-body-md text-text-muted">
                {{ l('You must be at least 18 years of age (or the age of majority in your jurisdiction) to create an organization. You are responsible for safeguarding your project API keys (', 'Vous devez avoir au moins 18 ans (ou l’âge de la majorité dans votre juridiction) pour créer une organisation. Vous êtes responsable de la protection de vos clés API de projet (') }}<code class="font-code-inline text-amber-spark">corten_*</code>), {{ l('Console JWTs, and OAuth provider credentials. Corten Technologies, Inc. (“Corten”) is not liable for any loss or unauthorized database mutations resulting from compromised credentials.', 'des JWT de la Console et des identifiants OAuth. Corten Technologies, Inc. (« Corten ») n’est pas responsable des pertes ou des modifications non autorisées de la base de données résultant d’identifiants compromis.') }}
              </p>
            </article>

            <!-- Section 02 -->
            <article id="section-02" class="scroll-mt-24 space-y-space-md">
              <div class="flex items-center gap-space-sm">
                <span class="rounded bg-code-surface px-space-sm py-1 font-code-inline text-code-inline text-amber-spark">02 //</span>
                <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Free Tier & Quotas', 'Offre gratuite & quotas') }}</h2>
              </div>

              <!-- Summary Callout -->
              <div class="flex items-start gap-space-md rounded-xl bg-charcoal-surface p-space-lg shadow-md">
                <span class="mt-0.5 shrink-0 font-code-inline text-[20px] text-amber-spark">⚡</span>
                <div class="space-y-space-xs">
                  <div class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('QUOTA POLICY SUMMARY', 'RÉSUMÉ DE LA POLITIQUE DE QUOTAS') }}</div>
                  <p class="font-body-md text-body-md text-text-primary">
                    {{ l('Free Tier: 100k req/day resets at 00:00 UTC — reads are never blocked.', 'Offre gratuite : 100k requêtes/jour réinitialisées à 00h00 UTC — les lectures ne sont jamais bloquées.') }}
                  </p>
                </div>
              </div>

              <p class="font-body-md text-body-md text-text-muted">
                {{ l('Corten provides a perpetual Free Tier designed for prototyping, personal projects, and open-source evaluation. Free Tier projects include up to 100,000 real-time API requests per 24-hour UTC window, 1 GB of encrypted NVMe-backed storage, and 500 concurrent WebSocket connections.', 'Corten propose une offre gratuite perpétuelle conçue pour le prototypage, les projets personnels et l’évaluation open source. Les projets de l’offre gratuite incluent jusqu’à 100 000 requêtes API temps réel par fenêtre de 24 heures UTC, 1 Go de stockage chiffré sur NVMe et 500 connexions WebSocket simultanées.') }}
              </p>
              <p class="font-body-md text-body-md text-text-muted">
                {{ l('If your project exceeds the daily API request limit on the Free Tier, new write requests return HTTP', 'Si votre projet dépasse la limite quotidienne de requêtes API sur l’offre gratuite, les nouvelles requêtes d’écriture renvoient HTTP') }} <span class="rounded bg-code-surface px-1.5 py-0.5 font-code-inline text-code-inline text-rust-light">429 Too Many Requests</span> {{ l('(with a', '(avec un en-tête') }} <code class="font-code-inline text-amber-spark">Retry-After</code>) {{ l('until the counter resets at', 'jusqu’à la réinitialisation du compteur à') }} <span class="font-code-inline text-code-inline text-text-primary">00:00 UTC</span>. {{ l('Exceeding Cloud storage upload or push notification quotas returns HTTP', 'Le dépassement des quotas de téléversement de stockage Cloud ou de notifications push renvoie HTTP') }} <span class="rounded bg-code-surface px-1.5 py-0.5 font-code-inline text-code-inline text-rust-light">402 Payment Required</span>. {{ l('Existing read queries and file downloads remain unblocked to preserve application availability.', 'Les requêtes de lecture et les téléchargements de fichiers en cours restent débloqués afin de préserver la disponibilité de l’application.') }}
              </p>
            </article>

            <!-- Section 03 -->
            <article id="section-03" class="scroll-mt-24 space-y-space-md">
              <div class="flex items-center gap-space-sm">
                <span class="rounded bg-code-surface px-space-sm py-1 font-code-inline text-code-inline text-amber-spark">03 //</span>
                <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Billing & Subscriptions', 'Facturation & abonnements') }}</h2>
              </div>
              <p class="font-body-md text-body-md text-text-muted">
                {{ l('Paid plans (Pro, Business, and Enterprise) are billed monthly or annually in advance based on your selected tier, plus any metered overages (storage volume, push notifications, or additional compute replicas) accrued during the preceding billing cycle.', 'Les plans payants (Pro, Business et Enterprise) sont facturés au mois ou à l’année, à l’avance, selon le palier sélectionné, plus les dépassements mesurés (volume de stockage, notifications push ou réplicas de calcul supplémentaires) accumulés au cours du cycle de facturation précédent.') }}
              </p>
              <p class="font-body-md text-body-md text-text-muted">
                {{ l('You may upgrade or downgrade your organization’s plan at any time from the Billing Console. Upgrades take effect immediately with prorated charges; downgrades take effect at the start of the next billing cycle. Unpaid invoices past 14 days may result in suspension of write operations, followed by archival after 30 days.', 'Vous pouvez à tout moment passer à un plan supérieur ou inférieur depuis la Console de facturation. Les upgrades prennent effet immédiatement avec des frais au prorata ; les downgrades prennent effet au début du cycle de facturation suivant. Les factures impayées au-delà de 14 jours peuvent entraîner la suspension des opérations d’écriture, puis l’archivage après 30 jours.') }}
              </p>
            </article>

            <!-- Section 04 -->
            <article id="section-04" class="scroll-mt-24 space-y-space-md">
              <div class="flex items-center gap-space-sm">
                <span class="rounded bg-code-surface px-space-sm py-1 font-code-inline text-code-inline text-amber-spark">04 //</span>
                <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Acceptable Use Policy', 'Politique d’utilisation acceptable') }}</h2>
              </div>
              <p class="font-body-md text-body-md text-text-muted">
                {{ l('You agree not to misuse the Corten platform or assist others in doing so. Prohibited activities include, without limitation:', 'Vous vous engagez à ne pas abuser de la plateforme Corten ni à aider d’autres à le faire. Les activités interdites incluent, sans s’y limiter :') }}
              </p>
              <ul class="space-y-space-sm rounded-xl bg-surface-container-low p-space-lg">
                <li class="flex items-start gap-space-sm font-body-md text-body-md text-on-surface">
                  <span class="mt-0.5 shrink-0 font-code-inline text-[15px] text-rust-light">&gt;_</span>
                  <span>{{ l('Executing cryptocurrency mining, unauthorized penetration testing, or distributed denial-of-service (DDoS) amplification against Corten Cloud nodes.', 'Exécuter du minage de cryptomonnaies, des tests d’intrusion non autorisés ou de l’amplification de déni de service distribué (DDoS) contre les nœuds Corten Cloud.') }}</span>
                </li>
                <li class="flex items-start gap-space-sm font-body-md text-body-md text-on-surface">
                  <span class="mt-0.5 shrink-0 font-code-inline text-[15px] text-rust-light">&gt;_</span>
                  <span>{{ l('Bypassing rate limits, multi-tenant isolation boundaries, or collection security rules (', 'Contourner les limites de débit, les frontières d’isolation multi-tenant ou les règles de sécurité des collections (') }}<code class="font-code-inline text-amber-spark">public</code> / <code class="font-code-inline text-amber-spark">authenticated</code> / <code class="font-code-inline text-amber-spark">owner</code> / <code class="font-code-inline text-amber-spark">admin</code>{{ l(') through malformed payloads.', ') au moyen de payloads malformés.') }}</span>
                </li>
                <li class="flex items-start gap-space-sm font-body-md text-body-md text-on-surface">
                  <span class="mt-0.5 shrink-0 font-code-inline text-[15px] text-rust-light">&gt;_</span>
                  <span>{{ l('Storing or transmitting unlawful content, malware, spam push notifications, or Regulated Protected Health Information (PHI) without an executed Business Associate Agreement (BAA).', 'Stocker ou transmettre du contenu illicite, des malwares, des notifications push de spam ou des informations de santé protégées réglementées (PHI) sans accord commercial associé (BAA) signé.') }}</span>
                </li>
              </ul>
            </article>

            <!-- Section 05 -->
            <article id="section-05" class="scroll-mt-24 space-y-space-md">
              <div class="flex items-center gap-space-sm">
                <span class="rounded bg-code-surface px-space-sm py-1 font-code-inline text-code-inline text-amber-spark">05 //</span>
                <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Service Level Agreement (SLA)', 'Accord de niveau de service (SLA)') }}</h2>
              </div>

              <!-- SLA Callout -->
              <div class="flex items-start gap-space-md rounded-xl bg-charcoal-surface p-space-lg shadow-md">
                <span class="mt-0.5 shrink-0 font-code-inline text-[20px] text-rust-light">✓</span>
                <div class="space-y-space-xs">
                  <div class="font-label-caps text-label-caps uppercase text-rust-light">{{ l('UPTIME GUARANTEE', 'GARANTIE DE DISPONIBILITÉ') }}</div>
                  <p class="font-body-md text-body-md text-text-primary">
                    {{ l('99.995% Uptime SLA on Pro & Business plans, backed by automated service credits.', 'SLA de disponibilité de 99,995 % sur les plans Pro & Business, soutenu par des crédits de service automatiques.') }}
                  </p>
                </div>
              </div>

              <p class="font-body-md text-body-md text-text-muted">
                {{ l('“Monthly Uptime Percentage” is calculated as the total number of minutes in a calendar month minus the number of minutes of Downtime suffered from all Unavailability events, divided by the total number of minutes in that month. If Corten fails to meet the target SLA, eligible customers may claim service credits according to the schedule below:', 'Le « pourcentage de disponibilité mensuel » est calculé comme le nombre total de minutes d’un mois calendaire, moins le nombre de minutes d’interruption subies lors de tous les événements d’indisponibilité, divisé par le nombre total de minutes de ce mois. Si Corten ne respecte pas le SLA cible, les clients éligibles peuvent réclamer des crédits de service selon le barème ci-dessous :') }}
              </p>

              <!-- Compact SLA Credit Table -->
              <div class="overflow-x-auto rounded-xl bg-surface-container-low shadow-md">
                <table class="w-full border-collapse text-left">
                  <thead>
                    <tr class="bg-code-surface">
                      <th class="px-space-md py-space-sm font-label-caps text-label-caps uppercase text-text-muted">{{ l('Monthly Uptime Percentage', 'Pourcentage de disponibilité mensuel') }}</th>
                      <th class="px-space-md py-space-sm font-label-caps text-label-caps uppercase text-text-muted">{{ l('Service Credit', 'Crédit de service') }}</th>
                      <th class="px-space-md py-space-sm font-label-caps text-label-caps uppercase text-text-muted">{{ l('Eligible Tiers', 'Paliers éligibles') }}</th>
                    </tr>
                  </thead>
                  <tbody class="font-body-md text-body-md">
                    <tr class="transition-colors hover:bg-rust-core/10">
                      <td class="px-space-md py-space-sm font-code-inline text-code-inline text-text-primary">99.90% – &lt; 99.995%</td>
                      <td class="px-space-md py-space-sm font-code-inline text-code-inline text-amber-spark">10%</td>
                      <td class="px-space-md py-space-sm text-text-muted">Pro, Business, Enterprise</td>
                    </tr>
                    <tr class="bg-charcoal-surface/40 transition-colors hover:bg-rust-core/10">
                      <td class="px-space-md py-space-sm font-code-inline text-code-inline text-text-primary">99.00% – &lt; 99.90%</td>
                      <td class="px-space-md py-space-sm font-code-inline text-code-inline text-amber-spark">25%</td>
                      <td class="px-space-md py-space-sm text-text-muted">Pro, Business, Enterprise</td>
                    </tr>
                    <tr class="transition-colors hover:bg-rust-core/10">
                      <td class="px-space-md py-space-sm font-code-inline text-code-inline text-text-primary">&lt; 99.00%</td>
                      <td class="px-space-md py-space-sm font-code-inline text-code-inline text-rust-light">50%</td>
                      <td class="px-space-md py-space-sm text-text-muted">Business, Enterprise</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </article>

            <!-- Section 06 -->
            <article id="section-06" class="scroll-mt-24 space-y-space-md">
              <div class="flex items-center gap-space-sm">
                <span class="rounded bg-code-surface px-space-sm py-1 font-code-inline text-code-inline text-amber-spark">06 //</span>
                <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Intellectual Property & Open Source', 'Propriété intellectuelle & open source') }}</h2>
              </div>
              <p class="font-body-md text-body-md text-text-muted">
                {{ l('You retain all right, title, and interest in and to your Customer Data, schemas, and application code deployed to Corten. Corten claims no ownership over your data.', 'Vous conservez tous les droits, titres et intérêts relatifs à vos données clients, à vos schémas et à votre code applicatif déployé sur Corten. Corten ne revendique aucune propriété sur vos données.') }}
              </p>
              <p class="font-body-md text-body-md text-text-muted">
                {{ l('The Community edition of', 'L’édition Community de') }} <code class="font-code-inline text-amber-spark">corten-server</code> {{ l('(Authentication, Real-Time Database, WebSocket Hub, Presence & Messaging, Encrypted Storage) and official client SDKs are open-source software licensed under the', '(Authentification, base de données temps réel, WebSocket Hub, présence & messagerie, stockage chiffré) et les SDKs clients officiels sont des logiciels open source sous licences') }} <span class="font-code-inline text-code-inline text-text-primary">Apache 2.0</span> {{ l('and', 'et') }} <span class="font-code-inline text-code-inline text-text-primary">MIT</span>{{ l(', respectively. Cloud and Enterprise modules — including Push Notifications (APNs/FCM/VAPID), per-collection document encryption, managed control-plane orchestration, and metered billing infrastructure — remain the intellectual property of Corten Technologies, Inc.', ' respectivement. Les modules Cloud et Enterprise — y compris les notifications push (APNs/FCM/VAPID), le chiffrement des documents par collection, l’orchestration managée du control plane et l’infrastructure de facturation à l’usage — restent la propriété intellectuelle de Corten Technologies, Inc.') }}
              </p>
            </article>

            <!-- Section 07 -->
            <article id="section-07" class="scroll-mt-24 space-y-space-md">
              <div class="flex items-center gap-space-sm">
                <span class="rounded bg-code-surface px-space-sm py-1 font-code-inline text-code-inline text-amber-spark">07 //</span>
                <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Limitation of Liability', 'Limitation de responsabilité') }}</h2>
              </div>
              <p class="font-body-md text-body-md text-text-muted">
                {{ l('TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, IN NO EVENT SHALL CORTEN BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF PROFITS OR REVENUES, WHETHER INCURRED DIRECTLY OR INDIRECTLY, OR ANY LOSS OF DATA, USE, GOODWILL, OR OTHER INTANGIBLE LOSSES.', 'DANS LA LIMITE MAXIMALE PERMISE PAR LA LOI APPLICABLE, CORTEN NE SERA EN AUCUN CAS RESPONSABLE DE DOMMAGES INDIRECTS, ACCESSOIRES, SPÉCIAUX, CONSÉCUTIFS OU PUNITIFS, NI DE TOUTE PERTE DE PROFITS OU DE REVENUS, QU’ELLE SOIT SUBIE DIRECTEMENT OU INDIRECTEMENT, NI DE TOUTE PERTE DE DONNÉES, D’USAGE, DE CLIENTÈLE OU D’AUTRES PRÉJUDICES INTANGIBLES.') }}
              </p>
              <p class="font-body-md text-body-md text-text-muted">
                {{ l('IN NO EVENT SHALL CORTEN’S AGGREGATE LIABILITY FOR ALL CLAIMS RELATING TO THE SERVICES EXCEED THE GREATER OF ONE HUNDRED U.S. DOLLARS ($100.00) OR THE AMOUNTS PAID BY YOU TO CORTEN FOR THE SERVICES IN THE TWELVE (12) MONTHS IMMEDIATELY PRECEDING THE EVENT GIVING RISE TO LIABILITY.', 'EN AUCUN CAS LA RESPONSABILITÉ CUMULÉE DE CORTEN POUR L’ENSEMBLE DES RÉCLAMATIONS LIÉES AUX SERVICES N’EXCÉDERA LE PLUS ÉLEVÉ ENTRE SOIXANTE MILLE FRANCS CFA (60 000 XAF) ET LES MONTANTS VERSÉS PAR VOUS À CORTEN POUR LES SERVICES AU COURS DES DOUZE (12) MOIS PRÉCÉDANT IMMÉDIATEMENT L’ÉVÉNEMENT À L’ORIGINE DE LA RESPONSABILITÉ.') }}
              </p>
            </article>

            <!-- Legal Inquiries Card -->
            <div class="flex flex-col items-start justify-between gap-space-lg rounded-xl bg-surface-container-low p-space-xl shadow-lg sm:flex-row sm:items-center">
              <div class="space-y-space-xs">
                <div class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('LEGAL INQUIRIES & DPA REQUESTS', 'DEMANDES JURIDIQUES & DPA') }}</div>
                <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Need a signed DPA, BAA, or custom Enterprise MSA?', 'Besoin d’un DPA, d’un BAA signés ou d’un MSA Enterprise sur mesure ?') }}</h3>
                <p class="font-body-md text-body-md text-text-muted">
                  {{ l('Our legal and security engineering teams respond within 1 business day.', 'Nos équipes juridiques et d’ingénierie de la sécurité répondent sous 1 jour ouvré.') }}
                </p>
              </div>
              <div class="flex shrink-0 items-center gap-space-sm">
                <a
                  href="mailto:legal@corten.dev"
                  class="inline-flex items-center gap-space-xs rounded bg-rust-core px-space-md py-2.5 font-label-md text-label-md font-semibold text-on-primary-container shadow-md transition-all hover:bg-rust-light"
                >
                  <span>✉</span>
                  <span>legal@corten.dev</span>
                </a>
                <button
                  type="button"
                  :aria-label="l('Copy legal@corten.dev', 'Copier legal@corten.dev')"
                  class="inline-flex cursor-pointer items-center justify-center rounded bg-charcoal-surface px-space-sm py-2.5 font-label-md text-label-md shadow-sm transition-colors hover:bg-surface-bright"
                  :class="copiedLegal ? 'text-amber-spark' : 'text-text-primary'"
                  @click="copyLegalEmail"
                >
                  <span>{{ copiedLegal ? '✓' : l('Copy', 'Copier') }}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
