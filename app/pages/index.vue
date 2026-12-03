<script setup lang="ts">
const features = [
  {
    icon: '◎',
    title: 'Authentication',
    desc: 'JWT, OAuth (GitHub, Google, Apple), magic links, and passkey multi-factor auth with zero infrastructure overhead.',
    foot: 'RFC 7519 Compliant',
  },
  {
    icon: '⇄',
    title: 'Real-time Database',
    desc: 'Live document synchronization powered by native async channels and sub-millisecond WebSocket fanout.',
    foot: '< 1ms Fanout',
  },
  {
    icon: '🔔',
    title: 'Push Notifications',
    desc: 'Unified cross-platform delivery pipe connecting APNs (HTTP/2), FCM v1, and standards-compliant WebPush.',
    foot: 'Multi-provider Multiplex',
  },
  {
    icon: '▤',
    title: 'Storage',
    desc: 'Blazing-fast file storage with cryptographic pre-signed URLs, chunked resumable uploads, and on-the-fly SIMD WebP transformation.',
    foot: 'S3 Compatible API',
  },
  {
    icon: '💬',
    title: 'Messaging & Presence',
    desc: 'High-throughput chat rooms, low-overhead typing broadcast, heartbeat presence tracking, and ephemeral queues.',
    foot: 'Decentralized Heartbeats',
  },
  {
    icon: '🛡',
    title: 'Encryption',
    desc: 'Per-collection and per-field AES-256-GCM hardware-accelerated encryption at rest with automated key rotation.',
    foot: 'Hardware AES-NI Native',
  },
  {
    icon: '⚡',
    title: 'Edge Functions',
    desc: 'Deploy JavaScript handlers that run inside the server binary itself — sandboxed per invocation with strict timeouts and sealed secrets.',
    foot: 'Boa Sandbox · Cloud',
  },
  {
    icon: '⏱',
    title: 'Cron Jobs & Scheduled Tasks',
    desc: 'Standard UTC cron expressions driving webhooks or Edge Functions, with distributed SKIP LOCKED scheduling, retries, and full run history.',
    foot: 'All Editions · SKIP LOCKED',
  },
]

const steps = [
  { num: '01', title: 'Create project', desc: 'One-click cloud provisioning or immediate local deployment with Corten CLI.', cmd: '$ corten init my-app' },
  { num: '02', title: 'Install @corten/sdk', desc: 'First-class bindings for TypeScript, Rust, Dart, Swift and Python.', cmd: '$ npm install @corten/sdk' },
  { num: '03', title: 'Data syncs in real time', desc: 'State updates synchronize instantaneously with zero server boilerplate or schema overhead.', cmd: 'app.db.onSnapshot(...)' },
]

const todos = [
  { id: '01', text: 'Launch Corten v1', done: true },
  { id: '02', text: 'Migrate from Firebase', done: true },
  { id: '03', text: 'Benchmark real-time sync', done: false, fresh: true },
]

const pricingPlans = [
  {
    label: 'Hobby & Test',
    name: 'Free',
    price: '$0',
    period: '/ forever',
    desc: 'Daily quota resets every night at midnight UTC.',
    descClass: 'text-amber-spark font-medium',
    features: ['100k requests / day', '1 GB NVMe storage', '500 concurrent conns', 'Community Discord'],
    cta: 'Start Free',
    featured: false,
  },
  {
    label: 'Production apps',
    name: 'Pro',
    price: '$25',
    period: '/ month',
    desc: 'For indie hackers and growing customer-facing applications.',
    descClass: '',
    features: ['2M requests / day', '50 GB storage', '10,000 concurrent conns', 'Custom domains', '24h support SLA'],
    cta: 'Deploy Pro',
    featured: false,
  },
  {
    label: 'High Scale',
    name: 'Business',
    price: '$99',
    period: '/ month',
    desc: 'Mission critical real-time apps with dedicated capacity.',
    descClass: '',
    features: ['10M requests / day', '250 GB storage', 'Unlimited connections', 'Dedicated priority queues', '1h urgent SLA'],
    cta: 'Get Business',
    featured: true,
  },
  {
    label: 'Custom Infrastructure',
    name: 'Enterprise',
    price: 'Custom',
    period: '',
    desc: 'Dedicated Kubernetes nodes, compliance isolation, and custom contracts.',
    descClass: '',
    features: ['Dedicated Rust clusters', 'SOC2 Type II & HIPAA', '99.99% uptime guarantee', 'Dedicated Slack engineer'],
    cta: 'Contact Sales',
    featured: false,
  },
]
</script>

<template>
  <div class="flex w-full flex-col text-on-surface">
    <!-- HERO -->
    <section class="relative w-full overflow-hidden bg-charcoal-base py-space-2xl lg:py-space-3xl">
      <div
        class="pointer-events-none absolute inset-0 opacity-20"
        style="background-image: radial-gradient(#4A4A52 1px, transparent 1px), radial-gradient(#C0512F 0.75px, transparent 0.75px); background-size: 32px 32px; background-position: 0 0, 16px 16px;"
      />
      <div class="pointer-events-none absolute -top-32 right-1/4 h-[500px] w-[600px] rounded-full bg-gradient-to-br from-rust-core/15 via-amber-spark/5 to-transparent blur-3xl" />

      <div class="relative z-10 mx-auto max-w-[1200px] px-margin">
        <div class="grid grid-cols-1 items-center gap-gutter lg:grid-cols-12">
          <!-- Left -->
          <div class="flex flex-col items-start lg:col-span-7">
            <div class="mb-space-lg inline-flex items-center gap-space-xs rounded border border-steel-accent bg-charcoal-surface px-space-sm py-1 shadow-sm">
              <span class="h-2 w-2 animate-ping rounded-full bg-amber-spark" />
              <span class="font-label-caps text-label-caps uppercase tracking-wider text-amber-spark">v1.0 Now Available</span>
              <span class="text-steel-accent">•</span>
              <span class="font-label-caps text-label-caps uppercase tracking-wider text-text-muted">100% Rust Engine</span>
              <span class="text-steel-accent">•</span>
              <span class="font-label-caps text-label-caps uppercase tracking-wider text-text-primary">Open-Source</span>
            </div>

            <h1 class="mb-space-md font-display text-display font-extrabold leading-none tracking-tight text-text-primary">
              Your backend, <br>
              <span class="bg-gradient-to-r from-rust-light via-rust-core to-amber-spark bg-clip-text text-transparent">forged in Rust.</span>
            </h1>

            <p class="mb-space-xl max-w-xl font-body-lg text-body-lg text-text-muted">
              Auth, real-time database, push notifications and storage — one SDK, zero servers. Free plan resets every day at midnight.
            </p>

            <div class="mb-space-2xl flex w-full flex-wrap items-center gap-space-md sm:w-auto">
              <a
                href="#pricing"
                class="inline-flex items-center justify-center gap-space-xs rounded bg-rust-core px-space-lg py-3 font-label-md text-label-md font-semibold tracking-wide text-on-primary-container shadow-[0_0_0_1px_#C0512F,0_8px_24px_-4px_rgba(192,81,47,0.4)] transition-all hover:bg-rust-light hover:shadow-[0_0_0_1px_#F2A65A,0_10px_28px_-2px_rgba(242,166,90,0.5)]"
              >
                <span>Start building</span>
                <span>→</span>
              </a>
              <a
                href="#self-hosted"
                class="inline-flex items-center justify-center gap-space-xs rounded border border-steel-accent bg-charcoal-surface/80 px-space-lg py-3 font-label-md text-label-md font-medium tracking-wide text-text-primary transition-colors hover:border-rust-core hover:bg-charcoal-surface"
              >
                <span class="text-text-muted">▌_</span>
                <span>Self-host it</span>
              </a>
            </div>

            <div class="grid w-full max-w-lg grid-cols-3 gap-space-md border-t border-steel-accent/60 pt-space-md">
              <div>
                <div class="flex items-center gap-1 font-headline-sm text-headline-sm font-bold text-text-primary">
                  <span>&lt; 1ms</span>
                  <span class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
                </div>
                <div class="font-label-caps text-label-caps uppercase text-text-muted">Sync latency</div>
              </div>
              <div>
                <div class="font-headline-sm text-headline-sm font-bold text-text-primary">Zero</div>
                <div class="font-label-caps text-label-caps uppercase text-text-muted">Memory leaks</div>
              </div>
              <div>
                <div class="font-headline-sm text-headline-sm font-bold text-text-primary">Apache 2.0</div>
                <div class="font-label-caps text-label-caps uppercase text-text-muted">Permissive / MIT</div>
              </div>
            </div>
          </div>

          <!-- Right: IDE window -->
          <HeroCode class="lg:col-span-5" />
        </div>
      </div>
    </section>

    <!-- FEATURE GRID -->
    <section id="features" class="relative w-full border-t border-steel-accent/60 bg-charcoal-base py-space-3xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="mx-auto mb-space-2xl flex max-w-2xl flex-col items-center text-center">
          <span class="mb-space-xs font-label-caps text-label-caps uppercase tracking-widest text-amber-spark">Engine Specs</span>
          <h2 class="font-headline-lg text-headline-lg font-bold tracking-tight text-text-primary">Everything a modern stack demands, forged in raw memory safety.</h2>
          <p class="mt-space-sm font-body-md text-body-md text-text-muted">Zero garbage collection pauses. Native async I/O. Built for developers who refuse to compromise on latency.</p>
        </div>

        <div class="grid grid-cols-1 gap-gutter md:grid-cols-2 lg:grid-cols-3">
          <div
            v-for="f in features"
            :key="f.title"
            class="group flex flex-col justify-between rounded-lg border border-steel-accent bg-charcoal-surface p-space-lg transition-all duration-200 hover:border-rust-core hover:shadow-[0_0_0_1px_#C0512F,0_8px_24px_-4px_rgba(192,81,47,0.25)]"
          >
            <div>
              <div class="mb-space-md flex h-10 w-10 items-center justify-center rounded border border-steel-accent bg-charcoal-base text-amber-spark transition-colors group-hover:border-rust-core">
                <span class="font-code-inline text-[22px]">{{ f.icon }}</span>
              </div>
              <h3 class="mb-space-xs font-headline-sm text-headline-sm font-semibold text-text-primary transition-colors group-hover:text-rust-light">{{ f.title }}</h3>
              <p class="font-body-md text-body-md text-text-muted">{{ f.desc }}</p>
            </div>
            <div class="mt-space-md flex items-center justify-between border-t border-steel-accent/40 pt-space-sm font-label-caps text-xs text-text-muted">
              <span>{{ f.foot }}</span>
              <span class="text-amber-spark transition-transform group-hover:translate-x-0.5">→</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- HOW IT WORKS -->
    <section class="relative w-full border-t border-steel-accent/60 bg-surface-container-lowest py-space-3xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="mx-auto mb-space-2xl flex max-w-xl flex-col items-center text-center">
          <span class="mb-space-xs font-label-caps text-label-caps uppercase tracking-widest text-rust-light">Simple Integration</span>
          <h2 class="font-headline-lg text-headline-lg font-bold tracking-tight text-text-primary">How it works</h2>
          <p class="mt-space-sm font-body-md text-body-md text-text-muted">Up and running in three commands. Watch events stream instantly across connected browser windows.</p>
        </div>

        <div class="mb-space-2xl grid grid-cols-1 gap-gutter md:grid-cols-3">
          <div v-for="s in steps" :key="s.num" class="relative rounded-lg border border-steel-accent bg-charcoal-surface p-space-lg">
            <div class="absolute -top-3 left-4 rounded bg-rust-core px-2 py-0.5 font-code-inline text-xs font-bold text-on-primary-container">{{ s.num }}</div>
            <h4 class="mt-1 mb-1 font-headline-sm text-headline-sm font-semibold text-text-primary">{{ s.title }}</h4>
            <p class="mb-space-md font-body-sm text-body-sm text-text-muted">{{ s.desc }}</p>
            <div class="rounded border border-steel-accent/50 bg-code-surface p-2 font-code-inline text-[12px] text-amber-spark">{{ s.cmd }}</div>
          </div>
        </div>

        <!-- Twin Browser Live Sync Visual -->
        <div class="rounded-xl border border-steel-accent bg-charcoal-base p-space-md shadow-2xl">
          <div class="flex items-center justify-between border-b border-steel-accent/40 pb-space-sm text-xs text-text-muted">
            <div class="flex items-center gap-space-sm">
              <span class="h-2 w-2 animate-ping rounded-full bg-amber-spark" />
              <span class="font-label-caps text-label-caps font-bold uppercase tracking-wider text-amber-spark">Live Bi-Directional WebSocket Sync</span>
            </div>
            <span class="font-code-inline text-[11px] text-text-muted">Channel: wss://engine.corten.io/v1/sync/todos</span>
          </div>
          <div class="grid grid-cols-1 gap-space-md md:grid-cols-2">
            <div v-for="c in 2" :key="c" class="overflow-hidden rounded-lg border border-steel-accent bg-charcoal-surface">
              <div class="flex items-center justify-between border-b border-steel-accent/60 bg-code-surface px-space-sm py-1.5">
                <div class="flex items-center gap-1.5">
                  <span class="inline-block h-2.5 w-2.5 rounded-full bg-steel-accent" />
                  <span class="inline-block h-2.5 w-2.5 rounded-full bg-steel-accent" />
                  <span class="inline-block h-2.5 w-2.5 rounded-full bg-steel-accent" />
                  <span class="ml-2 font-label-md text-label-md text-xs text-text-muted">Client {{ c }} ({{ c === 1 ? 'Chrome • US-East' : 'Safari • EU-West' }})</span>
                </div>
                <span class="rounded border border-rust-core/30 bg-rust-core/20 px-1.5 py-0.5 font-code-inline text-[10px] text-rust-light">Synced 2ms ago</span>
              </div>
              <div class="space-y-space-xs p-space-md">
                <div class="mb-2 font-label-caps text-xs uppercase text-text-muted">Collection: "todos"</div>
                <div
                  v-for="t in todos"
                  :key="t.id"
                  class="flex items-center justify-between rounded p-2 text-sm"
                  :class="t.fresh
                    ? 'border border-rust-core/80 shadow-[0_0_12px_rgba(192,81,47,0.2)]'
                    : 'border border-steel-accent/40 bg-code-surface'"
                >
                  <div class="flex items-center gap-2">
                    <span v-if="t.done" class="font-code-inline text-[18px] text-amber-spark">☑</span>
                    <span v-else class="inline-block h-3.5 w-3.5 rounded border border-amber-spark" />
                    <span class="font-body-md text-body-md text-text-primary" :class="t.done ? 'line-through opacity-70' : ''">{{ t.text }}</span>
                  </div>
                  <span v-if="t.fresh" class="animate-pulse font-code-inline text-[11px] font-bold text-amber-spark">JUST UPDATED</span>
                  <span v-else class="font-code-inline text-[11px] text-text-muted">id: {{ t.id }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- CODE COMPARISON -->
    <section class="relative w-full border-t border-steel-accent/60 bg-charcoal-base py-space-3xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="mx-auto mb-space-2xl flex max-w-2xl flex-col items-center text-center">
          <span class="mb-space-xs font-label-caps text-label-caps uppercase tracking-widest text-amber-spark">Migration Path</span>
          <h2 class="font-headline-lg text-headline-lg font-bold tracking-tight text-text-primary">Switch in minutes. Run 10x faster.</h2>
          <p class="mt-space-sm font-body-md text-body-md text-text-muted">
            Familiar mental model, zero lock-in, and 1/5th the memory consumption. Corten provides seamless API parity for effortless refactoring.
          </p>
        </div>

        <div class="grid grid-cols-1 gap-gutter lg:grid-cols-2">
          <!-- Firebase -->
          <div class="flex flex-col justify-between overflow-hidden rounded-lg border border-steel-accent bg-code-surface opacity-85 transition-opacity hover:opacity-100">
            <div>
              <div class="flex items-center justify-between border-b border-steel-accent bg-charcoal-surface px-space-md py-2.5">
                <span class="font-headline-sm text-sm font-semibold text-text-muted">Firebase SDK (JS / Modular)</span>
                <span class="rounded bg-charcoal-base px-2 py-0.5 font-label-caps text-[11px] text-text-muted">V9 Modular</span>
              </div>
              <pre class="overflow-x-auto p-space-md font-code-inline text-[13px] leading-relaxed text-on-surface"><code><span class="text-text-muted">// Requires multiple imports &amp; complex config</span>
<span class="font-semibold text-rust-light">import</span> { initializeApp } <span class="font-semibold text-rust-light">from</span> <span class="text-text-muted">'firebase/app'</span>;
<span class="font-semibold text-rust-light">import</span> {
  getFirestore, collection, addDoc, onSnapshot
} <span class="font-semibold text-rust-light">from</span> <span class="text-text-muted">'firebase/firestore'</span>;

<span class="font-semibold text-rust-light">const</span> app = <span class="text-text-primary">initializeApp</span>(firebaseConfig);
<span class="font-semibold text-rust-light">const</span> db = <span class="text-text-primary">getFirestore</span>(app);

<span class="text-text-muted">// Verbose nested calls</span>
<span class="font-semibold text-rust-light">await</span> <span class="text-text-primary">addDoc</span>(<span class="text-text-primary">collection</span>(db, <span class="text-text-muted">'tasks'</span>), {
  title: <span class="text-text-muted">'Deploy'</span>,
  done: <span class="text-rust-light">false</span>
});

<span class="text-text-primary">onSnapshot</span>(<span class="text-text-primary">collection</span>(db, <span class="text-text-muted">'tasks'</span>), (snap) => {
  snap.<span class="text-text-primary">forEach</span>(doc => <span class="text-text-primary">console</span>.log(doc.<span class="text-text-primary">data</span>()));
});</code></pre>
            </div>
            <div class="flex justify-between border-t border-steel-accent bg-charcoal-base px-space-md py-2 font-body-sm text-xs text-text-muted">
              <span>High payload (~72KB gzipped)</span>
              <span class="font-medium text-error">Proprietary Lock-in</span>
            </div>
          </div>

          <!-- Corten -->
          <div class="flex flex-col justify-between overflow-hidden rounded-lg border-2 border-rust-core bg-code-surface shadow-[0_0_24px_rgba(192,81,47,0.2)]">
            <div>
              <div class="flex items-center justify-between border-b border-steel-accent bg-charcoal-surface px-space-md py-2.5">
                <span class="font-headline-sm text-sm font-semibold text-text-primary">Corten SDK</span>
                <span class="rounded border border-rust-core bg-rust-core/30 px-2 py-0.5 font-label-caps text-[11px] font-semibold text-amber-spark">NATIVE RUST BACKEND</span>
              </div>
              <pre class="overflow-x-auto p-space-md font-code-inline text-[13px] leading-relaxed text-on-surface"><code><span class="text-text-muted">// Clean, unified, single import</span>
<span class="font-semibold text-rust-light">import</span> { corten } <span class="font-semibold text-rust-light">from</span> <span class="text-amber-spark">'@corten/sdk'</span>;

<span class="font-semibold text-rust-light">const</span> app = corten.<span class="text-text-primary">init</span>({ projectId: <span class="text-amber-spark">'corten_prod'</span> });

<span class="text-text-muted">// Fluent chainable collection API</span>
<span class="font-semibold text-rust-light">await</span> app.db.<span class="text-text-primary">collection</span>(<span class="text-amber-spark">'tasks'</span>).<span class="text-text-primary">add</span>({
  title: <span class="text-amber-spark">'Deploy'</span>,
  done: <span class="text-rust-light">false</span>
});

<span class="text-text-muted">// Sub-millisecond reactive subscriptions</span>
app.db.<span class="text-text-primary">collection</span>(<span class="text-amber-spark">'tasks'</span>).<span class="text-text-primary">onSnapshot</span>((snap) => {
  <span class="text-text-primary">render</span>(snap.docs);
});</code></pre>
            </div>
            <div class="flex justify-between border-t border-steel-accent bg-charcoal-base px-space-md py-2 font-body-sm text-xs text-text-primary">
              <span class="font-medium text-amber-spark">Ultra-lean footprint (&lt; 8KB)</span>
              <span class="font-medium text-amber-spark">Open Source &amp; Self-Hostable</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- PRICING OVERVIEW -->
    <section id="pricing" class="relative w-full border-t border-steel-accent/60 bg-surface-container-lowest py-space-3xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="mx-auto mb-space-2xl flex max-w-xl flex-col items-center text-center">
          <span class="mb-space-xs font-label-caps text-label-caps uppercase tracking-widest text-amber-spark">Simple &amp; Predictable</span>
          <h2 class="font-headline-lg text-headline-lg font-bold tracking-tight text-text-primary">Fair pricing, forged for builders</h2>
          <p class="mt-space-sm font-body-md text-body-md text-text-muted">Zero hidden egress spikes. The free tier automatically resets every single midnight UTC.</p>
        </div>

        <div class="mb-space-xl grid grid-cols-1 gap-gutter md:grid-cols-2 lg:grid-cols-4">
          <div
            v-for="p in pricingPlans"
            :key="p.name"
            class="flex flex-col justify-between rounded-lg border bg-charcoal-surface p-space-lg"
            :class="p.featured
              ? 'relative border-2 border-rust-core shadow-[0_0_24px_rgba(192,81,47,0.3)]'
              : 'border-steel-accent'"
          >
            <span v-if="p.featured" class="absolute -top-3 right-4 rounded bg-rust-core px-2 py-0.5 font-label-caps text-[10px] font-bold uppercase tracking-wider text-on-primary-container">
              Most Popular
            </span>
            <div>
              <div class="mb-1 font-label-caps text-label-caps uppercase" :class="p.featured ? 'text-rust-light' : 'text-text-muted'">{{ p.label }}</div>
              <h3 class="font-headline-md text-headline-md font-bold text-text-primary">{{ p.name }}</h3>
              <div class="mt-space-sm mb-space-md flex items-baseline">
                <span class="text-3xl font-extrabold text-text-primary">{{ p.price }}</span>
                <span v-if="p.period" class="ml-1 text-xs text-text-muted">{{ p.period }}</span>
              </div>
              <p class="mb-space-md font-body-sm text-body-sm" :class="p.descClass || 'text-text-muted'">{{ p.desc }}</p>
              <ul class="mb-space-lg space-y-space-xs font-body-sm text-body-sm text-text-muted">
                <li v-for="f in p.features" :key="f" class="flex items-center gap-2">
                  <span class="font-code-inline text-amber-spark">✓</span>{{ f }}
                </li>
              </ul>
            </div>
            <NuxtLink
              to="/pricing"
              class="w-full rounded py-2 text-center font-label-md text-label-md transition-colors"
              :class="p.featured
                ? 'bg-rust-core font-semibold text-on-primary-container shadow-md hover:bg-rust-light'
                : 'border border-steel-accent bg-charcoal-base text-text-primary hover:border-rust-core'"
            >{{ p.cta }}</NuxtLink>
          </div>
        </div>

        <!-- Self-hosted full-width card -->
        <div id="self-hosted" class="relative w-full overflow-hidden rounded-xl border border-steel-accent bg-charcoal-base p-space-xl">
          <div class="pointer-events-none absolute -bottom-20 -right-20 h-80 w-80 rounded-full bg-rust-core/10 blur-3xl" />
          <div class="grid grid-cols-1 items-center gap-gutter lg:grid-cols-12">
            <div class="lg:col-span-7">
              <div class="mb-space-sm flex items-center gap-space-sm">
                <span class="rounded border border-steel-accent bg-charcoal-surface px-2 py-0.5 font-label-caps text-label-caps uppercase text-amber-spark">100% Free Forever</span>
                <span class="font-headline-sm text-sm text-text-muted">Apache 2.0 / MIT Licensed</span>
              </div>
              <h3 class="mb-space-xs font-headline-lg text-headline-lg font-bold text-text-primary">Self-Hosted Community Edition</h3>
              <p class="mb-space-md max-w-xl font-body-md text-body-md text-text-muted">
                Complete data sovereignty on your own metal or cloud instance. Deploy the entire Corten stack with a single Docker command — zero telemetry, zero call-homes.
              </p>
              <div class="flex flex-wrap items-center gap-space-md">
                <div class="flex items-center gap-2 font-body-sm text-xs text-text-muted">
                  <span class="font-code-inline text-amber-spark">▧</span>
                  <span>Requires only 64MB RAM</span>
                </div>
                <div class="flex items-center gap-2 font-body-sm text-xs text-text-muted">
                  <span class="font-code-inline text-amber-spark">◫</span>
                  <span>Embedded RocksDB or Postgres</span>
                </div>
              </div>
            </div>
            <div class="lg:col-span-5">
              <div class="rounded-lg border border-steel-accent bg-code-surface p-space-md">
                <div class="mb-2 flex items-center justify-between border-b border-steel-accent/50 pb-2 text-xs text-text-muted">
                  <span class="font-label-caps">terminal • quickstart</span>
                  <span class="font-code-inline text-[11px] text-amber-spark">docker-compose</span>
                </div>
                <div class="space-y-1 font-code-inline text-code-inline text-on-surface">
                  <div class="text-text-muted"># Spin up Corten locally</div>
                  <div class="text-amber-spark">$ docker compose up -d corten</div>
                  <div class="pt-1 text-[12px] text-text-muted">[+] Running 2/2</div>
                  <div class="text-[12px] text-on-surface-variant">  ✔ Network corten_default Created</div>
                  <div class="text-[12px] text-rust-light">  ✔ Container corten-engine-1 Started (0.2s)</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- OPEN-SOURCE CALLOUT -->
    <section class="relative w-full border-t border-steel-accent/60 bg-charcoal-base py-space-3xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="grid grid-cols-1 items-center gap-gutter lg:grid-cols-12">
          <div class="lg:col-span-6">
            <span class="mb-space-xs inline-block font-label-caps text-label-caps uppercase tracking-widest text-amber-spark">Transparent Infrastructure</span>
            <h2 class="mb-space-md font-headline-lg text-headline-lg font-bold tracking-tight text-text-primary">
              Built by engineers, inspectable down to every syscall.
            </h2>
            <p class="mb-space-lg font-body-md text-body-md text-text-muted">
              No proprietary black boxes. Corten's core engine is 100% written in Rust for deterministic latency, zero garbage collection thrashing, and unyielding crash-free reliability.
            </p>
            <div class="mb-space-lg flex flex-wrap items-center gap-space-sm">
              <a href="https://github.com/yannick20/corten-dev" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 rounded border border-steel-accent bg-charcoal-surface px-space-md py-1.5 transition-colors hover:border-rust-core">
                <span class="font-code-inline text-amber-spark">★</span>
                <span class="font-code-inline text-xs font-semibold text-text-primary">14.2k GitHub Stars</span>
              </a>
              <div class="inline-flex items-center gap-2 rounded border border-steel-accent bg-charcoal-surface px-space-md py-1.5 text-text-muted">
                <span class="font-code-inline">✓</span>
                <span class="font-code-inline text-xs">Apache 2.0 / MIT</span>
              </div>
              <div class="inline-flex items-center gap-2 rounded border border-steel-accent bg-charcoal-surface px-space-md py-1.5 text-text-muted">
                <span class="font-code-inline">◍</span>
                <span class="font-code-inline text-xs">180+ Contributors</span>
              </div>
            </div>
          </div>

          <div class="lg:col-span-6">
            <div class="overflow-hidden rounded-xl border border-steel-accent bg-code-surface shadow-2xl">
              <div class="flex items-center justify-between border-b border-steel-accent/60 bg-charcoal-surface px-space-md py-2">
                <div class="flex items-center gap-2">
                  <span class="h-3 w-3 rounded-full bg-[#E05252]/80" />
                  <span class="h-3 w-3 rounded-full bg-[#E5C07B]/80" />
                  <span class="h-3 w-3 rounded-full bg-[#98C379]/80" />
                  <span class="ml-2 font-code-inline text-xs text-text-muted">bash — 80x24</span>
                </div>
                <span class="font-code-inline text-[11px] text-text-muted">corten-cli v1.0.4</span>
              </div>
              <div class="select-all p-space-lg font-code-inline text-[13px] leading-relaxed">
                <div class="text-text-muted"># 1. Install CLI binary directly</div>
                <div class="mt-1 text-text-primary">$ curl -sSL https://corten.dev/install.sh | sh</div>
                <div class="text-xs text-text-muted">&gt; Installed corten 1.0.4 to /usr/local/bin/corten</div>
                <div class="mt-4 text-text-muted"># 2. Boot instantaneous local sandbox</div>
                <div class="mt-1 text-text-primary">$ corten dev --port 8080</div>
                <div class="mt-2 text-rust-light">[✓] Rust engine loaded in 8ms.</div>
                <div class="text-amber-spark">[✓] Real-time engine listening on ws://localhost:8080</div>
                <div class="text-text-muted">[✓] Embedded Web UI mounted at http://localhost:8080/studio</div>
                <div class="mt-2 flex items-center gap-2 text-on-surface">
                  <span class="h-2 w-2 animate-ping rounded-full bg-amber-spark" />
                  <span>Ready for incoming connections.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- CTA BANNER -->
    <section class="relative w-full overflow-hidden border-t border-steel-accent/60 bg-surface-container-lowest py-space-3xl">
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-r from-rust-core/10 via-amber-spark/5 to-transparent" />
      <div class="relative z-10 mx-auto flex max-w-[1200px] flex-col items-center px-margin text-center">
        <span class="mb-space-md flex h-12 w-12 items-center justify-center rounded-lg border border-rust-core/40 bg-rust-core/20 text-amber-spark shadow-lg">
          <span class="font-code-inline text-[28px]">▤</span>
        </span>
        <h2 class="mb-space-xs max-w-xl font-headline-lg text-headline-lg font-bold tracking-tight text-text-primary">
          Ready to forge your next project?
        </h2>
        <p class="mb-space-xl max-w-lg font-body-lg text-body-lg text-text-muted">
          Join thousands of developers building scalable, real-time apps without the cloud lock-in. Free daily sandbox resets at midnight.
        </p>
        <div class="flex flex-wrap items-center justify-center gap-space-md">
          <a href="#" class="inline-flex items-center justify-center rounded bg-rust-core px-space-xl py-3 font-label-md text-label-md font-semibold tracking-wide text-on-primary-container shadow-[0_0_0_1px_#C0512F,0_8px_24px_-4px_rgba(192,81,47,0.4)] transition-all hover:bg-rust-light hover:shadow-[0_0_0_1px_#F2A65A,0_10px_28px_-2px_rgba(242,166,90,0.5)]">
            Start Free Today
          </a>
          <NuxtLink to="/docs" class="inline-flex items-center justify-center rounded border border-steel-accent bg-charcoal-surface px-space-lg py-3 font-label-md text-label-md font-medium text-text-primary transition-colors hover:bg-charcoal-surface/80">
            Read Documentation
          </NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>
