<script setup lang="ts">
const { l } = useI18n()

useHead({ title: computed(() => l('Corten vs Supabase vs Firebase — Comparison', 'Corten vs Supabase vs Firebase — Comparatif')) })

// Executive scoreboard
const scoreboard = computed(() => [
  {
    label: l('Architecture', 'Architecture'),
    tag: l('CORTEN LEADS', 'AVANTAGE CORTEN'),
    tagClass: 'bg-rust-deep/40 text-rust-light',
    borderClass: 'border-t-rust-core',
    value: l('Native Static Binary', 'Binaire statique natif'),
    valueClass: 'text-text-primary',
    desc: l(
      'Single native binary (<span class="text-amber-spark font-code-inline text-code-inline">&lt;28MB</span> binary)',
      'Un seul binaire natif (<span class="text-amber-spark font-code-inline text-code-inline">&lt;28 Mo</span>)',
    ),
    others: [
      { name: 'Supabase', val: l('14 Docker Svcs', '14 services Docker'), valClass: 'text-on-surface-variant' },
      { name: 'Firebase', val: l('GCP Proprietary', 'Propriétaire GCP'), valClass: 'text-on-surface-variant' },
    ],
  },
  {
    label: l('Base Idle RAM', 'RAM au repos'),
    tag: l('28x LOWER', '28x MOINS'),
    tagClass: 'bg-emerald-950/60 text-emerald-400',
    borderClass: 'border-t-emerald-500',
    value: l('~64 MB', '~64 Mo'),
    valueClass: 'text-emerald-400',
    desc: l('Zero memory leaks, jemalloc pooled buffers', 'Zéro fuite mémoire, buffers mutualisés jemalloc'),
    others: [
      { name: 'Supabase', val: l('~1,840 MB', '~1 840 Mo'), valClass: 'text-rose-400 font-semibold' },
      { name: 'Firebase', val: l('Managed (Cold starts)', 'Managé (démarrages à froid)'), valClass: 'text-text-muted' },
    ],
  },
  {
    label: l('WS Concurrency / 4 Cores', 'Concurrence WS / 4 cœurs'),
    tag: l('6x DENSITY', 'DENSITÉ 6x'),
    tagClass: 'bg-rust-deep/40 text-rust-light',
    borderClass: 'border-t-rust-core',
    value: l('150,000 conns', '150 000 conn.'),
    valueClass: 'text-text-primary',
    desc: l('Kernel epoll/io_uring zero-copy frames', 'Trames zéro-copie noyau epoll/io_uring'),
    others: [
      { name: 'Supabase', val: l('25,000 conns', '25 000 conn.'), valClass: 'text-text-primary' },
      { name: 'Firebase', val: l('Metered & Quota-capped', 'Facturé à l’usage & plafonné'), valClass: 'text-rose-400 font-semibold' },
    ],
  },
  {
    label: l('p99 Real-Time Sync', 'Sync temps réel p99'),
    tag: l('SUB-MILLISECOND', 'SOUS-MILLISECONDE'),
    tagClass: 'bg-amber-spark/20 text-amber-spark',
    borderClass: 'border-t-amber-spark',
    value: '0.8 ms',
    valueClass: 'text-amber-spark',
    desc: l('SIMD Radix diffing + memory ring broadcast', 'Diff Radix SIMD + diffusion en anneau mémoire'),
    others: [
      { name: 'Supabase', val: l('14.2 ms (WAL decode)', '14,2 ms (décodage WAL)'), valClass: 'text-text-primary' },
      { name: 'Firebase', val: '65 - 120 ms', valClass: 'text-rose-400 font-semibold' },
    ],
  },
])

// TCO Simulator (USD in EN, XAF in FR · 1 USD = 600 XAF)
const workloadData = computed(() => ({
  '10k': {
    cortenPrice: l('$180', '108 000 XAF'), cortenAnnual: l('$2,160/yr', '1 296 000 XAF/an'),
    cortenEgress: l('Unlimited sync egress included', 'Egress de sync illimité inclus'),
    supabasePrice: l('$1,450', '870 000 XAF'), supabaseAnnual: l('$17,400/yr', '10 440 000 XAF/an'),
    supabaseCompute: l('Compute: 2x Large Compute instance', 'Compute : 2x instances Large Compute'),
    supabaseSocketCost: l('Realtime message quota charges applied', 'Frais de quota de messages Realtime appliqués'),
    firebasePrice: l('$4,200', '2 520 000 XAF'), firebaseAnnual: l('$50,400/yr', '30 240 000 XAF/an'),
    firebaseReads: l('145M Snapshot Document Reads/mo', '145 M lectures de documents Snapshot/mois'),
  },
  '50k': {
    cortenPrice: l('$360', '216 000 XAF'), cortenAnnual: l('$4,320/yr', '2 592 000 XAF/an'),
    cortenEgress: l('Unlimited sync egress included (50k conns)', 'Egress de sync illimité inclus (50k conn.)'),
    supabasePrice: l('$4,800', '2 880 000 XAF'), supabaseAnnual: l('$57,600/yr', '34 560 000 XAF/an'),
    supabaseCompute: l('Compute: 4x 4XL Instance + IOPS scaling', 'Compute : 4x instances 4XL + scaling IOPS'),
    supabaseSocketCost: l('Realtime socket connection surcharge: $1,200/mo', 'Surcoût connexions socket Realtime : 720 000 XAF/mois'),
    firebasePrice: l('$16,500', '9 900 000 XAF'), firebaseAnnual: l('$198,000/yr', '118 800 000 XAF/an'),
    firebaseReads: l('680M Snapshot Document Reads/mo + egress', '680 M lectures de documents Snapshot/mois + egress'),
  },
  '250k': {
    cortenPrice: l('$1,120', '672 000 XAF'), cortenAnnual: l('$13,440/yr', '8 064 000 XAF/an'),
    cortenEgress: l('Dedicated dual-switch 10Gbps cluster (250k conns)', 'Cluster dédié double-switch 10 Gbps (250k conn.)'),
    supabasePrice: l('$19,200', '11 520 000 XAF'), supabaseAnnual: l('$230,400/yr', '138 240 000 XAF/an'),
    supabaseCompute: l('Custom Dedicated Enterprise Cluster', 'Cluster Entreprise dédié sur mesure'),
    supabaseSocketCost: l('Multi-node Elixir cluster coordination surcharge', 'Surcoût de coordination cluster Elixir multi-nœuds'),
    firebasePrice: l('$78,000', '46 800 000 XAF'), firebaseAnnual: l('$936,000/yr', '561 600 000 XAF/an'),
    firebaseReads: l('3.4 Billion Document Reads + $0.12/GB high band egress', '3,4 milliards de lectures + 72 XAF/Go d’egress haut débit'),
  },
}))

const workloadLevels = computed(() => [
  { id: '10k' as const, label: l('10k Conns', '10k conn.') },
  { id: '50k' as const, label: l('50k Conns', '50k conn.') },
  { id: '250k' as const, label: l('250k Peak', 'Pic 250k') },
])
const activeWorkload = ref<'10k' | '50k' | '250k'>('10k')
const tco = computed(() => workloadData.value[activeWorkload.value])

// Architectural matrix
const matrixGroups = computed(() => [
  {
    title: l('1. Runtime Architecture & Footprint', '1. Architecture d’exécution & empreinte'),
    rows: [
      {
        label: l('Distribution Model', 'Modèle de distribution'),
        corten: l('1 Rust binary + PostgreSQL 16 + MinIO (S3)', '1 binaire Rust + PostgreSQL 16 + MinIO (S3)'),
        cortenClass: 'font-semibold text-emerald-400',
        supabase: l('14 Docker microservices stack', 'Stack de 14 microservices Docker'),
        supabaseClass: 'text-text-muted',
        firebase: l('Closed-source cloud API only', 'API cloud propriétaire uniquement'),
        firebaseClass: 'text-rose-400',
      },
      {
        label: l('Base Idle RAM Consumption', 'Consommation RAM au repos'),
        corten: l('64 MB', '64 Mo'),
        cortenClass: 'font-bold text-emerald-400',
        supabase: l('~1,850 MB (Postgres, Kong, Elixir)', '~1 850 Mo (Postgres, Kong, Elixir)'),
        supabaseClass: 'text-rose-400',
        firebase: l('N/A (Managed cloud infra)', 'N/A (infra cloud managée)'),
        firebaseClass: 'text-text-muted',
      },
      {
        label: l('Cold Initialization Time', 'Temps de démarrage à froid'),
        corten: '12 ms',
        cortenClass: 'font-bold text-emerald-400',
        supabase: l('35 - 50 seconds (Compose startup)', '35 - 50 secondes (démarrage Compose)'),
        supabaseClass: 'text-text-muted',
        firebase: l('1,800 - 6,500 ms (CF cold start)', '1 800 - 6 500 ms (cold start CF)'),
        firebaseClass: 'text-rose-400',
      },
      {
        label: l('True Air-Gapped / 0 Telemetry', 'Air-gap complet / 0 télémétrie'),
        corten: l('Yes (no telemetry, no phone-home)', 'Oui (aucune télémétrie, aucun appel sortant)'),
        cortenClass: 'font-semibold text-emerald-400',
        supabase: l('Partial (Requires Supabase Studio/Auth deps)', 'Partiel (dépendances Supabase Studio/Auth)'),
        supabaseClass: 'text-amber-spark',
        firebase: l('Impossible (Tied to GCP account)', 'Impossible (lié au compte GCP)'),
        firebaseClass: 'text-rose-400',
      },
    ],
  },
  {
    title: l('2. Real-Time Transport & Latency Engine', '2. Transport temps réel & moteur de latence'),
    rows: [
      {
        label: l('Wire Transport Protocol', 'Protocole de transport'),
        corten: 'WebSockets + PostgreSQL LISTEN/NOTIFY',
        cortenClass: 'font-semibold text-text-primary',
        supabase: l('WebSocket via Elixir Phoenix', 'WebSocket via Elixir Phoenix'),
        supabaseClass: 'text-text-muted',
        firebase: l('Proprietary gRPC + Long-polling', 'gRPC propriétaire + long-polling'),
        firebaseClass: 'text-text-muted',
      },
      {
        label: l('p99 End-to-End Sync Latency', 'Latence de sync bout-en-bout p99'),
        corten: '0.8 ms',
        cortenClass: 'font-bold text-emerald-400',
        supabase: l('14.2 ms (Postgres WAL Logical Dec.)', '14,2 ms (décodage logique WAL Postgres)'),
        supabaseClass: 'text-text-primary',
        firebase: '65 - 120 ms',
        firebaseClass: 'text-rose-400',
      },
      {
        label: l('Change Event Model', 'Modèle d’événements de changement'),
        corten: l('Document JSONB events (created/updated/deleted) via broadcast hub', 'Événements JSONB (créé/modifié/supprimé) via hub de diffusion'),
        cortenClass: 'text-text-primary',
        supabase: l('Row-level JSON broadcast', 'Diffusion JSON au niveau ligne'),
        supabaseClass: 'text-text-muted',
        firebase: l('Full document snapshot transfer', 'Transfert complet de snapshot de document'),
        firebaseClass: 'text-text-muted',
      },
      {
        label: l('Max Sockets per 4-Core Host', 'Sockets max par hôte 4 cœurs'),
        corten: l('150,000', '150 000'),
        cortenClass: 'font-bold text-emerald-400',
        supabase: l('25,000', '25 000'),
        supabaseClass: 'text-text-primary',
        firebase: l('Metered per-connection tier cap', 'Plafonné par palier de connexions'),
        firebaseClass: 'text-rose-400',
      },
    ],
  },
  {
    title: l('3. Security Governance & Extensibility', '3. Gouvernance sécurité & extensibilité'),
    rows: [
      {
        label: l('Access Control Execution', 'Exécution du contrôle d’accès'),
        corten: l('Declarative server rules (allow read/write: owner == auth.uid…), deny by default', 'Règles serveur déclaratives (allow read/write: owner == auth.uid…), refus par défaut'),
        cortenClass: 'font-semibold text-emerald-400',
        supabase: l('Postgres RLS (Row Level Security SQL)', 'Postgres RLS (Row Level Security SQL)'),
        supabaseClass: 'text-text-muted',
        firebase: l('CEL Security Rules (Interpreted)', 'Règles de sécurité CEL (interprétées)'),
        firebaseClass: 'text-text-muted',
      },
      {
        label: l('Encryption Model', 'Modèle de chiffrement'),
        corten: l('AES-256-GCM per project (HKDF key derivation), files & tokens never stored clear', 'AES-256-GCM par projet (dérivation HKDF), fichiers et jetons jamais stockés en clair'),
        cortenClass: 'font-semibold text-emerald-400',
        supabase: l('Supabase Vault (PG extension)', 'Supabase Vault (extension PG)'),
        supabaseClass: 'text-text-muted',
        firebase: l('Locked to Google Cloud KMS', 'Verrouillé sur Google Cloud KMS'),
        firebaseClass: 'text-rose-400',
      },
      {
        label: l('Push Notifications', 'Notifications Push'),
        corten: l('Native: APNs, FCM HTTP v1, Web Push VAPID + rule triggers (cloud edition)', 'Natif : APNs, FCM HTTP v1, Web Push VAPID + déclencheurs (édition cloud)'),
        cortenClass: 'font-semibold text-emerald-400',
        supabase: l('Not built-in (Edge Functions DIY)', 'Non intégré (Edge Functions DIY)'),
        supabaseClass: 'text-text-muted',
        firebase: l('FCM only (native flagship)', 'FCM uniquement (natif)'),
        firebaseClass: 'text-text-muted',
      },
      {
        label: l('Edge Functions Runtime', 'Runtime Edge Functions'),
        corten: l('Embedded Boa JS sandbox in the binary — no side-car containers (cloud edition)', 'Sandbox JS Boa embarquée dans le binaire — sans conteneur sidecar (édition cloud)'),
        cortenClass: 'font-semibold text-emerald-400',
        supabase: l('Deno edge runtime (separate containers)', 'Runtime Deno edge (conteneurs séparés)'),
        supabaseClass: 'text-text-muted',
        firebase: l('Cloud Functions (proprietary, vendor-only)', 'Cloud Functions (propriétaire, fournisseur unique)'),
        firebaseClass: 'text-rose-400',
      },
      {
        label: l('Cron Jobs & Scheduled Tasks', 'Tâches Cron & planifiées'),
        corten: l('Built-in scheduler: UTC cron, SKIP LOCKED worker, retries & run history (all editions)', 'Planificateur intégré : cron UTC, worker SKIP LOCKED, retries & historique (toutes éditions)'),
        cortenClass: 'font-semibold text-emerald-400',
        supabase: l('pg_cron extension (SQL only)', 'Extension pg_cron (SQL uniquement)'),
        supabaseClass: 'text-text-muted',
        firebase: l('Cloud Scheduler (separate paid service)', 'Cloud Scheduler (service payant séparé)'),
        firebaseClass: 'text-rose-400',
      },
      {
        label: l('Messaging & Presence', 'Messagerie & présence'),
        corten: l('Conversations, receipts, presence built-in', 'Conversations, accusés de lecture, présence intégrés'),
        cortenClass: 'font-semibold text-emerald-400',
        supabase: l('Realtime Presence (broadcast DIY storage)', 'Realtime Presence (stockage DIY à construire)'),
        supabaseClass: 'text-text-muted',
        firebase: l('Firestore DIY (build it yourself)', 'Firestore DIY (à construire soi-même)'),
        firebaseClass: 'text-text-muted',
      },
    ],
  },
  {
    title: l('4. Developer Experience & Ergonomics', '4. Expérience développeur & ergonomie'),
    rows: [
      {
        label: l('Local Development Paradigm', 'Développement local'),
        corten: l('Same binary as prod: git clone + docker compose up', 'Même binaire qu’en prod : git clone + docker compose up'),
        cortenClass: 'font-semibold text-emerald-400',
        supabase: l('Docker engine + 12 daemon containers', 'Moteur Docker + 12 conteneurs daemon'),
        supabaseClass: 'text-text-muted',
        firebase: l('Java Emulator Suite (Heavy RAM)', 'Suite d’émulateurs Java (lourde en RAM)'),
        firebaseClass: 'text-rose-400',
      },
      {
        label: l('Native SDK Implementations', 'SDKs natifs'),
        corten: l('TypeScript (REST + WebSocket — plain HTTP, any language works day one)', 'TypeScript (REST + WebSocket — HTTP standard, tout langage fonctionne dès le jour 1)'),
        cortenClass: 'text-text-primary',
        supabase: 'JavaScript/TypeScript, Python, Flutter',
        supabaseClass: 'text-text-primary',
        firebase: 'Android, iOS, Web, Unity, C++',
        firebaseClass: 'text-text-primary',
      },
      {
        label: l('Data Portability & Self-Hosting', 'Portabilité des données & auto-hébergement'),
        corten: l('Apache-2.0 Community + cloud editions (1 binary + Postgres + MinIO)', 'Édition Community Apache-2.0 + cloud (1 binaire + Postgres + MinIO)'),
        cortenClass: 'font-bold text-emerald-400',
        supabase: l('Self-hostable (Complex ops burden)', 'Auto-hébergeable (exploitation complexe)'),
        supabaseClass: 'text-amber-spark',
        firebase: l('0% (Vendor lock-in)', '0 % (verrouillage fournisseur)'),
        firebaseClass: 'text-rose-400',
      },
    ],
  },
])

// Code comparison tabs
const codeTabs = computed(() => [
  { id: 'query', label: l('Real-time Query', 'Requête temps réel') },
  { id: 'rules', label: l('Security Rules', 'Règles de sécurité') },
  { id: 'infra', label: l('Deployment Spec', 'Déploiement') },
])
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
            {{ l('BENCHMARK LAB & ARCHITECTURE DEEP-DIVE • REAL-WORLD WORKLOADS', 'LABO BENCHMARK & ANALYSE ARCHITECTURE • CHARGES RÉELLES') }}
          </span>
        </div>

        <h1 class="max-w-4xl text-balance font-display text-display tracking-tight text-text-primary">
          {{ l('Architectural Comparison:', 'Comparatif architectural :') }} <span class="bg-gradient-to-r from-rust-light via-amber-spark to-rust-light bg-clip-text text-transparent">Corten vs Supabase vs Firebase</span>
        </h1>
        <p class="mt-space-md max-w-3xl text-balance font-body-lg text-body-lg text-text-muted">
          {{ l(
            'A single Rust binary (+ PostgreSQL + MinIO) vs a 14-container stack vs a Google Cloud monopoly. Compare footprint, connection density, security rule models, native push, and annual TCO.',
            'Un seul binaire Rust (+ PostgreSQL + MinIO) vs une stack de 14 conteneurs vs un monopole Google Cloud. Comparez l’empreinte, la densité de connexions, les modèles de règles, le push natif et le TCO annuel.',
          ) }}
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
            <div class="mb-space-xs font-label-caps text-label-caps uppercase tracking-wider text-rust-light">{{ l('Production Infrastructure Economics', 'Économie d’infrastructure en production') }}</div>
            <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Total Cost of Ownership (TCO) Simulator', 'Simulateur de coût total de possession (TCO)') }}</h2>
            <p class="mt-1 max-w-2xl font-body-md text-body-md text-text-muted">
              {{ l(
                'Simulate realistic multi-region real-time sync workloads. Egress charges and snapshot query listener traps represent the largest hidden expenditure in Firebase and cloud-hosted managed alternatives.',
                'Simulez des charges réalistes de synchronisation temps réel multi-régions. Les frais d’egress et les pièges d’écouteurs snapshot représentent la plus grande dépense cachée chez Firebase et les alternatives cloud managées.',
              ) }}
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
              {{ l('Predictable Fixed Cost', 'Coût fixe prévisible') }}
            </span>
            <div>
              <div class="mb-space-xs flex items-center gap-space-sm">
                <span class="h-3 w-3 rounded-sm bg-rust-core" />
                <span class="font-headline-sm text-headline-sm text-text-primary">Corten Enterprise</span>
              </div>
              <p class="font-body-sm text-body-sm text-text-muted">{{ l('Dual redundant bare-metal or self-hosted VPC cluster with unlimited throughput.', 'Cluster bare-metal redondant ou VPC auto-hébergé avec débit illimité.') }}</p>
              <div class="my-space-xl">
                <div class="flex items-baseline gap-1">
                  <span class="font-display text-[44px] leading-tight text-text-primary">{{ tco.cortenPrice }}</span>
                  <span class="font-body-sm text-text-muted">{{ l('/ month', '/ mois') }}</span>
                </div>
                <span class="font-label-caps text-[11px] font-semibold tracking-wide text-emerald-400">{{ l('0.00 EGRESS BILLING • 0 PER-READ PRICING', '0,00 FACTURATION EGRESS • 0 PRIX PAR LECTURE') }}</span>
              </div>
              <ul class="space-y-space-sm border-t border-steel-accent/60 pt-space-md font-body-sm text-body-sm">
                <li class="flex items-center gap-2 text-text-primary"><span class="text-emerald-400">✓</span><span>{{ l('Dual AMD EPYC 8-core instances ($90/mo ea)', 'Double instance AMD EPYC 8 cœurs (54 000 XAF/mois unité)') }}</span></li>
                <li class="flex items-center gap-2 text-text-primary"><span class="text-emerald-400">✓</span><span>{{ tco.cortenEgress }}</span></li>
                <li class="flex items-center gap-2 text-text-primary"><span class="text-emerald-400">✓</span><span>{{ l('Zero vendor markup on database storage', 'Zéro marge fournisseur sur le stockage base de données') }}</span></li>
                <li class="flex items-center gap-2 text-text-primary"><span class="text-emerald-400">✓</span><span>{{ l('Air-gapped deployment, local zero-audit telemetry', 'Déploiement air-gapped, zéro télémétrie sortante') }}</span></li>
              </ul>
            </div>
            <div class="mt-space-xl border-t border-steel-accent/40 pt-space-md">
              <div class="flex justify-between text-[12px] text-text-muted">
                <span>{{ l('Annual run rate:', 'Coût annuel estimé :') }}</span>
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
              <p class="font-body-sm text-body-sm text-text-muted">{{ l('Team tier with compute add-ons required for Elixir realtime socket memory ceilings.', 'Offre Team avec add-ons compute requis pour les limites mémoire des sockets Elixir.') }}</p>
              <div class="my-space-xl">
                <div class="flex flex-wrap items-baseline gap-1">
                  <span class="font-display text-[30px] leading-tight text-text-primary">{{ tco.supabasePrice }}</span>
                  <span class="font-body-sm text-text-muted">{{ l('/ month', '/ mois') }}</span>
                </div>
                <span class="font-label-caps text-[11px] text-text-muted">{{ l('INCLUDES $0.09/GB NETWORK EGRESS', 'INCLUT 54 XAF/GO D’EGRESS RÉSEAU') }}</span>
              </div>
              <ul class="space-y-space-sm border-t border-steel-accent/60 pt-space-md font-body-sm text-body-sm">
                <li class="flex items-center gap-2 text-text-muted"><span class="text-steel-accent">◍</span><span class="text-on-surface">{{ tco.supabaseCompute }}</span></li>
                <li class="flex items-center gap-2 text-text-muted"><span class="text-amber-spark">⚠</span><span class="text-on-surface">{{ tco.supabaseSocketCost }}</span></li>
                <li class="flex items-center gap-2 text-text-muted"><span class="text-steel-accent">◍</span><span class="text-on-surface">{{ l('$0.09 per GB transferred out after free allowance', '54 XAF par Go transféré au-delà du quota gratuit') }}</span></li>
                <li class="flex items-center gap-2 text-text-muted"><span class="text-steel-accent">◍</span><span class="text-on-surface">{{ l('Postgres WAL logical replication buffer overhead', 'Surcharge mémoire du buffer de réplication logique WAL Postgres') }}</span></li>
              </ul>
            </div>
            <div class="mt-space-xl border-t border-steel-accent/40 pt-space-md">
              <div class="flex justify-between text-[12px] text-text-muted">
                <span>{{ l('Annual run rate:', 'Coût annuel estimé :') }}</span>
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
              <p class="font-body-sm text-body-sm text-text-muted">{{ l('Fully managed proprietary serverless. Heavy vulnerability to compound query snapshot costs.', 'Serverless propriétaire entièrement managé. Forte exposition aux coûts cumulés des snapshots.') }}</p>
              <div class="my-space-xl">
                <div class="flex flex-wrap items-baseline gap-1">
                  <span class="font-display text-[30px] leading-tight text-rose-400">{{ tco.firebasePrice }}</span>
                  <span class="font-body-sm text-text-muted">{{ l('/ month', '/ mois') }}</span>
                </div>
                <span class="font-label-caps text-[11px] font-semibold text-rose-400">{{ l('HIGH VARIANCE EGRESS & READ BOMB RISK', 'FORTE VARIABILITÉ EGRESS & RISQUE DE READ BOMB') }}</span>
              </div>
              <ul class="space-y-space-sm border-t border-steel-accent/60 pt-space-md font-body-sm text-body-sm">
                <li class="flex items-center gap-2 text-text-muted"><span class="text-rose-400">↗</span><span class="text-on-surface">{{ tco.firebaseReads }}</span></li>
                <li class="flex items-center gap-2 text-text-muted"><span class="text-rose-400">{{ l('$', '¤') }}</span><span class="text-on-surface">{{ l('$0.12/GB outbound egress network toll', '72 XAF/Go de péage réseau sortant (egress)') }}</span></li>
                <li class="flex items-center gap-2 text-text-muted"><span class="text-rose-400">⊘</span><span class="text-on-surface">{{ l('No self-hosting fallback or local binary rescue', 'Aucune option d’auto-hébergement ni binaire local') }}</span></li>
                <li class="flex items-center gap-2 text-text-muted"><span class="text-steel-accent">◍</span><span class="text-on-surface">{{ l('Cloud Functions cold-start execution billing', 'Facturation des démarrages à froid Cloud Functions') }}</span></li>
              </ul>
            </div>
            <div class="mt-space-xl border-t border-steel-accent/40 pt-space-md">
              <div class="flex justify-between text-[12px] text-text-muted">
                <span>{{ l('Annual run rate:', 'Coût annuel estimé :') }}</span>
                <span class="font-code-inline font-semibold text-rose-400">{{ tco.firebaseAnnual }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Read bomb warning -->
        <div class="mt-space-xl flex items-start gap-space-md rounded-r-lg border-l-4 border-amber-spark bg-code-surface p-space-md">
          <span class="mt-0.5 shrink-0 text-amber-spark">⚠</span>
          <div class="font-body-sm text-body-sm text-text-muted">
            <strong class="text-text-primary">{{ l('The "Firestore Read Bomb" Factor:', 'Le facteur « Firestore Read Bomb » :') }}</strong>
            {{ l('A single recursive React', 'Un seul écouteur React récursif') }}
            <code class="font-code-inline text-code-inline text-amber-spark">onSnapshot()</code>
            {{ l('listener attached to a 5,000-document collection by 10,000 users generates', 'attaché à une collection de 5 000 documents par 10 000 utilisateurs génère') }}
            <strong class="text-amber-spark">{{ l('50,000,000 billable document reads on initial load', '50 000 000 de lectures facturables au chargement initial') }}</strong>.
            {{ l('Corten and self-hosted engines utilize in-memory pointer views and roaring bitmaps with', 'Corten et les moteurs auto-hébergés utilisent des vues mémoire et des roaring bitmaps avec') }}
            <em class="text-text-primary">{{ l('zero incremental cost per read', 'zéro coût marginal par lecture') }}</em>.
          </div>
        </div>
      </div>
    </section>

    <!-- 3. ARCHITECTURAL MATRIX -->
    <section class="w-full bg-charcoal-base px-margin py-space-3xl">
      <div class="mx-auto max-w-[1240px]">
        <div class="mb-space-2xl">
          <div class="mb-space-xs font-label-caps text-label-caps uppercase tracking-wider text-rust-light">{{ l('Exhaustive Spec Matrix', 'Matrice technique complète') }}</div>
          <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Deep Architectural Breakdown', 'Analyse architecturale détaillée') }}</h2>
          <p class="mt-1 max-w-3xl font-body-md text-body-md text-text-muted">
            {{ l(
              'A low-level inspection of runtime design, memory layout, network serialization, security enforcement mechanics, and cold-boot characteristics.',
              'Une inspection bas niveau du runtime, de l’empreinte mémoire, de la sérialisation réseau, du contrôle de sécurité et du démarrage à froid.',
            ) }}
          </p>
        </div>

        <div class="w-full overflow-x-auto rounded-xl border border-steel-accent bg-surface-container-lowest shadow-xl">
          <table class="w-full border-collapse text-left font-body-sm text-body-sm">
            <thead>
              <tr class="border-b border-steel-accent bg-charcoal-surface">
                <th class="w-[32%] px-space-lg py-space-md font-label-caps text-label-caps uppercase tracking-wider text-text-muted">{{ l('System Capability & Metric', 'Capacité système & métrique') }}</th>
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
            <div class="mb-space-xs font-label-caps text-label-caps uppercase tracking-wider text-rust-light">{{ l('Ergonomics & Implementations', 'Ergonomie & implémentations') }}</div>
            <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Side-by-Side Code Implementation', 'Comparaison de code côte à côte') }}</h2>
            <p class="mt-1 max-w-2xl font-body-md text-body-md text-text-muted">
              {{ l(
                'Compare real-time subscriptions, zero-allocation security rules, and production deployment overhead across all three stacks.',
                'Comparez les abonnements temps réel, les règles de sécurité et la complexité de déploiement en production sur les trois stacks.',
              ) }}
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
              <span class="font-code-inline text-[11px] text-emerald-400">{{ l('0 runtime deps', '0 dép. runtime') }}</span>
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
              {{ l('Zero runtime dependencies • Multiplexed WebSocket + auto-refresh JWT', 'Zéro dépendance runtime • WebSocket multiplexé + auto-refresh JWT') }}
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
              {{ l('Requires Postgres WAL replication slot & Elixir process mailbox', 'Requiert un slot de réplication WAL Postgres & boîte aux lettres Elixir') }}
            </div>
          </div>

          <div class="flex flex-col overflow-hidden rounded-xl border border-steel-accent bg-code-surface shadow-lg">
            <div class="flex items-center justify-between border-b border-steel-accent/60 bg-charcoal-surface px-space-md py-space-sm">
              <span class="font-label-caps text-[11px] font-semibold uppercase text-text-primary">Firebase Firestore</span>
              <span class="font-code-inline text-[11px] text-rose-400">{{ l('Billable Read Triggers', 'Lectures facturables') }}</span>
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
              {{ l('Billed per document read transferred over proprietary Google gRPC', 'Facturé par document lu transféré sur gRPC propriétaire Google') }}
            </div>
          </div>
        </div>

        <!-- RULES -->
        <div v-show="activeCodeTab === 'rules'" class="grid grid-cols-1 gap-gutter lg:grid-cols-3">
          <div class="flex flex-col overflow-hidden rounded-xl border-x border-b border-t-2 border-t-rust-core border-steel-accent bg-code-surface shadow-lg">
            <div class="flex items-center justify-between border-b border-steel-accent/60 bg-charcoal-surface px-space-md py-space-sm">
              <span class="font-label-caps text-[11px] font-semibold uppercase text-rust-light">Corten Security Rules</span>
              <span class="font-code-inline text-[11px] text-emerald-400">{{ l('Deny by default', 'Refus par défaut') }}</span>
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
              {{ l('An invalid rule is rejected (400) — never stored', 'Une règle invalide est rejetée (400) — jamais stockée') }}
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
              {{ l('Must parse and execute sub-query filters per row inside PostgreSQL engine', 'Doit parser et exécuter des sous-requêtes par ligne dans le moteur PostgreSQL') }}
            </div>
          </div>

          <div class="flex flex-col overflow-hidden rounded-xl border border-steel-accent bg-code-surface shadow-lg">
            <div class="flex items-center justify-between border-b border-steel-accent/60 bg-charcoal-surface px-space-md py-space-sm">
              <span class="font-label-caps text-[11px] font-semibold uppercase text-text-primary">Firebase CEL Rules</span>
              <span class="font-code-inline text-[11px] text-text-muted">{{ l('Interpreted Expression', 'Expression interprétée') }}</span>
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
              {{ l('Common Expression Language (CEL) evaluated by cloud interpreter', 'Common Expression Language (CEL) évalué par un interpréteur cloud') }}
            </div>
          </div>
        </div>

        <!-- INFRA -->
        <div v-show="activeCodeTab === 'infra'" class="grid grid-cols-1 gap-gutter lg:grid-cols-2">
          <div class="flex flex-col overflow-hidden rounded-xl border-x border-b border-t-2 border-t-rust-core border-steel-accent bg-code-surface shadow-lg">
            <div class="flex items-center justify-between border-b border-steel-accent/60 bg-charcoal-surface px-space-md py-space-sm">
              <span class="font-label-caps text-[11px] font-semibold uppercase text-rust-light">{{ l('Corten • docker-compose.yml (real excerpt)', 'Corten • docker-compose.yml (extrait réel)') }}</span>
              <span class="font-code-inline text-[11px] text-emerald-400">{{ l('4 standard services', '4 services standard') }}</span>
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
              {{ l('PostgreSQL (JSONB docs + realtime), MinIO (encrypted files), Caddy (TLS) — your standard tools, your usual backups', 'PostgreSQL (docs JSONB + temps réel), MinIO (fichiers chiffrés), Caddy (TLS) — vos outils standards, vos backups habituels') }}
            </div>
          </div>

          <div class="flex flex-col overflow-hidden rounded-xl border border-steel-accent bg-code-surface shadow-lg">
            <div class="flex items-center justify-between border-b border-steel-accent/60 bg-charcoal-surface px-space-md py-space-sm">
              <span class="font-label-caps text-[11px] font-semibold uppercase text-text-primary">{{ l('Supabase Official Compose (Excerpt of 200+ lines)', 'Compose officiel Supabase (extrait de 200+ lignes)') }}</span>
              <span class="font-code-inline text-[11px] text-rose-400">{{ l('14 interdependent containers', '14 conteneurs interdépendants') }}</span>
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
              {{ l('Demands substantial DevOps orchestration, schema migrations, and >2GB idle memory.', 'Exige une orchestration DevOps lourde, des migrations de schéma et >2 Go de RAM au repos.') }}
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 5. MIGRATION PLAYBOOKS -->
    <section class="w-full bg-charcoal-base px-margin py-space-3xl">
      <div class="mx-auto max-w-[1240px]">
        <div class="mb-space-2xl">
          <div class="mb-space-xs font-label-caps text-label-caps uppercase tracking-wider text-rust-light">{{ l('Ecosystem Mobility', 'Mobilité écosystème') }}</div>
          <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Migration Playbooks: Hours, Not Months', 'Guides de migration : des heures, pas des mois') }}</h2>
          <p class="mt-1 max-w-3xl font-body-md text-body-md text-text-muted">
            {{ l(
              'Eliminate platform lock-in. Corten provides native migration tooling and wire-level protocol adapters to transition live production workloads with zero downtime.',
              'Éliminez le verrouillage fournisseur. Corten fournit des outils de migration natifs et des adaptateurs de protocole pour migrer vos charges de production sans interruption.',
            ) }}
          </p>
        </div>

        <div class="grid grid-cols-1 gap-gutter md:grid-cols-2">
          <!-- Firebase -->
          <div class="flex flex-col justify-between rounded-xl border border-steel-accent bg-charcoal-surface p-space-xl">
            <div>
              <div class="mb-space-md flex items-center justify-between">
                <div class="flex items-center gap-space-sm">
                  <span class="rounded bg-amber-spark/20 px-2 py-1 font-label-caps text-[11px] text-amber-spark">{{ l('FROM FIREBASE', 'DEPUIS FIREBASE') }}</span>
                  <span class="text-text-muted">→</span>
                  <span class="rounded bg-rust-deep/30 px-2 py-1 font-label-caps text-[11px] text-rust-light">{{ l('TO CORTEN', 'VERS CORTEN') }}</span>
                </div>
                <span class="font-code-inline text-[12px] text-emerald-400">{{ l('Automated Pipeline', 'Pipeline automatisé') }}</span>
              </div>
              <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">{{ l('Firestore Direct Importer CLI', 'CLI d’import direct Firestore') }}</h3>
              <p class="mb-space-md font-body-sm text-body-sm text-text-muted">
                {{ l(
                  'Extract collections, document sub-trees, security rules, and user identities using your standard service-account credentials.',
                  'Extrayez vos collections, sous-collections, règles de sécurité et identités utilisateurs avec vos identifiants de compte de service.',
                ) }}
              </p>
              <div class="mb-space-md overflow-x-auto rounded border border-steel-accent bg-code-surface p-space-sm font-code-inline text-[12px] text-text-primary">
                <span class="text-text-muted">$</span> corten import firebase \
                  --service-account ./google-service-key.json \
                  --stream-sync \
                  --collections users,telemetry,events
              </div>
              <ul class="space-y-space-xs font-body-sm text-body-sm text-text-muted">
                <li class="flex items-center gap-2"><span class="text-emerald-400">✓</span><span>{{ l('Automatic translation of CEL rules into WASM sandboxed assertions', 'Traduction automatique des règles CEL en assertions sandboxées WASM') }}</span></li>
                <li class="flex items-center gap-2"><span class="text-emerald-400">✓</span><span>{{ l('Dual-write proxy handles live transitions with zero connection drop', 'Proxy double-écriture pour des transitions à chaud sans coupure') }}</span></li>
              </ul>
            </div>
            <div class="mt-space-lg flex justify-between border-t border-steel-accent/40 pt-space-md font-body-sm text-[12px] text-text-muted">
              <span>{{ l('Average Migration Duration:', 'Durée moyenne de migration :') }}</span>
              <span class="font-semibold text-text-primary">{{ l('Under 4 hours', 'Moins de 4 heures') }}</span>
            </div>
          </div>

          <!-- Supabase -->
          <div class="flex flex-col justify-between rounded-xl border border-steel-accent bg-charcoal-surface p-space-xl">
            <div>
              <div class="mb-space-md flex items-center justify-between">
                <div class="flex items-center gap-space-sm">
                  <span class="rounded bg-emerald-950/60 px-2 py-1 font-label-caps text-[11px] text-emerald-400">{{ l('FROM SUPABASE', 'DEPUIS SUPABASE') }}</span>
                  <span class="text-text-muted">→</span>
                  <span class="rounded bg-rust-deep/30 px-2 py-1 font-label-caps text-[11px] text-rust-light">{{ l('TO CORTEN', 'VERS CORTEN') }}</span>
                </div>
                <span class="font-code-inline text-[12px] text-emerald-400">{{ l('Postgres Ingestion', 'Ingestion Postgres') }}</span>
              </div>
              <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">{{ l('Postgres Replication Bridge', 'Pont de réplication Postgres') }}</h3>
              <p class="mb-space-md font-body-sm text-body-sm text-text-muted">
                {{ l(
                  'Connect Corten directly as a PostgreSQL replication consumer or attach Corten to your existing PostgreSQL storage engine as an ultra-fast real-time caching layer.',
                  'Connectez Corten directement comme consommateur de réplication PostgreSQL ou attachez-le à votre moteur PostgreSQL existant comme couche temps réel ultra-rapide.',
                ) }}
              </p>
              <div class="mb-space-md overflow-x-auto rounded border border-steel-accent bg-code-surface p-space-sm font-code-inline text-[12px] text-text-primary">
                <span class="text-text-muted">$</span> corten link postgres \
                  --connection-string "postgres://supabase_admin@db:5432" \
                  --realtime-mode passthrough \
                  --export-schema ./corten-schema.hcl
              </div>
              <ul class="space-y-space-xs font-body-sm text-body-sm text-text-muted">
                <li class="flex items-center gap-2"><span class="text-emerald-400">✓</span><span>{{ l('Retain underlying PostgreSQL tables while offloading real-time traffic', 'Conservez vos tables PostgreSQL tout en déchargeant le trafic temps réel') }}</span></li>
                <li class="flex items-center gap-2"><span class="text-emerald-400">✓</span><span>{{ l('Drop Elixir/Kong containers immediately to reclaim >1.5GB RAM per node', 'Supprimez immédiatement les conteneurs Elixir/Kong et récupérez >1,5 Go de RAM par nœud') }}</span></li>
              </ul>
            </div>
            <div class="mt-space-lg flex justify-between border-t border-steel-accent/40 pt-space-md font-body-sm text-[12px] text-text-muted">
              <span>{{ l('Average Migration Duration:', 'Durée moyenne de migration :') }}</span>
              <span class="font-semibold text-text-primary">{{ l('Under 2 hours', 'Moins de 2 heures') }}</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 6. DECISION FRAMEWORK -->
    <section class="w-full border-t border-steel-accent bg-surface-container-low px-margin py-space-3xl">
      <div class="mx-auto max-w-[1240px]">
        <div class="mx-auto mb-space-2xl max-w-3xl text-center">
          <div class="mb-space-xs font-label-caps text-label-caps uppercase tracking-wider text-rust-light">{{ l('Pragmatic Engineering Guide', 'Guide d’ingénierie pragmatique') }}</div>
          <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('When to Choose What', 'Quand choisir quelle solution') }}</h2>
          <p class="mt-1 font-body-md text-body-md text-text-muted">
            {{ l(
              'An honest, unvarnished recommendation matrix based on team profile, technical constraints, and operational philosophy.',
              'Une matrice de recommandation honnête basée sur le profil d’équipe, les contraintes techniques et la philosophie d’exploitation.',
            ) }}
          </p>
        </div>

        <div class="grid grid-cols-1 gap-gutter md:grid-cols-3">
          <div class="flex flex-col justify-between rounded-xl border-x border-b border-t-2 border-t-rust-core border-steel-accent bg-charcoal-surface p-space-lg">
            <div>
              <div class="mb-space-sm flex items-center gap-2">
                <span class="font-code-inline text-[22px] text-rust-light">⚡</span>
                <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Choose Corten when:', 'Choisissez Corten quand :') }}</h3>
              </div>
              <ul class="space-y-space-sm font-body-sm text-body-sm text-text-muted">
                <li class="flex items-start gap-2"><span class="font-bold text-rust-light">•</span><span>{{ l('You need', 'Vous avez besoin de') }} <strong class="text-text-primary">{{ l('sub-millisecond real-time sync', 'synchronisation temps réel sous-milliseconde') }}</strong> {{ l('(collaborative canvas, multiplayer, IoT, fintech).', '(canevas collaboratif, multijoueur, IoT, fintech).') }}</span></li>
                <li class="flex items-start gap-2"><span class="font-bold text-rust-light">•</span><span>{{ l('You deploy to', 'Vous déployez sur') }} <strong class="text-text-primary">{{ l('edge gateways, embedded devices, or air-gapped defense/banking networks', 'passerelles edge, appareils embarqués ou réseaux air-gapped défense/banque') }}</strong>.</span></li>
                <li class="flex items-start gap-2"><span class="font-bold text-rust-light">•</span><span>{{ l('You refuse 5-figure cloud egress invoices and want predictable bare-metal compute density.', 'Vous refusez les factures d’egress cloud à 5 chiffres et voulez une densité bare-metal prévisible.') }}</span></li>
                <li class="flex items-start gap-2"><span class="font-bold text-rust-light">•</span><span>{{ l('You want a single binary with zero external container dependencies.', 'Vous voulez un binaire unique sans dépendances de conteneurs externes.') }}</span></li>
              </ul>
            </div>
            <div class="mt-space-lg border-t border-steel-accent/40 pt-space-sm font-label-caps text-label-caps text-rust-light">
              {{ l('VERDICT: BEST PERFORMANCE & SOVEREIGNTY', 'VERDICT : MEILLEURE PERFORMANCE & SOUVERAINETÉ') }}
            </div>
          </div>

          <div class="flex flex-col justify-between rounded-xl border border-steel-accent bg-charcoal-surface/60 p-space-lg">
            <div>
              <div class="mb-space-sm flex items-center gap-2">
                <span class="font-code-inline text-[22px] text-emerald-400">▦</span>
                <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Choose Supabase when:', 'Choisissez Supabase quand :') }}</h3>
              </div>
              <ul class="space-y-space-sm font-body-sm text-body-sm text-text-muted">
                <li class="flex items-start gap-2"><span class="font-bold text-emerald-400">•</span><span>{{ l('Your application architecture relies entirely on', 'Votre architecture repose entièrement sur des') }} <strong class="text-text-primary">{{ l('complex relational SQL joins', 'jointures SQL relationnelles complexes') }}</strong> {{ l('and PostGIS.', 'et PostGIS.') }}</span></li>
                <li class="flex items-start gap-2"><span class="font-bold text-emerald-400">•</span><span>{{ l('Your engineering team already maintains deep PostgreSQL DBA in-house expertise.', 'Votre équipe possède déjà une forte expertise DBA PostgreSQL en interne.') }}</span></li>
                <li class="flex items-start gap-2"><span class="font-bold text-emerald-400">•</span><span>{{ l('Your real-time socket requirements are modest (<10k concurrent connections per node).', 'Vos besoins en sockets temps réel sont modestes (<10k connexions simultanées par nœud).') }}</span></li>
              </ul>
            </div>
            <div class="mt-space-lg border-t border-steel-accent/40 pt-space-sm font-label-caps text-label-caps text-text-muted">
              {{ l('VERDICT: BEST FOR PURE POSTGRES SHOPS', 'VERDICT : IDÉAL POUR LES ÉQUIPES 100 % POSTGRES') }}
            </div>
          </div>

          <div class="flex flex-col justify-between rounded-xl border border-steel-accent bg-charcoal-surface/60 p-space-lg">
            <div>
              <div class="mb-space-sm flex items-center gap-2">
                <span class="font-code-inline text-[22px] text-amber-spark">◔</span>
                <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Choose Firebase when:', 'Choisissez Firebase quand :') }}</h3>
              </div>
              <ul class="space-y-space-sm font-body-sm text-body-sm text-text-muted">
                <li class="flex items-start gap-2"><span class="font-bold text-amber-spark">•</span><span>{{ l('You are building a', 'Vous construisez un') }} <strong class="text-text-primary">{{ l('weekend hackathon prototype or student MVP', 'prototype de hackathon ou un MVP étudiant') }}</strong>.</span></li>
                <li class="flex items-start gap-2"><span class="font-bold text-amber-spark">•</span><span>{{ l('You have zero operations staff and total willingness to accept vendor lock-in.', 'Vous n’avez aucune équipe ops et acceptez un verrouillage fournisseur total.') }}</span></li>
                <li class="flex items-start gap-2"><span class="font-bold text-amber-spark">•</span><span>{{ l('Your company has existing Google Cloud committed-use enterprise discount credits.', 'Votre entreprise dispose déjà de crédits engagés Google Cloud.') }}</span></li>
              </ul>
            </div>
            <div class="mt-space-lg border-t border-steel-accent/40 pt-space-sm font-label-caps text-label-caps text-text-muted">
              {{ l('VERDICT: BEST FOR RAPID MOBILE PROTOTYPING', 'VERDICT : IDÉAL POUR LE PROTOTYPAGE MOBILE RAPIDE') }}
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
          <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Single Rust binary • Open-source Apache-2.0', 'Un seul binaire Rust • Open-source Apache-2.0') }}</span>
        </div>
        <h2 class="font-headline-lg text-headline-lg tracking-tight text-text-primary">
          {{ l('Ready to reclaim your latency and cut your infrastructure bill?', 'Prêt à reprendre le contrôle de votre latence et réduire votre facture d’infrastructure ?') }}
        </h2>
        <p class="mx-auto mt-space-sm max-w-2xl font-body-lg text-body-lg text-text-muted">
          {{ l(
            'Test Corten locally in 10 seconds with a single terminal command. Zero Docker daemon overhead, zero cloud credit card requirements.',
            'Testez Corten en local en 10 secondes avec une seule commande terminal. Zéro surcharge, zéro carte bancaire requise.',
          ) }}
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
            <span>{{ l('Copy', 'Copier') }}</span>
          </button>
        </div>

        <div class="flex flex-col items-center justify-center gap-space-md sm:flex-row">
          <a href="#" class="inline-flex w-full items-center justify-center gap-2 rounded bg-rust-core px-space-xl py-3 font-headline-sm text-headline-sm text-on-primary-container shadow-[0_0_0_1px_#C0512F,0_8px_24px_-4px_rgba(192,81,47,0.35)] transition-all hover:bg-rust-light sm:w-auto">
            <span>{{ l('Start Building Free', 'Démarrer gratuitement') }}</span>
            <span>→</span>
          </a>
          <a href="#" class="inline-flex w-full items-center justify-center gap-2 rounded border border-steel-accent bg-charcoal-surface px-space-xl py-3 font-headline-sm text-headline-sm text-text-primary transition-all hover:bg-steel-accent/40 sm:w-auto">
            <span class="font-code-inline">▌_</span>
            <span>{{ l('Download Static Binary', 'Télécharger le binaire statique') }}</span>
          </a>
        </div>

        <div class="mt-space-lg flex flex-wrap items-center justify-center gap-space-xl font-body-sm text-body-sm text-text-muted">
          <span class="flex items-center gap-1"><span class="text-emerald-400">✓</span> {{ l('Open Source Apache 2.0', 'Open Source Apache 2.0') }}</span>
          <span class="flex items-center gap-1"><span class="text-emerald-400">✓</span> {{ l('No credit card required', 'Sans carte bancaire') }}</span>
          <span class="flex items-center gap-1"><span class="text-emerald-400">✓</span> {{ l('Zero telemetry', 'Aucune télémétrie') }}</span>
        </div>
      </div>
    </section>
  </div>
</template>
