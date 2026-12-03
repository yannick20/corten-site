<script setup lang="ts">
useHead({ title: 'Terms of Service — Corten' })

const tocItems = [
  { id: 'section-01', num: '01.', label: 'Acceptance & Account Terms' },
  { id: 'section-02', num: '02.', label: 'Free Tier & Quotas' },
  { id: 'section-03', num: '03.', label: 'Billing & Subscriptions' },
  { id: 'section-04', num: '04.', label: 'Acceptable Use Policy' },
  { id: 'section-05', num: '05.', label: 'Service Level Agreement (SLA)' },
  { id: 'section-06', num: '06.', label: 'Intellectual Property & Open Source' },
  { id: 'section-07', num: '07.', label: 'Limitation of Liability' },
]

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
          <NuxtLink to="/privacy" class="font-label-caps text-label-caps uppercase text-text-muted transition-colors hover:text-text-primary">Legal</NuxtLink>
          <span class="font-code-inline text-code-inline text-steel-accent">/</span>
          <span class="font-label-caps text-label-caps uppercase text-amber-spark">Terms of Service</span>
        </nav>

        <!-- Metadata Badges -->
        <div class="mb-space-lg flex flex-wrap items-center gap-space-sm">
          <span class="inline-flex items-center gap-space-xs rounded bg-code-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-amber-spark shadow-sm">
            <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-spark" />
            EFFECTIVE: DEC 2026
          </span>
          <span class="inline-flex items-center rounded bg-charcoal-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-primary shadow-sm">
            VERSION 2.4
          </span>
          <span class="inline-flex items-center rounded bg-charcoal-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-rust-light shadow-sm">
            APACHE 2.0 / MIT (OSS)
          </span>
        </div>

        <!-- Title & Subtitle -->
        <div class="max-w-3xl space-y-space-md">
          <h1 class="font-display text-display-mobile tracking-tight text-text-primary sm:text-display">Terms of Service</h1>
          <p class="font-body-lg text-body-lg text-text-muted">
            Governing your use of the Corten Cloud platform, developer console (<span class="rounded bg-code-surface px-1.5 py-0.5 font-code-inline text-code-inline text-rust-light">app.corten.dev</span>), official SDKs, and enterprise SLA agreements.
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
                <span class="font-label-caps text-label-caps uppercase tracking-widest text-text-muted">ON THIS PAGE</span>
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
              <div class="font-label-caps text-label-caps uppercase text-text-muted">DOCUMENT HASH (SHA-256)</div>
              <div class="break-all font-code-inline text-code-inline text-rust-light">
                8f4e2a9c1b7d03e6...94a1c8f2
              </div>
              <div class="flex items-center justify-between pt-space-xs">
                <span class="font-body-sm text-body-sm text-text-muted">Jurisdiction</span>
                <span class="font-label-md text-label-md text-text-primary">Delaware, USA</span>
              </div>
            </div>
          </aside>

          <!-- Right Main Legal Content Area -->
          <div class="space-y-space-3xl lg:col-span-8">
            <!-- Section 01 -->
            <article id="section-01" class="scroll-mt-24 space-y-space-md">
              <div class="flex items-center gap-space-sm">
                <span class="rounded bg-code-surface px-space-sm py-1 font-code-inline text-code-inline text-amber-spark">01 //</span>
                <h2 class="font-headline-lg text-headline-lg text-text-primary">Acceptance &amp; Account Terms</h2>
              </div>
              <p class="font-body-lg text-body-lg text-on-surface">
                By accessing or using the Corten Cloud platform, the developer console at <span class="font-code-inline text-code-inline text-rust-light">app.corten.dev</span>, our REST and WebSocket APIs, or any official Corten client SDKs (<code class="font-code-inline text-amber-spark">@corten/sdk</code>, <code class="font-code-inline text-amber-spark">corten-sdk</code>, <code class="font-code-inline text-amber-spark">corten_sdk_flutter</code> — collectively, the “Services”), you agree to be bound by these Terms of Service (“Terms”) on behalf of yourself or the legal entity you represent.
              </p>
              <p class="font-body-md text-body-md text-text-muted">
                You must be at least 18 years of age (or the age of majority in your jurisdiction) to create an organization. You are responsible for safeguarding your project API keys (<code class="font-code-inline text-amber-spark">corten_*</code>), Console JWTs, and OAuth provider credentials. Corten Technologies, Inc. (“Corten”) is not liable for any loss or unauthorized database mutations resulting from compromised credentials.
              </p>
            </article>

            <!-- Section 02 -->
            <article id="section-02" class="scroll-mt-24 space-y-space-md">
              <div class="flex items-center gap-space-sm">
                <span class="rounded bg-code-surface px-space-sm py-1 font-code-inline text-code-inline text-amber-spark">02 //</span>
                <h2 class="font-headline-lg text-headline-lg text-text-primary">Free Tier &amp; Quotas</h2>
              </div>

              <!-- Summary Callout -->
              <div class="flex items-start gap-space-md rounded-xl bg-charcoal-surface p-space-lg shadow-md">
                <span class="mt-0.5 shrink-0 font-code-inline text-[20px] text-amber-spark">⚡</span>
                <div class="space-y-space-xs">
                  <div class="font-label-caps text-label-caps uppercase text-amber-spark">QUOTA POLICY SUMMARY</div>
                  <p class="font-body-md text-body-md text-text-primary">
                    Free Tier: 100k req/day resets at 00:00 UTC — reads are never blocked.
                  </p>
                </div>
              </div>

              <p class="font-body-md text-body-md text-text-muted">
                Corten provides a perpetual Free Tier designed for prototyping, personal projects, and open-source evaluation. Free Tier projects include up to 100,000 real-time API requests per 24-hour UTC window, 1 GB of encrypted NVMe-backed storage, and 500 concurrent WebSocket connections.
              </p>
              <p class="font-body-md text-body-md text-text-muted">
                If your project exceeds the daily API request limit on the Free Tier, new write requests return HTTP <span class="rounded bg-code-surface px-1.5 py-0.5 font-code-inline text-code-inline text-rust-light">429 Too Many Requests</span> (with a <code class="font-code-inline text-amber-spark">Retry-After</code> header) until the counter resets at <span class="font-code-inline text-code-inline text-text-primary">00:00 UTC</span>. Exceeding Cloud storage upload or push notification quotas returns HTTP <span class="rounded bg-code-surface px-1.5 py-0.5 font-code-inline text-code-inline text-rust-light">402 Payment Required</span>. Existing read queries and file downloads remain unblocked to preserve application availability.
              </p>
            </article>

            <!-- Section 03 -->
            <article id="section-03" class="scroll-mt-24 space-y-space-md">
              <div class="flex items-center gap-space-sm">
                <span class="rounded bg-code-surface px-space-sm py-1 font-code-inline text-code-inline text-amber-spark">03 //</span>
                <h2 class="font-headline-lg text-headline-lg text-text-primary">Billing &amp; Subscriptions</h2>
              </div>
              <p class="font-body-md text-body-md text-text-muted">
                Paid plans (Pro, Business, and Enterprise) are billed monthly or annually in advance based on your selected tier, plus any metered overages (storage volume, push notifications, or additional compute replicas) accrued during the preceding billing cycle.
              </p>
              <p class="font-body-md text-body-md text-text-muted">
                You may upgrade or downgrade your organization’s plan at any time from the Billing Console. Upgrades take effect immediately with prorated charges; downgrades take effect at the start of the next billing cycle. Unpaid invoices past 14 days may result in suspension of write operations, followed by archival after 30 days.
              </p>
            </article>

            <!-- Section 04 -->
            <article id="section-04" class="scroll-mt-24 space-y-space-md">
              <div class="flex items-center gap-space-sm">
                <span class="rounded bg-code-surface px-space-sm py-1 font-code-inline text-code-inline text-amber-spark">04 //</span>
                <h2 class="font-headline-lg text-headline-lg text-text-primary">Acceptable Use Policy</h2>
              </div>
              <p class="font-body-md text-body-md text-text-muted">
                You agree not to misuse the Corten platform or assist others in doing so. Prohibited activities include, without limitation:
              </p>
              <ul class="space-y-space-sm rounded-xl bg-surface-container-low p-space-lg">
                <li class="flex items-start gap-space-sm font-body-md text-body-md text-on-surface">
                  <span class="mt-0.5 shrink-0 font-code-inline text-[15px] text-rust-light">&gt;_</span>
                  <span>Executing cryptocurrency mining, unauthorized penetration testing, or distributed denial-of-service (DDoS) amplification against Corten Cloud nodes.</span>
                </li>
                <li class="flex items-start gap-space-sm font-body-md text-body-md text-on-surface">
                  <span class="mt-0.5 shrink-0 font-code-inline text-[15px] text-rust-light">&gt;_</span>
                  <span>Bypassing rate limits, multi-tenant isolation boundaries, or collection security rules (<code class="font-code-inline text-amber-spark">public</code> / <code class="font-code-inline text-amber-spark">authenticated</code> / <code class="font-code-inline text-amber-spark">owner</code> / <code class="font-code-inline text-amber-spark">admin</code>) through malformed payloads.</span>
                </li>
                <li class="flex items-start gap-space-sm font-body-md text-body-md text-on-surface">
                  <span class="mt-0.5 shrink-0 font-code-inline text-[15px] text-rust-light">&gt;_</span>
                  <span>Storing or transmitting unlawful content, malware, spam push notifications, or Regulated Protected Health Information (PHI) without an executed Business Associate Agreement (BAA).</span>
                </li>
              </ul>
            </article>

            <!-- Section 05 -->
            <article id="section-05" class="scroll-mt-24 space-y-space-md">
              <div class="flex items-center gap-space-sm">
                <span class="rounded bg-code-surface px-space-sm py-1 font-code-inline text-code-inline text-amber-spark">05 //</span>
                <h2 class="font-headline-lg text-headline-lg text-text-primary">Service Level Agreement (SLA)</h2>
              </div>

              <!-- SLA Callout -->
              <div class="flex items-start gap-space-md rounded-xl bg-charcoal-surface p-space-lg shadow-md">
                <span class="mt-0.5 shrink-0 font-code-inline text-[20px] text-rust-light">✓</span>
                <div class="space-y-space-xs">
                  <div class="font-label-caps text-label-caps uppercase text-rust-light">UPTIME GUARANTEE</div>
                  <p class="font-body-md text-body-md text-text-primary">
                    99.995% Uptime SLA on Pro &amp; Business plans, backed by automated service credits.
                  </p>
                </div>
              </div>

              <p class="font-body-md text-body-md text-text-muted">
                “Monthly Uptime Percentage” is calculated as the total number of minutes in a calendar month minus the number of minutes of Downtime suffered from all Unavailability events, divided by the total number of minutes in that month. If Corten fails to meet the target SLA, eligible customers may claim service credits according to the schedule below:
              </p>

              <!-- Compact SLA Credit Table -->
              <div class="overflow-x-auto rounded-xl bg-surface-container-low shadow-md">
                <table class="w-full border-collapse text-left">
                  <thead>
                    <tr class="bg-code-surface">
                      <th class="px-space-md py-space-sm font-label-caps text-label-caps uppercase text-text-muted">Monthly Uptime Percentage</th>
                      <th class="px-space-md py-space-sm font-label-caps text-label-caps uppercase text-text-muted">Service Credit</th>
                      <th class="px-space-md py-space-sm font-label-caps text-label-caps uppercase text-text-muted">Eligible Tiers</th>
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
                <h2 class="font-headline-lg text-headline-lg text-text-primary">Intellectual Property &amp; Open Source</h2>
              </div>
              <p class="font-body-md text-body-md text-text-muted">
                You retain all right, title, and interest in and to your Customer Data, schemas, and application code deployed to Corten. Corten claims no ownership over your data.
              </p>
              <p class="font-body-md text-body-md text-text-muted">
                The Community edition of <code class="font-code-inline text-amber-spark">corten-server</code> (Authentication, Real-Time Database, WebSocket Hub, Presence &amp; Messaging, Encrypted Storage) and official client SDKs are open-source software licensed under the <span class="font-code-inline text-code-inline text-text-primary">Apache 2.0</span> and <span class="font-code-inline text-code-inline text-text-primary">MIT</span> licenses, respectively. Cloud and Enterprise modules — including Push Notifications (APNs/FCM/VAPID), per-collection document encryption, managed control-plane orchestration, and metered billing infrastructure — remain the intellectual property of Corten Technologies, Inc.
              </p>
            </article>

            <!-- Section 07 -->
            <article id="section-07" class="scroll-mt-24 space-y-space-md">
              <div class="flex items-center gap-space-sm">
                <span class="rounded bg-code-surface px-space-sm py-1 font-code-inline text-code-inline text-amber-spark">07 //</span>
                <h2 class="font-headline-lg text-headline-lg text-text-primary">Limitation of Liability</h2>
              </div>
              <p class="font-body-md text-body-md text-text-muted">
                TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, IN NO EVENT SHALL CORTEN BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF PROFITS OR REVENUES, WHETHER INCURRED DIRECTLY OR INDIRECTLY, OR ANY LOSS OF DATA, USE, GOODWILL, OR OTHER INTANGIBLE LOSSES.
              </p>
              <p class="font-body-md text-body-md text-text-muted">
                IN NO EVENT SHALL CORTEN’S AGGREGATE LIABILITY FOR ALL CLAIMS RELATING TO THE SERVICES EXCEED THE GREATER OF ONE HUNDRED U.S. DOLLARS ($100.00) OR THE AMOUNTS PAID BY YOU TO CORTEN FOR THE SERVICES IN THE TWELVE (12) MONTHS IMMEDIATELY PRECEDING THE EVENT GIVING RISE TO LIABILITY.
              </p>
            </article>

            <!-- Legal Inquiries Card -->
            <div class="flex flex-col items-start justify-between gap-space-lg rounded-xl bg-surface-container-low p-space-xl shadow-lg sm:flex-row sm:items-center">
              <div class="space-y-space-xs">
                <div class="font-label-caps text-label-caps uppercase text-amber-spark">LEGAL INQUIRIES &amp; DPA REQUESTS</div>
                <h3 class="font-headline-sm text-headline-sm text-text-primary">Need a signed DPA, BAA, or custom Enterprise MSA?</h3>
                <p class="font-body-md text-body-md text-text-muted">
                  Our legal and security engineering teams respond within 1 business day.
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
                  aria-label="Copy legal@corten.dev"
                  class="inline-flex cursor-pointer items-center justify-center rounded bg-charcoal-surface px-space-sm py-2.5 font-label-md text-label-md shadow-sm transition-colors hover:bg-surface-bright"
                  :class="copiedLegal ? 'text-amber-spark' : 'text-text-primary'"
                  @click="copyLegalEmail"
                >
                  <span>{{ copiedLegal ? '✓' : 'Copy' }}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
