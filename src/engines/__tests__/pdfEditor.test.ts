import { describe, it, expect } from 'vitest'
import { PDFDocument } from 'pdf-lib'

describe('pdfEditor', () => {
  it('loadDoc should load a PDF from buffer', async () => {
    const { loadDoc } = await import('../pdfEditor')
    const doc = await PDFDocument.create()
    doc.addPage([612, 792])
    const bytes = await doc.save()
    const loaded = await loadDoc(bytes.buffer)
    expect(loaded.getPageCount()).toBe(1)
  })

  it('getPageCount returns correct count', async () => {
    const { loadDoc, getPageCount } = await import('../pdfEditor')
    const doc = await PDFDocument.create()
    doc.addPage([612, 792])
    doc.addPage([612, 792])
    const bytes = await doc.save()
    const loaded = await loadDoc(bytes.buffer)
    expect(getPageCount(loaded)).toBe(2)
  })

  it('removePage removes a page', async () => {
    const { loadDoc, removePage, getPageCount } = await import('../pdfEditor')
    const doc = await PDFDocument.create()
    doc.addPage([612, 792])
    doc.addPage([612, 792])
    const bytes = await doc.save()
    const loaded = await loadDoc(bytes.buffer)
    removePage(loaded, 0)
    expect(getPageCount(loaded)).toBe(1)
  })

  it('saveDoc returns Uint8Array', async () => {
    const { loadDoc, saveDoc } = await import('../pdfEditor')
    const doc = await PDFDocument.create()
    doc.addPage([612, 792])
    const bytes = await doc.save()
    const loaded = await loadDoc(bytes.buffer)
    const saved = await saveDoc(loaded)
    expect(saved).toBeInstanceOf(Uint8Array)
    expect(saved.length).toBeGreaterThan(0)
  })
})
