<script setup lang="ts">
useHead({ title: 'Docs — Getting Started — Corten' })
definePageMeta({ layout: 'docs' })

const BASE = 'http://localhost:8080'

const step1 = `git clone https://github.com/yannick20/corten-backend
cd corten-backend
cp .env.example .env   # puis renseignez CORTEN_JWT_SECRET / CORTEN_ENCRYPTION_MASTER_KEY
docker compose up -d   # PostgreSQL 16 + MinIO + Redis + corten-server
curl http://localhost:8080/healthz   # -> ok`

const step2 = `# 1. Compte développeur (console)
curl -X POST ${BASE}/console/auth/signup \\
  -H 'Content-Type: application/json' \\
  -d '{"email":"dev@example.com","password":"SuperSecret123!","name":"Dev"}'
# -> { "data": { "access_token": "<JWT console>", ... } }

# 2. Créer un projet — l'api_key est affichée UNE seule fois
curl -X POST ${BASE}/console/projects \\
  -H 'Authorization: Bearer <JWT console>' \\
  -H 'Content-Type: application/json' \\
  -d '{"name":"Mon app"}'
# -> { "data": { "id": "...", "api_key": "corten_..." } }`

const step3 = `# Inscription d'un utilisateur final (l'api_key identifie le projet)
curl -X POST ${BASE}/v1/auth/signup \\
  -H 'Authorization: Bearer corten_...' \\
  -H 'Content-Type: application/json' \\
  -d '{"email":"user@example.com","password":"UserPass123!"}'
# -> { "data": { "access_token": "<JWT 15min>", "refresh_token": "<30j>" } }`

const step4 = `# Créer un document dans la collection "todos"
curl -X POST ${BASE}/v1/docs \\
  -H 'Authorization: Bearer <JWT utilisateur>' \\
  -H 'Content-Type: application/json' \\
  -d '{"collection":"todos","data":{"text":"Ma première tâche","done":false}}'
# -> 201 Created { "data": { "id": "0193...", "data": {...} } }`

const step5 = `// Temps réel : s'abonner à la collection (navigateur)
const ws = new WebSocket('ws://localhost:8080/v1/realtime?token=<JWT utilisateur>')
ws.onopen = () => ws.send(JSON.stringify({ type: 'subscribe', collection: 'todos' }))
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data)
  if (msg.type === 'event') console.log(msg.op, msg.doc) // created | updated | deleted
}`

const cards = [
  { to: '/docs/auth', icon: '⚿', title: 'Auth', desc: 'Signup/login Argon2id, JWT + refresh rotation, OAuth (Google/Apple/GitHub), sessions & multi-appareils.' },
  { to: '/docs/data', icon: '▦', title: 'Data', desc: 'Collections JSONB style Firestore, requêtes avancées, règles de sécurité deny-by-default.' },
  { to: '/docs/realtime', icon: '⇄', title: 'Realtime', desc: 'Hub WebSocket, canaux par projet et privés, présence en direct.' },
  { to: '/docs/messaging', icon: '✉', title: 'Messaging', desc: 'Conversations, messages, accusés de réception, présence.' },
  { to: '/docs/push', icon: '🔔', title: 'Push', desc: 'APNs, FCM, Web Push VAPID + déclenchement par règles (édition cloud).' },
  { to: '/docs/storage', icon: '▣', title: 'Storage', desc: 'Fichiers chiffrés AES-256-GCM sur MinIO/S3, URLs signées HMAC.' },
  { to: '/docs/console', icon: '▤', title: 'Console', desc: 'Projets, api_key, profil, KYC, sessions développeur.' },
  { to: '/docs/editions', icon: '◈', title: 'Éditions', desc: 'Community (self-hosted) vs Cloud/Enterprise : ce que chaque édition embarque.' },
]
</script>

<template>
  <DocsShell title="Getting Started" crumb="Getting Started" eyebrow="QUICKSTART · 5 MINUTES"
    desc="Lancez la stack Docker, créez votre projet et votre premier utilisateur, écrivez un document et recevez-le en temps réel — en moins de 5 minutes."
    badge="5 minutes · stack Docker">
    <!-- Prérequis -->
    <div class="mb-space-lg rounded bg-surface-container-low p-space-md">
      <p class="font-body-md text-body-md text-on-surface-variant">
        Corten tourne partout où il y a Docker : <strong class="text-text-primary">1 binaire Rust</strong> +
        PostgreSQL 16 + MinIO. Aucun quota en self-hosted, aucune télémétrie.
      </p>
    </div>

    <!-- Étape 1 -->
      <DocsSection title="Lancer la stack" step="1">
      <DocsCode file="terminal" :code="step1" tag="docker" />

    <!-- Étape 2 -->
      
  </DocsSection>
<DocsSection title="Compte développeur &amp; projet" step="2">
      <p class="font-body-md text-body-md mb-space-sm text-on-surface-variant">
        La <strong class="text-text-primary">console</strong> (niveau 1) gère vos projets ;
        l'<strong class="text-text-primary">api_key</strong> (préfixe <code class="font-code-inline text-amber-spark">corten_</code>)
        identifie le projet côté API et n'est affichée qu'une seule fois (seul le hash SHA-256 est stocké).
      </p>
      <DocsCode file="console-setup.sh" :code="step2" />

    <!-- Étape 3 -->
      
  </DocsSection>
<DocsSection title="Utilisateur final (Auth niveau 2)" step="3">
      <DocsCode file="signup.sh" :code="step3" />

    <!-- Étape 4 -->
      
  </DocsSection>
<DocsSection title="Premier document" step="4">
      <DocsCode file="create-doc.sh" :code="step4" />

    <!-- Étape 5 -->
      
  </DocsSection>
<DocsSection title="Temps réel en 5 lignes" step="5" badge="WebSocket">
      <DocsCode file="realtime.js" :code="step5" tag="WebSocket" />
  </DocsSection>

    <DocsSection title="Modules" eyebrow="ALLER PLUS LOIN">
      <div class="grid grid-cols-1 gap-space-md sm:grid-cols-2 lg:grid-cols-4">
        <NuxtLink
          v-for="c in cards"
          :key="c.to"
          :to="c.to"
          class="group flex flex-col justify-between rounded bg-surface-container-low p-space-md transition-colors hover:bg-surface-container"
        >
          <div>
            <div class="font-code-inline mb-space-xs flex h-10 w-10 items-center justify-center rounded bg-primary-container/20 text-[20px] text-rust-light">{{ c.icon }}</div>
            <h3 class="font-headline-sm text-headline-sm mb-space-xs text-text-primary transition-colors group-hover:text-amber-spark">{{ c.title }}</h3>
            <p class="font-body-sm text-body-sm text-on-surface-variant">{{ c.desc }}</p>
          </div>
          <div class="font-label-caps text-label-caps mt-space-md font-semibold text-amber-spark">LIRE →</div>
        </NuxtLink>
      </div>
  </DocsSection>

    <div class="rounded bg-surface-container-low p-space-md">
      <p class="font-body-md text-body-md text-on-surface-variant">
        Une application complète (todo-list temps réel + Web Push) sans framework vit dans
        <a href="https://github.com/yannick20/corten-backend/tree/main/examples/todo-app" target="_blank" rel="noopener noreferrer" class="text-amber-spark underline underline-offset-4">examples/todo-app</a>
        du dépôt backend — le point d'entrée idéal pour voir tous les modules branchés ensemble.
      </p>
    </div>
  </DocsShell>
</template>
