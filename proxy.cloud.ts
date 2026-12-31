import { type NextRequest } from 'next/server'

import { updateSession } from '@/connectors/cloud/middleware'
import { defaultLocale } from '@/lib/i18n/locales'

const LOCALE_COOKIE = 'locale'

export async function proxy(request: NextRequest) {
  // Vietnamese-only site: always ensure the locale cookie stays Vietnamese.
  const needsVietnameseCookie = request.cookies.get(LOCALE_COOKIE)?.value !== defaultLocale
  if (needsVietnameseCookie) request.cookies.set(LOCALE_COOKIE, defaultLocale)

  const response = await updateSession(request)

  if (needsVietnameseCookie) {
    response.cookies.set(LOCALE_COOKIE, defaultLocale, {
      path: '/',
      maxAge: 31536000,
      sameSite: 'lax'
    })
  }
  return response
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - robots.txt, sitemap.xml (public, no session needed)
     * Feel free to modify this pattern to include more paths.
     */
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'
  ]
}
