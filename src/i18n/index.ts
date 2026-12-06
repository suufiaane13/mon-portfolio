import { en } from './locales/en'
import { fr } from './locales/fr'
import type { Locale, Translations } from './types'

export const defaultLocale: Locale = 'fr'

export const localeLabels: Record<Locale, string> = {
  fr: 'FR',
  en: 'EN',
}

export const dictionaries: Record<Locale, Translations> = {
  fr,
  en,
}

export type { Locale, Translations }
