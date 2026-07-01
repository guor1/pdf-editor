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

  // Set pixel buffer size
  canvas.width = viewport.width
  canvas.height = viewport.height

  // Set CSS display size to match — otherwise canvas defaults to 300×150
  canvas.style.width = viewport.width + 'px'
  canvas.style.height = viewport.height + 'px'

  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context not available')

  console.log('[pdfRenderer] Rendering page', pageNum, 'at', viewport.width, 'x', viewport.height)

  await page.render({
    canvasContext: ctx,
    viewport,
  }).promise

  console.log('[pdfRenderer] Page rendered successfully')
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
