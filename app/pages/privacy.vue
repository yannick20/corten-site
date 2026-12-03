<script setup lang="ts">
const { l } = useI18n()

useHead({ title: computed(() => l('Privacy Policy — Corten', 'Politique de confidentialité — Corten')) })

const tocItems = computed(() => [
  { id: 'section-01', num: '01.', label: l('Data Collection & Telemetry', 'Collecte de données & télémétrie') },
  { id: 'section-02', num: '02.', label: l('Encryption & Tenant Isolation', 'Chiffrement & isolation des tenants') },
  { id: 'section-03', num: '03.', label: l('Data Processing & Sub-processors', 'Traitement des données & sous-traitants') },
  { id: 'section-04', num: '04.', label: l('Retention & Deletion', 'Conservation & suppression') },
  { id: 'section-05', num: '05.', label: l('GDPR / CCPA Rights', 'Droits RGPD / CCPA') },
  { id: 'section-06', num: '06.', label: l('Contact DPO', 'Contacter le DPO') },
])

const activeSection = ref('section-01')
const copiedEmail = ref(false)
const copiedPgp = ref(false)

async function copyEmail() {
  await navigator.clipboard.writeText('dpo@corten.dev')
  copiedEmail.value = true
  setTimeout(() => (copiedEmail.value = false), 1800)
}

async function copyPgp() {
  await navigator.clipboard.writeText('4A9F8C21D0E477B291036F8A22C9E1048B3D55A1')
  copiedPgp.value = true
  setTimeout(() => (copiedPgp.value = false), 1800)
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
    { rootMargin: '-20% 0px -65% 0px' },
  )
  articles.forEach((el) => observer?.observe(el))
})

onUnmounted(() => {
  observer?.disconnect()
})
</script>

<template>
  <div class="flex w-full flex-col">
    <!-- Hero Header Section -->
    <section class="relative w-full overflow-hidden bg-surface-container-low py-space-3xl">
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-br from-rust-core/10 via-transparent to-amber-spark/5" />
      <div class="relative z-10 mx-auto max-w-[1200px] px-margin">
        <!-- Breadcrumb -->
        <div class="mb-space-lg flex items-center gap-space-sm font-label-caps text-label-caps uppercase text-text-muted">
          <span>{{ l('Legal', 'Juridique') }}</span>
          <span class="text-rust-core">/</span>
          <span class="text-text-primary">{{ l('Privacy Policy', 'Politique de confidentialité') }}</span>
        </div>

        <!-- Compliance Badges -->
        <div class="mb-space-xl flex flex-wrap items-center gap-space-sm">
          <span class="inline-flex items-center gap-space-xs rounded bg-code-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-amber-spark shadow-sm">
            <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-spark" />
            {{ l('GDPR & CCPA COMPLIANT', 'CONFORME AU RGPD & AU CCPA') }}
          </span>
          <span class="inline-flex items-center gap-space-xs rounded bg-charcoal-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-primary shadow-sm">
            <span class="text-rust-light">✓</span>
            {{ l('PER-PROJECT AES-256-GCM', 'AES-256-GCM PAR PROJET') }}
          </span>
          <span class="inline-flex items-center rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-muted">
            {{ l('LAST UPDATED: DEC 2026', 'DERNIÈRE MISE À JOUR : DÉC. 2026') }}
          </span>
        </div>

        <!-- Title & Subtitle -->
        <div class="grid grid-cols-1 items-end gap-gutter lg:grid-cols-12">
          <div class="lg:col-span-8">
            <h1 class="mb-space-md font-display text-display-mobile tracking-tight text-text-primary sm:text-display">
              {{ l('Privacy Policy', 'Politique de confidentialité') }}
            </h1>
            <p class="max-w-2xl font-body-lg text-body-lg text-text-muted">
              {{ l('How Corten Technologies, Inc. collects, processes, encrypts, and protects developer and end-user data across our Rust-forged BaaS platform and self-hosted distributions.', 'Comment Corten Technologies, Inc. collecte, traite, chiffre et protège les données des développeurs et des utilisateurs finaux sur notre plateforme BaaS forgée en Rust et nos distributions auto-hébergées.') }}
            </p>
          </div>
          <div class="flex lg:col-span-4 lg:justify-end">
            <div class="w-full rounded-xl bg-code-surface p-space-md shadow-md lg:w-auto">
              <div class="mb-space-xs flex items-center justify-between gap-space-lg">
                <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Document Hash', 'Empreinte du document') }}</span>
                <span class="font-label-caps text-label-caps uppercase text-amber-spark">SHA-256</span>
              </div>
              <div class="truncate font-code-inline text-code-inline text-text-primary">
                8f94e2c1a0b7...4d91e3f2a8c0
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Main Two-Column Content -->
    <section class="w-full py-space-3xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="grid grid-cols-1 items-start gap-space-2xl lg:grid-cols-12">
          <!-- Left Sticky Table of Contents -->
          <aside class="space-y-space-lg lg:sticky lg:top-24 lg:col-span-4">
            <div class="rounded-xl bg-surface-container-low p-space-lg shadow-md">
              <div class="mb-space-md flex items-center justify-between">
                <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('ON THIS PAGE', 'SUR CETTE PAGE') }}</span>
                <span class="font-code-inline text-[16px] text-rust-core">≡</span>
              </div>
              <nav class="flex flex-col gap-space-xs">
                <a
                  v-for="item in tocItems"
                  :key="item.id"
                  :href="`#${item.id}`"
                  class="flex items-center gap-space-sm rounded px-space-sm py-2 font-label-md text-label-md transition-all"
                  :class="activeSection === item.id
                    ? 'bg-charcoal-surface text-text-primary'
                    : 'text-text-muted hover:bg-charcoal-surface/60 hover:text-text-primary'"
                >
                  <span
                    class="font-code-inline text-code-inline"
                    :class="activeSection === item.id ? 'text-rust-light' : 'text-text-muted'"
                  >{{ item.num }}</span>
                  <span class="truncate">{{ item.label }}</span>
                </a>
              </nav>
            </div>

            <!-- Quick Commitment Summary Card -->
            <div class="rounded-xl bg-code-surface p-space-lg shadow-md">
              <div class="mb-space-sm flex items-center gap-space-sm">
                <span class="h-2 w-2 rounded-full bg-amber-spark" />
                <span class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('Core Guarantee', 'Garantie fondamentale') }}</span>
              </div>
              <p class="font-body-sm text-body-sm text-text-muted">
                {{ l('Corten never sells developer data, never injects third-party trackers into your SDKs, and never trains AI models on your database payloads. The Community self-hosted binary sends zero telemetry.', 'Corten ne vend jamais les données des développeurs, n’injecte jamais de traceurs tiers dans vos SDKs et n’entraîne jamais de modèles d’IA sur vos payloads de base de données. Le binaire Community auto-hébergé n’envoie aucune télémétrie.') }}
              </p>
            </div>
          </aside>

          <!-- Right Main Legal Content -->
          <div class="space-y-space-3xl lg:col-span-8">
            <!-- Section 01 -->
            <article id="section-01" class="scroll-mt-24 space-y-space-lg">
              <div class="flex items-center gap-space-sm">
                <span class="font-code-inline text-code-inline text-rust-light">01 //</span>
                <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Data Collection & Telemetry', 'Collecte de données & télémétrie') }}</h2>
              </div>
              <p class="font-body-lg text-body-lg text-text-muted">
                {{ l('We collect only the minimum operational metadata required to provision, secure, and route real-time WebSocket and REST traffic on Corten Cloud. We distinguish strictly between', 'Nous ne collectons que les métadonnées opérationnelles minimales nécessaires au provisionnement, à la sécurisation et au routage du trafic WebSocket et REST temps réel sur Corten Cloud. Nous distinguons strictement les') }} <strong class="font-semibold text-text-primary">{{ l('Account Control Plane Data', 'données du control plane de compte') }}</strong> {{ l('and', 'et les') }} <strong class="font-semibold text-text-primary">{{ l('Application Data Plane Payloads', 'payloads du data plane applicatif') }}</strong>.
              </p>

              <div class="grid grid-cols-1 gap-gutter md:grid-cols-2">
                <div class="rounded-xl bg-charcoal-surface p-space-lg shadow-sm">
                  <div class="mb-space-sm flex items-center gap-space-sm">
                    <span class="font-code-inline text-[18px] text-rust-light">&gt;_</span>
                    <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Control Plane Data', 'Données du control plane') }}</h3>
                  </div>
                  <p class="font-body-md text-body-md text-text-muted">
                    {{ l('Developer email, OAuth identifiers (Google, Apple, GitHub), hashed API keys', 'E-mail des développeurs, identifiants OAuth (Google, Apple, GitHub), clés API hachées') }} (<code class="font-code-inline text-amber-spark">corten_*</code>){{ l(' and subscription billing tokens (tokenized via Stripe).', ' et jetons de facturation des abonnements (tokenisés via Stripe).') }}
                  </p>
                </div>
                <div class="rounded-xl bg-charcoal-surface p-space-lg shadow-sm">
                  <div class="mb-space-sm flex items-center gap-space-sm">
                    <span class="font-code-inline text-[18px] text-amber-spark">⚡</span>
                    <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Operational Telemetry', 'Télémétrie opérationnelle') }}</h3>
                  </div>
                  <p class="font-body-md text-body-md text-text-muted">
                    {{ l('Anonymized request counts, storage/push metering counters, and WebSocket connection metrics retained for quota enforcement and DDoS mitigation. Disabled completely in Self-Hosted Community builds.', 'Compteurs de requêtes anonymisées, compteurs de mesure stockage/push et métriques de connexions WebSocket conservés pour l’application des quotas et l’atténuation des DDoS. Désactivés intégralement dans les builds Community auto-hébergés.') }}
                  </p>
                </div>
              </div>

              <!-- Callout Card -->
              <div class="flex items-start gap-space-md rounded-xl bg-surface-container-low p-space-lg shadow-md">
                <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rust-core/20 font-code-inline text-[20px] text-rust-light">
                  ⊘
                </div>
                <div>
                  <h4 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">
                    {{ l('We never sell or train AI models on your database payloads', 'Nous ne vendons jamais vos payloads de base de données et ne les utilisons jamais pour entraîner des modèles d’IA') }}
                  </h4>
                  <p class="font-body-md text-body-md text-text-muted">
                    {{ l('Your real-time streams, PostgreSQL JSONB collections, conversations, and encrypted storage objects belong exclusively to you. Corten does not inspect, index for advertising, or feed customer data into any machine learning pipeline.', 'Vos flux temps réel, collections PostgreSQL JSONB, conversations et objets de stockage chiffrés vous appartiennent exclusivement. Corten n’inspecte pas, n’indexe pas à des fins publicitaires et n’alimente aucun pipeline de machine learning avec les données clients.') }}
                  </p>
                </div>
              </div>
            </article>

            <!-- Section 02 -->
            <article id="section-02" class="scroll-mt-24 space-y-space-lg">
              <div class="flex items-center gap-space-sm">
                <span class="font-code-inline text-code-inline text-rust-light">02 //</span>
                <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Encryption & Tenant Isolation', 'Chiffrement & isolation des tenants') }}</h2>
              </div>
              <p class="font-body-lg text-body-lg text-text-muted">
                {{ l('Every Corten project is cryptographically isolated. Traffic is encrypted in transit via TLS 1.3, passwords are hashed with Argon2id, and sensitive payloads are sealed at rest with per-project derived keys.', 'Chaque projet Corten est isolé cryptographiquement. Le trafic est chiffré en transit via TLS 1.3, les mots de passe sont hachés avec Argon2id et les payloads sensibles sont scellés au repos avec des clés dérivées par projet.') }}
              </p>

              <!-- Inline SVG Architecture Diagram -->
              <div class="rounded-xl bg-code-surface p-space-lg shadow-md">
                <div class="mb-space-md flex items-center justify-between gap-space-sm">
                  <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Cryptographic Data Flow', 'Flux de données cryptographique') }}</span>
                  <span class="font-code-inline text-code-inline text-amber-spark">HKDF-SHA256 + AES-256-GCM</span>
                </div>
                <svg class="h-auto w-full text-text-primary" fill="none" viewBox="0 0 720 120" xmlns="http://www.w3.org/2000/svg">
                  <!-- Client Node -->
                  <rect fill="#2B2B31" height="72" rx="8" width="160" x="8" y="24" />
                  <text fill="#F4F4F6" font-family="Inter, sans-serif" font-size="13" font-weight="600" text-anchor="middle" x="88" y="54">Client SDK</text>
                  <text fill="#9A9AA4" font-family="Inter, sans-serif" font-size="11" text-anchor="middle" x="88" y="74">TLS 1.3 + JWT / API Key</text>
                  <!-- Arrow 1 -->
                  <path d="M176 60H264" stroke="#C0512F" stroke-dasharray="4 4" stroke-width="2" />
                  <circle cx="268" cy="60" fill="#F2A65A" r="4" />
                  <!-- Corten Server Node -->
                  <rect fill="#2B2B31" height="72" rx="8" width="164" x="278" y="24" />
                  <text fill="#F4F4F6" font-family="Inter, sans-serif" font-size="13" font-weight="600" text-anchor="middle" x="360" y="54">corten-server</text>
                  <text fill="#F2A65A" font-family="Inter, sans-serif" font-size="11" text-anchor="middle" x="360" y="74">HKDF Project Key</text>
                  <!-- Arrow 2 -->
                  <path d="M450 60H538" stroke="#C0512F" stroke-dasharray="4 4" stroke-width="2" />
                  <circle cx="542" cy="60" fill="#F2A65A" r="4" />
                  <!-- Storage Node -->
                  <rect fill="#2B2B31" height="72" rx="8" width="160" x="552" y="24" />
                  <text fill="#F4F4F6" font-family="Inter, sans-serif" font-size="13" font-weight="600" text-anchor="middle" x="632" y="54">PostgreSQL / S3</text>
                  <text fill="#9A9AA4" font-family="Inter, sans-serif" font-size="11" text-anchor="middle" x="632" y="74">AES-256-GCM + AAD</text>
                </svg>
              </div>

              <!-- Callout Card -->
              <div class="flex items-start gap-space-md rounded-xl bg-charcoal-surface p-space-lg shadow-sm">
                <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-spark/15 font-code-inline text-[20px] text-amber-spark">
                  🔒
                </div>
                <div>
                  <h4 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">
                    {{ l('Per-project AES-256-GCM encryption with authenticated AAD', 'Chiffrement AES-256-GCM par projet avec AAD authentifié') }}
                  </h4>
                  <p class="font-body-md text-body-md text-text-muted">
                    {{ l('Each project derives a distinct 256-bit key via', 'Chaque projet dérive une clé 256 bits distincte via') }} <code class="font-code-inline text-amber-spark">HKDF-SHA256</code> {{ l('(info', '(info') }} <code class="font-code-inline text-amber-spark">project:{id}</code>) {{ l('to seal uploaded S3/MinIO files', 'pour sceller les fichiers S3/MinIO téléversés') }} (<code class="font-code-inline text-amber-spark">corten-file</code>), {{ l('Cloud/Enterprise encrypted collections', 'les collections chiffrées Cloud/Enterprise') }} (<code class="font-code-inline text-amber-spark">corten-doc</code>), {{ l('push provider credentials, and device tokens. Cross-tenant isolation is verified by automated intrusion tests on every build.', 'les identifiants des fournisseurs de push et les jetons d’appareils. L’isolation multi-tenant est vérifiée par des tests d’intrusion automatisés à chaque build.') }}
                  </p>
                </div>
              </div>
            </article>

            <!-- Section 03 -->
            <article id="section-03" class="scroll-mt-24 space-y-space-lg">
              <div class="flex items-center gap-space-sm">
                <span class="font-code-inline text-code-inline text-rust-light">03 //</span>
                <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Data Processing & Sub-processors', 'Traitement des données & sous-traitants') }}</h2>
              </div>
              <p class="font-body-lg text-body-lg text-text-muted">
                {{ l('Corten Cloud partners with a vetted set of infrastructure and operational sub-processors bound by Data Processing Agreements (DPAs) incorporating Standard Contractual Clauses (SCCs).', 'Corten Cloud s’associe à un ensemble sélectionné de sous-traitants d’infrastructure et d’exploitation liés par des accords de traitement des données (DPA) intégrant les clauses contractuelles types (CCT).') }} <strong class="font-semibold text-text-primary">{{ l('Self-Hosted Community deployments connect to zero Corten sub-processors', 'Les déploiements Community auto-hébergés ne se connectent à aucun sous-traitant de Corten') }}</strong> {{ l('— all data remains strictly on your own PostgreSQL and S3/MinIO servers.', '— toutes les données restent strictement sur vos propres serveurs PostgreSQL et S3/MinIO.') }}
              </p>

              <!-- Sub-processors Table -->
              <div class="overflow-hidden rounded-xl bg-code-surface shadow-md">
                <div class="overflow-x-auto">
                  <table class="w-full border-collapse text-left">
                    <thead>
                      <tr class="bg-charcoal-base">
                        <th class="px-space-lg py-space-md font-label-caps text-label-caps uppercase text-text-muted">{{ l('Provider', 'Fournisseur') }}</th>
                        <th class="px-space-lg py-space-md font-label-caps text-label-caps uppercase text-text-muted">{{ l('Purpose', 'Finalité') }}</th>
                        <th class="px-space-lg py-space-md font-label-caps text-label-caps uppercase text-text-muted">{{ l('Region', 'Région') }}</th>
                        <th class="px-space-lg py-space-md font-label-caps text-label-caps uppercase text-text-muted">{{ l('Safeguards', 'Garanties') }}</th>
                      </tr>
                    </thead>
                    <tbody class="font-body-md text-body-md">
                      <tr class="transition-colors hover:bg-rust-core/10">
                        <td class="px-space-lg py-space-md font-semibold text-text-primary">{{ l('Cloud Compute & Object Storage', 'Calcul cloud & stockage d’objets') }}</td>
                        <td class="px-space-lg py-space-md text-text-muted">{{ l('Managed PostgreSQL, S3-compatible storage & compute nodes', 'PostgreSQL managé, stockage compatible S3 & nœuds de calcul') }}</td>
                        <td class="px-space-lg py-space-md font-code-inline text-code-inline text-amber-spark">{{ l('EU / US Regions', 'Régions UE / US') }}</td>
                        <td class="px-space-lg py-space-md text-text-muted">ISO 27001, SOC 2 Type II, SCCs</td>
                      </tr>
                      <tr class="bg-surface-container-low/50 transition-colors hover:bg-rust-core/10">
                        <td class="px-space-lg py-space-md font-semibold text-text-primary">Cloudflare</td>
                        <td class="px-space-lg py-space-md text-text-muted">{{ l('Anycast DNS & L3/L4 DDoS mitigation', 'DNS anycast & atténuation des DDoS L3/L4') }}</td>
                        <td class="px-space-lg py-space-md font-code-inline text-code-inline text-amber-spark">{{ l('Global Edge', 'Edge mondial') }}</td>
                        <td class="px-space-lg py-space-md text-text-muted">ISO 27701, EU-US DPF</td>
                      </tr>
                      <tr class="transition-colors hover:bg-rust-core/10">
                        <td class="px-space-lg py-space-md font-semibold text-text-primary">Stripe, Inc.</td>
                        <td class="px-space-lg py-space-md text-text-muted">{{ l('Cloud subscription billing & tax compliance', 'Facturation des abonnements Cloud & conformité fiscale') }}</td>
                        <td class="px-space-lg py-space-md font-code-inline text-code-inline text-amber-spark">{{ l('United States', 'États-Unis') }}</td>
                        <td class="px-space-lg py-space-md text-text-muted">PCI-DSS Level 1, SCCs</td>
                      </tr>
                      <tr class="bg-surface-container-low/50 transition-colors hover:bg-rust-core/10">
                        <td class="px-space-lg py-space-md font-semibold text-text-primary">Apple APNs / Google FCM</td>
                        <td class="px-space-lg py-space-md text-text-muted">{{ l('Push notification delivery (Cloud/Enterprise only, when configured)', 'Distribution des notifications push (Cloud/Enterprise uniquement, si configurée)') }}</td>
                        <td class="px-space-lg py-space-md font-code-inline text-code-inline text-amber-spark">{{ l('Global', 'Mondial') }}</td>
                        <td class="px-space-lg py-space-md text-text-muted">{{ l('TLS 1.3, per-project credentials', 'TLS 1.3, identifiants par projet') }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </article>

            <!-- Section 04 -->
            <article id="section-04" class="scroll-mt-24 space-y-space-lg">
              <div class="flex items-center gap-space-sm">
                <span class="font-code-inline text-code-inline text-rust-light">04 //</span>
                <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Retention & Deletion', 'Conservation & suppression') }}</h2>
              </div>
              <p class="font-body-lg text-body-lg text-text-muted">
                {{ l('You retain full programmatic control over data lifecycle. Deleting a project via', 'Vous gardez un contrôle programmatique complet du cycle de vie des données. La suppression d’un projet via') }} <code class="rounded bg-code-surface px-1.5 py-0.5 font-code-inline text-code-inline text-amber-spark">DELETE /console/projects/{id}</code> {{ l('cascades removal of its collections, users, conversations, push devices, and file metadata immediately. Individual files (', 'entraîne immédiatement la suppression en cascade de ses collections, utilisateurs, conversations, appareils push et métadonnées de fichiers. Les fichiers individuels (') }}<code class="rounded bg-code-surface px-1.5 py-0.5 font-code-inline text-code-inline text-amber-spark">DELETE /v1/files/{id}</code>), {{ l('devices, and refresh sessions (', 'les appareils et les sessions de refresh (') }}<code class="rounded bg-code-surface px-1.5 py-0.5 font-code-inline text-code-inline text-amber-spark">POST /v1/auth/logout-all</code>) {{ l('can be purged at any time.', 'peuvent être purgés à tout moment.') }}
              </p>

              <div class="grid grid-cols-1 gap-gutter sm:grid-cols-3">
                <div class="rounded-xl bg-surface-container-low p-space-md shadow-sm">
                  <div class="mb-space-xs font-headline-md text-headline-md text-amber-spark">{{ l('0 Days', '0 jour') }}</div>
                  <div class="font-body-sm text-body-sm text-text-muted">{{ l('Soft-delete grace period for explicit REST API deletion requests.', 'Délai de grâce de suppression logicielle pour les demandes de suppression explicites via l’API REST.') }}</div>
                </div>
                <div class="rounded-xl bg-surface-container-low p-space-md shadow-sm">
                  <div class="mb-space-xs font-headline-md text-headline-md text-text-primary">{{ l('14 Days', '14 jours') }}</div>
                  <div class="font-body-sm text-body-sm text-text-muted">{{ l('Maximum retention for anonymized operational and routing logs.', 'Conservation maximale des journaux opérationnels et de routage anonymisés.') }}</div>
                </div>
                <div class="rounded-xl bg-surface-container-low p-space-md shadow-sm">
                  <div class="mb-space-xs font-headline-md text-headline-md text-text-primary">{{ l('30 Days', '30 jours') }}</div>
                  <div class="font-body-sm text-body-sm text-text-muted">{{ l('Point-in-time recovery (PITR) encrypted snapshots on Corten Cloud.', 'Instantanés chiffrés de récupération à un instant donné (PITR) sur Corten Cloud.') }}</div>
                </div>
              </div>
            </article>

            <!-- Section 05 -->
            <article id="section-05" class="scroll-mt-24 space-y-space-lg">
              <div class="flex items-center gap-space-sm">
                <span class="font-code-inline text-code-inline text-rust-light">05 //</span>
                <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('GDPR / CCPA Rights', 'Droits RGPD / CCPA') }}</h2>
              </div>
              <p class="font-body-lg text-body-lg text-text-muted">
                {{ l('Under the General Data Protection Regulation (GDPR) and the California Consumer Privacy Act (CCPA), you have the right to access, rectify, export, or erase any personal data held by Corten Technologies, Inc.', 'En vertu du Règlement général sur la protection des données (RGPD) et du California Consumer Privacy Act (CCPA), vous disposez d’un droit d’accès, de rectification, d’exportation ou d’effacement de toute donnée personnelle détenue par Corten Technologies, Inc.') }}
              </p>

              <div class="grid grid-cols-1 gap-space-md rounded-xl bg-charcoal-surface p-space-lg shadow-sm md:grid-cols-2">
                <div class="flex items-start gap-space-sm">
                  <span class="mt-0.5 font-code-inline text-[18px] text-rust-light">↓</span>
                  <div>
                    <div class="font-headline-sm text-headline-sm text-text-primary">{{ l('Data Portability', 'Portabilité des données') }}</div>
                    <p class="font-body-sm text-body-sm text-text-muted">{{ l('Export your collections, files, and account records in standard JSON or PostgreSQL dump format at any time.', 'Exportez vos collections, fichiers et enregistrements de compte au format JSON standard ou dump PostgreSQL à tout moment.') }}</p>
                  </div>
                </div>
                <div class="flex items-start gap-space-sm">
                  <span class="mt-0.5 font-code-inline text-[18px] text-rust-light">✕</span>
                  <div>
                    <div class="font-headline-sm text-headline-sm text-text-primary">{{ l('Right to Erasure', 'Droit à l’effacement') }}</div>
                    <p class="font-body-sm text-body-sm text-text-muted">{{ l('Immediate programmatic deletion via API or verifiable full account erasure within 72 hours of request.', 'Suppression programmatique immédiate via l’API ou effacement vérifiable du compte complet sous 72 heures après la demande.') }}</p>
                  </div>
                </div>
              </div>
            </article>

            <!-- Section 06 -->
            <article id="section-06" class="scroll-mt-24 space-y-space-lg">
              <div class="flex items-center gap-space-sm">
                <span class="font-code-inline text-code-inline text-rust-light">06 //</span>
                <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Contact DPO', 'Contacter le DPO') }}</h2>
              </div>
              <p class="font-body-lg text-body-lg text-text-muted">
                {{ l('For Data Processing Agreements (DPAs), security disclosures, or GDPR/CCPA inquiries, contact our Data Protection Officer directly.', 'Pour les accords de traitement des données (DPA), les divulgations de sécurité ou toute demande RGPD/CCPA, contactez directement notre Délégué à la protection des données.') }}
              </p>

              <!-- DPO Contact Card -->
              <div class="rounded-xl bg-code-surface p-space-xl shadow-lg">
                <div class="mb-space-lg flex flex-col justify-between gap-space-lg md:flex-row md:items-center">
                  <div>
                    <span class="mb-space-xs block font-label-caps text-label-caps uppercase text-amber-spark">{{ l('Data Protection Officer', 'Délégué à la protection des données') }}</span>
                    <h3 class="font-headline-md text-headline-md text-text-primary">Corten Technologies, Inc.</h3>
                  </div>
                  <button
                    type="button"
                    class="inline-flex cursor-pointer items-center gap-space-sm rounded bg-rust-core px-space-md py-2 font-label-md text-label-md font-semibold text-on-primary-container shadow-sm transition-all hover:bg-rust-light"
                    @click="copyEmail"
                  >
                    <span>✉</span>
                    <span>{{ copiedEmail ? l('Copied!', 'Copié !') : 'dpo@corten.dev' }}</span>
                  </button>
                </div>

                <div class="flex flex-col justify-between gap-space-sm rounded-lg bg-charcoal-base p-space-md sm:flex-row sm:items-center">
                  <div>
                    <span class="mb-space-xs block font-label-caps text-label-caps uppercase text-text-muted">{{ l('PGP Fingerprint', 'Empreinte PGP') }}</span>
                    <code class="break-all font-code-inline text-code-inline text-text-primary">
                      4A9F 8C21 D0E4 77B2 9103  6F8A 22C9 E104 8B3D 55A1
                    </code>
                  </div>
                  <button
                    type="button"
                    class="inline-flex shrink-0 cursor-pointer items-center gap-space-xs rounded bg-charcoal-surface px-space-sm py-1.5 font-label-md text-label-md transition-colors hover:bg-surface-bright hover:text-text-primary"
                    :class="copiedPgp ? 'text-amber-spark' : 'text-text-muted'"
                    @click="copyPgp"
                  >
                    <span>{{ copiedPgp ? l('✓ Copied', '✓ Copié') : l('Copy Key', 'Copier la clé') }}</span>
                  </button>
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
