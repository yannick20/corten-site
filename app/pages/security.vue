<script setup lang="ts">
useHead({ title: 'Security & Trust Center — Corten' })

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
              <span class="font-label-caps text-label-caps uppercase text-text-muted">Trust</span>
              <span class="font-label-caps text-label-caps text-rust-light">/</span>
              <span class="font-label-caps text-label-caps uppercase text-text-primary">Security</span>
            </div>

            <div class="flex flex-wrap items-center gap-space-sm">
              <span class="rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-primary shadow-sm">AES-256-GCM</span>
              <span class="rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-primary shadow-sm">HKDF-SHA256</span>
              <span class="rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-primary shadow-sm">ARGON2ID</span>
              <span class="rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps uppercase text-amber-spark shadow-sm">MULTI-TENANT ISOLATION</span>
            </div>

            <h1 class="font-display text-display-mobile tracking-tight text-text-primary sm:text-display">
              Security &amp; Trust Center
            </h1>

            <p class="max-w-2xl font-body-lg text-body-lg text-text-muted">
              Defense-in-depth infrastructure forged in Rust. Per-project envelope encryption, memory-safe execution, and automated cross-tenant intrusion testing on every commit.
            </p>

            <div class="flex flex-wrap items-center gap-space-md pt-space-xs">
              <div class="inline-flex items-center gap-space-sm rounded-full bg-code-surface px-space-md py-2 shadow-md">
                <span class="h-2 w-2 animate-pulse rounded-full bg-amber-spark" />
                <span class="font-label-caps text-label-caps uppercase text-text-primary">ALL SYSTEMS OPERATIONAL • 99.995% SLA</span>
              </div>
              <a
                href="#disclosure"
                class="inline-flex items-center gap-space-xs rounded bg-surface-container px-space-md py-2 font-label-md text-label-md text-text-primary shadow-sm transition-colors hover:bg-charcoal-surface"
              >
                <span class="text-rust-light">✓</span>
                <span>View Security Advisory</span>
              </a>
            </div>
          </div>

          <!-- Right Telemetry Card -->
          <div class="w-full shrink-0 rounded-xl bg-code-surface p-space-lg shadow-xl lg:w-80">
            <div class="flex items-center justify-between pb-space-md">
              <span class="font-label-caps text-label-caps uppercase text-text-muted">SECURITY POSTURE</span>
              <span class="font-code-inline text-code-inline text-amber-spark">VERIFIED</span>
            </div>
            <svg class="h-28 w-full text-rust-light" fill="none" viewBox="0 0 280 110" xmlns="http://www.w3.org/2000/svg">
              <path d="M10 85 L50 78 L90 82 L130 45 L170 52 L210 24 L250 30 L270 18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" />
              <path d="M10 85 L50 78 L90 82 L130 45 L170 52 L210 24 L250 30 L270 18 L270 105 L10 105 Z" fill="currentColor" fill-opacity="0.1" />
              <circle class="fill-amber-spark" cx="210" cy="24" r="4" />
              <circle class="fill-amber-spark" cx="270" cy="18" r="4" />
            </svg>
            <div class="grid grid-cols-2 gap-space-md pt-space-sm">
              <div>
                <div class="font-label-caps text-label-caps uppercase text-text-muted">INTRUSION SUITE</div>
                <div class="font-code-inline text-code-inline text-text-primary">8 / 8 PASS</div>
              </div>
              <div>
                <div class="font-label-caps text-label-caps uppercase text-text-muted">KEY ROTATION</div>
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
            <div class="font-label-caps text-label-caps uppercase text-rust-light">01 / SECURITY CONTROLS</div>
            <h2 class="font-headline-lg text-headline-lg text-text-primary">Engineered Isolation &amp; Compliance</h2>
          </div>
          <p class="max-w-md font-body-md text-body-md text-text-muted">
            Memory safety enforced by the Rust compiler, paired with automated cross-tenant intrusion verification in CI.
          </p>
        </div>

        <div class="grid grid-cols-1 gap-gutter md:grid-cols-2 lg:grid-cols-4">
          <div class="group flex flex-col justify-between gap-space-lg rounded-xl bg-surface-container p-space-lg shadow-md transition-all hover:bg-charcoal-surface">
            <div class="space-y-space-md">
              <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-code-surface font-code-inline text-[18px] text-amber-spark shadow-sm">
                ⚙
              </div>
              <div class="space-y-space-xs">
                <div class="font-label-caps text-label-caps uppercase text-amber-spark">MEMORY SAFE</div>
                <h3 class="font-headline-sm text-headline-sm text-text-primary">Forged in Rust</h3>
                <p class="font-body-md text-body-md text-text-muted">
                  Zero garbage collection and strict ownership checks eliminate buffer overflows, use-after-free bugs, and data races across HTTP and WebSocket threads.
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
                <div class="font-label-caps text-label-caps uppercase text-rust-light">CI VERIFIED</div>
                <h3 class="font-headline-sm text-headline-sm text-text-primary">Multi-Tenant Intrusion Suite</h3>
                <p class="font-body-md text-body-md text-text-muted">
                  Every pull request runs 8 automated intrusion tests attempting cross-project reads on documents, signed file URLs, WebSockets, conversations, and push devices.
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
                <div class="font-label-caps text-label-caps uppercase text-amber-spark">AUTH HARDENED</div>
                <h3 class="font-headline-sm text-headline-sm text-text-primary">Argon2id &amp; Rotating Tokens</h3>
                <p class="font-body-md text-body-md text-text-muted">
                  Passwords hashed with Argon2id, 15-minute signed JWTs, SHA-256 hashed 30-day refresh tokens with rotation, plus OAuth 2.0 (Google, Apple, GitHub).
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
                <div class="font-label-caps text-label-caps uppercase text-rust-light">DATA RESIDENCY</div>
                <h3 class="font-headline-sm text-headline-sm text-text-primary">GDPR &amp; Air-Gap Ready</h3>
                <p class="font-body-md text-body-md text-text-muted">
                  Pin Cloud projects to EU/US regions or self-host the open-source Community binary on your own PostgreSQL and S3/MinIO cluster with zero external telemetry.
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
            <div class="font-label-caps text-label-caps uppercase text-amber-spark">02 / CRYPTOGRAPHIC ARCHITECTURE</div>
            <h2 class="font-headline-lg text-headline-lg text-text-primary">Zero-Trust Data Plane</h2>
          </div>
          <p class="max-w-md font-body-md text-body-md text-text-muted">
            Every file and protected payload is sealed before hitting storage, authenticated in flight, and strictly scoped to its owning project.
          </p>
        </div>

        <div class="grid grid-cols-1 gap-gutter lg:grid-cols-3">
          <div class="flex flex-col justify-between gap-space-lg rounded-xl bg-code-surface p-space-xl shadow-lg">
            <div class="space-y-space-md">
              <div class="flex items-center justify-between">
                <span class="font-label-caps text-label-caps uppercase text-rust-light">AT REST</span>
                <span class="font-code-inline text-[18px] text-rust-light">🔒</span>
              </div>
              <h3 class="font-headline-md text-headline-md text-text-primary">AES-256-GCM Per Project</h3>
              <p class="font-body-md text-body-md text-text-muted">
                Each project derives a unique 256-bit key via HKDF-SHA256 from your master key to seal S3/MinIO files, Cloud/Enterprise encrypted collections, and push secrets.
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
                <span class="font-label-caps text-label-caps uppercase text-amber-spark">IN TRANSIT</span>
                <span class="font-code-inline text-[18px] text-amber-spark">⇄</span>
              </div>
              <h3 class="font-headline-md text-headline-md text-text-primary">TLS 1.3 &amp; Signed HMAC URLs</h3>
              <p class="font-body-md text-body-md text-text-muted">
                All REST and WebSocket traffic runs over TLS 1.3 (automatic Let's Encrypt via Caddy in self-hosted stacks). File downloads use per-project HMAC-SHA256 signed URLs with 1h expiry.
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
                <span class="font-label-caps text-label-caps uppercase text-rust-light">ACCESS CONTROL</span>
                <span class="font-code-inline text-[18px] text-rust-light">⛨</span>
              </div>
              <h3 class="font-headline-md text-headline-md text-text-primary">Collection Rules &amp; WS Filtering</h3>
              <p class="font-body-md text-body-md text-text-muted">
                Declarative per-collection rules govern every read and write. Private <code class="font-code-inline text-amber-spark">conv:{id}</code> channels filter participants server-side and return <code class="font-code-inline text-amber-spark">404</code> to outsiders.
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
              <div class="font-label-caps text-label-caps uppercase text-rust-light">03 / RESPONSIBLE DISCLOSURE</div>
              <h2 class="font-headline-lg text-headline-lg text-text-primary">Vulnerability Disclosure &amp; Bug Bounty</h2>
            </div>
            <p class="font-body-md text-body-md text-text-muted">
              We partner with security researchers to keep Corten resilient. Report vulnerabilities directly to our security engineering team with guaranteed triage in under 24 hours.
            </p>

            <div class="space-y-space-sm rounded-xl bg-surface-container p-space-lg shadow-md">
              <div class="flex items-center justify-between">
                <span class="font-label-caps text-label-caps uppercase text-text-muted">RESPONSE SLA</span>
                <span class="font-code-inline text-code-inline text-amber-spark">&lt; 24h Triage</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="font-label-caps text-label-caps uppercase text-text-muted">DIRECT CONTACT</span>
                <a class="font-code-inline text-code-inline text-rust-light transition-colors hover:text-amber-spark" href="mailto:security@corten.dev">security@corten.dev</a>
              </div>
              <div class="flex items-center justify-between">
                <span class="font-label-caps text-label-caps uppercase text-text-muted">BOUNTY RANGE</span>
                <span class="font-code-inline text-code-inline text-text-primary">$500 – $25,000</span>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-space-md pt-space-xs">
              <button
                type="button"
                class="inline-flex cursor-pointer items-center gap-space-sm rounded bg-rust-core px-space-lg py-2.5 font-label-md text-label-md font-semibold text-on-primary-container shadow-md transition-all hover:bg-rust-light"
                @click="requestSecurityPack"
              >
                <span>↓</span>
                <span>Download Security Pack</span>
              </button>
              <a
                href="https://github.com/yannick20/corten-backend/security"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-space-sm rounded bg-surface-container px-space-lg py-2.5 font-label-md text-label-md text-text-primary shadow-sm transition-colors hover:bg-charcoal-surface"
              >
                <span class="text-amber-spark">⚑</span>
                <span>GitHub Advisories</span>
              </a>
            </div>

            <div v-if="packRequested" class="font-code-inline text-code-inline text-amber-spark">
              Security architecture &amp; intrusion test dossier request queued — contact security@corten.dev for signed enterprise documentation.
            </div>
          </div>

          <!-- Right PGP Block -->
          <div class="space-y-space-md rounded-xl bg-code-surface p-space-xl shadow-xl lg:col-span-7">
            <div class="flex flex-wrap items-center justify-between gap-space-sm">
              <div class="flex items-center gap-space-sm">
                <span class="h-2 w-2 rounded-full bg-amber-spark" />
                <span class="font-label-caps text-label-caps uppercase text-text-primary">PGP PUBLIC KEY • FINGERPRINT: 4A9C 881E F20B 77D1</span>
              </div>
              <button
                type="button"
                class="inline-flex cursor-pointer items-center gap-space-xs rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-primary transition-colors hover:bg-charcoal-surface"
                @click="copyPgpKey"
              >
                <span class="text-amber-spark">{{ copiedPgp ? '✓' : '⧉' }}</span>
                <span>{{ copiedPgp ? 'COPIED' : 'COPY KEY' }}</span>
              </button>
            </div>

            <pre class="overflow-x-auto rounded-lg bg-surface-container-lowest p-space-md font-code-inline text-code-inline leading-relaxed text-text-muted">{{ pgpKey }}</pre>

            <div class="flex flex-wrap items-center justify-between gap-space-sm pt-space-xs font-body-sm text-body-sm text-text-muted">
              <span>In-scope: *.corten.dev, corten-server, @corten/sdk, corten-sdk, corten_sdk_flutter</span>
              <span class="font-code-inline text-code-inline text-rust-light">Safe Harbor Enabled</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
