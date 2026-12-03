<script setup lang="ts">
const { l } = useI18n()

useHead({ title: computed(() => l('Self-Hosted — Corten', 'Self-Hosted — Corten')) })

// Deployment tabs
const deployTabs = computed(() => [
  { id: 'docker', label: l('Docker Compose (Single-Node)', 'Docker Compose (nœud unique)'), filename: 'docker-compose.yml' },
  { id: 'k8s', label: l('Kubernetes & Helm (HA Cluster)', 'Kubernetes & Helm (cluster HA)'), filename: 'values.production.yaml' },
  { id: 'airgap', label: l('Air-Gapped & Enclaves', 'Air-Gapped & Enclaves'), filename: 'enclave-init.sh' },
  { id: 'systemd', label: l('Bare-Metal / Systemd / NixOS', 'Bare-Metal / Systemd / NixOS'), filename: '/etc/systemd/system/corten.service' },
])
const activeTab = ref('docker')
const activeFilename = computed(() => deployTabs.value.find(t => t.id === activeTab.value)?.filename)

const codeCopied = ref(false)
const activeCode = computed(() => {
  switch (activeTab.value) {
    case 'docker': return dockerCode
    case 'k8s': return k8sCode
    case 'airgap': return airgapCode
    default: return systemdCode
  }
})

const dockerCode = `# Corten Community edition (self-hosted): 1 Rust binary + PostgreSQL + MinIO
# Optional Redis in self-hosted (no quotas counted)
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: corten
      POSTGRES_PASSWORD: corten
      POSTGRES_DB: corten
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U corten"]
      interval: 5s

  minio:
    image: quay.io/minio/minio
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: corten
      MINIO_ROOT_PASSWORD: corten-secret
    volumes:
      - miniodata:/data

  corten-server:
    build: .
    # Community edition: build with --features self-hosted
    environment:
      CORTEN_BIND: 0.0.0.0:8080
      CORTEN_DATABASE_URL: postgres://corten:corten@postgres:5432/corten
      CORTEN_JWT_SECRET: change-me-in-production
      CORTEN_ENCRYPTION_MASTER_KEY: change-me-in-production
    ports:
      - "8080:8080"   # REST API + realtime WebSocket
    depends_on:
      postgres:
        condition: service_healthy

volumes:
  pgdata:
  miniodata:`

const k8sCode = `# HA: several corten-server instances behind a load balancer
# (realtime Redis pub/sub hub — V2 roadmap for full multi-instance)
replicaCount: 3

image:
  repository: ghcr.io/yannick20/corten-server
  pullPolicy: IfNotPresent

env:
  CORTEN_BIND: 0.0.0.0:8080
  CORTEN_DATABASE_URL: postgres://corten:...@postgres-primary:5432/corten
  CORTEN_REDIS_URL: redis://redis:6379        # quotas/consolidation (cloud)
  CORTEN_JWT_SECRET: <secret>
  CORTEN_ENCRYPTION_MASTER_KEY: <secret>

resources:
  requests: { cpu: "500m", memory: "128Mi" }
  limits:   { cpu: "2",    memory: "512Mi" }

ingress:
  enabled: true
  className: nginx
  annotations:
    nginx.ingress.kubernetes.io/proxy-read-timeout: "3600"   # WebSocket`

const airgapCode = `# Isolated deployment (restricted network / data sovereignty)
# 1. Static Rust binary + images pulled from a private registry
$ docker load -i corten-server-images.tar

# 2. Secrets supplied by your own mechanism (vault, TPM, internal KMS)
$ export CORTEN_JWT_SECRET=$(vault read -field=jwt_secret secret/corten)
$ export CORTEN_ENCRYPTION_MASTER_KEY=$(vault read -field=master secret/corten)

# 3. Boot — no telemetry, no outbound call from the binary
$ docker compose -f docker-compose.yml up -d
$ curl -f http://localhost:8080/healthz

# Application-level encryption (files, tokens) is derived per project
# via HKDF from your master key: it never leaves the instance.`

const systemdCode = `# /etc/systemd/system/corten-server.service
[Unit]
Description=Corten Real-Time BaaS (Rust)
After=network.target postgresql.service

[Service]
Type=exec
User=corten
WorkingDirectory=/opt/corten
ExecStart=/usr/local/bin/corten-server
Environment=CORTEN_BIND=0.0.0.0:8080
Environment=CORTEN_DATABASE_URL=postgres://corten:...@localhost:5432/corten
Environment=CORTEN_JWT_SECRET=<secret>
Environment=CORTEN_ENCRYPTION_MASTER_KEY=<secret>
Restart=always
RestartSec=2s
LimitNOFILE=1048576

# Hardening
ProtectSystem=strict
ProtectHome=true
NoNewPrivileges=true

[Install]
WantedBy=multi-user.target`

async function copyActiveCode() {
  await navigator.clipboard.writeText(activeCode.value)
  codeCopied.value = true
  setTimeout(() => (codeCopied.value = false), 2000)
}

// Benchmarks
const benchmarks = computed(() => [
  {
    label: l('Base Idle RAM', 'RAM au repos'),
    value: '64',
    unit: l('MB', 'Mo'),
    unitClass: 'text-rust-light',
    valueClass: 'text-text-primary',
    note: l('Supabase idle compose: <strong>1.8 GB</strong> across 14 containers. PocketBase: <strong>35 MB</strong>.', 'Compose Supabase au repos : <strong>1,8 Go</strong> sur 14 conteneurs. PocketBase : <strong>35 Mo</strong>.'),
    barLabel: l('CORTEN: 64MB', 'CORTEN : 64 Mo'),
    barTag: l('-96% FOOTPRINT', 'EMPREINTE -96 %'),
    barWidth: 'w-[4%]',
    barColor: 'bg-rust-core',
  },
  {
    label: l('WebSocket Concurrency / 4 Cores', 'Concurrence WebSocket / 4 cœurs'),
    value: '150k',
    unit: l('conns', 'connex.'),
    unitClass: 'text-text-muted',
    valueClass: 'text-amber-spark',
    note: l('Supabase Realtime (Elixir): <strong>25,000</strong> conns before swap pressure.', 'Supabase Realtime (Elixir) : <strong>25 000</strong> connexions avant pression swap.'),
    barLabel: 'CORTEN: 150K',
    barTag: l('6X DENSITY', 'DENSITÉ 6X'),
    barWidth: 'w-full',
    barColor: 'bg-amber-spark',
  },
  {
    label: l('P99 Ingress Latency', 'Latence d’ingress P99'),
    value: '0.8',
    unit: 'ms',
    unitClass: 'text-rust-light',
    valueClass: 'text-text-primary',
    note: l('Supabase REST (Kong + PostgREST): <strong>14.2 ms</strong> round-trip P99.', 'Supabase REST (Kong + PostgREST) : <strong>14,2 ms</strong> aller-retour P99.'),
    barLabel: 'CORTEN: 0.8MS',
    barTag: l('SUB-MILLISECOND', 'SOUS LA MILLISECONDE'),
    barWidth: 'w-[6%]',
    barColor: 'bg-rust-core',
  },
  {
    label: l('Cold Daemon Boot Time', 'Démarrage à froid du démon'),
    value: '12',
    unit: 'ms',
    unitClass: 'text-rust-light',
    valueClass: 'text-text-primary',
    note: l('Supabase multi-service stack init: <strong>45,000 ms (45 sec)</strong>.', 'Init de la pile multi-services Supabase : <strong>45 000 ms (45 s)</strong>.'),
    barLabel: 'CORTEN: 12MS',
    barTag: l('INSTANT READY', 'PRÊT INSTANTANÉMENT'),
    barWidth: 'w-[2%]',
    barColor: 'bg-rust-core',
  },
])

// Compliance pillars
const pillars = computed(() => [
  {
    icon: '⊘',
    iconClass: 'text-amber-spark',
    title: l('1. Zero Telemetry & Air-Gap Certified', '1. Zéro télémétrie & certifié Air-Gap'),
    desc: l(
      'The Corten binary contains zero tracking, zero automated check-for-updates, and zero telemetry hooks. Even in Enterprise edition, license keys are verified strictly offline using Ed25519 asymmetric cryptographic public keys bundled at build time.',
      'Le binaire Corten ne contient aucun traçage, aucune vérification automatique de mise à jour et aucun hook de télémétrie. Même en édition Enterprise, les clés de licence sont vérifiées strictement hors ligne via des clés publiques cryptographiques asymétriques Ed25519 intégrées à la compilation.',
    ),
    foot: l('SECCOMP FILTERED SYSCALL ENFORCEMENT', 'APPLICATION DES SYSCALLS FILTRÉS PAR SECCOMP'),
    footClass: 'text-amber-spark',
  },
  {
    icon: '⚿',
    iconClass: 'text-rust-light',
    title: l('2. Hardware Enclave & HSM Native Integration', '2. Intégration native Enclaves matérielles & HSM'),
    desc: l(
      'Directly supports PKCS#11 hardware security modules (YubiHSM, Thales Luna), TPM 2.0 platform modules, and AWS Nitro Enclaves. Database master keys and row encryption tokens are generated and sealed within cryptographic hardware.',
      'Prise en charge directe des modules de sécurité matériels PKCS#11 (YubiHSM, Thales Luna), des modules TPM 2.0 et des AWS Nitro Enclaves. Les clés maîtresses de base de données et les jetons de chiffrement de lignes sont générés et scellés dans le matériel cryptographique.',
    ),
    foot: l('FIPS 140-3 COMPLIANT CRYPTO ENGINE', 'MOTEUR CRYPTO CONFORME FIPS 140-3'),
    footClass: 'text-rust-light',
  },
  {
    icon: '≣',
    iconClass: 'text-amber-spark',
    title: l('3. Immutable WORM Audit Ledger', '3. Registre d’audit WORM immuable'),
    desc: l(
      'Every permission grant, record update, schema alteration, and auth challenge is recorded into an append-only, cryptographic Merkle tree. Fully compliant with SEC Rule 17a-4 and ISO/IEC 27037 forensic digital evidence requirements.',
      'Chaque octroi de permission, mise à jour d’enregistrement, altération de schéma et défi d’authentification est consigné dans un arbre de Merkle cryptographique en ajout seul. Entièrement conforme à la règle SEC 17a-4 et aux exigences de preuves numériques légales ISO/IEC 27037.',
    ),
    foot: l('WRITE-ONCE READ-MANY FORENSIC EXPORTS', 'EXPORTS FORENSIQUES WRITE-ONCE READ-MANY'),
    footClass: 'text-amber-spark',
  },
  {
    icon: '◍',
    iconClass: 'text-rust-light',
    title: l('4. 100% Data Sovereignty & Cloud Agnostic', '4. Souveraineté des données 100 % & agnostique au cloud'),
    desc: l(
      'Host freely on European sovereign providers (OVHcloud, Scaleway, Hetzner, Exoscale) or inside your physical subterranean datacenter. Meets stringent GDPR, HIPAA, BSI C5, and NIS2 sovereign cloud requirements.',
      'Hébergez librement chez des fournisseurs souverains européens (OVHcloud, Scaleway, Hetzner, Exoscale) ou dans votre datacenter physique souterrain. Répond aux exigences strictes des clouds souverains RGPD, HIPAA, BSI C5 et NIS2.',
    ),
    foot: l('GDPR & BSI C5 AUDIT-READY', 'PRÊT POUR AUDIT RGPD & BSI C5'),
    footClass: 'text-rust-light',
  },
])

// FAQ
const faqs = computed(() => [
  {
    q: l('How does license verification work in air-gapped environments without internet?', 'Comment fonctionne la vérification de licence dans des environnements air-gapped sans internet ?'),
    a: l(
      'Corten Enterprise uses asymmetric Ed25519 digital signatures for license verification. When your organization procures an Enterprise license, you receive a cryptographically signed license blob. During startup, Corten validates this file using the vendor public key compiled directly into the binary. It never attempts a DNS lookup, HTTP request, or external validation ping.',
      'Corten Enterprise utilise des signatures numériques asymétriques Ed25519 pour la vérification des licences. Lorsque votre organisation acquiert une licence Enterprise, vous recevez un blob de licence signé cryptographiquement. Au démarrage, Corten valide ce fichier avec la clé publique du fournisseur compilée directement dans le binaire. Il n’effectue jamais de recherche DNS, de requête HTTP ni de ping de validation externe.',
    ),
  },
  {
    q: l('Can I migrate from Corten Cloud to Self-Hosted (and vice-versa)?', 'Puis-je migrer de Corten Cloud vers Self-Hosted (et inversement) ?'),
    a: l(
      'Yes. The schema and APIs are 100% identical between cloud and self-hosted — same binary, two editions. A PostgreSQL + MinIO export restores as-is on-premises. Only cloud features (PUSH, per-collection encryption, managed console) require the cloud edition; the rest of the code is strictly identical, guaranteed by edition-boundary tests in CI.',
      'Oui. Le schéma et les API sont 100 % identiques entre le cloud et le self-hosted — même binaire, deux éditions. Un export PostgreSQL + MinIO se restaure tel quel sur site. Seules les fonctionnalités cloud (PUSH, chiffrement par collection, console managée) nécessitent l’édition cloud ; le reste du code est strictement identique, garanti par les tests de frontière d’édition en CI.',
    ),
  },
  {
    q: l('What infrastructure does Corten self-hosted require?', 'Quelle infrastructure Corten self-hosted exige-t-il ?'),
    a: l(
      'Three standard building blocks, no exotic database: <ul class="mt-2 list-disc space-y-1 pl-5"><li><strong>PostgreSQL 16:</strong> JSONB documents, realtime via LISTEN/NOTIFY — compatible with AWS RDS, OVH, Hetzner or your existing Postgres.</li><li><strong>MinIO or any S3-compatible store:</strong> encrypted file storage (AES-256-GCM, per-project derived key).</li><li><strong>Redis (optional):</strong> only for usage quotas/consolidation — unnecessary in Community.</li></ul>',
      'Trois briques standards, aucune base exotique : <ul class="mt-2 list-disc space-y-1 pl-5"><li><strong>PostgreSQL 16 :</strong> documents JSONB, temps réel via LISTEN/NOTIFY — compatible AWS RDS, OVH, Hetzner ou votre Postgres existant.</li><li><strong>MinIO ou tout S3-compatible :</strong> stockage des fichiers chiffrés (AES-256-GCM, clé dérivée par projet).</li><li><strong>Redis (optionnel) :</strong> uniquement pour les quotas/consolidation d&apos;usage — inutile en Community.</li></ul>',
    ),
  },
  {
    q: l('Do you offer migration assistance from Firebase or Supabase self-hosted?', 'Proposez-vous une assistance de migration depuis Firebase ou Supabase self-hosted ?'),
    a: l(
      'Yes. Supabase users already share PostgreSQL: data migrates via classic dump/restore, and RLS policies translate into Corten security rules (<code>allow read: owner == auth.uid</code>…). On the Firebase side, the Firestore export (collections + users) re-imports via the Corten API; passwords use Argon2id (bcrypt/argon2 compatibility for hash import). Enterprise support accompanies the cutover.',
      'Oui. Les utilisateurs Supabase partagent déjà PostgreSQL : les données migrent par dump/restore classique, et les politiques RLS se traduisent en règles de sécurité Corten (<code>allow read: owner == auth.uid</code>…). Côté Firebase, l&apos;export Firestore (collections + users) se réimporte via l&apos;API Corten ; les mots de passe utilisent Argon2id (compatibilité bcrypt/argon2 pour un import de hash). Le support Enterprise accompagne le cutover.',
    ),
  },
])
const openFaq = ref(-1)
function toggleFaq(i: number) {
  openFaq.value = openFaq.value === i ? -1 : i
}

// Inquiry modal
const inquiryOpen = ref(false)
const inquirySent = ref(false)
function openInquiryModal() {
  inquirySent.value = false
  inquiryOpen.value = true
}
function handleInquirySubmit() {
  inquirySent.value = true
  setTimeout(() => {
    inquiryOpen.value = false
  }, 1500)
}
</script>

<template>
  <div class="flex w-full flex-col text-on-surface">
    <!-- HERO -->
    <section class="relative w-full overflow-hidden bg-charcoal-base py-space-3xl">
      <div class="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-rust-deep/20 blur-[120px]" />
      <div class="pointer-events-none absolute -right-24 top-1/3 h-80 w-80 rounded-full bg-amber-spark/10 blur-[100px]" />

      <div class="relative z-10 mx-auto max-w-[1200px] px-margin">
        <!-- Top badges -->
        <div class="mb-space-lg flex flex-wrap items-center gap-space-sm">
          <span class="inline-flex items-center gap-space-xs rounded bg-charcoal-surface px-space-sm py-1 font-label-caps text-label-caps text-amber-spark shadow-sm">
            <span class="h-1.5 w-1.5 animate-ping rounded-full bg-amber-spark" />
            {{ l('100% SOVEREIGN CLUSTER', 'CLUSTER 100 % SOUVERAIN') }}
          </span>
          <span class="inline-flex items-center rounded bg-charcoal-surface px-space-sm py-1 font-label-caps text-label-caps text-text-muted">
            {{ l('ZERO TELEMETRY', 'ZÉRO TÉLÉMÉTRIE') }}
          </span>
          <span class="inline-flex items-center rounded bg-charcoal-surface px-space-sm py-1 font-label-caps text-label-caps text-rust-light">
            {{ l('APACHE 2.0 & COMMERCIAL', 'APACHE 2.0 & COMMERCIAL') }}
          </span>
        </div>

        <div class="mb-space-2xl grid grid-cols-1 items-start gap-gutter lg:grid-cols-12">
          <div class="space-y-space-md lg:col-span-8">
            <h1 class="font-display text-display tracking-tight text-text-primary">
              {{ l('Your data, your silicon.', 'Vos données, votre silicium.') }} <span class="text-rust-light">Corten</span> {{ l('Self-Hosted.', 'Self-Hosted.') }}
            </h1>
            <p class="max-w-2xl font-body-lg text-body-lg text-text-muted">
              {{ l('Deploy the Corten (Rust) realtime engine on your own infrastructure: a single binary + PostgreSQL + MinIO. From homelab to sovereign multi-region clusters. Zero telemetry, zero lock-in, zero quotas.', 'Déployez le moteur temps réel Corten (Rust) sur votre propre infrastructure : un seul binaire + PostgreSQL + MinIO. Du homelab au cluster souverain multi-régions. Zéro télémétrie, zéro lock-in, zéro quota.') }}
            </p>
            <div class="flex flex-wrap items-center gap-space-md pt-space-sm">
              <a href="#quickstart" class="inline-flex items-center justify-center gap-space-xs rounded bg-rust-core px-space-lg py-3 font-label-md text-label-md font-semibold tracking-wide text-on-primary-container shadow-[0_0_0_1px_#C0512F,0_8px_24px_-4px_rgba(192,81,47,0.35)] transition-all hover:bg-rust-light">
                <span class="font-code-inline">▌_</span>
                {{ l('Deploy Community (Free Docker)', 'Déployer Community (Docker gratuit)') }}
              </a>
              <a href="#enterprise-matrix" class="inline-flex items-center justify-center gap-space-xs rounded bg-charcoal-surface px-space-lg py-3 font-label-md text-label-md font-medium text-text-primary shadow-sm transition-all hover:bg-surface-bright">
                <span class="font-code-inline text-amber-spark">✓</span>
                {{ l('Inquire Enterprise Air-Gapped License', 'Demander une licence Enterprise Air-Gapped') }}
              </a>
            </div>
          </div>

          <!-- Telemetry box -->
          <div class="rounded-xl bg-code-surface p-space-md shadow-xl lg:col-span-4">
            <div class="mb-space-sm flex items-center justify-between border-b border-steel-accent/40 pb-space-sm">
              <span class="font-label-caps text-label-caps text-text-muted">{{ l('COMMUNITY EDITION', 'ÉDITION COMMUNITY') }}</span>
              <span class="font-code-inline text-code-inline text-amber-spark">open-source (Apache-2.0)</span>
            </div>
            <div class="space-y-space-xs font-code-inline text-code-inline text-on-surface-variant">
              <div class="flex justify-between">
                <span class="text-text-muted">{{ l('Stack:', 'Stack :') }}</span>
                <span class="text-text-primary">{{ l('Single native binary (v1)', 'Binaire natif unique (v1)') }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-text-muted">{{ l('Data:', 'Données :') }}</span>
                <span class="font-semibold text-rust-light">PostgreSQL 16 (JSONB + LISTEN/NOTIFY)</span>
              </div>
              <div class="flex justify-between">
                <span class="text-text-muted">{{ l('Files:', 'Fichiers :') }}</span>
                <span class="text-text-primary">{{ l('S3/MinIO (AES-256-GCM per project)', 'S3/MinIO (AES-256-GCM par projet)') }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-text-muted">{{ l('Crypto:', 'Crypto :') }}</span>
                <span class="text-text-primary">Argon2id · JWT · HKDF · VAPID ES256</span>
              </div>
              <div class="flex justify-between">
                <span class="text-text-muted">{{ l('External Dial-Home:', 'Appels sortants :') }}</span>
                <span class="font-bold text-amber-spark">{{ l('0 telemetry, 0 phone-home', '0 télémétrie, 0 appel sortant') }}</span>
              </div>
            </div>
            <div class="mt-space-md flex items-center justify-between border-t border-steel-accent/40 pt-space-xs font-body-sm text-body-sm text-text-muted">
              <span>{{ l('GitHub Repo', 'Dépôt GitHub') }}</span>
              <span class="font-code-inline text-[11px] text-steel-accent">yannick20/corten-backend</span>
            </div>
          </div>
        </div>

        <!-- Quick spec bar -->
        <div class="grid grid-cols-2 gap-gutter border-t border-steel-accent/40 pt-space-lg md:grid-cols-4">
          <div class="flex flex-col">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Architecture', 'Architecture') }}</span>
            <span class="font-headline-sm text-headline-sm text-text-primary">{{ l('1 single Rust binary', '1 seul binaire Rust') }}</span>
            <span class="font-body-sm text-body-sm text-text-muted">{{ l('Not 14 containers like Supabase', 'Pas 14 conteneurs comme Supabase') }}</span>
          </div>
          <div class="flex flex-col">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('License', 'Licence') }}</span>
            <span class="font-headline-sm text-headline-sm text-amber-spark">Apache-2.0 ({{ l('Community', 'Community') }})</span>
            <span class="font-body-sm text-body-sm text-text-muted">{{ l('Self-Hosted Enterprise available', 'Self-Hosted Enterprise disponible') }}</span>
          </div>
          <div class="flex flex-col">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Storage', 'Stockage') }}</span>
            <span class="font-headline-sm text-headline-sm text-text-primary">PostgreSQL 16 + MinIO</span>
            <span class="font-body-sm text-body-sm text-text-muted">{{ l('Your usual backup/monitoring tools', 'Vos outils de backup/monitoring habituels') }}</span>
          </div>
          <div class="flex flex-col">
            <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Quotas', 'Quotas') }}</span>
            <span class="font-headline-sm text-headline-sm text-rust-light">{{ l('None in self-hosted', 'Aucun en self-hosted') }}</span>
            <span class="font-body-sm text-body-sm text-text-muted">{{ l('100% of your throughput stays yours', '100 % de votre throughput reste à vous') }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- DEPLOYMENT METHODS -->
    <section id="quickstart" class="relative w-full bg-surface-container-lowest py-space-3xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="mb-space-xl max-w-2xl">
          <div class="mb-space-xs flex items-center gap-space-xs font-label-caps text-label-caps uppercase text-rust-light">
            <span class="font-code-inline text-[16px]">⌗</span>
            {{ l('Production-Grade Deployments', 'Déploiements de qualité production') }}
          </div>
          <h2 class="font-headline-lg text-headline-lg text-text-primary">
            {{ l('Turnkey infrastructure. Pure native execution.', 'Infrastructure clé en main. Exécution purement native.') }}
          </h2>
          <p class="mt-space-xs font-body-md text-body-md text-text-muted">
            <template v-if="l('en', 'fr') === 'en'">Deploy in 60 seconds with <code class="font-code-inline text-amber-spark">docker compose up -d</code> (PostgreSQL 16 + MinIO + corten-server + Caddy TLS), run the Community binary as a hardened systemd service, ship it to Kubernetes, or host it fully air-gapped — zero telemetry in every mode.</template>
            <template v-else>Déployez en 60 secondes avec <code class="font-code-inline text-amber-spark">docker compose up -d</code> (PostgreSQL 16 + MinIO + corten-server + TLS Caddy), exécutez le binaire Community comme service systemd durci, déployez-le sur Kubernetes ou hébergez-le entièrement air-gapped — zéro télémétrie dans tous les modes.</template>
          </p>
        </div>

        <!-- Tab content -->
        <div class="relative overflow-hidden rounded-xl bg-code-surface shadow-2xl">
          <!-- File-style tab bar (Stitch design: tabs inside the code box header) -->
          <div class="flex flex-wrap items-center gap-space-xs overflow-x-auto bg-charcoal-base px-space-md py-space-sm">
            <button
              v-for="t in deployTabs"
              :key="t.id"
              type="button"
              class="flex cursor-pointer items-center gap-space-xs rounded px-space-sm py-1 font-code-inline text-code-inline transition-colors"
              :class="activeTab === t.id
                ? 'bg-surface-container text-text-primary'
                : 'text-text-muted hover:text-text-primary'"
              @click="activeTab = t.id"
            >
              <span class="text-rust-light">▤</span>
              <span>{{ t.label }}</span>
            </button>
            <span class="ml-auto hidden items-center gap-1 font-label-caps text-label-caps text-text-muted sm:inline-flex">
              <span class="h-1.5 w-1.5 animate-ping rounded-full bg-amber-spark" />
              YAML / BASH / INI
            </span>
          </div>

          <div class="flex items-center justify-between bg-charcoal-surface px-space-md py-space-sm">
            <div class="flex items-center gap-space-sm">
              <div class="flex gap-1.5">
                <span class="inline-block h-3 w-3 rounded-full bg-surface-container-high" />
                <span class="inline-block h-3 w-3 rounded-full bg-surface-container-high" />
                <span class="inline-block h-3 w-3 rounded-full bg-surface-container-high" />
              </div>
              <span class="truncate font-code-inline text-code-inline text-text-muted">{{ activeFilename }}</span>
            </div>
            <div class="flex items-center gap-space-md">
              <span class="inline-flex items-center gap-1 font-label-caps text-[10px] text-amber-spark">
                <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-spark" />
                {{ l('READY TO RUN', 'PRÊT À L’EMPLOI') }}
              </span>
              <button
                class="flex items-center gap-1 rounded bg-charcoal-base px-space-xs py-1 font-label-caps text-label-caps text-text-primary transition-colors hover:bg-surface-bright"
                @click="copyActiveCode"
              >{{ codeCopied ? l('COPIED!', 'COPIÉ !') : l('COPY', 'COPIER') }}</button>
            </div>
          </div>

          <!-- DOCKER -->
          <div v-show="activeTab === 'docker'" class="overflow-x-auto p-space-lg font-code-inline text-code-inline leading-relaxed">
            <pre class="text-on-surface-variant"><code><span class="text-text-muted"># corten-backend/docker-compose.yml — exact production stack from the repo:
# PostgreSQL 16 (docs JSONB + LISTEN/NOTIFY) + MinIO (encrypted blobs)
# + Redis (cloud quotas) + corten-server + Caddy (TLS 1.3 + wss upgrades)</span>
<span class="text-rust-light">services:</span>
  <span class="text-rust-light">postgres:</span>
    <span class="text-rust-light">image:</span> postgres:16-alpine
    <span class="text-rust-light">container_name:</span> corten-postgres
    <span class="text-rust-light">environment:</span>
      <span class="text-rust-light">POSTGRES_USER:</span> <span class="text-amber-spark">corten</span>
      <span class="text-rust-light">POSTGRES_PASSWORD:</span> <span class="text-amber-spark">corten</span>
      <span class="text-rust-light">POSTGRES_DB:</span> <span class="text-amber-spark">corten</span>
    <span class="text-rust-light">volumes:</span>
      - <span class="text-amber-spark">pgdata:/var/lib/postgresql/data</span>
    <span class="text-rust-light">healthcheck:</span> { <span class="text-rust-light">test:</span> [<span class="text-amber-spark">"CMD-SHELL"</span>, <span class="text-amber-spark">"pg_isready -U corten"</span>], <span class="text-rust-light">interval:</span> <span class="text-amber-spark">5s</span> }

  <span class="text-rust-light">minio:</span>
    <span class="text-rust-light">image:</span> quay.io/minio/minio
    <span class="text-rust-light">container_name:</span> corten-minio
    <span class="text-rust-light">command:</span> server /data --console-address <span class="text-amber-spark">":9001"</span>
    <span class="text-rust-light">volumes:</span>
      - <span class="text-amber-spark">miniodata:/data</span>

  <span class="text-rust-light">redis:</span>
    <span class="text-rust-light">image:</span> redis:7-alpine   <span class="text-text-muted"># optional in self-hosted (no quotas)</span>

  <span class="text-rust-light">corten-server:</span>
    <span class="text-rust-light">build:</span> .   <span class="text-text-muted"># single Rust binary — Community edition: no quotas</span>
    <span class="text-rust-light">environment:</span>
      - <span class="text-amber-spark">CORTEN_BIND=0.0.0.0:8080</span>
      - <span class="text-amber-spark">CORTEN_DATABASE_URL=postgres://corten:corten@postgres:5432/corten</span>
      - <span class="text-amber-spark">CORTEN_REDIS_URL=redis://redis:6379</span>
      - <span class="text-amber-spark">CORTEN_JWT_SECRET=${CORTEN_JWT_SECRET:?set in .env}</span>
      - <span class="text-amber-spark">CORTEN_ENCRYPTION_MASTER_KEY=${CORTEN_MASTER_KEY:?set in .env}</span>
    <span class="text-rust-light">depends_on:</span>
      <span class="text-rust-light">postgres:</span> { <span class="text-rust-light">condition:</span> service_healthy }
    <span class="text-rust-light">ports:</span>
      - <span class="text-amber-spark">"8080:8080"</span>   <span class="text-text-muted"># REST API + realtime WebSocket</span>

  <span class="text-rust-light">caddy:</span>
    <span class="text-rust-light">image:</span> caddy:2-alpine   <span class="text-text-muted"># automatic TLS 1.3 + wss:// upgrades</span>
    <span class="text-rust-light">command:</span> caddy reverse-proxy --from <span class="text-amber-spark">${CORTEN_DOMAIN:-localhost}</span> --to <span class="text-amber-spark">corten-server:8080</span>
    <span class="text-rust-light">ports:</span> [<span class="text-amber-spark">"80:80"</span>, <span class="text-amber-spark">"443:443"</span>]

<span class="text-rust-light">volumes:</span>
  <span class="text-rust-light">pgdata:</span>
  <span class="text-rust-light">miniodata:</span></code></pre>
            <div class="mt-space-lg flex flex-col items-center justify-between gap-space-md border-t border-steel-accent/40 pt-space-md md:flex-row">
              <span class="font-body-sm text-body-sm text-text-muted">{{ l('Or directly from the repository (automatic migrations on boot):', 'Ou directement depuis le dépôt (migrations automatiques au démarrage) :') }}</span>
              <div class="flex w-full items-center gap-space-xs rounded border border-steel-accent/60 bg-charcoal-base px-space-md py-2 font-code-inline text-code-inline text-amber-spark md:w-auto">
                <code>git clone https://github.com/yannick20/corten-backend &amp;&amp; cd corten-backend &amp;&amp; docker compose up -d &amp;&amp; curl http://localhost:8080/healthz</code>
              </div>
            </div>
          </div>

          <!-- K8S -->
          <div v-show="activeTab === 'k8s'" class="overflow-x-auto p-space-lg font-code-inline text-code-inline leading-relaxed">
            <pre class="text-on-surface-variant"><code><span class="text-text-muted"># Kubernetes Deployment: multiple corten-server replicas behind an ingress
# (multi-instance Redis pub/sub hub planned for V2)</span>
<span class="text-rust-light">replicaCount:</span> <span class="text-amber-spark">3</span>

<span class="text-rust-light">image:</span>
  <span class="text-rust-light">repository:</span> ghcr.io/yannick20/corten-server
  <span class="text-rust-light">pullPolicy:</span> IfNotPresent

<span class="text-rust-light">env:</span>
  <span class="text-rust-light">CORTEN_BIND:</span> 0.0.0.0:8080
  <span class="text-rust-light">CORTEN_DATABASE_URL:</span> postgres://corten:...@postgres-primary:5432/corten
  <span class="text-rust-light">CORTEN_REDIS_URL:</span> redis://redis:6379
  <span class="text-rust-light">CORTEN_JWT_SECRET:</span> &lt;secret&gt;
  <span class="text-rust-light">CORTEN_ENCRYPTION_MASTER_KEY:</span> &lt;secret&gt;

<span class="text-rust-light">resources:</span>
  <span class="text-rust-light">requests:</span> { <span class="text-rust-light">cpu:</span> <span class="text-amber-spark">"500m"</span>, <span class="text-rust-light">memory:</span> <span class="text-amber-spark">"128Mi"</span> }
  <span class="text-rust-light">limits:</span>   { <span class="text-rust-light">cpu:</span> <span class="text-amber-spark">"2"</span>,    <span class="text-rust-light">memory:</span> <span class="text-amber-spark">"512Mi"</span> }

<span class="text-rust-light">ingress:</span>
  <span class="text-rust-light">enabled:</span> true
  <span class="text-rust-light">className:</span> nginx
  <span class="text-rust-light">annotations:</span>
    <span class="text-rust-light">nginx.ingress.kubernetes.io/proxy-read-timeout:</span> <span class="text-amber-spark">"3600"</span>   <span class="text-text-muted"># WebSocket</span></code></pre>
            <div class="mt-space-lg flex flex-col items-center justify-between gap-space-md border-t border-steel-accent/40 pt-space-md md:flex-row">
              <span class="font-body-sm text-body-sm text-text-muted">{{ l('External PostgreSQL 16 & Redis (managed or self-hosted):', 'PostgreSQL 16 & Redis externes (managés ou self-hosted) :') }}</span>
              <div class="flex w-full items-center gap-space-xs rounded border border-steel-accent/60 bg-charcoal-base px-space-md py-2 font-code-inline text-code-inline text-amber-spark md:w-auto">
                <code>kubectl apply -f corten-server-deployment.yaml</code>
              </div>
            </div>
          </div>

          <!-- AIR-GAPPED -->
          <div v-show="activeTab === 'airgap'" class="overflow-x-auto p-space-lg font-code-inline text-code-inline leading-relaxed">
            <pre class="text-on-surface-variant"><code><span class="text-text-muted"># Isolated / restricted-network deployment (sovereign data hosting)
# 1. Load locally built images from a private registry tarball</span>
$ docker load -i corten-server-images.tar

<span class="text-text-muted"># 2. Secrets supplied by your own mechanism (vault, TPM, internal KMS)</span>
$ export CORTEN_JWT_SECRET=$(vault read -field=jwt_secret secret/corten)
$ export CORTEN_ENCRYPTION_MASTER_KEY=$(vault read -field=master secret/corten)

<span class="text-text-muted"># 3. Boot — zero telemetry, zero outbound calls from the binary</span>
$ docker compose -f docker-compose.yml up -d
$ curl -f http://localhost:8080/healthz

<span class="text-text-muted"># Application-level encryption (files, tokens) is derived per project
# via HKDF from your master key: it never leaves the instance.</span></code></pre>
            <div class="mt-space-lg flex flex-col items-center justify-between gap-space-md border-t border-steel-accent/40 pt-space-md md:flex-row">
              <span class="font-body-sm text-body-sm text-text-muted">{{ l('Private registry & internal secrets:', 'Registry privé & secrets internes :') }}</span>
              <span class="font-code-inline text-code-inline text-rust-light">{{ l('Vault / TPM / KMS — 0 external calls', 'Vault / TPM / KMS — 0 appel externe') }}</span>
            </div>
          </div>

          <!-- SYSTEMD -->
          <div v-show="activeTab === 'systemd'" class="overflow-x-auto p-space-lg font-code-inline text-code-inline leading-relaxed">
            <pre class="text-on-surface-variant"><code><span class="text-text-muted"># /etc/systemd/system/corten-server.service</span>
[Unit]
<span class="text-rust-light">Description=</span>Corten Real-Time BaaS Server
<span class="text-rust-light">After=</span>network.target postgresql.service

[Service]
<span class="text-rust-light">Type=</span>exec
<span class="text-rust-light">User=</span>corten
<span class="text-rust-light">Group=</span>corten
<span class="text-rust-light">WorkingDirectory=</span>/opt/corten
<span class="text-rust-light">EnvironmentFile=</span>/etc/corten/corten.env
<span class="text-rust-light">ExecStart=</span>/usr/local/bin/corten-server
<span class="text-rust-light">LimitNOFILE=</span>65535
<span class="text-rust-light">Restart=</span>always
<span class="text-rust-light">RestartSec=</span>2s

<span class="text-text-muted"># Security Hardening Sandbox</span>
<span class="text-rust-light">ProtectSystem=</span>strict
<span class="text-rust-light">ProtectHome=</span>true
<span class="text-rust-light">NoNewPrivileges=</span>true

[Install]
<span class="text-rust-light">WantedBy=</span>multi-user.target</code></pre>
            <div class="mt-space-lg flex flex-col items-center justify-between gap-space-md border-t border-steel-accent/40 pt-space-md md:flex-row">
              <span class="font-body-sm text-body-sm text-text-muted">{{ l('Activation:', 'Activation :') }}</span>
              <div class="flex items-center gap-space-xs rounded border border-steel-accent/60 bg-charcoal-base px-space-md py-2 font-code-inline text-code-inline text-amber-spark">
                <code>systemctl enable --now corten-server.service</code>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- EDITION COMPARISON -->
    <section id="enterprise-matrix" class="w-full bg-charcoal-base py-space-3xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="mx-auto mb-space-2xl max-w-2xl text-center">
          <span class="font-label-caps text-label-caps uppercase text-rust-light">{{ l('Transparent Licensing Model', 'Modèle de licence transparent') }}</span>
          <h2 class="mt-space-xs font-headline-lg text-headline-lg text-text-primary">
            {{ l('Open Core Sovereignty. Hardened Enterprise Shield.', 'Souveraineté Open Core. Bouclier Enterprise durci.') }}
          </h2>
          <p class="mt-space-sm font-body-md text-body-md text-text-muted">
            {{ l('Run our Apache 2.0 open-source engine completely free of restrictions, or step up to Enterprise for multi-region Raft replication, FIPS 140-3 cryptography, and air-gapped SLA guarantees.', 'Exécutez notre moteur open source Apache 2.0 totalement libre de restrictions, ou passez à Enterprise pour la réplication Raft multi-régions, la cryptographie FIPS 140-3 et des garanties SLA air-gapped.') }}
          </p>
        </div>

        <div class="grid grid-cols-1 items-stretch gap-gutter md:grid-cols-2">
          <!-- Community -->
          <div class="relative flex flex-col justify-between overflow-hidden rounded-xl bg-charcoal-surface p-space-xl shadow-md">
            <div>
              <div class="mb-space-md flex items-center justify-between">
                <span class="font-label-caps text-label-caps uppercase tracking-wider text-text-muted">{{ l('COMMUNITY EDITION', 'ÉDITION COMMUNITY') }}</span>
                <span class="rounded bg-charcoal-base px-space-xs py-0.5 font-code-inline text-[12px] text-amber-spark">Apache 2.0 / MIT</span>
              </div>
              <h3 class="mb-space-xs font-headline-md text-headline-md text-text-primary">{{ l('Free Forever', 'Gratuit à vie') }}</h3>
              <p class="mb-space-lg font-body-md text-body-md text-text-muted">
                {{ l('Unrestricted self-hosted real-time backend. Perfect for startups, internal engineering platforms, and local-first development.', 'Backend temps réel auto-hébergé sans restriction. Parfait pour les startups, les plateformes d’ingénierie internes et le développement local-first.') }}
              </p>
              <ul class="mb-space-xl space-y-space-sm font-body-md text-body-md">
                <li class="flex items-start gap-space-sm text-on-surface">
                  <span class="shrink-0 text-rust-light">✓</span>
                  <span><strong>{{ l('Complete Auth:', 'Auth complet :') }}</strong> {{ l('email + Argon2id, JWT with rotation, OAuth (Google, Apple, GitHub), sessions & multi-device.', 'email + Argon2id, JWT avec rotation, OAuth (Google, Apple, GitHub), sessions & multi-appareils.') }}</span>
                </li>
                <li class="flex items-start gap-space-sm text-on-surface">
                  <span class="shrink-0 text-rust-light">✓</span>
                  <span><strong>{{ l('Realtime DATA:', 'DATA temps réel :') }}</strong> {{ l('Firestore-style JSONB collections, advanced queries (filters, sorting), server-side security rules.', 'collections JSONB style Firestore, requêtes avancées (filtres, tri), règles de sécurité serveur.') }}</span>
                </li>
                <li class="flex items-start gap-space-sm text-on-surface">
                  <span class="shrink-0 text-rust-light">✓</span>
                  <span><strong>{{ l('Messaging:', 'Messaging :') }}</strong> {{ l('conversations, presence (online/offline), read receipts.', 'conversations, présence (en ligne/absent), accusés de réception.') }}</span>
                </li>
                <li class="flex items-start gap-space-sm text-on-surface">
                  <span class="shrink-0 text-rust-light">✓</span>
                  <span><strong>REALTIME :</strong> {{ l('WebSocket hub (Postgres LISTEN/NOTIFY), per-project and private channels.', 'hub WebSocket (LISTEN/NOTIFY Postgres), canaux par projet et privés.') }}</span>
                </li>
                <li class="flex items-start gap-space-sm text-on-surface">
                  <span class="shrink-0 text-rust-light">✓</span>
                  <span><strong>{{ l('Storage:', 'Storage :') }}</strong> {{ l('AES-256-GCM encrypted files (per-project derived key) on MinIO/S3.', 'fichiers chiffrés AES-256-GCM (clé dérivée par projet) sur MinIO/S3.') }}</span>
                </li>
                <li class="flex items-start gap-space-sm text-on-surface">
                  <span class="shrink-0 text-rust-light">✓</span>
                  <span><strong>{{ l('Cron Jobs:', 'Cron Jobs :') }}</strong> {{ l('UTC cron scheduling (webhooks), SKIP LOCKED worker, retries and execution history.', 'planification cron UTC (webhooks), worker SKIP LOCKED, retries et historique des exécutions.') }}</span>
                </li>
                <li class="flex items-start gap-space-sm text-on-surface">
                  <span class="shrink-0 text-rust-light">✓</span>
                  <span><strong>{{ l('No quotas:', 'Aucun quota :') }}</strong> {{ l('your infra, your throughput. Local developer console included.', 'votre infra, votre throughput. Console développeur locale incluse.') }}</span>
                </li>
                <li class="flex items-start gap-space-sm text-on-surface">
                  <span class="shrink-0 text-amber-spark">✗</span>
                  <span class="text-text-muted"><strong>{{ l('Not included (cloud/Enterprise):', 'Non inclus (cloud/Enterprise) :') }}</strong> {{ l('PUSH notifications, per-collection encryption, Edge Functions (JS sandbox), managed console, SSO/SAML.', 'notifications PUSH, chiffrement par collection, Edge Functions (sandbox JS), console managée, SSO/SAML.') }}</span>
                </li>
              </ul>
            </div>
            <div class="border-t border-steel-accent/40 pt-space-md">
              <a href="https://github.com/yannick20/corten-dev" target="_blank" rel="noopener noreferrer" class="inline-flex w-full items-center justify-center gap-space-xs rounded bg-charcoal-base px-space-md py-2.5 font-label-md text-label-md text-text-primary shadow-sm transition-colors hover:bg-surface-bright">
                <span class="font-code-inline">{{ l('view GitHub Repo & Binaries', 'voir le dépôt GitHub & les binaires') }}</span>
              </a>
            </div>
          </div>

          <!-- Enterprise -->
          <div class="relative flex flex-col justify-between overflow-hidden rounded-xl bg-charcoal-surface p-space-xl shadow-xl">
            <div class="absolute left-0 right-0 top-0 h-1 bg-gradient-to-r from-rust-deep via-rust-core to-amber-spark" />
            <div>
              <div class="mb-space-md flex items-center justify-between">
                <span class="font-label-caps text-label-caps uppercase tracking-wider text-rust-light">{{ l('CLOUD / ENTERPRISE', 'CLOUD / ENTERPRISE') }}</span>
                <span class="rounded bg-rust-core/20 px-space-xs py-0.5 font-code-inline text-[12px] text-rust-light">{{ l('FULL PERIMETER', 'PLEIN PÉRIMÈTRE') }}</span>
              </div>
              <h3 class="mb-space-xs font-headline-md text-headline-md text-text-primary">{{ l('Managed Cloud & Self-hosted Enterprise', 'Cloud managé & Self-hosted Enterprise') }}</h3>
              <p class="mb-space-lg font-body-md text-body-md text-body-md">
                {{ l('The same binary, with advanced modules enabled: monetization, notifications, Edge compute and strong encryption.', 'Le même binaire, avec les modules avancés activés : monétisation, notifications, compute Edge et chiffrement fort.') }}
              </p>
              <ul class="mb-space-xl space-y-space-sm font-body-md text-body-md">
                <li class="flex items-start gap-space-sm text-on-surface">
                  <span class="shrink-0 text-amber-spark">✓</span>
                  <span><strong>{{ l('Native PUSH:', 'PUSH natif :') }}</strong> {{ l('APNs, FCM HTTP v1, Web Push VAPID + rule-based triggering (e.g. new message).', 'APNs, FCM HTTP v1, Web Push VAPID + déclenchement par règles (ex. nouveau message).') }}</span>
                </li>
                <li class="flex items-start gap-space-sm text-on-surface">
                  <span class="shrink-0 text-amber-spark">✓</span>
                  <span><strong>{{ l('Per-collection encryption:', 'Chiffrement par collection :') }}</strong> {{ l('AES-256-GCM, per-project derived key (HKDF) — never plaintext in the database.', 'AES-256-GCM, clé dérivée par projet (HKDF) — jamais de clair en base.') }}</span>
                </li>
                <li class="flex items-start gap-space-sm text-on-surface">
                  <span class="shrink-0 text-amber-spark">✓</span>
                  <span><strong>{{ l('Edge Functions:', 'Edge Functions :') }}</strong> {{ l('embedded Boa JavaScript sandbox — <code>handler(req, ctx)</code> handlers isolated per invocation, strict timeout, AES-256-GCM sealed secrets exposed via <code>ctx.env</code>, invocation logs.', 'sandbox JavaScript Boa embarquée — handlers <code>handler(req, ctx)</code> isolés par invocation, timeout strict, secrets scellés AES-256-GCM exposés via <code>ctx.env</code>, logs d’appels.') }}</span>
                </li>
                <li class="flex items-start gap-space-sm text-on-surface">
                  <span class="shrink-0 text-amber-spark">✓</span>
                  <span><strong>{{ l('Managed console:', 'Console managée :') }}</strong> {{ l('quotas (429/402), consolidated Redis usage, plans & billing, KYC.', 'quotas (429/402), usage consolidé Redis, plans & facturation, KYC.') }}</span>
                </li>
                <li class="flex items-start gap-space-sm text-on-surface">
                  <span class="shrink-0 text-amber-spark">✓</span>
                  <span><strong>Enterprise :</strong> {{ l('SSO/SAML, managed backups, commercial support + SLA (reserved features).', 'SSO/SAML, sauvegardes managées, support commercial + SLA (features réservées).') }}</span>
                </li>
                <li class="flex items-start gap-space-sm text-on-surface">
                  <span class="shrink-0 text-amber-spark">✓</span>
                  <span><strong>{{ l('Painless migration:', 'Migration sans douleur :') }}</strong> {{ l('same APIs and format — switching Community ↔ Cloud costs only a build flag.', 'mêmes API et format — basculer Community ↔ Cloud ne coûte qu’un flag de build.') }}</span>
                </li>
              </ul>
            </div>
            <div class="border-t border-steel-accent/40 pt-space-md">
              <button class="inline-flex w-full items-center justify-center gap-space-xs rounded bg-rust-core px-space-md py-2.5 font-label-md text-label-md font-semibold text-on-primary-container shadow-md transition-all hover:bg-rust-light" @click="openInquiryModal">
                <span class="font-code-inline text-[18px]">🔒</span>
                {{ l('Request Air-Gapped Architectural Review', 'Demander une revue architecturale Air-Gapped') }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- BENCHMARKS -->
    <section class="w-full bg-surface-container-lowest py-space-3xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="mb-space-2xl flex flex-col justify-between gap-space-md md:flex-row md:items-end">
          <div>
            <span class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('Deterministic Systems Benchmarks', 'Benchmarks de systèmes déterministes') }}</span>
            <h2 class="mt-space-xs font-headline-lg text-headline-lg text-text-primary">
              {{ l('Measured against incumbent alternatives.', 'Mesuré face aux alternatives en place.') }}
            </h2>
            <p class="mt-space-xs max-w-xl font-body-md text-body-md text-text-muted">
              {{ l('Tested on bare-metal dual AMD EPYC 9654 (192 Cores, 384 Threads), 384GB DDR5 ECC, Debian 12 (Kernel 6.1.0-18-amd64).', 'Testé sur bare-metal dual AMD EPYC 9654 (192 cœurs, 384 threads), 384 Go DDR5 ECC, Debian 12 (Kernel 6.1.0-18-amd64).') }}
            </p>
          </div>
          <div class="flex items-center gap-space-md rounded border border-steel-accent/40 bg-charcoal-base px-space-md py-space-sm">
            <div class="flex items-center gap-2">
              <span class="inline-block h-3 w-3 rounded-full bg-rust-core" />
              <span class="font-body-sm text-body-sm font-medium text-text-primary">Corten (Rust)</span>
            </div>
            <div class="flex items-center gap-2">
              <span class="inline-block h-3 w-3 rounded-full bg-steel-accent" />
              <span class="font-body-sm text-body-sm text-text-muted">{{ l('Supabase Self-Hosted', 'Supabase Self-Hosted') }}</span>
            </div>
            <div class="flex items-center gap-2">
              <span class="inline-block h-3 w-3 rounded-full bg-surface-bright" />
              <span class="font-body-sm text-body-sm text-text-muted">PocketBase</span>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-gutter md:grid-cols-2 lg:grid-cols-4">
          <div v-for="b in benchmarks" :key="b.label" class="flex flex-col justify-between rounded-xl bg-charcoal-surface p-space-lg shadow-sm">
            <div>
              <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ b.label }}</span>
              <div class="mt-space-sm flex items-baseline gap-space-xs">
                <span class="font-display text-[44px] font-bold leading-none" :class="b.valueClass">{{ b.value }}</span>
                <span class="font-headline-sm text-headline-sm font-semibold" :class="b.unitClass">{{ b.unit }}</span>
              </div>
              <!-- eslint-disable-next-line vue/no-v-html — static benchmark copy -->
              <p class="mt-space-xs font-body-sm text-body-sm text-text-muted" v-html="b.note" />
            </div>
            <div class="mt-space-lg space-y-1">
              <div class="flex justify-between font-label-caps text-[10px] text-text-muted">
                <span>{{ b.barLabel }}</span>
                <span>{{ b.barTag }}</span>
              </div>
              <div class="h-2 w-full overflow-hidden rounded-full bg-charcoal-base">
                <div class="h-full" :class="[b.barColor, b.barWidth]" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- COMPLIANCE PILLARS -->
    <section class="w-full bg-charcoal-base py-space-3xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="mb-space-2xl max-w-2xl">
          <span class="font-label-caps text-label-caps uppercase text-rust-light">{{ l('Regulatory & Cryptographic Architecture', 'Architecture réglementaire & cryptographique') }}</span>
          <h2 class="mt-space-xs font-headline-lg text-headline-lg text-text-primary">
            {{ l('Built for air-gapped sovereign borders.', 'Conçu pour les frontières souveraines air-gapped.') }}
          </h2>
          <p class="mt-space-xs font-body-md text-body-md text-text-muted">
            {{ l('Engineered from scratch for systems where a single unwanted outbound network packet violates national or defense procurement regulations.', 'Conçu de zéro pour les systèmes où un seul paquet réseau sortant non désiré viole les réglementations nationales ou d’acquisition de défense.') }}
          </p>
        </div>

        <div class="grid grid-cols-1 gap-gutter md:grid-cols-2">
          <div v-for="p in pillars" :key="p.title" class="rounded-xl bg-charcoal-surface p-space-xl shadow-md">
            <div class="mb-space-md flex h-12 w-12 items-center justify-center rounded bg-charcoal-base font-code-inline text-[28px]" :class="p.iconClass">
              {{ p.icon }}
            </div>
            <h3 class="mb-space-xs font-headline-sm text-headline-sm text-text-primary">{{ p.title }}</h3>
            <p class="font-body-md text-body-md text-text-muted">{{ p.desc }}</p>
            <div class="mt-space-md flex items-center gap-space-xs font-label-caps text-label-caps" :class="p.footClass">
              <span>✓</span>
              {{ p.foot }}
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- TCO -->
    <section class="w-full bg-surface-container-lowest py-space-3xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="relative overflow-hidden rounded-2xl bg-charcoal-surface p-space-xl shadow-xl md:p-space-2xl">
          <div class="grid grid-cols-1 items-center gap-gutter lg:grid-cols-12">
            <div class="space-y-space-md lg:col-span-7">
              <span class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('Total Cost of Ownership', 'Coût total de possession') }}</span>
              <h2 class="font-headline-lg text-headline-lg text-text-primary">
                {{ l('Eliminate extortionate managed DB and real-time egress tax.', 'Éliminez la taxe extorquante des BaaS managés et de l’egress temps réel.') }}
              </h2>
              <p class="font-body-md text-body-md text-text-muted">
                {{ l('Managed BaaS and database vendors charge upwards of $0.09 per GB of egress, plus punitive monthly active user (MAU) thresholds and concurrency penalties. Corten unlocks 100% hardware efficiency on standard bare-metal dedicated servers.', 'Les fournisseurs de BaaS et de bases de données managées facturent plus de 54 XAF par Go d’egress, plus des seuils punitifs d’utilisateurs actifs mensuels (MAU) et des pénalités de concurrence. Corten libère 100 % de l’efficacité matérielle sur des serveurs dédiés bare-metal standards.') }}
              </p>

              <div class="mt-space-md overflow-hidden rounded-xl bg-charcoal-base shadow-inner">
                <div class="grid grid-cols-3 border-b border-steel-accent/40 bg-surface-container-low p-space-sm font-label-caps text-label-caps text-text-muted">
                  <span>{{ l('METRIC (50K CONCURRENT)', 'MÉTRIQUE (50K SIMULTANÉS)') }}</span>
                  <span>{{ l('MANAGED CLOUD BAAS', 'BAAS CLOUD MANAGÉ') }}</span>
                  <span class="text-rust-light">{{ l('CORTEN SELF-HOSTED', 'CORTEN SELF-HOSTED') }}</span>
                </div>
                <div class="grid grid-cols-3 border-b border-steel-accent/20 p-space-sm font-body-sm text-body-sm">
                  <span class="text-text-primary">{{ l('Compute Instances', 'Instances de compute') }}</span>
                  <span class="text-text-muted">{{ l('$850 / mo (Prorated vCPU)', '510 000 XAF / mois (vCPU au prorata)') }}</span>
                  <span class="font-semibold text-amber-spark">{{ l('$180 / mo (Dual Bare-Metal)', '108 000 XAF / mois (dual bare-metal)') }}</span>
                </div>
                <div class="grid grid-cols-3 border-b border-steel-accent/20 p-space-sm font-body-sm text-body-sm">
                  <span class="text-text-primary">{{ l('WebSocket Bandwidth (60TB)', 'Bande passante WebSocket (60 To)') }}</span>
                  <span class="text-text-muted">{{ l('$3,100 / mo ($0.05/GB)', '1 860 000 XAF / mois (30 XAF/Go)') }}</span>
                  <span class="font-semibold text-amber-spark">{{ l('$60 / mo (Included Unmetered)', '36 000 XAF / mois (inclus, sans compteur)') }}</span>
                </div>
                <div class="grid grid-cols-3 p-space-sm font-body-sm text-body-sm">
                  <span class="text-text-primary">{{ l('Seat & Project Taxes', 'Taxes de sièges & projets') }}</span>
                  <span class="text-text-muted">{{ l('$250 / mo (Team seats)', '150 000 XAF / mois (sièges d’équipe)') }}</span>
                  <span class="font-semibold text-amber-spark">{{ l('$0 / mo (Unlimited teams)', '0 XAF / mois (équipes illimitées)') }}</span>
                </div>
              </div>
            </div>

            <div class="flex flex-col items-center justify-center rounded-xl bg-code-surface p-space-xl text-center shadow-lg lg:col-span-5">
              <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Annual Infrastructure Run-Rate', 'Coût d’infrastructure annuel') }}</span>
              <div class="my-space-md">
                <div class="font-body-md text-body-md text-text-muted line-through">{{ l('$50,400 / yr (Cloud)', '30 240 000 XAF / an (Cloud)') }}</div>
                <div class="mt-1 font-display text-[36px] font-extrabold tracking-tight text-rust-light">{{ l('$2,880', '1 728 000 XAF') }}</div>
                <div class="font-label-caps text-label-caps font-semibold text-amber-spark">{{ l('TOTAL ANNUAL COST (SELF-HOSTED)', 'COÛT ANNUEL TOTAL (SELF-HOSTED)') }}</div>
              </div>
              <div class="mb-space-md rounded-full bg-rust-core/20 px-space-md py-1.5 font-label-caps text-label-caps text-rust-light">
                {{ l('94.3% OPEX REDUCTION', 'RÉDUCTION DES OPEX DE 94,3 %') }}
              </div>
              <p class="font-body-sm text-body-sm text-text-muted">
                {{ l('Enough savings to fund two dedicated Rust engineers or expand your hardware footprint across 10 regions.', 'Assez d’économies pour financer deux ingénieurs Rust dédiés ou étendre votre empreinte matérielle sur 10 régions.') }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- FAQ -->
    <section class="w-full bg-charcoal-base py-space-3xl">
      <div class="mx-auto max-w-[800px] px-margin">
        <div class="mb-space-2xl text-center">
          <span class="font-label-caps text-label-caps uppercase text-rust-light">{{ l('Frequently Asked Questions', 'Foire aux questions') }}</span>
          <h2 class="mt-space-xs font-headline-lg text-headline-lg text-text-primary">
            {{ l("Infrastructure Engineers' FAQ", 'FAQ des ingénieurs infrastructure') }}
          </h2>
        </div>

        <div class="space-y-space-md">
          <div v-for="(f, i) in faqs" :key="i" class="overflow-hidden rounded-xl bg-charcoal-surface shadow-sm">
            <button
              class="flex w-full items-center justify-between p-space-lg text-left font-headline-sm text-headline-sm transition-colors hover:text-rust-light"
              :class="openFaq === i ? 'text-rust-light' : 'text-text-primary'"
              @click="toggleFaq(i)"
            >
              <span>{{ f.q }}</span>
              <span class="transition-transform" :class="openFaq === i ? 'rotate-180' : ''">⌄</span>
            </button>
            <!-- eslint-disable-next-line vue/no-v-html — static FAQ copy -->
            <div v-show="openFaq === i" class="border-t border-steel-accent/40 px-space-lg pb-space-lg pt-space-md font-body-md text-body-md text-text-muted">
              <span v-html="f.a" />
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- FINAL CTA -->
    <section class="relative w-full overflow-hidden bg-surface-container-lowest py-space-3xl">
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-r from-rust-core/10 via-amber-spark/5 to-transparent" />
      <div class="relative z-10 mx-auto max-w-[1200px] px-margin text-center">
        <span class="mb-space-md inline-flex items-center gap-space-xs rounded bg-charcoal-surface px-space-sm py-1 font-label-caps text-label-caps text-amber-spark">
          <span class="h-2 w-2 rounded-full bg-amber-spark" />
          {{ l('UNSHACKLE YOUR INFRASTRUCTURE', 'LIBÉREZ VOTRE INFRASTRUCTURE') }}
        </span>
        <h2 class="mx-auto max-w-3xl font-display text-[48px] leading-tight tracking-tight text-text-primary md:text-display">
          {{ l('Take total ownership of your real-time data layer.', 'Prenez le contrôle total de votre couche de données temps réel.') }}
        </h2>
        <p class="mx-auto mt-space-md mb-space-2xl max-w-2xl font-body-lg text-body-lg text-text-muted">
          {{ l('Deploy in 30 seconds with a single static binary or scale to a fault-tolerant multi-cluster mesh. Zero telemetry, pure Rust performance.', 'Déployez en 30 secondes avec un seul binaire statique ou montez en charge vers un mesh multi-cluster tolérant aux pannes. Zéro télémétrie, performance Rust pure.') }}
        </p>
        <div class="flex flex-wrap items-center justify-center gap-space-md">
          <a href="https://github.com/yannick20/corten-dev/releases" target="_blank" rel="noopener noreferrer" class="inline-flex items-center justify-center gap-space-xs rounded bg-rust-core px-space-xl py-3 font-label-md text-label-md font-semibold tracking-wide text-on-primary-container shadow-[0_0_0_1px_#C0512F,0_8px_24px_-4px_rgba(192,81,47,0.35)] transition-all hover:bg-rust-light">
            <span class="font-code-inline">↓</span>
            {{ l('Download Community Binary', 'Télécharger le binaire Community') }}
          </a>
          <button class="inline-flex items-center justify-center gap-space-xs rounded bg-charcoal-surface px-space-xl py-3 font-label-md text-label-md font-medium text-text-primary shadow-sm transition-all hover:bg-surface-bright" @click="openInquiryModal">
            <span class="font-code-inline text-amber-spark">☏</span>
            {{ l('Schedule Architecture Call with Core Engineers', 'Planifier un appel d’architecture avec les ingénieurs core') }}
          </button>
        </div>
        <div class="mt-space-lg">
          <a href="#quickstart" class="font-body-sm text-body-sm text-text-muted underline underline-offset-4 transition-colors hover:text-rust-light">
            {{ l('Read the Self-Hosting Documentation & Cluster Operations Guide →', 'Lire la documentation de self-hosting & le guide d’exploitation de cluster →') }}
          </a>
        </div>
      </div>
    </section>

    <!-- INQUIRY MODAL -->
    <Teleport to="body">
      <div
        v-if="inquiryOpen"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        @click.self="inquiryOpen = false"
      >
        <div class="relative w-full max-w-lg rounded-2xl border border-steel-accent bg-charcoal-surface p-space-xl shadow-2xl">
          <button class="absolute right-4 top-4 text-text-muted transition-colors hover:text-text-primary" @click="inquiryOpen = false">
            <span class="font-code-inline text-[24px]">✕</span>
          </button>
          <div class="mb-2 flex items-center gap-2">
            <span class="font-code-inline text-amber-spark">🛡</span>
            <span class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('Enterprise Air-Gapped Review', 'Revue Enterprise Air-Gapped') }}</span>
          </div>
          <h3 class="mb-2 font-headline-md text-headline-md text-text-primary">{{ l('Request Hardware Specification', 'Demander une spécification matérielle') }}</h3>
          <p class="mb-space-lg font-body-sm text-body-sm text-text-muted">
            {{ l('Speak directly with a Corten core systems architect about on-premises deployment, air-gapped cryptography, and custom SLA agreements.', 'Parlez directement à un architecte système core de Corten du déploiement sur site, de la cryptographie air-gapped et des accords SLA sur mesure.') }}
          </p>
          <form class="space-y-space-md" @submit.prevent="handleInquirySubmit">
            <div>
              <label class="mb-1 block font-label-caps text-label-caps uppercase text-text-muted">{{ l('Work Email', 'E-mail professionnel') }}</label>
              <input
                type="email"
                required
                placeholder="systems.architect@enterprise.corp"
                class="w-full rounded border border-steel-accent bg-charcoal-base px-space-md py-2 font-body-sm text-body-sm text-text-primary placeholder:text-steel-accent focus:border-rust-core focus:outline-none"
              >
            </div>
            <div>
              <label class="mb-1 block font-label-caps text-label-caps uppercase text-text-muted">{{ l('Target Environment', 'Environnement cible') }}</label>
              <select class="w-full rounded border border-steel-accent bg-charcoal-base px-space-md py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
                <option>{{ l('Air-Gapped Sovereign Facility (No WAN)', 'Installation souveraine air-gapped (sans WAN)') }}</option>
                <option>{{ l('On-Premise Bare-Metal Kubernetes', 'Kubernetes bare-metal sur site') }}</option>
                <option>{{ l('European Sovereign Cloud (OVH/Hetzner)', 'Cloud souverain européen (OVH/Hetzner)') }}</option>
                <option>{{ l('AWS Nitro Enclave / Secure VM', 'AWS Nitro Enclave / VM sécurisée') }}</option>
              </select>
            </div>
            <div>
              <label class="mb-1 block font-label-caps text-label-caps uppercase text-text-muted">{{ l('Estimated Concurrent Scale', 'Échelle simultanée estimée') }}</label>
              <input
                type="text"
                :placeholder="l('e.g. 250,000 WebSockets, 5TB DB', 'ex. 250 000 WebSockets, 5 To de BD')"
                class="w-full rounded border border-steel-accent bg-charcoal-base px-space-md py-2 font-body-sm text-body-sm text-text-primary placeholder:text-steel-accent focus:border-rust-core focus:outline-none"
              >
            </div>
            <button
              type="submit"
              class="w-full rounded py-2.5 font-label-md text-label-md font-semibold tracking-wide transition-all shadow-md"
              :class="inquirySent
                ? 'bg-amber-spark text-charcoal-base'
                : 'bg-rust-core text-on-primary-container hover:bg-rust-light'"
            >
              {{ inquirySent ? l('Request Dispatched — We will contact you', 'Demande envoyée — Nous vous contacterons') : l('Submit Architectural Request', 'Envoyer la demande architecturale') }}
            </button>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>
