<script setup lang="ts">
useHead({ title: 'Docs — Messaging & Présence — Corten' })
definePageMeta({ layout: 'docs' })

const BASE = 'http://localhost:8080'

const conversations = `# Créer une conversation (>= 2 participants du projet ; l'émetteur
# est ajouté automatiquement)
curl -X POST ${BASE}/v1/conversations \\
  -H 'Authorization: Bearer <JWT utilisateur>' \\
  -H 'Content-Type: application/json' \\
  -d '{"participants":["<user_b>"]}'
# 201 -> { "data": { "id": "0193...", "participants": ["<moi>","<user_b>"] } }

# Mes conversations
curl ${BASE}/v1/conversations -H 'Authorization: Bearer <JWT>'`

const messages = `# Envoyer un message : persisté + diffusé temps réel sur conv:{id}
curl -X POST ${BASE}/v1/conversations/<conv_id>/messages \\
  -H 'Authorization: Bearer <JWT>' \\
  -H 'Content-Type: application/json' \\
  -d '{"data":{"text":"Salut !"}}'

# Historique paginé (curseur) : du plus récent au plus ancien
curl "${BASE}/v1/conversations/<conv_id>/messages?limit=50&before=<created_at ISO>" \\
  -H 'Authorization: Bearer <JWT>'

# Non-participant ou autre projet : 404 (jamais 403 — l'existence
# d'une conversation privée n'est pas révélée)`

const receipts = `# Le destinataire marque la conversation comme lue :
# read_at + delivered_at posés sur tous les messages qui ne viennent
# pas de lui — idempotent, et un événement temps réel op="receipt"
# est diffusé aux participants sur conv:{id}
curl -X POST ${BASE}/v1/conversations/<conv_id>/read \\
  -H 'Authorization: Bearer <JWT>'

# L'émetteur consulte QUI a lu SES messages
curl ${BASE}/v1/conversations/<conv_id>/receipts \\
  -H 'Authorization: Bearer <JWT>'
# -> [{ "message_id": "...", "user_id": "...",
#       "delivered_at": "...", "read_at": "..." }]`

const presence = `# Présence : vérité du hub WebSocket (multi-onglets géré —
# offline seulement à la fermeture de la dernière connexion)
curl "${BASE}/v1/presence?user_ids=<id1>,<id2>" \\
  -H 'Authorization: Bearer <JWT>'
# -> [{ "user_id": "...", "online": true }, ...]
# Les ids hors de votre projet sont silencieusement ignorés.

// En direct : événements { "type": "presence", "user_id": "...", "online": bool }
// diffusés à tout le projet dès qu'un utilisateur se connecte/déconnecte.`
const sdkMessaging = `import { init } from '@corten/sdk'

const corten = init({ url: 'http://localhost:8080', apiKey: 'corten_...' })

const conv = await corten.messaging.createConversation([bobUserId])

// Écoute temps réel sur le canal privé conv:{id}
const unsub = corten.messaging.subscribeConversation<{ text: string }>(conv.id, {
  onMessage: (msg) => console.log('Nouveau message:', msg.data.text),
  onReceipt: (r) => console.log('Lu par:', r.user_id, r.read_at),
})

await corten.messaging.sendMessage(conv.id, { text: 'Salut !' })
await corten.messaging.markRead(conv.id)
const receipts = await corten.messaging.listReceipts(conv.id)
const online = await corten.messaging.presence([bobUserId])`

</script>

<template>
  <DocsShell title="Messaging & Présence" crumb="Messaging" eyebrow="MESSAGING · §2.4"
    desc="Conversations persistées, accusés de réception et présence — intégrés, sans extension à payer."
    badge="§2.4 · receipts + présence">
    <DocsSection title="Avec @corten/sdk" eyebrow="TYPESCRIPT / JAVASCRIPT" badge="conv:{id} + présence">
      <DocsCode file="messaging.ts" :code="sdkMessaging" tag="@corten/sdk" />
    </DocsSection>

    <p class="font-body-md text-body-md mb-space-lg text-on-surface-variant">
      Conversations persistées (JSONB), diffusion temps réel via le hub WebSocket, accusés de réception
      et présence — tout est inclus, sans extension à payer.
    </p>

    <DocsSection title="Conversations">
    <DocsCode file="conversations.sh" :code="conversations" />

    
  </DocsSection>
<DocsSection title="Messages">
    <DocsCode file="messages.sh" :code="messages" />

    
  </DocsSection>
<DocsSection title="Accusés de réception">
    <DocsCode file="receipts.sh" :code="receipts" />

    
  </DocsSection>
<DocsSection title="Présence">
    <DocsCode file="presence.sh" :code="presence" />

  </DocsSection>

    <div class="rounded bg-surface-container-low p-space-md">
      <p class="font-body-sm text-body-sm text-on-surface-variant">
        <strong class="text-text-primary">Astuce</strong> : combinez <code class="font-code-inline">/read</code> et
        le canal privé <code class="font-code-inline">conv:{id}</code> pour des ticks « lu » instantanés côté émetteur,
        sans polling. Et avec l'édition cloud, un <NuxtLink to="/docs/push" class="text-amber-spark underline underline-offset-4">déclencheur de push <code class="font-code-inline">conversations</code></NuxtLink>
        notifie les participants hors ligne automatiquement.
      </p>
    </div>
  </DocsShell>
</template>
