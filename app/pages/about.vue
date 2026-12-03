<script setup lang="ts">
useHead({ title: 'About — Corten' })

const team = [
  {
    initials: 'ML',
    avatarClass: 'bg-rust-core text-on-primary-container',
    name: 'Marc-Antoine Lefèvre',
    role: 'Co-Founder & CEO',
    focus: 'Distributed Storage & PostgreSQL',
  },
  {
    initials: 'ER',
    avatarClass: 'bg-amber-spark text-on-secondary',
    name: 'Elena Rostova',
    role: 'Co-Founder & CTO',
    focus: 'Rust Runtime & WebSocket Engine',
  },
  {
    initials: 'KT',
    avatarClass: 'bg-rust-deep text-on-primary-container',
    name: 'Kenji Takahashi',
    role: 'VP of Infrastructure',
    focus: 'Cloud Clusters & S3 Portability',
  },
  {
    initials: 'SJ',
    avatarClass: 'bg-charcoal-surface text-rust-light',
    name: 'Sarah Jenkins',
    role: 'Head of Security',
    focus: 'HKDF / AES-256-GCM & Tenant Isolation',
  },
]

const milestones = [
  {
    quarter: 'Q1 2025',
    dotClass: 'bg-rust-core',
    text: 'First Rust / Axum + PostgreSQL LISTEN/NOTIFY real-time engine prototype',
  },
  {
    quarter: 'Q3 2025',
    dotClass: 'bg-rust-light',
    text: 'Auth (Argon2id + OAuth), encrypted S3 storage, presence & messaging',
  },
  {
    quarter: 'Q2 2026',
    dotClass: 'bg-amber-spark',
    text: '8-test multi-tenant intrusion suite & Community/Cloud compile-time frontier',
  },
  {
    quarter: 'Q4 2026',
    dotClass: 'bg-amber-spark animate-pulse',
    text: 'v1.0.0 release with official TypeScript, Python & Flutter SDKs',
  },
]

const roles = [
  { title: 'Senior Rust Systems Engineer', tags: ['REMOTE', 'PARIS'] },
  { title: 'Staff Cryptography Engineer', tags: ['SAN FRANCISCO', 'REMOTE'] },
  { title: 'Developer Advocate', tags: ['REMOTE', 'PARIS / SF'] },
]

const toastMessage = ref<string | null>(null)
let toastTimer: ReturnType<typeof setTimeout> | null = null

function applyRole(roleTitle: string) {
  toastMessage.value = `Opening application for ${roleTitle} — send your profile to careers@corten.dev`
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
              <span class="font-label-caps text-label-caps uppercase text-amber-spark">COMPANY / ABOUT</span>
              <span class="font-code-inline text-code-inline text-steel-accent">/</span>
              <span class="rounded bg-surface-container-low px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-muted">FOUNDED 2024 • PARIS &amp; SAN FRANCISCO</span>
            </div>

            <div class="flex flex-wrap items-center gap-space-sm">
              <span class="inline-flex items-center gap-1.5 rounded-full bg-code-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-rust-light">
                <span class="h-1.5 w-1.5 rounded-full bg-rust-light" />
                RUST-FORGED
              </span>
              <span class="inline-flex items-center gap-1.5 rounded-full bg-code-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-amber-spark">
                <span class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
                APACHE 2.0 / MIT
              </span>
            </div>

            <h1 class="font-display text-display-mobile tracking-tight text-text-primary sm:text-display">
              Forging resilient real-time infrastructure in Rust.
            </h1>

            <p class="max-w-2xl font-body-lg text-body-lg text-text-muted">
              Like Corten weathering steel that forms its own protective patina, our platform is engineered to endure — eliminating garbage-collection pauses, cold starts, and cloud vendor lock-in.
            </p>
          </div>

          <!-- Right Column: Company Telemetry Card -->
          <div class="w-full lg:col-span-5">
            <div class="flex flex-col gap-space-lg rounded-xl bg-code-surface p-space-lg shadow-xl">
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-space-sm">
                  <span class="h-2 w-2 animate-pulse rounded-full bg-amber-spark" />
                  <span class="font-label-caps text-label-caps uppercase text-text-primary">PLATFORM TELEMETRY</span>
                </div>
                <span class="font-code-inline text-code-inline text-text-muted">v1.0.0</span>
              </div>

              <div class="grid grid-cols-2 gap-space-md">
                <div class="flex flex-col gap-1 rounded-lg bg-surface-container-low p-space-md">
                  <span class="font-headline-lg text-headline-lg tabular-nums text-text-primary">6</span>
                  <span class="font-body-sm text-body-sm text-text-muted">Integrated Modules</span>
                </div>
                <div class="flex flex-col gap-1 rounded-lg bg-surface-container-low p-space-md">
                  <span class="font-headline-lg text-headline-lg tabular-nums text-amber-spark">&lt; 2ms</span>
                  <span class="font-body-sm text-body-sm text-text-muted">WS Fan-Out Latency</span>
                </div>
                <div class="flex flex-col gap-1 rounded-lg bg-surface-container-low p-space-md">
                  <span class="font-headline-lg text-headline-lg tabular-nums text-rust-light">3 SDKs</span>
                  <span class="font-body-sm text-body-sm text-text-muted">TS · Python · Flutter</span>
                </div>
                <div class="flex flex-col gap-1 rounded-lg bg-surface-container-low p-space-md">
                  <span class="font-headline-lg text-headline-lg tabular-nums text-text-primary">100%</span>
                  <span class="font-body-sm text-body-sm text-text-muted">Open-Source Core</span>
                </div>
              </div>

              <!-- Inline SVG Telemetry Sparkline -->
              <div class="flex flex-col gap-space-sm rounded-lg bg-surface-container-low p-space-md">
                <div class="flex items-center justify-between">
                  <span class="font-label-caps text-label-caps uppercase text-text-muted">REAL-TIME ENGINE LATENCY (24H)</span>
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
          <span class="font-label-caps text-label-caps uppercase text-rust-light">01 // OUR PHILOSOPHY</span>
          <h2 class="font-headline-lg text-headline-lg text-text-primary">Why Corten Steel?</h2>
        </div>

        <div class="grid grid-cols-1 gap-gutter md:grid-cols-3">
          <div class="flex flex-col gap-space-md rounded-xl bg-charcoal-surface p-space-lg shadow-md transition-transform hover:-translate-y-0.5">
            <div class="flex items-center justify-between">
              <span class="font-code-inline text-code-inline text-amber-spark">01 / ZERO-GC DETERMINISM</span>
              <span class="font-code-inline text-[20px] text-rust-light">⚡</span>
            </div>
            <p class="font-body-md text-body-md text-text-muted">
              Built from the ground up in Rust, Axum, and Tokio for predictable sub-millisecond tail latencies without JVM or V8 garbage-collection spikes.
            </p>
          </div>

          <div class="flex flex-col gap-space-md rounded-xl bg-charcoal-surface p-space-lg shadow-md transition-transform hover:-translate-y-0.5">
            <div class="flex items-center justify-between">
              <span class="font-code-inline text-code-inline text-amber-spark">02 / SOVEREIGN BY DESIGN</span>
              <span class="font-code-inline text-[20px] text-rust-light">◈</span>
            </div>
            <p class="font-body-md text-body-md text-text-muted">
              Run on Corten Cloud or self-host the single static binary anywhere with Docker Compose, systemd, or Kubernetes — backed by standard PostgreSQL 16 and S3/MinIO.
            </p>
          </div>

          <div class="flex flex-col gap-space-md rounded-xl bg-charcoal-surface p-space-lg shadow-md transition-transform hover:-translate-y-0.5">
            <div class="flex items-center justify-between">
              <span class="font-code-inline text-code-inline text-amber-spark">03 / CRYPTOGRAPHIC TRUST</span>
              <span class="font-code-inline text-[20px] text-rust-light">🔒</span>
            </div>
            <p class="font-body-md text-body-md text-text-muted">
              Every project is isolated with per-project HKDF-SHA256 + AES-256-GCM encryption, Argon2id password hashing, and 8 automated multi-tenant intrusion tests in CI.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- SECTION 02 // LEADERSHIP & CORE TEAM -->
    <section class="w-full py-space-3xl">
      <div class="mx-auto flex max-w-[1200px] flex-col gap-space-xl px-margin">
        <div class="flex flex-col gap-space-xs">
          <span class="font-label-caps text-label-caps uppercase text-rust-light">02 // LEADERSHIP &amp; CORE TEAM</span>
          <h2 class="font-headline-lg text-headline-lg text-text-primary">Built by Systems Engineers</h2>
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
          <span class="font-label-caps text-label-caps uppercase text-rust-light">03 // MILESTONES</span>
          <h2 class="font-headline-lg text-headline-lg text-text-primary">From Prototype to Production</h2>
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
            <span class="font-label-caps text-label-caps uppercase text-rust-light">04 // CAREERS</span>
            <h2 class="font-headline-lg text-headline-lg text-text-primary">Join the Foundry</h2>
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
                Apply →
              </button>
            </div>
          </div>
        </div>

        <!-- Bottom CTA Banner -->
        <div class="flex flex-col items-start justify-between gap-space-lg rounded-xl bg-gradient-to-r from-code-surface via-charcoal-surface to-code-surface p-space-2xl shadow-xl md:flex-row md:items-center">
          <div class="flex flex-col gap-space-xs">
            <h2 class="font-headline-lg text-headline-lg text-text-primary">Ready to build on steel?</h2>
            <p class="font-body-md text-body-md text-text-muted">Boot Corten locally in 60 seconds or start free on Corten Cloud.</p>
          </div>
          <div class="flex flex-wrap items-center gap-space-md">
            <NuxtLink
              to="/pricing"
              class="inline-flex items-center justify-center rounded bg-rust-core px-space-lg py-3 font-label-md text-label-md font-semibold text-on-primary-container shadow-md transition-colors hover:bg-rust-light"
            >
              Start free
            </NuxtLink>
            <NuxtLink
              to="/docs"
              class="inline-flex items-center justify-center rounded bg-surface-container-low px-space-lg py-3 font-label-md text-label-md font-semibold text-text-primary transition-colors hover:bg-charcoal-surface"
            >
              Explore Architecture Docs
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
