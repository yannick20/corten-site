<script setup lang="ts">
const { l } = useI18n()

useHead({ title: computed(() => l('Changelog & Release Notes — Corten', 'Journal des versions & notes de mise à jour — Corten')) })

type FilterKey = 'all' | 'engine' | 'sdk' | 'security' | 'console'
type ChangeType = 'NEW' | 'IMPROVED' | 'SECURITY' | 'FIXED'

interface ReleaseItem {
  type: ChangeType
  text: string
  code?: string
}

interface ReleaseEntry {
  id: string
  version: string
  date: string
  shortDate: string
  latest?: boolean
  badge: string
  categories: Exclude<FilterKey, 'all'>[]
  title: string
  items: ReleaseItem[]
  command?: string
}

const filters = computed(() => [
  { key: 'all' as FilterKey, label: l('All Releases', 'Toutes les versions') },
  { key: 'engine' as FilterKey, label: l('Rust Engine', 'Moteur Rust') },
  { key: 'sdk' as FilterKey, label: l('SDKs', 'SDKs') },
  { key: 'security' as FilterKey, label: l('Security', 'Sécurité') },
  { key: 'console' as FilterKey, label: l('Console', 'Console') },
])

const releases = computed<ReleaseEntry[]>(() => [
  {
    id: 'v1-9-0',
    version: 'v1.9.0',
    date: l('Dec 16, 2026', '16 déc. 2026'),
    shortDate: l('Dec 16', '16 déc.'),
    latest: true,
    badge: l('ENTERPRISE', 'ENTERPRISE'),
    categories: ['engine', 'security', 'console'],
    title: l('Enterprise edition: OIDC SSO, managed backups with Google Drive archiving, real uptime history, security audit fixes', 'Édition Enterprise : SSO OIDC, sauvegardes managées avec archivage Google Drive, uptime réel, correctifs de sécurité'),
    items: [
      {
        type: 'NEW',
        text: l('SSO OIDC for the console (Enterprise): the organization admin registers its identity provider (Google Workspace, Okta, Azure AD/Entra, Keycloak — OIDC discovery), whitelists e-mail domains, and team members sign in via the IdP with automatic account provisioning on first login. ID tokens verified RS256 via the issuer JWKS; client secret and refresh tokens sealed with AES-256-GCM.', 'SSO OIDC pour la console (Enterprise) : l’admin de l’organisation enregistre son fournisseur d’identité (Google Workspace, Okta, Azure AD/Entra, Keycloak — discovery OIDC), whiteliste les domaines e-mail, et les membres se connectent via l’IdP avec création automatique du compte au premier login. ID tokens vérifiés RS256 via la JWKS de l’issuer ; secret client et refresh tokens scellés en AES-256-GCM.'),
      },
      {
        type: 'NEW',
        text: l('Managed backups with Google Drive archiving (Enterprise): a daily worker (~02:00 UTC) exports every active project’s documents as JSONL from its shard plus a database archive (global tables, password hashes and API-key hashes excluded), stores it in the backup bucket and uploads it to Google Drive (OAuth drive.file, offline refresh token, configurable folder). Idempotent restore, run history and Drive status in the admin console (Backups page).', 'Sauvegardes managées avec archivage Google Drive (Enterprise) : un worker quotidien (~02h00 UTC) exporte les documents de chaque projet actif en JSONL depuis son shard plus une archive base de données (tables globales, sans hash de mots de passe ni clés API), les stocke dans le bucket de sauvegarde et les envoie vers Google Drive (OAuth drive.file, refresh token offline, dossier configurable). Restore idempotent, historique des runs et statut Drive dans la console admin (page Sauvegardes).'),
      },
      {
        type: 'NEW',
        text: l('Real uptime history on the status page: every /status probe samples each service into uptime_daily, and GET /status/history?days=90 feeds the 90 availability bars with measured data (ratio + average latency per day) — no more simulated history. Probe interval reduced to 5s with a pulsing live bar; demo eu-central-1/us-east-1 region cards removed.', 'Historique d’uptime réel sur la page status : chaque sonde /status échantillonne chaque service dans uptime_daily, et GET /status/history?days=90 alimente les 90 barres de disponibilité avec des données mesurées (ratio + latence moyenne par jour) — fin de l’historique simulé. Sonde à 5s avec barre du jour pulsante ; cartes de régions de démo eu-central-1/us-east-1 retirées.'),
      },
      {
        type: 'SECURITY',
        text: l('Security audit fixes: SQL injection via the Data API sort parameter (ORDER BY field is now strictly whitelisted — tenant isolation bypass was possible for an authenticated client); webhook shared secret compared in constant time; 21 high-severity npm vulnerabilities eliminated on the site (tar@^8 override, audit 24 → 2).', 'Correctifs de l’audit de sécurité : injection SQL via le paramètre de tri de l’API Data (champ ORDER BY désormais whitelisté strictement — un client authentifié pouvait contourner l’isolation tenant) ; secret de webhook comparé à temps constant ; 21 vulnérabilités npm high éliminées côté site (override tar@^8, audit 24 → 2).'),
      },
      {
        type: 'IMPROVED',
        text: l('Quota alerts (80% daily) now send e-mails via Resend (brand template) instead of a separate SMTP stack — one e-mail pipeline for the whole product. Console sidebar shows the real active plan with quota used vs. plan cap.', 'Les alertes de quota (80 % quotidien) envoient désormais leurs e-mails via Resend (template de marque) au lieu d’une pile SMTP séparée — un seul pipeline d’e-mails produit. La sidebar console affiche le vrai plan actif avec le quota consommé vs plafond.'),
      },
    ],
    command: 'docker compose pull && docker compose up -d',
  },
  {
    id: 'v1-8-0',
    version: 'v1.8.0',
    date: l('Dec 15, 2026', '15 déc. 2026'),
    shortDate: l('Dec 15', '15 déc.'),
    badge: l('SHARDS + TEAMS + ALERTS', 'SHARDS + ÉQUIPES + ALERTES'),
    categories: ['engine', 'console'],
    title: l('Tenant shard rebalancing, team project assignments, 80% quota alerts, dynamic plan display', 'Rééquilibrage de shards, attribution de projets en équipe, alertes quota 80 %, affichage dynamique du plan'),
    items: [
      {
        type: 'NEW',
        text: l('Tenant shard rebalancing (V2): admins can move a tenant between project databases with zero downtime — bulk copy → delta ×2 → routing flip → source purge, tracked live (copying/switching/idle) in the admin console. Routing now lives in projects.shard_id (global base) instead of the historical hash placement.', 'Rééquilibrage de shards de tenants (V2) : les admins déplacent un tenant entre bases projet sans downtime — bulk copy → delta ×2 → flip du routage → purge source, suivi en direct (copying/switching/idle) dans la console admin. Le routage vit désormais dans projects.shard_id (base globale) au lieu du placement historique par hash.'),
      },
      {
        type: 'FIX',
        text: l('Team project assignments now work end-to-end: projects assigned to a member appear in their console project list, and telemetry (usage) accepts assigned members — previously assigned projects were invisible to the invitee.', 'Les attributions de projets en équipe fonctionnent de bout en bout : les projets assignés à un membre apparaissent dans sa liste de projets console, et la télémétrie (usage) accepte les membres assignés — auparavant les projets attribués étaient invisibles pour l’invité.'),
      },
      {
        type: 'NEW',
        text: l('80% daily quota alerts: when any project crosses 80% of its plan cap, the developer receives an email (SMTP, CORTEN_SMTP_* config — journal mode without) plus a signed quota.alert webhook on the project endpoints. Anti-spam: one notification per project/resource/day, preference per project in Usage & Quotas.', 'Alertes à 80 % du quota quotidien : quand un projet franchit 80 % du plafond de son plan, le développeur reçoit un e-mail (SMTP, config CORTEN_SMTP_* — mode journal sans) plus un webhook signé quota.alert sur les endpoints du projet. Anti-spam : une notification par projet/ressource/jour, préférence par projet dans Usage & Quotas.'),
      },
      {
        type: 'IMPROVED',
        text: l('Console sidebar shows the real active plan (PRO/Business badge, quota used vs. plan cap — e.g. 0 / 2 000 000 req/day for Pro) instead of a hardcoded “Free”; the Upgrade button is replaced by “Paid plan” once subscribed. Plan caps now match the pricing page (Pro 2M req/day, Business 10M req/day).', 'La sidebar console affiche le vrai plan actif (badge PRO/Business, quota consommé vs plafond du plan — ex. 0 / 2 000 000 req/jour pour Pro) au lieu d’un « Free » codé en dur ; le bouton Upgrade devient « Plan payé » après souscription. Les plafonds correspondent désormais au pricing (Pro 2M req/jour, Business 10M req/jour).'),
      },
      {
        type: 'FIX',
        text: l('Billing dry-run mode (CORTEN_SASPAY_DRY_RUN=1): records PENDING payments and activates subscriptions without calling the SoftPay provider — clean end-to-end testing without real USSD pushes. Also: fixed the network-error overlay that stayed on screen after the API recovered, and the stale admin flag that sent a developer account to the admin console after an admin logged out.', 'Mode dry-run facturation (CORTEN_SASPAY_DRY_RUN=1) : enregistre les paiements PENDING et active les abonnements sans appeler le provider SoftPay — test de bout en bout propre sans push USSD réel. Aussi : correction de l’overlay « erreur réseau » qui restait affiché après le retour de l’API, et du drapeau admin obsolète qui envoyait un compte développeur vers la console admin après une déconnexion admin.'),
      },
    ],
    command: 'docker compose pull && docker compose up -d',
  },
  {
    id: 'v1-7-0',
    version: 'v1.7.0',
    date: l('Dec 11, 2026', '11 déc. 2026'),
    shortDate: l('Dec 11', '11 déc.'),
    badge: l('BILLING + SECURITY', 'FACTURATION + SÉCURITÉ'),
    categories: ['engine', 'security', 'console'],
    title: l('Mobile Money billing (SoftPay), subscription wizard, Turnstile captcha, fully bilingual docs', 'Facturation Mobile Money (SoftPay), wizard de souscription, captcha Turnstile, docs FR complète'),
    items: [
      {
        type: 'NEW',
        text: l('Mobile Money subscriptions via SoftPay: the developer picks a plan, country (202 supported) and Mobile Money network in the console wizard, validates a USSD push on their phone — the subscription activates automatically on provider confirmation (webhook with shared secret). Monthly and yearly (−20%) cycles supported, with per-developer payment history.', 'Abonnements Mobile Money via SoftPay : le développeur choisit un plan, un pays (202 supportés) et un réseau Mobile Money dans le wizard console, valide un push USSD sur son téléphone — l\'abonnement s\'active automatiquement à la confirmation du provider (webhook à secret partagé). Cycles mensuel et annuel (−20%) supportés, avec historique de paiements par développeur.'),
      },
      {
        type: 'SECURITY',
        text: l('Cloudflare Turnstile captcha on login, signup and password reset — server-side siteverify, dark-themed widget with FR/EN, submit buttons disabled until the challenge is solved. Disabled by default when no keys are configured (dev/self-hosted unchanged).', 'Captcha Cloudflare Turnstile sur login, signup et réinitialisation de mot de passe — siteverify côté serveur, widget thème sombre et FR/EN, boutons Submit désactivés tant que le challenge n\'est pas résolu. Désactivé par défaut sans clés configurées (dev/self-hosted inchangés).'),
      },
      {
        type: 'NEW',
        text: l('Storage image transformations: opt-in unencrypted uploads (public assets) unlock server-side resize — Lanczos3, WebP/JPEG/PNG output, per-variant bucket cache, same access guard as download.', 'Transformations d’images du Storage : uploads opt-in non chiffrés (assets publics) débloquent le redimensionnement serveur — Lanczos3, sortie WebP/JPEG/PNG, cache par variant dans le bucket, même garde d’accès que le download.'),
      },
      {
        type: 'IMPROVED',
        text: l('Developer documentation fully bilingual (EN/FR) across all 12 pages, with reactive table of contents and language toggle.', 'Documentation développeur entièrement bilingue (EN/FR) sur les 12 pages, sommaire réactif et bascule de langue.'),
      },
      {
        type: 'IMPROVED',
        text: l('Console Billing page uses the shared “Choose Your Plan” wizard (plan → country → network → details → summary → payment) with paginated country list (12/page), network search and payment history.', 'Page console Billing utilise le wizard partagé « Choose Your Plan » (plan → pays → réseau → coordonnées → résumé → paiement), liste des pays paginée (12/page), recherche de réseau et historique de paiements.'),
      },
    ],
    command: 'docker compose pull && docker compose up -d',
  },
  {
    id: 'v1-6-1',
    version: 'v1.6.1',
    date: l('Dec 10, 2026', '10 déc. 2026'),
    shortDate: l('Dec 10', '10 déc.'),
    badge: l('STORAGE', 'STORAGE'),
    categories: ['engine', 'security'],
    title: l('Storage: opt-in encryption + server-side image transformations (resize/WebP)', 'Storage : chiffrement opt-in + transformations d’images côté serveur (resize/WebP)'),
    items: [
      {
        type: 'NEW',
        text: l('Two upload modes: encrypt=true (default, unchanged) seals every file with AES-256-GCM under the project key — server-blind; encrypt=false opts an asset out for public serving (product images, avatars), making it eligible for server-side transforms.', 'Deux modes d’upload : encrypt=true (défaut, inchangé) scelle chaque fichier en AES-256-GCM avec la clé du projet — illisible serveur ; encrypt=false exclut un asset du chiffrement pour l’affichage public (images produits, avatars), le rendant éligible aux transformations côté serveur.'),
      },
      {
        type: 'NEW',
        text: l('Server-side image transformations: GET /v1/storage/files/{id}/transform?w=&h=&fit=cover|contain&format=webp|jpeg|png — decode, Lanczos3 resize and encode in Rust, with per-variant caching in the bucket (immutable cache headers). Same access guard as download (signed HMAC token or owner JWT/api_key).', 'Transformations d’images côté serveur : GET /v1/storage/files/{id}/transform?w=&h=&fit=cover|contain&format=webp|jpeg|png — décodage, redimensionnement Lanczos3 et encodage en Rust, avec cache par variant dans le bucket (en-têtes immutables). Même garde d’accès que le download (token HMAC signé ou JWT/api_key du propriétaire).'),
      },
      {
        type: 'SECURITY',
        text: l('Encrypted files are never transformable (400 explicit) — the trade-off of end-to-end encryption is documented in the storage docs, along with the encrypt=false opt-in for public assets.', 'Les fichiers chiffrés ne sont jamais transformables (400 explicite) — la contrepartie du chiffrement de bout en bout est documentée dans la page Storage, avec l’opt-in encrypt=false pour les assets publics.'),
      },
      {
        type: 'IMPROVED',
        text: l('Docs: new “02b · Encryption Modes & Image Transforms” section on the Storage page (bilingual EN/FR) with upload modes, transform parameters and the updated endpoints table.', 'Docs : nouvelle section « 02b · Modes de chiffrement & transformations d’images » sur la page Storage (bilingue EN/FR) avec les modes d’upload, les paramètres de transformation et le tableau des endpoints à jour.'),
      },
    ],
    command: 'docker compose pull && docker compose up -d',
  },
  {
    id: 'v1-6-0',
    version: 'v1.6.0',
    date: l('Dec 10, 2026', '10 déc. 2026'),
    shortDate: l('Dec 10', '10 déc.'),
    badge: l('IN-APP MESSAGING', 'IN-APP MESSAGING'),
    categories: ['engine', 'sdk', 'console'],
    title: l('In-App Messaging — targeted campaigns rendered inside your app, no notification permission required', 'In-App Messaging — campagnes ciblées affichées dans l’app, sans permission notifications'),
    items: [
      {
        type: 'NEW',
        text: l('Targeted in-app campaigns: cards, banners and modals rendered inside your users\' apps. Two trigger families — app_open (SDK pull at launch) and event:collection:op (reserved by every matching data write for the document owner). Audience resolved server-side: all users or an explicit user_ids list.', 'Campagnes in-app ciblées : cartes, bannières et modales affichées dans l\'app de vos utilisateurs. Deux familles de déclencheurs — app_open (pull au lancement par le SDK) et event:collection:op (réservé par chaque écriture data correspondante pour le propriétaire du document). Audience résolue côté serveur : tous les utilisateurs ou une liste user_ids explicite.'),
      },
      {
        type: 'NEW',
        text: l('Per-user frequency cap enforced server-side (unique index campaign × user): show a campaign exactly once per user, or 0 = unlimited. Click tracking via POST /v1/inapp/track feeds console analytics.', 'Plafond de fréquence par utilisateur appliqué côté serveur (index unique campagne × utilisateur) : affichez une campagne exactement une fois par utilisateur, ou 0 = illimité. Le tracking des clics via POST /v1/inapp/track alimente les stats console.'),
      },
      {
        type: 'IMPROVED',
        text: l('Console page /console/inapp: campaign CRUD (name, trigger, audience, JSONB content with CTA, frequency cap), pause/resume toggle, and per-campaign impression/click stats. Creations recorded in the append-only audit log.', 'Page console /console/inapp : CRUD des campagnes (nom, déclencheur, audience, contenu JSONB avec CTA, plafond de fréquence), pause/reprise, et stats impressions/clics par campagne. Créations enregistrées dans le journal d\'audit append-only.'),
      },
      {
        type: 'NEW',
        text: l('Official inapp modules in all three SDKs: @corten/sdk, corten-sdk (Python, mypy --strict) and corten_sdk_flutter — messages() and track() for the data plane, full campaign management behind setConsoleToken.', 'Modules inapp officiels dans les trois SDK : @corten/sdk, corten-sdk (Python, mypy --strict) et corten_sdk_flutter — messages() et track() pour le data-plane, gestion complète des campagnes derrière setConsoleToken.'),
      },
      {
        type: 'IMPROVED',
        text: l('Shard-aware by design: campaigns and impressions live on the project shard (migration 0031), consistent with the v1.4.0 sharding model.', 'Shardé par conception : campagnes et impressions vivent sur le shard du projet (migration 0031), cohérent avec le modèle de sharding v1.4.0.'),
      },
    ],
    command: 'docker compose pull && docker compose up -d',
  },
  {
    id: 'v1-5-0',
    version: 'v1.5.0',
    date: l('Dec 10, 2026', '10 déc. 2026'),
    shortDate: l('Dec 10', '10 déc.'),
    badge: l('OUTBOUND WEBHOOKS', 'WEBHOOKS SORTANTS'),
    categories: ['engine', 'sdk', 'security', 'console'],
    title: l('Signed outbound webhooks — HMAC delivery, official SDK modules, console & docs', 'Webhooks sortants signés — livraison HMAC, modules SDK officiels, console & docs'),
    items: [
      {
        type: 'NEW',
        text: l('Outbound webhooks on every data event: each created/updated/deleted write can POST to your own infrastructure — filtered per collection (collection:event, collection:*, *), signed with X-Corten-Signature: HMAC-SHA256(secret, "<t>.<body>") (Stripe-style, anti-replay), delivered asynchronously so a down receiver never blocks writes.', 'Webhooks sortants sur chaque événement data : chaque écriture created/updated/deleted peut POSTer vers votre infrastructure — filtrage par collection (collection:event, collection:*, *), signature X-Corten-Signature : HMAC-SHA256(secret, "<t>.<body>") (type Stripe, anti-replay), livraison asynchrone — un récepteur en panne ne bloque jamais les écritures.'),
      },
      {
        type: 'SECURITY',
        text: l('SSRF guard at endpoint creation: private/internal hosts rejected (10/8, 172.16/12, 192.168/16, 169.254/16 cloud metadata, *.internal, *.local, IPv6 ULA), https required for public URLs, secrets encrypted at rest (AES-256-GCM per project) and shown only once, with console-side rotation.', 'Garde SSRF à la création : hôtes privés/interne rejetés (10/8, 172.16/12, 192.168/16, 169.254/16 metadata cloud, *.internal, *.local, ULA IPv6), https requis pour les URL publiques, secrets chiffrés au repos (AES-256-GCM par projet) et affichés une seule fois, rotation côté console.'),
      },
      {
        type: 'NEW',
        text: l('Official webhook modules in all three SDKs: @corten/sdk, corten-sdk (Python, mypy --strict) and corten_sdk_flutter gain corten.webhooks — list/create/delete/deliveries/rotateSecret behind setConsoleToken, with full docs examples (receiver HMAC verification in Node, Flask and Dart).', 'Modules webhooks officiels dans les trois SDK : @corten/sdk, corten-sdk (Python, mypy --strict) et corten_sdk_flutter gagnent corten.webhooks — list/create/delete/deliveries/rotateSecret derrière setConsoleToken, avec exemples complets dans la doc (vérification HMAC côté récepteur en Node, Flask et Dart).'),
      },
      {
        type: 'IMPROVED',
        text: l('Delivery reliability: async SKIP LOCKED dispatcher, 10 s timeout per attempt, 5 retries with exponential backoff (30 s × 2ⁿ, max 15 min), dead-letter visible in the console with status code and error, 7-day retention. New console page (/console/webhooks) with endpoints CRUD, one-time secret display and delivery history.', 'Fiabilité de livraison : dispatcher asynchrone SKIP LOCKED, timeout 10 s par essai, 5 retries avec backoff exponentiel (30 s × 2ⁿ, max 15 min), dead-letter visible en console avec code HTTP et erreur, rétention 7 jours. Nouvelle page console (/console/webhooks) avec CRUD des endpoints, affichage unique du secret et historique des livraisons.'),
      },
      {
        type: 'SECURITY',
        text: l('Webhook endpoint creations and secret rotations are recorded in the append-only audit log (v1.3.0) with project and developer attribution.', 'Les créations d\'endpoints webhook et rotations de secret sont enregistrées dans le journal d\'audit append-only (v1.3.0) avec attribution projet et développeur.'),
      },
    ],
    command: 'docker compose pull && docker compose up -d',
  },
  {
    id: 'v1-3-0',
    version: 'v1.3.0',
    date: l('Dec 9, 2026', '9 déc. 2026'),
    shortDate: l('Dec 9', '9 déc.'),
    badge: l('SECURITY', 'SÉCURITÉ'),
    categories: ['security', 'engine', 'console'],
    title: l('Auth brute-force throttling, append-only audit log, zero-downtime master key rotation', 'Throttling anti brute-force, journal d\'audit append-only, rotation de la master key sans downtime'),
    items: [
      {
        type: 'SECURITY',
        text: l('Auth brute-force protection: login limited to 5 attempts per 15 min per (IP + email), 2FA challenge 10 per 15 min per IP, signup 3 accounts per hour per IP, password change 5 per 15 min. Counters shared via Redis across instances (in-memory fallback), reset on success, 429 on breach.', 'Protection anti brute-force : login limité à 5 essais par 15 min par (IP + email), challenge 2FA 10 par 15 min par IP, signup 3 comptes par heure par IP, mot de passe 5 par 15 min. Compteurs partagés via Redis entre instances (fallback mémoire), réinitialisés au succès, 429 en cas de dépassement.'),
      },
      {
        type: 'SECURITY',
        text: l('Append-only audit log: UPDATE and DELETE are no-ops at the database level — the security trail cannot be rewritten even with full SQL access. Logins, 2FA challenges, recovery-code usage, MFA changes, admin actions (blocks, plans, KYC reviews) are recorded with client IP. Paginated admin view with filters.', 'Journal d\'audit append-only : UPDATE et DELETE sont des no-ops au niveau base — la piste de sécurité ne peut pas être réécrite, même avec un accès SQL complet. Connexions, challenges 2FA, usage des recovery codes, changements MFA et actions admin (blocages, plans, revues KYC) sont enregistrés avec l\'IP client. Vue admin paginée avec filtres.'),
      },
      {
        type: 'NEW',
        text: l('Zero-downtime master key rotation: set CORTEN_ENCRYPTION_MASTER_KEYS=new,old — the first key seals everything new, all keys open existing data. 20 decryption sites covered (documents, files, push tokens, VAPID, APNs/FCM, TOTP secrets, OAuth, cron, edge functions).', 'Rotation de la master key sans downtime : CORTEN_ENCRYPTION_MASTER_KEYS=nouvelle,ancienne — la première clé scelle tout le nouveau, toutes les clés ouvrent l\'existant. 20 sites de déchiffrement couverts (documents, fichiers, tokens push, VAPID, APNs/FCM, secrets TOTP, OAuth, cron, edge functions).'),
      },
      {
        type: 'IMPROVED',
        text: l('New admin Audit Log page: paginated trail with per-action filters, failures highlighted in red, recovery/blocked actions in amber.', 'Nouvelle page admin Journal d\'audit : piste paginée avec filtres par action, échecs en rouge, actions recovery/blocage en ambre.'),
      },
    ],
    command: 'docker compose pull && docker compose up -d',
  },
  {
    id: 'v1-2-0',
    version: 'v1.2.0',
    date: l('Dec 9, 2026', '9 déc. 2026'),
    shortDate: l('Dec 9', '9 déc.'),
    badge: l('ADMIN V2 & 2FA', 'ADMIN V2 & 2FA'),
    categories: ['engine', 'security', 'console'],
    title: l('Admin console V2, full developer 2FA, Redis scalability (multi-instances & push workers)', 'Console admin V2, 2FA développeur complète, scalabilité Redis (multi-instances & workers push)'),
    items: [
      {
        type: 'NEW',
        text: l('Admin console V2: full KYC review with decrypted documents (selfie + business, anti self-review guard), developer management (block/activate + complete profile), paginated projects & subscriptions, editable plans with instant effect, contact inquiries, statistics and usage metrics with SVG charts.', 'Console admin V2 : revue KYC complète avec pièces déchiffrées (selfie + entreprise, garde anti auto-revue), gestion des développeurs (blocage/activation + fiche complète), projets et abonnements paginés, plans éditables à effet immédiat, demandes de contact, statistiques et métriques d\'usage avec graphiques SVG.'),
      },
      {
        type: 'SECURITY',
        text: l('Developer 2FA completed: email + TOTP codes (RFC 6238, QR code) with a blocking login challenge, 10 single-use recovery codes (SHA-256 hashed, shown once, TOTP-protected regeneration), and a dedicated Security tab in the developer console. Exclusive Developer/Admin roles enforced server-side.', '2FA développeur complétée : codes email + TOTP (RFC 6238, QR code) avec login bloquant (challenge), 10 codes de secours à usage unique (hashés SHA-256, affichés une fois, régénération protégée par TOTP), onglet Sécurité dédié dans la console développeur. Rôles exclusifs Développeur/Admin garantis côté serveur.'),
      },
      {
        type: 'NEW',
        text: l('Multi-instances: the realtime WebSocket hub now relays events via Redis pub/sub (channel corten:realtime) — run as many instances as needed with zero sticky sessions, presence included, payload-hash deduplication.', 'Multi-instances : le hub WebSocket temps réel relaie désormais les événements via Redis pub/sub (canal corten:realtime) — autant d\'instances que nécessaire sans sticky sessions, présence incluse, dédoublonnage par hash de payload.'),
      },
      {
        type: 'NEW',
        text: l('Extracted push workers (CORTEN_PUSH_QUEUE=redis): jobs flow through a Redis Stream consumed by independent corten-worker processes in a push-workers consumer group — orphaned-message recovery via XAUTOCLAIM, dead-letter stream after 3 attempts. Default postgres mode unchanged; automatic PG fallback if Redis is down.', 'Workers push extraits (CORTEN_PUSH_QUEUE=redis) : les jobs transitent par un stream Redis consommé par des processus corten-worker indépendants (consumer group push-workers) — reprise des messages orphelins via XAUTOCLAIM, stream dead-letter après 3 tentatives. Mode postgres par défaut inchangé ; fallback PG automatique si Redis est KO.'),
      },
      {
        type: 'IMPROVED',
        text: l('Pricing page now runs on live plan data (GET /v1/plans — XAF pricing + quotas) with an Enterprise / Self-Hosted inquiry modal that opens a tracked ticket (CRT-xxxx).', 'La page Pricing s\'appuie désormais sur les données réelles des plans (GET /v1/plans — prix XAF + quotas) avec un modal Enterprise / Self-Hosted qui ouvre un ticket suivi (CRT-xxxx).'),
      },
    ],
    command: 'docker compose pull && docker compose up -d',
  },
  {
    id: 'v1-1-0',
    version: 'v1.1.0',
    date: l('Dec 3, 2026', '3 déc. 2026'),
    shortDate: l('Dec 3', '3 déc.'),
    badge: l('EDGE & CRON', 'EDGE & CRON'),
    categories: ['engine', 'sdk', 'console'],
    title: l('Cron Jobs (all editions) & Edge Functions (embedded Boa JS sandbox)', 'Tâches Cron (toutes les éditions) & Edge Functions (sandbox JS Boa embarqué)'),
    items: [
      {
        type: 'NEW',
        text: l('Cron Jobs & Scheduled Tasks in every edition: 5-field UTC expressions, HTTP webhook or Edge Function targets, headers sealed AES-256-GCM, SKIP LOCKED worker (5s tick) with exponential retries and full run history (/console/cron, /v1/cron).', 'Tâches Cron & planifiées dans chaque édition : expressions UTC à 5 champs, cibles webhook HTTP ou Edge Function, en-têtes scellés en AES-256-GCM, worker SKIP LOCKED (tick de 5 s) avec retries exponentiels et historique complet des exécutions (/console/cron, /v1/cron).'),
      },
      {
        type: 'NEW',
        text: l('Edge Functions (Cloud/Enterprise): JavaScript handlers executed inside an embedded Boa sandbox — fresh interpreter per invocation, timeout + loop limits, secrets sealed per project exposed via ctx.env, console.* capture and versioned deploys (/console/functions, /v1/functions/{name}).', 'Edge Functions (Cloud/Enterprise) : handlers JavaScript exécutés dans un sandbox Boa embarqué — interpréteur neuf à chaque invocation, limites de timeout et de boucles, secrets scellés par projet exposés via ctx.env, capture de console.* et déploiements versionnés (/console/functions, /v1/functions/{name}).'),
      },
      {
        type: 'IMPROVED',
        text: l('All three official SDKs gained cron & functions modules with a shared console token API (setConsoleToken): @corten/sdk, corten-sdk (Python, mypy --strict) and corten_sdk_flutter.', 'Les trois SDK officiels ont gagné des modules cron & functions avec une API de token console partagée (setConsoleToken) : @corten/sdk, corten-sdk (Python, mypy --strict) et corten_sdk_flutter.'),
      },
      {
        type: 'SECURITY',
        text: l('Edition frontier extended: functions routes are compile-time absent from the Community binary (404), verified by tests/edition_frontier.rs; cross-tenant isolation covered by the 8-test intrusion suite.', 'Frontière d\'édition étendue : les routes des fonctions sont absentes à la compilation du binaire Community (404), vérifié par tests/edition_frontier.rs ; l\'isolation multi-tenant est couverte par la suite d\'intrusion en 8 tests.'),
      },
    ],
    command: 'docker compose pull && docker compose up -d',
  },
  {
    id: 'v1-0-0',
    version: 'v1.0.0',
    date: l('Dec 3, 2026', '3 déc. 2026'),
    shortDate: l('Dec 3', '3 déc.'),
    badge: l('ENGINE & SDKS', 'MOTEUR & SDKS'),
    categories: ['engine', 'sdk'],
    title: l('Official Multi-Language SDKs & Community / Cloud Edition Frontier', 'SDKs officiels multi-langages & frontière des éditions Community / Cloud'),
    items: [
      {
        type: 'NEW',
        text: l('Released official client SDKs with unit & live E2E test suites: @corten/sdk (TypeScript, 0 runtime deps), corten-sdk (Python asyncio + httpx, mypy --strict), and corten_sdk_flutter (StreamBuilder-ready Dart).', 'Publication des SDK clients officiels avec suites de tests unitaires et E2E en conditions réelles : @corten/sdk (TypeScript, 0 dépendance runtime), corten-sdk (Python asyncio + httpx, mypy --strict) et corten_sdk_flutter (Dart prêt pour StreamBuilder).'),
      },
      {
        type: 'NEW',
        text: l('Compile-time edition frontier (--features self-hosted) gates Push Notifications and per-collection document encryption to Cloud/Enterprise, verified by tests/edition_frontier.rs in CI.', 'La frontière d\'édition à la compilation (--features self-hosted) réserve les Notifications Push et le chiffrement des documents par collection aux éditions Cloud/Enterprise, vérifié par tests/edition_frontier.rs en CI.'),
      },
      {
        type: 'IMPROVED',
        text: l('Complete interactive API reference across Auth (22 routes), Real-Time Database & WebSocket Hub (9 routes), Presence & Messaging (8 routes), Push (8 routes), Storage (3 routes), and Self-Hosting (8 routes).', 'Référence API interactive complète couvrant Auth (22 routes), Base de données temps réel & WebSocket Hub (9 routes), Presence & Messaging (8 routes), Push (8 routes), Storage (3 routes) et Self-Hosting (8 routes).'),
      },
    ],
    command: 'docker compose pull && docker compose up -d',
  },
  {
    id: 'v0-9-4',
    version: 'v0.9.4',
    date: l('Nov 28, 2026', '28 nov. 2026'),
    shortDate: l('Nov 28', '28 nov.'),
    badge: l('ENGINE & PUSH', 'MOTEUR & PUSH'),
    categories: ['engine', 'console'],
    title: l('GitHub OAuth 2.0, Multi-Tab Presence, Read Receipts & Rule-Triggered Pushes', 'OAuth 2.0 GitHub, présence multi-onglets, accusés de lecture & pushes déclenchés par règles'),
    items: [
      {
        type: 'NEW',
        text: l('Added GitHub Authorization Code OAuth 2.0 server exchange alongside Google and Apple ID token (JWKS RS256) verification.', 'Ajout de l\'échange serveur OAuth 2.0 GitHub Authorization Code en complément de la vérification des ID tokens Google et Apple (JWKS RS256).'),
      },
      {
        type: 'NEW',
        text: l('Ref-counted multi-tab online presence (GET /v1/presence + live WebSocket presence events) and conversation delivery/read receipts (POST /v1/conversations/{id}/read).', 'Présence en ligne multi-onglets avec comptage de références (GET /v1/presence + événements de présence WebSocket en direct) et accusés de réception/lecture des conversations (POST /v1/conversations/{id}/read).'),
      },
      {
        type: 'NEW',
        text: l('Declarative rule-based push triggers (PUT /console/push/triggers) supporting {{field}}, nested {{nested/path}}, {{doc_id}}, and the conversations pseudo-collection.', 'Déclencheurs de push déclaratifs basés sur des règles (PUT /console/push/triggers) prenant en charge {{field}}, {{nested/path}} imbriqué, {{doc_id}} et la pseudo-collection conversations.'),
      },
      {
        type: 'FIXED',
        text: l('Resolved Web Push 403 VAPID mismatch when browsers reused a stale PushSubscription after a project VAPID key reset.', 'Correction du mismatch VAPID 403 en Web Push lorsqu\'un navigateur réutilisait un PushSubscription périmé après une réinitialisation de la clé VAPID d\'un projet.'),
      },
    ],
  },
  {
    id: 'v0-9-3',
    version: 'v0.9.3',
    date: l('Nov 21, 2026', '21 nov. 2026'),
    shortDate: l('Nov 21', '21 nov.'),
    badge: l('SECURITY', 'SÉCURITÉ'),
    categories: ['security', 'engine'],
    title: l('Multi-Tenant Intrusion Suite & Atomic Redis Quota Consolidation', 'Suite d\'intrusion multi-tenant & consolidation atomique des quotas Redis'),
    items: [
      {
        type: 'SECURITY',
        text: l('Added tests/multi_tenant_isolation.rs — 8 automated cross-tenant intrusion tests validating isolation across documents, AES-256-GCM files, HMAC signed URLs, WebSocket channels, conversations, and push devices.', 'Ajout de tests/multi_tenant_isolation.rs — 8 tests d\'intrusion automatisés multi-tenant validant l\'isolation des documents, des fichiers AES-256-GCM, des URLs signées HMAC, des canaux WebSocket, des conversations et des appareils push.'),
      },
      {
        type: 'IMPROVED',
        text: l('Atomic Redis GETDEL → PostgreSQL usage_counters consolidation loop (60s cadence) preventing double-counting or lost metering increments.', 'Boucle de consolidation atomique GETDEL Redis → usage_counters PostgreSQL (cadence de 60 s) évitant les doubles comptages ou les incréments de mesure perdus.'),
      },
      {
        type: 'FIXED',
        text: l('Automatic dead-device pruning on APNs, FCM, and Web Push 410 Gone / Unregistered responses inside the SKIP LOCKED push worker.', 'Élagage automatique des appareils morts sur les réponses APNs, FCM et Web Push 410 Gone / Unregistered au sein du worker push SKIP LOCKED.'),
      },
    ],
  },
  {
    id: 'v0-9-2',
    version: 'v0.9.2',
    date: l('Nov 12, 2026', '12 nov. 2026'),
    shortDate: l('Nov 12', '12 nov.'),
    badge: l('CONSOLE & STORAGE', 'CONSOLE & STORAGE'),
    categories: ['console', 'security'],
    title: l('Per-Project AES-256-GCM File Storage, Web Push (VAPID) & Console APIs', 'Stockage de fichiers AES-256-GCM par projet, Web Push (VAPID) & APIs Console'),
    items: [
      {
        type: 'NEW',
        text: l('Per-project HKDF-SHA256 + AES-256-GCM encryption (corten-file AAD) with 1-hour HMAC-SHA256 signed download URLs backed by any S3-compatible bucket (MinIO, AWS S3, Cloudflare R2).', 'Chiffrement HKDF-SHA256 + AES-256-GCM par projet (AAD corten-file) avec URLs de téléchargement signées HMAC-SHA256 valables 1 heure, adossé à tout bucket compatible S3 (MinIO, AWS S3, Cloudflare R2).'),
      },
      {
        type: 'NEW',
        text: l('Standards-compliant RFC 8291 (aes128gcm) & RFC 8292 (VAPID ES256) Web Push delivery with auto-generated per-project P-256 keypairs.', 'Distribution Web Push conforme aux standards RFC 8291 (aes128gcm) & RFC 8292 (VAPID ES256) avec paires de clés P-256 générées automatiquement par projet.'),
      },
      {
        type: 'NEW',
        text: l('Developer Console endpoints for project CRUD, API key rotation (POST /console/projects/{id}/rotate-key), collection security rules, and Cloud usage analytics.', 'Endpoints de la Console développeur pour le CRUD de projets, la rotation des clés API (POST /console/projects/{id}/rotate-key), les règles de sécurité des collections et les analytics d\'utilisation Cloud.'),
      },
    ],
  },
])

const activeFilter = ref<FilterKey>('all')
const filteredReleases = computed(() => {
  if (activeFilter.value === 'all') return releases.value
  return releases.value.filter((r) => r.categories.includes(activeFilter.value as Exclude<FilterKey, 'all'>))
})

const copiedCommandId = ref<string | null>(null)
async function copyCommand(id: string, cmd: string) {
  await navigator.clipboard.writeText(cmd)
  copiedCommandId.value = id
  setTimeout(() => {
    if (copiedCommandId.value === id) copiedCommandId.value = null
  }, 1800)
}

function badgeClass(type: ChangeType) {
  if (type === 'NEW') return 'bg-rust-core/20 text-rust-light'
  if (type === 'IMPROVED') return 'bg-amber-spark/15 text-amber-spark'
  if (type === 'SECURITY') return 'bg-surface-container-highest text-primary'
  return 'bg-charcoal-surface text-text-muted'
}

const newsletterEmail = ref('')
const newsletterState = ref<'idle' | 'submitting' | 'success' | 'error' | 'already'>('idle')
const newsletterError = ref<string | null>(null)
const config = useRuntimeConfig()
const newsletterApiBase = computed(() => String(config.public.apiUrl || 'http://localhost:8080').replace(/\/$/, ''))

async function submitNewsletter() {
  const trimmed = newsletterEmail.value.trim()
  if (!trimmed || !trimmed.includes('@')) return
  newsletterState.value = 'submitting'
  newsletterError.value = null

  // 1. Vérifier d'abord si l'adresse est déjà abonnée (GET /newsletter/check)
  try {
    const checkRes = await fetch(
      `${newsletterApiBase.value}/newsletter/check?email=${encodeURIComponent(trimmed)}`,
    )
    if (checkRes.ok) {
      const checkBody = await checkRes.json()
      const check = checkBody?.data ?? checkBody
      if (check?.subscribed) {
        newsletterState.value = 'already'
        newsletterEmail.value = ''
        return
      }
    }
    // Sinon : non abonné (ou inconnu) → poursuivre l'inscription
  } catch {
    // Serveur injoignable → laisser le POST renvoyer son propre message d'erreur
  }

  // 2. Inscription
  newsletterState.value = 'submitting'
  try {
    const res = await fetch(`${newsletterApiBase.value}/newsletter/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: trimmed, source: 'changelog' }),
    })
    if (res.ok) {
      newsletterState.value = 'success'
      newsletterEmail.value = ''
    } else {
      let msg = ''
      try {
        const b = await res.json()
        msg = b?.message || b?.error || ''
      } catch {
        // ignore
      }
      newsletterError.value = msg || l(`Subscription failed (HTTP ${res.status}).`, `Échec de l’inscription (HTTP ${res.status}).`)
      newsletterState.value = 'error'
    }
  } catch {
    newsletterError.value = l(
      `Cannot reach Corten server at ${newsletterApiBase.value}.`,
      `Impossible de joindre le serveur Corten à ${newsletterApiBase.value}.`,
    )
    newsletterState.value = 'error'
  }
}
</script>

<template>
  <div class="flex w-full flex-col">
    <!-- Hero / Header Section -->
    <section class="relative w-full overflow-hidden bg-surface-container-lowest pb-space-xl pt-space-2xl">
      <div class="pointer-events-none absolute inset-0 bg-gradient-to-br from-rust-core/10 via-transparent to-amber-spark/5" />
      <div class="relative z-10 mx-auto max-w-[1200px] px-margin">
        <!-- Breadcrumb & System Badges -->
        <div class="mb-space-lg flex flex-wrap items-center justify-between gap-space-md">
          <div class="flex items-center gap-space-sm font-label-caps text-label-caps uppercase text-text-muted">
            <span>{{ l('RESOURCES', 'RESSOURCES') }}</span>
            <span class="text-rust-light">/</span>
            <span class="text-text-primary">{{ l('CHANGELOG', 'CHANGELOG') }}</span>
          </div>
          <div class="flex flex-wrap items-center gap-space-sm">
            <span class="inline-flex items-center gap-space-xs rounded-full bg-charcoal-surface px-space-sm py-1 font-label-caps text-label-caps uppercase text-amber-spark">
              <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-spark" />
              {{ l('LATEST: V1.1.0', 'DERNIÈRE : V1.1.0') }}
            </span>
            <span class="rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-muted">
              RUST / AXUM / SQLX
            </span>
            <span class="rounded bg-surface-container px-space-sm py-1 font-label-caps text-label-caps uppercase text-text-muted">
              APACHE 2.0 / MIT
            </span>
          </div>
        </div>

        <!-- Title & Action Row -->
        <div class="grid grid-cols-1 items-end gap-gutter lg:grid-cols-12">
          <div class="space-y-space-md lg:col-span-8">
            <h1 class="font-display text-display-mobile tracking-tight text-text-primary sm:text-display">
              {{ l('Changelog & Release Notes', 'Journal des versions & notes de mise à jour') }}
            </h1>
            <p class="max-w-2xl font-body-lg text-body-lg text-text-muted">
              {{ l('Engine updates, official SDK releases (TypeScript, Python, Flutter), security audits, and Developer Console improvements shipped across Corten.', 'Mises à jour du moteur, sorties des SDKs officiels (TypeScript, Python, Flutter), audits de sécurité et améliorations de la Console développeur livrées sur Corten.') }}
            </p>
            <div class="flex flex-wrap items-center gap-space-md pt-space-sm">
              <a
                href="#newsletter"
                class="inline-flex items-center gap-space-sm rounded bg-rust-core px-space-lg py-2.5 font-label-md text-label-md font-semibold text-on-primary-container shadow-md transition-all hover:bg-rust-light"
              >
                <span>◈</span>
                <span>{{ l('Subscribe to Updates', 'S’abonner aux mises à jour') }}</span>
              </a>
              <a
                href="https://github.com/yannick20/corten-backend/releases"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-space-sm rounded bg-charcoal-surface px-space-lg py-2.5 font-label-md text-label-md text-text-primary shadow-sm transition-all hover:bg-surface-container-highest"
              >
                <span>{{ l('GitHub Releases', 'Releases GitHub') }}</span>
                <span class="text-amber-spark">↗</span>
              </a>
            </div>
          </div>

          <!-- Inline Telemetry Sparkline Card -->
          <div class="rounded-xl bg-surface-container-low p-space-md shadow-md lg:col-span-4">
            <div class="mb-space-sm flex items-center justify-between">
              <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('RELEASE CADENCE', 'CADENCE DES RELEASES') }}</span>
              <span class="font-code-inline text-code-inline text-amber-spark">{{ l('V1.1 READY', 'V1.1 PRÊTE') }}</span>
            </div>
            <svg class="h-12 w-full overflow-visible text-rust-light" fill="none" viewBox="0 0 240 48" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="sparkGrad" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stop-color="currentColor" stop-opacity="0.35" />
                  <stop offset="100%" stop-color="currentColor" stop-opacity="0" />
                </linearGradient>
              </defs>
              <path d="M0 40 L24 34 L48 38 L72 22 L96 28 L120 14 L144 20 L168 10 L192 16 L216 6 L240 12 L240 48 L0 48 Z" fill="url(#sparkGrad)" />
              <path d="M0 40 L24 34 L48 38 L72 22 L96 28 L120 14 L144 20 L168 10 L192 16 L216 6 L240 12" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" />
              <circle cx="216" cy="6" fill="#F2A65A" r="3" />
            </svg>
            <div class="mt-space-xs flex items-center justify-between font-body-sm text-body-sm text-text-muted">
              <span>{{ l('3 Official SDKs', '3 SDKs officiels') }}</span>
              <span class="text-on-surface">{{ l('8/8 Security Tests', '8/8 tests de sécurité') }}</span>
            </div>
          </div>
        </div>

        <!-- Filter Bar / Tabs -->
        <div class="mt-space-xl flex flex-wrap items-center gap-space-sm pt-space-md">
          <button
            v-for="f in filters"
            :key="f.key"
            type="button"
            class="cursor-pointer rounded px-space-md py-2 font-label-md text-label-md transition-all"
            :class="activeFilter === f.key
              ? 'bg-rust-core text-on-primary-container shadow-sm'
              : 'bg-surface-container text-text-muted hover:bg-charcoal-surface hover:text-text-primary'"
            @click="activeFilter = f.key"
          >
            {{ f.label }}
          </button>
        </div>
      </div>
    </section>

    <!-- Main Timeline Layout -->
    <section class="w-full py-space-2xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="grid grid-cols-1 items-start gap-gutter lg:grid-cols-12">
          <!-- Sticky Left Version Index -->
          <aside class="space-y-space-md lg:sticky lg:top-24 lg:col-span-3">
            <div class="rounded-xl bg-surface-container-low p-space-md shadow-md">
              <div class="mb-space-md font-label-caps text-label-caps uppercase text-text-muted">
                {{ l('RELEASES INDEX', 'INDEX DES VERSIONS') }}
              </div>
              <nav class="space-y-space-xs">
                <a
                  v-for="r in filteredReleases"
                  :key="r.id"
                  :href="`#${r.id}`"
                  class="flex items-center justify-between rounded px-space-sm py-2 font-code-inline text-code-inline transition-colors"
                  :class="r.latest
                    ? 'bg-charcoal-surface text-text-primary'
                    : 'text-text-muted hover:bg-surface-container hover:text-text-primary'"
                >
                  <span>{{ r.version }}</span>
                  <span
                    v-if="r.latest"
                    class="rounded bg-rust-core px-1.5 py-0.5 font-label-caps text-label-caps text-on-primary-container"
                  >{{ l('LATEST', 'DERNIÈRE') }}</span>
                  <span v-else class="font-body-sm text-body-sm">{{ r.shortDate }}</span>
                </a>
              </nav>
            </div>

            <!-- Quick Verify Card -->
            <div class="space-y-space-xs rounded-xl bg-surface-container-low p-space-md shadow-sm">
              <div class="flex items-center gap-space-xs font-label-caps text-label-caps uppercase text-amber-spark">
                <span>✓</span>
                <span>{{ l('CI VERIFIED BUILDS', 'BUILDS VÉRIFIÉS PAR LA CI') }}</span>
              </div>
              <p class="font-body-sm text-body-sm text-text-muted">
                {{ l('Every release passes Rust clippy, offline sqlx checks, Community/Cloud edition frontier tests, and the 8-test multi-tenant intrusion suite.', 'Chaque release passe Rust clippy, les vérifications sqlx hors ligne, les tests de frontière d\'édition Community/Cloud et la suite d\'intrusion multi-tenant en 8 tests.') }}
              </p>
            </div>
          </aside>

          <!-- Right Chronological Release Entries -->
          <div class="space-y-space-xl lg:col-span-9">
            <article
              v-for="r in filteredReleases"
              :id="r.id"
              :key="r.id"
              class="relative scroll-mt-24 overflow-hidden rounded-xl bg-surface-container-low p-space-xl"
              :class="r.latest ? 'shadow-xl' : 'shadow-md'"
            >
              <div
                v-if="r.latest"
                class="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-rust-light via-rust-core to-amber-spark"
              />

              <div class="mb-space-md flex flex-wrap items-center gap-space-sm">
                <span class="rounded bg-code-surface px-space-sm py-1 font-code-inline text-code-inline text-text-primary">{{ r.version }}</span>
                <span class="font-body-sm text-body-sm text-text-muted">•</span>
                <time class="font-body-sm text-body-sm text-text-muted">{{ r.date }}</time>
                <span
                  v-if="r.latest"
                  class="rounded-full bg-rust-core px-space-sm py-0.5 font-label-caps text-label-caps uppercase text-on-primary-container"
                  >{{ l('LATEST', 'DERNIÈRE') }}</span>
                <span class="rounded bg-charcoal-surface px-space-sm py-0.5 font-label-caps text-label-caps uppercase text-amber-spark">{{ r.badge }}</span>
              </div>

              <h2
                class="mb-space-lg text-text-primary"
                :class="r.latest ? 'font-headline-lg text-headline-lg' : 'font-headline-md text-headline-md'"
              >
                {{ r.title }}
              </h2>

              <div class="space-y-space-md" :class="r.command ? 'mb-space-lg' : ''">
                <div
                  v-for="(item, idx) in r.items"
                  :key="idx"
                  class="flex items-start gap-space-md"
                >
                  <span
                    class="mt-0.5 shrink-0 rounded px-space-sm py-0.5 font-label-caps text-label-caps uppercase"
                    :class="badgeClass(item.type)"
                  >{{ item.type }}</span>
                  <p class="font-body-md text-body-md text-on-surface">{{ item.text }}</p>
                </div>
              </div>

              <!-- Optional Upgrade Command -->
              <div
                v-if="r.command"
                class="flex items-center justify-between gap-space-md rounded-lg bg-code-surface p-space-md shadow-inner"
              >
                <div class="flex items-center gap-space-sm overflow-x-auto">
                  <span class="select-none font-code-inline text-code-inline text-rust-light">$</span>
                  <code class="whitespace-nowrap font-code-inline text-code-inline text-text-primary">{{ r.command }}</code>
                </div>
                <button
                  type="button"
                  class="inline-flex shrink-0 cursor-pointer items-center gap-space-xs rounded bg-charcoal-surface px-space-sm py-1 font-label-md text-label-md transition-colors hover:bg-surface-container-highest hover:text-text-primary"
                  :class="copiedCommandId === r.id ? 'text-amber-spark' : 'text-text-muted'"
                  @click="copyCommand(r.id, r.command)"
                >
                  <span>{{ copiedCommandId === r.id ? l('✓ Copied', '✓ Copié') : l('Copy', 'Copier') }}</span>
                </button>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>

    <!-- Bottom Newsletter / Release Dispatch Callout -->
    <section id="newsletter" class="w-full scroll-mt-24 pb-space-3xl">
      <div class="mx-auto max-w-[1200px] px-margin">
        <div class="relative overflow-hidden rounded-xl bg-surface-container p-space-xl shadow-xl">
          <div class="pointer-events-none absolute inset-0 bg-gradient-to-r from-rust-core/10 via-transparent to-amber-spark/10" />
          <div class="relative z-10 grid grid-cols-1 items-center gap-gutter lg:grid-cols-12">
            <div class="space-y-space-sm lg:col-span-7">
              <div class="inline-flex items-center gap-space-xs font-label-caps text-label-caps uppercase text-amber-spark">
                <span>&gt;_</span>
                <span>{{ l('RELEASE DISPATCH', 'DIFFUSION DES RELEASES') }}</span>
              </div>
              <h3 class="font-headline-md text-headline-md text-text-primary">
                {{ l('Stay up to date with Corten releases', 'Restez à jour avec les releases de Corten') }}
              </h3>
              <p class="font-body-md text-body-md text-text-muted">
                {{ l('Get notified when new engine images, official SDKs, and security advisories drop — or subscribe via GitHub\'s Atom feed at', 'Soyez notifié dès la sortie des nouvelles images du moteur, des SDKs officiels et des avis de sécurité — ou abonnez-vous via le flux Atom GitHub à') }}
                <a
                  href="https://github.com/yannick20/corten-backend/releases.atom"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="rounded bg-code-surface px-1.5 py-0.5 font-code-inline text-code-inline text-amber-spark hover:underline"
                >corten-backend/releases.atom</a>.
              </p>
            </div>
            <div class="lg:col-span-5">
              <form class="flex flex-col gap-space-sm sm:flex-row" @submit.prevent="submitNewsletter">
                <input
                  v-model="newsletterEmail"
                  type="email"
                  required
                  placeholder="engineer@company.io"
                  class="min-w-0 flex-1 rounded bg-code-surface px-space-md py-2.5 font-body-md text-body-md text-text-primary shadow-inner placeholder:text-text-muted focus:outline-none"
                >
                <button
                  type="submit"
                  :disabled="newsletterState === 'submitting'"
                  class="cursor-pointer whitespace-nowrap rounded bg-rust-core px-space-lg py-2.5 font-label-md text-label-md font-semibold text-on-primary-container shadow-md transition-all hover:bg-rust-light disabled:opacity-60"
                >
                  {{ newsletterState === 'submitting' ? l('Subscribing…', 'Inscription…') : l('Subscribe', 'S’abonner') }}
                </button>
              </form>
              <p v-if="newsletterState === 'success'" class="mt-space-xs font-body-sm text-body-sm text-amber-spark">
                {{ l('Subscribed. You will receive release digests and security advisories.', 'Inscription confirmée. Vous recevrez les récapitulatifs de releases et les avis de sécurité.') }}
              </p>
              <p v-else-if="newsletterState === 'already'" class="mt-space-xs font-body-sm text-body-sm text-amber-spark">
                {{ l('This email address is already subscribed to Corten releases.', 'Cette adresse e-mail est déjà abonnée aux releases Corten.') }}
              </p>
              <p v-else-if="newsletterState === 'error' && newsletterError" class="mt-space-xs font-body-sm text-body-sm text-error">
                {{ newsletterError }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
