<script setup lang="ts">
useHead({ title: 'Docs — Push Notifications (Cloud) — Corten' })
definePageMeta({ layout: 'docs' })

const BASE = 'http://localhost:8080'

const devices = `// Web Push : abonnement navigateur (Service Worker + pushManager)
const reg = await navigator.serviceWorker.register('/sw.js')
const sub = await reg.pushManager.subscribe({
  userVisibleOnly: true,
  applicationServerKey: urlBase64ToUint8Array(vapidPublicKey), // GET /console/push/vapid
})

// Enregistrer le device côté Corten (JWT utilisateur requis)
await fetch('${BASE}/v1/devices', {
  method: 'POST',
  headers: { Authorization: 'Bearer ' + jwt, 'Content-Type': 'application/json' },
  body: JSON.stringify({
    platform: 'web',
    endpoint: sub.endpoint,
    keys: sub.keys,          // { p256dh, auth }
    app_id: location.origin,
  }),
})
// Natif (iOS/Android) : platform 'ios'|'android' + token à la place
// de endpoint/keys. Les tokens sont chiffrés AES-256-GCM en base.`

const send = `# Serveur → serveur : l'api_key du projet (202 Accepted immédiat,
# le worker interne dispatche par plateforme)
curl -X POST ${BASE}/v1/push \\
  -H 'Authorization: Bearer corten_<api_key>' \\
  -H 'Content-Type: application/json' \\
  -d '{"user_ids":["<user_a>"],"title":"Nouvelle tâche","body":"Jean a ajouté une tâche","data":{"todo_id":"..."}}'
# Chaîne : push_jobs (SKIP LOCKED) -> worker -> APNs / FCM HTTP v1 /
# Web Push (VAPID ES256 + RFC 8291). Tokens morts purgés, retry x3.`

const consoleApi = `# 1. Clé publique VAPID du projet (générée automatiquement au 1er appel)
curl "${BASE}/console/push/vapid?project=<project_id>" \\
  -H 'Authorization: Bearer <JWT console>'
# -> { "data": { "public_key": "BPC9..." } }  // 87 chars base64url, 65 octets

# 2. Credentials natifs (chiffrés AES-256-GCM, jamais relus)
curl -X PUT "${BASE}/console/push/credentials?project=<project_id>" \\
  -H 'Authorization: Bearer <JWT console>' \\
  -H 'Content-Type: application/json' \\
  -d '{"apns":{"p8_content":"-----BEGIN PRIVATE KEY-----...","key_id":"...","team_id":"..."},
       "fcm":{"service_account_json":{ ... }}}'`

const triggers = `# Déclenchement par règles (cahier §2.5) : 1 déclencheur par collection.
# Templates : {{champ}} (données du doc), {{doc_id}}, {{collection}}
curl -X PUT "${BASE}/console/push/triggers?project=<project_id>" \\
  -H 'Authorization: Bearer <JWT console>' \\
  -H 'Content-Type: application/json' \\
  -d '{"collection":"tasks","event":"created",
       "title_template":"Nouvelle tâche : {{title}}",
       "body_template":"Créée dans {{collection}}"}'

# Pseudo-collection "conversations" : push aux participants
# (hors émetteur) à chaque nouveau message — l'exemple du cahier.
curl -X PUT "${BASE}/console/push/triggers?project=<project_id>" \\
  -H 'Authorization: Bearer <JWT console>' \\
  -d '{"collection":"conversations","event":"any",
       "title_template":"💬 {{text}}","body_template":"Nouveau message"}'
# event : created | updated | any — best-effort : un échec de push
# ne fait jamais échouer l'écriture source.`
</script>

<template>
  <DocsShell title="Push Notifications" crumb="Push" badge="APNs · FCM · Web Push VAPID">
    <div class="mb-space-lg flex items-start gap-space-md rounded-r-lg border-l-4 border-amber-spark bg-surface-container-low p-space-md">
      <span class="text-amber-spark">⚠</span>
      <p class="font-body-sm text-body-sm text-on-surface-variant">
        <strong class="text-text-primary">Édition cloud/Enterprise uniquement</strong> : le module push
        n'est pas compilé dans le binaire Community (self-hosted) — les routes répondent 404.
        Voir <NuxtLink to="/docs/editions" class="text-amber-spark underline underline-offset-4">Éditions</NuxtLink>.
      </p>
    </div>

    <h2 class="font-headline-md text-headline-md mb-space-sm text-text-primary">Enregistrer un appareil</h2>
    <DocsCode file="register-device.js" :code="devices" />

    <h2 class="font-headline-md text-headline-md mb-space-sm text-text-primary">Envoyer une notification</h2>
    <DocsCode file="send-push.sh" :code="send" />

    <h2 class="font-headline-md text-headline-md mb-space-sm text-text-primary">Console : VAPID &amp; credentials</h2>
    <p class="font-body-md text-body-md mb-space-sm text-on-surface-variant">
      La paire VAPID est <strong class="text-text-primary">par projet</strong> et générée automatiquement ;
      la clé privée est chiffrée en base (AES-256-GCM). Les credentials APNs (.p8) et FCM (service account)
      sont chiffrés et ne sont jamais relus par l'API.
    </p>
    <DocsCode file="console-push.sh" :code="consoleApi" />

    <h2 class="font-headline-md text-headline-md mb-space-sm text-text-primary">Déclenchement par règles</h2>
    <DocsCode file="triggers.sh" :code="triggers" tag="source = rule" />
  </DocsShell>
</template>
