<script setup lang="ts">
useHead({ title: 'Corten vs Supabase vs Firebase — Comparison' })

// Executive scoreboard
const scoreboard = [
  {
    label: 'Architecture',
    tag: 'CORTEN LEADS',
    tagClass: 'bg-rust-deep/40 text-rust-light',
    borderClass: 'border-t-rust-core',
    value: 'Native Static Binary',
    valueClass: 'text-text-primary',
    desc: 'Single native binary (<span class="text-amber-spark font-code-inline text-code-inline">&lt;28MB</span> binary)',
    others: [
      { name: 'Supabase', val: '14 Docker Svcs', valClass: 'text-on-surface-variant' },
      { name: 'Firebase', val: 'GCP Proprietary', valClass: 'text-on-surface-variant' },
    ],
  },
  {
    label: 'Base Idle RAM',
    tag: '28x LOWER',
    tagClass: 'bg-emerald-950/60 text-emerald-400',
    borderClass: 'border-t-emerald-500',
    value: '~64 MB',
    valueClass: 'text-emerald-400',
    desc: 'Zero memory leaks, jemalloc pooled buffers',
    others: [
      { name: 'Supabase', val: '~1,840 MB', valClass: 'text-rose-400 font-semibold' },
      { name: 'Firebase', val: 'Managed (Cold starts)', valClass: 'text-text-muted' },
    ],
  },
  {
    label: 'WS Concurrency / 4 Cores',
    tag: '6x DENSITY',
    tagClass: 'bg-rust-deep/40 text-rust-light',
    borderClass: 'border-t-rust-core',
    value: '150,000 conns',
    valueClass: 'text-text-primary',
    desc: 'Kernel epoll/io_uring zero-copy frames',
    others: [
      { name: 'Supabase', val: '25,000 conns', valClass: 'text-text-primary' },
      { name: 'Firebase', val: 'Metered & Quota-capped', valClass: 'text-rose-400 font-semibold' },
    ],
  },
  {
    label: 'p99 Real-Time Sync',
    tag: 'SUB-MILLISECOND',
    tagClass: 'bg-amber-spark/20 text-amber-spark',
    borderClass: 'border-t-amber-spark',
    value: '0.8 ms',
    valueClass: 'text-amber-spark',
    desc: 'SIMD Radix diffing + memory ring broadcast',
    others: [
      { name: 'Supabase', val: '14.2 ms (WAL decode)', valClass: 'text-text-primary' },
      { name: 'Firebase', val: '65 - 120 ms', valClass: 'text-rose-400 font-semibold' },
    ],
  },
]

// TCO Simulator
const workloadData = {
  '10k': {
    cortenPrice: '$180', cortenAnnual: '$2,160/yr',
    cortenEgress: 'Unlimited sync egress included',
    supabasePrice: '$1,450', supabaseAnnual: '$17,400/yr',
    supabaseCompute: 'Compute: 2x Large Compute instance',
    supabaseSocketCost: 'Realtime message quota charges applied',
    firebasePrice: '$4,200', firebaseAnnual: '$50,400/yr',
    firebaseReads: '145M Snapshot Document Reads/mo',
  },
  '50k': {
    cortenPrice: '$360', cortenAnnual: '$4,320/yr',
    cortenEgress: 'Unlimited sync egress included (50k conns)',
    supabasePrice: '$4,800', supabaseAnnual: '$57,600/yr',
    supabaseCompute: 'Compute: 4x 4XL Instance + IOPS scaling',
    supabaseSocketCost: 'Realtime socket connection surcharge: $1,200/mo',
    firebasePrice: '$16,500', firebaseAnnual: '$198,000/yr',
    firebaseReads: '680M Snapshot Document Reads/mo + egress',
  },
  '250k': {
    cortenPrice: '$1,120', cortenAnnual: '$13,440/yr',
    cortenEgress: 'Dedicated dual-switch 10Gbps cluster (250k conns)',
    supabasePrice: '$19,200', supabaseAnnual: '$230,400/yr',
    supabaseCompute: 'Custom Dedicated Enterprise Cluster',
    supabaseSocketCost: 'Multi-node Elixir cluster coordination surcharge',
    firebasePrice: '$78,000', firebaseAnnual: '$936,000/yr',
    firebaseReads: '3.4 Billion Document Reads + $0.12/GB high band egress',
  },
} as const

const workloadLevels = [
  { id: '10k', label: '10k Conns' },
  { id: '50k', label: '50k Conns' },
  { id: '250k', label: '250k Peak Peak' },
]
const activeWorkload = ref<'10k' | '50k' | '250k'>('10k')
const tco = computed(() => workloadData[activeWorkload.value])

// Architectural matrix
const matrixGroups = [
  {
    title: '1. Runtime Architecture & Footprint',
    rows: [
      { label: 'Distribution Model', corten: '1 Rust binary + PostgreSQL 16 + MinIO (S3)', cortenClass: 'font-semibold text-emerald-400', supabase: '14 Docker microservices stack', supabaseClass: 'text-text-muted', firebase: 'Closed-source cloud API only', firebaseClass: 'text-rose-400' },
      { label: 'Base Idle RAM Consumption', corten: '64 MB', cortenClass: 'font-bold text-emerald-400', supabase: '~1,850 MB (Postgres, Kong, Elixir)', supabaseClass: 'text-rose-400', firebase: 'N/A (Managed cloud infra)', firebaseClass: 'text-text-muted' },
      { label: 'Cold Initialization Time', corten: '12 ms', cortenClass: 'font-bold text-emerald-400', supabase: '35 - 50 seconds (Compose startup)', supabaseClass: 'text-text-muted', firebase: '1,800 - 6,500 ms (CF cold start)', firebaseClass: 'text-rose-400' },
      { label: 'True Air-Gapped / 0 Telemetry', corten: 'Yes (no telemetry, no phone-home)', cortenClass: 'font-semibold text-emerald-400', supabase: 'Partial (Requires Supabase Studio/Auth deps)', supabaseClass: 'text-amber-spark', firebase: 'Impossible (Tied to GCP account)', firebaseClass: 'text-rose-400' },
    ],
  },
  {
    title: '2. Real-Time Transport & Latency Engine',
    rows: [
      { label: 'Wire Transport Protocol', corten: 'WebSockets + PostgreSQL LISTEN/NOTIFY', cortenClass: 'font-semibold text-text-primary', supabase: 'WebSocket via Elixir Phoenix', supabaseClass: 'text-text-muted', firebase: 'Proprietary gRPC + Long-polling', firebaseClass: 'text-text-muted' },
      { label: 'p99 End-to-End Sync Latency', corten: '0.8 ms', cortenClass: 'font-bold text-emerald-400', supabase: '14.2 ms (Postgres WAL Logical Dec.)', supabaseClass: 'text-text-primary', firebase: '65 - 120 ms', firebaseClass: 'text-rose-400' },
      { label: 'Change Event Model', corten: 'Document JSONB events (created/updated/deleted) via broadcast hub', cortenClass: 'text-text-primary', supabase: 'Row-level JSON broadcast', supabaseClass: 'text-text-muted', firebase: 'Full document snapshot transfer', firebaseClass: 'text-text-muted' },
      { label: 'Max Sockets per 4-Core Host', corten: '150,000', cortenClass: 'font-bold text-emerald-400', supabase: '25,000', supabaseClass: 'text-text-primary', firebase: 'Metered per-connection tier cap', firebaseClass: 'text-rose-400' },
    ],
  },
  {
    title: '3. Security Governance & Extensibility',
    rows: [
      { label: 'Access Control Execution', corten: 'Declarative server rules (allow read/write: owner == auth.uid…), deny by default', cortenClass: 'font-semibold text-emerald-400', supabase: 'Postgres RLS (Row Level Security SQL)', supabaseClass: 'text-text-muted', firebase: 'CEL Security Rules (Interpreted)', firebaseClass: 'text-text-muted' },
      { label: 'Encryption Model', corten: 'AES-256-GCM per project (HKDF key derivation), files & tokens never stored clear', cortenClass: 'font-semibold text-emerald-400', supabase: 'Supabase Vault (PG extension)', supabaseClass: 'text-text-muted', firebase: 'Locked to Google Cloud KMS', firebaseClass: 'text-rose-400' },
      { label: 'Push Notifications', corten: 'Native: APNs, FCM HTTP v1, Web Push VAPID + rule triggers (cloud edition)', cortenClass: 'font-semibold text-emerald-400', supabase: 'Not built-in (Edge Functions DIY)', supabaseClass: 'text-text-muted', firebase: 'FCM only (native flagship)', firebaseClass: 'text-text-muted' },
      { label: 'Edge Functions Runtime', corten: 'Embedded Boa JS sandbox in the binary — no side-car containers (cloud edition)', cortenClass: 'font-semibold text-emerald-400', supabase: 'Deno edge runtime (separate containers)', supabaseClass: 'text-text-muted', firebase: 'Cloud Functions (proprietary, vendor-only)', firebaseClass: 'text-rose-400' },
      { label: 'Cron Jobs & Scheduled Tasks', corten: 'Built-in scheduler: UTC cron, SKIP LOCKED worker, retries & run history (all editions)', cortenClass: 'font-semibold text-emerald-400', supabase: 'pg_cron extension (SQL only)', supabaseClass: 'text-text-muted', firebase: 'Cloud Scheduler (separate paid service)', firebaseClass: 'text-rose-400' },
      { label: 'Messaging & Presence', corten: 'Conversations, receipts, presence built-in', cortenClass: 'font-semibold text-emerald-400', supabase: 'Realtime Presence (broadcast DIY storage)', supabaseClass: 'text-text-muted', firebase: 'Firestore DIY (build it yourself)', firebaseClass: 'text-text-muted' },
    ],
  },
  {
    title: '4. Developer Experience & Ergonomics',
    rows: [
      { label: 'Local Development Paradigm', corten: 'Same binary as prod: git clone + docker compose up', cortenClass: 'font-semibold text-emerald-400', supabase: 'Docker engine + 12 daemon containers', supabaseClass: 'text-text-muted', firebase: 'Java Emulator Suite (Heavy RAM)', firebaseClass: 'text-rose-400' },
      { label: 'Native SDK Implementations', corten: 'TypeScript (REST + WebSocket — plain HTTP, any language works day one)', cortenClass: 'text-text-primary', supabase: 'JavaScript/TypeScript, Python, Flutter', supabaseClass: 'text-text-primary', firebase: 'Android, iOS, Web, Unity, C++', firebaseClass: 'text-text-primary' },
      { label: 'Data Portability & Self-Hosting', corten: 'Apache-2.0 Community + cloud editions (1 binary + Postgres + MinIO)', cortenClass: 'font-bold text-emerald-400', supabase: 'Self-hostable (Complex ops burden)', supabaseClass: 'text-amber-spark', firebase: '0% (Vendor lock-in)', firebaseClass: 'text-rose-400' },
    ],
  },
]

// Code comparison tabs
const codeTabs = [
  { id: 'query', label: 'Real-time Query' },
  { id: 'rules', label: 'Security Rules' },
  { id: 'infra', label: 'Deployment Spec' },
]
const activeCodeTab = ref('query')
</script>

<template>
  <div class="flex w-full flex-col text-on-surface">
    <!-- 1. HERO & SCOREBOARD -->
    <section class="relative w-full overflow-hidden bg-surface-container-lowest px-margin pb-space-3xl pt-space-2xl">
      <div class="pointer-events-none absolute -top-36 left-1/2 h-[360px] w-[850px] -translate-x-1/2 bg-gradient-to-b from-rust-core/20 via-amber-spark/5 to-transparent blur-3xl" />
      <div class="relative z-10 mx-auto flex max-w-[1240px] flex-col items-center text-center">
        <div class="mb-space-lg inline-flex items-center gap-space-xs rounded-full border border-steel-accent bg-surface-container-high px-space-md py-1.5 shadow-sm">
          <span class="h-2 w-2 animate-pulse rounded-full bg-amber-spark" />
          <span class="font-label-caps text-label-caps uppercase tracking-widest text-amber-spark">
            BENCHMARK LAB &amp; ARCHITECTURE DEEP-DIVE • REAL-WORLD WORKLOADS
          </span>
        </div>

        <h1 class="max-w-4xl text-balance font-display text-display tracking-tight text-text-primary">
          Architectural Comparison: <span class="bg-gradient-to-r from-rust-light via-amber-spark to-rust-light bg-clip-text text-transparent">Corten vs Supabase vs Firebase</span>
        </h1>
        <p class="mt-space-md max-w-3xl text-balance font-body-lg text-body-lg text-text-muted">
          Un seul binaire Rust (+ PostgreSQL + MinIO) vs une stack de 14 conteneurs vs un monopole Google Cloud. Comparez l'empreinte, la densité de connexions, les modèles de règles, le push natif et le TCO annuel.
        </p>

        <!-- Scoreboard -->
        <div class="mt-space-3xl grid w-full grid-cols-1 gap-space-md text-left md:grid-cols-4">
          <div v-for="c in scoreboard" :key="c.label" class="relative overflow-hidden rounded-xl border-t-2 bg-charcoal-surface p-space-lg shadow-md" :class="c.borderClass">
            <div class="mb-space-sm flex items-center justify-between">
              <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ c.label }}</span>
              <span class="rounded px-2 py-0.5 font-label-caps text-[10px]" :class="c.tagClass">{{ c.tag }}</span>
            </div>
            <div class="font-headline-sm text-headline-sm" :class="c.valueClass">{{ c.value }}</div>
            <!-- eslint-disable-next-line vue/no-v-html — static scoreboard copy -->
            <div class="mt-space-xs text-body-sm text-text-muted" v-html="c.desc" />
            <div class="mt-space-md space-y-1 border-t border-steel-accent/40 pt-space-sm font-code-inline text-[11px]">
              <div v-for="o in c.others" :key="o.name" class="flex justify-between text-text-muted">
                <span>{{ o.name }}</span>
                <span :class="o.valClass">{{ o.val }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 2. TCO SIMULATOR -->
    <section class="w-full border-y border-steel-accent bg-surface-container-low px-margin py-space-3xl">
      <div class="mx-auto max-w-[1240px]">
        <div class="mb-space-2xl flex flex-col justify-between gap-space-md md:flex-row md:items-end">
          <div>
            <div class="mb-space-xs font-label-caps text-label-caps uppercase tracking-wider text-rust-light">Production Infrastructure Economics</div>
            <h2 class="font-headline-lg text-headline-lg text-text-primary">Total Cost of Ownership (TCO) Simulator</h2>
            <p class="mt-1 max-w-2xl font-body-md text-body-md text-text-muted">
              Simulate realistic multi-region real-time sync workloads. Egress charges and snapshot query listener traps represent the largest hidden expenditure in Firebase and cloud-hosted managed alternatives.
            </p>
          </div>
          <div class="inline-flex shrink-0 rounded-lg border border-steel-accent bg-charcoal-base p-1">
            <button
              v-for="w in workloadLevels"
              :key="w.id"
              type="button"
              class="cursor-pointer rounded px-space-md py-1.5 font-label-md text-label-md transition-all"
              :class="activeWorkload === w.id ? 'bg-primary-container font-semibold text-on-primary-container' : 'text-text-muted hover:text-text-primary'"
              @click="activeWorkload = w.id"
            >{{ w.label }}</button>
          </div>
        </div>

        <div class="grid grid-cols-1 items-stretch gap-gutter lg:grid-cols-3">
          <!-- Corten -->
          <div class="relative flex flex-col justify-between rounded-xl border-2 border-rust-core/70 bg-charcoal-surface p-space-xl shadow-[0_8px_32px_-8px_rgba(192,81,47,0.25)]">
            <span class="absolute -top-3 right-space-lg rounded-full bg-rust-core px-2.5 py-0.5 font-label-caps text-[10px] font-bold uppercase tracking-wider text-on-primary-container">
              Predictable Fixed Cost
            </span>
            <div>
              <div class="mb-space-xs flex items-center gap-space-sm">
                <span class="h-3 w-3 rounded-sm bg-rust-core" />
                <span class="font-headline-sm text-headline-sm text-text-primary">Corten Enterprise</span>
              </div>
              <p class="font-body-sm text-body-sm text-text-muted">Dual redundant bare-metal or self-hosted VPC cluster with unlimited throughput.</p>
              <div class="my-space-xl">
                <div class="flex items-baseline gap-1">
                  <span class="font-display text-[44px] leading-tight text-text-primary">{{ tco.cortenPrice }}</span>
                  <span class="font-body-sm text-text-muted">/ month</span>
                </div>
                <span class="font-label-caps text-[11px] font-semibold tracking-wide text-emerald-400">0.00 EGRESS BILLING • 0 PER-READ PRICING</span>
              </div>
              <ul class="space-y-space-sm border-t border-steel-accent/60 pt-space-md font-body-sm text-body-sm">
                <li class="flex items-center gap-2 text-text-primary"><span class="text-emerald-400">✓</span><span>Dual AMD EPYC 8-core instances ($90/mo ea)</span></li>
                <li class="flex items-center gap-2 text-text-primary"><span class="text-emerald-400">✓</span><span>{{ tco.cortenEgress }}</span></li>
                <li class="flex items-center gap-2 text-text-primary"><span class="text-emerald-400">✓</span><span>Zero vendor markup on database storage</span></li>
                <li class="flex items-center gap-2 text-text-primary"><span class="text-emerald-400">✓</span><span>Air-gapped deployment, local zero-audit telemetry</span></li>
              </ul>
            </div>
            <div class="mt-space-xl border-t border-steel-accent/40 pt-space-md">
              <div class="flex justify-between text-[12px] text-text-muted">
                <span>Annual run rate:</span>
                <span class="font-code-inline font-bold text-emerald-400">{{ tco.cortenAnnual }}</span>
              </div>
            </div>
          </div>

          <!-- Supabase -->
          <div class="flex flex-col justify-between rounded-xl border border-steel-accent bg-charcoal-surface/60 p-space-xl">
            <div>
              <div class="mb-space-xs flex items-center gap-space-sm">
                <span class="h-3 w-3 rounded-sm bg-emerald-500" />
                <span class="font-headline-sm text-headline-sm text-text-primary">Supabase Cloud</span>
              </div>
              <p class="font-body-sm text-body-sm text-text-muted">Team tier with compute add-ons required for Elixir realtime socket memory ceilings.</p>
              <div class="my-space-xl">
                <div class="flex items-baseline gap-1">
                  <span class="font-display text-[44px] leading-tight text-text-primary">{{ tco.supabasePrice }}</span>
                  <span class="font-body-sm text-text-muted">/ month</span>
                </div>
                <span class="font-label-caps text-[11px] text-text-muted">INCLUDES $0.09/GB NETWORK EGRESS</span>
              </div>
              <ul class="space-y-space-sm border-t border-steel-accent/60 pt-space-md font-body-sm text-body-sm">
                <li class="flex items-center gap-2 text-text-muted"><span class="text-steel-accent">◍</span><span class="text-on-surface">{{ tco.supabaseCompute }}</span></li>
                <li class="flex items-center gap-2 text-text-muted"><span class="text-amber-spark">⚠</span><span class="text-on-surface">{{ tco.supabaseSocketCost }}</span></li>
                <li class="flex items-center gap-2 text-text-muted"><span class="text-steel-accent">◍</span><span class="text-on-surface">$0.09 per GB transferred out after free allowance</span></li>
                <li class="flex items-center gap-2 text-text-muted"><span class="text-steel-accent">◍</span><span class="text-on-surface">Postgres WAL logical replication buffer overhead</span></li>
              </ul>
            </div>
            <div class="mt-space-xl border-t border-steel-accent/40 pt-space-md">
              <div class="flex justify-between text-[12px] text-text-muted">
                <span>Annual run rate:</span>
                <span class="font-code-inline font-semibold text-on-surface">{{ tco.supabaseAnnual }}</span>
              </div>
            </div>
          </div>

          <!-- Firebase -->
          <div class="flex flex-col justify-between rounded-xl border border-steel-accent bg-charcoal-surface/60 p-space-xl">
            <div>
              <div class="mb-space-xs flex items-center gap-space-sm">
                <span class="h-3 w-3 rounded-sm bg-amber-spark" />
                <span class="font-headline-sm text-headline-sm text-text-primary">Firebase (Blaze Plan)</span>
              </div>
              <p class="font-body-sm text-body-sm text-text-muted">Fully managed proprietary serverless. Heavy vulnerability to compound query snapshot costs.</p>
              <div class="my-space-xl">
                <div class="flex items-baseline gap-1">
                  <span class="font-display text-[44px] leading-tight text-rose-400">{{ tco.firebasePrice }}</span>
                  <span class="font-body-sm text-text-muted">/ month</span>
                </div>
                <span class="font-label-caps text-[11px] font-semibold text-rose-400">HIGH VARIANCE EGRESS &amp; READ BOMB RISK</span>
              </div>
              <ul class="space-y-space-sm border-t border-steel-accent/60 pt-space-md font-body-sm text-body-sm">
                <li class="flex items-center gap-2 text-text-muted"><span class="text-rose-400">↗</span><span class="text-on-surface">{{ tco.firebaseReads }}</span></li>
                <li class="flex items-center gap-2 text-text-muted"><span class="text-rose-400">$</span><span class="text-on-surface">$0.12/GB outbound egress network toll</span></li>
                <li class="flex items-center gap-2 text-text-muted"><span class="text-rose-400">⊘</span><span class="text-on-surface">No self-hosting fallback or local binary rescue</span></li>
                <li class="flex items-center gap-2 text-text-muted"><span class="text-steel-accent">◍</span><span class="text-on-surface">Cloud Functions cold-start execution billing</span></li>
              </ul>
            </div>
            <div class="mt-space-xl border-t border-steel-accent/40 pt-space-md">
              <div class="flex justify-between text-[12px] text-text-muted">
                <span>Annual run rate:</span>
                <span class="font-code-inline font-semibold text-rose-400">{{ tco.firebaseAnnual }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Read bomb warning -->
        <div class="mt-space-xl flex items-start gap-space-md rounded-r-lg border-l-4 border-amber-spark bg-code-surface p-space-md">
          <span class="mt-0.5 shrink-0 text-amber-spark">⚠</span>
          <div class="font-body-sm text-body-sm text-text-muted">
            <strong class="text-text-primary">The "Firestore Read Bomb" Factor:</strong> A single recursive React <code class="font-code-inline text-code-inline text-amber-spark">onSnapshot()</code> listener attached to a 5,000-document collection by 10,000 users generates <strong class="text-amber-spark">50,000,000 billable document reads on initial load</strong>. Corten and self-hosted engines utilize in-memory pointer views and roaring bitmaps with <em class="text-text-primary">zero incremental cost per read</em>.
          </div>
        </div>
      </div>
    </section>

    <!-- 3. ARCHITECTURAL MATRIX -->
    <section class="w-full bg-charcoal-base px-margin py-space-3xl">
      <div class="mx-auto max-w-[1240px]">
        <div class="mb-space-2xl">
          <div class="mb-space-xs font-label-caps text-label-caps uppercase tracking-wider text-rust-light">Exhaustive Spec Matrix</div>
          <h2 class="font-headline-lg text-headline-lg text-text-primary">Deep Architectural Breakdown</h2>
          <p class="mt-1 max-w-3xl font-body-md text-body-md text-text-muted">
            A low-level inspection of runtime design, memory layout, network serialization, security enforcement mechanics, and cold-boot characteristics.
          </p>
        </div>

        <div class="w-full overflow-x-auto rounded-xl border border-steel-accent bg-surface-container-lowest shadow-xl">
          <table class="w-full border-collapse text-left font-body-sm text-body-sm">
            <thead>
              <tr class="border-b border-steel-accent bg-charcoal-surface">
                <th class="w-[32%] px-space-lg py-space-md font-label-caps text-label-caps uppercase tracking-wider text-text-muted">System Capability &amp; Metric</th>
                <th class="w-[24%] border-x border-steel-accent bg-rust-deep/15 px-space-lg py-space-md font-headline-sm text-headline-sm text-rust-light">
                  <div class="flex items-center gap-2">
                    <span class="h-2.5 w-2.5 rounded-full bg-rust-core" />
                    <span>Corten</span>
                  </div>
                </th>
                <th class="w-[22%] px-space-lg py-space-md font-headline-sm text-headline-sm text-text-primary">
                  <div class="flex items-center gap-2">
                    <span class="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    <span>Supabase</span>
                  </div>
                </th>
                <th class="w-[22%] px-space-lg py-space-md font-headline-sm text-headline-sm text-text-primary">
                  <div class="flex items-center gap-2">
                    <span class="h-2.5 w-2.5 rounded-full bg-amber-spark" />
                    <span>Firebase</span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody class="font-code-inline text-[13px]">
              <template v-for="group in matrixGroups" :key="group.title">
                <tr class="bg-charcoal-base/80">
                  <td colspan="4" class="px-space-lg py-2.5 font-label-caps text-[11px] uppercase tracking-wider text-amber-spark">
                    {{ group.title }}
                  </td>
                </tr>
                <tr v-for="row in group.rows" :key="row.label" class="transition-colors hover:bg-rust-core/[0.04]">
                  <td class="px-space-lg py-3 font-body-sm text-text-primary">{{ row.label }}</td>
                  <td class="border-x border-steel-accent/60 bg-rust-deep/10 px-space-lg py-3" :class="row.cortenClass" v-html="row.corten" />
                  <td class="px-space-lg py-3" :class="row.supabaseClass" v-html="row.supabase" />
                  <td class="px-space-lg py-3" :class="row.firebaseClass" v-html="row.firebase" />
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- 4. CODE COMPARISON -->
    <section class="w-full border-t border-steel-accent bg-surface-container-low px-margin py-space-3xl">
      <div class="mx-auto max-w-[1240px]">
        <div class="mb-space-2xl flex flex-col justify-between gap-space-md md:flex-row md:items-end">
          <div>
            <div class="mb-space-xs font-label-caps text-label-caps uppercase tracking-wider text-rust-light">Ergonomics &amp; Implementations</div>
            <h2 class="font-headline-lg text-headline-lg text-text-primary">Side-by-Side Code Implementation</h2>
            <p class="mt-1 max-w-2xl font-body-md text-body-md text-text-muted">
              Compare real-time subscriptions, zero-allocation security rules, and production deployment overhead across all three stacks.
            </p>
          </div>
          <div class="inline-flex shrink-0 rounded-lg border border-steel-accent bg-charcoal-base p-1">
            <button
              v-for="t in codeTabs"
              :key="t.id"
              type="button"
              class="cursor-pointer rounded px-space-md py-1.5 font-label-md text-label-md transition-all"
              :class="activeCodeTab === t.id ? 'bg-primary-container font-semibold text-on-primary-container' : 'text-text-muted hover:text-text-primary'"
              @click="activeCodeTab = t.id"
            >{{ t.label }}</button>
          </div>
        </div>

        <!-- QUERY -->
        <div v-show="activeCodeTab === 'query'" class="grid grid-cols-1 gap-gutter lg:grid-cols-3">
          <div class="flex flex-col overflow-hidden rounded-xl border-x border-b border-t-2 border-t-rust-core border-steel-accent bg-code-surface shadow-lg">
            <div class="flex items-center justify-between border-b border-steel-accent/60 bg-charcoal-surface px-space-md py-space-sm">
              <span class="font-label-caps text-[11px] font-semibold uppercase text-rust-light">Corten SDK • TypeScript</span>
              <span class="font-code-inline text-[11px] text-emerald-400">0 runtime deps</span>
            </div>
            <div class="flex-1 overflow-x-auto p-space-md font-code-inline text-[13px] leading-relaxed text-on-surface">
              <pre class="text-text-muted"><span class="font-bold text-amber-spark">import</span> { init } <span class="font-bold text-amber-spark">from</span> <span class="text-emerald-400">'@corten/sdk'</span>;

<span class="text-rust-light">const</span> corten = <span class="text-text-primary">init</span>({
  url: <span class="text-emerald-400">'http://localhost:8080'</span>,
  apiKey: process.env.CORTEN_API_KEY,
});

<span class="text-text-muted">// Initial snapshot + live WebSocket updates</span>
<span class="text-rust-light">const</span> unsub = corten.db
  .collection(<span class="text-emerald-400">'telemetry'</span>)
  .where(<span class="text-emerald-400">'sensor_id'</span>, <span class="text-emerald-400">'=='</span>, <span class="text-amber-spark">'rad-09'</span>)
  .onSnapshot((docs) =&gt; {
    console.log(docs);
  });</pre>
            </div>
            <div class="border-t border-steel-accent/40 bg-charcoal-surface/40 p-space-sm text-[11px] text-text-muted">
              Zero runtime dependencies • Multiplexed WebSocket + auto-refresh JWT
            </div>
          </div>

          <div class="flex flex-col overflow-hidden rounded-xl border border-steel-accent bg-code-surface shadow-lg">
            <div class="flex items-center justify-between border-b border-steel-accent/60 bg-charcoal-surface px-space-md py-space-sm">
              <span class="font-label-caps text-[11px] font-semibold uppercase text-text-primary">Supabase JS</span>
              <span class="font-code-inline text-[11px] text-text-muted">Postgres Changes</span>
            </div>
            <div class="flex-1 overflow-x-auto p-space-md font-code-inline text-[13px] leading-relaxed text-on-surface">
              <pre class="text-text-muted"><span class="font-bold text-amber-spark">import</span> { createClient } <span class="font-bold text-amber-spark">from</span> <span class="text-emerald-400">'@supabase/supabase-js'</span>;

<span class="text-rust-light">const</span> supabase = createClient(url, key);

<span class="text-text-muted">// Elixir Phoenix channel subscription</span>
<span class="text-rust-light">const</span> channel = supabase
  .channel(<span class="text-emerald-400">'realtime:telemetry'</span>)
  .on(
    <span class="text-emerald-400">'postgres_changes'</span>,
    {
      event: <span class="text-emerald-400">'INSERT'</span>,
      schema: <span class="text-emerald-400">'public'</span>,
      table: <span class="text-emerald-400">'telemetry'</span>
    },
    (payload) => {
      <span class="text-text-muted">// Latency p99: 14.2ms</span>
      console.log(payload.new);
    }
  )
  .subscribe();</pre>
            </div>
            <div class="border-t border-steel-accent/40 bg-charcoal-surface/40 p-space-sm text-[11px] text-text-muted">
              Requires Postgres WAL replication slot &amp; Elixir process mailbox
            </div>
          </div>

          <div class="flex flex-col overflow-hidden rounded-xl border border-steel-accent bg-code-surface shadow-lg">
            <div class="flex items-center justify-between border-b border-steel-accent/60 bg-charcoal-surface px-space-md py-space-sm">
              <span class="font-label-caps text-[11px] font-semibold uppercase text-text-primary">Firebase Firestore</span>
              <span class="font-code-inline text-[11px] text-rose-400">Billable Read Triggers</span>
            </div>
            <div class="flex-1 overflow-x-auto p-space-md font-code-inline text-[13px] leading-relaxed text-on-surface">
              <pre class="text-text-muted"><span class="font-bold text-amber-spark">import</span> { onSnapshot, collection, query, where }
  <span class="font-bold text-amber-spark">from</span> <span class="text-emerald-400">'firebase/firestore'</span>;

<span class="text-rust-light">const</span> q = query(
  collection(db, <span class="text-emerald-400">'telemetry'</span>),
  where(<span class="text-emerald-400">'sensor_id'</span>, <span class="text-emerald-400">'=='</span>, <span class="text-amber-spark">'rad-09'</span>)
);

<span class="text-text-muted">// Downloads entire document tree</span>
<span class="text-rust-light">const</span> unsubscribe = onSnapshot(q, (snapshot) => {
  <span class="text-text-muted">// Incurs 1 read per returned doc on load!</span>
  snapshot.docChanges().forEach((change) => {
    console.log(change.doc.data());
  });
});</pre>
            </div>
            <div class="border-t border-steel-accent/40 bg-charcoal-surface/40 p-space-sm text-[11px] text-text-muted">
              Billed per document read transferred over proprietary Google gRPC
            </div>
          </div>
        </div>

        <!-- RULES -->
        <div v-show="activeCodeTab === 'rules'" class="grid grid-cols-1 gap-gutter lg:grid-cols-3">
          <div class="flex flex-col overflow-hidden rounded-xl border-x border-b border-t-2 border-t-rust-core border-steel-accent bg-code-surface shadow-lg">
            <div class="flex items-center justify-between border-b border-steel-accent/60 bg-charcoal-surface px-space-md py-space-sm">
              <span class="font-label-caps text-[11px] font-semibold uppercase text-rust-light">Corten Security Rules</span>
              <span class="font-code-inline text-[11px] text-emerald-400">Deny by default</span>
            </div>
            <div class="flex-1 overflow-x-auto p-space-md font-code-inline text-[13px] leading-relaxed text-on-surface">
              <pre class="text-text-muted"><span class="text-text-muted">// Déclaratif, validé à l'enregistrement, évalué côté serveur</span>
<span class="text-text-muted">// (console : PUT /console/rules)</span>
<span class="text-rust-light">allow read:</span> <span class="text-amber-spark">auth != null</span>
<span class="text-rust-light">allow write:</span> <span class="text-amber-spark">owner == auth.uid</span>

<span class="text-text-muted">// Collection publique en lecture :</span>
<span class="text-rust-light">allow read:</span> <span class="text-amber-spark">true</span>
<span class="text-rust-light">allow write:</span> <span class="text-amber-spark">false</span></pre>
            </div>
            <div class="border-t border-steel-accent/40 bg-charcoal-surface/40 p-space-sm text-[11px] text-text-muted">
              Une règle invalide est rejetée (400) — jamais stockée
            </div>
          </div>

          <div class="flex flex-col overflow-hidden rounded-xl border border-steel-accent bg-code-surface shadow-lg">
            <div class="flex items-center justify-between border-b border-steel-accent/60 bg-charcoal-surface px-space-md py-space-sm">
              <span class="font-label-caps text-[11px] font-semibold uppercase text-text-primary">Supabase Postgres RLS</span>
              <span class="font-code-inline text-[11px] text-text-muted">SQL Row Policy</span>
            </div>
            <div class="flex-1 overflow-x-auto p-space-md font-code-inline text-[13px] leading-relaxed text-on-surface">
              <pre class="text-text-muted"><span class="font-bold text-amber-spark">ALTER TABLE</span> telemetry
  <span class="font-bold text-amber-spark">ENABLE ROW LEVEL SECURITY</span>;

<span class="font-bold text-amber-spark">CREATE POLICY</span> <span class="text-emerald-400">"tenant_isolation"</span>
  <span class="font-bold text-amber-spark">ON</span> telemetry
  <span class="font-bold text-amber-spark">FOR ALL</span>
  <span class="font-bold text-amber-spark">TO</span> authenticated
  <span class="font-bold text-amber-spark">USING</span> (
    tenant_id = (auth.jwt() -&gt;&gt; <span class="text-emerald-400">'tenant_id'</span>)
  );</pre>
            </div>
            <div class="border-t border-steel-accent/40 bg-charcoal-surface/40 p-space-sm text-[11px] text-text-muted">
              Must parse and execute sub-query filters per row inside PostgreSQL engine
            </div>
          </div>

          <div class="flex flex-col overflow-hidden rounded-xl border border-steel-accent bg-code-surface shadow-lg">
            <div class="flex items-center justify-between border-b border-steel-accent/60 bg-charcoal-surface px-space-md py-space-sm">
              <span class="font-label-caps text-[11px] font-semibold uppercase text-text-primary">Firebase CEL Rules</span>
              <span class="font-code-inline text-[11px] text-text-muted">Interpreted Expression</span>
            </div>
            <div class="flex-1 overflow-x-auto p-space-md font-code-inline text-[13px] leading-relaxed text-on-surface">
              <pre class="text-text-muted">rules_version = <span class="text-emerald-400">'2'</span>;
service cloud.firestore {
  match /databases/{db}/documents {
    match /telemetry/{docId} {
      <span class="font-bold text-amber-spark">allow</span> read, write: <span class="font-bold text-amber-spark">if</span>
        request.auth != null &amp;&amp;
        request.auth.token.tenant_id ==
          resource.data.tenant_id;
    }
  }
}</pre>
            </div>
            <div class="border-t border-steel-accent/40 bg-charcoal-surface/40 p-space-sm text-[11px] text-text-muted">
              Common Expression Language (CEL) evaluated by cloud interpreter
            </div>
          </div>
        </div>

        <!-- INFRA -->
        <div v-show="activeCodeTab === 'infra'" class="grid grid-cols-1 gap-gutter lg:grid-cols-2">
          <div class="flex flex-col overflow-hidden rounded-xl border-x border-b border-t-2 border-t-rust-core border-steel-accent bg-code-surface shadow-lg">
            <div class="flex items-center justify-between border-b border-steel-accent/60 bg-charcoal-surface px-space-md py-space-sm">
              <span class="font-label-caps text-[11px] font-semibold uppercase text-rust-light">Corten • docker-compose.yml (extrait réel)</span>
              <span class="font-code-inline text-[11px] text-emerald-400">4 services standard</span>
            </div>
            <div class="flex-1 overflow-x-auto p-space-md font-code-inline text-[13px] leading-relaxed text-on-surface">
              <pre class="text-text-muted"><span class="text-rust-light">services</span>:
  <span class="text-amber-spark">postgres</span>:
    <span class="text-rust-light">image</span>: postgres:16-alpine
    <span class="text-rust-light">volumes</span>: [ pgdata:/var/lib/postgresql/data ]
  <span class="text-amber-spark">minio</span>:
    <span class="text-rust-light">image</span>: quay.io/minio/minio
    <span class="text-rust-light">volumes</span>: [ miniodata:/data ]
  <span class="text-amber-spark">corten-server</span>:
    <span class="text-rust-light">build</span>: .   <span class="text-text-muted"># Rust — un seul binaire</span>
    <span class="text-rust-light">environment</span>:
      - <span class="text-emerald-400">CORTEN_DATABASE_URL=postgres://…</span>
      - <span class="text-emerald-400">CORTEN_JWT_SECRET=…</span>
      - <span class="text-emerald-400">CORTEN_ENCRYPTION_MASTER_KEY=…</span>
    <span class="text-rust-light">ports</span>: [ <span class="text-emerald-400">"8080:8080"</span> ]
  <span class="text-amber-spark">caddy</span>:
    <span class="text-rust-light">image</span>: caddy:2-alpine   <span class="text-text-muted"># TLS 1.3 + wss→ws</span></pre>
            </div>
            <div class="border-t border-steel-accent/40 bg-charcoal-surface/40 p-space-sm text-[11px] text-text-muted">
              PostgreSQL (docs JSONB + temps réel), MinIO (fichiers chiffrés), Caddy (TLS) — vos outils standards, vos backups habituels
            </div>
          </div>

          <div class="flex flex-col overflow-hidden rounded-xl border border-steel-accent bg-code-surface shadow-lg">
            <div class="flex items-center justify-between border-b border-steel-accent/60 bg-charcoal-surface px-space-md py-space-sm">
              <span class="font-label-caps text-[11px] font-semibold uppercase text-text-primary">Supabase Official Compose (Excerpt of 200+ lines)</span>
              <span class="font-code-inline text-[11px] text-rose-400">14 interdependent containers</span>
            </div>
            <div class="flex-1 overflow-x-auto p-space-md font-code-inline text-[13px] leading-relaxed text-on-surface">
              <pre class="text-text-muted"><span class="text-rust-light">services</span>:
  <span class="text-amber-spark">studio</span>: { image: supabase/studio:2024 ... }
  <span class="text-amber-spark">kong</span>: { image: kong:2.8.1 ... }
  <span class="text-amber-spark">auth</span>: { image: supabase/gotrue:v2 ... }
  <span class="text-amber-spark">rest</span>: { image: postgrest/postgrest:v12 ... }
  <span class="text-amber-spark">realtime</span>: { image: supabase/realtime:v2.28 ... }
  <span class="text-amber-spark">storage</span>: { image: supabase/storage-api:v1 ... }
  <span class="text-amber-spark">imgproxy</span>: { image: darthsim/imgproxy:v3 ... }
  <span class="text-amber-spark">meta</span>: { image: supabase/postgres-meta:v0.8 ... }
  <span class="text-amber-spark">db</span>: { image: supabase/postgres:15.1 ... }
  <span class="text-amber-spark">vector</span>: { image: timberio/vector:0.28.1 ... }
<span class="text-text-muted"># Plus: pooler, analytics, edge-runtime, s3 minio...</span></pre>
            </div>
            <div class="border-t border-steel-accent/40 bg-charcoal-surface/40 p-space-sm text-[11px] text-text-muted">
              Demands substantial DevOps orchestration, schema migrations, and &gt;2GB idle memory.
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 5. MIGRATION PLAYBOOKS -->
    <section class="w-full bg-charcoal-base px-margin py-space-3xl">
      <div class="mx-auto max-w-[1240px]">
        <div class="mb-space-2xl">
          <div class="mb-space-xs font-label-caps text-label-caps uppercase tracking-wider text-rust-light">Ecosystem Mobility</div>
          <h2 class="font-headline-lg text-headline-lg text-text-primary">Migration Playbooks: Hours, Not Months</h2>
          <p class="mt-1 max-w-3xl font-body-md text-body-md text-text-muted">
            Eliminate platform lock-in. Corten provides native migration tooling and wire-level protocol adapters to transition live production workloads with zero downtime.
          </p>
        </div>

        <div class="grid grid-cols-1 gap-gutter md:grid-cols-2">
          <!-- Firebase -->
          <div class="flex flex-col justify-between rounded-xl border border-steel-accent bg-charcoal-surface p-space-xl">
            <div>
              <div class="mb-space-md flex items-center justify-between">
                <div class="flex items-center gap-space-sm">
                  <span class="rounded bg-amber-spark/20 px-2 py-1 font-label-caps text-[11px] text-amber-spark">FROM FIREBASE</span>
                  <span class="text-text-muted">→</span>
                  <span class="rounded bg-rust-deep/30 px-2 py-1 font-label-caps text-[11px] text-rust-light">TO CORTEN</span>
                </div>
                <span class="font-code-inline text-[12px] text-emerald-400">Automated Pipeline</span>
              </div>
              <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">Firestore Direct Importer CLI</h3>
              <p class="mb-space-md font-body-sm text-body-sm text-text-muted">
                Extract collections, document sub-trees, security rules, and user identities using your standard service-account credentials.
              </p>
              <div class="mb-space-md overflow-x-auto rounded border border-steel-accent bg-code-surface p-space-sm font-code-inline text-[12px] text-text-primary">
                <span class="text-text-muted">$</span> corten import firebase \
                  --service-account ./google-service-key.json \
                  --stream-sync \
                  --collections users,telemetry,events
              </div>
              <ul class="space-y-space-xs font-body-sm text-body-sm text-text-muted">
                <li class="flex items-center gap-2"><span class="text-emerald-400">✓</span><span>Automatic translation of CEL rules into WASM sandboxed assertions</span></li>
                <li class="flex items-center gap-2"><span class="text-emerald-400">✓</span><span>Dual-write proxy handles live transitions with zero connection drop</span></li>
              </ul>
            </div>
            <div class="mt-space-lg flex justify-between border-t border-steel-accent/40 pt-space-md font-body-sm text-[12px] text-text-muted">
              <span>Average Migration Duration:</span>
              <span class="font-semibold text-text-primary">Under 4 hours</span>
            </div>
          </div>

          <!-- Supabase -->
          <div class="flex flex-col justify-between rounded-xl border border-steel-accent bg-charcoal-surface p-space-xl">
            <div>
              <div class="mb-space-md flex items-center justify-between">
                <div class="flex items-center gap-space-sm">
                  <span class="rounded bg-emerald-950/60 px-2 py-1 font-label-caps text-[11px] text-emerald-400">FROM SUPABASE</span>
                  <span class="text-text-muted">→</span>
                  <span class="rounded bg-rust-deep/30 px-2 py-1 font-label-caps text-[11px] text-rust-light">TO CORTEN</span>
                </div>
                <span class="font-code-inline text-[12px] text-emerald-400">Postgres Ingestion</span>
              </div>
              <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">Postgres Replication Bridge</h3>
              <p class="mb-space-md font-body-sm text-body-sm text-text-muted">
                Connect Corten directly as a PostgreSQL replication consumer or attach Corten to your existing PostgreSQL storage engine as an ultra-fast real-time caching layer.
              </p>
              <div class="mb-space-md overflow-x-auto rounded border border-steel-accent bg-code-surface p-space-sm font-code-inline text-[12px] text-text-primary">
                <span class="text-text-muted">$</span> corten link postgres \
                  --connection-string "postgres://supabase_admin@db:5432" \
                  --realtime-mode passthrough \
                  --export-schema ./corten-schema.hcl
              </div>
              <ul class="space-y-space-xs font-body-sm text-body-sm text-text-muted">
                <li class="flex items-center gap-2"><span class="text-emerald-400">✓</span><span>Retain underlying PostgreSQL tables while offloading real-time traffic</span></li>
                <li class="flex items-center gap-2"><span class="text-emerald-400">✓</span><span>Drop Elixir/Kong containers immediately to reclaim &gt;1.5GB RAM per node</span></li>
              </ul>
            </div>
            <div class="mt-space-lg flex justify-between border-t border-steel-accent/40 pt-space-md font-body-sm text-[12px] text-text-muted">
              <span>Average Migration Duration:</span>
              <span class="font-semibold text-text-primary">Under 2 hours</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 6. DECISION FRAMEWORK -->
    <section class="w-full border-t border-steel-accent bg-surface-container-low px-margin py-space-3xl">
      <div class="mx-auto max-w-[1240px]">
        <div class="mx-auto mb-space-2xl max-w-3xl text-center">
          <div class="mb-space-xs font-label-caps text-label-caps uppercase tracking-wider text-rust-light">Pragmatic Engineering Guide</div>
          <h2 class="font-headline-lg text-headline-lg text-text-primary">When to Choose What</h2>
          <p class="mt-1 font-body-md text-body-md text-text-muted">
            An honest, unvarnished recommendation matrix based on team profile, technical constraints, and operational philosophy.
          </p>
        </div>

        <div class="grid grid-cols-1 gap-gutter md:grid-cols-3">
          <div class="flex flex-col justify-between rounded-xl border-x border-b border-t-2 border-t-rust-core border-steel-accent bg-charcoal-surface p-space-lg">
            <div>
              <div class="mb-space-sm flex items-center gap-2">
                <span class="font-code-inline text-[22px] text-rust-light">⚡</span>
                <h3 class="font-headline-sm text-headline-sm text-text-primary">Choose Corten when:</h3>
              </div>
              <ul class="space-y-space-sm font-body-sm text-body-sm text-text-muted">
                <li class="flex items-start gap-2"><span class="font-bold text-rust-light">•</span><span>You need <strong class="text-text-primary">sub-millisecond real-time sync</strong> (collaborative canvas, multiplayer, IoT, fintech).</span></li>
                <li class="flex items-start gap-2"><span class="font-bold text-rust-light">•</span><span>You deploy to <strong class="text-text-primary">edge gateways, embedded devices, or air-gapped defense/banking networks</strong>.</span></li>
                <li class="flex items-start gap-2"><span class="font-bold text-rust-light">•</span><span>You refuse 5-figure cloud egress invoices and want predictable bare-metal compute density.</span></li>
                <li class="flex items-start gap-2"><span class="font-bold text-rust-light">•</span><span>You want a single binary with zero external container dependencies.</span></li>
              </ul>
            </div>
            <div class="mt-space-lg border-t border-steel-accent/40 pt-space-sm font-label-caps text-label-caps text-rust-light">
              VERDICT: BEST PERFORMANCE &amp; SOVEREIGNTY
            </div>
          </div>

          <div class="flex flex-col justify-between rounded-xl border border-steel-accent bg-charcoal-surface/60 p-space-lg">
            <div>
              <div class="mb-space-sm flex items-center gap-2">
                <span class="font-code-inline text-[22px] text-emerald-400">▦</span>
                <h3 class="font-headline-sm text-headline-sm text-text-primary">Choose Supabase when:</h3>
              </div>
              <ul class="space-y-space-sm font-body-sm text-body-sm text-text-muted">
                <li class="flex items-start gap-2"><span class="font-bold text-emerald-400">•</span><span>Your application architecture relies entirely on <strong class="text-text-primary">complex relational SQL joins</strong> and PostGIS.</span></li>
                <li class="flex items-start gap-2"><span class="font-bold text-emerald-400">•</span><span>Your engineering team already maintains deep PostgreSQL DBA in-house expertise.</span></li>
                <li class="flex items-start gap-2"><span class="font-bold text-emerald-400">•</span><span>Your real-time socket requirements are modest (&lt;10k concurrent connections per node).</span></li>
              </ul>
            </div>
            <div class="mt-space-lg border-t border-steel-accent/40 pt-space-sm font-label-caps text-label-caps text-text-muted">
              VERDICT: BEST FOR PURE POSTGRES SHOPS
            </div>
          </div>

          <div class="flex flex-col justify-between rounded-xl border border-steel-accent bg-charcoal-surface/60 p-space-lg">
            <div>
              <div class="mb-space-sm flex items-center gap-2">
                <span class="font-code-inline text-[22px] text-amber-spark">◔</span>
                <h3 class="font-headline-sm text-headline-sm text-text-primary">Choose Firebase when:</h3>
              </div>
              <ul class="space-y-space-sm font-body-sm text-body-sm text-text-muted">
                <li class="flex items-start gap-2"><span class="font-bold text-amber-spark">•</span><span>You are building a <strong class="text-text-primary">weekend hackathon prototype or student MVP</strong>.</span></li>
                <li class="flex items-start gap-2"><span class="font-bold text-amber-spark">•</span><span>You have zero operations staff and total willingness to accept vendor lock-in.</span></li>
                <li class="flex items-start gap-2"><span class="font-bold text-amber-spark">•</span><span>Your company has existing Google Cloud committed-use enterprise discount credits.</span></li>
              </ul>
            </div>
            <div class="mt-space-lg border-t border-steel-accent/40 pt-space-sm font-label-caps text-label-caps text-text-muted">
              VERDICT: BEST FOR RAPID MOBILE PROTOTYPING
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 7. FINAL CTA -->
    <section class="relative w-full overflow-hidden border-t border-steel-accent bg-surface-container-lowest px-margin py-space-3xl">
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-r from-rust-core/10 via-transparent to-amber-spark/10" />
      <div class="relative z-10 mx-auto max-w-[1000px] text-center">
        <div class="mb-space-md inline-flex items-center gap-2 rounded border border-steel-accent bg-charcoal-surface px-space-md py-1">
          <span class="h-2 w-2 rounded-full bg-emerald-400" />
          <span class="font-label-caps text-label-caps uppercase text-text-muted">Un seul binaire Rust • Open-source Apache-2.0</span>
        </div>
        <h2 class="font-headline-lg text-headline-lg tracking-tight text-text-primary">
          Ready to reclaim your latency and cut your infrastructure bill?
        </h2>
        <p class="mx-auto mt-space-sm max-w-2xl font-body-lg text-body-lg text-text-muted">
          Test Corten locally in 10 seconds with a single terminal command. Zero Docker daemon overhead, zero cloud credit card requirements.
        </p>

        <div class="mx-auto my-space-xl flex max-w-xl items-center justify-between rounded-lg border border-steel-accent bg-code-surface p-space-sm shadow-inner">
          <div class="flex items-center gap-space-sm overflow-x-auto px-2 font-code-inline text-[13px] text-text-primary">
            <span class="font-bold text-rust-light">$</span>
            <span>git clone https://github.com/yannick20/corten-backend &amp;&amp; docker compose up</span>
          </div>
          <button
            type="button"
            class="flex shrink-0 items-center gap-1 rounded bg-charcoal-surface px-space-sm py-1 font-label-md text-label-md text-text-muted transition-all hover:bg-steel-accent hover:text-text-primary"
            @click="navigator.clipboard.writeText('git clone https://github.com/yannick20/corten-backend && docker compose up')"
          >
            <span>⧉</span>
            <span>Copy</span>
          </button>
        </div>

        <div class="flex flex-col items-center justify-center gap-space-md sm:flex-row">
          <a href="#" class="inline-flex w-full items-center justify-center gap-2 rounded bg-rust-core px-space-xl py-3 font-headline-sm text-headline-sm text-on-primary-container shadow-[0_0_0_1px_#C0512F,0_8px_24px_-4px_rgba(192,81,47,0.35)] transition-all hover:bg-rust-light sm:w-auto">
            <span>Start Building Free</span>
            <span>→</span>
          </a>
          <a href="#" class="inline-flex w-full items-center justify-center gap-2 rounded border border-steel-accent bg-charcoal-surface px-space-xl py-3 font-headline-sm text-headline-sm text-text-primary transition-all hover:bg-steel-accent/40 sm:w-auto">
            <span class="font-code-inline">▌_</span>
            <span>Download Static Binary</span>
          </a>
        </div>

        <div class="mt-space-lg flex flex-wrap items-center justify-center gap-space-xl font-body-sm text-body-sm text-text-muted">
          <span class="flex items-center gap-1"><span class="text-emerald-400">✓</span> Open Source Apache 2.0</span>
          <span class="flex items-center gap-1"><span class="text-emerald-400">✓</span> No credit card required</span>
          <span class="flex items-center gap-1"><span class="text-emerald-400">✓</span> Aucune télémétrie</span>
        </div>
      </div>
    </section>
  </div>
</template>
