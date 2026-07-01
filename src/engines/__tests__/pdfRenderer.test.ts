import { describe, it, expect } from 'vitest'

describe('pdfRenderer', () => {
  it('should have loadDocument as a function', async () => {
    const { loadDocument } = await import('../pdfRenderer')
    expect(typeof loadDocument).toBe('function')
  })

  it('should have renderPage as a function', async () => {
    const { renderPage } = await import('../pdfRenderer')
    expect(typeof renderPage).toBe('function')
  })

  it('should have destroyDocument as a function', async () => {
    const { destroyDocument } = await import('../pdfRenderer')
    expect(typeof destroyDocument).toBe('function')
  })
})
