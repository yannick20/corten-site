<script setup lang="ts">
const { l } = useI18n()

useHead({ title: computed(() => l('About — Corten', 'À propos — Corten')) })

const team = computed(() => [
  {
    initials: 'ML',
    avatarClass: 'bg-rust-core text-on-primary-container',
    name: 'Marc-Antoine Lefèvre',
    role: l('Co-Founder & CEO', 'Co-fondateur & CEO'),
    focus: l('Distributed Storage & PostgreSQL', 'Stockage distribué & PostgreSQL'),
  },
  {
    initials: 'ER',
    avatarClass: 'bg-amber-spark text-on-secondary',
    name: 'Elena Rostova',
    role: l('Co-Founder & CTO', 'Co-fondatrice & CTO'),
    focus: l('Rust Runtime & WebSocket Engine', 'Runtime Rust & moteur WebSocket'),
  },
  {
    initials: 'KT',
    avatarClass: 'bg-rust-deep text-on-primary-container',
    name: 'Kenji Takahashi',
    role: l('VP of Infrastructure', 'VP Infrastructure'),
    focus: l('Cloud Clusters & S3 Portability', 'Clusters Cloud & portabilité S3'),
  },
  {
    initials: 'SJ',
    avatarClass: 'bg-charcoal-surface text-rust-light',
    name: 'Sarah Jenkins',
    role: l('Head of Security', 'Directrice Sécurité'),
    focus: l('HKDF / AES-256-GCM & Tenant Isolation', 'HKDF / AES-256-GCM & isolation locataires'),
  },
])

const milestones = computed(() => [
  {
    quarter: 'Q1 2025',
    dotClass: 'bg-rust-core',
    text: l(
      'First Rust / Axum + PostgreSQL LISTEN/NOTIFY real-time engine prototype',
      'Premier prototype du moteur temps réel Rust / Axum + PostgreSQL LISTEN/NOTIFY',
    ),
  },
  {
    quarter: 'Q3 2025',
    dotClass: 'bg-rust-light',
    text: l(
      'Auth (Argon2id + OAuth), encrypted S3 storage, presence & messaging',
      'Auth (Argon2id + OAuth), stockage S3 chiffré, présence & messagerie',
    ),
  },
  {
    quarter: 'Q2 2026',
    dotClass: 'bg-amber-spark',
    text: l(
      '8-test multi-tenant intrusion suite & Community/Cloud compile-time frontier',
      'Suite de 8 tests d’intrusion multi-locataires & frontière Community/Cloud à la compilation',
    ),
  },
  {
    quarter: 'Q4 2026',
    dotClass: 'bg-amber-spark animate-pulse',
    text: l(
      'v1.0.0 release with official TypeScript, Python & Flutter SDKs',
      'Sortie v1.0.0 avec les SDKs officiels TypeScript, Python & Flutter',
    ),
  },
])

const roles = computed(() => [
  { title: l('Senior Rust Systems Engineer', 'Ingénieur Systèmes Rust Senior'), tags: [l('REMOTE', 'TÉLÉTRAVAIL'), 'PARIS'] },
  { title: l('Staff Cryptography Engineer', 'Ingénieur Cryptographie Staff'), tags: ['SAN FRANCISCO', l('REMOTE', 'TÉLÉTRAVAIL')] },
  { title: 'Developer Advocate', tags: [l('REMOTE', 'TÉLÉTRAVAIL'), 'PARIS / SF'] },
])

const toastMessage = ref<string | null>(null)
let toastTimer: ReturnType<typeof setTimeout> | null = null

function applyRole(roleTitle: string) {
  toastMessage.value = l(
    `Opening application for ${roleTitle} — send your profile to careers@corten.dev`,
    `Candidature pour ${roleTitle} — envoyez votre profil à careers@corten.dev`,
  )
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastMessage.value = null
  }, 3500)
}
</script>

<template>
  <div class="flex w-full flex-col">
    <!-- HERO SECTION -->
    <section class="relative w-full overflow-hidden py-space-3xl">
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-br from-rust-core/10 via-transparent to-amber-spark/5" />
      <div class="relative mx-auto max-w-[1200px] px-margin">
        <div class="grid grid-cols-1 items-start gap-gutter lg:grid-cols-12">
          <!-- Left Column: Narrative -->
          <div class="flex flex-col gap-space-lg lg:col-span-7">
            <div class="flex flex-wrap items-center gap-space-sm">
              <span class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('COMPANY / ABOUT', 'ENTREPRISE / À PROPOS') }}</span>
              <span class="font-code-inline text-code-inline text-steel-accent">/</span>
              <span class="rounded bg-surface-container-low px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-muted">{{ l('FOUNDED 2024 • PARIS & SAN FRANCISCO', 'FONDÉE EN 2024 • PARIS & SAN FRANCISCO') }}</span>
            </div>

            <div class="flex flex-wrap items-center gap-space-sm">
              <span class="inline-flex items-center gap-1.5 rounded-full bg-code-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-rust-light">
                <span class="h-1.5 w-1.5 rounded-full bg-rust-light" />
                {{ l('RUST-FORGED', 'FORGÉ EN RUST') }}
              </span>
              <span class="inline-flex items-center gap-1.5 rounded-full bg-code-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-amber-spark">
                <span class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
                APACHE 2.0 / MIT
              </span>
            </div>

            <h1 class="font-display text-display-mobile tracking-tight text-text-primary sm:text-display">
              {{ l('Forging resilient real-time infrastructure in Rust.', 'Forger une infrastructure temps réel résiliente en Rust.') }}
            </h1>

            <p class="max-w-2xl font-body-lg text-body-lg text-text-muted">
              {{ l(
                'Like Corten weathering steel that forms its own protective patina, our platform is engineered to endure — eliminating garbage-collection pauses, cold starts, and cloud vendor lock-in.',
                'Comme l’acier Corten qui forme sa propre patine protectrice, notre plateforme est conçue pour durer — sans pauses de garbage collector, sans démarrages à froid et sans verrouillage cloud.',
              ) }}
            </p>
          </div>

          <!-- Right Column: Company Telemetry Card -->
          <div class="w-full lg:col-span-5">
            <div class="flex flex-col gap-space-lg rounded-xl bg-code-surface p-space-lg shadow-xl">
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-space-sm">
                  <span class="h-2 w-2 animate-pulse rounded-full bg-amber-spark" />
                  <span class="font-label-caps text-label-caps uppercase text-text-primary">{{ l('PLATFORM TELEMETRY', 'TÉLÉMÉTRIE PLATEFORME') }}</span>
                </div>
                <span class="font-code-inline text-code-inline text-text-muted">v1.0.0</span>
              </div>

              <div class="grid grid-cols-2 gap-space-md">
                <div class="flex flex-col gap-1 rounded-lg bg-surface-container-low p-space-md">
                  <span class="font-headline-lg text-headline-lg tabular-nums text-text-primary">6</span>
                  <span class="font-body-sm text-body-sm text-text-muted">{{ l('Integrated Modules', 'Modules intégrés') }}</span>
                </div>
                <div class="flex flex-col gap-1 rounded-lg bg-surface-container-low p-space-md">
                  <span class="font-headline-lg text-headline-lg tabular-nums text-amber-spark">&lt; 2ms</span>
                  <span class="font-body-sm text-body-sm text-text-muted">{{ l('WS Fan-Out Latency', 'Latence diffusion WS') }}</span>
                </div>
                <div class="flex flex-col gap-1 rounded-lg bg-surface-container-low p-space-md">
                  <span class="font-headline-lg text-headline-lg tabular-nums text-rust-light">3 SDKs</span>
                  <span class="font-body-sm text-body-sm text-text-muted">TS · Python · Flutter</span>
                </div>
                <div class="flex flex-col gap-1 rounded-lg bg-surface-container-low p-space-md">
                  <span class="font-headline-lg text-headline-lg tabular-nums text-text-primary">100%</span>
                  <span class="font-body-sm text-body-sm text-text-muted">{{ l('Open-Source Core', 'Cœur Open-Source') }}</span>
                </div>
              </div>

              <!-- Inline SVG Telemetry Sparkline -->
              <div class="flex flex-col gap-space-sm rounded-lg bg-surface-container-low p-space-md">
                <div class="flex items-center justify-between">
                  <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('REAL-TIME ENGINE LATENCY (24H)', 'LATENCE MOTEUR TEMPS RÉEL (24H)') }}</span>
                  <span class="font-code-inline text-code-inline text-amber-spark">99.995% SLA</span>
                </div>
                <svg aria-hidden="true" class="h-12 w-full text-rust-light" fill="none" viewBox="0 0 320 48" xmlns="http://www.w3.org/2000/svg">
                  <path d="M0 36 L24 34 L48 35 L72 28 L96 31 L120 26 L144 29 L168 22 L192 25 L216 19 L240 21 L264 16 L288 18 L320 14" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" />
                  <path d="M0 36 L24 34 L48 35 L72 28 L96 31 L120 26 L144 29 L168 22 L192 25 L216 19 L240 21 L264 16 L288 18 L320 14 L320 48 L0 48 Z" fill="currentColor" fill-opacity="0.12" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- SECTION 01 // OUR PHILOSOPHY -->
    <section class="w-full bg-surface-container-low py-space-2xl">
      <div class="mx-auto flex max-w-[1200px] flex-col gap-space-xl px-margin">
        <div class="flex flex-col gap-space-xs">
          <span class="font-label-caps text-label-caps uppercase text-rust-light">{{ l('01 // OUR PHILOSOPHY', '01 // NOTRE PHILOSOPHIE') }}</span>
          <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Why Corten Steel?', 'Pourquoi l’acier Corten ?') }}</h2>
        </div>

        <div class="grid grid-cols-1 gap-gutter md:grid-cols-3">
          <div class="flex flex-col gap-space-md rounded-xl bg-charcoal-surface p-space-lg shadow-md transition-transform hover:-translate-y-0.5">
            <div class="flex items-center justify-between">
              <span class="font-code-inline text-code-inline text-amber-spark">{{ l('01 / ZERO-GC DETERMINISM', '01 / DÉTERMINISME ZÉRO-GC') }}</span>
              <span class="font-code-inline text-[20px] text-rust-light">⚡</span>
            </div>
            <p class="font-body-md text-body-md text-text-muted">
              {{ l(
                'Built from the ground up in Rust, Axum, and Tokio for predictable sub-millisecond tail latencies without JVM or V8 garbage-collection spikes.',
                'Construit de zéro en Rust, Axum et Tokio pour des latences de queue sous-millisecondes prévisibles, sans pics de garbage collection JVM ou V8.',
              ) }}
            </p>
          </div>

          <div class="flex flex-col gap-space-md rounded-xl bg-charcoal-surface p-space-lg shadow-md transition-transform hover:-translate-y-0.5">
            <div class="flex items-center justify-between">
              <span class="font-code-inline text-code-inline text-amber-spark">{{ l('02 / SOVEREIGN BY DESIGN', '02 / SOUVERAIN PAR CONCEPTION') }}</span>
              <span class="font-code-inline text-[20px] text-rust-light">◈</span>
            </div>
            <p class="font-body-md text-body-md text-text-muted">
              {{ l(
                'Run on Corten Cloud or self-host the single static binary anywhere with Docker Compose, systemd, or Kubernetes — backed by standard PostgreSQL 16 and S3/MinIO.',
                'Exécutez sur Corten Cloud ou auto-hébergez le binaire statique unique partout avec Docker Compose, systemd ou Kubernetes — adossé à PostgreSQL 16 et S3/MinIO.',
              ) }}
            </p>
          </div>

          <div class="flex flex-col gap-space-md rounded-xl bg-charcoal-surface p-space-lg shadow-md transition-transform hover:-translate-y-0.5">
            <div class="flex items-center justify-between">
              <span class="font-code-inline text-code-inline text-amber-spark">{{ l('03 / CRYPTOGRAPHIC TRUST', '03 / CONFIANCE CRYPTOGRAPHIQUE') }}</span>
              <span class="font-code-inline text-[20px] text-rust-light">🔒</span>
            </div>
            <p class="font-body-md text-body-md text-text-muted">
              {{ l(
                'Every project is isolated with per-project HKDF-SHA256 + AES-256-GCM encryption, Argon2id password hashing, and 8 automated multi-tenant intrusion tests in CI.',
                'Chaque projet est isolé par chiffrement HKDF-SHA256 + AES-256-GCM dédié, hachage Argon2id et 8 tests d’intrusion multi-locataires automatisés en CI.',
              ) }}
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- SECTION 02 // LEADERSHIP & CORE TEAM -->
    <section class="w-full py-space-3xl">
      <div class="mx-auto flex max-w-[1200px] flex-col gap-space-xl px-margin">
        <div class="flex flex-col gap-space-xs">
          <span class="font-label-caps text-label-caps uppercase text-rust-light">{{ l('02 // LEADERSHIP & CORE TEAM', '02 // DIRECTION & ÉQUIPE CŒUR') }}</span>
          <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Built by Systems Engineers', 'Construit par des ingénieurs systèmes') }}</h2>
        </div>

        <div class="grid grid-cols-1 gap-gutter sm:grid-cols-2 lg:grid-cols-4">
          <div
            v-for="member in team"
            :key="member.name"
            class="flex flex-col gap-space-md rounded-xl bg-surface-container-low p-space-lg shadow-md"
          >
            <div
              class="flex h-12 w-12 items-center justify-center rounded-lg font-headline-sm text-headline-sm font-bold"
              :class="member.avatarClass"
            >
              {{ member.initials }}
            </div>
            <div class="flex min-w-0 flex-col gap-1">
              <h3 class="truncate font-headline-sm text-headline-sm text-text-primary">{{ member.name }}</h3>
              <span class="font-label-md text-label-md text-amber-spark">{{ member.role }}</span>
            </div>
            <p class="font-body-sm text-body-sm text-text-muted">{{ member.focus }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- SECTION 03 // MILESTONES -->
    <section class="w-full bg-surface-container-low py-space-2xl">
      <div class="mx-auto flex max-w-[1200px] flex-col gap-space-xl px-margin">
        <div class="flex flex-col gap-space-xs">
          <span class="font-label-caps text-label-caps uppercase text-rust-light">{{ l('03 // MILESTONES', '03 // JALONS') }}</span>
          <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('From Prototype to Production', 'Du prototype à la production') }}</h2>
        </div>

        <div class="grid grid-cols-1 gap-gutter sm:grid-cols-2 lg:grid-cols-4">
          <div
            v-for="m in milestones"
            :key="m.quarter"
            class="flex flex-col gap-space-sm rounded-xl bg-code-surface p-space-lg shadow-md"
          >
            <div class="flex items-center gap-space-sm">
              <span class="h-2.5 w-2.5 rounded-full" :class="m.dotClass" />
              <span class="font-code-inline text-code-inline text-amber-spark">{{ m.quarter }}</span>
            </div>
            <p class="font-body-md text-body-md text-text-primary">{{ m.text }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- SECTION 04 // CAREERS & CTA -->
    <section class="w-full py-space-3xl">
      <div class="mx-auto flex max-w-[1200px] flex-col gap-space-2xl px-margin">
        <!-- Careers List -->
        <div class="flex flex-col gap-space-xl">
          <div class="flex flex-col gap-space-xs">
            <span class="font-label-caps text-label-caps uppercase text-rust-light">{{ l('04 // CAREERS', '04 // CARRIÈRES') }}</span>
            <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Join the Foundry', 'Rejoindre la fonderie') }}</h2>
          </div>

          <div class="flex flex-col gap-space-md">
            <div
              v-for="r in roles"
              :key="r.title"
              class="flex flex-col justify-between gap-space-md rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-colors hover:bg-charcoal-surface sm:flex-row sm:items-center"
            >
              <div class="flex flex-col gap-space-xs">
                <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ r.title }}</h3>
                <div class="flex flex-wrap items-center gap-space-sm">
                  <span
                    v-for="tag in r.tags"
                    :key="tag"
                    class="rounded bg-code-surface px-space-sm py-0.5 font-label-caps text-label-caps uppercase text-text-muted"
                  >{{ tag }}</span>
                </div>
              </div>
              <button
                type="button"
                class="inline-flex cursor-pointer items-center justify-center rounded bg-charcoal-surface px-space-md py-2 font-label-md text-label-md font-semibold text-text-primary transition-colors hover:bg-rust-core hover:text-on-primary-container"
                @click="applyRole(r.title)"
              >
                {{ l('Apply →', 'Postuler →') }}
              </button>
            </div>
          </div>
        </div>

        <!-- Bottom CTA Banner -->
        <div class="flex flex-col items-start justify-between gap-space-lg rounded-xl bg-gradient-to-r from-code-surface via-charcoal-surface to-code-surface p-space-2xl shadow-xl md:flex-row md:items-center">
          <div class="flex flex-col gap-space-xs">
            <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Ready to build on steel?', 'Prêt à bâtir sur de l’acier ?') }}</h2>
            <p class="font-body-md text-body-md text-text-muted">{{ l('Boot Corten locally in 60 seconds or start free on Corten Cloud.', 'Démarrez Corten en local en 60 secondes ou commencez gratuitement sur Corten Cloud.') }}</p>
          </div>
          <div class="flex flex-wrap items-center gap-space-md">
            <NuxtLink
              to="/pricing"
              class="inline-flex items-center justify-center rounded bg-rust-core px-space-lg py-3 font-label-md text-label-md font-semibold text-on-primary-container shadow-md transition-colors hover:bg-rust-light"
            >
              {{ l('Start free', 'Démarrer gratuitement') }}
            </NuxtLink>
            <NuxtLink
              to="/docs"
              class="inline-flex items-center justify-center rounded bg-surface-container-low px-space-lg py-3 font-label-md text-label-md font-semibold text-text-primary transition-colors hover:bg-charcoal-surface"
            >
              {{ l('Explore Architecture Docs', 'Explorer la doc architecture') }}
            </NuxtLink>
          </div>
        </div>
      </div>
    </section>

    <!-- Interactive Toast Feedback -->
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="translate-y-2 opacity-0"
      enter-to-class="translate-y-0 opacity-100"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="translate-y-0 opacity-100"
      leave-to-class="translate-y-2 opacity-0"
    >
      <div
        v-if="toastMessage"
        class="fixed bottom-6 right-6 z-50 flex items-center gap-space-sm rounded-lg bg-code-surface px-space-md py-space-sm shadow-xl"
      >
        <span class="h-2 w-2 rounded-full bg-amber-spark" />
        <span class="font-body-sm text-body-sm text-text-primary">{{ toastMessage }}</span>
      </div>
    </Transition>
  </div>
</template>
