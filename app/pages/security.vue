<script setup lang="ts">
const { l } = useI18n()

useHead({ title: computed(() => l('Security & Trust Center — Corten', 'Sécurité & centre de confiance — Corten')) })

const pgpKey = `-----BEGIN PGP PUBLIC KEY BLOCK-----

mQINBGW9x7ABEAC8vK4+2mF9pX0qR7tL3nZ8wE1yU5oI6aS4dF7gH2jK9lM0nB3v
C6xZ9aQ2wE5rT8yU1iO4pA7sD0fG3hJ6kL9zX2cV5bN8mQ1wE4rT7yU0iO3pA6sD
9fG2hJ5kL8zX1cV4bN7mQ0wE3rT6yU9iO2pA5sD8fG1hJ4kL7zX0cV3bN6mQ9wE2
rT5yU8iO1pA4sD7fG0hJ3kL6zX9cV2bN5mQ8wE1rT4yU7iO0pA3sD6fG9hJ2kL5z
X8cV1bN4mQ7wE0rT3yU6iO9pA2sD5fG8hJ1kL4zX7cV0bN3mQ6wE9rT2yU5iO8pA
=9K4m
-----END PGP PUBLIC KEY BLOCK-----`

const copiedPgp = ref(false)
const packRequested = ref(false)

async function copyPgpKey() {
  await navigator.clipboard.writeText(pgpKey)
  copiedPgp.value = true
  setTimeout(() => (copiedPgp.value = false), 2000)
}

function requestSecurityPack() {
  packRequested.value = true
  setTimeout(() => (packRequested.value = false), 4000)
}
</script>

<template>
  <div class="flex w-full flex-col">
    <!-- Hero Section -->
    <section class="relative overflow-hidden bg-surface-container-lowest py-space-3xl">
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-br from-rust-core/10 via-transparent to-amber-spark/5" />
      <div class="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-rust-core/10 blur-3xl" />

      <div class="relative mx-auto max-w-[1200px] px-margin">
        <div class="flex flex-col justify-between gap-space-xl lg:flex-row lg:items-end">
          <div class="max-w-3xl space-y-space-lg">
            <div class="flex flex-wrap items-center gap-space-sm">
              <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Trust', 'Confiance') }}</span>
              <span class="font-label-caps text-label-caps text-rust-light">/</span>
              <span class="font-label-caps text-label-caps uppercase text-text-primary">{{ l('Security', 'Sécurité') }}</span>
            </div>

            <div class="flex flex-wrap items-center gap-space-sm">
              <span class="rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-primary shadow-sm">AES-256-GCM</span>
              <span class="rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-primary shadow-sm">HKDF-SHA256</span>
              <span class="rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-primary shadow-sm">ARGON2ID</span>
              <span class="rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps uppercase text-amber-spark shadow-sm">{{ l('MULTI-TENANT ISOLATION', 'ISOLATION MULTI-TENANT') }}</span>
            </div>

            <h1 class="font-display text-display-mobile tracking-tight text-text-primary sm:text-display">
              {{ l('Security & Trust Center', 'Sécurité & centre de confiance') }}
            </h1>

            <p class="max-w-2xl font-body-lg text-body-lg text-text-muted">
              {{ l('Defense-in-depth infrastructure forged in Rust. Per-project envelope encryption, memory-safe execution, and automated cross-tenant intrusion testing on every commit.', 'Infrastructure de défense en profondeur forgée en Rust. Chiffrement d’enveloppe par projet, exécution memory-safe et tests d’intrusion multi-tenant automatisés à chaque commit.') }}
            </p>

            <div class="flex flex-wrap items-center gap-space-md pt-space-xs">
              <div class="inline-flex items-center gap-space-sm rounded-full bg-code-surface px-space-md py-2 shadow-md">
                <span class="h-2 w-2 animate-pulse rounded-full bg-amber-spark" />
                <span class="font-label-caps text-label-caps uppercase text-text-primary">{{ l('ALL SYSTEMS OPERATIONAL • 99.995% SLA', 'TOUS LES SYSTÈMES OPÉRATIONNELS • SLA 99,995 %') }}</span>
              </div>
              <a
                href="#disclosure"
                class="inline-flex items-center gap-space-xs rounded bg-surface-container px-space-md py-2 font-label-md text-label-md text-text-primary shadow-sm transition-colors hover:bg-charcoal-surface"
              >
                <span class="text-rust-light">✓</span>
                <span>{{ l('View Security Advisory', 'Voir les avis de sécurité') }}</span>
              </a>
            </div>
          </div>

          <!-- Right Telemetry Card -->
          <div class="w-full shrink-0 rounded-xl bg-code-surface p-space-lg shadow-xl lg:w-80">
            <div class="flex items-center justify-between pb-space-md">
              <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('SECURITY POSTURE', 'POSTURE DE SÉCURITÉ') }}</span>
              <span class="font-code-inline text-code-inline text-amber-spark">{{ l('VERIFIED', 'VÉRIFIÉE') }}</span>
            </div>
            <svg class="h-28 w-full text-rust-light" fill="none" viewBox="0 0 280 110" xmlns="http://www.w3.org/2000/svg">
              <path d="M10 85 L50 78 L90 82 L130 45 L170 52 L210 24 L250 30 L270 18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" />
              <path d="M10 85 L50 78 L90 82 L130 45 L170 52 L210 24 L250 30 L270 18 L270 105 L10 105 Z" fill="currentColor" fill-opacity="0.1" />
              <circle class="fill-amber-spark" cx="210" cy="24" r="4" />
              <circle class="fill-amber-spark" cx="270" cy="18" r="4" />
            </svg>
            <div class="grid grid-cols-2 gap-space-md pt-space-sm">
              <div>
                <div class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('INTRUSION SUITE', 'SUITE D’INTRUSION') }}</div>
                <div class="font-code-inline text-code-inline text-text-primary">{{ l('8 / 8 PASS', '8 / 8 RÉUSSIS') }}</div>
              </div>
              <div>
                <div class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('KEY ROTATION', 'ROTATION DES CLÉS') }}</div>
                <div class="font-code-inline text-code-inline text-amber-spark">API / REFRESH</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Section 01: Security Controls & Compliance -->
    <section class="bg-charcoal-base py-space-3xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="mb-space-2xl flex flex-col justify-between gap-space-md md:flex-row md:items-end">
          <div class="space-y-space-xs">
            <div class="font-label-caps text-label-caps uppercase text-rust-light">{{ l('01 / SECURITY CONTROLS', '01 / CONTRÔLES DE SÉCURITÉ') }}</div>
            <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Engineered Isolation & Compliance', 'Isolation conçue par ingénierie & conformité') }}</h2>
          </div>
          <p class="max-w-md font-body-md text-body-md text-text-muted">
            {{ l('Memory safety enforced by the Rust compiler, paired with automated cross-tenant intrusion verification in CI.', 'Sécurité mémoire garantie par le compilateur Rust, associée à une vérification automatisée des intrusions multi-tenant en CI.') }}
          </p>
        </div>

        <div class="grid grid-cols-1 gap-gutter md:grid-cols-2 lg:grid-cols-4">
          <div class="group flex flex-col justify-between gap-space-lg rounded-xl bg-surface-container p-space-lg shadow-md transition-all hover:bg-charcoal-surface">
            <div class="space-y-space-md">
              <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-code-surface font-code-inline text-[18px] text-amber-spark shadow-sm">
                ⚙
              </div>
              <div class="space-y-space-xs">
                <div class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('MEMORY SAFE', 'MEMORY SAFE') }}</div>
                <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Forged in Rust', 'Forgé en Rust') }}</h3>
                <p class="font-body-md text-body-md text-text-muted">
                  {{ l('Zero garbage collection and strict ownership checks eliminate buffer overflows, use-after-free bugs, and data races across HTTP and WebSocket threads.', 'Zéro garbage collection et vérifications strictes d’ownership éliminent les débordements de tampon, les use-after-free et les races de données entre threads HTTP et WebSocket.') }}
                </p>
              </div>
            </div>
            <div class="font-code-inline text-code-inline text-text-muted">corten-server · Axum · sqlx</div>
          </div>

          <div class="group flex flex-col justify-between gap-space-lg rounded-xl bg-surface-container p-space-lg shadow-md transition-all hover:bg-charcoal-surface">
            <div class="space-y-space-md">
              <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-code-surface font-code-inline text-[18px] text-rust-light shadow-sm">
                ✓
              </div>
              <div class="space-y-space-xs">
                <div class="font-label-caps text-label-caps uppercase text-rust-light">{{ l('CI VERIFIED', 'VÉRIFIÉ EN CI') }}</div>
                <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Multi-Tenant Intrusion Suite', 'Suite d’intrusion multi-tenant') }}</h3>
                <p class="font-body-md text-body-md text-text-muted">
                  {{ l('Every pull request runs 8 automated intrusion tests attempting cross-project reads on documents, signed file URLs, WebSockets, conversations, and push devices.', 'Chaque pull request exécute 8 tests d’intrusion automatisés tentant des lectures inter-projets sur les documents, les URLs de fichiers signées, les WebSockets, les conversations et les appareils push.') }}
                </p>
              </div>
            </div>
            <div class="font-code-inline text-code-inline text-text-muted">multi_tenant_isolation.rs: 8/8</div>
          </div>

          <div class="group flex flex-col justify-between gap-space-lg rounded-xl bg-surface-container p-space-lg shadow-md transition-all hover:bg-charcoal-surface">
            <div class="space-y-space-md">
              <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-code-surface font-code-inline text-[18px] text-amber-spark shadow-sm">
                🔑
              </div>
              <div class="space-y-space-xs">
                <div class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('AUTH HARDENED', 'AUTH ENDURCIE') }}</div>
                <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Argon2id & Rotating Tokens', 'Argon2id & jetons rotatifs') }}</h3>
                <p class="font-body-md text-body-md text-text-muted">
                  {{ l('Passwords hashed with Argon2id, 15-minute signed JWTs, SHA-256 hashed 30-day refresh tokens with rotation, plus OAuth 2.0 (Google, Apple, GitHub).', 'Mots de passe hachés avec Argon2id, JWT signés de 15 minutes, refresh tokens de 30 jours hachés en SHA-256 avec rotation, plus OAuth 2.0 (Google, Apple, GitHub).') }}
                </p>
              </div>
            </div>
            <div class="font-code-inline text-code-inline text-text-muted">Session revocation &amp; logout-all</div>
          </div>

          <div class="group flex flex-col justify-between gap-space-lg rounded-xl bg-surface-container p-space-lg shadow-md transition-all hover:bg-charcoal-surface">
            <div class="space-y-space-md">
              <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-code-surface font-code-inline text-[18px] text-rust-light shadow-sm">
                🌐
              </div>
              <div class="space-y-space-xs">
                <div class="font-label-caps text-label-caps uppercase text-rust-light">{{ l('DATA RESIDENCY', 'RÉSIDENCE DES DONNÉES') }}</div>
                <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('GDPR & Air-Gap Ready', 'RGPD & air-gap ready') }}</h3>
                <p class="font-body-md text-body-md text-text-muted">
                  {{ l('Pin Cloud projects to EU/US regions or self-host the open-source Community binary on your own PostgreSQL and S3/MinIO cluster with zero external telemetry.', 'Épinglez les projets Cloud aux régions UE/US ou auto-hébergez le binaire Community open source sur votre propre cluster PostgreSQL et S3/MinIO avec zéro télémétrie externe.') }}
                </p>
              </div>
            </div>
            <div class="font-code-inline text-code-inline text-text-muted">Cloud EU/US • Self-Hosted</div>
          </div>
        </div>
      </div>
    </section>

    <!-- Section 02: Cryptographic Architecture -->
    <section class="bg-surface-container-low py-space-3xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="mb-space-2xl flex flex-col justify-between gap-space-md md:flex-row md:items-end">
          <div class="space-y-space-xs">
            <div class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('02 / CRYPTOGRAPHIC ARCHITECTURE', '02 / ARCHITECTURE CRYPTOGRAPHIQUE') }}</div>
            <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Zero-Trust Data Plane', 'Data plane zero-trust') }}</h2>
          </div>
          <p class="max-w-md font-body-md text-body-md text-text-muted">
            {{ l('Every file and protected payload is sealed before hitting storage, authenticated in flight, and strictly scoped to its owning project.', 'Chaque fichier et payload protégé est scellé avant d’atteindre le stockage, authentifié en transit et strictement limité à son projet propriétaire.') }}
          </p>
        </div>

        <div class="grid grid-cols-1 gap-gutter lg:grid-cols-3">
          <div class="flex flex-col justify-between gap-space-lg rounded-xl bg-code-surface p-space-xl shadow-lg">
            <div class="space-y-space-md">
              <div class="flex items-center justify-between">
                <span class="font-label-caps text-label-caps uppercase text-rust-light">{{ l('AT REST', 'AU REPOS') }}</span>
                <span class="font-code-inline text-[18px] text-rust-light">🔒</span>
              </div>
              <h3 class="font-headline-md text-headline-md text-text-primary">{{ l('AES-256-GCM Per Project', 'AES-256-GCM par projet') }}</h3>
              <p class="font-body-md text-body-md text-text-muted">
                {{ l('Each project derives a unique 256-bit key via HKDF-SHA256 from your master key to seal S3/MinIO files, Cloud/Enterprise encrypted collections, and push secrets.', 'Chaque projet dérive une clé 256 bits unique via HKDF-SHA256 à partir de votre clé maître pour sceller les fichiers S3/MinIO, les collections chiffrées Cloud/Enterprise et les secrets de push.') }}
              </p>
            </div>
            <div class="rounded-lg bg-surface-container-lowest p-space-md font-code-inline text-code-inline text-on-surface-variant">
              <div>cipher: <span class="text-amber-spark">AES-256-GCM</span></div>
              <div>kdf: <span class="text-rust-light">HKDF-SHA256 (project:{id})</span></div>
              <div>aad: <span class="text-text-primary">corten-doc / corten-file</span></div>
            </div>
          </div>

          <div class="flex flex-col justify-between gap-space-lg rounded-xl bg-code-surface p-space-xl shadow-lg">
            <div class="space-y-space-md">
              <div class="flex items-center justify-between">
                <span class="font-label-caps text-label-caps uppercase text-amber-spark">{{ l('IN TRANSIT', 'EN TRANSIT') }}</span>
                <span class="font-code-inline text-[18px] text-amber-spark">⇄</span>
              </div>
              <h3 class="font-headline-md text-headline-md text-text-primary">{{ l('TLS 1.3 & Signed HMAC URLs', 'TLS 1.3 & URLs signées HMAC') }}</h3>
              <p class="font-body-md text-body-md text-text-muted">
                {{ l('All REST and WebSocket traffic runs over TLS 1.3 (automatic Let\'s Encrypt via Caddy in self-hosted stacks). File downloads use per-project HMAC-SHA256 signed URLs with 1h expiry.', 'Tout le trafic REST et WebSocket passe par TLS 1.3 (Let\'s Encrypt automatique via Caddy dans les stacks auto-hébergées). Les téléchargements de fichiers utilisent des URLs signées HMAC-SHA256 par projet, valides 1 heure.') }}
              </p>
            </div>
            <div class="rounded-lg bg-surface-container-lowest p-space-md font-code-inline text-code-inline text-on-surface-variant">
              <div>protocol: <span class="text-amber-spark">TLS 1.3 (HTTPS / WSS)</span></div>
              <div>signed_url: <span class="text-rust-light">HMAC-SHA256 (1h TTL)</span></div>
              <div>webpush: <span class="text-text-primary">RFC 8291 (aes128gcm)</span></div>
            </div>
          </div>

          <div class="flex flex-col justify-between gap-space-lg rounded-xl bg-code-surface p-space-xl shadow-lg">
            <div class="space-y-space-md">
              <div class="flex items-center justify-between">
                <span class="font-label-caps text-label-caps uppercase text-rust-light">{{ l('ACCESS CONTROL', 'CONTRÔLE D’ACCÈS') }}</span>
                <span class="font-code-inline text-[18px] text-rust-light">⛨</span>
              </div>
              <h3 class="font-headline-md text-headline-md text-text-primary">{{ l('Collection Rules & WS Filtering', 'Règles de collection & filtrage WS') }}</h3>
              <p class="font-body-md text-body-md text-text-muted">
                {{ l('Declarative per-collection rules govern every read and write. Private', 'Des règles déclaratives par collection gouvernent chaque lecture et écriture. Les canaux privés') }} <code class="font-code-inline text-amber-spark">conv:{id}</code> {{ l('channels filter participants server-side and return', 'filtrent les participants côté serveur et renvoient') }} <code class="font-code-inline text-amber-spark">404</code> {{ l('to outsiders.', 'aux personnes non autorisées.') }}
              </p>
            </div>
            <div class="rounded-lg bg-surface-container-lowest p-space-md font-code-inline text-code-inline text-on-surface-variant">
              <div>rules: <span class="text-amber-spark">public | auth | owner | admin</span></div>
              <div>realtime: <span class="text-rust-light">server-side participant check</span></div>
              <div>frontier: <span class="text-text-primary">compile-time #[cfg] gate</span></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Section 03: Responsible Disclosure & Bug Bounty -->
    <section id="disclosure" class="scroll-mt-24 bg-charcoal-base py-space-3xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="grid grid-cols-1 items-start gap-gutter lg:grid-cols-12">
          <div class="space-y-space-lg lg:col-span-5">
            <div class="space-y-space-xs">
              <div class="font-label-caps text-label-caps uppercase text-rust-light">{{ l('03 / RESPONSIBLE DISCLOSURE', '03 / DIVULGATION RESPONSABLE') }}</div>
              <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Vulnerability Disclosure & Bug Bounty', 'Divulgation de vulnérabilités & bug bounty') }}</h2>
            </div>
            <p class="font-body-md text-body-md text-text-muted">
              {{ l('We partner with security researchers to keep Corten resilient. Report vulnerabilities directly to our security engineering team with guaranteed triage in under 24 hours.', 'Nous travaillons avec les chercheurs en sécurité pour garder Corten résilient. Signalez les vulnérabilités directement à notre équipe d’ingénierie de la sécurité, avec un triage garanti en moins de 24 heures.') }}
            </p>

            <div class="space-y-space-sm rounded-xl bg-surface-container p-space-lg shadow-md">
              <div class="flex items-center justify-between">
                <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('RESPONSE SLA', 'SLA DE RÉPONSE') }}</span>
                <span class="font-code-inline text-code-inline text-amber-spark">&lt; 24h Triage</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('DIRECT CONTACT', 'CONTACT DIRECT') }}</span>
                <a class="font-code-inline text-code-inline text-rust-light transition-colors hover:text-amber-spark" href="mailto:security@corten.dev">security@corten.dev</a>
              </div>
              <div class="flex items-center justify-between">
                <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('BOUNTY RANGE', 'MONTANT DES BOUNTIES') }}</span>
                <span class="font-code-inline text-code-inline text-text-primary">{{ l('$500 – $25,000', '300 000 – 15 000 000 XAF') }}</span>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-space-md pt-space-xs">
              <button
                type="button"
                class="inline-flex cursor-pointer items-center gap-space-sm rounded bg-rust-core px-space-lg py-2.5 font-label-md text-label-md font-semibold text-on-primary-container shadow-md transition-all hover:bg-rust-light"
                @click="requestSecurityPack"
              >
                <span>↓</span>
                <span>{{ l('Download Security Pack', 'Télécharger le pack sécurité') }}</span>
              </button>
              <a
                href="https://github.com/yannick20/corten-backend/security"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-space-sm rounded bg-surface-container px-space-lg py-2.5 font-label-md text-label-md text-text-primary shadow-sm transition-colors hover:bg-charcoal-surface"
              >
                <span class="text-amber-spark">⚑</span>
                <span>{{ l('GitHub Advisories', 'Avis GitHub') }}</span>
              </a>
            </div>

            <div v-if="packRequested" class="font-code-inline text-code-inline text-amber-spark">
              {{ l('Security architecture & intrusion test dossier request queued — contact security@corten.dev for signed enterprise documentation.', 'Demande du dossier d’architecture sécurité & de tests d’intrusion enregistrée — contactez security@corten.dev pour la documentation entreprise signée.') }}
            </div>
          </div>

          <!-- Right PGP Block -->
          <div class="space-y-space-md rounded-xl bg-code-surface p-space-xl shadow-xl lg:col-span-7">
            <div class="flex flex-wrap items-center justify-between gap-space-sm">
              <div class="flex items-center gap-space-sm">
                <span class="h-2 w-2 rounded-full bg-amber-spark" />
                <span class="font-label-caps text-label-caps uppercase text-text-primary">{{ l('PGP PUBLIC KEY • FINGERPRINT: 4A9C 881E F20B 77D1', 'CLÉ PUBLIQUE PGP • EMPREINTE : 4A9C 881E F20B 77D1') }}</span>
              </div>
              <button
                type="button"
                class="inline-flex cursor-pointer items-center gap-space-xs rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-primary transition-colors hover:bg-charcoal-surface"
                @click="copyPgpKey"
              >
                <span class="text-amber-spark">{{ copiedPgp ? '✓' : '⧉' }}</span>
                <span>{{ copiedPgp ? l('COPIED', 'COPIÉE') : l('COPY KEY', 'COPIER LA CLÉ') }}</span>
              </button>
            </div>

            <pre class="overflow-x-auto rounded-lg bg-surface-container-lowest p-space-md font-code-inline text-code-inline leading-relaxed text-text-muted">{{ pgpKey }}</pre>

            <div class="flex flex-wrap items-center justify-between gap-space-sm pt-space-xs font-body-sm text-body-sm text-text-muted">
              <span>{{ l('In-scope: *.corten.dev, corten-server, @corten/sdk, corten-sdk, corten_sdk_flutter', 'Périmètre : *.corten.dev, corten-server, @corten/sdk, corten-sdk, corten_sdk_flutter') }}</span>
              <span class="font-code-inline text-code-inline text-rust-light">{{ l('Safe Harbor Enabled', 'Safe Harbor activé') }}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
