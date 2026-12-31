import type { Metadata, Viewport } from 'next'

import { I18nProvider } from '@/lib/i18n/I18nProvider'
import { getMessages } from '@/lib/i18n/messages'
import { getServerLocale, getServerTranslations } from '@/lib/i18n/server'
import { rootMetadata } from '@/lib/metadata'

import RootDocument from './RootDocument'

export const viewport: Viewport = {
  themeColor: '#f4f5f7'
}

export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getServerTranslations()
  return rootMetadata({
    description: t('landingDescription'),
    locale
  })
}

// The web's root layout: the language comes from the `locale` cookie, and only its
// dictionary is sent to the browser.
export default async function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode
}>) {
  const locale = await getServerLocale()

  return (
    <RootDocument lang={locale}>
      <I18nProvider initialLocale={locale} messages={getMessages(locale)}>
        {children}
      </I18nProvider>
    </RootDocument>
  )
}
