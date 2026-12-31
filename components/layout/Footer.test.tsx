import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'

import Footer from '@/components/layout/Footer'

test('the footer is hidden', () => {
  const html = renderToStaticMarkup(<Footer />)
  expect(html).toBe('')
})
