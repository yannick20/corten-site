<script setup lang="ts">
definePageMeta({ layout: 'console' })

const { l } = useI18n()
const {
  apiBase,
  authedFetch,
  isAuthenticated,
  developerEmail,
  sessions,
  kyc,
  kycLoaded,
  isKycVerified,
  kycModalOpen,
  usage,
  usageRequestsPercent,
  activeProject,
  projects,
  fetchProjects,
  initials,
  avatarUrl,
  refreshAvatar,
} = useConsole()
const { formatCurrency } = useI18n()

useHead({ title: computed(() => l('Settings — Corten Console', 'Paramètres — Console Corten')) })

type SettingsTab = 'profile' | 'password' | 'kyc' | 'sessions' | 'team' | 'billing'
const activeTab = ref<SettingsTab>('profile')

// Résumé en lecture seule du dossier KYC soumis (pending / in_review).
const kycSummaryRows = computed(() => {
  const k = kyc.value
  if (!k) return []
  const isCompany = k.account_type === 'company'
  const rows: { label: string, value: string }[] = [
    { label: l('Account type', 'Type de compte'), value: isCompany ? l('Company', 'Entreprise') : l('Individual', 'Particulier') },
    { label: l('Submitted on', 'Soumis le'), value: new Date(k.submitted_at).toLocaleString() },
  ]
  if (isCompany) {
    if (k.company_name) rows.push({ label: l('Company name', 'Raison sociale'), value: k.company_name })
    if (k.company_nui_number) rows.push({ label: l('NUI number', 'Numéro NUI'), value: k.company_nui_number })
    if (k.company_scien_sciet_number) rows.push({ label: l('SCIEN/SCIET number', 'Numéro SCIEN/SCIET'), value: k.company_scien_sciet_number })
    if (k.company_email) rows.push({ label: l('Company email', 'Email entreprise'), value: k.company_email })
    if (k.responsible_name) rows.push({ label: l('Responsible', 'Responsable'), value: k.responsible_name })
    if (k.responsible_phone) rows.push({ label: l('Responsible phone', 'Téléphone responsable'), value: k.responsible_phone })
  }
  else {
    if (k.full_name) rows.push({ label: l('Full name', 'Nom complet'), value: k.full_name })
    if (k.phone) rows.push({ label: l('Phone', 'Téléphone'), value: k.phone })
  }
  if (k.address_line1) rows.push({ label: l('Address', 'Adresse'), value: k.address_line1 })
  if (k.city) rows.push({ label: l('City', 'Ville'), value: k.city })
  if (k.postal_code) rows.push({ label: l('Postal code', 'Code postal'), value: k.postal_code })
  if (k.country) rows.push({ label: l('Country', 'Pays'), value: k.country })
  return rows
})

const tabs = computed(() => [
  { key: 'profile' as const, icon: '◍', label: l('Profile', 'Profil') },
  { key: 'password' as const, icon: '🔒', label: l('Password', 'Mot de passe') },
  { key: 'kyc' as const, icon: '🛡', label: l('Identity (KYC)', 'Identité (KYC)') },
  { key: 'sessions' as const, icon: '▤', label: l('Sessions', 'Sessions') },
  { key: 'team' as const, icon: '👥', label: l('Team & Access', 'Équipe & Accès') },
  { key: 'billing' as const, icon: '💳', label: l('Billing & Plan', 'Facturation & Plan') },
])

// ---------------------------------------------------------------------------
// Profil (GET/PUT /console/profile)
// ---------------------------------------------------------------------------
const profile = ref({
  full_name: '',
  company: '',
  country: '',
  city: '',
  phone: '',
  website: '',
  timezone: '',
  bio: '',
})
const profileLoading = ref(false)
const profileSaved = ref(false)
const profileError = ref<string | null>(null)
const profileSaving = ref(false)

async function loadProfile() {
  profileLoading.value = true
  try {
    const res = await authedFetch(`${apiBase.value}/console/profile`)
    if (res.ok) {
      const body = await res.json()
      const d = body?.data ?? {}
      for (const key of Object.keys(profile.value)) {
        if (d[key]) (profile.value as any)[key] = d[key]
      }
      if (d.avatar_url) {
        avatarUrl.value = `${apiBase.value}/console/profile/avatar?t=${Date.now()}`
      }
    }
  } finally {
    profileLoading.value = false
  }
}

// Photo de profil : upload chiffré (documents console) puis PUT profile.
// avatarUrl vient du composable (partagé avec la topbar / le header).
const avatarBusy = ref(false)
const avatarError = ref<string | null>(null)
const avatarInput = ref<HTMLInputElement | null>(null)

function pickAvatar() {
  avatarInput.value?.click()
}

async function onAvatarChange(e: Event) {
  avatarError.value = null
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  if (!file.type.startsWith('image/')) {
    avatarError.value = l('Choose an image file.', 'Choisissez un fichier image.')
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    avatarError.value = l('Image must be under 5 MB.', 'L’image doit faire moins de 5 Mo.')
    return
  }
  avatarBusy.value = true
  try {
    // 1. Upload du fichier (chiffré côté serveur, clé HKDF développeur)
    const form = new FormData()
    form.append('file', file)
    const up = await authedFetch(`${apiBase.value}/console/documents/upload`, {
      method: 'POST',
      body: form,
    })
    if (!up.ok) {
      let msg = `HTTP ${up.status}`
      try {
        const b = await up.json()
        msg = b?.message || b?.error || msg
      } catch { /* ignore */ }
      avatarError.value = msg
      return
    }
    // La réponse est enveloppée : { data: { file_id } }
    const upBody = await up.json()
    const fileId = upBody?.data?.file_id
    if (!fileId) {
      avatarError.value = l('Upload succeeded but no file was returned.', 'L’upload a réussi mais aucun fichier n’a été renvoyé.')
      return
    }
    // 2. Attacher au profil (l'upsert conserve les autres champs visibles)
    const put = await authedFetch(`${apiBase.value}/console/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ avatar_file_id: fileId }),
    })
    if (!put.ok && put.status !== 204) {
      let msg = `HTTP ${put.status}`
      try {
        const b = await put.json()
        msg = b?.message || b?.error || msg
      } catch { /* ignore */ }
      avatarError.value = msg
      return
    }
    // 3. Rafraîchir la photo partout (paramètres, topbar, header public)
    await loadProfile()
    await refreshAvatar()
  } catch {
    avatarError.value = l(`Cannot reach Corten server at ${apiBase.value}.`, `Impossible de joindre le serveur Corten à ${apiBase.value}.`)
  } finally {
    avatarBusy.value = false
  }
}

async function saveProfile() {
  profileSaving.value = true
  profileError.value = null
  profileSaved.value = false
  try {
    const res = await authedFetch(`${apiBase.value}/console/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile.value),
    })
    if (!res.ok) {
      let msg = `HTTP ${res.status}`
      try {
        const b = await res.json()
        msg = b?.message || b?.error || msg
      } catch { /* ignore */ }
      profileError.value = msg
      return
    }
    profileSaved.value = true
    setTimeout(() => (profileSaved.value = false), 3000)
  } catch {
    profileError.value = l(
      `Cannot reach Corten server at ${apiBase.value}.`,
      `Impossible de joindre le serveur Corten à ${apiBase.value}.`,
    )
  } finally {
    profileSaving.value = false
  }
}

// ---------------------------------------------------------------------------
// Mot de passe (POST /console/auth/password)
// ---------------------------------------------------------------------------
const currentPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const passwordError = ref<string | null>(null)
const passwordSaved = ref(false)
const passwordSaving = ref(false)

const hasMinLength = computed(() => newPassword.value.length >= 12)
const hasSymbols = computed(() => /[^a-zA-Z0-9]/.test(newPassword.value))
const hasNumbers = computed(() => /\d/.test(newPassword.value))
const hasMixedCase = computed(() => /[a-z]/.test(newPassword.value) && /[A-Z]/.test(newPassword.value))
const passwordsMatch = computed(() => !confirmPassword.value || newPassword.value === confirmPassword.value)

const poolSize = computed(() => {
  let pool = 0
  if (/[a-z]/.test(newPassword.value)) pool += 26
  if (/[A-Z]/.test(newPassword.value)) pool += 26
  if (/\d/.test(newPassword.value)) pool += 10
  if (/[^a-zA-Z0-9]/.test(newPassword.value)) pool += 33
  return pool
})
const entropyBits = computed(() => {
  if (!newPassword.value) return 0
  return Math.round(newPassword.value.length * Math.log2(Math.max(poolSize.value, 1)))
})

const barClasses = [
  'bg-gradient-to-r from-rust-deep to-rust-core',
  'bg-gradient-to-r from-rust-core to-rust-light',
  'bg-gradient-to-r from-rust-light to-amber-spark',
  'bg-gradient-to-r from-amber-spark to-emerald-400',
]
const strengthLabel = computed(() => {
  const bits = entropyBits.value
  if (bits === 0) return l('Empty', 'Vide')
  if (bits < 28) return l('Weak', 'Faible')
  if (bits < 60) return l('Fair', 'Correct')
  if (bits < 90) return l('Strong', 'Fort')
  return l('Fortress', 'Forteresse')
})
const strengthBars = computed(() => {
  const bits = entropyBits.value
  if (bits >= 90) return 4
  if (bits >= 60) return 3
  if (bits >= 28) return 2
  if (bits >= 1) return 1
  return 0
})

async function savePassword() {
  passwordError.value = null
  passwordSaved.value = false
  if (!currentPassword.value || !newPassword.value) {
    passwordError.value = l('Both fields are required.', 'Les deux champs sont requis.')
    return
  }
  if (newPassword.value.length < 8) {
    passwordError.value = l('New password must be at least 8 characters.', 'Le nouveau mot de passe doit contenir au moins 8 caractères.')
    return
  }
  if (newPassword.value !== confirmPassword.value) {
    passwordError.value = l('Passwords do not match.', 'Les mots de passe ne correspondent pas.')
    return
  }

  passwordSaving.value = true
  try {
    const res = await authedFetch(`${apiBase.value}/console/auth/password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        current_password: currentPassword.value,
        new_password: newPassword.value,
      }),
    })
    if (!res.ok) {
      let msg = `HTTP ${res.status}`
      try {
        const b = await res.json()
        msg = b?.message || b?.error || msg
      } catch { /* ignore */ }
      passwordError.value = msg
      return
    }
    passwordSaved.value = true
    currentPassword.value = ''
    newPassword.value = ''
    confirmPassword.value = ''
  } catch {
    passwordError.value = l(
      `Cannot reach Corten server at ${apiBase.value}.`,
      `Impossible de joindre le serveur Corten à ${apiBase.value}.`,
    )
  } finally {
    passwordSaving.value = false
  }
}

// ---------------------------------------------------------------------------
// Sessions (GET /console/auth/sessions · DELETE /console/auth/sessions/{id})
// ---------------------------------------------------------------------------
const revoking = ref<string | null>(null)
const revokeAllArmed = ref(false)

async function loadSessions() {
  if (!isAuthenticated.value) return
  const res = await authedFetch(`${apiBase.value}/console/auth/sessions`)
  if (res.ok) {
    const body = await res.json()
    sessions.value = Array.isArray(body?.data) ? body.data : []
  }
}

async function revokeSession(id: string) {
  revoking.value = id
  try {
    await authedFetch(`${apiBase.value}/console/auth/sessions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
    sessions.value = sessions.value.filter((s) => s.id !== id)
  } finally {
    revoking.value = null
  }
}

async function revokeAllSessions() {
  await authedFetch(`${apiBase.value}/console/auth/logout-all`, { method: 'POST' })
  sessions.value = []
  revokeAllArmed.value = false
}

function formatDate(iso?: string | null) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
  } catch {
    return iso.slice(0, 10)
  }
}

// ---------------------------------------------------------------------------
// Team & Access (GET /console/team · POST /console/team/invite ·
//                DELETE /console/team/members/{id})
// ---------------------------------------------------------------------------
interface TeamMember {
  id: string
  email: string
  role: 'owner' | 'admin' | 'developer' | 'viewer'
  status: 'active' | 'invited'
  created_at?: string
}

const teamMembers = ref<TeamMember[]>([])
const teamLoaded = ref(false)
const teamError = ref<string | null>(null)
const inviteEmail = ref('')
const inviteRole = ref<TeamMember['role']>('developer')
const inviteBusy = ref(false)
const inviteNotice = ref<string | null>(null)
const removingId = ref<string | null>(null)

const isOwner = computed(() =>
  teamMembers.value.some(m => m.role === 'owner' && m.email === developerEmail.value),
)

// Rôle effectif de l'appelant (RBAC réel : GET /console/team/role) —
// owner | admin | developer | viewer. Détermine les droits visibles.
const myRole = ref<'owner' | 'admin' | 'developer' | 'viewer'>('viewer')
const canManageTeam = computed(() => myRole.value === 'owner' || myRole.value === 'admin')

async function loadMyRole() {
  if (!isAuthenticated.value) return
  try {
    const res = await authedFetch(`${apiBase.value}/console/team/role`)
    if (res.ok) {
      const b = await res.json()
      if (b?.data?.role) myRole.value = b.data.role
    }
  } catch { /* rôle par défaut : lecture seule */ }
}

async function loadTeam() {
  if (!isAuthenticated.value) return
  teamError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/team`)
    if (res.ok) {
      const body = await res.json()
      teamMembers.value = Array.isArray(body?.data) ? body.data : []
    }
    else {
      teamError.value = `HTTP ${res.status}`
    }
  } catch {
    teamError.value = l(`Cannot reach Corten server at ${apiBase.value}.`, `Impossible de joindre le serveur Corten à ${apiBase.value}.`)
  }
  teamLoaded.value = true
}

async function sendInvite() {
  teamError.value = null
  inviteNotice.value = null
  const email = inviteEmail.value.trim()
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    teamError.value = l('Enter a valid email address.', 'Saisissez une adresse email valide.')
    return
  }
  inviteBusy.value = true
  try {
    const res = await authedFetch(`${apiBase.value}/console/team/invite`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, role: inviteRole.value }),
    })
    if (res.ok || res.status === 201) {
      inviteNotice.value = l(`Invitation sent to ${email}.`, `Invitation envoyée à ${email}.`)
      inviteEmail.value = ''
      await loadTeam()
    }
    else {
      let msg = `HTTP ${res.status}`
      try {
        const b = await res.json()
        msg = b?.message || b?.error || msg
      } catch { /* ignore */ }
      teamError.value = msg
    }
  } catch {
    teamError.value = l(`Cannot reach Corten server at ${apiBase.value}.`, `Impossible de joindre le serveur Corten à ${apiBase.value}.`)
  } finally {
    inviteBusy.value = false
  }
}

// Modal de confirmation avant retrait d'un membre.
const removeTarget = ref<TeamMember | null>(null)

async function confirmRemoveMember() {
  if (!removeTarget.value) return
  await removeMember(removeTarget.value)
  if (!teamError.value) removeTarget.value = null
}

async function removeMember(m: TeamMember) {
  removingId.value = m.id
  teamError.value = null
  try {
    const res = await authedFetch(`${apiBase.value}/console/team/members/${encodeURIComponent(m.id)}`, { method: 'DELETE' })
    if (res.ok) {
      teamMembers.value = teamMembers.value.filter(x => x.id !== m.id)
    }
    else {
      let msg = `HTTP ${res.status}`
      try {
        const b = await res.json()
        msg = b?.message || b?.error || msg
      } catch { /* ignore */ }
      teamError.value = msg
    }
  } catch {
    teamError.value = l(`Cannot reach Corten server at ${apiBase.value}.`, `Impossible de joindre le serveur Corten à ${apiBase.value}.`)
  } finally {
    removingId.value = null
  }
}

// ---------------------------------------------------------------------------
// Assignation de projets à un membre confirmé
// (le propriétaire, lui, a accès à tous les projets par défaut)
// ---------------------------------------------------------------------------
interface ConsoleProjectLite { id: string, name: string }

const assignTarget = ref<TeamMember | null>(null)
const assignLoading = ref(false)
const assignSaving = ref(false)
const assignIds = ref<string[]>([])
const assignProjects = ref<ConsoleProjectLite[]>([])

async function openAssign(m: TeamMember) {
  assignTarget.value = m
  assignLoading.value = true
  try {
    // liste des projets du compte + affectation actuelle du membre
    if (!projects.value.length) await fetchProjects()
    assignProjects.value = projects.value.map(p => ({ id: p.id, name: p.name || p.id }))
    const res = await authedFetch(`${apiBase.value}/console/team/members/${encodeURIComponent(m.id)}/projects`)
    assignIds.value = res.ok ? ((await res.json())?.data ?? []) : []
  } finally {
    assignLoading.value = false
  }
}

function toggleAssign(pid: string) {
  assignIds.value = assignIds.value.includes(pid)
    ? assignIds.value.filter(x => x !== pid)
    : [...assignIds.value, pid]
}

async function saveAssign() {
  if (!assignTarget.value) return
  assignSaving.value = true
  teamError.value = null
  try {
    const res = await authedFetch(
      `${apiBase.value}/console/team/members/${encodeURIComponent(assignTarget.value.id)}/projects`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project_ids: assignIds.value }),
      },
    )
    if (!res.ok && res.status !== 204) {
      let msg = `HTTP ${res.status}`
      try {
        const b = await res.json()
        msg = b?.message || b?.error || msg
      } catch { /* ignore */ }
      teamError.value = msg
      return
    }
    assignTarget.value = null
  } finally {
    assignSaving.value = false
  }
}

const roleLabels: Record<TeamMember['role'], [string, string]> = {
  owner: ['Owner', 'Propriétaire'],
  admin: ['Admin', 'Admin'],
  developer: ['Developer', 'Développeur'],
  viewer: ['Viewer', 'Observateur'],
}

// ---------------------------------------------------------------------------
// Modal d'upgrade (3 plans payants — le plan gratuit n'y figure pas)
// ---------------------------------------------------------------------------
const upgradeModalOpen = ref(false)

const upgradePlans = computed(() => [
  {
    key: 'pro',
    name: 'Pro',
    label: l('Independent Devs', 'Développeurs indépendants'),
    // Montants XAF de référence (formatCurrency convertit USD → XAF ×600)
    monthly: 12500 / 600, // 12 500 XAF
    yearly: 10000 / 600, // 10 000 XAF/mois facturé annuellement −20%

    features: [
      { strong: '2,000,000', rest: l(' req / day', ' req / jour') },
      { strong: l('50 GB', '50 Go'), rest: l(' encrypted NVMe', ' NVMe chiffré') },
      { strong: '10,000', rest: l(' concurrent sockets', ' sockets simultanés') },
      { strong: '', rest: l('Custom domain with auto-TLS', 'Domaine personnalisé avec TLS automatique') },
      { strong: '', rest: l('24h support SLA via email', 'SLA de support 24h par e-mail') },
    ],
    featured: false,
  },
  {
    key: 'business',
    name: 'Business',
    label: l('Fast-Growing Teams', 'Équipes en forte croissance'),
    monthly: 45500 / 600, // 45 500 XAF
    yearly: 36400 / 600, // 36 400 XAF/mois facturé annuellement −20%

    features: [
      { strong: '10,000,000', rest: l(' req / day', ' req / jour') },
      { strong: l('250 GB', '250 Go'), rest: l(' redundant NVMe', ' NVMe redondant') },
      { strong: l('Unlimited', 'Illimité'), rest: l(' concurrent sockets', ' de sockets simultanés') },
      { strong: '', rest: l('5 Team seats & RBAC privileges', '5 sièges d’équipe & privilèges RBAC') },
      { strong: l('1-hour', '1 heure'), rest: l(' urgent SLA response', ' de réponse SLA urgente') },
    ],
    featured: true,
  },
  {
    key: 'enterprise',
    name: 'Enterprise',
    label: l('Mission Critical', 'Critique'),
    monthly: null,
    yearly: null,
    features: [
      { strong: l('Unlimited', 'Illimité'), rest: l(' requests & bandwidth', ' en requêtes & bande passante') },
      { strong: '', rest: l('Dedicated isolated Rust clusters', 'Clusters Rust dédiés et isolés') },
      { strong: '', rest: 'SOC2 Type II & HIPAA BAA' },
      { strong: '99.99%', rest: l(' financial uptime SLA', ' SLA de disponibilité financier') },
    ],
    featured: false,
  },
])

function planPriceTag(p: typeof upgradePlans.value[number]) {
  if (p.key === 'enterprise') return l('Custom', 'Sur mesure')
  return formatCurrency(p.monthly!)
}

// Étape 2 : moyen de paiement après choix du plan.
const upgradeStep = ref<1 | 2>(1)
const selectedPlanKey = ref<string | null>(null)
const billingCycle = ref<'monthly' | 'yearly'>('yearly')
const payMethod = ref<'card' | 'mtn_momo' | 'airtel_momo'>('card')
const payError = ref<string | null>(null)
const payNotice = ref<string | null>(null)
const payBusy = ref(false)

// Champs carte (validation Luhn côté client, jamais persistés ici)
const cardNumber = ref('')
const cardName = ref('')
const cardExpiry = ref('')
const cardCvc = ref('')
// Mobile Money
const momoNumber = ref('')

const selectedPlan = computed(() => upgradePlans.value.find(p => p.key === selectedPlanKey.value) ?? null)

const cyclePrice = computed(() => {
  const p = selectedPlan.value
  if (!p || !p.monthly) return null
  return billingCycle.value === 'monthly' ? p.monthly : p.yearly
})

// Montant total annuel (prix mensuel réduit × 12) quand on est en annuel.
const annualTotal = computed(() => {
  const p = selectedPlan.value
  if (!p || !p.yearly || billingCycle.value !== 'yearly') return null
  return p.yearly * 12
})

function openPlan(key: string) {
  selectedPlanKey.value = key
  upgradeStep.value = 2
  payError.value = null
  payNotice.value = null
  if (key === 'enterprise') {
    // Enterprise : pas de self-serve — directement le pas suivant Contact Sales
    upgradeModalOpen.value = false
    navigateTo('/contact')
    return
  }
  upgradeModalOpen.value = true
}

function validLuhn(num: string) {
  const digits = num.replace(/\D/g, '')
  if (digits.length < 12 || digits.length > 19) return false
  let sum = 0
  let dbl = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i])
    if (dbl) {
      d *= 2
      if (d > 9) d -= 9
    }
    sum += d
    dbl = !dbl
  }
  return sum % 10 === 0
}

function validatePayment() {
  payError.value = null
  if (payMethod.value === 'card') {
    if (!validLuhn(cardNumber.value)) return l('Enter a valid card number.', 'Saisissez un numéro de carte valide.')
    if (!/^\d{2}\s*\/\s*\d{2}$/.test(cardExpiry.value)) return l('Expiry must be MM/YY.', 'La date d’expiration doit être MM/AA.')
    const [mm] = cardExpiry.value.split('/').map(s => Number(s.trim()))
    if (!mm || mm < 1 || mm > 12) return l('Expiry month must be 01–12.', 'Le mois d’expiration doit être 01–12.')
    if (!/^\d{3,4}$/.test(cardCvc.value)) return l('CVC must be 3–4 digits.', 'Le CVC doit contenir 3 à 4 chiffres.')
    if (cardName.value.trim().length < 3) return l('Enter the cardholder name.', 'Saisissez le nom du titulaire.')
  }
  else {
    const digits = momoNumber.value.replace(/\D/g, '')
    if (digits.length < 8 || digits.length > 12) {
      return l('Enter a valid Mobile Money number (8–12 digits).', 'Saisissez un numéro Mobile Money valide (8 à 12 chiffres).')
    }
  }
  return null
}

async function submitUpgrade() {
  payNotice.value = null
  const err = validatePayment()
  if (err) {
    payError.value = err
    return
  }
  payBusy.value = true
  try {
    // Le traitement réel des paiements n'est pas encore branché : on
    // enregistre la demande côté serveur si disponible, sinon on reste
    // honnête côté client.
    const res = await authedFetch(`${apiBase.value}/console/billing/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        plan: selectedPlanKey.value,
        cycle: billingCycle.value,
        method: payMethod.value,
      }),
    }).catch(() => null)

    if (res && res.ok) {
      payNotice.value = l('Subscription confirmed — thank you!', 'Abonnement confirmé — merci !')
      upgradeStep.value = 1
      selectedPlanKey.value = null
    }
    else {
      payError.value = l(
        'Online payment is not enabled yet on this server. Your plan choice is noted — payment activation is coming in the next release.',
        'Le paiement en ligne n’est pas encore activé sur ce serveur. Votre choix de plan est noté — l’activation arrive dans la prochaine version.',
      )
    }
  } finally {
    payBusy.value = false
  }
}

// ---------------------------------------------------------------------------
// Billing & Plan
// ---------------------------------------------------------------------------
const planUsageRows = computed(() => [
  {
    label: l('API Requests', 'Requêtes API'),
    value: (usage.value?.requests ?? 0).toLocaleString(),
    percent: usageRequestsPercent.value,
  },
  {
    label: l('Storage', 'Stockage'),
    value: `${((usage.value?.storage_bytes ?? 0) / 1024 / 1024).toFixed(1)} MB`,
    percent: Math.min(Math.round(((usage.value?.storage_bytes ?? 0) / (5 * 1024 * 1024)) * 1000) / 10, 100),
  },
  {
    label: l('Documents', 'Documents'),
    value: (usage.value?.documents ?? 0).toLocaleString(),
    percent: 0,
  },
  {
    label: l('Push Notifications', 'Notifications Push'),
    value: (usage.value?.pushes ?? 0).toLocaleString(),
    percent: 0,
  },
])

// ---------------------------------------------------------------------------
// Actualiser : recharge tout (profil, sessions, équipe, rôle, avatar)
// ---------------------------------------------------------------------------
const refreshingAll = ref(false)

async function refreshAll() {
  refreshingAll.value = true
  try {
    await Promise.all([
      loadProfile(),
      loadSessions(),
      loadTeam(),
      loadMyRole(),
      refreshAvatar(),
    ])
  } finally {
    refreshingAll.value = false
  }
}

// ---------------------------------------------------------------------------
// Init
// ---------------------------------------------------------------------------
onMounted(() => {
  if (isAuthenticated.value) {
    loadProfile()
    loadSessions()
    loadTeam()
    loadMyRole()
    refreshAvatar()
  }
})

watch(isAuthenticated, (v) => {
  if (v) {
    loadProfile()
    loadSessions()
    loadTeam()
    loadMyRole()
    refreshAvatar()
  }
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <!-- Page Header -->
    <section class="flex flex-col gap-1.5">
      <div class="flex flex-wrap items-center gap-3">
        <span class="font-code-inline text-[22px] text-amber-spark">⚙</span>
        <h1 class="font-headline-lg text-headline-lg text-text-primary">{{ l('Settings', 'Paramètres') }}</h1>
        <span
          v-if="developerEmail"
          class="rounded border border-steel-accent bg-code-surface px-2 py-0.5 font-code-inline text-[11px] text-text-muted"
        >{{ developerEmail }}</span>
      </div>
      <div class="flex w-full items-center justify-between gap-3">
        <p class="max-w-2xl font-body-md text-body-md text-text-muted">
          {{ l('Manage your developer profile, password, and active console sessions.', 'Gérez votre profil développeur, votre mot de passe et vos sessions Console actives.') }}
        </p>
        <button
          type="button"
          :disabled="refreshingAll"
          class="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-steel-accent bg-code-surface px-3 py-1.5 font-label-sm text-label-sm text-text-primary transition-colors hover:bg-surface-container disabled:opacity-50"
          :title="l('Reload profile, sessions, team and photo', 'Recharger profil, sessions, équipe et photo')"
          @click="refreshAll"
        >
          <span class="font-code-inline text-[13px]" :class="refreshingAll ? 'animate-spin' : ''">⟳</span>
          {{ refreshingAll ? l('Refreshing…', 'Actualisation…') : l('Refresh', 'Actualiser') }}
        </button>
      </div>
    </section>

    <template v-if="isAuthenticated">
      <!-- Tabs -->
      <div class="flex flex-wrap items-center gap-2 rounded-xl border border-steel-accent bg-charcoal-surface p-1.5 shadow-md">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          class="inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 font-label-md text-label-md transition-colors"
          :class="activeTab === tab.key
            ? 'bg-rust-core font-semibold text-on-primary-container'
            : 'text-text-muted hover:bg-charcoal-base hover:text-text-primary'"
          @click="activeTab = tab.key"
        >
          <span class="font-code-inline text-[14px]">{{ tab.icon }}</span>
          <span>{{ tab.label }}</span>
          <span
            v-if="tab.key === 'sessions' && sessions.length"
            class="rounded bg-charcoal-base px-1.5 py-0.5 font-code-inline text-[10px] text-amber-spark"
          >{{ sessions.length }}</span>
        </button>
      </div>

      <!-- Tab: Profile -->
      <section v-show="activeTab === 'profile'" class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">

        <div class="mb-4 flex items-center gap-2.5">
          <span class="font-code-inline text-[16px] text-rust-light">◍</span>
          <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Developer Profile', 'Profil développeur') }}</h2>
        </div>

        <!-- Photo de profil -->
        <div class="mb-5 flex items-center gap-4">
          <div class="relative">
            <img
              v-if="avatarUrl"
              :src="avatarUrl"
              :alt="l('Profile photo', 'Photo de profil')"
              class="h-16 w-16 rounded-full border-2 border-rust-core/50 object-cover"
            >
            <span
              v-else
              class="flex h-16 w-16 items-center justify-center rounded-full border-2 border-dashed border-steel-accent bg-code-surface font-code-inline text-[18px] text-text-muted"
            >{{ initials }}</span>
          </div>
          <div class="flex flex-col gap-1">
            <button
              type="button"
              :disabled="avatarBusy"
              class="cursor-pointer rounded-lg border border-steel-accent bg-code-surface px-3 py-1.5 font-label-sm text-label-sm text-text-primary transition-colors hover:bg-surface-container disabled:opacity-50"
              @click="pickAvatar"
            >
              {{ avatarBusy ? l('Uploading…', 'Envoi…') : l('Change Photo', 'Changer la photo') }}
            </button>
            <span class="font-body-sm text-[11px] text-text-muted">JPG / PNG · 5 {{ l('MB max', 'Mo max') }}</span>
          </div>
          <input
            ref="avatarInput"
            type="file"
            accept="image/*"
            class="hidden"
            @change="onAvatarChange"
          >
        </div>
        <div v-if="avatarError" class="mb-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
          {{ avatarError }}
        </div>

        <div v-if="profileError" class="mb-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
          {{ profileError }}
        </div>

        <form class="grid grid-cols-1 gap-3 sm:grid-cols-2" @submit.prevent="saveProfile">
          <div class="flex flex-col gap-1">
            <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Full Name', 'Nom complet') }}</label>
            <input v-model="profile.full_name" type="text" :placeholder="l('Alex Moreau', 'Alex Moreau')" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
          </div>
          <div class="flex flex-col gap-1">
            <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Company', 'Société') }}</label>
            <input v-model="profile.company" type="text" placeholder="Acme SAS" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
          </div>
          <div class="flex flex-col gap-1">
            <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Phone', 'Téléphone') }}</label>
            <input v-model="profile.phone" type="tel" placeholder="+237 6XX XX XX XX" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
          </div>
          <div class="flex flex-col gap-1">
            <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Website', 'Site web') }}</label>
            <input v-model="profile.website" type="url" placeholder="https://example.com" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
          </div>
          <div class="flex flex-col gap-1">
            <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('City', 'Ville') }}</label>
            <input v-model="profile.city" type="text" placeholder="Douala" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
          </div>
          <div class="flex flex-col gap-1">
            <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Country (ISO)', 'Pays (ISO)') }}</label>
            <input v-model="profile.country" type="text" maxlength="2" placeholder="CM" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-body-sm uppercase text-text-primary focus:border-rust-core focus:outline-none">
          </div>
          <div class="flex flex-col gap-1">
            <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Timezone', 'Fuseau horaire') }}</label>
            <input v-model="profile.timezone" type="text" placeholder="Africa/Douala" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
          </div>
          <div class="flex flex-col gap-1">
            <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Bio', 'Bio') }}</label>
            <input v-model="profile.bio" type="text" :placeholder="l('Short bio', 'Bio courte')" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
          </div>
          <div class="flex items-center justify-end gap-3 pt-2 sm:col-span-2">
            <span v-if="profileSaved" class="font-body-sm text-body-sm text-amber-spark">✓ {{ l('Profile saved', 'Profil enregistré') }}</span>
            <button
              type="submit"
              :disabled="profileSaving"
              class="cursor-pointer rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light disabled:opacity-50"
            >
              {{ profileSaving ? l('Saving…', 'Enregistrement…') : l('Save Profile', 'Enregistrer le profil') }}
            </button>
          </div>
        </form>
     
      </section>

      <!-- Tab: Password -->
      <section v-show="activeTab === 'password'" class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">

        <div class="mb-4 flex items-center gap-2.5">
          <span class="font-code-inline text-[16px] text-amber-spark">🔒</span>
          <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Change Password', 'Changer le mot de passe') }}</h2>
          <span class="rounded border border-steel-accent bg-code-surface px-1.5 py-0.5 font-code-inline text-[10px] text-rust-light">Argon2id</span>
        </div>

        <div v-if="passwordError" class="mb-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
          {{ passwordError }}
        </div>

        <form class="grid grid-cols-1 gap-3 sm:grid-cols-2" @submit.prevent="savePassword">
          <div class="flex flex-col gap-1">
            <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Current Password', 'Mot de passe actuel') }}</label>
            <input v-model="currentPassword" type="password" required autocomplete="current-password" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
          </div>
          <div class="flex flex-col gap-1">
            <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('New Password', 'Nouveau mot de passe') }}</label>
            <input v-model="newPassword" type="password" required autocomplete="new-password" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
          </div>
          <div class="flex flex-col gap-1">
            <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Confirm New Password', 'Confirmer le nouveau') }}</label>
            <input v-model="confirmPassword" type="password" required autocomplete="new-password" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
          </div>
          <div class="flex items-end">
            <span
              v-if="newPassword && !passwordsMatch"
              class="rounded bg-error-container/50 px-2 py-1 font-code-inline text-[11px] text-error"
            >{{ l('Passwords do not match', 'Mots de passe différents') }}</span>
            <div v-else-if="newPassword" class="flex w-full flex-col gap-1">
              <div class="grid h-1 grid-cols-4 gap-1">
                <div
                  v-for="(bar, i) in barClasses"
                  :key="i"
                  class="h-full rounded-full transition-all duration-300"
                  :class="i < strengthBars ? `${bar} shadow-sm` : 'bg-steel-accent/40'"
                />
              </div>
              <span class="font-code-inline text-[10px] text-text-muted">{{ entropyBits }}-{{ l('bit entropy', 'bits d’entropie') }} · {{ strengthLabel }}</span>
            </div>
          </div>
          <div class="flex items-center justify-end gap-3 pt-1 sm:col-span-2">
            <span v-if="passwordSaved" class="font-body-sm text-body-sm text-amber-spark">✓ {{ l('Password updated', 'Mot de passe mis à jour') }}</span>
            <button
              type="submit"
              :disabled="passwordSaving"
              class="cursor-pointer rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light disabled:opacity-50"
            >
              {{ passwordSaving ? l('Updating…', 'Mise à jour…') : l('Update Password', 'Mettre à jour') }}
            </button>
          </div>
        </form>
     
      </section>

      <!-- Tab: KYC -->
      <section v-show="activeTab === 'kyc'" class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">

        <div class="mb-3 flex items-center gap-2.5">
          <span class="font-code-inline text-[16px] text-rust-light">🛡</span>
          <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Identity Verification (KYC)', 'Vérification d’identité (KYC)') }}</h2>
          <span
            v-if="kycLoaded"
            class="rounded px-2 py-0.5 font-label-caps text-[10px] uppercase"
            :class="isKycVerified ? 'bg-emerald-400/15 text-emerald-400' : 'bg-amber-spark/15 text-amber-spark'"
          >
            {{ isKycVerified ? l('Verified', 'Vérifié') : kyc?.status ?? l('Not submitted', 'Non soumis') }}
          </span>
        </div>
        <div
          v-if="isKycVerified"
          class="flex items-center gap-2 rounded bg-surface-container-low px-3 py-2 font-body-sm text-body-sm text-amber-spark"
        >
          <span>✓</span>
          {{ l('Your identity is verified — all platform features are unlocked.', 'Votre identité est vérifiée — toutes les fonctionnalités sont débloquées.') }}
        </div>
        <div
          v-else-if="kyc?.status === 'rejected' && kyc?.rejection_reason"
          class="mb-2 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error"
        >
          {{ l('Previous dossier rejected:', 'Dossier précédent refusé :') }} {{ kyc.rejection_reason }} — {{ l('please resubmit below.', 'veuillez soumettre à nouveau ci-dessous.') }}
        </div>

        <!-- Dossier soumis et en cours d'examen : résumé en lecture seule -->
        <template v-if="kyc?.status === 'pending' || kyc?.status === 'in_review'">
          <div class="mt-2 flex items-center gap-2 rounded bg-amber-spark/10 px-3 py-2 font-body-sm text-body-sm text-amber-spark">
            <span>⏳</span>
            {{ l('Your dossier has been submitted and is under review. It cannot be modified until validation.', 'Votre dossier a été soumis et est en cours d’examen. Il ne peut pas être modifié avant validation.') }}
          </div>
          <dl class="mt-4 grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
            <div v-for="row in kycSummaryRows" :key="row.label">
              <dt class="font-label-caps text-[10px] uppercase text-text-muted">{{ row.label }}</dt>
              <dd class="font-body-md text-body-md text-text-primary">{{ row.value }}</dd>
            </div>
          </dl>
          <p class="mt-4 font-body-sm text-body-sm text-text-muted">
            {{ l('Documents submitted: ID recto/verso and selfie are stored encrypted; they are not displayed for security reasons.', 'Documents soumis : recto/verso de la pièce et selfie sont stockés chiffrés ; ils ne sont pas affichés pour des raisons de sécurité.') }}
          </p>
        </template>

        <!-- Formulaire éditable uniquement si non soumis ou refusé -->
        <KycForm v-else-if="!isKycVerified" class="mt-2" @submitted="loadSessions" />
      </section>

      <!-- Tab: Sessions -->
      <section v-show="activeTab === 'sessions'" class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">

        <div class="mb-4 flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <span class="font-code-inline text-[16px] text-rust-light">▤</span>
            <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Active Console Sessions', 'Sessions Console actives') }}</h2>
          </div>
          <button
            v-if="sessions.length > 1"
            type="button"
            class="cursor-pointer rounded border border-error/50 bg-error-container/30 px-2.5 py-1 font-label-caps text-[10px] uppercase text-error transition-colors hover:bg-error-container/60"
            @click="revokeAllArmed = !revokeAllArmed"
          >
            {{ revokeAllArmed ? l('Confirm revoke?', 'Confirmer ?') : l('Revoke All Others', 'Révoquer les autres') }}
          </button>
        </div>

        <div class="flex flex-col gap-2">
          <div
            v-for="s in sessions"
            :key="s.id"
            class="flex items-center justify-between rounded-lg border border-steel-accent/60 bg-code-surface p-2.5"
          >
            <div class="flex min-w-0 items-center gap-2.5">
              <span class="font-code-inline text-[14px] text-amber-spark">▤</span>
              <div class="min-w-0">
                <div class="truncate font-body-sm text-body-sm font-medium text-text-primary">
                  {{ s.device_name || l('Unknown device', 'Appareil inconnu') }}
                </div>
                <span class="font-code-inline text-[11px] text-text-muted">
                  {{ s.platform || 'web' }} · {{ formatDate(s.created_at) }}
                </span>
              </div>
            </div>
            <button
              type="button"
              :disabled="revoking === s.id"
              class="shrink-0 cursor-pointer font-body-sm text-[12px] text-text-muted transition-colors hover:text-error disabled:opacity-50"
              @click="revokeSession(s.id)"
            >
              {{ revoking === s.id ? '…' : l('Revoke', 'Révoquer') }}
            </button>
          </div>
          <div v-if="!sessions.length" class="rounded bg-code-surface p-3 text-center font-body-sm text-body-sm text-text-muted">
            {{ l('No active sessions loaded.', 'Aucune session active chargée.') }}
          </div>
        </div>

        <div
          v-if="revokeAllArmed"
          class="mt-3 flex items-center justify-between gap-2 rounded border border-error/50 bg-error-container/30 px-3 py-2"
        >
          <span class="font-body-sm text-body-sm text-error">{{ l('Revoke all other sessions?', 'Révoquer toutes les autres sessions ?') }}</span>
          <div class="flex gap-2">
            <button type="button" class="cursor-pointer font-label-caps text-[10px] uppercase text-text-muted hover:text-text-primary" @click="revokeAllArmed = false">
              {{ l('Cancel', 'Annuler') }}
            </button>
            <button type="button" class="cursor-pointer rounded bg-error-container px-2.5 py-1 font-label-caps text-[10px] font-semibold uppercase text-error" @click="revokeAllSessions">
              {{ l('Revoke All', 'Tout révoquer') }}
            </button>
          </div>
        </div>
     
      </section>

      <!-- Tab: Team & Access -->
      <section v-show="activeTab === 'team'" class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">

        <div class="mb-4 flex items-center gap-2.5">
          <span class="font-code-inline text-[16px] text-rust-light">👥</span>
          <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Team & Access', 'Équipe & Accès') }}</h2>
          <span
            v-if="teamLoaded && teamMembers.length"
            class="rounded bg-charcoal-base px-1.5 py-0.5 font-code-inline text-[10px] text-amber-spark"
          >{{ teamMembers.length }}</span>
        </div>

        <div v-if="teamError" class="mb-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
          {{ teamError }}
        </div>

        <p class="mb-3 font-body-sm text-body-sm text-text-muted">
          {{
            myRole === 'owner'
              ? l('You are the owner — full team management, access to all projects.', 'Vous êtes le propriétaire — gestion complète de l’équipe, accès à tous les projets.')
              : myRole === 'admin'
                ? l('You are an admin — you can invite, remove non-admin members and assign projects.', 'Vous êtes admin — vous pouvez inviter, retirer les membres non-admins et assigner des projets.')
                : myRole === 'developer'
                  ? l('You are a developer — read/write access to your assigned projects.', 'Vous êtes développeur — accès en lecture/écriture à vos projets assignés.')
                  : l('You are a viewer — read-only access to your assigned projects.', 'Vous êtes observateur — accès en lecture seule à vos projets assignés.')
          }}
        </p>

        <!-- Invitation form -->
        <form
          v-if="canManageTeam"
          class="mb-5 flex flex-col gap-2 rounded-lg border border-steel-accent/60 bg-code-surface p-3 sm:flex-row sm:items-end"
          @submit.prevent="sendInvite"
        >
          <div class="flex flex-1 flex-col gap-1">
            <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Invite by email', 'Inviter par email') }}</label>
            <input
              v-model="inviteEmail"
              type="email"
              :placeholder="l('teammate@acme.dev', 'coequipier@acme.dev')"
              class="rounded-lg border border-steel-accent bg-charcoal-base px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
            >
          </div>
          <div class="flex flex-col gap-1 sm:w-44">
            <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Role', 'Rôle') }}</label>
            <select
              v-model="inviteRole"
              class="rounded-lg border border-steel-accent bg-charcoal-base px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none"
            >
              <option v-if="myRole === 'owner'" value="admin">{{ l('Admin', 'Admin') }}</option>
              <option value="developer">{{ l('Developer', 'Développeur') }}</option>
              <option value="viewer">{{ l('Viewer', 'Observateur') }}</option>
            </select>
          </div>
          <button
            type="submit"
            :disabled="inviteBusy"
            class="cursor-pointer rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light disabled:opacity-50"
          >
            {{ inviteBusy ? l('Sending…', 'Envoi…') : l('Send Invite', 'Envoyer l’invitation') }}
          </button>
        </form>
        <div v-if="inviteNotice" class="mb-4 rounded bg-emerald-400/10 px-3 py-2 font-body-sm text-body-sm text-emerald-400">
          ✓ {{ inviteNotice }}
        </div>

        <!-- Members list -->
        <div class="flex flex-col gap-2">
          <div
            v-for="m in teamMembers"
            :key="m.id"
            class="flex items-center justify-between rounded-lg border border-steel-accent/60 bg-code-surface p-2.5"
          >
            <div class="flex min-w-0 items-center gap-2.5">
              <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rust-core/20 font-code-inline text-[11px] font-semibold text-rust-light">
                {{ m.email.slice(0, 2).toUpperCase() }}
              </span>
              <div class="min-w-0">
                <div class="truncate font-body-sm text-body-sm font-medium text-text-primary">
                  {{ m.email }}
                  <span
                    v-if="m.email === developerEmail"
                    class="ml-1.5 rounded bg-steel-accent/40 px-1.5 py-0.5 font-code-inline text-[10px] text-text-muted"
                  >{{ l('you', 'vous') }}</span>
                </div>
                <span
                  class="rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase"
                  :class="m.role === 'owner' ? 'bg-amber-spark/15 text-amber-spark' : 'bg-charcoal-base text-text-muted'"
                >{{ l(roleLabels[m.role][0], roleLabels[m.role][1]) }}</span>
              </div>
            </div>
            <span
              class="mr-2 rounded px-1.5 py-0.5 font-label-caps text-[10px] uppercase"
              :class="m.status === 'active' ? 'bg-emerald-400/15 text-emerald-400' : 'bg-amber-spark/15 text-amber-spark'"
            >{{ m.status === 'active' ? l('Confirmed', 'Confirmé') : l('Pending', 'En attente') }}</span>
            <span
              v-if="m.role === 'owner'"
              class="mr-2 font-body-sm text-[11px] italic text-text-muted"
            >{{ l('Access to all projects by default', 'Accès à tous les projets par défaut') }}</span>
            <button
              v-else-if="m.status === 'active' && canManageTeam"
              type="button"
              class="mr-2 shrink-0 cursor-pointer rounded border border-rust-core/50 bg-rust-core/10 px-2.5 py-1 font-label-caps text-[10px] uppercase text-rust-light transition-colors hover:bg-rust-core/20"
              @click="openAssign(m)"
            >
              {{ l('Assign Projects', 'Assigner des projets') }}
            </button>
            <button
              v-if="canManageTeam && m.role !== 'owner' && m.email !== developerEmail
                && (myRole === 'owner' || m.role !== 'admin')"
              type="button"
              :disabled="removingId === m.id"
              class="shrink-0 cursor-pointer font-body-sm text-[12px] text-text-muted transition-colors hover:text-error disabled:opacity-50"
              @click="removeTarget = m"
            >
              {{ removingId === m.id ? '…' : l('Remove', 'Retirer') }}
            </button>
          </div>
          <div v-if="teamLoaded && !teamMembers.length" class="rounded bg-code-surface p-3 text-center font-body-sm text-body-sm text-text-muted">
            {{ l('No team members returned by the server.', 'Aucun membre d’équipe renvoyé par le serveur.') }}
          </div>
        </div>
      </section>

      <!-- Tab: Billing & Plan -->
      <section v-show="activeTab === 'billing'" class="rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-md">

        <div class="mb-4 flex items-center gap-2.5">
          <span class="font-code-inline text-[16px] text-amber-spark">💳</span>
          <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Billing & Plan', 'Facturation & Plan') }}</h2>
        </div>

        <!-- Current plan card -->
        <div class="flex flex-col justify-between gap-3 rounded-lg border border-rust-core/50 bg-rust-core/10 p-4 sm:flex-row sm:items-center">
          <div>
            <div class="flex items-center gap-2">
              <span class="font-headline-sm text-headline-sm text-text-primary">{{ l('Free Plan', 'Plan Gratuit') }}</span>
              <span class="rounded bg-amber-spark/15 px-2 py-0.5 font-label-caps text-[10px] uppercase text-amber-spark">
                {{ l('Current', 'Actuel') }}
              </span>
            </div>
            <p class="mt-1 font-body-sm text-body-sm text-text-muted">
              {{ l('0 € / month — 100,000 API requests, 5 GB storage, community support.', '0 € / mois — 100 000 requêtes API, 5 Go de stockage, support communautaire.') }}
            </p>
          </div>
          <button
            type="button"
            class="shrink-0 cursor-pointer rounded-lg bg-rust-core px-4 py-2 text-center font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light"
            @click="upgradeModalOpen = true"
          >
            {{ l('Upgrade Plan', 'Changer de plan') }}
          </button>
        </div>

        <!-- Usage vs quotas -->
        <h3 class="mb-3 mt-5 font-label-caps text-[11px] uppercase text-text-muted">
          {{ l('Usage this period', 'Consommation de la période') }}
          <span v-if="activeProject" class="ml-1 font-code-inline text-[10px] normal-case">({{ activeProject.name || activeProject.id }})</span>
        </h3>
        <div class="flex flex-col gap-3">
          <div v-for="row in planUsageRows" :key="row.label">
            <div class="mb-1 flex items-center justify-between">
              <span class="font-body-sm text-body-sm text-text-primary">{{ row.label }}</span>
              <span class="font-code-inline text-[11px] text-text-muted">{{ row.value }} / {{ row.percent }}%</span>
            </div>
            <div class="h-1.5 overflow-hidden rounded-full bg-steel-accent/30">
              <div
                class="h-full rounded-full bg-gradient-to-r from-rust-core to-amber-spark transition-all duration-300"
                :style="{ width: `${Math.max(row.percent, 1.5)}%` }"
              />
            </div>
          </div>
        </div>

        <!-- Payment method / invoices -->
        <h3 class="mb-3 mt-5 font-label-caps text-[11px] uppercase text-text-muted">{{ l('Payment method', 'Moyen de paiement') }}</h3>
        <div class="rounded-lg border border-steel-accent/60 bg-code-surface p-3 font-body-sm text-body-sm text-text-muted">
          {{ l('No payment method on file — the Free Plan does not require one. Payment methods unlock with a paid plan.', 'Aucun moyen de paiement enregistré — le Plan Gratuit n’en requiert pas. Les moyens de paiement se débloquent avec un plan payant.') }}
        </div>

        <h3 class="mb-3 mt-5 font-label-caps text-[11px] uppercase text-text-muted">{{ l('Invoices', 'Factures') }}</h3>
        <div class="rounded-lg border border-steel-accent/60 bg-code-surface p-3 text-center font-body-sm text-body-sm text-text-muted">
          {{ l('No invoices yet — billing history appears after your first paid cycle.', 'Aucune facture pour le moment — l’historique apparaît après votre premier cycle payant.') }}
        </div>
      </section>
    </template>

    <!-- Not authenticated -->
    <section
      v-else
      class="flex flex-col items-start justify-between gap-3 rounded-xl border border-rust-core/60 bg-rust-core/10 p-4 sm:flex-row sm:items-center"
    >
      <p class="font-body-md text-body-md text-text-primary">
        {{ l('Sign in to manage your developer profile and settings.', 'Connectez-vous pour gérer votre profil et vos paramètres.') }}
      </p>
      <NuxtLink to="/login" class="shrink-0 rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container hover:bg-rust-light">
        {{ l('Sign in', 'Connexion') }}
      </NuxtLink>
    </section>

    <!-- Modal de confirmation : retrait d'un membre de l'équipe -->
    <div
      v-if="removeTarget"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      @click.self="removeTarget = null"
    >
      <div class="w-full max-w-md rounded-xl border border-error/40 bg-charcoal-surface p-space-lg shadow-xl">
        <div class="mb-3 flex items-center gap-2.5">
          <span class="flex h-9 w-9 items-center justify-center rounded-full bg-error-container/50 font-code-inline text-[16px] text-error">⚠</span>
          <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Remove Team Member', 'Retirer le membre') }}</h2>
        </div>
        <p class="font-body-md text-body-md text-text-primary">
          {{
            l(
              `Remove ${removeTarget.email} from your team? Their console access will be revoked immediately.`,
              `Retirer ${removeTarget.email} de votre équipe ? Son accès à la Console sera révoqué immédiatement.`,
            )
          }}
        </p>
        <div
          v-if="removeTarget.status === 'active'"
          class="mt-3 rounded bg-error-container/40 px-3 py-2 font-body-sm text-body-sm text-error"
        >
          {{ l('This member is currently active.', 'Ce membre est actuellement actif.') }}
        </div>
        <div v-if="teamError" class="mt-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
          {{ teamError }}
        </div>
        <div class="mt-5 flex items-center justify-end gap-3">
          <button
            type="button"
            class="cursor-pointer rounded-lg border border-steel-accent bg-code-surface px-4 py-2 font-label-md text-label-md text-text-primary transition-colors hover:bg-surface-container"
            @click="removeTarget = null"
          >
            {{ l('Cancel', 'Annuler') }}
          </button>
          <button
            type="button"
            :disabled="removingId !== null"
            class="cursor-pointer rounded-lg bg-error-container px-4 py-2 font-label-md text-label-md font-semibold text-error transition-colors hover:bg-error/30 disabled:opacity-50"
            @click="confirmRemoveMember"
          >
            {{ removingId !== null ? l('Removing…', 'Retrait…') : l('Remove Member', 'Retirer le membre') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Modal : assigner des projets à un membre confirmé -->
    <div
      v-if="assignTarget"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      @click.self="assignTarget = null"
    >
      <div class="w-full max-w-md rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-xl">
        <div class="mb-1 flex items-center gap-2.5">
          <span class="font-code-inline text-[16px] text-amber-spark">▦</span>
          <h2 class="font-headline-sm text-headline-sm text-text-primary">{{ l('Assign Projects', 'Assigner des projets') }}</h2>
        </div>
        <p class="mb-4 font-body-sm text-body-sm text-text-muted">
          {{ l(`Choose which projects ${assignTarget.email} can access.`, `Choisissez les projets auxquels ${assignTarget.email} a accès.`) }}
        </p>

        <div v-if="assignLoading" class="rounded bg-code-surface p-4 text-center font-body-sm text-body-sm text-text-muted">
          {{ l('Loading…', 'Chargement…') }}
        </div>
        <template v-else>
          <div v-if="assignProjects.length" class="flex max-h-64 flex-col gap-1.5 overflow-y-auto">
            <label
              v-for="p in assignProjects"
              :key="p.id"
              class="flex cursor-pointer items-center gap-2.5 rounded-lg border border-steel-accent/60 bg-code-surface px-3 py-2 transition-colors hover:border-rust-core/50"
              :class="assignIds.includes(p.id) ? 'border-rust-core bg-rust-core/10' : ''"
            >
              <input
                type="checkbox"
                class="h-4 w-4 accent-[#C0512F]"
                :checked="assignIds.includes(p.id)"
                @change="toggleAssign(p.id)"
              >
              <span class="truncate font-body-sm text-body-sm text-text-primary">{{ p.name }}</span>
            </label>
          </div>
          <div v-else class="rounded bg-code-surface p-3 text-center font-body-sm text-body-sm text-text-muted">
            {{ l('No projects in this account yet — create one first.', 'Aucun projet dans ce compte — créez-en un d’abord.') }}
          </div>

          <div v-if="teamError" class="mt-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
            {{ teamError }}
          </div>

          <div class="mt-5 flex items-center justify-end gap-3">
            <button
              type="button"
              class="cursor-pointer rounded-lg border border-steel-accent bg-code-surface px-4 py-2 font-label-md text-label-md text-text-primary transition-colors hover:bg-surface-container"
              @click="assignTarget = null"
            >
              {{ l('Cancel', 'Annuler') }}
            </button>
            <button
              type="button"
              :disabled="assignSaving"
              class="cursor-pointer rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light disabled:opacity-50"
              @click="saveAssign"
            >
              {{ assignSaving ? l('Saving…', 'Enregistrement…') : l('Save Access', 'Enregistrer l’accès') }}
            </button>
          </div>
        </template>
      </div>
    </div>

    <!-- Modal : changer de plan — étape 1 (plan) puis étape 2 (paiement) -->
    <div
      v-if="upgradeModalOpen"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      @click.self="upgradeModalOpen = false"
    >
      <div class="max-h-[90vh] w-full overflow-y-auto rounded-xl border border-steel-accent bg-charcoal-surface p-space-lg shadow-xl" :class="upgradeStep === 1 ? 'max-w-5xl' : 'max-w-2xl'">
        <div class="mb-4 flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <span class="font-code-inline text-[16px] text-amber-spark">💳</span>
            <h2 class="font-headline-sm text-headline-sm text-text-primary">
              {{ upgradeStep === 1 ? l('Choose Your Plan', 'Choisissez votre plan') : l('Payment Method', 'Moyen de paiement') }}
            </h2>
          </div>
          <button
            type="button"
            class="cursor-pointer rounded p-1 font-code-inline text-[18px] text-text-muted transition-colors hover:bg-charcoal-base hover:text-text-primary"
            :aria-label="l('Close', 'Fermer')"
            @click="upgradeModalOpen = false"
          >✕</button>
        </div>

        <!-- Étapes -->
        <div class="mb-4 flex items-center gap-2">
          <button
            type="button"
            class="flex items-center gap-1.5 rounded-full px-3 py-1 font-label-caps text-[10px] uppercase"
            :class="upgradeStep === 1 ? 'bg-rust-core text-on-primary-container' : 'bg-charcoal-base text-text-muted cursor-pointer hover:text-text-primary'"
            @click="upgradeStep === 2 && selectedPlanKey && (upgradeStep = 1)"
          >
            <span>1</span> {{ l('Plan', 'Plan') }}
          </button>
          <span class="h-px w-6 bg-steel-accent" />
          <span
            class="flex items-center gap-1.5 rounded-full px-3 py-1 font-label-caps text-[10px] uppercase"
            :class="upgradeStep === 2 ? 'bg-rust-core text-on-primary-container' : 'bg-charcoal-base text-text-muted'"
          >
            <span>2</span> {{ l('Payment', 'Paiement') }}
          </span>
        </div>

        <!-- ÉTAPE 1 : les 3 plans payants -->
        <template v-if="upgradeStep === 1">
          <p class="mb-4 font-body-sm text-body-sm text-text-muted">
            {{ l('Upgrade unlocks higher quotas, custom domains, team seats and priority support — billed in USD or XAF according to your language.', 'L’upgrade débloque des quotas supérieurs, domaines personnalisés, sièges d’équipe et support prioritaire — facturé en USD ou XAF selon votre langue.') }}
          </p>
          <div class="grid grid-cols-1 gap-3 lg:grid-cols-3">
            <div
              v-for="p in upgradePlans"
              :key="p.key"
              class="flex flex-col rounded-xl border p-4"
              :class="p.featured ? 'border-rust-core bg-rust-core/10 shadow-[0_0_0_1px_#C0512F,0_4px_16px_-2px_rgba(192,81,47,0.4)]' : 'border-steel-accent bg-code-surface'"
            >
              <div class="flex items-center justify-between">
                <span class="font-headline-sm text-headline-sm text-text-primary">{{ p.name }}</span>
                <span
                  v-if="p.featured"
                  class="rounded bg-rust-core/30 px-2 py-0.5 font-label-caps text-[10px] uppercase text-amber-spark"
                >{{ l('Popular', 'Populaire') }}</span>
              </div>
              <span class="mt-0.5 font-label-caps text-[10px] uppercase text-text-muted">{{ p.label }}</span>
              <div class="mt-3 flex items-baseline gap-1">
                <span class="font-headline-sm text-[24px] font-extrabold text-text-primary">{{ planPriceTag(p) }}</span>
                <span
                  v-if="p.monthly"
                  class="font-body-sm text-[11px] text-text-muted"
                >{{ l('/ month', '/ mois') }}</span>
              </div>
              <span v-if="p.yearly" class="font-code-inline text-[10px] text-amber-spark">
                {{ l(`or ${formatCurrency(p.yearly)}/mo billed annually`, `ou ${formatCurrency(p.yearly)}/mois facturé annuellement`) }}
              </span>
              <ul class="mt-3 flex flex-1 flex-col gap-1.5">
                <li
                  v-for="(f, i) in p.features"
                  :key="i"
                  class="flex items-start gap-1.5 font-body-sm text-[12px] text-text-primary"
                >
                  <span class="text-amber-spark">✓</span>
                  <span><b v-if="f.strong">{{ f.strong }}</b>{{ f.rest }}</span>
                </li>
              </ul>
              <button
                v-if="p.key === 'enterprise'"
                type="button"
                class="mt-4 cursor-pointer rounded-lg bg-surface-container px-4 py-2 text-center font-label-md text-label-md font-semibold text-text-primary transition-colors hover:bg-surface-bright"
                @click="openPlan('enterprise')"
              >
                {{ l('Contact Sales', 'Contacter les ventes') }}
              </button>
              <button
                v-else
                type="button"
                class="mt-4 cursor-pointer rounded-lg px-4 py-2 text-center font-label-md text-label-md font-semibold transition-colors"
                :class="p.featured
                  ? 'bg-rust-core text-on-primary-container hover:bg-rust-light'
                  : 'bg-surface-bright text-text-primary hover:bg-steel-accent'"
                @click="openPlan(p.key)"
              >
                {{ p.key === 'pro' ? l('Deploy Pro', 'Déployer Pro') : l('Get Business', 'Choisir Business') }}
                <span class="ml-1">→</span>
              </button>
            </div>
          </div>
          <p class="mt-4 text-center font-body-sm text-[11px] text-text-muted">
            {{ l('All plans include unlimited bandwidth, edge functions, cron jobs and the full realtime engine.', 'Tous les plans incluent la bande passante illimitée, les Edge Functions, les Cron Jobs et le moteur realtime complet.') }}
          </p>
        </template>

        <!-- ÉTAPE 2 : moyen de paiement -->
        <template v-else-if="selectedPlan">
          <!-- Récapitulatif du plan choisi -->
          <div class="mb-4 flex flex-col gap-1.5 rounded-lg border border-rust-core/50 bg-rust-core/10 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span class="font-label-md text-label-md font-semibold text-text-primary">{{ selectedPlan.name }}</span>
              <span class="ml-2 font-label-caps text-[10px] uppercase text-text-muted">{{ selectedPlan.label }}</span>
            </div>
            <div class="flex items-center gap-2">
              <div class="flex rounded-lg border border-steel-accent bg-code-surface p-0.5">
                <button
                  type="button"
                  class="cursor-pointer rounded-md px-2.5 py-1 font-label-caps text-[10px] uppercase"
                  :class="billingCycle === 'monthly' ? 'bg-rust-core text-on-primary-container' : 'text-text-muted'"
                  @click="billingCycle = 'monthly'"
                >{{ l('Monthly', 'Mensuel') }}</button>
                <button
                  type="button"
                  class="cursor-pointer rounded-md px-2.5 py-1 font-label-caps text-[10px] uppercase"
                  :class="billingCycle === 'yearly' ? 'bg-rust-core text-on-primary-container' : 'text-text-muted'"
                  @click="billingCycle = 'yearly'"
                >{{ l('Yearly −20%', 'Annuel −20%') }}</button>
              </div>
              <span class="text-right">
                <span class="block font-headline-sm text-[18px] font-extrabold text-amber-spark">
                  {{ cyclePrice !== null ? `${formatCurrency(cyclePrice)}${billingCycle === 'monthly' ? l('', '') : l('/mo', '/mois')}` : l('Custom', 'Sur mesure') }}
                </span>
                <span v-if="annualTotal !== null" class="block font-code-inline text-[10px] text-text-muted">
                  {{ l(`Total ${formatCurrency(annualTotal)}/year`, `Total ${formatCurrency(annualTotal)}/an`) }}
                </span>
              </span>
            </div>
          </div>

          <!-- Choix du moyen -->
          <div class="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button
              v-for="m in [
                { key: 'card', icon: '▤', label: l('Card', 'Carte') },
                { key: 'mtn_momo', icon: '📱', label: 'MTN MoMo' },
                { key: 'airtel_momo', icon: '📱', label: 'Airtel MoMo' },
              ]"
              :key="m.key"
              type="button"
              class="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2 py-2 font-label-sm text-label-sm transition-colors"
              :class="payMethod === m.key
                ? 'border-rust-core bg-rust-core/15 text-text-primary'
                : 'border-steel-accent bg-code-surface text-text-muted hover:text-text-primary'"
              @click="payMethod = m.key as any"
            >
              <span class="font-code-inline text-[13px]">{{ m.icon }}</span>
              {{ m.label }}
            </button>
          </div>

          <!-- Formulaire selon le moyen -->
          <form v-if="payMethod === 'card'" class="grid grid-cols-1 gap-3 sm:grid-cols-2" @submit.prevent="submitUpgrade">
            <div class="flex flex-col gap-1 sm:col-span-2">
              <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Card Number', 'Numéro de carte') }}</label>
              <input v-model="cardNumber" type="text" inputmode="numeric" autocomplete="cc-number" placeholder="4242 4242 4242 4242" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
            </div>
            <div class="flex flex-col gap-1">
              <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Expiry (MM/YY)', 'Expiration (MM/AA)') }}</label>
              <input v-model="cardExpiry" type="text" autocomplete="cc-exp" placeholder="12/28" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
            </div>
            <div class="flex flex-col gap-1">
              <label class="font-label-caps text-[10px] uppercase text-text-muted">CVC</label>
              <input v-model="cardCvc" type="password" inputmode="numeric" autocomplete="cc-csc" placeholder="•••" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
            </div>
            <div class="flex flex-col gap-1 sm:col-span-2">
              <label class="font-label-caps text-[10px] uppercase text-text-muted">{{ l('Cardholder Name', 'Nom du titulaire') }}</label>
              <input v-model="cardName" type="text" autocomplete="cc-name" :placeholder="l('Alex Moreau', 'Alex Moreau')" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
            </div>
          </form>
          <form v-else class="flex flex-col gap-1" @submit.prevent="submitUpgrade">
            <label class="font-label-caps text-[10px] uppercase text-text-muted">
              {{ payMethod === 'mtn_momo' ? l('MTN Mobile Money Number', 'Numéro MTN Mobile Money') : l('Airtel Mobile Money Number', 'Numéro Airtel Mobile Money') }}
            </label>
            <input v-model="momoNumber" type="tel" placeholder="+237 6XX XX XX XX" class="rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-code-inline text-body-sm text-text-primary focus:border-rust-core focus:outline-none">
            <span class="mt-1 font-body-sm text-[11px] text-text-muted">
              {{ l('You will receive a payment prompt (USSD push) on this number to confirm.', 'Vous recevrez une demande de paiement (push USSD) sur ce numéro pour confirmer.') }}
            </span>
          </form>

          <div v-if="payError" class="mt-3 rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
            {{ payError }}
          </div>

          <div class="mt-4 flex items-center justify-between gap-3">
            <button
              type="button"
              class="cursor-pointer font-label-md text-label-md text-text-muted transition-colors hover:text-text-primary"
              @click="upgradeStep = 1"
            >
              ← {{ l('Back to plans', 'Retour aux plans') }}
            </button>
            <button
              type="button"
              :disabled="payBusy"
              class="cursor-pointer rounded-lg bg-rust-core px-5 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light disabled:opacity-50"
              @click="submitUpgrade"
            >
              {{ payBusy
                ? l('Processing…', 'Traitement…')
                : billingCycle === 'yearly' && annualTotal !== null
                  ? l(`Subscribe — ${formatCurrency(annualTotal)}/yr`, `S’abonner — ${formatCurrency(annualTotal)}/an`)
                  : l(`Subscribe — ${cyclePrice !== null ? formatCurrency(cyclePrice) : ''}/mo`, `S’abonner — ${cyclePrice !== null ? formatCurrency(cyclePrice) : ''}/mois`) }}
            </button>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>
