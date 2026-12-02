<script setup lang="ts">
useHead({ title: 'Docs — Éditions & Self-Hosting — Corten' })
definePageMeta({ layout: 'docs' })

const features = [
  { label: 'Auth (Argon2id, JWT, OAuth ×3, sessions)', community: true, cloud: true },
  { label: 'Data — collections JSONB + requêtes avancées', community: true, cloud: true },
  { label: 'Règles de sécurité (deny by default)', community: true, cloud: true },
  { label: 'Realtime — hub WebSocket, canaux privés', community: true, cloud: true },
  { label: 'Messaging — conversations, présence, receipts', community: true, cloud: true },
  { label: 'Storage — fichiers chiffrés AES-256-GCM', community: true, cloud: true },
  { label: 'Console développeur basique (projets, api_key)', community: true, cloud: true },
  { label: 'Push — APNs / FCM / Web Push + règles', community: false, cloud: true },
  { label: 'Chiffrement par collection', community: false, cloud: true },
  { label: 'Quotas, usage consolidé, plans & facturation', community: false, cloud: true },
  { label: 'Console managée (KYC, admin)', community: false, cloud: true },
  { label: 'SSO/SAML & sauvegardes managées (Enterprise)', community: false, cloud: true },
]

const compose = `git clone https://github.com/yannick20/corten-backend
cd corten-backend
cp .env.example .env          # secrets à renseigner
docker compose up -d          # postgres + minio + redis + corten-server
curl http://localhost:8080/healthz

# Édition Community : build avec la feature self-hosted
# (aucun quota, Redis optionnel, module push non compilé)
cargo build --release --features self-hosted`

const guarantees = `// tests/edition_frontier.rs — exécuté dans LES DEUX éditions par la CI
#[cfg(not(feature = "self-hosted"))]
pub mod push;                       // module push : cloud uniquement

// Garantie PAR COMPILATION : les routes de la gateway référencent
// crate::push — retirer un #[cfg] casse immédiatement le build
// self-hosted. Pas d'interrupteur runtime, pas de flag contournable.

// En self-hosted :
//   - /v1/push, /v1/devices, /console/push/* -> 404 (routes non montées)
//   - chiffrement par collection : no-op (docs en clair JSONB)
//   - quotas : middleware no-op compilé`
</script>

<template>
  <DocsShell title="Éditions & Self-Hosting" crumb="Éditions" eyebrow="ÉDITIONS · §2.2.1"
    desc="Le même binaire Rust, deux éditions : le périmètre Community est garanti par compilation et verrouillé en CI."
    badge="§2.2.1 · Apache-2.0 Community">
    <p class="font-body-md text-body-md mb-space-lg text-on-surface-variant">
      Le même binaire Rust, deux éditions. La monétisation vient du cloud — pas de modules cœur amputés
      au hasard : le périmètre Community est <strong class="text-text-primary">garanti par compilation</strong>
      et verrouillé en CI à chaque push.
    </p>

    <h2 class="font-headline-md text-headline-md mb-space-md text-text-primary">Matrice des éditions</h2>
    <div class="mb-space-lg overflow-x-auto rounded-xl border border-surface-container-high bg-surface-container-lowest shadow-sm">
      <table class="w-full border-collapse text-left font-body-sm text-body-sm">
        <thead>
          <tr class="border-b border-surface-container-high bg-surface-container-low">
            <th class="px-space-md py-space-md font-label-caps text-label-caps uppercase text-text-muted">Fonctionnalité</th>
            <th class="px-space-md py-space-md font-label-caps text-label-caps uppercase text-rust-light">Community (self-hosted)</th>
            <th class="px-space-md py-space-md font-label-caps text-label-caps uppercase text-amber-spark">Cloud / Enterprise</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="f in features" :key="f.label" class="border-b border-surface-container-high/40 last:border-0">
            <td class="px-space-md py-2.5 text-text-primary">{{ f.label }}</td>
            <td class="px-space-md py-2.5">
              <span :class="f.community ? 'text-emerald-500' : 'text-steel-accent'">{{ f.community ? '✓' : '✗' }}</span>
            </td>
            <td class="px-space-md py-2.5">
              <span :class="f.cloud ? 'text-emerald-500' : 'text-steel-accent'">{{ f.cloud ? '✓' : '✗' }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <DocsSection title="Démarrer en self-hosted">
    <DocsCode file="selfhost.sh" :code="compose" />

    
  </DocsSection>
<DocsSection title="Frontière d'édition garantie">
    <DocsCode file="edition-frontier.rs" :code="guarantees" tag="verrou CI" />

  </DocsSection>

    <div class="rounded bg-surface-container-low p-space-md">
      <p class="font-body-sm text-body-sm text-on-surface-variant">
        <strong class="text-text-primary">Migration Community ↔ Cloud</strong> : mêmes API, même schéma.
        Un export PostgreSQL + MinIO se restaure tel quel. Un document chiffré créé sur le cloud reste
        lisible (le déchiffrement est actif dans les deux éditions).
      </p>
    </div>
  </DocsShell>
</template>
