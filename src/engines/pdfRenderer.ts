import * as pdfjsLib from 'pdfjs-dist'
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist'

// Use the bundled worker
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString()

let currentDoc: PDFDocumentProxy | null = null

export async function loadDocument(buffer: ArrayBuffer): Promise<PDFDocumentProxy> {
  if (currentDoc) {
    currentDoc.destroy()
  }
  currentDoc = await pdfjsLib.getDocument({ data: buffer.slice(0) }).promise
  return currentDoc
}

export async function renderPage(
  doc: PDFDocumentProxy,
  pageNum: number,
  canvas: HTMLCanvasElement,
  scale: number = 1.5
): Promise<void> {
  const page: PDFPageProxy = await doc.getPage(pageNum)
  const viewport = page.getViewport({ scale })

  canvas.width = viewport.width
  canvas.height = viewport.height

  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context not available')

  await page.render({
    canvasContext: ctx,
    viewport,
  }).promise
}

export async function getPageViewport(
  doc: PDFDocumentProxy,
  pageNum: number,
  scale: number = 1.5
) {
  const page = await doc.getPage(pageNum)
  return page.getViewport({ scale })
}

export function destroyDocument(): void {
  if (currentDoc) {
    currentDoc.destroy()
    currentDoc = null
  }
}
