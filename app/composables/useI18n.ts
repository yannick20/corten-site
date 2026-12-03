import { messages, type Locale, type MessageKey } from '~/i18n/messages'

function detectInitialLocale(): Locale {
  if (import.meta.server) {
    const headers = useRequestHeaders(['accept-language'])
    const accept = headers['accept-language']?.toLowerCase() ?? ''
    if (accept.startsWith('fr') || accept.includes(',fr')) {
      return 'fr'
    }
    return 'en'
  }
  if (import.meta.client && typeof navigator !== 'undefined') {
    if (navigator.language?.toLowerCase().startsWith('fr')) {
      return 'fr'
    }
  }
  return 'en'
}

export function useI18n() {
  const cookie = useCookie<Locale>('corten-lang', {
    default: detectInitialLocale,
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
    path: '/',
  })

  const locale = computed<Locale>({
    get: () => (cookie.value === 'fr' ? 'fr' : 'en'),
    set: (val) => {
      cookie.value = val
    },
  })

  const isFr = computed(() => locale.value === 'fr')

  function setLocale(next: Locale) {
    cookie.value = next
  }

  function toggleLocale() {
    cookie.value = locale.value === 'fr' ? 'en' : 'fr'
  }

  function t(key: MessageKey): string {
    return messages[locale.value][key] ?? messages.en[key]
  }

  /** Inline helper for bilingual strings/objects/arrays without duplicating keys. */
  function l<T>(en: T, fr: T): T {
    return locale.value === 'fr' ? fr : en
  }

  return {
    locale,
    isFr,
    setLocale,
    toggleLocale,
    t,
    l,
  }
}
