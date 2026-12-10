<script setup lang="ts">
const { l } = useI18n()

const features = computed(() => [
  {
    icon: '◎',
    title: l('Authentication', 'Authentification'),
    desc: l(
      'Argon2id passwords, rotating JWTs, OAuth (Google, Apple, GitHub), and multi-device session revocation with zero infrastructure overhead.',
      'Mots de passe Argon2id, JWT rotatifs, OAuth (Google, Apple, GitHub) et révocation de sessions multi-appareils sans surcoût d’infrastructure.',
    ),
    foot: l('RFC 7519 Compliant', 'Conforme RFC 7519'),
  },
  {
    icon: '⇄',
    title: l('Real-time Database', 'Base de données temps réel'),
    desc: l(
      'Live JSONB document synchronization powered by PostgreSQL LISTEN/NOTIFY and sub-millisecond WebSocket fanout.',
      'Synchronisation de documents JSONB en direct via PostgreSQL LISTEN/NOTIFY et diffusion WebSocket sous la milliseconde.',
    ),
    foot: l('< 1ms Fanout', 'Fanout < 1 ms'),
  },
  {
    icon: '🔔',
    title: l('Push Notifications', 'Notifications Push'),
    desc: l(
      'Unified cross-platform delivery pipe connecting APNs (HTTP/2), FCM v1, and standards-compliant Web Push (VAPID) + rule triggers.',
      'Pipeline unifié multi-plateforme reliant APNs (HTTP/2), FCM v1 et Web Push (VAPID) avec déclencheurs par règles.',
    ),
    foot: l('Multi-provider · Cloud', 'Multi-fournisseurs · Cloud'),
  },
  {
    icon: '▤',
    title: l('Storage', 'Stockage'),
    desc: l(
      'Encrypted file storage with per-project AES-256-GCM sealing, 1-hour HMAC signed URLs, and full S3 / MinIO / R2 portability.',
      'Stockage de fichiers chiffrés AES-256-GCM par projet, URLs signées HMAC (1 h) et portabilité totale S3 / MinIO / R2.',
    ),
    foot: l('S3 Compatible API', 'API compatible S3'),
  },
  {
    icon: '💬',
    title: l('Messaging & Presence', 'Messagerie & Présence'),
    desc: l(
      'Private conversations, server-filtered WebSocket channels, delivery/read receipts, and ref-counted multi-tab online presence.',
      'Conversations privées, canaux WebSocket filtrés côté serveur, accusés de lecture et présence multi-onglets en temps réel.',
    ),
    foot: l('Ref-Counted Presence', 'Présence multi-onglets'),
  },
  {
    icon: '🛡',
    title: l('Encryption', 'Chiffrement'),
    desc: l(
      'Per-project HKDF-SHA256 key derivation and AES-256-GCM encryption at rest with authenticated AAD and automated intrusion tests.',
      'Dérivation de clés HKDF-SHA256 par projet, chiffrement AES-256-GCM au repos avec AAD et tests d’intrusion multi-tenant en CI.',
    ),
    foot: l('HKDF + AES-256-GCM', 'HKDF + AES-256-GCM'),
  },
  {
    icon: '⚡',
    title: 'Edge Functions',
    desc: l(
      'Deploy JavaScript handlers that run inside the server binary itself — sandboxed per invocation with strict timeouts and sealed secrets.',
      'Déployez des handlers JavaScript exécutés directement dans le binaire serveur — sandbox isolée par appel, timeout strict et secrets scellés.',
    ),
    foot: l('Boa Sandbox · Cloud', 'Sandbox Boa · Cloud'),
  },
  {
    icon: '⏱',
    title: l('Cron Jobs & Scheduled Tasks', 'Tâches Cron & Planifiées'),
    desc: l(
      'Standard UTC cron expressions driving webhooks or Edge Functions, with distributed SKIP LOCKED scheduling, retries, and full run history.',
      'Expressions cron UTC standard pilotant webhooks ou Edge Functions, avec worker distribué SKIP LOCKED, retries et historique complet.',
    ),
    foot: l('All Editions · SKIP LOCKED', 'Toutes éditions · SKIP LOCKED'),
  },
  {
    icon: '🔗',
    title: l('Outbound Webhooks', 'Webhooks sortants'),
    desc: l(
      'Signed HMAC-SHA256 HTTP callbacks on every data event, with exponential-backoff retries, dead-letter and SSRF protection.',
      'Callbacks HTTP signés HMAC-SHA256 à chaque événement data, avec retries à backoff exponentiel, dead-letter et protection SSRF.',
    ),
    foot: l('HMAC-SHA256 · All editions', 'HMAC-SHA256 · Toutes éditions'),
  },
])

const steps = computed(() => [
  {
    num: '01',
    title: l('Create project', 'Créer un projet'),
    desc: l(
      'One-click cloud provisioning or immediate local deployment with Corten CLI.',
      'Provisionnement Cloud en un clic ou déploiement local immédiat avec le CLI Corten.',
    ),
    cmd: '$ corten projects create --name my-app',
  },
  {
    num: '02',
    title: l('Install @corten/sdk', 'Installer @corten/sdk'),
    desc: l(
      'First-class official SDKs for TypeScript, Python (FastAPI/asyncio) and Flutter/Dart.',
      'SDKs officiels dédiés pour TypeScript, Python (FastAPI/asyncio) et Flutter/Dart.',
    ),
    cmd: '$ npm install @corten/sdk',
  },
  {
    num: '03',
    title: l('Data syncs in real time', 'Synchronisation temps réel'),
    desc: l(
      'State updates synchronize instantaneously with zero server boilerplate or schema overhead.',
      'Les mises à jour se synchronisent instantanément sans code serveur répétitif.',
    ),
    cmd: "app.db.collection('todos').onSnapshot(...)",
  },
])

const todos = computed(() => [
  { id: '01', text: l('Launch Corten v1.5', 'Lancer Corten v1.5'), done: true },
  { id: '02', text: l('Migrate from Firebase', 'Migrer depuis Firebase'), done: true },
  { id: '03', text: l('Benchmark real-time sync', 'Benchmarker la synchro temps réel'), done: false, fresh: true },
])

const pricingPlans = computed(() => [
  {
    label: l('Hobby & Test', 'Hobby & Test'),
    name: l('Free', 'Gratuit'),
    price: l('$0', '0 XAF'),
    period: l('/ forever', '/ à vie'),
    desc: l(
      'Daily quota resets every night at midnight UTC.',
      'Le quota quotidien est réinitialisé chaque nuit à minuit UTC.',
    ),
    descClass: 'text-amber-spark font-medium',
    features: l(
      ['100k requests / day', '1 GB NVMe storage', '500 concurrent conns', 'Community Discord'],
      ['100k requêtes / jour', '1 Go de stockage NVMe', '500 connexions simultanées', 'Discord communautaire'],
    ),
    cta: l('Start Free', 'Démarrer gratuitement'),
    featured: false,
  },
  {
    label: l('Production apps', 'Apps en production'),
    name: 'Pro',
    price: l('$25', '15 000 XAF'),
    period: l('/ month', '/ mois'),
    desc: l(
      'For indie hackers and growing customer-facing applications.',
      'Pour les développeurs indépendants et les applications en croissance.',
    ),
    descClass: '',
    features: l(
      ['2M requests / day', '50 GB storage', '10,000 concurrent conns', 'Custom domains', '24h support SLA'],
      ['2M requêtes / jour', '50 Go de stockage', '10 000 connexions simultanées', 'Domaines personnalisés', 'Support SLA 24h'],
    ),
    cta: l('Deploy Pro', 'Déployer Pro'),
    featured: false,
  },
  {
    label: l('High Scale', 'Haute charge'),
    name: 'Business',
    price: l('$99', '59 400 XAF'),
    period: l('/ month', '/ mois'),
    desc: l(
      'Mission critical real-time apps with dedicated capacity.',
      'Applications temps réel critiques avec capacité dédiée.',
    ),
    descClass: '',
    features: l(
      ['10M requests / day', '250 GB storage', 'Unlimited connections', 'Dedicated priority queues', '1h urgent SLA'],
      ['10M requêtes / jour', '250 Go de stockage', 'Connexions illimitées', 'Files prioritaires dédiées', 'SLA urgence 1h'],
    ),
    cta: l('Get Business', 'Choisir Business'),
    featured: true,
  },
  {
    label: l('Custom Infrastructure', 'Infrastructure sur mesure'),
    name: 'Enterprise',
    price: l('Custom', 'Sur devis'),
    period: '',
    desc: l(
      'Dedicated Kubernetes nodes, compliance isolation, and custom contracts.',
      'Nœuds Kubernetes dédiés, isolation de conformité et contrats sur mesure.',
    ),
    descClass: '',
    features: l(
      ['Dedicated Rust clusters', 'SOC2 Type II & HIPAA', '99.99% uptime guarantee', 'Dedicated Slack engineer'],
      ['Clusters Rust dédiés', 'Conformité & DPA/BAA', 'SLA disponibilité 99,99 %', 'Ingénieur dédié'],
    ),
    cta: l('Contact Sales', 'Contacter les ventes'),
    featured: false,
  },
])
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
              <span class="font-label-caps text-label-caps uppercase tracking-wider text-amber-spark">{{ l('v1.5 Now Available', 'v1.5 Disponible') }}</span>
              <span class="text-steel-accent">•</span>
              <span class="font-label-caps text-label-caps uppercase tracking-wider text-text-muted">{{ l('100% Rust Engine', 'Moteur 100 % Rust') }}</span>
              <span class="text-steel-accent">•</span>
              <span class="font-label-caps text-label-caps uppercase tracking-wider text-text-primary">Open-Source</span>
            </div>

            <h1 class="mb-space-md font-display text-display-mobile font-extrabold leading-none tracking-tight text-text-primary sm:text-display">
              {{ l('Your backend,', 'Votre backend,') }} <br>
              <span class="bg-gradient-to-r from-rust-light via-rust-core to-amber-spark bg-clip-text text-transparent">{{ l('forged in Rust.', 'forgé en Rust.') }}</span>
            </h1>

            <p class="mb-space-xl max-w-xl font-body-lg text-body-lg text-text-muted">
              {{ l(
                'Auth, real-time database, push notifications, edge functions, cron jobs, storage and signed outbound webhooks — one SDK, zero servers. Free plan resets every day at midnight.',
                'Auth, base temps réel, push, edge functions, tâches cron et stockage — un seul SDK, zéro serveur à maintenir. Le plan gratuit se réinitialise chaque nuit à minuit.',
              ) }}
            </p>

            <div class="mb-space-2xl flex w-full flex-wrap items-center gap-space-md sm:w-auto">
              <a
                href="#pricing"
                class="inline-flex items-center justify-center gap-space-xs rounded bg-rust-core px-space-lg py-3 font-label-md text-label-md font-semibold tracking-wide text-on-primary-container shadow-[0_0_0_1px_#C0512F,0_8px_24px_-4px_rgba(192,81,47,0.4)] transition-all hover:bg-rust-light hover:shadow-[0_0_0_1px_#F2A65A,0_10px_28px_-2px_rgba(242,166,90,0.5)]"
              >
                <span>{{ l('Start building', 'Commencer maintenant') }}</span>
                <span>→</span>
              </a>
              <NuxtLink
                to="/self-hosted"
                class="inline-flex items-center justify-center gap-space-xs rounded border border-steel-accent bg-charcoal-surface/80 px-space-lg py-3 font-label-md text-label-md font-medium tracking-wide text-text-primary transition-colors hover:border-rust-core hover:bg-charcoal-surface"
              >
                <span class="text-text-muted">▌_</span>
                <span>{{ l('Self-host it', 'Auto-héberger') }}</span>
              </NuxtLink>
            </div>

            <div class="grid w-full max-w-lg grid-cols-3 gap-space-md border-t border-steel-accent/60 pt-space-md">
              <div>
                <div class="flex items-center gap-1 font-headline-sm text-headline-sm font-bold text-text-primary">
                  <span>&lt; 1ms</span>
                  <span class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
                </div>
                <div class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Sync latency', 'Latence synchro') }}</div>
              </div>
              <div>
                <div class="font-headline-sm text-headline-sm font-bold text-text-primary">{{ l('Zero', 'Zéro') }}</div>
                <div class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Memory leaks', 'Fuite mémoire') }}</div>
              </div>
              <div>
                <div class="font-headline-sm text-headline-sm font-bold text-text-primary">Apache 2.0</div>
                <div class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Permissive / MIT', 'Permissive / MIT') }}</div>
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
          <span class="mb-space-xs font-label-caps text-label-caps uppercase tracking-widest text-amber-spark">{{ l('Engine Specs', 'Spécifications Moteur') }}</span>
          <h2 class="font-headline-lg text-headline-lg font-bold tracking-tight text-text-primary">
            {{ l('Everything a modern stack demands, forged in raw memory safety.', 'Tout ce qu’exige une stack moderne, forgé avec la sûreté mémoire de Rust.') }}
          </h2>
          <p class="mt-space-sm font-body-md text-body-md text-text-muted">
            {{ l('Zero garbage collection pauses. Native async I/O. Built for developers who refuse to compromise on latency.', 'Aucune pause de garbage collector. E/S asynchrones natives. Conçu pour les développeurs qui refusent tout compromis sur la latence.') }}
          </p>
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
          <span class="mb-space-xs font-label-caps text-label-caps uppercase tracking-widest text-rust-light">{{ l('Simple Integration', 'Intégration Simple') }}</span>
          <h2 class="font-headline-lg text-headline-lg font-bold tracking-tight text-text-primary">{{ l('How it works', 'Comment ça fonctionne') }}</h2>
          <p class="mt-space-sm font-body-md text-body-md text-text-muted">
            {{ l('Up and running in three commands. Watch events stream instantly across connected browser windows.', 'Opérationnel en trois commandes. Observez vos événements se diffuser instantanément entre clients connectés.') }}
          </p>
        </div>

        <div class="mb-space-2xl grid grid-cols-1 gap-gutter md:grid-cols-3">
          <div v-for="s in steps" :key="s.num" class="relative rounded-lg border border-steel-accent bg-charcoal-surface p-space-lg">
            <div class="absolute -top-3 left-4 rounded bg-rust-core px-2 py-0.5 font-code-inline text-xs font-bold text-on-primary-container">{{ s.num }}</div>
            <h4 class="mt-1 mb-1 font-headline-sm text-headline-sm font-semibold text-text-primary">{{ s.title }}</h4>
            <p class="mb-space-md font-body-sm text-body-sm text-text-muted">{{ s.desc }}</p>
            <div class="overflow-x-auto rounded border border-steel-accent/50 bg-code-surface p-2 font-code-inline text-[12px] text-amber-spark">{{ s.cmd }}</div>
          </div>
        </div>

        <!-- Twin Browser Live Sync Visual -->
        <div class="rounded-xl border border-steel-accent bg-charcoal-base p-space-md shadow-2xl">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-steel-accent/40 pb-space-sm text-xs text-text-muted">
            <div class="flex items-center gap-space-sm">
              <span class="h-2 w-2 animate-ping rounded-full bg-amber-spark" />
              <span class="font-label-caps text-label-caps font-bold uppercase tracking-wider text-amber-spark">{{ l('Live Bi-Directional WebSocket Sync', 'Synchro WebSocket Bidirectionnelle en Direct') }}</span>
            </div>
            <span class="font-code-inline text-[11px] text-text-muted">Channel: ws://localhost:8080/v1/realtime</span>
          </div>
          <div class="mt-space-md grid grid-cols-1 gap-space-md md:grid-cols-2">
            <div v-for="c in 2" :key="c" class="overflow-hidden rounded-lg border border-steel-accent bg-charcoal-surface">
              <div class="flex items-center justify-between border-b border-steel-accent/60 bg-code-surface px-space-sm py-1.5">
                <div class="flex items-center gap-1.5">
                  <span class="inline-block h-2.5 w-2.5 rounded-full bg-steel-accent" />
                  <span class="inline-block h-2.5 w-2.5 rounded-full bg-steel-accent" />
                  <span class="inline-block h-2.5 w-2.5 rounded-full bg-steel-accent" />
                  <span class="ml-2 font-label-md text-label-md text-xs text-text-muted">Client {{ c }} ({{ c === 1 ? 'Chrome • US-East' : 'Safari • EU-West' }})</span>
                </div>
                <span class="rounded border border-rust-core/30 bg-rust-core/20 px-1.5 py-0.5 font-code-inline text-[10px] text-rust-light">{{ l('Synced 2ms ago', 'Sync il y a 2ms') }}</span>
              </div>
              <div class="space-y-space-xs p-space-md">
                <div class="mb-2 font-label-caps text-xs uppercase text-text-muted">Collection: "todos"</div>
                <div
                  v-for="item in todos"
                  :key="item.id"
                  class="flex items-center justify-between rounded p-2 text-sm"
                  :class="item.fresh
                    ? 'border border-rust-core/80 shadow-[0_0_12px_rgba(192,81,47,0.2)]'
                    : 'border border-steel-accent/40 bg-code-surface'"
                >
                  <div class="flex items-center gap-2">
                    <span v-if="item.done" class="font-code-inline text-[18px] text-amber-spark">☑</span>
                    <span v-else class="inline-block h-3.5 w-3.5 rounded border border-amber-spark" />
                    <span class="font-body-md text-body-md text-text-primary" :class="item.done ? 'line-through opacity-70' : ''">{{ item.text }}</span>
                  </div>
                  <span v-if="item.fresh" class="animate-pulse font-code-inline text-[11px] font-bold text-amber-spark">{{ l('JUST UPDATED', 'MIS À JOUR') }}</span>
                  <span v-else class="font-code-inline text-[11px] text-text-muted">id: {{ item.id }}</span>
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
          <span class="mb-space-xs font-label-caps text-label-caps uppercase tracking-widest text-amber-spark">{{ l('Migration Path', 'Migration Rapide') }}</span>
          <h2 class="font-headline-lg text-headline-lg font-bold tracking-tight text-text-primary">{{ l('Switch in minutes. Run 10x faster.', 'Migrez en quelques minutes. Tournez 10x plus vite.') }}</h2>
          <p class="mt-space-sm font-body-md text-body-md text-text-muted">
            {{ l('Familiar mental model, zero lock-in, and 1/5th the memory consumption. Corten provides seamless API parity for effortless refactoring.', 'Modèle mental familier, zéro verrouillage fournisseur et une empreinte mémoire divisée par 5.') }}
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
              <span>{{ l('High payload (~72KB gzipped)', 'Bundle lourd (~72 Ko gzip)') }}</span>
              <span class="font-medium text-error">{{ l('Proprietary Lock-in', 'Verrouillage propriétaire') }}</span>
            </div>
          </div>

          <!-- Corten -->
          <div class="flex flex-col justify-between overflow-hidden rounded-lg border-2 border-rust-core bg-code-surface shadow-[0_0_24px_rgba(192,81,47,0.2)]">
            <div>
              <div class="flex items-center justify-between border-b border-steel-accent bg-charcoal-surface px-space-md py-2.5">
                <span class="font-headline-sm text-sm font-semibold text-text-primary">Corten SDK</span>
                <span class="rounded border border-rust-core bg-rust-core/30 px-2 py-0.5 font-label-caps text-[11px] font-semibold text-amber-spark">{{ l('NATIVE RUST BACKEND', 'BACKEND RUST NATIF') }}</span>
              </div>
              <pre class="overflow-x-auto p-space-md font-code-inline text-[13px] leading-relaxed text-on-surface"><code><span class="text-text-muted">// Clean, unified, single import</span>
<span class="font-semibold text-rust-light">import</span> { init } <span class="font-semibold text-rust-light">from</span> <span class="text-amber-spark">'@corten/sdk'</span>;

<span class="font-semibold text-rust-light">const</span> app = <span class="text-text-primary">init</span>({ url: <span class="text-amber-spark">'http://localhost:8080'</span>, apiKey });

<span class="text-text-muted">// Fluent chainable collection API</span>
<span class="font-semibold text-rust-light">await</span> app.db.<span class="text-text-primary">collection</span>(<span class="text-amber-spark">'tasks'</span>).<span class="text-text-primary">add</span>({
  title: <span class="text-amber-spark">'Deploy'</span>,
  done: <span class="text-rust-light">false</span>
});

<span class="text-text-muted">// Sub-millisecond reactive subscriptions</span>
app.db.<span class="text-text-primary">collection</span>(<span class="text-amber-spark">'tasks'</span>).<span class="text-text-primary">onSnapshot</span>((docs) => {
  <span class="text-text-primary">render</span>(docs);
});</code></pre>
            </div>
            <div class="flex justify-between border-t border-steel-accent bg-charcoal-base px-space-md py-2 font-body-sm text-xs text-text-primary">
              <span class="font-medium text-amber-spark">{{ l('Zero runtime dependencies', 'Zéro dépendance runtime') }}</span>
              <span class="font-medium text-amber-spark">{{ l('Open Source & Self-Hostable', 'Open Source & Auto-hébergeable') }}</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- PRICING OVERVIEW -->
    <section id="pricing" class="relative w-full border-t border-steel-accent/60 bg-surface-container-lowest py-space-3xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="mx-auto mb-space-2xl flex max-w-xl flex-col items-center text-center">
          <span class="mb-space-xs font-label-caps text-label-caps uppercase tracking-widest text-amber-spark">{{ l('Simple & Predictable', 'Simple & Prévisible') }}</span>
          <h2 class="font-headline-lg text-headline-lg font-bold tracking-tight text-text-primary">{{ l('Fair pricing, forged for builders', 'Des tarifs justes, pensés pour bâtir') }}</h2>
          <p class="mt-space-sm font-body-md text-body-md text-text-muted">
            {{ l('Zero hidden egress spikes. The free tier automatically resets every single midnight UTC.', 'Aucune mauvaise surprise de bande passante. Le palier gratuit se réinitialise automatiquement chaque nuit à minuit UTC.') }}
          </p>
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
              {{ l('Most Popular', 'Populaire') }}
            </span>
            <div>
              <div class="mb-1 font-label-caps text-label-caps uppercase" :class="p.featured ? 'text-rust-light' : 'text-text-muted'">{{ p.label }}</div>
              <h3 class="font-headline-md text-headline-md font-bold text-text-primary">{{ p.name }}</h3>
              <div class="mt-space-sm mb-space-md flex flex-wrap items-baseline gap-1">
                <span class="text-2xl font-extrabold text-text-primary">{{ p.price }}</span>
                <span v-if="p.period" class="text-xs text-text-muted">{{ p.period }}</span>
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
                <span class="rounded border border-steel-accent bg-charcoal-surface px-2 py-0.5 font-label-caps text-label-caps uppercase text-amber-spark">{{ l('100% Free Forever', '100 % Gratuit à vie') }}</span>
                <span class="font-headline-sm text-sm text-text-muted">{{ l('Apache 2.0 / MIT Licensed', 'Licence Apache 2.0 / MIT') }}</span>
              </div>
              <h3 class="mb-space-xs font-headline-lg text-headline-lg font-bold text-text-primary">{{ l('Self-Hosted Community Edition', 'Édition Community Auto-hébergée') }}</h3>
              <p class="mb-space-md max-w-xl font-body-md text-body-md text-text-muted">
                {{ l(
                  'Complete data sovereignty on your own metal or cloud instance. Deploy the entire Corten stack with a single Docker command — zero telemetry, zero call-homes.',
                  'Souveraineté totale de vos données sur vos propres serveurs ou VPS. Déployez toute la stack Corten avec une seule commande Docker — zéro télémétrie, zéro appel externe.',
                ) }}
              </p>
              <div class="flex flex-wrap items-center gap-space-md">
                <div class="flex items-center gap-2 font-body-sm text-xs text-text-muted">
                  <span class="font-code-inline text-amber-spark">▧</span>
                  <span>{{ l('Single static Rust binary', 'Binaire Rust statique unique') }}</span>
                </div>
                <div class="flex items-center gap-2 font-body-sm text-xs text-text-muted">
                  <span class="font-code-inline text-amber-spark">◫</span>
                  <span>{{ l('PostgreSQL 16 + MinIO / S3', 'PostgreSQL 16 + MinIO / S3') }}</span>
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
                  <div class="text-text-muted"># {{ l('Spin up Corten locally', 'Lancer Corten en local') }}</div>
                  <div class="text-amber-spark">$ docker compose up -d</div>
                  <div class="pt-1 text-[12px] text-text-muted">[+] Running 3/3</div>
                  <div class="text-[12px] text-on-surface-variant">  ✔ Container corten-postgres Healthy</div>
                  <div class="text-[12px] text-rust-light">  ✔ Container corten-server Started (0.2s)</div>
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
            <span class="mb-space-xs inline-block font-label-caps text-label-caps uppercase tracking-widest text-amber-spark">{{ l('Transparent Infrastructure', 'Infrastructure Transparente') }}</span>
            <h2 class="mb-space-md font-headline-lg text-headline-lg font-bold tracking-tight text-text-primary">
              {{ l('Built by engineers, inspectable down to every syscall.', 'Conçu par des ingénieurs, auditable jusqu’au dernier appel système.') }}
            </h2>
            <p class="mb-space-lg font-body-md text-body-md text-text-muted">
              {{ l(
                "No proprietary black boxes. Corten's core engine is 100% written in Rust for deterministic latency, zero garbage collection thrashing, and unyielding crash-free reliability.",
                'Aucune boîte noire propriétaire. Le moteur Corten est écrit à 100 % en Rust pour une latence déterministe, sans pause GC et d’une fiabilité sans faille.',
              ) }}
            </p>
            <div class="mb-space-lg flex flex-wrap items-center gap-space-sm">
              <a href="https://github.com/yannick20/corten-backend" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 rounded border border-steel-accent bg-charcoal-surface px-space-md py-1.5 transition-colors hover:border-rust-core">
                <span class="font-code-inline text-amber-spark">★</span>
                <span class="font-code-inline text-xs font-semibold text-text-primary">corten-backend</span>
              </a>
              <div class="inline-flex items-center gap-2 rounded border border-steel-accent bg-charcoal-surface px-space-md py-1.5 text-text-muted">
                <span class="font-code-inline">✓</span>
                <span class="font-code-inline text-xs">Apache 2.0 / MIT</span>
              </div>
              <a href="https://github.com/yannick20/corten-cli" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 rounded border border-steel-accent bg-charcoal-surface px-space-md py-1.5 text-text-muted transition-colors hover:border-rust-core hover:text-text-primary">
                <span class="font-code-inline">&gt;_</span>
                <span class="font-code-inline text-xs">corten-cli</span>
              </a>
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
                <span class="font-code-inline text-[11px] text-text-muted">corten-cli v0.1.0</span>
              </div>
              <div class="select-all overflow-x-auto p-space-lg font-code-inline text-[13px] leading-relaxed">
                <div class="text-text-muted"># {{ l('1. Install the official Corten CLI binary', '1. Installer le binaire officiel Corten CLI') }}</div>
                <div class="mt-1 text-text-primary">$ curl -fsSL https://raw.githubusercontent.com/yannick20/corten-cli/main/install.sh | sh</div>
                <div class="text-xs text-text-muted">&gt; Installed corten to ~/.local/bin/corten</div>
                <div class="mt-4 text-text-muted"># {{ l('2. Sign in and verify your server', '2. Se connecter et vérifier le serveur') }}</div>
                <div class="mt-1 text-text-primary">$ corten login --url http://localhost:8080 &amp;&amp; corten status</div>
                <div class="mt-2 text-rust-light">[✓] server http://localhost:8080 is healthy (ok)</div>
                <div class="text-amber-spark">[✓] WebSocket hub ready on ws://localhost:8080/v1/realtime</div>
                <div class="mt-2 flex items-center gap-2 text-on-surface">
                  <span class="h-2 w-2 animate-ping rounded-full bg-amber-spark" />
                  <span>{{ l('Ready for incoming connections.', 'Prêt à recevoir les connexions.') }}</span>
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
          {{ l('Ready to forge your next project?', 'Prêt à forger votre prochain projet ?') }}
        </h2>
        <p class="mb-space-xl max-w-lg font-body-lg text-body-lg text-text-muted">
          {{ l(
            'Join developers building scalable, real-time apps without cloud lock-in. Free daily sandbox resets at midnight.',
            'Rejoignez les développeurs qui bâtissent des applications temps réel scalables sans verrouillage Cloud. Quota gratuit réinitialisé chaque nuit.',
          ) }}
        </p>
        <div class="flex flex-wrap items-center justify-center gap-space-md">
          <NuxtLink to="/pricing" class="inline-flex items-center justify-center rounded bg-rust-core px-space-xl py-3 font-label-md text-label-md font-semibold tracking-wide text-on-primary-container shadow-[0_0_0_1px_#C0512F,0_8px_24px_-4px_rgba(192,81,47,0.4)] transition-all hover:bg-rust-light hover:shadow-[0_0_0_1px_#F2A65A,0_10px_28px_-2px_rgba(242,166,90,0.5)]">
            {{ l('Start Free Today', 'Démarrer gratuitement') }}
          </NuxtLink>
          <NuxtLink to="/docs" class="inline-flex items-center justify-center rounded border border-steel-accent bg-charcoal-surface px-space-lg py-3 font-label-md text-label-md font-medium text-text-primary transition-colors hover:bg-charcoal-surface/80">
            {{ l('Read Documentation', 'Lire la documentation') }}
          </NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>
