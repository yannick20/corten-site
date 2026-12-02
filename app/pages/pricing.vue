<script setup lang="ts">
useHead({ title: 'Pricing — Corten' })

const billingYearly = ref(false)

const plans = [
  {
    label: 'Hobby & Proto',
    labelClass: 'text-text-muted',
    badge: 'Free Forever',
    badgeClass: 'bg-surface-container text-text-muted',
    name: 'Free',
    desc: 'Daily quota resets automatically every midnight UTC.',
    price: '$0',
    period: '/ forever',
    priceNote: 'No credit card required',
    priceNoteClass: 'text-amber-spark',
    features: [
      { strong: '100,000', rest: ' req / day' },
      { strong: '1 GB', rest: ' fast NVMe storage' },
      { strong: '500', rest: ' concurrent sockets' },
      { strong: '', rest: '1 Project & 10 Auth providers' },
      { strong: '', rest: 'Community Discord support' },
    ],
    excluded: ['Custom apex domains'],
    cta: 'Start Free',
    ctaClass: 'bg-surface-container hover:bg-surface-bright text-text-primary',
    checkClass: 'text-amber-spark',
    featured: false,
  },
  {
    label: 'Independent Devs',
    labelClass: 'text-rust-light',
    badge: 'Scalable',
    badgeClass: 'bg-rust-deep/30 text-rust-light',
    name: 'Pro',
    desc: 'For indie hackers and growing customer-facing apps.',
    monthly: 25,
    yearly: 20,
    period: '/ month',
    priceNote: null as string | null,
    features: [
      { strong: '2,000,000', rest: ' req / day' },
      { strong: '50 GB', rest: ' encrypted NVMe' },
      { strong: '10,000', rest: ' concurrent sockets' },
      { strong: '', rest: 'Custom domain with auto-TLS' },
      { strong: '', rest: 'Point-in-time recovery (7-day)' },
      { strong: '', rest: '24h support SLA via email' },
    ],
    excluded: [],
    cta: 'Deploy Pro',
    ctaClass: 'bg-surface-bright hover:bg-steel-accent text-text-primary',
    checkClass: 'text-rust-light',
    featured: false,
  },
  {
    label: 'Fast-Growing Teams',
    labelClass: 'text-amber-spark',
    badge: 'Heavy Load',
    badgeClass: 'bg-rust-core/30 text-amber-spark',
    name: 'Business',
    desc: 'Engineered for high-volume streaming, SaaS, & enterprise traffic.',
    monthly: 99,
    yearly: 79,
    period: '/ month',
    priceNote: null as string | null,
    priceNoteClass: 'text-amber-spark',
    features: [
      { strong: '10,000,000', rest: ' req / day' },
      { strong: '250 GB', rest: ' redundant NVMe' },
      { strong: 'Unlimited', rest: ' concurrent sockets' },
      { strong: '', rest: 'Dedicated priority thread queues' },
      { strong: '', rest: 'SIMD WebP asset transformations' },
      { strong: '1-hour', rest: ' urgent SLA response' },
      { strong: '', rest: '5 Team seats & RBAC privileges' },
    ],
    excluded: [],
    cta: 'Get Business',
    ctaClass: 'bg-rust-core hover:bg-rust-light text-on-primary-container shadow-[0_0_0_1px_#C0512F,0_4px_16px_-2px_rgba(192,81,47,0.4)] hover:shadow-[0_0_0_1px_#F2A65A,0_6px_20px_-2px_rgba(242,166,90,0.5)]',
    checkClass: 'text-amber-spark',
    featured: true,
  },
  {
    label: 'Mission Critical',
    labelClass: 'text-text-muted',
    badge: 'VPC / Bare-metal',
    badgeClass: 'bg-surface-container text-text-primary',
    name: 'Enterprise',
    desc: 'Dedicated Kubernetes nodes, compliance isolation, and custom contracts.',
    price: 'Custom',
    period: '',
    priceNote: 'Tailored annual SLA contract',
    priceNoteClass: 'text-text-muted',
    features: [
      { strong: 'Unlimited', rest: ' requests & bandwidth' },
      { strong: '', rest: 'Dedicated isolated Rust clusters' },
      { strong: '', rest: 'SOC2 Type II & HIPAA BAA' },
      { strong: '99.99%', rest: ' financial uptime SLA' },
      { strong: '', rest: 'Direct shared Slack channel + phone' },
      { strong: '', rest: 'Custom data residency zones' },
    ],
    excluded: [],
    cta: 'Contact Sales',
    ctaClass: 'bg-surface-container hover:bg-surface-bright text-text-primary',
    checkClass: 'text-amber-spark',
    featured: false,
  },
]

function planPrice(p: typeof plans[number]) {
  if (p.price) return p.price
  return `$${billingYearly.value && p.yearly ? p.yearly : p.monthly}`
}

function planSub(p: typeof plans[number]) {
  if (p.price || p.name === 'Free' || p.name === 'Enterprise') return null
  return billingYearly.value
    ? `Billed annually ($${(p.yearly! * 12).toLocaleString()}/yr)`
    : 'Billed monthly'
}

// Egress estimator
const egressGb = ref(500)
const awsCost = computed(() => `$${(egressGb.value * 0.09).toFixed(2)} / mo`)
const firebaseCost = computed(() => `$${(egressGb.value * 0.12).toFixed(2)} / mo`)
const trafficDisplay = computed(() =>
  egressGb.value >= 1000
    ? `${(egressGb.value / 1000).toFixed(1)} TB / month`
    : `${egressGb.value} GB / month`,
)

// Comparison matrix
const matrixGroups = [
  {
    icon: '▦',
    title: 'Core Database & Compute',
    rows: [
      { label: 'Requests Per Day', free: '100,000', pro: '2,000,000', biz: '10,000,000', bizBold: true, ent: 'Unlimited / Contract' },
      { label: 'Daily Quota Behavior', free: 'Midnight UTC Reset', freeClass: 'text-amber-spark', pro: 'Soft Warning & Scale', proClass: 'text-text-muted', biz: 'Dedicated Elastic Pool', bizClass: 'text-amber-spark', ent: 'Air-gapped / Isolated', entClass: 'text-text-muted', mono: true },
      { label: 'Underlying Async Runtime', free: 'Multi-tenant Tokio', pro: 'Dedicated Threadpool', biz: 'Isolated CPU Cores', ent: 'Bare-metal / Custom K8s' },
      { label: 'Active Database Projects', free: '1 Project', pro: '3 Projects', biz: '10 Projects', ent: 'Unlimited' },
    ],
  },
  {
    icon: '≈',
    title: 'Real-Time Streaming & Presence',
    rows: [
      { label: 'Concurrent WebSockets', free: '500', pro: '10,000', biz: 'Unlimited', bizBold: true, ent: 'Unlimited High-Fanout' },
      { label: 'Presence Heartbeat Interval', free: '1500ms', freeClass: 'text-text-muted', pro: '500ms', biz: '100ms', bizClass: 'text-amber-spark', ent: '< 25ms Ultra-fast' },
      { label: 'P99 Broadcast Latency', free: '< 85ms', freeClass: 'text-text-muted', pro: '< 35ms', biz: '< 12ms', bizBold: true, ent: '< 5ms Edge-peered' },
      { label: 'Message Replay Cache', free: '1 hour', freeClass: 'text-text-muted', pro: '7 days', biz: '30 days', ent: 'Configurable (Years)' },
    ],
  },
  {
    icon: '▤',
    title: 'Storage & Asset Pipeline',
    rows: [
      { label: 'Encrypted NVMe Storage', free: '1 GB', pro: '50 GB', biz: '250 GB', bizBold: true, ent: 'Petabyte scale' },
      { label: 'Max Upload Size / File', free: '10 MB', freeClass: 'text-text-muted', pro: '250 MB', biz: '5 GB', ent: '100 GB+ Multipart' },
      { label: 'SIMD AVX-512 Image Resizing', free: '—', pro: '—', biz: '✓', bizClass: 'text-amber-spark', ent: '✓', entClass: 'text-amber-spark' },
      { label: 'Outbound Egress Bandwidth', free: '10 GB / mo', pro: '250 GB / mo', biz: '1 TB / mo Included', bizClass: 'text-amber-spark', bizBold: true, ent: 'Uncapped Bandwidth' },
    ],
  },
  {
    icon: '🛡',
    title: 'Security & Compliance',
    rows: [
      { label: 'Per-collection AES-256-GCM', free: '✓', pro: '✓', biz: '✓', ent: '✓', allCheck: true },
      { label: 'SOC2 Type II & HIPAA BAA', free: '—', pro: '—', biz: 'Add-on available', bizClass: 'text-text-muted', ent: '✓', entClass: 'text-amber-spark' },
      { label: 'Custom SAML / SSO Integration', free: '—', pro: '—', biz: '✓', bizClass: 'text-amber-spark', ent: '✓', entClass: 'text-amber-spark' },
    ],
  },
  {
    icon: '◍',
    title: 'Support & Infrastructure',
    rows: [
      { label: 'Support Channel', free: 'Community Discord', freeClass: 'text-text-muted', pro: 'Email (24h SLA)', biz: 'Urgent Desk (1h SLA)', bizClass: 'text-amber-spark', ent: 'Shared Slack + 24/7 Phone' },
      { label: 'Financial Uptime Guarantee', free: 'Best effort', freeClass: 'text-text-muted', pro: '99.9%', biz: '99.95%', ent: '99.99%', entClass: 'text-amber-spark', entBold: true },
      { label: 'VPC Peering & Dedicated IP', free: '—', pro: '—', biz: 'Available on request', bizClass: 'text-text-muted', ent: '✓', entClass: 'text-amber-spark' },
    ],
  },
]

// FAQ
const faqs = [
  {
    q: 'What happens when I exceed the daily free quota?',
    a: 'Active connections and query reads are <strong>never cut off</strong>. Corten will gracefully queue new writes in an in-memory buffer until your daily allowance resets at 00:00:00 UTC. If your app frequently exhausts quotas, you can upgrade to Pro with one click without altering a single line of client code or connection strings.',
  },
  {
    q: 'Can I export my data at any time without vendor lock-in?',
    a: 'Yes. With the Corten CLI (<code class="text-amber-spark font-code-inline bg-code-surface px-1.5 py-0.5 rounded">corten snapshot export</code>), you can produce zero-downtime, byte-exact binary snapshots or standard JSON dumps. You can take this data file and load it directly into your own self-hosted Corten Docker container.',
  },
  {
    q: "How does Corten achieve 10x lower memory usage than Firebase or Supabase?",
    a: "Corten's daemon is written from the ground up in 100% asynchronous Rust using the Tokio runtime, bypassing JVM overhead or Node.js V8 garbage collection spikes. Memory footprint is strictly bounded through zero-copy deserialization via Serde and flat binary storage primitives.",
  },
  {
    q: 'Can I migrate from Firebase easily?',
    a: 'The <code class="text-amber-spark font-code-inline bg-code-surface px-1.5 py-0.5 rounded">@corten/sdk</code> client library features an intentional mirror of Firestore\'s document and collection querying API. We also provide an open-source migration tool that streams documents, indexes, and Auth credentials from your Google Cloud project directly into Corten.',
  },
  {
    q: 'Do you charge for egress bandwidth surprises?',
    a: 'Never. Bandwidth is pre-bundled in generous volumes across all tiers (10GB for Free, 250GB for Pro, 1TB for Business). In the rare event you exceed this pool due to viral traffic spikes, your throughput is softly throttled rather than hitting your credit card with arbitrary four-figure overage fees.',
  },
  {
    q: 'Can we switch between Corten Cloud and Self-Hosted at any time?',
    a: 'Yes. The Corten engine that runs our cloud is the exact same compiled Rust binary distributed in our official Docker image. You can switch between Corten Cloud, on-premises bare metal, and AWS GovCloud by changing only your environment URL endpoint.',
  },
]

const openFaq = ref(1)

function toggleFaq(i: number) {
  openFaq.value = openFaq.value === i ? -1 : i
}

// Docker snippet copy
const snippetCopied = ref(false)
const dockerSnippet = `docker run -d \\
  -p 8080:8080 \\
  -v corten_data:/var/lib/corten \\
  --name corten-core \\
  corten/engine:latest`

async function copySnippet() {
  await navigator.clipboard.writeText(dockerSnippet)
  snippetCopied.value = true
  setTimeout(() => (snippetCopied.value = false), 2000)
}
</script>

<template>
  <div class="relative flex w-full flex-col overflow-hidden text-on-surface">
    <!-- Background pattern -->
    <div class="pointer-events-none absolute inset-0 opacity-25">
      <svg class="h-full w-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="industrial-grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" opacity="0.35" stroke="#4A4A52" stroke-width="0.75" />
            <circle cx="48" cy="0" r="1" fill="#F2A65A" opacity="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#industrial-grid)" />
      </svg>
    </div>
    <div class="pointer-events-none absolute -top-40 left-1/2 h-[340px] w-[720px] -translate-x-1/2 rounded-full bg-gradient-to-b from-rust-core/20 via-rust-deep/10 to-transparent blur-[120px]" />

    <!-- 1. HERO -->
    <div class="relative mx-auto flex w-full max-w-[1200px] flex-col items-center px-margin pb-space-xl pt-space-2xl text-center">
      <div class="inline-flex items-center gap-space-xs rounded bg-charcoal-surface px-3 py-1 shadow-md">
        <span class="h-1.5 w-1.5 animate-ping rounded-full bg-amber-spark" />
        <span class="font-label-caps text-label-caps uppercase tracking-wider text-amber-spark">Predictable &amp; Fair Developer Pricing</span>
      </div>

      <h1 class="mt-space-md max-w-3xl font-display text-display tracking-tight text-text-primary">
        Simple pricing, <br class="hidden sm:inline">
        <span class="bg-gradient-to-r from-rust-light via-amber-spark to-rust-core bg-clip-text text-transparent">forged for builders.</span>
      </h1>

      <p class="mt-space-md max-w-2xl font-body-lg text-body-lg leading-relaxed text-text-muted">
        Zero hidden egress spikes. Unlimited scale on bare-metal Rust infrastructure. The free tier automatically resets every single midnight UTC.
      </p>

      <!-- Billing toggle -->
      <div class="mt-space-xl inline-flex items-center rounded-xl bg-surface-container-lowest p-1 shadow-lg">
        <button
          class="cursor-pointer rounded px-space-md py-2 font-label-md text-label-md transition-all"
          :class="!billingYearly ? 'bg-primary-container text-on-primary-container shadow-sm' : 'text-text-muted hover:text-text-primary'"
          @click="billingYearly = false"
        >Monthly billing</button>
        <button
          class="flex cursor-pointer items-center gap-space-xs rounded px-space-md py-2 font-label-md text-label-md transition-all"
          :class="billingYearly ? 'bg-primary-container text-on-primary-container shadow-sm' : 'text-text-muted hover:text-text-primary'"
          @click="billingYearly = true"
        >
          <span>Yearly billing</span>
          <span class="rounded bg-rust-deep/60 px-1.5 py-0.5 font-label-caps text-[10px] uppercase tracking-wide text-amber-spark shadow-sm">
            -20% discount (2 mo free)
          </span>
        </button>
      </div>

      <!-- Guarantees ribbon -->
      <div class="mt-space-lg flex flex-wrap items-center justify-center gap-space-lg font-body-sm text-body-sm text-text-muted">
        <div class="flex items-center gap-space-xs">
          <span class="text-amber-spark">✓</span>
          <span>Zero egress bandwidth penalties</span>
        </div>
        <div class="flex items-center gap-space-xs">
          <span class="text-amber-spark">⚡</span>
          <span>Tokio Rust async runtime</span>
        </div>
        <div class="flex items-center gap-space-xs">
          <span class="text-amber-spark">🔓</span>
          <span>100% portable schema (open source engine)</span>
        </div>
      </div>
    </div>

    <!-- 2. FOUR CLOUD PLANS -->
    <div class="relative mx-auto w-full max-w-[1200px] px-margin py-space-xl">
      <div class="grid grid-cols-1 items-stretch gap-gutter md:grid-cols-2 xl:grid-cols-4">
        <div
          v-for="p in plans"
          :key="p.name"
          class="relative flex flex-col justify-between overflow-hidden rounded-xl bg-charcoal-surface p-space-lg shadow-xl transition-all duration-300 hover:-translate-y-1"
          :class="p.featured ? 'shadow-2xl ring-2 ring-rust-core' : ''"
        >
          <!-- Top badge ribbon (Business) -->
          <div v-if="p.featured" class="absolute left-0 right-0 top-0 bg-gradient-to-r from-rust-core via-rust-light to-rust-core py-1 text-center shadow-md">
            <span class="font-label-caps text-[10px] font-bold uppercase tracking-widest text-on-primary-container">Most Popular — Recommended</span>
          </div>

          <div :class="p.featured ? 'pt-3' : ''">
            <div class="flex items-center justify-between">
              <span class="font-label-caps text-label-caps uppercase tracking-wider" :class="p.labelClass">{{ p.label }}</span>
              <span class="rounded px-2 py-0.5 font-code-inline text-[11px]" :class="p.badgeClass">{{ p.badge }}</span>
            </div>
            <h3 class="mt-space-sm font-headline-md text-headline-md text-text-primary">{{ p.name }}</h3>
            <p class="mt-space-xs min-h-[36px] font-body-sm text-body-sm text-text-muted">{{ p.desc }}</p>

            <div class="mt-space-lg pb-space-md">
              <div class="flex items-baseline gap-1">
                <span class="font-display text-display text-text-primary">{{ planPrice(p) }}</span>
                <span v-if="p.period" class="font-body-md text-body-md text-text-muted">{{ p.period }}</span>
              </div>
              <p v-if="planSub(p) ?? p.priceNote" class="mt-1 font-body-sm text-[11px]" :class="planSub(p) ? 'text-amber-spark' : p.priceNoteClass">
                {{ planSub(p) ?? p.priceNote }}
              </p>
            </div>

            <div class="mt-space-md space-y-space-sm font-body-sm text-body-sm">
              <div v-for="(f, i) in p.features" :key="i" class="flex items-start gap-space-xs">
                <span class="shrink-0 text-amber-spark" :class="p.checkClass">✓</span>
                <span class="text-on-surface"><strong v-if="f.strong">{{ f.strong }}</strong>{{ f.rest }}</span>
              </div>
              <div v-for="e in p.excluded" :key="e" class="flex items-start gap-space-xs opacity-50">
                <span class="shrink-0 text-text-muted">—</span>
                <span class="text-text-muted">{{ e }}</span>
              </div>
            </div>
          </div>

          <div class="mt-space-xl">
            <a
              href="#"
              class="inline-flex w-full items-center justify-center rounded px-space-md py-2.5 font-label-md text-label-md font-semibold transition-all"
              :class="p.ctaClass"
            >{{ p.cta }}</a>
          </div>
        </div>
      </div>
    </div>

    <!-- 3. SELF-HOSTED SHOWCASE -->
    <div class="relative mx-auto w-full max-w-[1200px] px-margin py-space-2xl">
      <div class="mb-space-lg">
        <div class="mb-space-xs flex items-center gap-space-sm">
          <span class="font-code-inline text-amber-spark">▣</span>
          <span class="font-label-caps text-label-caps uppercase tracking-wider text-amber-spark">Zero Cloud Lock-in</span>
        </div>
        <h2 class="font-headline-lg text-headline-lg text-text-primary">Self-Hosted Infrastructure</h2>
        <p class="mt-1 max-w-2xl font-body-md text-body-md text-text-muted">Run Corten on your own physical servers, edge nodes, or air-gapped private cloud clusters with 100% feature fidelity.</p>
      </div>

      <div class="grid grid-cols-1 gap-gutter lg:grid-cols-2">
        <!-- Community -->
        <div class="relative flex flex-col justify-between overflow-hidden rounded-xl bg-charcoal-surface p-space-xl shadow-xl">
          <div class="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-rust-core/10 blur-3xl" />
          <div>
            <div class="mb-space-sm flex items-center justify-between">
              <span class="rounded bg-code-surface px-2.5 py-1 font-label-caps text-[11px] uppercase tracking-wider text-amber-spark">Apache 2.0 / MIT Dual License</span>
              <span class="flex items-center gap-1 font-body-sm text-[12px] text-text-muted">
                <span class="h-2 w-2 rounded-full bg-amber-spark" /> 64MB RAM Idle
              </span>
            </div>
            <h3 class="font-headline-md text-headline-md text-text-primary">Community Edition</h3>
            <p class="mt-space-xs font-body-sm text-body-sm text-text-muted">
              100% Free forever. Maintain complete data sovereignty. Contains zero telemetry, zero usage reporting, and runs on anything from a Raspberry Pi 4 to a 128-core bare metal server.
            </p>

            <div class="mt-space-lg rounded-xl bg-code-surface p-space-md shadow-inner">
              <div class="mb-2 flex items-center justify-between pb-2">
                <div class="flex items-center gap-1.5">
                  <span class="h-2.5 w-2.5 rounded-full bg-steel-accent" />
                  <span class="h-2.5 w-2.5 rounded-full bg-steel-accent" />
                  <span class="h-2.5 w-2.5 rounded-full bg-steel-accent" />
                  <span class="ml-2 font-code-inline text-[11px] text-text-muted">bash — quickstart</span>
                </div>
                <button class="flex cursor-pointer items-center gap-1 font-label-caps text-[11px] transition-colors hover:text-amber-spark" :class="snippetCopied ? 'text-amber-spark' : 'text-text-muted'" @click="copySnippet">
                  <span>{{ snippetCopied ? 'COPIED!' : 'COPY' }}</span>
                </button>
              </div>
              <pre class="select-all overflow-x-auto whitespace-pre font-code-inline text-code-inline leading-relaxed text-text-primary"><code><span class="text-rust-light"># Spin up Corten single-node engine</span>
docker run -d \
  -p <span class="text-amber-spark">8080</span>:8080 \
  -v corten_data:/var/lib/corten \
  --name corten-core \
  corten/engine:latest</code></pre>
            </div>

            <ul class="mt-space-lg space-y-space-xs font-body-sm text-body-sm text-on-surface">
              <li class="flex items-center gap-space-xs"><span class="text-amber-spark">✓</span><span>Single static binary &lt; 28MB with embedded RocksDB engine</span></li>
              <li class="flex items-center gap-space-xs"><span class="text-amber-spark">✓</span><span>Built-in JWT auth &amp; Argon2id password hashing</span></li>
              <li class="flex items-center gap-space-xs"><span class="text-amber-spark">✓</span><span>Full WebSocket live streaming channels</span></li>
            </ul>
          </div>
          <div class="mt-space-xl pt-space-md">
            <a href="https://github.com/yannick20/corten-dev" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-space-xs font-label-md text-label-md font-semibold text-amber-spark transition-colors hover:text-rust-light">
              <span>Explore GitHub Repository &amp; Helm Charts</span>
              <span>→</span>
            </a>
          </div>
        </div>

        <!-- Self-Hosted Enterprise -->
        <div class="relative flex flex-col justify-between overflow-hidden rounded-xl bg-charcoal-surface p-space-xl shadow-xl ring-1 ring-steel-accent">
          <div>
            <div class="mb-space-sm flex items-center justify-between">
              <span class="rounded bg-surface-container px-2.5 py-1 font-label-caps text-[11px] uppercase tracking-wider text-amber-spark">Air-Gapped &amp; High-Availability</span>
              <span class="rounded bg-surface-container-high px-2 py-0.5 font-code-inline text-[11px] text-text-muted">Commercial</span>
            </div>
            <h3 class="font-headline-md text-headline-md text-text-primary">Self-Hosted Enterprise</h3>
            <p class="mt-space-xs font-body-sm text-body-sm text-text-muted">
              Built for defense, banking, and global platforms requiring air-gapped sovereign execution, active-active Raft consensus clustering, and regulatory compliance.
            </p>

            <div class="mt-space-lg grid grid-cols-2 gap-space-md">
              <div class="rounded bg-surface-container p-space-md shadow-sm">
                <div class="flex items-center gap-space-xs font-headline-sm text-headline-sm font-semibold text-rust-light">
                  <span class="font-code-inline text-[20px]">◍</span>
                  <span>Raft Engine</span>
                </div>
                <p class="mt-1 font-body-sm text-[12px] text-text-muted">Multi-region active-active clustering with automatic failover.</p>
              </div>
              <div class="rounded bg-surface-container p-space-md shadow-sm">
                <div class="flex items-center gap-space-xs font-headline-sm text-headline-sm font-semibold text-rust-light">
                  <span class="font-code-inline text-[20px]">🛡</span>
                  <span>Air-Gapped</span>
                </div>
                <p class="mt-1 font-body-sm text-[12px] text-text-muted">100% offline license key validation without phone-home.</p>
              </div>
              <div class="rounded bg-surface-container p-space-md shadow-sm">
                <div class="flex items-center gap-space-xs font-headline-sm text-headline-sm font-semibold text-rust-light">
                  <span class="font-code-inline text-[20px]">≣</span>
                  <span>Audit Logs</span>
                </div>
                <p class="mt-1 font-body-sm text-[12px] text-text-muted">Immutable cryptographic SIEM audit export (Splunk/Datadog).</p>
              </div>
              <div class="rounded bg-surface-container p-space-md shadow-sm">
                <div class="flex items-center gap-space-xs font-headline-sm text-headline-sm font-semibold text-rust-light">
                  <span class="font-code-inline text-[20px]">☎</span>
                  <span>24/7 Phone SLA</span>
                </div>
                <p class="mt-1 font-body-sm text-[12px] text-text-muted">Direct tier-3 systems engineer hotline &amp; emergency patches.</p>
              </div>
            </div>

            <ul class="mt-space-lg space-y-space-xs font-body-sm text-body-sm text-on-surface">
              <li class="flex items-center gap-space-xs"><span class="text-rust-light">✓</span><span>Commercial indemnification &amp; custom licensing terms</span></li>
              <li class="flex items-center gap-space-xs"><span class="text-rust-light">✓</span><span>FIPS 140-2 certified cryptographic module support</span></li>
            </ul>
          </div>
          <div class="mt-space-xl pt-space-md">
            <a href="#" class="inline-flex w-full items-center justify-center rounded bg-rust-core px-space-md py-2.5 font-label-md text-label-md font-semibold text-on-primary-container shadow-md transition-all hover:bg-rust-light">
              Inquire About Enterprise License
            </a>
          </div>
        </div>
      </div>
    </div>

    <!-- 4. EGRESS COST ESTIMATOR -->
    <div class="relative mx-auto w-full max-w-[1200px] px-margin py-space-xl">
      <div class="relative overflow-hidden rounded-xl bg-charcoal-surface p-space-xl shadow-xl">
        <div class="flex flex-col justify-between gap-space-lg pb-space-lg lg:flex-row lg:items-center">
          <div>
            <div class="mb-2 inline-flex items-center gap-space-xs rounded bg-rust-deep/40 px-2.5 py-0.5 font-label-caps text-label-caps uppercase text-amber-spark">
              Transparent Math
            </div>
            <h3 class="font-headline-lg text-headline-lg text-text-primary">Egress Cost Comparison</h3>
            <p class="mt-1 max-w-xl font-body-md text-body-md text-text-muted">
              Hyperscalers charge $0.09 - $0.15 per gigabyte of outbound egress. Corten bundles generous bandwidth with zero surprise overage penalties.
            </p>
          </div>
          <div class="flex items-center gap-space-md rounded bg-code-surface p-space-md shadow-inner">
            <div class="text-right">
              <span class="font-label-caps text-label-caps uppercase text-text-muted">Calculated Outbound Traffic</span>
              <div class="font-headline-md text-headline-md text-amber-spark">{{ trafficDisplay }}</div>
            </div>
            <div class="flex h-10 w-10 items-center justify-center rounded bg-charcoal-surface font-code-inline text-amber-spark">◔</div>
          </div>
        </div>

        <div class="mt-space-md">
          <input
            v-model.number="egressGb"
            type="range"
            min="50"
            max="5000"
            step="50"
            class="h-2 w-full cursor-pointer appearance-none rounded-lg bg-surface-container accent-rust-core"
          >
          <div class="mt-2 flex justify-between font-code-inline text-[11px] text-text-muted">
            <span>50 GB</span>
            <span>1,000 GB (1 TB)</span>
            <span>2,500 GB</span>
            <span>5,000 GB (5 TB)</span>
          </div>
        </div>

        <div class="mt-space-xl grid grid-cols-1 gap-space-md md:grid-cols-3">
          <div class="rounded bg-code-surface p-space-md shadow-sm">
            <div class="flex items-center justify-between">
              <span class="font-label-caps text-label-caps uppercase text-text-muted">AWS S3 / CloudFront</span>
              <span class="font-code-inline text-[12px] font-semibold text-error">~$0.09/GB</span>
            </div>
            <div class="mt-space-sm font-headline-md text-headline-md text-text-primary">{{ awsCost }}</div>
            <p class="mt-1 font-body-sm text-[12px] text-text-muted">Egress alone, excluding database compute operations.</p>
          </div>
          <div class="rounded bg-code-surface p-space-md shadow-sm">
            <div class="flex items-center justify-between">
              <span class="font-label-caps text-label-caps uppercase text-text-muted">Firebase Firestore / RTDB</span>
              <span class="font-code-inline text-[12px] font-semibold text-error">~$0.12/GB</span>
            </div>
            <div class="mt-space-sm font-headline-md text-headline-md text-text-primary">{{ firebaseCost }}</div>
            <p class="mt-1 font-body-sm text-[12px] text-text-muted">Plus per-document read/write charge cascades.</p>
          </div>
          <div class="rounded bg-rust-deep/20 p-space-md shadow-md ring-1 ring-rust-core">
            <div class="flex items-center justify-between">
              <span class="font-label-caps text-label-caps font-bold uppercase text-amber-spark">Corten Cloud</span>
              <span class="rounded bg-rust-core px-1.5 py-0.5 font-code-inline text-[11px] font-bold text-on-primary-container">INCLUDED</span>
            </div>
            <div class="mt-space-sm font-headline-md text-headline-md text-amber-spark">$0.00 Overage</div>
            <p class="mt-1 font-body-sm text-[12px] font-medium text-text-primary">Bundled into Pro &amp; Business quotas with no cliffs.</p>
          </div>
        </div>
      </div>
    </div>

    <!-- 5. COMPARISON MATRIX -->
    <div class="relative mx-auto w-full max-w-[1200px] px-margin py-space-2xl">
      <div class="mb-space-lg">
        <span class="font-label-caps text-label-caps uppercase tracking-wider text-amber-spark">Surgical Precision</span>
        <h2 class="mt-space-xs font-headline-lg text-headline-lg text-text-primary">Comprehensive Specification Matrix</h2>
        <p class="mt-1 font-body-md text-body-md text-text-muted">Deep breakdown of low-level parameters across all cloud subscription tiers.</p>
      </div>

      <div class="overflow-x-auto rounded-xl bg-charcoal-surface shadow-2xl">
        <table class="w-full min-w-[760px] border-collapse text-left">
          <thead>
            <tr class="bg-surface-container-lowest font-label-caps text-label-caps uppercase tracking-wider text-text-muted">
              <th class="w-1/3 px-space-lg py-space-md">Feature Capabilities</th>
              <th class="px-space-md py-space-md text-center">Free</th>
              <th class="px-space-md py-space-md text-center">Pro</th>
              <th class="bg-rust-deep/10 px-space-md py-space-md text-center text-amber-spark">Business</th>
              <th class="px-space-md py-space-md text-center">Enterprise</th>
            </tr>
          </thead>
          <tbody class="font-body-sm text-body-sm">
            <template v-for="group in matrixGroups" :key="group.title">
              <tr class="bg-surface-container/60 font-label-caps text-[11px] uppercase tracking-wider text-text-muted">
                <td class="px-space-lg py-2" colspan="5">
                  <span class="flex items-center gap-space-xs text-amber-spark">
                    <span class="font-code-inline text-[16px]">{{ group.icon }}</span>
                    <span>{{ group.title }}</span>
                  </span>
                </td>
              </tr>
              <tr v-for="row in group.rows" :key="row.label" class="transition-colors hover:bg-rust-core/5">
                <td class="px-space-lg py-3 font-medium text-text-primary">{{ row.label }}</td>
                <td class="px-space-md py-3 text-center" :class="row.freeClass || 'text-on-surface'">{{ row.free }}</td>
                <td class="px-space-md py-3 text-center" :class="row.proClass || 'text-on-surface'">{{ row.pro }}</td>
                <td class="bg-rust-deep/5 px-space-md py-3 text-center" :class="[row.bizClass, row.bizBold ? 'font-bold' : '']">{{ row.biz }}</td>
                <td class="px-space-md py-3 text-center" :class="[row.entClass || 'text-on-surface', row.entBold ? 'font-bold' : '']">{{ row.ent }}</td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 6. FAQ -->
    <div class="relative mx-auto w-full max-w-[1000px] px-margin py-space-2xl">
      <div class="mb-space-xl text-center">
        <span class="font-label-caps text-label-caps uppercase tracking-wider text-amber-spark">Unambiguous Answers</span>
        <h2 class="mt-space-xs font-headline-lg text-headline-lg text-text-primary">Frequently Asked Technical Questions</h2>
        <p class="mt-1 font-body-md text-body-md text-text-muted">Everything you need to know about quotas, migrations, architecture, and billing.</p>
      </div>

      <div class="space-y-space-sm">
        <div
          v-for="(f, i) in faqs"
          :key="i"
          class="overflow-hidden rounded-xl bg-charcoal-surface shadow-md transition-all"
        >
          <button
            class="flex w-full cursor-pointer items-center justify-between px-space-lg py-space-md text-left transition-colors hover:text-amber-spark"
            :class="openFaq === i ? 'text-amber-spark' : 'text-text-primary'"
            @click="toggleFaq(i)"
          >
            <span class="font-headline-sm text-headline-sm">{{ f.q }}</span>
            <span class="text-text-muted transition-transform duration-200" :class="openFaq === i ? 'rotate-180' : ''">⌄</span>
          </button>
          <div v-show="openFaq === i" class="px-space-lg pb-space-md font-body-md text-body-md leading-relaxed text-text-muted">
            <!-- eslint-disable-next-line vue/no-v-html — static content from the design -->
            <span v-html="f.a" />
          </div>
        </div>
      </div>
    </div>

    <!-- 7. BOTTOM CTA -->
    <div class="relative mx-auto w-full max-w-[1200px] px-margin pb-space-3xl pt-space-xl">
      <div class="relative flex flex-col items-center justify-between gap-space-xl overflow-hidden rounded-xl bg-gradient-to-br from-charcoal-surface via-surface-container to-rust-deep/20 p-space-2xl shadow-2xl md:flex-row">
        <div class="pointer-events-none absolute -bottom-16 -right-16 h-80 w-80 rounded-full bg-rust-core/15 blur-3xl" />
        <div class="max-w-xl text-center md:text-left">
          <span class="font-label-caps text-label-caps uppercase tracking-wider text-amber-spark">Start In 60 Seconds</span>
          <h2 class="mt-space-xs font-headline-lg text-headline-lg text-text-primary">Ready to forge your next project?</h2>
          <p class="mt-space-sm font-body-md text-body-md text-text-muted">
            Join thousands of developers building scalable, real-time apps without cloud lock-in or fear of bill shock.
          </p>
        </div>
        <div class="flex w-full shrink-0 flex-col items-center gap-space-md sm:flex-row sm:w-auto">
          <a href="#" class="inline-flex w-full items-center justify-center rounded bg-rust-core px-space-lg py-3 font-label-md text-label-md font-semibold tracking-wide text-on-primary-container shadow-[0_0_0_1px_#C0512F,0_4px_16px_-2px_rgba(192,81,47,0.3)] transition-all hover:bg-rust-light hover:shadow-[0_0_0_1px_#F2A65A,0_6px_20px_-2px_rgba(242,166,90,0.4)] sm:w-auto">
            Start Free Today
          </a>
          <NuxtLink to="/docs" class="inline-flex w-full items-center justify-center rounded bg-surface-container-high px-space-lg py-3 font-label-md text-label-md font-medium text-text-primary shadow-sm transition-colors hover:bg-surface-bright sm:w-auto">
            Read Documentation
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>
