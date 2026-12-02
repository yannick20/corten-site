<script setup lang="ts">
useHead({ title: 'Docs — Data & Security Rules — Corten' })
definePageMeta({ layout: 'docs' })

const BASE = 'http://localhost:8080'

const crud = `# Créer
curl -X POST ${BASE}/v1/docs \\
  -H 'Authorization: Bearer <JWT ou api_key>' \\
  -H 'Content-Type: application/json' \\
  -d '{"collection":"todos","data":{"text":"Acheter du pain","done":false}}'

# Lire un document (404 hors de votre projet — jamais 403)
curl ${BASE}/v1/docs/<id> -H 'Authorization: Bearer <JWT>'

# Remplacer complètement
curl -X PUT ${BASE}/v1/docs/<id> \\
  -H 'Authorization: Bearer <JWT>' \\
  -H 'Content-Type: application/json' \\
  -d '{"data":{"text":"Acheter du pain","done":true}}'

# Supprimer (les règles write s'appliquent, comme create/update)
curl -X DELETE ${BASE}/v1/docs/<id> -H 'Authorization: Bearer <JWT>'`

const query = `# Filtres : f.<champ>[.opérateur]=valeur — opérateurs :
#   (rien) = égalité     .in=a,b      .lt/.lte/.gt/.gte=<nombre>
#   .contains=<texte>    sort=<champ>[:asc|desc]
curl '${BASE}/v1/docs?collection=todos&f.done=false&sort=created_at:desc&limit=20&offset=0' \\
  -H 'Authorization: Bearer <JWT>'

curl '${BASE}/v1/docs?collection=todos&f.priority.gte=3&f.status.in=open,closed' \\
  -H 'Authorization: Bearer <JWT>'
# Champs validés alphanumériques, valeurs bindées ($n) — pas d'injection SQL.`

const rules = `# Définir la règle d'une collection (console, JWT développeur)
curl -X PUT "${BASE}/console/rules?project=<project_id>" \\
  -H 'Authorization: Bearer <JWT console>' \\
  -H 'Content-Type: application/json' \\
  -d '{"collection":"todos","rule_text":"allow read: auth != null\\nallow write: owner == auth.uid"}'

# Langage (V1) :
#   allow read:  true | false | auth != null | owner == auth.uid
#   allow write: idem — une opération absente = DENY (secure by default)
# Une règle invalide est rejetée au PUT (400) : jamais stockée.

# Sans règle : défaut = read auth != null, write owner == auth.uid
# (chacun gère ses documents sans configuration)

# api_key (serveur → serveur) : passe owner == auth.uid (pattern admin SDK)`

const encrypted = `# Chiffrement par collection — ÉDITION CLOUD (no-op en self-hosted)
# Une collection marquée "encrypted" stocke :
#   {"_enc": "<AES-256-GCM(data)>"}
# Clé dérivée par projet (HKDF depuis la master key) — jamais de
# clair en base, jamais de clé partagée entre deux projets.`
// Flag `encrypted` de la table rules (côté console, édition cloud).
const sdkData = `import { init } from '@corten/sdk'

interface Todo { text: string; done: boolean; priority: number }
const corten = init({ url: 'http://localhost:8080', apiKey: 'corten_...' })
const todos = corten.db.collection<Todo>('todos')

// CRUD
const doc = await todos.add({ text: 'Ship V1', done: false, priority: 5 })
await todos.update(doc.id, { text: 'Ship V1', done: true, priority: 5 })

// Query builder chaînable (==, in, <, <=, >, >=, contains)
const results = await todos
  .where('priority', '>=', 3)
  .where('text', 'contains', 'Ship')
  .orderBy('created_at', 'desc')
  .limit(20)
  .get()

// Temps réel : snapshot initial + mises à jour WebSocket live
const unsub = todos.onSnapshot((docs) => console.log(docs))`

</script>

<template>
  <DocsShell title="Data — Collections JSONB & Rules" crumb="Data" eyebrow="DATA · STYLE FIRESTORE"
    desc="Collections de documents JSON isolés par project_id, requêtes avancées et règles de sécurité serveur deny-by-default."
    badge="Style Firestore · deny by default">
    <DocsSection title="Avec @corten/sdk" eyebrow="TYPESCRIPT / JAVASCRIPT" badge="query builder + onSnapshot">
      <DocsCode file="data.ts" :code="sdkData" tag="@corten/sdk" />
    </DocsSection>

    <p class="font-body-md text-body-md mb-space-lg text-on-surface-variant">
      Collections de documents JSON (style Firestore) isolés par <strong class="text-text-primary">project_id</strong>
      sur chaque requête (règle d'or multi-tenant). Chaque écriture diffuse un événement temps réel
      (<code class="font-code-inline text-amber-spark">doc_change</code>) vers le hub WebSocket.
    </p>

    <DocsSection title="CRUD">
    <DocsCode file="crud.sh" :code="crud" />

    
  </DocsSection>
<DocsSection title="Requêtes avancées">
    <DocsCode file="queries.sh" :code="query" tag="filtres + tri" />

    
  </DocsSection>
<DocsSection title="Règles de sécurité">
    <p class="font-body-md text-body-md mb-space-sm text-on-surface-variant">
      Une règle par collection, évaluée <strong class="text-text-primary">côté serveur à chaque requête</strong>.
      Écriture interdite par la règle → <code class="font-code-inline">403</code>. Les documents des autres
      utilisateurs (hors de votre portée) répondent <code class="font-code-inline">404</code> — l'existence n'est jamais révélée.
    </p>
    <DocsCode file="rules.sh" :code="rules" />

    
  </DocsSection>
<DocsSection title="Chiffrement par collection" badge="CLOUD — édition cloud/Enterprise">
    <DocsCode file="encrypted.sh" :code="encrypted" />

  </DocsSection>

    <div class="rounded bg-surface-container-low p-space-md">
      <p class="font-body-sm text-body-sm text-on-surface-variant">
        <strong class="text-text-primary">Isolation testée par intrusion</strong> : la CI exécute une suite
        automatisée (cross-tenant CRUD, règles inter-utilisateurs, intrusion WebSocket) à chaque push —
        voir <code class="font-code-inline">tests/multi_tenant_isolation.rs</code> du dépôt backend.
      </p>
    </div>
  </DocsShell>
</template>
