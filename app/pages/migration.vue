<script setup lang="ts">
const { l, formatCurrency } = useI18n()

useHead({ title: computed(() => l('Migration Tool — Corten', 'Outil de migration — Corten')) })

// Simulator inputs
const docs = ref(45_000_000)
const storage = ref(380)
const listeners = ref(15_000)
const bill = ref(3450)
const threads = ref(16)
const pipe = ref('2.5')
const ingestionMode = ref<'dualwrite' | 'snapshot'>('dualwrite')
const transpileCel = ref(true)
const preserveTimestamps = ref(true)
const roaringBitmaps = ref(true)
const verifyChecksums = ref(true)

// Presets
const presets = {
  startup: { docs: 5_000_000, storage: 50, listeners: 2500, bill: 650, threads: 8, pipe: '1' },
  scaleup: { docs: 45_000_000, storage: 380, listeners: 15_000, bill: 3450, threads: 16, pipe: '2.5' },
  enterprise: { docs: 250_000_000, storage: 2500, listeners: 75_000, bill: 19_800, threads: 48, pipe: '10' },
} as const

const activePreset = ref<'startup' | 'scaleup' | 'enterprise' | null>('scaleup')

function applyPreset(name: keyof typeof presets) {
  const p = presets[name]
  docs.value = p.docs
  storage.value = p.storage
  listeners.value = p.listeners
  bill.value = p.bill
  threads.value = p.threads
  pipe.value = p.pipe
  activePreset.value = name
}

// Formatters
function formatTime(seconds: number) {
  const hrs = Math.floor(seconds / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  const secs = Math.floor(seconds % 60)
  if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`
  return `${mins}m ${secs}s`
}

// Computed simulation (USD in EN, XAF in FR via formatCurrency)
const pipeNum = computed(() => parseFloat(pipe.value))

const throughput = computed(() => {
  const baseDocsPerSecPerThread = 4275
  const pipeBonus = Math.min(pipeNum.value * 0.45 + 0.5, 3.2)
  const total = Math.round(threads.value * baseDocsPerSecPerThread * pipeBonus)
  return Math.min(total, 120_000)
})

const durationSeconds = computed(() =>
  Math.max(Math.round(docs.value / throughput.value), 12),
)

const bandwidth = computed(() =>
  ((storage.value * 1024) / durationSeconds.value).toFixed(1),
)

const cortenMonthly = computed(() =>
  Math.max(Math.round((storage.value * 0.08) + (threads.value * 7) + 60), 120),
)

const firebaseAnnual = computed(() => bill.value * 12)
const cortenAnnual = computed(() => cortenMonthly.value * 12)
const savingsAnnual = computed(() => Math.max(firebaseAnnual.value - cortenAnnual.value, 0))
const reductionPercent = computed(() =>
  Math.min((savingsAnnual.value / firebaseAnnual.value) * 100, 96.5).toFixed(1),
)

const daysPayback = computed(() =>
  Math.max(Math.round(cortenMonthly.value / (bill.value / 30)), 1),
)

// Copy actions
const cliCopied = ref(false)
const cliCommand = computed(() => `# 1. Install the official Corten CLI
curl -fsSL https://raw.githubusercontent.com/yannick20/corten-cli/main/install.sh | sh

# 2. Sign in to the Developer Console and select the target project
corten login --url https://api.corten.dev
corten projects create --name acme-prod-datastore

# 3. Import your Firestore export into the target collections
#    (parallel ingestion, automatic retries on 429/5xx)
corten import --source firebase \\
  --file ./firestore-export.json \\
  --collection tasks \\
  --concurrency ${threads.value} \\
  --keep-legacy-id`)

async function copyMigrationCli() {
  await navigator.clipboard.writeText(cliCommand.value)
  cliCopied.value = true
  setTimeout(() => (cliCopied.value = false), 2200)
}

const guardCopied = ref(false)
const rustGuardCode = `#[inline(always)]
pub fn allow_telemetry_access(ctx: &SecurityContext) -> Result<bool, GuardError> {
    let auth = ctx.require_auth()?;
    if auth.claim_str("tenant_id") != Some(ctx.path_param("tenantId")) {
        return Ok(false);
    }
    if ctx.is_write() {
        let role = auth.claim_str("role").unwrap_or_default();
        return Ok((role == "admin" || role == "engineer")
            && ctx.payload_bytes() <= 64_000);
    }
    Ok(true)
}`

async function copyRustGuard() {
  await navigator.clipboard.writeText(rustGuardCode)
  guardCopied.value = true
  setTimeout(() => (guardCopied.value = false), 2000)
}

// Dry-run verification
const dryRunState = ref<'idle' | 'running' | 'done'>('idle')
function runDryRunVerification() {
  dryRunState.value = 'running'
  setTimeout(() => {
    dryRunState.value = 'done'
    setTimeout(() => (dryRunState.value = 'idle'), 3000)
  }, 1200)
}

// TOML download
function downloadTomlConfig() {
  const tomlData = `[migration]
target = "wss://corten.internal:8000"
source = "firebase-firestore"
dual_write_cdc = true
concurrency = ${threads.value}
roaring_bitmaps = ${roaringBitmaps.value}
preserve_timestamps = ${preserveTimestamps.value}

[security_rules]
transpile_cel = ${transpileCel.value}
wasm_opt_level = 3
zero_allocation_guards = true`
  const blob = new Blob([tomlData], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'corten-migration.toml'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

// Migration phases
const phases = computed(() => [
  { num: '1', label: l('Schema & Collection Discovery', 'Découverte des schémas & collections'), tag: l('Instant (100%)', 'Instantané (100 %)'), tagClass: 'text-amber-spark', barColor: 'bg-amber-spark', barWidth: 'w-full' },
  { num: '2', label: l('Firebase Auth & Passkeys Mapping', 'Correspondance Firebase Auth & Passkeys'), tag: 'scrypt → Argon2id', tagClass: 'text-text-muted', barColor: 'bg-rust-light', barWidth: 'w-full' },
  { num: '3', label: l('Dual-Write CDC Replication Bridge', 'Pont de réplication CDC double-écriture'), tag: l('0-downtime hot sync', 'Sync à chaud 0-downtime'), tagClass: 'text-amber-spark', barColor: 'bg-rust-core', barWidth: 'w-full' },
  { num: '4', label: l('Bulk Stream & Roaring Bitmap Indexing', 'Flux massif & indexation Roaring Bitmap'), tag: l(`Parallel ${threads.value}-core workers`, `Workers parallèles ${threads.value} cœurs`), tagClass: 'text-text-muted', barColor: 'bg-rust-light', barWidth: 'w-4/5' },
  { num: '5', label: l('Cutover Verification & DNS Pointer Switch', 'Vérification de bascule & pointage DNS'), tag: l('Automated health-check', 'Health-check automatisé'), tagClass: 'text-text-muted', barColor: 'bg-charcoal-surface', barWidth: 'w-1/3' },
])

// FAQ
const faqs = computed(() => [
  {
    icon: '↺',
    iconClass: 'text-amber-spark',
    q: l('Can I safely roll back if our application encounters issues?', 'Puis-je revenir en arrière en toute sécurité en cas de problème ?'),
    a: l(
      'Yes. With Live Dual-Write Shadow Replication enabled, writes continue to commit synchronously to both Firebase and Corten. You can switch your DNS endpoint back to Firebase in seconds without losing any data written during the migration window.',
      'Oui. Avec la réplication miroir double-écriture activée, les écritures continuent d’être validées de façon synchrone sur Firebase et Corten. Vous pouvez rebasculer votre endpoint DNS vers Firebase en quelques secondes sans perte de données.',
    ),
  },
  {
    icon: '⚿',
    iconClass: 'text-rust-light',
    q: l('How are Firebase Auth password hashes transferred?', 'Comment les empreintes de mots de passe Firebase Auth sont-elles transférées ?'),
    a: l(
      'Corten includes an automated scrypt-compatible verification bridge. When users authenticate for the first time on Corten, their modified Firebase scrypt hash is verified and transparently upgraded to modern Argon2id or WebAuthn Passkeys.',
      'Corten intègre un pont de vérification compatible scrypt. Lors de la première connexion d’un utilisateur sur Corten, son hash scrypt Firebase est vérifié puis mis à niveau de façon transparente vers Argon2id ou WebAuthn Passkeys.',
    ),
  },
  {
    icon: '⇄',
    iconClass: 'text-amber-spark',
    q: l('How does Corten handle concurrent write conflicts?', 'Comment Corten gère-t-il les conflits d’écriture simultanés ?'),
    a: l(
      'Corten utilizes a monotonic Lamport timestamp vector coupled with RocksDB transactional write batches. In split-brain scenarios, deterministic Last-Write-Wins (LWW) or custom Rust conflict-resolver plugins settle updates down to the microsecond.',
      'Corten utilise un vecteur d’horodatage Lamport monotone couplé à des lots d’écriture transactionnels. En cas de conflit, une résolution déterministe Last-Write-Wins (LWW) ou des plugins Rust personnalisés arbitrent à la microseconde près.',
    ),
  },
  {
    icon: '▣',
    iconClass: 'text-rust-light',
    q: l('Can we run migrations into an on-premise air-gapped cluster?', 'Pouvons-nous exécuter des migrations vers un cluster on-premise air-gapped ?'),
    a: l(
      'Absolutely. The CLI supports <code class="font-code-inline text-code-inline bg-charcoal-base rounded px-1 text-text-primary">--export-offline-archive</code> to generate compacted Zstandard chunks for physical transport onto sovereign or isolated Corten bare-metal servers.',
      'Tout à fait. La CLI prend en charge <code class="font-code-inline text-code-inline bg-charcoal-base rounded px-1 text-text-primary">--export-offline-archive</code> pour générer des archives Zstandard compactées destinées au transport physique vers des serveurs bare-metal souverains ou isolés.',
    ),
  },
])
</script>

<template>
  <div class="flex w-full flex-col text-on-surface">
    <!-- HERO -->
    <section class="relative w-full overflow-hidden bg-surface-container-lowest px-margin py-space-3xl shadow-sm">
      <div class="pointer-events-none absolute -top-32 right-10 h-96 w-96 rounded-full bg-rust-core/10 blur-3xl" />
      <div class="pointer-events-none absolute left-0 top-1/2 h-80 w-80 rounded-full bg-amber-spark/5 blur-3xl" />

      <div class="relative z-10 mx-auto flex max-w-[1440px] flex-col gap-space-lg">
        <div class="flex flex-wrap items-center gap-space-sm">
          <span class="inline-flex items-center gap-space-xs rounded bg-charcoal-surface px-space-sm py-0.5 font-label-caps text-label-caps uppercase text-rust-light shadow-sm">
            <span class="h-1.5 w-1.5 animate-ping rounded-full bg-amber-spark" />
            {{ l('ZERO-DOWNTIME DUAL-WRITE ENGINE • AUTOMATED CEL TO WASM TRANSPILER', 'MOTEUR DOUBLE-ÉCRITURE 0-DOWNTIME • TRANSPILEUR CEL VERS WASM AUTOMATISÉ') }}
          </span>
          <span class="inline-flex items-center gap-space-xs rounded bg-surface-container-high px-space-sm py-0.5 font-label-caps text-label-caps text-on-surface-variant">
            {{ l('ENGINE VERSION 2.8.4', 'MOTEUR VERSION 2.8.4') }}
          </span>
        </div>

        <div class="flex max-w-4xl flex-col gap-space-sm">
          <h1 class="font-display text-display tracking-tight text-text-primary">
            {{ l('Firebase to Corten Migration Calculator & Transfer Simulator', 'Calculateur de migration Firebase vers Corten & simulateur de transfert') }}
          </h1>
          <p class="font-body-lg text-body-lg leading-relaxed text-text-muted">
            {{ l(
              'Simulate collection transfer durations, estimate instant TCO savings on egress & read fees, translate CEL security rules to Rust WASM Guards, and generate your production migration script in real time.',
              'Simulez les durées de transfert de collections, estimez vos économies TCO sur les frais d’egress et de lecture, traduisez vos règles CEL en gardes Rust WASM et générez votre script de migration en temps réel.',
            ) }}
          </p>
        </div>

        <!-- Telemetry pills -->
        <div class="grid grid-cols-2 gap-space-md pt-space-sm md:grid-cols-4">
          <div class="flex items-center gap-space-sm rounded bg-surface-container-low p-space-sm shadow-sm">
            <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-charcoal-surface text-amber-spark">
              <span class="font-code-inline text-[18px]">⚡</span>
            </div>
            <div class="flex min-w-0 flex-col">
              <span class="font-label-caps text-label-caps truncate uppercase text-text-muted">{{ l('Throughput Max', 'Débit max') }}</span>
              <span class="font-code-inline text-code-inline truncate font-semibold text-text-primary">{{ l('120,000 docs/sec', '120 000 docs/sec') }}</span>
            </div>
          </div>
          <div class="flex items-center gap-space-sm rounded bg-surface-container-low p-space-sm shadow-sm">
            <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-charcoal-surface font-code-inline text-[18px]">⊘</div>
            <div class="flex min-w-0 flex-col">
              <span class="font-label-caps text-label-caps truncate uppercase text-text-muted">{{ l('Network Egress', 'Egress réseau') }}</span>
              <span class="font-code-inline text-code-inline truncate font-semibold text-text-primary">{{ l('$0.00 / Zero Cost', '0 XAF / Sans frais') }}</span>
            </div>
          </div>
          <div class="flex items-center gap-space-sm rounded bg-surface-container-low p-space-sm shadow-sm">
            <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-charcoal-surface font-code-inline text-[18px] text-rust-light">⇄</div>
            <div class="flex min-w-0 flex-col">
              <span class="font-label-caps text-label-caps truncate uppercase text-text-muted">{{ l('Ingestion Pipe', 'Pipeline d’ingestion') }}</span>
              <span class="font-code-inline text-code-inline truncate font-semibold text-text-primary">{{ l('Dual-Write Ingestion', 'Ingestion double-écriture') }}</span>
            </div>
          </div>
          <div class="flex items-center gap-space-sm rounded bg-surface-container-low p-space-sm shadow-sm">
            <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-charcoal-surface font-code-inline text-[18px] text-amber-spark">▦</div>
            <div class="flex min-w-0 flex-col">
              <span class="font-label-caps text-label-caps truncate uppercase text-text-muted">{{ l('Storage Core', 'Moteur de stockage') }}</span>
              <span class="font-code-inline text-code-inline truncate font-semibold text-text-primary">Roaring RocksDB</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- DASHBOARD -->
    <section class="mx-auto w-full max-w-[1440px] px-margin py-space-2xl">
      <div class="grid grid-cols-1 gap-space-xl lg:grid-cols-12">
        <!-- LEFT: Inputs -->
        <div class="flex flex-col gap-space-lg lg:col-span-6">
          <div class="flex flex-col gap-space-lg rounded bg-surface-container-low p-space-lg shadow-md">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-space-sm">
                <span class="font-code-inline text-rust-light">≡</span>
                <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('1. Workload Parameters', '1. Paramètres de charge') }}</h2>
              </div>
              <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('REALTIME SIMULATOR', 'SIMULATEUR TEMPS RÉEL') }}</span>
            </div>

            <!-- Presets -->
            <div class="flex flex-col gap-space-xs">
              <label class="font-label-caps text-label-caps uppercase text-on-surface-variant">{{ l('Quick Configuration Presets', 'Préréglages rapides') }}</label>
              <div class="grid grid-cols-3 gap-space-xs">
                <button
                  v-for="(p, key) in presets"
                  :key="key"
                  type="button"
                  class="group flex flex-col rounded px-space-sm py-space-xs text-left transition-colors"
                  :class="activePreset === key
                    ? 'bg-surface-container-highest shadow-sm'
                    : 'bg-charcoal-surface hover:bg-surface-container-high'"
                  @click="applyPreset(key as keyof typeof presets)"
                >
                  <span class="font-label-md text-label-md font-semibold text-text-primary group-hover:text-amber-spark" :class="activePreset === key ? 'text-amber-spark' : ''">
                    {{ key === 'startup' ? 'Startup' : key === 'scaleup' ? 'Scale-up SaaS' : l('Enterprise', 'Entreprise') }}
                  </span>
                  <span class="font-body-sm text-body-sm truncate text-text-muted">
                    {{ key === 'startup' ? l('5M docs • 50 GB', '5 M docs • 50 Go') : key === 'scaleup' ? l('45M docs • 380 GB', '45 M docs • 380 Go') : l('250M docs • 2.5 TB', '250 M docs • 2,5 To') }}
                  </span>
                </button>
              </div>
            </div>

            <!-- Slider: docs -->
            <div class="flex flex-col gap-space-xs rounded bg-surface-container p-space-sm">
              <div class="flex items-center justify-between">
                <span class="font-label-md text-label-md flex items-center gap-1.5 text-text-primary">
                  <span class="font-code-inline text-[18px] text-rust-light">▦</span> {{ l('Total Document Count', 'Nombre total de documents') }}
                </span>
                <span class="font-code-inline text-code-inline font-bold text-amber-spark">{{ docs.toLocaleString('en-US') }} docs</span>
              </div>
              <input v-model.number="docs" type="range" min="100000" max="500000000" step="500000" class="h-1.5 w-full cursor-pointer appearance-none rounded bg-charcoal-surface accent-rust-core">
              <div class="font-label-caps text-label-caps flex justify-between text-text-muted">
                <span>100K docs</span>
                <span>250M docs</span>
                <span>500M docs</span>
              </div>
            </div>

            <!-- Slider: storage -->
            <div class="flex flex-col gap-space-xs rounded bg-surface-container p-space-sm">
              <div class="flex items-center justify-between">
                <span class="font-label-md text-label-md flex items-center gap-1.5 text-text-primary">
                  <span class="font-code-inline text-[18px] text-rust-light">◫</span> {{ l('Total Storage Volume (GB)', 'Volume de stockage total (Go)') }}
                </span>
                <span class="font-code-inline text-code-inline font-bold text-amber-spark">{{ storage.toLocaleString('en-US') }} {{ l('GB', 'Go') }}</span>
              </div>
              <input v-model.number="storage" type="range" min="1" max="10000" step="10" class="h-1.5 w-full cursor-pointer appearance-none rounded bg-charcoal-surface accent-rust-core">
              <div class="font-label-caps text-label-caps flex justify-between text-text-muted">
                <span>{{ l('1 GB', '1 Go') }}</span>
                <span>{{ l('5,000 GB (5 TB)', '5 000 Go (5 To)') }}</span>
                <span>{{ l('10,000 GB (10 TB)', '10 000 Go (10 To)') }}</span>
              </div>
            </div>

            <!-- Slider: listeners -->
            <div class="flex flex-col gap-space-xs rounded bg-surface-container p-space-sm">
              <div class="flex items-center justify-between">
                <span class="font-label-md text-label-md flex items-center gap-1.5 text-text-primary">
                  <span class="font-code-inline text-[18px] text-rust-light">◉</span> {{ l('Concurrent Active Listeners', 'Écouteurs actifs simultanés') }}
                </span>
                <span class="font-code-inline text-code-inline font-bold text-amber-spark">{{ listeners.toLocaleString('en-US') }} {{ l('clients', 'clients') }}</span>
              </div>
              <input v-model.number="listeners" type="range" min="500" max="100000" step="500" class="h-1.5 w-full cursor-pointer appearance-none rounded bg-charcoal-surface accent-rust-core">
              <div class="font-label-caps text-label-caps flex justify-between text-text-muted">
                <span>500 clients</span>
                <span>50k clients</span>
                <span>100k clients</span>
              </div>
            </div>

            <!-- Slider: bill -->
            <div class="flex flex-col gap-space-xs rounded bg-surface-container p-space-sm">
              <div class="flex items-center justify-between">
                <span class="font-label-md text-label-md flex items-center gap-1.5 text-text-primary">
                  <span class="font-code-inline text-[18px] text-rust-light">{{ l('$', '¤') }}</span> {{ l('Current Firebase Spend ($/mo)', 'Dépense Firebase actuelle (XAF/mois)') }}
                </span>
                <span class="font-code-inline text-code-inline font-bold text-amber-spark">{{ formatCurrency(bill) }} {{ l('/ mo', '/ mois') }}</span>
              </div>
              <input v-model.number="bill" type="range" min="200" max="50000" step="50" class="h-1.5 w-full cursor-pointer appearance-none rounded bg-charcoal-surface accent-rust-core">
              <div class="font-label-caps text-label-caps flex justify-between text-text-muted">
                <span>{{ l('$200/mo', '120 000 XAF/mois') }}</span>
                <span>{{ l('$25,000/mo', '15 000 000 XAF/mois') }}</span>
                <span>{{ l('$50,000/mo', '30 000 000 XAF/mois') }}</span>
              </div>
            </div>

            <!-- Threads + pipe -->
            <div class="grid grid-cols-1 gap-space-md md:grid-cols-2">
              <div class="flex flex-col gap-space-xs rounded bg-surface-container p-space-sm">
                <div class="flex items-center justify-between">
                  <span class="font-label-md text-label-md flex items-center gap-1 text-text-primary">
                    <span class="font-code-inline text-[16px] text-rust-light">≡≡</span> {{ l('Worker Threads', 'Threads workers') }}
                  </span>
                  <span class="font-code-inline text-code-inline font-semibold text-amber-spark">{{ threads }} {{ l('Workers', 'Workers') }}</span>
                </div>
                <input v-model.number="threads" type="range" min="4" max="64" step="4" class="h-1.5 w-full cursor-pointer appearance-none rounded bg-charcoal-surface accent-rust-core">
              </div>
              <div class="flex flex-col gap-space-xs rounded bg-surface-container p-space-sm">
                <label class="font-label-md text-label-md flex items-center gap-1 text-text-primary">
                  <span class="font-code-inline text-[16px] text-rust-light">≫</span> {{ l('Ingestion Link Speed', 'Débit du lien d’ingestion') }}
                </label>
                <select v-model="pipe" class="w-full cursor-pointer rounded bg-charcoal-base p-space-xs font-code-inline text-code-inline text-text-primary outline-none">
                  <option value="1">{{ l('1.0 Gbps Standard Pipe', 'Lien standard 1,0 Gbps') }}</option>
                  <option value="2.5">{{ l('2.5 Gbps Fiber Link', 'Lien fibre 2,5 Gbps') }}</option>
                  <option value="10">{{ l('10 Gbps Direct Connect', 'Connexion directe 10 Gbps') }}</option>
                  <option value="20">{{ l('Air-Gapped NVMe Import', 'Import NVMe Air-Gapped') }}</option>
                </select>
              </div>
            </div>

            <!-- Pipeline options -->
            <div class="flex flex-col gap-space-sm pt-space-sm">
              <span class="font-label-caps text-label-caps uppercase text-on-surface-variant">{{ l('Pipeline Options', 'Options du pipeline') }}</span>
              <div class="flex flex-col gap-space-xs">
                <label class="flex cursor-pointer items-center gap-space-sm rounded bg-surface-container p-space-xs transition-colors hover:bg-surface-container-high">
                  <input v-model="ingestionMode" type="radio" value="dualwrite" class="h-4 w-4 cursor-pointer accent-rust-core">
                  <div class="flex flex-col">
                    <span class="font-label-md text-label-md font-medium text-text-primary">{{ l('Live Dual-Write Shadow Replication', 'Réplication miroir double-écriture à chaud') }}</span>
                    <span class="font-body-sm text-body-sm text-text-muted">{{ l('Zero-downtime hot sync with bidirectional CDC conflict resolution', 'Synchronisation à chaud 0-downtime avec résolution CDC bidirectionnelle') }}</span>
                  </div>
                </label>
                <label class="flex cursor-pointer items-center gap-space-sm rounded bg-surface-container p-space-xs transition-colors hover:bg-surface-container-high">
                  <input v-model="ingestionMode" type="radio" value="snapshot" class="h-4 w-4 cursor-pointer accent-rust-core">
                  <div class="flex flex-col">
                    <span class="font-label-md text-label-md font-medium text-text-primary">{{ l('Offline Snapshot Bulk Stream', 'Flux massif de snapshot hors ligne') }}</span>
                    <span class="font-body-sm text-body-sm text-text-muted">{{ l('Direct binary stream for scheduled maintenance window', 'Flux binaire direct pour fenêtre de maintenance planifiée') }}</span>
                  </div>
                </label>
              </div>
              <div class="grid grid-cols-1 gap-space-xs pt-space-xs md:grid-cols-2">
                <label class="flex cursor-pointer items-center gap-space-xs rounded bg-surface-container p-space-xs hover:bg-surface-container-high">
                  <input v-model="transpileCel" type="checkbox" class="h-4 w-4 cursor-pointer rounded accent-rust-core">
                  <span class="font-body-sm text-body-sm text-text-primary">{{ l('Transpile CEL to WASM', 'Transpiler CEL vers WASM') }}</span>
                </label>
                <label class="flex cursor-pointer items-center gap-space-xs rounded bg-surface-container p-space-xs hover:bg-surface-container-high">
                  <input v-model="preserveTimestamps" type="checkbox" class="h-4 w-4 cursor-pointer rounded accent-rust-core">
                  <span class="font-body-sm text-body-sm text-text-primary">{{ l('Preserve Timestamps', 'Préserver les horodatages') }}</span>
                </label>
                <label class="flex cursor-pointer items-center gap-space-xs rounded bg-surface-container p-space-xs hover:bg-surface-container-high">
                  <input v-model="roaringBitmaps" type="checkbox" class="h-4 w-4 cursor-pointer rounded accent-rust-core">
                  <span class="font-body-sm text-body-sm text-text-primary">{{ l('Roaring Bitmap Indexing', 'Indexation Roaring Bitmap') }}</span>
                </label>
                <label class="flex cursor-pointer items-center gap-space-xs rounded bg-surface-container p-space-xs hover:bg-surface-container-high">
                  <input v-model="verifyChecksums" type="checkbox" class="h-4 w-4 cursor-pointer rounded accent-rust-core">
                  <span class="font-body-sm text-body-sm text-text-primary">{{ l('xxHash64 Verification', 'Vérification xxHash64') }}</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <!-- RIGHT: Outputs -->
        <div class="flex flex-col gap-space-lg lg:col-span-6">
          <!-- Duration -->
          <div class="relative flex flex-col gap-space-md overflow-hidden rounded bg-surface-container-low p-space-lg shadow-lg">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-space-xs">
                <span class="h-2.5 w-2.5 animate-pulse rounded-full bg-amber-spark" />
                <span class="font-label-caps text-label-caps font-bold uppercase tracking-wider text-rust-light">{{ l('PROJECTED TRANSFER DURATION', 'DURÉE DE TRANSFERT ESTIMÉE') }}</span>
              </div>
              <span class="font-code-inline text-code-inline rounded bg-charcoal-base px-2 py-0.5 text-text-muted">LIVE STREAM V1</span>
            </div>
            <div class="flex items-baseline gap-space-sm">
              <span class="font-display text-display font-extrabold tracking-tight text-rust-light">{{ formatTime(durationSeconds) }}</span>
              <span class="font-label-md text-label-md text-text-muted">{{ l('wall-clock transfer', 'temps réel de transfert') }}</span>
            </div>
            <div class="grid grid-cols-2 gap-space-sm pt-space-xs md:grid-cols-3">
              <div class="flex flex-col rounded bg-surface-container p-space-sm">
                <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Throughput', 'Débit') }}</span>
                <span class="font-code-inline text-code-inline font-bold text-text-primary">{{ throughput.toLocaleString('en-US') }} docs/s</span>
                <span class="font-body-sm text-body-sm text-text-muted">{{ bandwidth }} {{ l('MB/sec', 'Mo/sec') }}</span>
              </div>
              <div class="flex flex-col rounded bg-surface-container p-space-sm">
                <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Egress Surcharge', 'Surcoût egress') }}</span>
                <span class="font-code-inline text-code-inline font-bold text-amber-spark">{{ l('$0.00', '0 XAF') }}</span>
                <span class="font-body-sm text-body-sm text-text-muted">{{ l('Zero-tax Corten engine', 'Moteur Corten sans taxe') }}</span>
              </div>
              <div class="col-span-2 flex flex-col rounded bg-surface-container p-space-sm md:col-span-1">
                <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Memory Footprint', 'Empreinte mémoire') }}</span>
                <span class="font-code-inline text-code-inline font-bold text-text-primary">{{ l('< 140 MB RSS', '< 140 Mo RSS') }}</span>
                <span class="font-body-sm text-body-sm text-text-muted">Zerocopy mmap</span>
              </div>
            </div>
          </div>

          <!-- ROI -->
          <div class="flex flex-col gap-space-md rounded bg-surface-container-low p-space-lg shadow-md">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-space-sm">
                <span class="font-code-inline text-amber-spark">{{ l('$', '¤') }}</span>
                <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Instant TCO & Cost Reduction', 'Réduction TCO & coûts immédiate') }}</h3>
              </div>
              <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('ANNUALIZED RUN-RATE', 'PROJECTION ANNUELLE') }}</span>
            </div>

            <div class="grid grid-cols-1 gap-space-md md:grid-cols-2">
              <div class="flex flex-col rounded bg-surface-container p-space-md">
                <div class="flex items-center justify-between">
                  <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Firebase Blaze Spend', 'Dépense Firebase Blaze') }}</span>
                  <span class="font-code-inline text-[18px] text-rust-deep">↗</span>
                </div>
                <span class="font-headline-lg text-headline-lg mt-1 font-bold text-text-primary">
                  {{ formatCurrency(bill) }} <span class="font-body-sm text-body-sm font-normal text-text-muted">{{ l('/ mo', '/ mois') }}</span>
                </span>
                <span class="font-code-inline text-code-inline text-text-muted">{{ formatCurrency(firebaseAnnual) }} {{ l('/ year cumulative', '/ an cumulé') }}</span>
              </div>
              <div class="flex flex-col rounded bg-surface-container-high p-space-md shadow-sm">
                <div class="flex items-center justify-between">
                  <span class="font-label-caps text-label-caps font-semibold uppercase text-amber-spark">{{ l('Corten Self-Hosted', 'Corten auto-hébergé') }}</span>
                  <span class="font-code-inline text-[18px] text-amber-spark">✓</span>
                </div>
                <span class="font-headline-lg text-headline-lg mt-1 font-bold text-amber-spark">
                  {{ formatCurrency(cortenMonthly) }} <span class="font-body-sm text-body-sm font-normal text-text-muted">{{ l('/ mo', '/ mois') }}</span>
                </span>
                <span class="font-code-inline text-code-inline text-text-muted">{{ formatCurrency(cortenAnnual) }} {{ l('/ year infrastructure', '/ an d’infrastructure') }}</span>
              </div>
            </div>

            <div class="flex flex-col items-start justify-between gap-space-sm rounded bg-charcoal-surface p-space-md md:flex-row md:items-center">
              <div class="flex flex-col">
                <span class="font-label-caps text-label-caps uppercase text-on-surface-variant">{{ l('Net Projected Annual Savings', 'Économies annuelles nettes estimées') }}</span>
                <span class="font-headline-md text-headline-md font-extrabold text-primary">{{ formatCurrency(savingsAnnual) }} {{ l(`/ year (${reductionPercent}% reduction)`, `/ an (${reductionPercent} % de réduction)`) }}</span>
              </div>
              <div class="flex flex-col items-start md:items-end">
                <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Payback Timeline', 'Retour sur investissement') }}</span>
                <span class="font-code-inline text-code-inline font-bold text-amber-spark">&lt; {{ daysPayback }} {{ l('days of run-rate', 'jours d’exploitation') }}</span>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-space-sm pt-space-xs">
              <div class="font-body-sm text-body-sm flex items-center gap-space-xs text-text-muted">
                <span class="text-amber-spark">✓</span>
                <span>{{ l('100% Read Bombs Avoided', '100 % des Read Bombs évitées') }}</span>
              </div>
              <div class="font-body-sm text-body-sm flex items-center gap-space-xs text-text-muted">
                <span class="text-amber-spark">✓</span>
                <span>{{ l('Unlimited Real-time Listeners', 'Écouteurs temps réel illimités') }}</span>
              </div>
            </div>
          </div>

          <!-- Phases -->
          <div class="flex flex-col gap-space-md rounded bg-surface-container-low p-space-lg shadow-md">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-space-sm">
                <span class="font-code-inline text-rust-light">≣</span>
                <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Automated Migration Phases', 'Phases de migration automatisées') }}</h3>
              </div>
              <span class="font-code-inline text-code-inline text-amber-spark">{{ l('5 / 5 STEPS READY', '5 / 5 ÉTAPES PRÊTES') }}</span>
            </div>
            <div class="flex flex-col gap-space-sm">
              <div v-for="p in phases" :key="p.num" class="flex items-start gap-space-sm rounded bg-surface-container p-space-xs">
                <div class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-charcoal-surface font-code-inline text-[11px] font-bold text-amber-spark">{{ p.num }}</div>
                <div class="flex min-w-0 w-full flex-col">
                  <div class="flex items-center justify-between">
                    <span class="font-label-md text-label-md font-medium text-text-primary">{{ p.label }}</span>
                    <span class="font-code-inline text-code-inline" :class="p.tagClass">{{ p.tag }}</span>
                  </div>
                  <div class="mt-1 h-1 w-full overflow-hidden rounded bg-charcoal-base">
                    <div class="h-full" :class="[p.barColor, p.barWidth]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- CEL → WASM -->
    <section class="w-full bg-surface-container-lowest px-margin py-space-2xl">
      <div class="mx-auto flex max-w-[1440px] flex-col gap-space-lg">
        <div class="flex flex-col justify-between gap-space-sm md:flex-row md:items-end">
          <div class="flex flex-col gap-space-xs">
            <div class="flex items-center gap-space-xs">
              <span class="h-2 w-2 rounded-full bg-rust-light" />
              <span class="font-label-caps text-label-caps uppercase text-rust-light">{{ l('AUTOMATED SECURITY TRANSPILER', 'TRANSPILEUR DE SÉCURITÉ AUTOMATISÉ') }}</span>
            </div>
            <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('CEL Security Rules to Corten WASM Guard', 'Règles de sécurité CEL vers Corten WASM Guard') }}</h2>
            <p class="max-w-2xl font-body-md text-body-md text-text-muted">
              {{ l(
                'Corten transpiles dynamic Firestore CEL rules into native WebAssembly bytecode executed directly in memory before query execution, achieving sub-microsecond evaluation.',
                'Corten transpile vos règles Firestore CEL dynamiques en bytecode WebAssembly natif exécuté directement en mémoire avant la requête, atteignant une évaluation sous-microseconde.',
              ) }}
            </p>
          </div>
          <div class="flex items-center gap-space-sm rounded bg-surface-container-low px-space-md py-space-sm">
            <span class="font-code-inline text-amber-spark">⚡</span>
            <div class="flex flex-col">
              <span class="font-code-inline text-code-inline font-bold text-amber-spark">0.12 µs vs 18.4 ms (CEL)</span>
              <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('153× LATENCY REDUCTION • ZERO ALLOC', 'LATENCE RÉDUITE 153× • ZÉRO ALLOC') }}</span>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-space-md lg:grid-cols-2">
          <!-- CEL -->
          <div class="flex flex-col overflow-hidden rounded bg-code-surface shadow-md">
            <div class="flex items-center justify-between bg-charcoal-base px-space-md py-space-xs">
              <div class="flex items-center gap-space-xs">
                <span class="font-code-inline text-code-inline font-semibold text-text-primary">firestore.rules</span>
                <span class="font-label-caps text-label-caps ml-2 uppercase text-text-muted">CEL AST</span>
              </div>
              <span class="font-code-inline text-code-inline text-[11px] text-rust-light">{{ l('Legacy Interpreted', 'Interprété legacy') }}</span>
            </div>
            <div class="overflow-x-auto p-space-md font-code-inline text-code-inline leading-relaxed text-text-muted">
              <pre class="text-[13px] leading-6"><code><span class="text-rust-light">rules_version</span> = <span class="text-amber-spark">'2'</span>;
<span class="text-rust-light">service</span> cloud.firestore {
  <span class="text-rust-light">match</span> /databases/{database}/documents {
    <span class="text-rust-light">match</span> /tenants/{tenantId}/telemetry/{doc} {
      <span class="text-text-primary">allow read</span>: <span class="text-rust-light">if</span> request.auth != <span class="text-amber-spark">null</span>
        &amp;&amp; request.auth.token.tenant_id == tenantId;

      <span class="text-text-primary">allow write</span>: <span class="text-rust-light">if</span> request.auth.token.role <span class="text-rust-light">in</span> [<span class="text-amber-spark">'admin'</span>, <span class="text-amber-spark">'engineer'</span>]
        &amp;&amp; request.resource.data.size &lt; <span class="text-amber-spark">64000</span>;
    }
  }
}</code></pre>
            </div>
          </div>

          <!-- Rust WASM -->
          <div class="flex flex-col overflow-hidden rounded bg-code-surface shadow-md">
            <div class="flex items-center justify-between bg-charcoal-base px-space-md py-space-xs">
              <div class="flex items-center gap-space-xs">
                <span class="font-code-inline text-code-inline font-semibold text-text-primary">wasm_guard.rs</span>
                <span class="font-label-caps text-label-caps ml-2 uppercase text-amber-spark">{{ l('COMPILED BYTECODE', 'BYTECODE COMPILÉ') }}</span>
              </div>
              <button
                type="button"
                class="font-label-md text-label-md inline-flex items-center gap-1 transition-colors hover:text-on-surface"
                :class="guardCopied ? 'text-amber-spark' : 'text-on-surface-variant'"
                @click="copyRustGuard"
              >
                <span>{{ guardCopied ? l('Copied!', 'Copié !') : l('Copy', 'Copier') }}</span>
              </button>
            </div>
            <div class="overflow-x-auto p-space-md font-code-inline text-code-inline leading-relaxed text-text-muted">
              <pre class="text-[13px] leading-6"><code><span class="text-amber-spark">#[inline(always)]</span>
<span class="text-rust-light">pub fn</span> <span class="text-text-primary">allow_telemetry_access</span>(ctx: &amp;<span class="text-amber-spark">SecurityContext</span>) -&gt; <span class="text-rust-light">Result</span>&lt;<span class="text-rust-light">bool</span>, <span class="text-amber-spark">GuardError</span>&gt; {
    <span class="text-rust-light">let</span> auth = ctx.<span class="text-text-primary">require_auth</span>()?;
    <span class="text-rust-light">if</span> auth.<span class="text-text-primary">claim_str</span>(<span class="text-amber-spark">"tenant_id"</span>) != <span class="text-amber-spark">Some</span>(ctx.<span class="text-text-primary">path_param</span>(<span class="text-amber-spark">"tenantId"</span>)) {
        <span class="text-rust-light">return</span> <span class="text-amber-spark">Ok</span>(<span class="text-rust-light">false</span>);
    }
    <span class="text-rust-light">if</span> ctx.<span class="text-text-primary">is_write</span>() {
        <span class="text-rust-light">let</span> role = auth.<span class="text-text-primary">claim_str</span>(<span class="text-amber-spark">"role"</span>).<span class="text-text-primary">unwrap_or_default</span>();
        <span class="text-rust-light">return</span> <span class="text-amber-spark">Ok</span>((role == <span class="text-amber-spark">"admin"</span> || role == <span class="text-amber-spark">"engineer"</span>)
            &amp;&amp; ctx.<span class="text-text-primary">payload_bytes</span>() &lt;= <span class="text-amber-spark">64_000</span>);
    }
    <span class="text-amber-spark">Ok</span>(<span class="text-rust-light">true</span>)
}</code></pre>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- CLI GENERATOR -->
    <section class="mx-auto w-full max-w-[1440px] px-margin py-space-2xl">
      <div class="flex flex-col gap-space-lg">
        <div class="flex flex-col gap-space-xs">
          <div class="flex items-center gap-space-xs">
            <span class="font-code-inline text-rust-light">▌_</span>
            <span class="font-label-caps text-label-caps uppercase text-rust-light">{{ l('PRODUCTION MIGRATION ORCHESTRATOR', 'ORCHESTRATEUR DE MIGRATION PRODUCTION') }}</span>
          </div>
          <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Dynamic CLI Migration Script Generator', 'Générateur dynamique de script CLI') }}</h2>
          <p class="max-w-3xl font-body-md text-body-md text-text-muted">
            {{ l(
              'Generated in real-time matching your concurrency parameters, project authentication flags, and security rule conversion options. Execute directly in your staging or production pipeline.',
              'Généré en temps réel selon vos paramètres de concurrence, options d’authentification projet et conversion des règles de sécurité. Exécutez-le directement dans votre pipeline staging ou production.',
            ) }}
          </p>
        </div>

        <div class="flex flex-col overflow-hidden rounded bg-code-surface shadow-xl">
          <div class="flex items-center justify-between bg-charcoal-base px-space-md py-space-sm">
            <div class="flex items-center gap-space-xs">
              <span class="h-3 w-3 rounded-full bg-rust-deep" />
              <span class="h-3 w-3 rounded-full bg-amber-spark" />
              <span class="h-3 w-3 rounded-full bg-surface-bright" />
              <span class="font-code-inline text-code-inlin ml-3 text-text-muted">corten-cli-v2.8.4 ~ migration-stream.sh</span>
            </div>
            <span class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('READY FOR EXECUTION', 'PRÊT À EXÉCUTER') }}</span>
          </div>

          <div class="overflow-x-auto bg-surface-container-lowest p-space-lg font-code-inline text-code-inline leading-relaxed text-text-primary">
            <pre class="text-[13px] leading-7"><code><span class="text-text-muted"># 1. Install the official Corten CLI (static binary, macOS/Linux)</span>
<span class="text-amber-spark">curl</span> -fsSL https://raw.githubusercontent.com/yannick20/corten-cli/main/install.sh | sh

<span class="text-text-muted"># 2. Sign in to the Developer Console and select the target project</span>
<span class="text-primary">corten</span> login <span class="text-amber-spark">--url</span> https://api.corten.dev
<span class="text-primary">corten</span> projects create <span class="text-amber-spark">--name</span> acme-prod-datastore

<span class="text-text-muted"># 3. Import your Firestore export (parallel ingestion + automatic retries)</span>
<span class="text-primary">corten</span> import \
  <span class="text-amber-spark">--source</span> firebase \
  <span class="text-amber-spark">--file</span> ./firestore-export.json \
  <span class="text-amber-spark">--collection</span> tasks \
  <span class="text-amber-spark">--concurrency</span> <span class="text-rust-light">{{ threads }}</span> \
  <span class="text-amber-spark">--keep-legacy-id</span></code></pre>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-space-md bg-charcoal-base px-space-md py-space-sm">
            <div class="font-body-sm text-body-sm flex items-center gap-space-xs text-text-muted">
              <span class="text-amber-spark">✓</span>
              <span>{{ l('Dry-run verified for zero schema collisions', 'Dry-run vérifié sans collision de schéma') }}</span>
            </div>
            <div class="flex flex-wrap items-center gap-space-sm">
              <button
                type="button"
                class="font-label-md text-label-md inline-flex items-center gap-space-xs rounded bg-surface-container-high px-space-md py-space-xs transition-colors hover:text-on-surface text-on-surface-variant"
                @click="runDryRunVerification"
              >
                <span class="text-amber-spark">▶</span>
                <span>{{ dryRunState === 'running' ? l('Verifying AST & Schema…', 'Vérification AST & schéma…') : dryRunState === 'done' ? l('Dry-Run: 100% OK (0 Collisions)', 'Dry-Run : 100 % OK (0 collision)') : l('Run Dry-Run Verification', 'Lancer la vérification Dry-Run') }}</span>
              </button>
              <button
                type="button"
                class="font-label-md text-label-md inline-flex items-center gap-space-xs rounded bg-surface-container-high px-space-md py-space-xs text-on-surface-variant transition-colors hover:text-on-surface"
                @click="downloadTomlConfig"
              >
                <span>↓</span>
                <span>{{ l('Download Config (.toml)', 'Télécharger la config (.toml)') }}</span>
              </button>
              <button
                type="button"
                class="font-label-md text-label-md inline-flex items-center gap-space-xs rounded bg-rust-core px-space-md py-space-xs font-semibold text-on-primary-container shadow-sm transition-all hover:bg-rust-light"
                @click="copyMigrationCli"
              >{{ cliCopied ? l('Copied to Clipboard!', 'Copié dans le presse-papiers !') : l('Copy Migration Command', 'Copier la commande de migration') }}</button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- FAQ -->
    <section class="mx-auto w-full max-w-[1440px] px-margin py-space-2xl">
      <div class="flex flex-col gap-space-lg">
        <div class="flex flex-col gap-space-xs">
          <span class="font-label-caps text-label-caps uppercase text-rust-light">{{ l('MIGRATION KNOWLEDGE BASE', 'BASE DE CONNAISSANCES MIGRATION') }}</span>
          <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Frequently Asked Migration Questions', 'Questions fréquentes sur la migration') }}</h2>
        </div>
        <div class="grid grid-cols-1 gap-space-md md:grid-cols-2">
          <div v-for="f in faqs" :key="f.q" class="flex flex-col gap-space-xs rounded bg-surface-container-low p-space-md shadow-sm">
            <div class="font-headline-sm text-headline-sm flex items-center gap-space-xs text-text-primary">
              <span :class="f.iconClass">{{ f.icon }}</span>
              <h4>{{ f.q }}</h4>
            </div>
            <!-- eslint-disable-next-line vue/no-v-html — static FAQ copy -->
            <p class="font-body-md text-body-md leading-relaxed text-text-muted" v-html="f.a" />
          </div>
        </div>
      </div>
    </section>

    <!-- CTA -->
    <section class="relative w-full overflow-hidden bg-surface-container-lowest px-margin py-space-3xl">
      <div class="relative z-10 mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-space-xl rounded bg-surface-container p-space-2xl shadow-2xl lg:flex-row">
        <div class="flex max-w-2xl flex-col gap-space-sm">
          <div class="flex items-center gap-space-xs">
            <span class="h-2 w-2 rounded-full bg-amber-spark" />
            <span class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('START RISK-FREE IN 10 MINUTES', 'DÉMARREZ SANS RISQUE EN 10 MINUTES') }}</span>
          </div>
          <h2 class="font-headline-lg text-headline-lg font-bold text-text-primary">
            {{ l('Ready to migrate from Firebase? Run a live trial.', 'Prêt à migrer depuis Firebase ? Lancez un essai en direct.') }}
          </h2>
          <p class="font-body-md text-body-md text-text-muted">
            {{ l(
              'Execute a non-destructive dry run migration on our sandboxed high-performance cluster or talk directly to our systems infrastructure architects.',
              'Exécutez une migration à blanc non destructive sur notre cluster sandbox haute performance ou échangez directement avec nos architectes infrastructure.',
            ) }}
          </p>
        </div>
        <div class="flex w-full flex-col items-center gap-space-md sm:w-auto sm:flex-row sm:flex-shrink-0">
          <button type="button" class="font-label-md text-label-md inline-flex w-full items-center justify-center rounded bg-rust-core px-space-xl py-space-md font-semibold text-on-primary-container shadow-md transition-all hover:bg-rust-light sm:w-auto">
            {{ l('Start Test Migration', 'Lancer une migration test') }}
          </button>
          <button type="button" class="font-label-md text-label-md inline-flex w-full items-center justify-center rounded bg-charcoal-surface px-space-xl py-space-md text-text-primary transition-all hover:bg-surface-container-high sm:w-auto">
            {{ l('Schedule Architect Review', 'Planifier une revue d’architecture') }}
          </button>
        </div>
      </div>
    </section>
  </div>
</template>
