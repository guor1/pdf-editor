import * as pdfjsLib from 'pdfjs-dist'
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist'

// Use the bundled worker
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString()

let currentDoc: PDFDocumentProxy | null = null
let currentRenderTask: ReturnType<PDFPageProxy['render']> | null = null

export async function loadDocument(buffer: ArrayBuffer): Promise<PDFDocumentProxy> {
  if (currentDoc) {
    currentDoc.destroy()
  }
  currentDoc = await pdfjsLib.getDocument({ data: buffer.slice(0) }).promise
  return currentDoc
}

/** Cancel any in-progress render operation. Call before starting a new render. */
export function cancelRender(): void {
  if (currentRenderTask) {
    currentRenderTask.cancel()
    currentRenderTask = null
  }
}

export async function renderPage(
  doc: PDFDocumentProxy,
  pageNum: number,
  canvas: HTMLCanvasElement,
  scale: number = 1.5
): Promise<void> {
  // Cancel any previous render still running on this canvas
  cancelRender()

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

  currentRenderTask = page.render({
    canvasContext: ctx,
    viewport,
  })

  try {
    await currentRenderTask.promise
    console.log('[pdfRenderer] Page rendered successfully')
  } finally {
    currentRenderTask = null
  }
}

export async function getPageViewport(
  doc: PDFDocumentProxy,
  pageNum: number,
  scale: number = 1.5
) {
  const page = await doc.getPage(pageNum)
  return page.getViewport({ scale })
}

/** Get unscaled page dimensions (at scale 1.0). Used for fit-to-screen calculation. */
export async function getPageDimensions(
  doc: PDFDocumentProxy,
  pageNum: number
): Promise<{ width: number; height: number }> {
  const page = await doc.getPage(pageNum)
  const vp = page.getViewport({ scale: 1.0 })
  return { width: vp.width, height: vp.height }
}

/** Get the current PDF document WITHOUT wrapping it in Vue reactivity.
 *  pdfjs-dist v4 uses WeakMap-based private fields that break when `this` is a Proxy. */
export function getCurrentDoc(): PDFDocumentProxy | null {
  return currentDoc
}

export function destroyDocument(): void {
  if (currentDoc) {
    currentDoc.destroy()
    currentDoc = null
  }
}
