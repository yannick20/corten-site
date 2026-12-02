<script setup lang="ts">
useHead({ title: 'Docs — Console Développeur — Corten' })
definePageMeta({ layout: 'docs' })

const BASE = 'http://localhost:8080'

const consoleAuth = `# Compte développeur (niveau 1) — JWT distinct de l'API utilisateur
curl -X POST ${BASE}/console/auth/signup \\
  -H 'Content-Type: application/json' \\
  -d '{"email":"dev@example.com","password":"SuperSecret123!","name":"Dev"}'
# Statut du compte : active seulement après vérification de l'e-mail
# (verify_compte) — le middleware console refuse suspended/pending.

curl -X POST ${BASE}/console/auth/login \\
  -H 'Content-Type: application/json' \\
  -d '{"email":"dev@example.com","password":"SuperSecret123!",
       "device_name":"MacBook Pro","platform":"web"}'

# Même mécanique que côté utilisateur : refresh avec rotation,
# logout, logout-all, sessions GET/DELETE /console/auth/sessions/{id},
# changement de mot de passe (révoque toutes les sessions).`

const projects = `# Créer un projet — api_key affichée UNE fois (hash SHA-256 en base)
curl -X POST ${BASE}/console/projects \\
  -H 'Authorization: Bearer <JWT console>' \\
  -H 'Content-Type: application/json' \\
  -d '{"name":"Production"}'

# Lister MES projets (isolation : jamais ceux d'un autre développeur)
curl ${BASE}/console/projects -H 'Authorization: Bearer <JWT console>'

# Rotation de la clé : l'ancienne est invalidée immédiatement
curl -X POST ${BASE}/console/projects/<id>/rotate-key \\
  -H 'Authorization: Bearer <JWT console>'

# Suppression : cascade complète (docs, users, fichiers... ON DELETE CASCADE)
curl -X DELETE ${BASE}/console/projects/<id> -H 'Authorization: Bearer <JWT console>'`

const profile = `# Profil développeur (nom, ville...)
curl ${BASE}/console/profile -H 'Authorization: Bearer <JWT console>'
curl -X PUT ${BASE}/console/profile \\
  -H 'Authorization: Bearer <JWT console>' \\
  -H 'Content-Type: application/json' \\
  -d '{"name":"Dev","city":"Paris"}'

# KYC (vérification d'identité) : soumission + suivi du statut
curl -X POST ${BASE}/console/kyc \\
  -H 'Authorization: Bearer <JWT console>' \\
  -H 'Content-Type: application/json' \\
  -d '{"account_type":"individual","document_type":"passport",...}'
# Revue par l'équipe Corten (endpoints /console/admin/kyc*, drapeau
# is_admin) — notification e-mail au développeur après décision.`
</script>

<template>
  <DocsShell title="Console Développeur" crumb="Console" eyebrow="CONSOLE · NIVEAU 1"
    desc="Projets, api_key, profil et KYC — avec un JWT console à audience dédiée, étanche côté utilisateur final."
    badge="niveau 1 · JWT console dédié">
    <p class="font-body-md text-body-md mb-space-lg text-on-surface-variant">
      La console gère vos projets et votre compte développeur. Son JWT utilise une
      <strong class="text-text-primary">audience dédiée</strong>
      (<code class="font-code-inline text-amber-spark">corten/console/v1</code>) : un token utilisateur final
      n'est jamais accepté ici et inversement.
    </p>

    <DocsSection title="Compte développeur">
    <DocsCode file="console-auth.sh" :code="consoleAuth" />

    
  </DocsSection>
<DocsSection title="Projets &amp; api_key">
    <p class="font-body-md text-body-md mb-space-sm text-on-surface-variant">
      La clé <code class="font-code-inline text-amber-spark">corten_…</code> identifie le projet sur l'API
      (<code class="font-code-inline">/v1/*</code>). Seul son hash est stocké — perdue, elle se régénère par rotation.
    </p>
    <DocsCode file="projects.sh" :code="projects" />

    
  </DocsSection>
<DocsSection title="Profil &amp; KYC">
    <DocsCode file="profile.sh" :code="profile" />

  </DocsSection>

    <div class="rounded bg-surface-container-low p-space-md">
      <p class="font-body-sm text-body-sm text-on-surface-variant">
        <strong class="text-text-primary">Isolation console</strong> : toutes les opérations vérifient
        <code class="font-code-inline">developer_id</code> — accéder aux projets, règles, VAPID ou credentials
        d'un autre développeur répond 404 (testé par intrusion en CI).
      </p>
    </div>
  </DocsShell>
</template>
