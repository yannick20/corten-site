<script setup lang="ts">
const { l } = useI18n()
const { authedFetch, apiBase, submitKyc } = useConsole()

const emit = defineEmits<{ submitted: [] }>()

// Type de compte
const kycAccountType = ref<'individual' | 'company'>('individual')
const kycDocType = ref<'id_card' | 'passport' | 'driver_license'>('id_card')

// Particulier
const kycFullName = ref('')
const kycPhone = ref('')
const kycEmail = ref('')
const kycIdNumber = ref('')
const kycDocFrontFile = ref<File | null>(null)
const kycDocBackFile = ref<File | null>(null)
const kycSelfieFile = ref<File | null>(null)

// Entreprise
const kycCompanyName = ref('')
const kycRccmNumber = ref('')
const kycNuiNumber = ref('')
const kycScienScietNumber = ref('')
const kycResponsibleName = ref('')
const kycResponsiblePhone = ref('')
const kycCompanyEmail = ref('')
const kycRccmDocFile = ref<File | null>(null)
const kycNuiDocFile = ref<File | null>(null)
const kycScienDocFile = ref<File | null>(null)

// Adresse commune
const kycAddress = ref('')
const kycCity = ref('')
const kycPostal = ref('')
const kycCountry = ref('CG')

const kycSubmitting = ref(false)
const kycError = ref<string | null>(null)
const kycUploadProgress = ref('')

const inputClass = 'rounded-lg border border-steel-accent bg-code-surface px-3 py-2 font-body-sm text-body-sm text-text-primary focus:border-rust-core focus:outline-none'
const labelClass = 'font-label-caps text-[10px] uppercase text-text-muted'
const fileClass = 'w-full cursor-pointer rounded-lg border border-steel-accent bg-code-surface px-2 py-1.5 font-body-sm text-[12px] text-text-muted file:mr-2 file:cursor-pointer file:rounded file:border-0 file:bg-rust-core file:px-2 file:py-1 file:font-label-caps file:text-[10px] file:text-on-primary-container'

function pick(e: Event, target: { value: File | null }) {
  const input = e.target as HTMLInputElement
  target.value = input.files?.[0] ?? null
}
const pickDocFront = (e: Event) => pick(e, kycDocFrontFile)
const pickDocBack = (e: Event) => pick(e, kycDocBackFile)
const pickSelfie = (e: Event) => pick(e, kycSelfieFile)
const pickRccm = (e: Event) => pick(e, kycRccmDocFile)
const pickNui = (e: Event) => pick(e, kycNuiDocFile)
const pickScien = (e: Event) => pick(e, kycScienDocFile)

async function uploadDocument(file: File, label: string): Promise<string> {
  const form = new FormData()
  form.append('file', file, file.name || label)
  const res = await authedFetch(`${apiBase.value}/console/documents/upload`, {
    method: 'POST',
    body: form,
  })
  if (!res.ok) {
    let msg = `HTTP ${res.status}`
    try {
      const b = await res.json()
      msg = b?.message || b?.error || msg
    } catch { /* ignore */ }
    throw new Error(`${label} — ${msg}`)
  }
  const body = await res.json()
  const data = body?.data ?? body
  if (!data?.file_id) throw new Error(`${label}: file_id missing`)
  return data.file_id as string
}

async function handleSubmit() {
  kycError.value = null
  const isCompany = kycAccountType.value === 'company'

  if (isCompany) {
    if (!kycCompanyName.value.trim()) {
      kycError.value = l('Company name is required.', 'La raison sociale est requise.')
      return
    }
    if (!kycResponsibleName.value.trim()) {
      kycError.value = l('Responsible full name is required.', 'Le nom et prénom du responsable sont requis.')
      return
    }
    if (!kycCompanyEmail.value.trim() || !kycCompanyEmail.value.includes('@')) {
      kycError.value = l('Company email is required.', 'L’e-mail de l’entreprise est requis.')
      return
    }
    if (!kycRccmDocFile.value || !kycNuiDocFile.value || !kycScienDocFile.value) {
      kycError.value = l(
        'Please upload RCCM, NUI and SCIEN/SCIET documents.',
        'Veuillez envoyer les documents RCCM, NUI et SCIEN/SCIET.',
      )
      return
    }
  } else {
    if (!kycFullName.value.trim()) {
      kycError.value = l('Full name is required.', 'Le nom et prénom complets sont requis.')
      return
    }
    if (!kycEmail.value.trim() || !kycEmail.value.includes('@')) {
      kycError.value = l('A valid email address is required.', 'Une adresse e-mail valide est requise.')
      return
    }
    if (!kycDocFrontFile.value || !kycDocBackFile.value) {
      kycError.value = l(
        'Please upload both sides of your ID document.',
        'Veuillez envoyer le recto et le verso de votre pièce d’identité.',
      )
      return
    }
    if (!kycSelfieFile.value) {
      kycError.value = l(
        'A selfie holding your ID document is required.',
        'Une photo selfie tenant votre pièce d’identité est requise.',
      )
      return
    }
  }
  if (!kycAddress.value.trim() || !kycCity.value.trim() || !kycCountry.value.trim()) {
    kycError.value = l('Address, city and country are required.', 'Adresse, ville et pays sont requis.')
    return
  }

  kycSubmitting.value = true
  try {
    kycUploadProgress.value = l('Uploading ID documents…', 'Envoi des pièces d’identité…')
    const documentFrontId = await uploadDocument(kycDocFrontFile.value, l('ID front', 'Recto'))
    const documentBackId = await uploadDocument(kycDocBackFile.value, l('ID back', 'Verso'))

    let selfieFileId: string | undefined
    if (!isCompany) {
      kycUploadProgress.value = l('Uploading selfie…', 'Envoi du selfie…')
      selfieFileId = await uploadDocument(kycSelfieFile.value, l('Selfie', 'Selfie'))
    }

    let companyRccmDocId: string | undefined
    let companyNuiDocId: string | undefined
    let companyScienScietDocId: string | undefined
    if (isCompany) {
      kycUploadProgress.value = l('Uploading company documents…', 'Envoi des documents entreprise…')
      companyRccmDocId = await uploadDocument(kycRccmDocFile.value, 'RCCM')
      companyNuiDocId = await uploadDocument(kycNuiDocFile.value, 'NUI')
      companyScienScietDocId = await uploadDocument(kycScienDocFile.value, 'SCIEN/SCIET')
    }

    kycUploadProgress.value = l('Submitting dossier…', 'Soumission du dossier…')
    await submitKyc({
      account_type: kycAccountType.value,
      document_type: kycDocType.value,
      document_front_id: documentFrontId,
      document_back_id: documentBackId,
      full_name: kycFullName.value.trim() || undefined,
      phone: kycPhone.value.trim() || undefined,
      id_number: kycIdNumber.value.trim() || undefined,
      selfie_file_id: selfieFileId,
      company_name: isCompany ? kycCompanyName.value.trim() : undefined,
      company_reg_number: isCompany && kycRccmNumber.value.trim() ? kycRccmNumber.value.trim() : undefined,
      company_nui_number: isCompany && kycNuiNumber.value.trim() ? kycNuiNumber.value.trim() : undefined,
      company_scien_sciet_number: isCompany && kycScienScietNumber.value.trim() ? kycScienScietNumber.value.trim() : undefined,
      company_email: isCompany && kycCompanyEmail.value.trim() ? kycCompanyEmail.value.trim() : undefined,
      responsible_name: isCompany && kycResponsibleName.value.trim() ? kycResponsibleName.value.trim() : undefined,
      responsible_phone: isCompany && kycResponsiblePhone.value.trim() ? kycResponsiblePhone.value.trim() : undefined,
      company_rccm_doc_id: companyRccmDocId,
      company_nui_doc_id: companyNuiDocId,
      company_scien_sciet_doc_id: companyScienScietDocId,
      address_line1: kycAddress.value.trim(),
      city: kycCity.value.trim(),
      postal_code: kycPostal.value.trim() || undefined,
      country: kycCountry.value.trim(),
    })

    // Reset
    kycFullName.value = ''
    kycPhone.value = ''
    kycEmail.value = ''
    kycIdNumber.value = ''
    kycDocFrontFile.value = null
    kycDocBackFile.value = null
    kycSelfieFile.value = null
    kycCompanyName.value = ''
    kycRccmNumber.value = ''
    kycNuiNumber.value = ''
    kycScienScietNumber.value = ''
    kycResponsibleName.value = ''
    kycResponsiblePhone.value = ''
    kycCompanyEmail.value = ''
    kycRccmDocFile.value = null
    kycNuiDocFile.value = null
    kycScienDocFile.value = null
    kycAddress.value = ''
    kycCity.value = ''
    kycPostal.value = ''
    kycUploadProgress.value = ''

    emit('submitted')
  } catch (e: any) {
    kycError.value = e?.message || l('Failed to submit KYC.', 'Échec de l’envoi du dossier KYC.')
  } finally {
    kycSubmitting.value = false
    kycUploadProgress.value = ''
  }
}
</script>

<template>
  <form class="flex flex-col gap-4" @submit.prevent="handleSubmit">
    <!-- Type de compte -->
    <div class="grid grid-cols-2 gap-2">
      <button
        type="button"
        class="cursor-pointer rounded-lg border px-3 py-2 font-label-md text-label-md transition-colors"
        :class="kycAccountType === 'individual'
          ? 'border-rust-core bg-rust-core/20 font-semibold text-text-primary'
          : 'border-steel-accent bg-code-surface text-text-muted hover:text-text-primary'"
        @click="kycAccountType = 'individual'"
      >{{ l('Individual', 'Particulier') }}</button>
      <button
        type="button"
        class="cursor-pointer rounded-lg border px-3 py-2 font-label-md text-label-md transition-colors"
        :class="kycAccountType === 'company'
          ? 'border-rust-core bg-rust-core/20 font-semibold text-text-primary'
          : 'border-steel-accent bg-code-surface text-text-muted hover:text-text-primary'"
        @click="kycAccountType = 'company'"
      >{{ l('Company', 'Entreprise') }}</button>
    </div>

    <!-- ============ PARTIE PARTICULIER ============ -->
    <template v-if="kycAccountType === 'individual'">
      <div class="rounded bg-surface-container-low px-3 py-1.5 font-label-caps text-[10px] uppercase text-rust-light">
        {{ l('Individual — Identity Details', 'Particulier — Détails d’identité') }}
      </div>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div class="flex flex-col gap-1">
          <label :class="labelClass">{{ l('Full Name *', 'Nom et Prénom complets *') }}</label>
          <input v-model="kycFullName" type="text" required :placeholder="l('Alex Moreau', 'Alex Moreau')" :class="inputClass">
        </div>
        <div class="flex flex-col gap-1">
          <label :class="labelClass">{{ l('Phone *', 'Téléphone *') }}</label>
          <input v-model="kycPhone" type="tel" required placeholder="+237 6XX XX XX XX" :class="inputClass">
        </div>
      </div>
      <div class="flex flex-col gap-1">
        <label :class="labelClass">{{ l('Email Address *', 'Adresse email *') }}</label>
        <input v-model="kycEmail" type="email" required placeholder="alex@acme.dev" :class="inputClass">
      </div>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div class="flex flex-col gap-1">
          <label :class="labelClass">{{ l('ID Document Type *', 'Type de pièce d’identité *') }}</label>
          <select v-model="kycDocType" :class="inputClass">
            <option value="id_card">{{ l('National ID Card', 'Carte nationale d’identité (CNI)') }}</option>
            <option value="passport">{{ l('Passport', 'Passeport') }}</option>
            <option value="driver_license">{{ l('Driver License', 'Permis de conduire') }}</option>
          </select>
        </div>
        <div class="flex flex-col gap-1">
          <label :class="labelClass">{{ l('ID Number *', 'Numéro de la pièce *') }}</label>
          <input v-model="kycIdNumber" type="text" required :placeholder="l('ID document number', 'Numéro de la pièce')" :class="inputClass">
        </div>
      </div>

      <div class="rounded bg-surface-container-low px-3 py-1.5 font-label-caps text-[10px] uppercase text-rust-light">
        {{ l('ID Documents & Selfie (encrypted upload)', 'Documents de la pièce & selfie (envoi chiffré)') }}
      </div>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div class="flex flex-col gap-1">
          <label :class="labelClass">{{ l('ID Front *', 'Document de la pièce (Recto) *') }}</label>
          <input type="file" accept="image/*,.pdf" required :class="fileClass" @change="pickDocFront">
        </div>
        <div class="flex flex-col gap-1">
          <label :class="labelClass">{{ l('ID Back *', 'Document de la pièce (Verso) *') }}</label>
          <input type="file" accept="image/*,.pdf" required :class="fileClass" @change="pickDocBack">
        </div>
        <div class="flex flex-col gap-1 sm:col-span-2">
          <label :class="labelClass">{{ l('Selfie holding your ID *', 'Photo selfie tenant votre pièce d’identité *') }}</label>
          <input type="file" accept="image/*" required :class="fileClass" @change="pickSelfie">
        </div>
      </div>
    </template>

    <!-- ============ PARTIE ENTREPRISE ============ -->
    <template v-else>
      <div class="rounded bg-surface-container-low px-3 py-1.5 font-label-caps text-[10px] uppercase text-rust-light">
        {{ l('Company — Registration Details', 'Entreprise — Détails d’enregistrement') }}
      </div>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div class="flex flex-col gap-1">
          <label :class="labelClass">{{ l('Company Name *', 'Raison sociale *') }}</label>
          <input v-model="kycCompanyName" type="text" required placeholder="Acme SARL" :class="inputClass">
        </div>
        <div class="flex flex-col gap-1">
          <label :class="labelClass">{{ l('RCCM Number *', 'Numéro RCCM *') }}</label>
          <input v-model="kycRccmNumber" type="text" required placeholder="RC/DLA/2026/..." :class="inputClass">
        </div>
        <div class="flex flex-col gap-1">
          <label :class="labelClass">{{ l('NUI Number *', 'Numéro NUI *') }}</label>
          <input v-model="kycNuiNumber" type="text" required :placeholder="l('NUI number', 'Numéro NUI')" :class="inputClass">
        </div>
        <div class="flex flex-col gap-1">
          <label :class="labelClass">{{ l('SCIEN/SCIET Number *', 'Numéro SCIEN/SCIET *') }}</label>
          <input v-model="kycScienScietNumber" type="text" required :placeholder="l('SCIEN/SCIET number', 'Numéro SCIEN/SCIET')" :class="inputClass">
        </div>
      </div>

      <div class="rounded bg-surface-container-low px-3 py-1.5 font-label-caps text-[10px] uppercase text-rust-light">
        {{ l('Legal Representative', 'Représentant légal') }}
      </div>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div class="flex flex-col gap-1">
          <label :class="labelClass">{{ l('Responsible Full Name *', 'Nom et Prénom du responsable *') }}</label>
          <input v-model="kycFullName" type="text" required :placeholder="l('Alex Moreau', 'Alex Moreau')" :class="inputClass">
        </div>
        <div class="flex flex-col gap-1">
          <label :class="labelClass">{{ l('Responsible Phone *', 'Téléphone du responsable *') }}</label>
          <input v-model="kycResponsiblePhone" type="tel" required placeholder="+237 6XX XX XX XX" :class="inputClass">
        </div>
      </div>
      <div class="flex flex-col gap-1">
        <label :class="labelClass">{{ l('Company Email *', 'Adresse email de l’entreprise *') }}</label>
        <input v-model="kycEmail" type="email" required placeholder="contact@acme.com" :class="inputClass">
      </div>

      <div class="rounded bg-surface-container-low px-3 py-1.5 font-label-caps text-[10px] uppercase text-rust-light">
        {{ l('Company Documents (encrypted upload)', 'Documents entreprise (envoi chiffré)') }}
      </div>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div class="flex flex-col gap-1">
          <label :class="labelClass">{{ l('RCCM Document *', 'Document RCCM *') }}</label>
          <input type="file" accept="image/*,.pdf" required :class="fileClass" @change="pickRccm">
        </div>
        <div class="flex flex-col gap-1">
          <label :class="labelClass">{{ l('NUI Document *', 'Document NUI *') }}</label>
          <input type="file" accept="image/*,.pdf" required :class="fileClass" @change="pickNui">
        </div>
        <div class="flex flex-col gap-1">
          <label :class="labelClass">{{ l('SCIEN/SCIET Document *', 'Document SCIEN/SCIET *') }}</label>
          <input type="file" accept="image/*,.pdf" required :class="fileClass" @change="pickScien">
        </div>
      </div>
    </template>

    <!-- ============ ADRESSE COMMUNE ============ -->
    <div class="rounded bg-surface-container-low px-3 py-1.5 font-label-caps text-[10px] uppercase text-rust-light">
      {{ l('Address', 'Adresse') }}
    </div>
    <div class="flex flex-col gap-1">
      <label :class="labelClass">{{ l('Street Address *', 'Adresse *') }}</label>
      <input v-model="kycAddress" type="text" required :placeholder="l('14 Main Street', '14 Rue Principale')" :class="inputClass">
    </div>
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div class="flex flex-col gap-1">
        <label :class="labelClass">{{ l('City *', 'Ville *') }}</label>
        <input v-model="kycCity" type="text" required placeholder="Douala" :class="inputClass">
      </div>
      <div class="flex flex-col gap-1">
        <label :class="labelClass">{{ l('Postal Code', 'Code postal') }}</label>
        <input v-model="kycPostal" type="text" placeholder="00237" :class="inputClass">
      </div>
      <div class="flex flex-col gap-1">
        <label :class="labelClass">{{ l('Country (ISO) *', 'Pays (ISO) *') }}</label>
        <input v-model="kycCountry" type="text" required maxlength="2" placeholder="CG" :class="inputClass">
      </div>
    </div>

    <div v-if="kycError" class="rounded bg-error-container/50 px-3 py-2 font-body-sm text-body-sm text-error">
      {{ kycError }}
    </div>

    <div v-if="kycUploadProgress" class="flex items-center gap-2 rounded bg-surface-container-low px-3 py-2 font-body-sm text-body-sm text-amber-spark">
      <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-spark" />
      {{ kycUploadProgress }}
    </div>

    <div class="flex justify-end pt-1">
      <button
        type="submit"
        :disabled="kycSubmitting"
        class="cursor-pointer rounded-lg bg-rust-core px-4 py-2 font-label-md text-label-md font-semibold text-on-primary-container transition-colors hover:bg-rust-light disabled:opacity-50"
      >
        {{ kycSubmitting ? l('Submitting dossier…', 'Soumission du dossier…') : l('Submit KYC Dossier', 'Soumettre le dossier KYC') }}
      </button>
    </div>
  </form>
</template>
