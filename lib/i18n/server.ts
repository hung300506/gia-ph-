import type { TranslationValues } from './interpolate'
import {
  defaultLocale,
  getMessages,
  translate,
  type Locale,
  type TranslationKey
} from './messages'

export async function getServerLocale(): Promise<Locale> {
  return defaultLocale
}

export async function getServerTranslations() {
  const locale = await getServerLocale()
  const dictionary = getMessages(locale)

  return {
    locale,
    dictionary,
    t: (key: TranslationKey, values?: TranslationValues) =>
      translate(locale, key, values)
  }
}
