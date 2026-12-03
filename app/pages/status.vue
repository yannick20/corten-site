<script setup lang="ts">
const { l } = useI18n()

useHead({ title: computed(() => l('System Status & Uptime — Corten', 'État du système & disponibilité — Corten')) })

interface ServiceStatus {
  name: string
  tag: string
  uptime: string
  degradedDays: number[]
}

const services = computed<ServiceStatus[]>(() => [
  {
    name: l('Real-Time Database Engine', 'Moteur de base de données temps réel'),
    tag: 'PostgreSQL 16 / JSONB',
    uptime: '99.998%',
    degradedDays: [14],
  },
  {
    name: l('WebSocket Hub & Presence', 'WebSocket Hub & présence'),
    tag: 'LISTEN/NOTIFY · TLS 1.3',
    uptime: '99.999%',
    degradedDays: [42],
  },
  {
    name: l('Authentication & OAuth 2.0', 'Authentification & OAuth 2.0'),
    tag: 'Argon2id · JWT · OAuth',
    uptime: '100.00%',
    degradedDays: [],
  },
  {
    name: l('Encrypted Storage & S3', 'Stockage chiffré & S3'),
    tag: 'AES-256-GCM · HMAC URLs',
    uptime: '99.995%',
    degradedDays: [28, 61],
  },
  {
    name: l('Push Notifications Dispatcher', 'Répartiteur de notifications push'),
    tag: 'APNs / FCM / VAPID · SKIP LOCKED',
    uptime: '99.991%',
    degradedDays: [77],
  },
  {
    name: l('Edge Functions Runtime', 'Runtime des Edge Functions'),
    tag: l('Boa sandbox · Cloud only', 'Sandbox Boa · Cloud uniquement'),
    uptime: '99.997%',
    degradedDays: [],
  },
  {
    name: l('Cron Scheduler Worker', 'Worker de planification Cron'),
    tag: l('SKIP LOCKED · 5s tick', 'SKIP LOCKED · tick 5 s'),
    uptime: '100.00%',
    degradedDays: [],
  },
  {
    name: l('Control Plane & Developer Console', 'Control Plane & Console développeur'),
    tag: 'app.corten.dev',
    uptime: '100.00%',
    degradedDays: [],
  },
])

const regions = computed(() => [
  {
    code: 'eu-central-1',
    city: l('Frankfurt, DE', 'Francfort, DE'),
    rtt: '1.1 ms',
    nodes: l('12/12 Nodes', '12/12 nœuds'),
    path: 'M0 30 L25 26 L50 28 L75 18 L100 22 L125 14 L150 19 L175 12 L200 15',
  },
  {
    code: 'us-east-1',
    city: l('Virginia, US', 'Virginie, US'),
    rtt: '1.4 ms',
    nodes: l('16/16 Nodes', '16/16 nœuds'),
    path: 'M0 24 L25 29 L50 21 L75 25 L100 16 L125 20 L150 14 L175 18 L200 13',
  },
  {
    code: 'ap-northeast-1',
    city: l('Tokyo, JP', 'Tokyo, JP'),
    rtt: '1.8 ms',
    nodes: l('8/8 Nodes', '8/8 nœuds'),
    path: 'M0 28 L25 22 L50 26 L75 20 L100 24 L125 17 L150 21 L175 15 L200 18',
  },
])

const days = Array.from({ length: 90 }, (_, i) => i)

const subscribedToast = ref(false)
const probeCommand = 'curl -fsS https://api.corten.dev/healthz'
const copiedProbe = ref(false)

async function copyProbe() {
  await navigator.clipboard.writeText(probeCommand)
  copiedProbe.value = true
  setTimeout(() => (copiedProbe.value = false), 2000)
}
</script>

<template>
  <div class="flex w-full flex-col">
    <!-- 1. Hero / Global Status Banner -->
    <section class="w-full bg-surface-container-lowest py-space-2xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="flex flex-col justify-between gap-space-xl lg:flex-row lg:items-end">
          <div class="max-w-2xl space-y-space-md">
            <div class="font-label-caps text-label-caps uppercase tracking-widest text-text-muted">
              {{ l('INFRASTRUCTURE / STATUS & UPTIME', 'INFRASTRUCTURE / ÉTAT & DISPONIBILITÉ') }}
            </div>
            <div class="inline-flex items-center gap-space-sm rounded-full bg-surface-container px-space-md py-1.5 shadow-sm">
              <span class="h-2 w-2 animate-pulse rounded-full bg-amber-spark" />
              <span class="font-label-caps text-label-caps uppercase text-amber-spark">
                {{ l('ALL SYSTEMS OPERATIONAL • 99.995% UPTIME (90D)', 'TOUS LES SYSTÈMES OPÉRATIONNELS • 99,995 % DE DISPONIBILITÉ (90 J)') }}
              </span>
            </div>
            <h1 class="font-display text-display-mobile tracking-tight text-text-primary sm:text-display">
              {{ l('System Status & Uptime', 'État du système & disponibilité') }}
            </h1>
            <p class="font-body-lg text-body-lg text-text-muted">
              {{ l('Real-time health across Corten\'s Rust API clusters, PostgreSQL LISTEN/NOTIFY WebSocket hubs, encrypted S3 storage, and Push notification workers.', 'Santé en temps réel des clusters d\'API Rust de Corten, des hubs WebSocket PostgreSQL LISTEN/NOTIFY, du stockage S3 chiffré et des workers de notifications push.') }}
            </p>
          </div>

          <div class="flex shrink-0 flex-wrap items-center gap-space-md">
            <button
              type="button"
              class="inline-flex cursor-pointer items-center gap-space-sm rounded bg-rust-core px-space-lg py-3 font-label-md text-label-md font-semibold text-on-primary-container shadow-md transition-all hover:bg-rust-light"
              @click="subscribedToast = true"
            >
              <span>🔔</span>
              <span>{{ l('Subscribe to Updates', 'S’abonner aux mises à jour') }}</span>
            </button>
            <a
              href="#health-probe"
              class="inline-flex items-center gap-space-sm rounded bg-charcoal-surface px-space-lg py-3 font-label-md text-label-md font-medium text-text-primary shadow-sm transition-colors hover:bg-surface-container-high"
            >
              <span class="text-amber-spark">&gt;_</span>
              <span>{{ l('Health Probe (/healthz)', 'Sonde de santé (/healthz)') }}</span>
            </a>
          </div>
        </div>

        <!-- Subscribe Feedback Banner -->
        <div
          v-if="subscribedToast"
          class="mt-space-lg flex items-center justify-between gap-space-md rounded-lg bg-surface-container p-space-md shadow-md"
        >
          <div class="flex items-center gap-space-sm">
            <span class="font-code-inline text-[18px] text-amber-spark">✓</span>
            <span class="font-body-md text-body-md text-text-primary">{{ l('Subscribed to real-time status incidents and maintenance digests.', 'Abonnement confirmé aux incidents de statut en temps réel et aux récapitulatifs de maintenance.') }}</span>
          </div>
          <button
            type="button"
            class="cursor-pointer font-label-caps text-label-caps uppercase text-text-muted hover:text-text-primary"
            @click="subscribedToast = false"
          >
            {{ l('Dismiss', 'Fermer') }}
          </button>
        </div>
      </div>
    </section>

    <!-- 2. 01 // Core Services & Regional Clusters -->
    <section class="w-full py-space-3xl">
      <div class="mx-auto max-w-[1200px] space-y-space-xl px-margin">
        <div class="flex flex-col justify-between gap-space-md sm:flex-row sm:items-end">
          <div class="space-y-space-xs">
            <div class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('01 // TELEMETRY', '01 // TÉLÉMÉTRIE') }}</div>
            <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Core Services & Regional Clusters', 'Services essentiels & clusters régionaux') }}</h2>
          </div>
          <div class="flex items-center gap-space-lg font-label-caps text-label-caps uppercase text-text-muted">
            <span class="flex items-center gap-space-xs">
              <span class="h-2 w-2 rounded-sm bg-amber-spark" />
              {{ l('Operational', 'Opérationnel') }}
            </span>
            <span class="flex items-center gap-space-xs">
              <span class="h-2 w-2 rounded-sm bg-rust-light" />
              {{ l('Degraded', 'Dégradé') }}
            </span>
          </div>
        </div>

        <div class="flex flex-col gap-space-md">
          <div
            v-for="svc in services"
            :key="svc.name"
            class="space-y-space-md rounded-xl bg-surface-container-low p-space-lg shadow-sm transition-colors hover:bg-surface-container"
          >
            <div class="flex flex-col justify-between gap-space-sm sm:flex-row sm:items-center">
              <div class="flex flex-wrap items-center gap-space-sm">
                <span class="font-headline-sm text-headline-sm text-text-primary">{{ svc.name }}</span>
                <span class="rounded bg-code-surface px-space-sm py-0.5 font-code-inline text-code-inline text-text-muted">{{ svc.tag }}</span>
              </div>
              <div class="flex items-center gap-space-md">
                <span class="font-code-inline text-code-inline text-text-primary">{{ svc.uptime }}</span>
                <span class="inline-flex items-center gap-1.5 rounded-full bg-code-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-amber-spark">
                  <span class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
                  {{ l('Operational', 'Opérationnel') }}
                </span>
              </div>
            </div>

            <!-- 90-day uptime bars -->
            <div class="flex h-8 w-full items-center gap-[2px]">
              <div
                v-for="d in days"
                :key="d"
                class="h-full flex-1 rounded-sm transition-colors"
                :class="svc.degradedDays.includes(d)
                  ? 'bg-rust-light hover:bg-amber-spark'
                  : 'bg-amber-spark/80 hover:bg-amber-spark'"
                :title="svc.degradedDays.includes(d)
                  ? l(`Day -${90 - d}: Minor latency spike (Resolved)`, `Jour -${90 - d} : pic de latence mineur (résolu)`)
                  : l(`Day -${90 - d}: 100% Operational`, `Jour -${90 - d} : 100 % opérationnel`)"
              />
            </div>

            <div class="flex items-center justify-between font-body-sm text-body-sm text-text-muted">
              <span>{{ l('90 days ago', 'Il y a 90 jours') }}</span>
              <span>{{ l('Today', 'Aujourd’hui') }}</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 3. 02 // Global Edge Latency & Regional Health -->
    <section class="w-full bg-surface-container-lowest py-space-2xl">
      <div class="mx-auto max-w-[1200px] space-y-space-xl px-margin">
        <div class="space-y-space-xs">
          <div class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('02 // REGIONAL CLUSTERS', '02 // CLUSTERS RÉGIONAUX') }}</div>
          <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Global Edge Latency & Regional Health', 'Latence edge mondiale & santé régionale') }}</h2>
        </div>

        <div class="grid grid-cols-1 gap-gutter md:grid-cols-3">
          <div
            v-for="region in regions"
            :key="region.code"
            class="flex flex-col justify-between gap-space-lg rounded-xl bg-surface-container p-space-lg shadow-md"
          >
            <div class="flex items-start justify-between gap-space-sm">
              <div>
                <div class="font-code-inline text-code-inline text-text-primary">{{ region.code }}</div>
                <div class="font-body-sm text-body-sm text-text-muted">{{ region.city }}</div>
              </div>
              <span class="inline-flex items-center gap-1.5 rounded-full bg-code-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-amber-spark">
                <span class="h-1.5 w-1.5 rounded-full bg-amber-spark" />
                {{ l('Operational', 'Opérationnel') }}
              </span>
            </div>

            <div class="h-12 w-full text-amber-spark">
              <svg class="h-full w-full overflow-visible" fill="none" viewBox="0 0 200 40">
                <path :d="region.path" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" />
              </svg>
            </div>

            <div class="grid grid-cols-2 gap-space-md pt-space-sm">
              <div>
                <div class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('p99 API RTT', 'RTT API p99') }}</div>
                <div class="font-headline-md text-headline-md text-text-primary">{{ region.rtt }}</div>
              </div>
              <div>
                <div class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Cluster Capacity', 'Capacité du cluster') }}</div>
                <div class="font-headline-md text-headline-md text-text-primary">{{ region.nodes }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 4. 03 // Incident History & Maintenance Log -->
    <section class="w-full py-space-3xl">
      <div class="mx-auto max-w-[1200px] space-y-space-xl px-margin">
        <div class="space-y-space-xs">
          <div class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('03 // AUDIT LOG', '03 // JOURNAL D’AUDIT') }}</div>
          <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Incident History & Maintenance Log', 'Historique des incidents & journal de maintenance') }}</h2>
        </div>

        <div class="flex flex-col gap-space-lg">
          <!-- Today -->
          <div class="flex flex-col justify-between gap-space-md rounded-xl bg-surface-container-low p-space-lg shadow-sm sm:flex-row sm:items-center">
            <div class="space-y-space-xs">
              <div class="font-code-inline text-code-inline text-amber-spark">{{ l('Today', 'Aujourd’hui') }}</div>
              <div class="font-body-md text-body-md text-text-muted">{{ l('No incidents reported across all regional clusters.', 'Aucun incident signalé sur l’ensemble des clusters régionaux.') }}</div>
            </div>
            <span class="self-start rounded bg-code-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-muted sm:self-center">{{ l('Nominal', 'Nominal') }}</span>
          </div>

          <!-- Incident 1 -->
          <div class="space-y-space-sm rounded-xl bg-surface-container-low p-space-lg shadow-sm">
            <div class="flex flex-wrap items-center justify-between gap-space-sm">
              <div class="font-code-inline text-code-inline text-text-primary">{{ l('Nov 24, 2026', '24 nov. 2026') }}</div>
              <span class="rounded bg-code-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-rust-light">{{ l('Resolved', 'Résolu') }}</span>
            </div>
            <p class="font-body-md text-body-md text-text-primary">
              {{ l('Elevated p99 latency on Push Notifications APNs gateway (eu-central-1).', 'Latence p99 élevée sur la passerelle APNs des notifications push (eu-central-1).') }}
            </p>
            <div class="flex flex-wrap items-center gap-space-lg font-body-sm text-body-sm text-text-muted">
              <span>{{ l('Duration: 11 minutes', 'Durée : 11 minutes') }}</span>
              <span>{{ l('Root cause: upstream HTTP/2 connection pool rotation', 'Cause racine : rotation du pool de connexions HTTP/2 en amont') }}</span>
            </div>
          </div>

          <!-- Maintenance -->
          <div class="space-y-space-sm rounded-xl bg-surface-container-low p-space-lg shadow-sm">
            <div class="flex flex-wrap items-center justify-between gap-space-sm">
              <div class="font-code-inline text-code-inline text-text-primary">{{ l('Nov 15, 2026', '15 nov. 2026') }}</div>
              <span class="rounded bg-code-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-amber-spark">{{ l('Completed', 'Terminée') }}</span>
            </div>
            <p class="font-body-md text-body-md text-text-primary">
              {{ l('Scheduled', 'Mise à jour glissante planifiée de') }} <code class="font-code-inline text-amber-spark">corten-server</code> {{ l('rolling upgrade (v1.0.0) with automatic PostgreSQL migrations.', '(v1.0.0) avec migrations PostgreSQL automatiques.') }}
            </p>
            <div class="flex flex-wrap items-center gap-space-lg font-body-sm text-body-sm text-text-muted">
              <span>{{ l('Impact: 0 ms read downtime', 'Impact : 0 ms d’interruption des lectures') }}</span>
              <span>{{ l('Scope: All regional clusters', 'Périmètre : tous les clusters régionaux') }}</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 5. Health Probe Footer Callout -->
    <section id="health-probe" class="w-full scroll-mt-24 pb-space-3xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="flex flex-col justify-between gap-space-md rounded-xl bg-code-surface p-space-lg shadow-xl sm:flex-row sm:items-center">
          <div class="flex min-w-0 items-center gap-space-md">
            <span class="shrink-0 font-code-inline text-[20px] text-amber-spark">&gt;_</span>
            <code class="truncate font-code-inline text-code-inline text-text-primary">$ {{ probeCommand }}</code>
          </div>
          <button
            type="button"
            class="inline-flex shrink-0 cursor-pointer items-center gap-space-xs rounded bg-charcoal-surface px-space-md py-2 font-label-md text-label-md transition-colors hover:bg-surface-container-high"
            :class="copiedProbe ? 'text-amber-spark' : 'text-text-primary'"
            @click="copyProbe"
          >
            <span>{{ copiedProbe ? l('✓ Copied', '✓ Copié') : l('Copy', 'Copier') }}</span>
          </button>
        </div>
      </div>
    </section>
  </div>
</template>
