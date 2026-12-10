<script setup lang="ts">
const { l, formatCurrency } = useI18n()

useHead({ title: computed(() => l('Pricing — Corten', 'Tarifs — Corten')) })

const billingYearly = ref(false)

// Plans réels depuis le backend (GET /v1/plans) — les prix affichés
// suivent la table plans (source de vérité ajustable côté admin).
interface LivePlan {
  code: string
  price_monthly_cents: number
}
const livePlans = ref<LivePlan[]>([])

function liveMonthly(code: string, fallback: number): number {
  const lp = livePlans.value.find((p) => p.code === code)
  return lp ? Math.round(lp.price_monthly_cents / 100) : fallback
}

const plans = computed(() => [
  {
    key: 'free',
    label: l('Hobby & Proto', 'Loisir & Proto'),
    labelClass: 'text-text-muted',
    badge: l('Free Forever', 'Gratuit à vie'),
    badgeClass: 'bg-surface-container text-text-muted',
    name: l('Free', 'Gratuit'),
    desc: l('Daily quota resets automatically every midnight UTC.', 'Le quota quotidien se réinitialise automatiquement chaque nuit à minuit UTC.'),
    price: l('$0', '0 XAF'),
    period: l('/ forever', '/ à vie'),
    priceNote: l('No credit card required', 'Aucune carte bancaire requise'),
    priceNoteClass: 'text-amber-spark',
    features: [
      { strong: '100,000', rest: l(' req / day', ' req / jour') },
      { strong: l('1 GB', '1 Go'), rest: l(' fast NVMe storage', ' stockage NVMe rapide') },
      { strong: '500', rest: l(' concurrent sockets', ' sockets simultanés') },
      { strong: '', rest: l('1 Project & 10 Auth providers', '1 projet & 10 fournisseurs Auth') },
      { strong: '', rest: l('Community Discord support', 'Support communautaire Discord') },
    ],
    excluded: [l('Custom apex domains', 'Domaines apex personnalisés')],
    cta: l('Start Free', 'Démarrer gratuitement'),
    ctaClass: 'bg-surface-container hover:bg-surface-bright text-text-primary',
    checkClass: 'text-amber-spark',
    featured: false,
  },
  {
    key: 'pro',
    label: l('Independent Devs', 'Développeurs indépendants'),
    labelClass: 'text-rust-light',
    badge: l('Scalable', 'Évolutif'),
    badgeClass: 'bg-rust-deep/30 text-rust-light',
    name: 'Pro',
    desc: l('For indie hackers and growing customer-facing apps.', 'Pour les développeurs indépendants et les applications en croissance.'),
    monthly: liveMonthly('pro', 25),
    yearly: Math.round(liveMonthly('pro', 25) * 0.8),
    period: l('/ month', '/ mois'),
    priceNote: null as string | null,
    features: [
      { strong: '2,000,000', rest: l(' req / day', ' req / jour') },
      { strong: l('50 GB', '50 Go'), rest: l(' encrypted NVMe', ' NVMe chiffré') },
      { strong: '10,000', rest: l(' concurrent sockets', ' sockets simultanés') },
      { strong: '', rest: l('Custom domain with auto-TLS', 'Domaine personnalisé avec TLS automatique') },
      { strong: '', rest: l('Point-in-time recovery (7-day)', 'Restauration à un instant donné (7 jours)') },
      { strong: '', rest: l('24h support SLA via email', 'SLA de support 24h par e-mail') },
    ],
    excluded: [],
    cta: l('Deploy Pro', 'Déployer Pro'),
    ctaClass: 'bg-surface-bright hover:bg-steel-accent text-text-primary',
    checkClass: 'text-rust-light',
    featured: false,
  },
  {
    key: 'business',
    label: l('Fast-Growing Teams', 'Équipes en forte croissance'),
    labelClass: 'text-amber-spark',
    badge: l('Heavy Load', 'Forte charge'),
    badgeClass: 'bg-rust-core/30 text-amber-spark',
    name: 'Business',
    desc: l('Engineered for high-volume streaming, SaaS, & enterprise traffic.', 'Conçu pour le streaming à fort volume, le SaaS et le trafic entreprise.'),
    monthly: liveMonthly('business', 99),
    yearly: Math.round(liveMonthly('business', 99) * 0.8),
    period: l('/ month', '/ mois'),
    priceNote: null as string | null,
    priceNoteClass: 'text-amber-spark',
    features: [
      { strong: '10,000,000', rest: l(' req / day', ' req / jour') },
      { strong: l('250 GB', '250 Go'), rest: l(' redundant NVMe', ' NVMe redondant') },
      { strong: l('Unlimited', 'Illimité'), rest: l(' concurrent sockets', ' de sockets simultanés') },
      { strong: '', rest: l('Dedicated priority thread queues', 'Files de threads prioritaires dédiées') },
      { strong: '', rest: l('SIMD WebP asset transformations', 'Transformations d’assets WebP SIMD') },
      { strong: l('1-hour', '1 heure'), rest: l(' urgent SLA response', ' de réponse SLA urgente') },
      { strong: '', rest: l('5 Team seats & RBAC privileges', '5 sièges d’équipe & privilèges RBAC') },
      { strong: l('7-day', '7 jours'), rest: l('managed backups + PITR', 'de sauvegardes managées + PITR') },
    ],
    excluded: [],
    cta: l('Get Business', 'Choisir Business'),
    ctaClass: 'bg-rust-core hover:bg-rust-light text-on-primary-container shadow-[0_0_0_1px_#C0512F,0_4px_16px_-2px_rgba(192,81,47,0.4)] hover:shadow-[0_0_0_1px_#F2A65A,0_6px_20px_-2px_rgba(242,166,90,0.5)]',
    checkClass: 'text-amber-spark',
    featured: true,
  },
  {
    key: 'enterprise',
    label: l('Mission Critical', 'Critique'),
    labelClass: 'text-text-muted',
    badge: 'VPC / Bare-metal',
    badgeClass: 'bg-surface-container text-text-primary',
    name: 'Enterprise',
    desc: l('Dedicated Kubernetes nodes, compliance isolation, and custom contracts.', 'Nœuds Kubernetes dédiés, isolation de conformité et contrats sur mesure.'),
    price: l('Custom', 'Sur mesure'),
    period: '',
    priceNote: l('Tailored annual SLA contract', 'Contrat SLA annuel sur mesure'),
    priceNoteClass: 'text-text-muted',
    features: [
      { strong: l('Unlimited', 'Illimité'), rest: l(' requests & bandwidth', ' en requêtes & bande passante') },
      { strong: '', rest: l('Dedicated isolated Rust clusters', 'Clusters Rust dédiés et isolés') },
      { strong: '', rest: 'SOC2 Type II & HIPAA BAA' },
      { strong: '99.99%', rest: l(' financial uptime SLA', ' SLA de disponibilité financier') },
      { strong: '', rest: l('Direct shared Slack channel + phone', 'Canal Slack partagé direct + téléphone') },
      { strong: '', rest: l('Custom data residency zones', 'Zones de résidence des données sur mesure') },
    ],
    excluded: [],
    cta: l('Contact Sales', 'Contacter les ventes'),
    ctaClass: 'bg-surface-container hover:bg-surface-bright text-text-primary',
    checkClass: 'text-amber-spark',
    featured: false,
  },
])

// Modal Enterprise : soumission directe dans contact_inquiries
const entModal = ref(false)
const inquiryTopic = ref<'enterprise' | 'selfhosted'>('enterprise')
const entForm = ref({ full_name: '', work_email: '', company: '', message: '', nda_requested: false })
const entSubmitting = ref(false)
const entTicket = ref<string | null>(null)
const entError = ref<string | null>(null)

function openEntModal(topic: 'enterprise' | 'selfhosted' = 'enterprise') {
  inquiryTopic.value = topic
  entModal.value = true
  entTicket.value = null
  entError.value = null
  entForm.value = { full_name: '', work_email: '', company: '', message: '', nda_requested: false }
}

async function submitEntInquiry() {
  if (!entForm.value.full_name.trim() || !entForm.value.work_email.trim() || !entForm.value.company.trim() || !entForm.value.message.trim()) {
    entError.value = l('Please fill in all required fields.', 'Veuillez remplir tous les champs requis.')
    return
  }
  entSubmitting.value = true
  entError.value = null
  try {
    const apiBase = useRuntimeConfig().public.apiBase ?? 'http://127.0.0.1:8080'
    const res = await fetch(`${apiBase}/contact/inquiry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic: inquiryTopic.value,
        full_name: entForm.value.full_name.trim(),
        work_email: entForm.value.work_email.trim(),
        company: entForm.value.company.trim(),
        message: entForm.value.message.trim(),
        nda_requested: entForm.value.nda_requested,
      }),
    })
    if (!res.ok) {
      entError.value = l(`Server error (HTTP ${res.status}).`, `Erreur serveur (HTTP ${res.status}).`)
      return
    }
    const body = await res.json()
    entTicket.value = body?.data?.ticket_number ?? null
    entForm.value = { full_name: '', work_email: '', company: '', message: '', nda_requested: false }
  } catch {
    entError.value = l('Cannot reach Corten server.', 'Impossible de joindre le serveur Corten.')
  } finally {
    entSubmitting.value = false
  }
}

async function loadLivePlans() {
  try {
    const apiBase = useRuntimeConfig().public.apiBase ?? 'http://127.0.0.1:8080'
    const res = await fetch(`${apiBase}/v1/plans`)
    if (res.ok) livePlans.value = (await res.json())?.data ?? []
  } catch { /* fallback prix par défaut */ }
}

onMounted(loadLivePlans)

function planPrice(p: typeof plans.value[number]) {
  if (p.price) return p.price
  const usd = billingYearly.value && p.yearly ? p.yearly : p.monthly!
  return formatCurrency(usd)
}

function planSub(p: typeof plans.value[number]) {
  if (p.price || p.key === 'free' || p.key === 'enterprise') return null
  return billingYearly.value
    ? l(`Billed annually (${formatCurrency(p.yearly! * 12)}/yr)`, `Facturé annuellement (${formatCurrency(p.yearly! * 12)}/an)`)
    : l('Billed monthly', 'Facturé mensuellement')
}

// Egress estimator (USD in EN, XAF in FR)
const egressGb = ref(500)
const awsCost = computed(() => `${formatCurrency(egressGb.value * 0.09, 2)} ${l('/ mo', '/ mois')}`)
const firebaseCost = computed(() => `${formatCurrency(egressGb.value * 0.12, 2)} ${l('/ mo', '/ mois')}`)
const trafficDisplay = computed(() =>
  egressGb.value >= 1000
    ? `${(egressGb.value / 1000).toFixed(1)} ${l('TB / month', 'To / mois')}`
    : `${egressGb.value} ${l('GB / month', 'Go / mois')}`,
)

// Comparison matrix
const matrixGroups = computed(() => [
  {
    icon: '▦',
    title: l('Core Database & Compute', 'Base de données & Compute'),
    rows: [
      { label: l('Requests Per Day', 'Requêtes par jour'), free: '100,000', pro: '2,000,000', biz: '10,000,000', bizBold: true, ent: l('Unlimited / Contract', 'Illimité / Contrat') },
      { label: l('Daily Quota Behavior', 'Comportement du quota quotidien'), free: l('Midnight UTC Reset', 'Reset minuit UTC'), freeClass: 'text-amber-spark', pro: l('Soft Warning & Scale', 'Alerte douce & mise à l’échelle'), proClass: 'text-text-muted', biz: l('Dedicated Elastic Pool', 'Pool élastique dédié'), bizClass: 'text-amber-spark', ent: l('Air-gapped / Isolated', 'Air-gapped / Isolé'), entClass: 'text-text-muted', mono: true },
      { label: l('Underlying Async Runtime', 'Runtime asynchrone sous-jacent'), free: l('Multi-tenant Shared', 'Multi-tenant partagé'), pro: l('Dedicated Threadpool', 'Pool de threads dédié'), biz: l('Isolated CPU Cores', 'Cœurs CPU isolés'), ent: l('Bare-metal / Custom K8s', 'Bare-metal / K8s sur mesure') },
      { label: l('Active Database Projects', 'Projets de base de données actifs'), free: l('1 Project', '1 projet'), pro: l('3 Projects', '3 projets'), biz: l('10 Projects', '10 projets'), ent: l('Unlimited', 'Illimité') },
    ],
  },
  {
    icon: '≈',
    title: l('Real-Time Streaming & Presence', 'Streaming temps réel & Présence'),
    rows: [
      { label: l('Concurrent WebSockets', 'WebSockets simultanés'), free: '500', pro: '10,000', biz: l('Unlimited', 'Illimité'), bizBold: true, ent: l('Unlimited High-Fanout', 'Illimité haut débit') },
      { label: l('Presence Heartbeat Interval', 'Intervalle de heartbeat présence'), free: '1500ms', freeClass: 'text-text-muted', pro: '500ms', biz: '100ms', bizClass: 'text-amber-spark', ent: l('< 25ms Ultra-fast', '< 25ms Ultra-rapide') },
      { label: l('P99 Broadcast Latency', 'Latence de diffusion P99'), free: '< 85ms', freeClass: 'text-text-muted', pro: '< 35ms', biz: '< 12ms', bizBold: true, ent: l('< 5ms Edge-peered', '< 5ms Edge-peered') },
      { label: l('Message Replay Cache', 'Cache de relecture des messages'), free: l('1 hour', '1 heure'), freeClass: 'text-text-muted', pro: l('7 days', '7 jours'), biz: l('30 days', '30 jours'), ent: l('Configurable (Years)', 'Configurable (années)') },
    ],
  },
  {
    icon: '▤',
    title: l('Storage & Asset Pipeline', 'Stockage & Pipeline d’assets'),
    rows: [
      { label: l('Encrypted NVMe Storage', 'Stockage NVMe chiffré'), free: l('1 GB', '1 Go'), pro: l('50 GB', '50 Go'), biz: l('250 GB', '250 Go'), bizBold: true, ent: l('Petabyte scale', 'Échelle pétaoctet') },
      { label: l('Max Upload Size / File', 'Taille max d’upload / fichier'), free: l('10 MB', '10 Mo'), freeClass: 'text-text-muted', pro: l('250 MB', '250 Mo'), biz: l('5 GB', '5 Go'), ent: l('100 GB+ Multipart', '100 Go+ Multipart') },
      { label: l('SIMD AVX-512 Image Resizing', 'Redimensionnement d’image SIMD AVX-512'), free: '—', pro: '—', biz: '✓', bizClass: 'text-amber-spark', ent: '✓', entClass: 'text-amber-spark' },
      { label: l('Outbound Egress Bandwidth', 'Bande passante sortante (egress)'), free: l('10 GB / mo', '10 Go / mois'), pro: l('250 GB / mo', '250 Go / mois'), biz: l('1 TB / mo Included', '1 To / mois inclus'), bizClass: 'text-amber-spark', bizBold: true, ent: l('Uncapped Bandwidth', 'Bande passante non plafonnée') },
    ],
  },
  {
    icon: '🛡',
    title: l('Security & Compliance', 'Sécurité & Conformité'),
    rows: [
      { label: l('Per-collection AES-256-GCM', 'AES-256-GCM par collection'), free: '✓', pro: '✓', biz: '✓', ent: '✓', allCheck: true },
      { label: 'SOC2 Type II & HIPAA BAA', free: '—', pro: '—', biz: l('Add-on available', 'Option disponible'), bizClass: 'text-text-muted', ent: '✓', entClass: 'text-amber-spark' },
      { label: l('Custom SAML / SSO Integration', 'Intégration SAML / SSO personnalisée'), free: '—', pro: '—', biz: '✓', bizClass: 'text-amber-spark', ent: '✓', entClass: 'text-amber-spark' },
      { label: l('Managed Backups + PITR (point-in-time recovery)', 'Sauvegardes managées + PITR (récupération à un instant T)'), free: '—', pro: '—', biz: l('7-day', '7 jours'), bizClass: 'text-amber-spark', ent: l('30-day', '30 jours'), entClass: 'text-amber-spark' },
    ],
  },
  {
    icon: '◍',
    title: l('Support & Infrastructure', 'Support & Infrastructure'),
    rows: [
      { label: l('Support Channel', 'Canal de support'), free: l('Community Discord', 'Discord communautaire'), freeClass: 'text-text-muted', pro: l('Email (24h SLA)', 'E-mail (SLA 24h)'), biz: l('Urgent Desk (1h SLA)', 'Guichet urgent (SLA 1h)'), bizClass: 'text-amber-spark', ent: l('Shared Slack + 24/7 Phone', 'Slack partagé + téléphone 24/7') },
      { label: l('Financial Uptime Guarantee', 'Garantie financière de disponibilité'), free: l('Best effort', 'Meilleur effort'), freeClass: 'text-text-muted', pro: '99.9%', biz: '99.95%', ent: '99.99%', entClass: 'text-amber-spark', entBold: true },
      { label: l('VPC Peering & Dedicated IP', 'VPC Peering & IP dédiée'), free: '—', pro: '—', biz: l('Available on request', 'Disponible sur demande'), bizClass: 'text-text-muted', ent: '✓', entClass: 'text-amber-spark' },
    ],
  },
])

// FAQ
const faqs = computed(() => [
  {
    q: l('What happens when I exceed the daily free quota?', 'Que se passe-t-il si je dépasse le quota gratuit quotidien ?'),
    a: l(
      'Active connections and query reads are <strong>never cut off</strong>. Corten will gracefully queue new writes in an in-memory buffer until your daily allowance resets at 00:00:00 UTC. If your app frequently exhausts quotas, you can upgrade to Pro with one click without altering a single line of client code or connection strings.',
      'Les connexions actives et les lectures ne sont <strong>jamais coupées</strong>. Corten met proprement les nouvelles écritures en file d’attente en mémoire jusqu’à la réinitialisation quotidienne à 00:00:00 UTC. Si votre application atteint souvent les quotas, vous pouvez passer à Pro en un clic sans modifier une seule ligne de code client ni vos chaînes de connexion.',
    ),
  },
  {
    q: l('Can I export my data at any time without vendor lock-in?', 'Puis-je exporter mes données à tout moment sans verrouillage fournisseur ?'),
    a: l(
      'Yes. With the Corten CLI (<code class="text-amber-spark font-code-inline bg-code-surface px-1.5 py-0.5 rounded">corten snapshot export</code>), you can produce zero-downtime, byte-exact binary snapshots or standard JSON dumps. You can take this data file and load it directly into your own self-hosted Corten Docker container.',
      'Oui. Avec le CLI Corten (<code class="text-amber-spark font-code-inline bg-code-surface px-1.5 py-0.5 rounded">corten snapshot export</code>), vous pouvez générer sans interruption des snapshots binaires exacts à l’octet ou des exports JSON standard. Vous pouvez charger ce fichier directement dans votre propre conteneur Docker Corten auto-hébergé.',
    ),
  },
  {
    q: l('How does Corten achieve 10x lower memory usage than Firebase or Supabase?', 'Comment Corten obtient-il une empreinte mémoire 10x inférieure à Firebase ou Supabase ?'),
    a: l(
      "Corten's daemon is written from the ground up in 100% asynchronous Rust, bypassing JVM overhead or Node.js V8 garbage collection spikes. Memory footprint is strictly bounded through zero-copy deserialization and flat storage primitives.",
      'Le démon Corten est écrit de zéro en Rust 100 % asynchrone, sans surcharge JVM ni pics de garbage collection Node.js/V8. L’empreinte mémoire est strictement bornée grâce à la désérialisation zero-copy et à des primitives de stockage plates.',
    ),
  },
  {
    q: l('Can I migrate from Firebase easily?', 'Puis-je migrer facilement depuis Firebase ?'),
    a: l(
      'The <code class="text-amber-spark font-code-inline bg-code-surface px-1.5 py-0.5 rounded">@corten/sdk</code> client library features an intentional mirror of Firestore\'s document and collection querying API. We also provide an open-source migration tool that streams documents, indexes, and Auth credentials from your Google Cloud project directly into Corten.',
      'La bibliothèque cliente <code class="text-amber-spark font-code-inline bg-code-surface px-1.5 py-0.5 rounded">@corten/sdk</code> reprend volontairement l’API de requêtage de documents et collections de Firestore. Nous fournissons également un outil de migration open-source qui transfère documents, index et identifiants Auth depuis votre projet Google Cloud vers Corten.',
    ),
  },
  {
    q: l('Do you charge for egress bandwidth surprises?', 'Facturez-vous des surprises sur la bande passante sortante (egress) ?'),
    a: l(
      'Never. Bandwidth is pre-bundled in generous volumes across all tiers (10GB for Free, 250GB for Pro, 1TB for Business). In the rare event you exceed this pool due to viral traffic spikes, your throughput is softly throttled rather than hitting your credit card with arbitrary four-figure overage fees.',
      'Jamais. La bande passante est incluse en volumes généreux sur tous les plans (10 Go en Gratuit, 250 Go en Pro, 1 To en Business). Dans le cas rare d’un dépassement dû à un pic viral, le débit est limité en douceur plutôt que de vous facturer des frais de dépassement imprévus.',
    ),
  },
  {
    q: l('Can we switch between Corten Cloud and Self-Hosted at any time?', 'Pouvons-nous basculer entre Corten Cloud et Self-Hosted à tout moment ?'),
    a: l(
      'Yes. The Corten engine that runs our cloud is the exact same compiled Rust binary distributed in our official Docker image. You can switch between Corten Cloud, on-premises bare metal, and AWS GovCloud by changing only your environment URL endpoint.',
      'Oui. Le moteur Corten qui fait tourner notre cloud est exactement le même binaire Rust compilé distribué dans notre image Docker officielle. Vous pouvez basculer entre Corten Cloud, bare-metal sur site et AWS GovCloud en changeant uniquement l’URL d’endpoint.',
    ),
  },
])

const openFaq = ref(1)

function toggleFaq(i: number) {
  openFaq.value = openFaq.value === i ? -1 : i
}

// Docker snippet copy
const snippetCopied = ref(false)
const dockerSnippet = `docker run -d \\
  -p 8080:8080 \\
  -v corten_data:/var/lib/corten \\
  --name corten-core \\
  corten/engine:latest`

async function copySnippet() {
  await navigator.clipboard.writeText(dockerSnippet)
  snippetCopied.value = true
  setTimeout(() => (snippetCopied.value = false), 2000)
}
</script>

<template>
  <div class="relative flex w-full flex-col overflow-hidden text-on-surface">
    <!-- Background pattern -->
    <div class="pointer-events-none absolute inset-0 opacity-25">
      <svg class="h-full w-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="industrial-grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" opacity="0.35" stroke="#4A4A52" stroke-width="0.75" />
            <circle cx="48" cy="0" r="1" fill="#F2A65A" opacity="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#industrial-grid)" />
      </svg>
    </div>
    <div class="pointer-events-none absolute -top-40 left-1/2 h-[340px] w-[720px] -translate-x-1/2 rounded-full bg-gradient-to-b from-rust-core/20 via-rust-deep/10 to-transparent blur-[120px]" />

    <!-- 1. HERO -->
    <div class="relative mx-auto flex w-full max-w-[1200px] flex-col items-center px-margin pb-space-xl pt-space-2xl text-center">
      <div class="inline-flex items-center gap-space-xs rounded bg-charcoal-surface px-3 py-1 shadow-md">
        <span class="h-1.5 w-1.5 animate-ping rounded-full bg-amber-spark" />
        <span class="font-label-caps text-label-caps uppercase tracking-wider text-amber-spark">{{ l('Predictable & Fair Developer Pricing', 'Tarification développeur prévisible et juste') }}</span>
      </div>

      <h1 class="mt-space-md max-w-3xl font-display text-display tracking-tight text-text-primary">
        {{ l('Simple pricing,', 'Des tarifs simples,') }} <br class="hidden sm:inline">
        <span class="bg-gradient-to-r from-rust-light via-amber-spark to-rust-core bg-clip-text text-transparent">{{ l('forged for builders.', 'forgés pour les bâtisseurs.') }}</span>
      </h1>

      <p class="mt-space-md max-w-2xl font-body-lg text-body-lg leading-relaxed text-text-muted">
        {{ l('Zero hidden egress spikes. Unlimited scale on bare-metal Rust infrastructure. The free tier automatically resets every single midnight UTC.', 'Zéro pic d’egress caché. Montée en charge illimitée sur infrastructure Rust bare-metal. L’offre gratuite se réinitialise automatiquement chaque nuit à minuit UTC.') }}
      </p>

      <!-- Billing toggle -->
      <div class="mt-space-xl inline-flex items-center rounded-xl bg-surface-container-lowest p-1 shadow-lg">
        <button
          class="cursor-pointer rounded px-space-md py-2 font-label-md text-label-md transition-all"
          :class="!billingYearly ? 'bg-primary-container text-on-primary-container shadow-sm' : 'text-text-muted hover:text-text-primary'"
          @click="billingYearly = false"
        >{{ l('Monthly billing', 'Facturation mensuelle') }}</button>
        <button
          class="flex cursor-pointer items-center gap-space-xs rounded px-space-md py-2 font-label-md text-label-md transition-all"
          :class="billingYearly ? 'bg-primary-container text-on-primary-container shadow-sm' : 'text-text-muted hover:text-text-primary'"
          @click="billingYearly = true"
        >
          <span>{{ l('Yearly billing', 'Facturation annuelle') }}</span>
          <span class="rounded bg-rust-deep/60 px-1.5 py-0.5 font-label-caps text-[10px] uppercase tracking-wide text-amber-spark shadow-sm">
            {{ l('-20% discount (2 mo free)', '-20 % (2 mois offerts)') }}
          </span>
        </button>
      </div>

      <!-- Guarantees ribbon -->
      <div class="mt-space-lg flex flex-wrap items-center justify-center gap-space-lg font-body-sm text-body-sm text-text-muted">
        <div class="flex items-center gap-space-xs">
          <span class="text-amber-spark">✓</span>
          <span>{{ l('Zero egress bandwidth penalties', 'Zéro pénalité de bande passante sortante') }}</span>
        </div>
        <div class="flex items-center gap-space-xs">
          <span class="text-amber-spark">⚡</span>
          <span>{{ l('Native async runtime', 'Runtime asynchrone natif') }}</span>
        </div>
        <div class="flex items-center gap-space-xs">
          <span class="text-amber-spark">🔓</span>
          <span>{{ l('100% portable schema (open source engine)', 'Schéma 100 % portable (moteur open source)') }}</span>
        </div>
      </div>
    </div>

    <!-- 2. FOUR CLOUD PLANS -->
    <div class="relative mx-auto w-full max-w-[1200px] px-margin py-space-xl">
      <div class="grid grid-cols-1 items-stretch gap-gutter md:grid-cols-2 xl:grid-cols-4">
        <div
          v-for="p in plans"
          :key="p.key"
          class="relative flex flex-col justify-between overflow-hidden rounded-xl bg-charcoal-surface p-space-lg shadow-xl transition-all duration-300 hover:-translate-y-1"
          :class="p.featured ? 'shadow-2xl ring-2 ring-rust-core' : ''"
        >
          <!-- Top badge ribbon (Business) -->
          <div v-if="p.featured" class="absolute left-0 right-0 top-0 bg-gradient-to-r from-rust-core via-rust-light to-rust-core py-1 text-center shadow-md">
            <span class="font-label-caps text-[10px] font-bold uppercase tracking-widest text-on-primary-container">{{ l('Most Popular — Recommended', 'Le plus populaire — Recommandé') }}</span>
          </div>

          <div :class="p.featured ? 'pt-3' : ''">
            <div class="flex items-center justify-between">
              <span class="font-label-caps text-label-caps uppercase tracking-wider" :class="p.labelClass">{{ p.label }}</span>
              <span class="rounded px-2 py-0.5 font-code-inline text-[11px]" :class="p.badgeClass">{{ p.badge }}</span>
            </div>
            <h3 class="mt-space-sm font-headline-md text-headline-md text-text-primary">{{ p.name }}</h3>
            <p class="mt-space-xs min-h-[36px] font-body-sm text-body-sm text-text-muted">{{ p.desc }}</p>

            <div class="mt-space-lg pb-space-md">
              <div class="flex flex-wrap items-baseline gap-1.5">
                <span class="font-headline-lg text-[28px] font-extrabold leading-tight tracking-tight text-text-primary">{{ planPrice(p) }}</span>
                <span v-if="p.period" class="font-body-md text-body-md text-text-muted">{{ p.period }}</span>
              </div>
              <p v-if="planSub(p) ?? p.priceNote" class="mt-1 font-body-sm text-[11px]" :class="planSub(p) ? 'text-amber-spark' : p.priceNoteClass">
                {{ planSub(p) ?? p.priceNote }}
              </p>
            </div>

            <div class="mt-space-md space-y-space-sm font-body-sm text-body-sm">
              <div v-for="(f, i) in p.features" :key="i" class="flex items-start gap-space-xs">
                <span class="shrink-0 text-amber-spark" :class="p.checkClass">✓</span>
                <span class="text-on-surface"><strong v-if="f.strong">{{ f.strong }}</strong>{{ f.rest }}</span>
              </div>
              <div v-for="e in p.excluded" :key="e" class="flex items-start gap-space-xs opacity-50">
                <span class="shrink-0 text-text-muted">—</span>
                <span class="text-text-muted">{{ e }}</span>
              </div>
            </div>
          </div>

          <div class="mt-space-xl">
            <NuxtLink
              v-if="p.ctaHref"
              :to="p.ctaHref"
              class="inline-flex w-full items-center justify-center rounded px-space-md py-2.5 font-label-md text-label-md font-semibold transition-all"
              :class="p.ctaClass"
            >{{ p.cta }}</NuxtLink>
            <button
              v-else
              type="button"
              class="inline-flex w-full cursor-pointer items-center justify-center rounded px-space-md py-2.5 font-label-md text-label-md font-semibold transition-all"
              :class="p.ctaClass"
              @click="openEntModal('enterprise')"
            >{{ p.cta }}</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Modal Enterprise : demande enregistrée dans contact_inquiries -->
    <Teleport to="body">
      <div
        v-if="entModal"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        @click.self="entModal = false"
      >
        <div class="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-2xl">
          <template v-if="entTicket">
            <div class="flex flex-col items-center gap-2 py-space-lg text-center">
              <span class="font-code-inline text-[28px] text-emerald-400">✓</span>
              <h3 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Inquiry recorded', 'Demande enregistrée') }}</h3>
              <p class="max-w-sm font-body-md text-body-md text-text-muted">
                {{ l('Your Enterprise request has been recorded — our team will get back to you shortly.', 'Votre demande Enterprise a été enregistrée — notre équipe vous répondra rapidement.') }}
              </p>
              <code class="rounded border border-steel-accent bg-code-surface px-2.5 py-1 font-code-inline text-[13px] text-amber-spark">{{ entTicket }}</code>
              <button
                type="button"
                class="mt-2 cursor-pointer rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container hover:bg-rust-light"
                @click="entModal = false"
              >
                {{ l('Close', 'Fermer') }}
              </button>
            </div>
          </template>
          <template v-else>
            <div class="mb-4 flex items-center justify-between">
              <div>
                <span class="font-label-caps text-[10px] uppercase text-amber-spark">POST /contact/inquiry</span>
                <h3 class="font-headline-sm text-headline-sm text-text-primary">
                  {{ inquiryTopic === 'selfhosted'
                    ? l('Self-Hosted Enterprise — contact our team', 'Self-Hosted Enterprise — contacter notre équipe')
                    : l('Enterprise — contact our team', 'Enterprise — contacter notre équipe') }}
                </h3>
              </div>
              <button type="button" class="cursor-pointer text-text-muted hover:text-text-primary" @click="entModal = false">✕</button>
            </div>

            <div class="flex flex-col gap-2.5">
              <label class="flex flex-col gap-1">
                <span class="font-label-sm text-label-sm text-text-muted">{{ l('Full name', 'Nom complet') }} *</span>
                <input v-model="entForm.full_name" type="text" class="rounded border border-steel-accent bg-charcoal-base px-2.5 py-1.5 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
              </label>
              <label class="flex flex-col gap-1">
                <span class="font-label-sm text-label-sm text-text-muted">{{ l('Work email', 'Email professionnel') }} *</span>
                <input v-model="entForm.work_email" type="email" class="rounded border border-steel-accent bg-charcoal-base px-2.5 py-1.5 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
              </label>
              <label class="flex flex-col gap-1">
                <span class="font-label-sm text-label-sm text-text-muted">{{ l('Company', 'Société') }} *</span>
                <input v-model="entForm.company" type="text" class="rounded border border-steel-accent bg-charcoal-base px-2.5 py-1.5 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
              </label>
              <label class="flex flex-col gap-1">
                <span class="font-label-sm text-label-sm text-text-muted">{{ l('Message', 'Message') }} *</span>
                <textarea v-model="entForm.message" rows="3" class="rounded border border-steel-accent bg-charcoal-base px-2.5 py-1.5 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none" />
              </label>
              <label class="flex items-center gap-2 font-body-sm text-body-sm text-text-muted">
                <input v-model="entForm.nda_requested" type="checkbox" class="accent-rust-core">
                {{ l('I request an NDA', 'Je demande un NDA') }}
              </label>
            </div>

            <div v-if="entError" class="mt-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">{{ entError }}</div>

            <div class="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                class="cursor-pointer rounded-lg border border-steel-accent bg-charcoal-base px-3.5 py-2 font-label-md text-label-md text-text-muted transition-colors hover:text-text-primary"
                @click="entModal = false"
              >
                {{ l('Cancel', 'Annuler') }}
              </button>
              <button
                type="button"
                :disabled="entSubmitting || !entForm.full_name.trim() || !entForm.work_email.trim() || !entForm.company.trim() || !entForm.message.trim()"
                class="cursor-pointer rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light disabled:cursor-not-allowed disabled:opacity-50"
                @click="submitEntInquiry"
              >
                {{ entSubmitting ? '…' : l('Submit inquiry', 'Envoyer la demande') }}
              </button>
            </div>
          </template>
        </div>
      </div>
    </Teleport>

    <!-- 3. SELF-HOSTED SHOWCASE -->
    <div class="relative mx-auto w-full max-w-[1200px] px-margin py-space-2xl">
      <div class="mb-space-lg">
        <div class="mb-space-xs flex items-center gap-space-sm">
          <span class="font-code-inline text-amber-spark">▣</span>
          <span class="font-label-caps text-label-caps uppercase tracking-wider text-amber-spark">{{ l('Zero Cloud Lock-in', 'Zéro verrouillage cloud') }}</span>
        </div>
        <h2 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Self-Hosted Infrastructure', 'Infrastructure auto-hébergée') }}</h2>
        <p class="mt-1 max-w-2xl font-body-md text-body-md text-text-muted">{{ l('Run Corten on your own physical servers, edge nodes, or air-gapped private cloud clusters with 100% feature fidelity.', 'Exécutez Corten sur vos propres serveurs physiques, nœuds edge ou clusters cloud privés air-gapped avec 100 % de parité fonctionnelle.') }}</p>
      </div>

      <div class="grid grid-cols-1 gap-gutter lg:grid-cols-2">
        <!-- Community -->
        <div class="relative flex flex-col justify-between overflow-hidden rounded-xl bg-charcoal-surface p-space-xl shadow-xl">
          <div class="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-rust-core/10 blur-3xl" />
          <div>
            <div class="mb-space-sm flex items-center justify-between">
              <span class="rounded bg-code-surface px-2.5 py-1 font-label-caps text-[11px] uppercase tracking-wider text-amber-spark">{{ l('Apache 2.0 / MIT Dual License', 'Double licence Apache 2.0 / MIT') }}</span>
              <span class="flex items-center gap-1 font-body-sm text-[12px] text-text-muted">
                <span class="h-2 w-2 rounded-full bg-amber-spark" /> {{ l('64MB RAM Idle', '64 Mo RAM au repos') }}
              </span>
            </div>
            <h3 class="font-headline-md text-headline-md text-text-primary">{{ l('Community Edition', 'Édition Community') }}</h3>
            <p class="mt-space-xs font-body-sm text-body-sm text-text-muted">
              {{ l('100% Free forever. Maintain complete data sovereignty. Contains zero telemetry, zero usage reporting, and runs on anything from a Raspberry Pi 4 to a 128-core bare metal server.', '100 % gratuit à vie. Conservez une souveraineté totale sur vos données. Zéro télémétrie, zéro remontée d’usage, et tourne aussi bien sur un Raspberry Pi 4 que sur un serveur bare-metal 128 cœurs.') }}
            </p>

            <div class="mt-space-lg rounded-xl bg-code-surface p-space-md shadow-inner">
              <div class="mb-2 flex items-center justify-between pb-2">
                <div class="flex items-center gap-1.5">
                  <span class="h-2.5 w-2.5 rounded-full bg-steel-accent" />
                  <span class="h-2.5 w-2.5 rounded-full bg-steel-accent" />
                  <span class="h-2.5 w-2.5 rounded-full bg-steel-accent" />
                  <span class="ml-2 font-code-inline text-[11px] text-text-muted">bash — quickstart</span>
                </div>
                <button class="flex cursor-pointer items-center gap-1 font-label-caps text-[11px] transition-colors hover:text-amber-spark" :class="snippetCopied ? 'text-amber-spark' : 'text-text-muted'" @click="copySnippet">
                  <span>{{ snippetCopied ? l('COPIED!', 'COPIÉ !') : l('COPY', 'COPIER') }}</span>
                </button>
              </div>
              <pre class="select-all overflow-x-auto whitespace-pre font-code-inline text-code-inline leading-relaxed text-text-primary"><code><span class="text-rust-light"># Spin up Corten single-node engine</span>
docker run -d \
  -p <span class="text-amber-spark">8080</span>:8080 \
  -v corten_data:/var/lib/corten \
  --name corten-core \
  corten/engine:latest</code></pre>
            </div>

            <ul class="mt-space-lg space-y-space-xs font-body-sm text-body-sm text-on-surface">
              <li class="flex items-center gap-space-xs"><span class="text-amber-spark">✓</span><span>{{ l('Single static binary < 28MB with embedded RocksDB engine', 'Binaire statique unique < 28 Mo avec moteur RocksDB embarqué') }}</span></li>
              <li class="flex items-center gap-space-xs"><span class="text-amber-spark">✓</span><span>{{ l('Built-in JWT auth & Argon2id password hashing', 'Authentification JWT intégrée & hachage Argon2id') }}</span></li>
              <li class="flex items-center gap-space-xs"><span class="text-amber-spark">✓</span><span>{{ l('Full WebSocket live streaming channels', 'Canaux de streaming temps réel WebSocket complets') }}</span></li>
            </ul>
          </div>
          <div class="mt-space-xl pt-space-md">
            <a href="https://github.com/yannick20/corten-dev" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-space-xs font-label-md text-label-md font-semibold text-amber-spark transition-colors hover:text-rust-light">
              <span>{{ l('Explore GitHub Repository & Helm Charts', 'Explorer le dépôt GitHub & les charts Helm') }}</span>
              <span>→</span>
            </a>
          </div>
        </div>

        <!-- Self-Hosted Enterprise -->
        <div class="relative flex flex-col justify-between overflow-hidden rounded-xl bg-charcoal-surface p-space-xl shadow-xl ring-1 ring-steel-accent">
          <div>
            <div class="mb-space-sm flex items-center justify-between">
              <span class="rounded bg-surface-container px-2.5 py-1 font-label-caps text-[11px] uppercase tracking-wider text-amber-spark">{{ l('Air-Gapped & High-Availability', 'Air-Gapped & Haute disponibilité') }}</span>
              <span class="rounded bg-surface-container-high px-2 py-0.5 font-code-inline text-[11px] text-text-muted">{{ l('Commercial', 'Commercial') }}</span>
            </div>
            <h3 class="font-headline-md text-headline-md text-text-primary">{{ l('Self-Hosted Enterprise', 'Self-Hosted Enterprise') }}</h3>
            <p class="mt-space-xs font-body-sm text-body-sm text-text-muted">
              {{ l('Built for defense, banking, and global platforms requiring air-gapped sovereign execution, active-active Raft consensus clustering, and regulatory compliance.', 'Conçu pour la défense, la banque et les plateformes mondiales exigeant une exécution souveraine air-gapped, un clustering Raft actif-actif et une conformité réglementaire.') }}
            </p>

            <div class="mt-space-lg grid grid-cols-2 gap-space-md">
              <div class="rounded bg-surface-container p-space-md shadow-sm">
                <div class="flex items-center gap-space-xs font-headline-sm text-headline-sm font-semibold text-rust-light">
                  <span class="font-code-inline text-[20px]">◍</span>
                  <span>{{ l('Raft Engine', 'Moteur Raft') }}</span>
                </div>
                <p class="mt-1 font-body-sm text-[12px] text-text-muted">{{ l('Multi-region active-active clustering with automatic failover.', 'Clustering actif-actif multi-régions avec bascule automatique.') }}</p>
              </div>
              <div class="rounded bg-surface-container p-space-md shadow-sm">
                <div class="flex items-center gap-space-xs font-headline-sm text-headline-sm font-semibold text-rust-light">
                  <span class="font-code-inline text-[20px]">🛡</span>
                  <span>Air-Gapped</span>
                </div>
                <p class="mt-1 font-body-sm text-[12px] text-text-muted">{{ l('100% offline license key validation without phone-home.', 'Validation de licence 100 % hors ligne sans appel sortant.') }}</p>
              </div>
              <div class="rounded bg-surface-container p-space-md shadow-sm">
                <div class="flex items-center gap-space-xs font-headline-sm text-headline-sm font-semibold text-rust-light">
                  <span class="font-code-inline text-[20px]">≣</span>
                  <span>{{ l('Audit Logs', 'Journaux d’audit') }}</span>
                </div>
                <p class="mt-1 font-body-sm text-[12px] text-text-muted">{{ l('Immutable cryptographic SIEM audit export (Splunk/Datadog).', 'Export d’audit SIEM cryptographique immuable (Splunk/Datadog).') }}</p>
              </div>
              <div class="rounded bg-surface-container p-space-md shadow-sm">
                <div class="flex items-center gap-space-xs font-headline-sm text-headline-sm font-semibold text-rust-light">
                  <span class="font-code-inline text-[20px]">☎</span>
                  <span>{{ l('24/7 Phone SLA', 'SLA téléphone 24/7') }}</span>
                </div>
                <p class="mt-1 font-body-sm text-[12px] text-text-muted">{{ l('Direct tier-3 systems engineer hotline & emergency patches.', 'Ligne directe ingénieur systèmes niveau 3 & correctifs d’urgence.') }}</p>
              </div>
            </div>

            <ul class="mt-space-lg space-y-space-xs font-body-sm text-body-sm text-on-surface">
              <li class="flex items-center gap-space-xs"><span class="text-rust-light">✓</span><span>{{ l('Commercial indemnification & custom licensing terms', 'Indemnisation commerciale & conditions de licence sur mesure') }}</span></li>
              <li class="flex items-center gap-space-xs"><span class="text-rust-light">✓</span><span>{{ l('FIPS 140-2 certified cryptographic module support', 'Prise en charge de modules cryptographiques certifiés FIPS 140-2') }}</span></li>
            </ul>
          </div>
          <div class="mt-space-xl pt-space-md">
            <button
              type="button"
              class="inline-flex w-full cursor-pointer items-center justify-center rounded bg-rust-core px-space-md py-2.5 font-label-md text-label-md font-semibold text-on-primary-container shadow-md transition-all hover:bg-rust-light"
              @click="openEntModal('selfhosted')"
            >
              {{ l('Inquire About Enterprise License', 'Demander une licence Enterprise') }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 4. EGRESS COST ESTIMATOR -->
    <div class="relative mx-auto w-full max-w-[1200px] px-margin py-space-xl">
      <div class="relative overflow-hidden rounded-xl bg-charcoal-surface p-space-xl shadow-xl">
        <div class="flex flex-col justify-between gap-space-lg pb-space-lg lg:flex-row lg:items-center">
          <div>
            <div class="mb-2 inline-flex items-center gap-space-xs rounded bg-rust-deep/40 px-2.5 py-0.5 font-label-caps text-label-caps uppercase text-amber-spark">
              {{ l('Transparent Math', 'Calcul transparent') }}
            </div>
            <h3 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Egress Cost Comparison', 'Comparaison des coûts d’egress') }}</h3>
            <p class="mt-1 max-w-xl font-body-md text-body-md text-text-muted">
              {{ l('Hyperscalers charge $0.09 - $0.15 per gigabyte of outbound egress. Corten bundles generous bandwidth with zero surprise overage penalties.', 'Les hyperscalers facturent 54 à 90 XAF par gigaoctet de trafic sortant. Corten inclut une bande passante généreuse sans frais de dépassement imprévus.') }}
            </p>
          </div>
          <div class="flex items-center gap-space-md rounded bg-code-surface p-space-md shadow-inner">
            <div class="text-right">
              <span class="font-label-caps text-label-caps uppercase text-text-muted">{{ l('Calculated Outbound Traffic', 'Trafic sortant calculé') }}</span>
              <div class="font-headline-md text-headline-md text-amber-spark">{{ trafficDisplay }}</div>
            </div>
            <div class="flex h-10 w-10 items-center justify-center rounded bg-charcoal-surface font-code-inline text-amber-spark">◔</div>
          </div>
        </div>

        <div class="mt-space-md">
          <input
            v-model.number="egressGb"
            type="range"
            min="50"
            max="5000"
            step="50"
            class="h-2 w-full cursor-pointer appearance-none rounded-lg bg-surface-container accent-rust-core"
          >
          <div class="mt-2 flex justify-between font-code-inline text-[11px] text-text-muted">
            <span>{{ l('50 GB', '50 Go') }}</span>
            <span>{{ l('1,000 GB (1 TB)', '1 000 Go (1 To)') }}</span>
            <span>{{ l('2,500 GB', '2 500 Go') }}</span>
            <span>{{ l('5,000 GB (5 TB)', '5 000 Go (5 To)') }}</span>
          </div>
        </div>

        <div class="mt-space-xl grid grid-cols-1 gap-space-md md:grid-cols-3">
          <div class="rounded bg-code-surface p-space-md shadow-sm">
            <div class="flex items-center justify-between">
              <span class="font-label-caps text-label-caps uppercase text-text-muted">AWS S3 / CloudFront</span>
              <span class="font-code-inline text-[12px] font-semibold text-error">{{ l('~$0.09/GB', '~54 XAF/Go') }}</span>
            </div>
            <div class="mt-space-sm font-headline-md text-headline-md text-text-primary">{{ awsCost }}</div>
            <p class="mt-1 font-body-sm text-[12px] text-text-muted">{{ l('Egress alone, excluding database compute operations.', 'Trafic sortant seul, hors opérations compute de base de données.') }}</p>
          </div>
          <div class="rounded bg-code-surface p-space-md shadow-sm">
            <div class="flex items-center justify-between">
              <span class="font-label-caps text-label-caps uppercase text-text-muted">Firebase Firestore / RTDB</span>
              <span class="font-code-inline text-[12px] font-semibold text-error">{{ l('~$0.12/GB', '~72 XAF/Go') }}</span>
            </div>
            <div class="mt-space-sm font-headline-md text-headline-md text-text-primary">{{ firebaseCost }}</div>
            <p class="mt-1 font-body-sm text-[12px] text-text-muted">{{ l('Plus per-document read/write charge cascades.', 'Plus les frais en cascade par lecture/écriture de document.') }}</p>
          </div>
          <div class="rounded bg-rust-deep/20 p-space-md shadow-md ring-1 ring-rust-core">
            <div class="flex items-center justify-between">
              <span class="font-label-caps text-label-caps font-bold uppercase text-amber-spark">Corten Cloud</span>
              <span class="rounded bg-rust-core px-1.5 py-0.5 font-code-inline text-[11px] font-bold text-on-primary-container">{{ l('INCLUDED', 'INCLUS') }}</span>
            </div>
            <div class="mt-space-sm font-headline-md text-headline-md text-amber-spark">{{ l('$0.00 Overage', '0 XAF de dépassement') }}</div>
            <p class="mt-1 font-body-sm text-[12px] font-medium text-text-primary">{{ l('Bundled into Pro & Business quotas with no cliffs.', 'Inclus dans les quotas Pro & Business sans mauvaise surprise.') }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- 5. COMPARISON MATRIX -->
    <div class="relative mx-auto w-full max-w-[1200px] px-margin py-space-2xl">
      <div class="mb-space-lg">
        <span class="font-label-caps text-label-caps uppercase tracking-wider text-amber-spark">{{ l('Surgical Precision', 'Précision chirurgicale') }}</span>
        <h2 class="mt-space-xs font-headline-lg text-headline-lg text-text-primary">{{ l('Comprehensive Specification Matrix', 'Matrice complète des spécifications') }}</h2>
        <p class="mt-1 font-body-md text-body-md text-text-muted">{{ l('Deep breakdown of low-level parameters across all cloud subscription tiers.', 'Détail précis des paramètres techniques sur tous les plans cloud.') }}</p>
      </div>

      <div class="overflow-x-auto rounded-xl bg-charcoal-surface shadow-2xl">
        <table class="w-full min-w-[760px] border-collapse text-left">
          <thead>
            <tr class="bg-surface-container-lowest font-label-caps text-label-caps uppercase tracking-wider text-text-muted">
              <th class="w-1/3 px-space-lg py-space-md">{{ l('Feature Capabilities', 'Fonctionnalités') }}</th>
              <th class="px-space-md py-space-md text-center">{{ l('Free', 'Gratuit') }}</th>
              <th class="px-space-md py-space-md text-center">Pro</th>
              <th class="bg-rust-deep/10 px-space-md py-space-md text-center text-amber-spark">Business</th>
              <th class="px-space-md py-space-md text-center">Enterprise</th>
            </tr>
          </thead>
          <tbody class="font-body-sm text-body-sm">
            <template v-for="group in matrixGroups" :key="group.title">
              <tr class="bg-surface-container/60 font-label-caps text-[11px] uppercase tracking-wider text-text-muted">
                <td class="px-space-lg py-2" colspan="5">
                  <span class="flex items-center gap-space-xs text-amber-spark">
                    <span class="font-code-inline text-[16px]">{{ group.icon }}</span>
                    <span>{{ group.title }}</span>
                  </span>
                </td>
              </tr>
              <tr v-for="row in group.rows" :key="row.label" class="transition-colors hover:bg-rust-core/5">
                <td class="px-space-lg py-3 font-medium text-text-primary">{{ row.label }}</td>
                <td class="px-space-md py-3 text-center" :class="row.freeClass || 'text-on-surface'">{{ row.free }}</td>
                <td class="px-space-md py-3 text-center" :class="row.proClass || 'text-on-surface'">{{ row.pro }}</td>
                <td class="bg-rust-deep/5 px-space-md py-3 text-center" :class="[row.bizClass, row.bizBold ? 'font-bold' : '']">{{ row.biz }}</td>
                <td class="px-space-md py-3 text-center" :class="[row.entClass || 'text-on-surface', row.entBold ? 'font-bold' : '']">{{ row.ent }}</td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 6. FAQ -->
    <div class="relative mx-auto w-full max-w-[1000px] px-margin py-space-2xl">
      <div class="mb-space-xl text-center">
        <span class="font-label-caps text-label-caps uppercase tracking-wider text-amber-spark">{{ l('Unambiguous Answers', 'Réponses sans ambiguïté') }}</span>
        <h2 class="mt-space-xs font-headline-lg text-headline-lg text-text-primary">{{ l('Frequently Asked Technical Questions', 'Questions techniques fréquentes') }}</h2>
        <p class="mt-1 font-body-md text-body-md text-text-muted">{{ l('Everything you need to know about quotas, migrations, architecture, and billing.', 'Tout ce que vous devez savoir sur les quotas, les migrations, l’architecture et la facturation.') }}</p>
      </div>

      <div class="space-y-space-sm">
        <div
          v-for="(f, i) in faqs"
          :key="i"
          class="overflow-hidden rounded-xl bg-charcoal-surface shadow-md transition-all"
        >
          <button
            class="flex w-full cursor-pointer items-center justify-between px-space-lg py-space-md text-left transition-colors hover:text-amber-spark"
            :class="openFaq === i ? 'text-amber-spark' : 'text-text-primary'"
            @click="toggleFaq(i)"
          >
            <span class="font-headline-sm text-headline-sm">{{ f.q }}</span>
            <span class="text-text-muted transition-transform duration-200" :class="openFaq === i ? 'rotate-180' : ''">⌄</span>
          </button>
          <div v-show="openFaq === i" class="px-space-lg pb-space-md font-body-md text-body-md leading-relaxed text-text-muted">
            <!-- eslint-disable-next-line vue/no-v-html — static content from the design -->
            <span v-html="f.a" />
          </div>
        </div>
      </div>
    </div>

    <!-- 7. BOTTOM CTA -->
    <div class="relative mx-auto w-full max-w-[1200px] px-margin pb-space-3xl pt-space-xl">
      <div class="relative flex flex-col items-center justify-between gap-space-xl overflow-hidden rounded-xl bg-gradient-to-br from-charcoal-surface via-surface-container to-rust-deep/20 p-space-2xl shadow-2xl md:flex-row">
        <div class="pointer-events-none absolute -bottom-16 -right-16 h-80 w-80 rounded-full bg-rust-core/15 blur-3xl" />
        <div class="max-w-xl text-center md:text-left">
          <span class="font-label-caps text-label-caps uppercase tracking-wider text-amber-spark">{{ l('Start In 60 Seconds', 'Démarrez en 60 secondes') }}</span>
          <h2 class="mt-space-xs font-headline-lg text-headline-lg text-text-primary">{{ l('Ready to forge your next project?', 'Prêt à forger votre prochain projet ?') }}</h2>
          <p class="mt-space-sm font-body-md text-body-md text-text-muted">
            {{ l('Join thousands of developers building scalable, real-time apps without cloud lock-in or fear of bill shock.', 'Rejoignez des milliers de développeurs qui créent des applications temps réel évolutives sans verrouillage cloud ni mauvaise surprise sur la facture.') }}
          </p>
        </div>
        <div class="flex w-full shrink-0 flex-col items-center gap-space-md sm:flex-row sm:w-auto">
          <a href="#" class="inline-flex w-full items-center justify-center rounded bg-rust-core px-space-lg py-3 font-label-md text-label-md font-semibold tracking-wide text-on-primary-container shadow-[0_0_0_1px_#C0512F,0_4px_16px_-2px_rgba(192,81,47,0.3)] transition-all hover:bg-rust-light hover:shadow-[0_0_0_1px_#F2A65A,0_6px_20px_-2px_rgba(242,166,90,0.4)] sm:w-auto">
            {{ l('Start Free Today', 'Démarrer gratuitement') }}
          </a>
          <NuxtLink to="/docs" class="inline-flex w-full items-center justify-center rounded bg-surface-container-high px-space-lg py-3 font-label-md text-label-md font-medium text-text-primary shadow-sm transition-colors hover:bg-surface-bright sm:w-auto">
            {{ l('Read Documentation', 'Lire la documentation') }}
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>
