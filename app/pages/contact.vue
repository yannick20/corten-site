<script setup lang="ts">
useHead({ title: 'Contact & Enterprise — Corten' })

const topics = [
  'Enterprise Sales',
  'Self-Hosted & Air-Gap',
  'Migration Support',
  'Security / DPA',
] as const

const selectedTopic = ref<string>(topics[0])
const fullName = ref('')
const workEmail = ref('')
const company = ref('')
const scale = ref('10M - 100M req/mo')
const deployment = ref('Corten Cloud')
const message = ref('')
const requestNda = ref(false)
const submittedTicket = ref<{ id: string; topic: string } | null>(null)

function handleSubmit() {
  const num = Math.floor(8000 + Math.random() * 1900)
  submittedTicket.value = { id: `CRT-${num}`, topic: selectedTopic.value }
  fullName.value = ''
  workEmail.value = ''
  company.value = ''
  message.value = ''
  requestNda.value = false
}

const directEmails = [
  { label: 'Enterprise Sales', address: 'enterprise@corten.dev' },
  { label: 'Security & PGP', address: 'security@corten.dev' },
  { label: 'Legal & DPA', address: 'legal@corten.dev' },
]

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
                COMPANY / CONTACT &amp; ENTERPRISE
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-space-sm">
              <span class="inline-flex items-center gap-space-xs rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps uppercase text-amber-spark">
                <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-spark" />
                SLA &lt; 15 MIN
              </span>
              <span class="inline-flex items-center rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-primary">
                DEDICATED CLUSTERS
              </span>
              <span class="inline-flex items-center rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-primary">
                AIR-GAPPED READY
              </span>
            </div>

            <h1 class="font-display text-display-mobile tracking-tight text-text-primary sm:text-display">
              Talk to our systems engineers.
            </h1>

            <p class="max-w-2xl font-body-lg text-body-lg text-text-muted">
              Whether you are migrating collections from Firebase or Supabase, deploying an air-gapped self-hosted binary, or configuring custom enterprise SLAs — connect directly with the team that builds Corten.
            </p>
          </div>

          <!-- Right Column (5 cols): Live Response & Routing Telemetry Card -->
          <div class="lg:col-span-5">
            <div class="flex flex-col gap-space-lg rounded-xl bg-surface-container p-space-lg shadow-xl">
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-space-sm">
                  <span class="h-2.5 w-2.5 animate-pulse rounded-full bg-amber-spark" />
                  <span class="font-label-caps text-label-caps uppercase text-text-primary">
                    ENTERPRISE DESK • ONLINE
                  </span>
                </div>
                <span class="font-code-inline text-code-inline text-amber-spark">UTC+01:00</span>
              </div>

              <div class="grid grid-cols-2 gap-space-md">
                <div class="flex flex-col gap-space-xs rounded-lg bg-code-surface p-space-md">
                  <span class="font-label-caps text-label-caps uppercase text-text-muted">AVG RESPONSE</span>
                  <span class="font-headline-lg text-headline-lg text-amber-spark">&lt; 15 min</span>
                  <span class="font-body-sm text-body-sm text-text-muted">Direct to L3 Engineer</span>
                </div>
                <div class="flex flex-col justify-between gap-space-xs rounded-lg bg-code-surface p-space-md">
                  <span class="font-label-caps text-label-caps uppercase text-text-muted">QUEUE LATENCY</span>
                  <svg aria-hidden="true" class="h-10 w-full text-amber-spark" fill="none" viewBox="0 0 140 36">
                    <path d="M2 28 L22 24 L42 26 L62 16 L82 19 L102 10 L122 13 L138 6" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" />
                    <circle cx="138" cy="6" fill="currentColor" r="3" />
                  </svg>
                  <span class="font-body-sm text-body-sm text-text-muted">99.4% within SLA</span>
                </div>
              </div>

              <div class="flex flex-col gap-space-xs rounded-lg bg-surface-container-low p-space-md">
                <span class="font-label-caps text-label-caps uppercase text-text-muted">ACTIVE ENGINEERING REGIONS</span>
                <div class="flex items-center justify-between pt-space-xs">
                  <span class="font-body-md text-body-md font-medium text-text-primary">Paris • San Francisco • Tokyo</span>
                  <span class="font-code-inline text-[18px] text-amber-spark">🌐</span>
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-space-sm pt-space-xs">
                <span class="inline-flex items-center gap-space-xs rounded bg-code-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-muted">
                  <span class="text-rust-light">✓</span>
                  GDPR / DPA
                </span>
                <span class="inline-flex items-center gap-space-xs rounded bg-code-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-muted">
                  <span class="text-rust-light">✓</span>
                  AES-256-GCM
                </span>
                <span class="inline-flex items-center gap-space-xs rounded bg-code-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-muted">
                  <span class="text-rust-light">✓</span>
                  AIR-GAP READY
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
                <span class="font-label-caps text-label-caps uppercase text-amber-spark">DIRECT INTAKE</span>
                <h2 class="font-headline-md text-headline-md text-text-primary">Route your architecture inquiry</h2>
              </div>

              <form class="flex flex-col gap-space-lg" @submit.prevent="handleSubmit">
                <!-- Topic Selector Pills -->
                <div class="flex flex-col gap-space-sm">
                  <label class="font-label-md text-label-md text-text-primary">Inquiry Topic</label>
                  <div class="flex flex-wrap gap-space-sm">
                    <button
                      v-for="t in topics"
                      :key="t"
                      type="button"
                      class="cursor-pointer rounded px-space-md py-2 font-label-md text-label-md transition-all"
                      :class="selectedTopic === t
                        ? 'bg-rust-core text-on-primary-container'
                        : 'bg-surface-container-low text-text-muted hover:bg-surface-container-high hover:text-text-primary'"
                      @click="selectedTopic = t"
                    >
                      {{ t }}
                    </button>
                  </div>
                </div>

                <!-- Name & Email -->
                <div class="grid grid-cols-1 gap-space-md sm:grid-cols-2">
                  <div class="flex flex-col gap-space-xs">
                    <label class="font-label-md text-label-md text-text-primary" for="full-name">Full Name</label>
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
                    <label class="font-label-md text-label-md text-text-primary" for="work-email">Work Email</label>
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
                  <label class="font-label-md text-label-md text-text-primary" for="company">Company / Organization</label>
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
                    <label class="font-label-md text-label-md text-text-primary" for="scale">Estimated Scale</label>
                    <select
                      id="scale"
                      v-model="scale"
                      class="w-full rounded bg-charcoal-base px-space-md py-2.5 font-body-md text-body-md text-text-primary transition-colors focus:bg-code-surface focus:outline-none"
                    >
                      <option value="< 10M req/mo">&lt; 10M req/mo</option>
                      <option value="10M - 100M req/mo">10M - 100M req/mo</option>
                      <option value="100M+ req/mo / Dedicated">100M+ req/mo / Dedicated</option>
                    </select>
                  </div>
                  <div class="flex flex-col gap-space-xs">
                    <label class="font-label-md text-label-md text-text-primary" for="deployment">Deployment Model</label>
                    <select
                      id="deployment"
                      v-model="deployment"
                      class="w-full rounded bg-charcoal-base px-space-md py-2.5 font-body-md text-body-md text-text-primary transition-colors focus:bg-code-surface focus:outline-none"
                    >
                      <option value="Corten Cloud">Corten Cloud</option>
                      <option value="Self-Hosted Docker / K8s">Self-Hosted Docker / K8s</option>
                      <option value="Air-Gapped Sovereign">Air-Gapped Sovereign</option>
                    </select>
                  </div>
                </div>

                <!-- Message -->
                <div class="flex flex-col gap-space-xs">
                  <label class="font-label-md text-label-md text-text-primary" for="message">Architecture &amp; Workload Details</label>
                  <textarea
                    id="message"
                    v-model="message"
                    rows="4"
                    required
                    placeholder="Tell us about your current data volume, latency targets, or compliance requirements..."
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
                  <span class="font-body-md text-body-md text-text-muted">Request a signed Mutual NDA &amp; Security Architecture Dossier</span>
                </label>

                <!-- Submit CTA -->
                <div class="flex flex-col justify-between gap-space-md pt-space-sm sm:flex-row sm:items-center">
                  <button
                    type="submit"
                    class="inline-flex cursor-pointer items-center justify-center gap-space-sm rounded bg-rust-core px-space-lg py-3 font-label-md text-label-md font-semibold text-on-primary-container shadow-md transition-all hover:bg-rust-light"
                  >
                    <span>Send Inquiry to Engineering</span>
                    <span>→</span>
                  </button>
                  <span class="font-body-sm text-body-sm text-text-muted">
                    No SDRs. Replies come directly from solutions engineers.
                  </span>
                </div>

                <!-- Form Confirmation Banner -->
                <div
                  v-if="submittedTicket"
                  class="flex items-center gap-space-md rounded-lg bg-code-surface p-space-md"
                >
                  <span class="font-code-inline text-[22px] text-amber-spark">✓</span>
                  <div class="flex flex-col">
                    <span class="font-label-md text-label-md text-text-primary">Inquiry routed to L3 Engineering Desk ({{ submittedTicket.topic }})</span>
                    <span class="font-body-sm text-body-sm text-text-muted">Ticket #{{ submittedTicket.id }} created. Expect a response within 15 minutes.</span>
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
                <span class="font-label-caps text-label-caps uppercase text-amber-spark">DIRECT EMAIL ROUTING</span>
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
                    :aria-label="`Copy ${item.address}`"
                    class="cursor-pointer rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps transition-colors hover:bg-surface-container-high"
                    :class="copiedKey === item.address ? 'text-amber-spark' : 'text-text-muted hover:text-amber-spark'"
                    @click="copyValue(item.address, item.address)"
                  >
                    {{ copiedKey === item.address ? '✓' : 'COPY' }}
                  </button>
                </div>
              </div>
            </div>

            <!-- Card 2: Global Engineering Hubs -->
            <div class="flex flex-col gap-space-md rounded-xl bg-surface-container p-space-lg shadow-md">
              <div class="flex items-center justify-between">
                <span class="font-label-caps text-label-caps uppercase text-amber-spark">GLOBAL ENGINEERING HUBS</span>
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
                  <span class="font-label-caps text-label-caps uppercase text-text-muted">DIAGNOSTICS QUICK-CHECK</span>
                </div>
                <button
                  type="button"
                  class="inline-flex cursor-pointer items-center gap-space-xs rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps uppercase transition-colors hover:bg-surface-container-high"
                  :class="copiedKey === 'diag' ? 'text-amber-spark' : 'text-text-muted hover:text-amber-spark'"
                  @click="copyValue('diag', diagCmd)"
                >
                  <span>{{ copiedKey === 'diag' ? '✓ COPIED' : 'COPY' }}</span>
                </button>
              </div>
              <div class="overflow-x-auto rounded bg-charcoal-base p-space-md">
                <code class="whitespace-nowrap font-code-inline text-code-inline text-amber-spark">
                  $ {{ diagCmd }}
                </code>
              </div>
              <p class="font-body-sm text-body-sm text-text-muted">
                Capture your instance health probe and recent <code class="font-code-inline text-text-primary">corten-server</code> logs to attach with a priority engineering inquiry.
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
          <span class="font-label-caps text-label-caps uppercase text-amber-spark">ENTERPRISE GUARANTEES</span>
          <h2 class="font-headline-lg text-headline-lg text-text-primary">Engineered for zero-downtime workloads.</h2>
        </div>

        <div class="grid grid-cols-1 gap-gutter md:grid-cols-3">
          <div class="flex flex-col gap-space-md rounded-xl bg-surface-container p-space-xl shadow-md transition-colors hover:bg-surface-container-high">
            <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-code-surface font-code-inline text-[20px] text-amber-spark">
              ⚡
            </div>
            <h3 class="font-headline-sm text-headline-sm text-text-primary">99.995% Uptime SLA</h3>
            <p class="font-body-md text-body-md text-text-muted">
              Backed by contractual service credits and redundant PostgreSQL + S3-compatible clusters across isolated availability zones.
            </p>
          </div>

          <div class="flex flex-col gap-space-md rounded-xl bg-surface-container p-space-xl shadow-md transition-colors hover:bg-surface-container-high">
            <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-code-surface font-code-inline text-[20px] text-rust-light">
              ⇄
            </div>
            <h3 class="font-headline-sm text-headline-sm text-text-primary">Zero-Lock-In Migration</h3>
            <p class="font-body-md text-body-md text-text-muted">
              Dedicated engineering support for live Firebase &amp; Supabase cutovers with zero-downtime dual-writes and standard JSONB/S3 exports.
            </p>
          </div>

          <div class="flex flex-col gap-space-md rounded-xl bg-surface-container p-space-xl shadow-md transition-colors hover:bg-surface-container-high">
            <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-code-surface font-code-inline text-[20px] text-amber-spark">
              🔒
            </div>
            <h3 class="font-headline-sm text-headline-sm text-text-primary">Sovereign &amp; Air-Gapped</h3>
            <p class="font-body-md text-body-md text-text-muted">
              Single static Rust binary with per-project HKDF-SHA256 + AES-256-GCM encryption, zero telemetry, and full self-hosted autonomy.
            </p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
