<script setup lang="ts">
useHead({ title: 'Docs — Realtime — Corten' })
definePageMeta({ layout: 'docs' })

const connect = `// Le JWT passe en query param (impossible d'envoyer un header
// lors du handshake WebSocket navigateur)
const ws = new WebSocket('ws://localhost:8080/v1/realtime?token=<JWT utilisateur>')

ws.onopen = () => {
  ws.send(JSON.stringify({ type: 'subscribe', collection: 'todos' }))
}

ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data)
  switch (msg.type) {
    case 'subscribed':       // ack de l'abonnement
      break
    case 'event':            // created | updated | deleted | message | receipt
      console.log(msg.collection, msg.op, msg.doc)
      break
    case 'presence':         // en ligne / hors ligne (même projet)
      console.log(msg.user_id, msg.online)
      break
  }
}`

const protocol = `// Client -> serveur
{ "type": "subscribe",   "collection": "todos" }
{ "type": "unsubscribe", "collection": "todos" }

// Serveur -> client
{ "type": "subscribed",   "collection": "todos" }
{ "type": "unsubscribed", "collection": "todos" }
{ "type": "event", "collection": "todos", "op": "created", "doc": { ... } }
{ "type": "presence", "user_id": "0193...", "online": true }`

const privateChannels = `// Messaging : chaque conversation a un canal privé conv:{id}
ws.send(JSON.stringify({
  type: 'subscribe',
  collection: 'conv:0193aabb-ccdd-eeff-0011-223344556677',
}))
// L'événement "message" n'est délivré qu'aux PARTICIPANTS de la
// conversation — un abonné du même projet non-participant ne reçoit
// RIEN (filtrage serveur, testé par intrusion).

// Une api_key (serveur → serveur) reçoit tous les canaux de son projet.`

const reconnection = `ws.onclose = async () => {
  // les abonnements vivent en mémoire : il faut se réabonner
  await refreshToken()            // le JWT peut avoir expiré (15 min)
  setTimeout(connect, 2000)       // backoff simple
}`
const sdkRealtime = `import { init } from '@corten/sdk'

const corten = init({ url: 'http://localhost:8080', apiKey: 'corten_...' })

// Un seul WebSocket multiplexé, reconnexion backoff exponentiel + refresh JWT auto
const unsubDocs = corten.realtime.subscribe('todos', (ev) => {
  console.log(ev.op, ev.doc) // created | updated | deleted
})

const unsubPresence = corten.realtime.onPresence((ev) => {
  console.log(ev.user_id, ev.online ? 'online' : 'offline')
})

// Libère proprement les abonnements et ferme la socket si plus aucun abonné
unsubDocs()
unsubPresence()`

</script>

<template>
  <DocsShell title="Realtime — Hub WebSocket" crumb="Realtime" eyebrow="REALTIME · WEBSOCKET"
    desc="Hub WebSocket alimenté par PostgreSQL LISTEN/NOTIFY : chaque écriture est diffusée instantanément aux clients abonnés."
    badge="LISTEN/NOTIFY · canaux privés">
    <DocsSection title="Avec @corten/sdk" eyebrow="TYPESCRIPT / JAVASCRIPT" badge="multiplexé + auto-reconnect">
      <DocsCode file="realtime.ts" :code="sdkRealtime" tag="@corten/sdk" />
    </DocsSection>

    <p class="font-body-md text-body-md mb-space-lg text-on-surface-variant">
      Tout ce qui touche le Data store diffuse un événement temps réel : PostgreSQL
      <code class="font-code-inline text-amber-spark">LISTEN/NOTIFY</code> → hub WebSocket. Bidirectionnel
      (pas de SSE), reconnexion automatique du listener côté serveur (backoff 1 s).
    </p>

    <DocsSection title="Connexion &amp; abonnement">
    <DocsCode file="realtime.js" :code="connect" tag="navigateur" />

    
  </DocsSection>
<DocsSection title="Protocole">
    <DocsCode file="protocol.json" :code="protocol" />

    
  </DocsSection>
<DocsSection title="Canaux privés (messaging)">
    <p class="font-body-md text-body-md mb-space-sm text-on-surface-variant">
      Les canaux <code class="font-code-inline text-amber-spark">conv:{id}</code> ne délivrent leurs événements
      qu'aux participants — la liste des destinataires est validée par le hub avant chaque émission.
    </p>
    <DocsCode file="private-channels.js" :code="privateChannels" />

    
  </DocsSection>
<DocsSection title="Reconnexion">
    <DocsCode file="reconnect.js" :code="reconnection" />

  </DocsSection>

    <div class="rounded bg-surface-container-low p-space-md">
      <p class="font-body-sm text-body-sm text-on-surface-variant">
        <strong class="text-text-primary">Isolation garantie</strong> : aucun événement ne traverse les projets
        (filtre <code class="font-code-inline">project_id</code> dans la tâche d'émission) — couvert par le test
        d'intrusion WebSocket de la CI (3 clients réels, aucune fuite cross-tenant ni de conversation privée).
      </p>
    </div>
  </DocsShell>
</template>
