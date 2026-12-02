<script setup lang="ts">
useHead({ title: 'Docs — Auth — Corten' })
definePageMeta({ layout: 'docs' })

const BASE = 'http://localhost:8080'

const signup = `curl -X POST ${BASE}/v1/auth/signup \\
  -H 'Authorization: Bearer corten_<api_key du projet>' \\
  -H 'Content-Type: application/json' \\
  -d '{"email":"user@example.com","password":"UserPass123!",
       "device_name":"iPhone 15","platform":"ios"}'
# 200 -> { "data": { "access_token": "<JWT 15 min>",
#                    "refresh_token": "<30 jours, rotation>",
#                    "user_id": "0193..." } }`

const refresh = `curl -X POST ${BASE}/v1/auth/refresh \\
  -H 'Authorization: Bearer corten_<api_key du projet>' \\
  -H 'Content-Type: application/json' \\
  -d '{"refresh_token":"<refresh courant>"}'
# 200 -> NOUVEAU couple de tokens ; l'ancien refresh est révoqué (rotation)

# Logout (idempotent, le refresh token EST le secret)
curl -X POST ${BASE}/v1/auth/logout -d '{"refresh_token":"..."}'
# Logout partout : POST /v1/auth/logout-all (JWT requis)`

const sessions = `# Lister les appareils connectés
curl ${BASE}/v1/auth/sessions -H 'Authorization: Bearer <JWT>'
# -> [{ "id": "...", "device_name": "iPhone 15", "platform": "ios",
#       "created_at": "...", "last_used_at": "..." }]

# Révoquer une session ciblée (404 si elle n'est pas la vôtre)
curl -X DELETE ${BASE}/v1/auth/sessions/<id> -H 'Authorization: Bearer <JWT>'`

const password = `# Changement de mot de passe : vérifie l'ancien (Argon2id) et révoque
# TOUTES les sessions dans la même transaction
curl -X POST ${BASE}/v1/auth/password \\
  -H 'Authorization: Bearer <JWT>' \\
  -H 'Content-Type: application/json' \\
  -d '{"current_password":"...","new_password":"NewPass123!"}'

# Mot de passe oublié : réponse TOUJOURS 204 (anti-énumération),
# e-mail envoyé via Resend avec token à usage unique (30 min)
curl -X POST ${BASE}/v1/auth/forgot \\
  -H 'Authorization: Bearer corten_<api_key>' \\
  -d '{"email":"user@example.com"}'

# Consommer le token
curl -X POST ${BASE}/v1/auth/reset \\
  -H 'Content-Type: application/json' \\
  -d '{"token":"<token reçu par e-mail>","new_password":"NewPass123!"}'`

const oauth = `# Flux 1 — Google / Apple : l'app cliente obtient l'ID token du
# fournisseur et l'envoie (vérification JWKS RS256 côté Corten)
curl -X POST ${BASE}/v1/auth/oauth/google \\
  -H 'Authorization: Bearer corten_<api_key>' \\
  -d '{"id_token":"<jwt google>"}'

# Flux 2 — GitHub : Authorization Code (pas d'ID token OIDC chez GitHub).
# Le serveur échange le code avec CORTEN_OAUTH_GITHUB_CLIENT_ID/SECRET.
curl -X POST ${BASE}/v1/auth/oauth/github \\
  -H 'Authorization: Bearer corten_<api_key>' \\
  -d '{"code":"<code d autorisation>"}'

# Premier login : l'utilisateur est créé (password_hash NULL) et
# l'identité liée dans oauth_identities. Un compte email existant avec
# la même adresse est rattaché automatiquement.`
const sdkAuth = `import { init } from '@corten/sdk'

const corten = init({ url: 'http://localhost:8080', apiKey: 'corten_...' })

// Signup / Login (stocke le JWT + refresh token automatiquement)
await corten.auth.signup('alice@example.com', 'UserPass123!')
await corten.auth.login('alice@example.com', 'UserPass123!', {
  device_name: 'MacBook Pro',
  platform: 'web',
})

// Sessions, refresh rotation et OAuth
const sessions = await corten.auth.sessions()
await corten.auth.revokeSession(sessions[0].id)
await corten.auth.loginWithGitHub(oauthCode)
await corten.auth.logout()`

</script>

<template>
  <DocsShell title="Auth — Authentification" crumb="Auth" eyebrow="AUTHENTIFICATION · NIVEAUX 1+2"
    desc="Signup/login Argon2id, JWT avec rotation, sessions multi-appareils, OAuth (Google, Apple, GitHub) — isolation stricte entre utilisateurs finaux et console."
    badge="Argon2id · JWT · OAuth ×3">
    <DocsSection title="Avec @corten/sdk" eyebrow="TYPESCRIPT / JAVASCRIPT" badge="auto-refresh 401">
      <DocsCode file="auth.ts" :code="sdkAuth" tag="@corten/sdk" />
    </DocsSection>

    <p class="font-body-md text-body-md mb-space-lg text-on-surface-variant">
      Deux niveaux isolés : les <strong class="text-text-primary">utilisateurs finaux</strong> (<code class="font-code-inline text-amber-spark">/v1/auth/*</code>,
     JWT audience par défaut) et les <strong class="text-text-primary">développeurs</strong> (<code class="font-code-inline text-amber-spark">/console/auth/*</code>,
      audience <code class="font-code-inline">corten/console/v1</code>). Un JWT utilisateur n'est jamais accepté sur la console et inversement.
    </p>

    <DocsSection title="Signup &amp; login">
    <p class="font-body-md text-body-md mb-space-sm text-on-surface-variant">
      Mots de passe hashés <strong class="text-text-primary">Argon2id</strong>. L'api_key du header identifie le projet —
      un même e-mail peut exister dans deux projets sans collision. Access token 15 min, refresh 30 jours avec
      <strong class="text-text-primary">rotation</strong> (l'ancien est révoqué à chaque usage).
    </p>
    <DocsCode file="signup.sh" :code="signup" />

    
  </DocsSection>
<DocsSection title="Refresh, logout, rotation">
    <DocsCode file="tokens.sh" :code="refresh" />

    
  </DocsSection>
<DocsSection title="Sessions &amp; multi-appareils">
    <p class="font-body-md text-body-md mb-space-sm text-on-surface-variant">
      Chaque login enregistre l'appareil (<code class="font-code-inline">device_name</code>, <code class="font-code-inline">platform</code>).
      La liste et la révocation ciblée respectent l'isolation : impossible de révoquer la session d'un autre utilisateur (404).
    </p>
    <DocsCode file="sessions.sh" :code="sessions" />

    
  </DocsSection>
<DocsSection title="Mot de passe">
    <DocsCode file="password.sh" :code="password" />

    
  </DocsSection>
<DocsSection title="OAuth 2.0">
    <p class="font-body-md text-body-md mb-space-sm text-on-surface-variant">
      Google et Apple par <strong class="text-text-primary">ID token vérifié</strong> (JWKS, RS256, iss/aud/exp) ;
      GitHub par <strong class="text-text-primary">Authorization Code</strong> échangé côté serveur (GitHub n'émet pas d'ID token).
      Client IDs autorisés par variables d'environnement — voir le README du dépôt.
    </p>
    <DocsCode file="oauth.sh" :code="oauth" />

  </DocsSection>

    <div class="rounded bg-surface-container-low p-space-md">
      <p class="font-body-sm text-body-sm text-on-surface-variant">
        <strong class="text-text-primary">Sécurité</strong> — anti-énumération sur forgot (toujours 204), révocation
        transactionnelle au changement de mot de passe, comparaisons constantes sur les secrets, refresh tokens
        hashés SHA-256 en base et révocables individuellement.
      </p>
    </div>
  </DocsShell>
</template>
