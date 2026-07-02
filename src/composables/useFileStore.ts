import { reactive, readonly, toRaw } from 'vue'
import type { FileStoreState } from '@/types'
import { usePdfStore } from './usePdfStore'
import { useEditorStore } from './useEditorStore'
import { useCanvasStore } from './useCanvasStore'
import { loadDoc, saveDoc, mergePdfs, splitPdf, setPassword, getPageCount, getPageSize, addTextToPage, addImageToPage, addTextWatermark, addImageWatermark } from '@/engines/pdfEditor'
import { loadDocument, destroyDocument } from '@/engines/pdfRenderer'
import type { PDFDocument } from 'pdf-lib'

const state = reactive<FileStoreState>({
  isProcessing: false,
  error: null,
})

export function useFileStore() {
  const pdfStore = usePdfStore()
  const editorStore = useEditorStore()
  const canvasStore = useCanvasStore()

  async function loadPdf(file: File): Promise<void> {
    state.isProcessing = true
    state.error = null

    try {
      console.log('[useFileStore] Loading PDF:', file.name)
      const buffer = await file.arrayBuffer()

      const pdfDoc = await loadDoc(buffer)
      console.log('[useFileStore] pdf-lib loaded, pages:', pdfDoc.getPageCount())
      pdfStore.setPdfDoc(pdfDoc)
      pdfStore.setPdfBuffer(buffer)
      pdfStore.setFileName(file.name)

      console.log('[useFileStore] Loading pdfjs-dist document...')
      const pdfJsDoc = await loadDocument(buffer)
      console.log('[useFileStore] pdfjs-dist loaded, notifying store')
      pdfStore.setPdfJsDoc(pdfJsDoc)
      console.log('[useFileStore] pdfJsVersion bumped, load complete')

      editorStore.reset()
    } catch (e) {
      console.error('[useFileStore] Load error:', e)
      state.error = e instanceof Error ? e.message : '无法加载 PDF 文件'
      canvasStore.setRenderError(state.error)
    } finally {
      state.isProcessing = false
    }
  }

  /** Write all editor overlay elements into the pdf-lib document.
   *  Coordinates are converted from screen pixels (at render scale) to PDF points. */
  async function applyElementsToPdf(doc: PDFDocument): Promise<void> {
    const elements = editorStore.state.elements
    if (elements.length === 0) return

    const renderScale = canvasStore.state.scale || 1.2
    const pageCount = doc.getPageCount()

    for (const el of elements) {
      if (el.type === 'watermark') {
        if (el.text !== undefined) {
          await addTextWatermark(doc, el.text, el.opacity, el.rotation)
        } else if (el.dataUrl) {
          await addImageWatermark(doc, el.dataUrl, el.opacity, el.rotation)
        }
        continue
      }

      const pageIndex = (el as any).page - 1
      if (pageIndex < 0 || pageIndex >= pageCount) continue

      const { height: pageHeight } = getPageSize(doc, pageIndex)

      // Convert screen coordinates (at fit-scale) → PDF points (scale 1.0)
      const pdfX = el.x / renderScale
      const pdfY = el.y / renderScale

      if (el.type === 'text') {
        await addTextToPage(
          doc, pageIndex, el.text,
          pdfX, pdfY,
          el.fontSize / renderScale,
          el.color, el.bold, el.rotation, pageHeight,
          (el as any).backgroundColor,
          (el as any).width / renderScale
        )
      } else if (el.type === 'image') {
        await addImageToPage(
          doc, pageIndex, el.dataUrl,
          pdfX, pdfY,
          el.width / renderScale,
          el.height / renderScale,
          el.rotation, pageHeight
        )
      }
    }
  }

  async function saveCurrentPdf(): Promise<void> {
    // CRITICAL: Use toRaw() to get the original pdf-lib PDFDocument.
    // Vue's reactive/readonly proxies break pdf-lib's internal object-graph
    // traversal during save() — identity checks fail on proxied objects.
    const doc = toRaw(pdfStore.state.pdfDoc) as PDFDocument | null
    if (!doc) {
      state.error = '没有已加载的文档'
      return
    }

    state.isProcessing = true
    state.error = null

    try {
      console.log('[useFileStore] Saving PDF with', editorStore.state.elements.length, 'elements')
      await applyElementsToPdf(doc)

      const bytes = await saveDoc(doc)
      console.log('[useFileStore] PDF saved, size:', bytes.length, 'bytes')

      // Safe buffer extraction via Blob — avoids byteOffset issues
      const blob = new Blob([bytes], { type: 'application/pdf' })
      const buffer = await blob.arrayBuffer()

      // Reload both pdf-lib and pdfjs-dist so the canvas reflects the baked-in elements
      const pdfDoc = await loadDoc(buffer)
      pdfStore.setPdfDoc(pdfDoc)
      pdfStore.setPdfBuffer(buffer)

      const pdfJsDoc = await loadDocument(buffer)
      pdfStore.setPdfJsDoc(pdfJsDoc)

      // Clear editor overlay elements (they're now part of the PDF)
      editorStore.reset()

      // Trigger browser download
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = pdfStore.state.fileName || 'edited.pdf'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (e) {
      console.error('[useFileStore] Save error:', e)
      state.error = e instanceof Error ? e.message : '无法保存 PDF'
    } finally {
      state.isProcessing = false
    }
  }

  async function mergeMultiplePdfs(files: File[]): Promise<void> {
    state.isProcessing = true
    state.error = null

    try {
      const mergedDoc = await mergePdfs(files)
      const bytes = await mergedDoc.save()
      const buffer = bytes.buffer.slice(0) as ArrayBuffer

      pdfStore.setPdfDoc(mergedDoc)
      pdfStore.setPdfBuffer(buffer)
      pdfStore.setFileName('merged.pdf')

      const pdfJsDoc = await loadDocument(buffer)
      pdfStore.setPdfJsDoc(pdfJsDoc)
      editorStore.reset()
    } catch (e) {
      state.error = e instanceof Error ? e.message : '合并 PDF 失败'
    } finally {
      state.isProcessing = false
    }
  }

  async function splitCurrentPdf(startPage: number, endPage: number): Promise<void> {
    const doc = pdfStore.state.pdfDoc
    if (!doc) {
      state.error = '没有已加载的文档'
      return
    }

    state.isProcessing = true
    state.error = null

    try {
      const newDoc = await splitPdf(doc, startPage, endPage)
      const bytes = await newDoc.save()
      const buffer = bytes.buffer.slice(0) as ArrayBuffer

      pdfStore.setPdfDoc(newDoc)
      pdfStore.setPdfBuffer(buffer)
      pdfStore.setFileName(`split_${startPage}-${endPage}.pdf`)

      const pdfJsDoc = await loadDocument(buffer)
      pdfStore.setPdfJsDoc(pdfJsDoc)
      editorStore.reset()
    } catch (e) {
      state.error = e instanceof Error ? e.message : '拆分 PDF 失败'
    } finally {
      state.isProcessing = false
    }
  }

  async function setDocPassword(userPwd?: string, ownerPwd?: string): Promise<void> {
    const doc = pdfStore.state.pdfDoc
    if (!doc) {
      state.error = '没有已加载的文档'
      return
    }

    // Store password info for later use when saving
    const result = setPassword(doc, userPwd, ownerPwd)
    if (result) {
      pdfStore.markDirty()
      // Store passwords in pdfStore for saveDoc later
      ;(pdfStore as any)._passwords = result
    }
  }

  function clearError() {
    state.error = null
  }

  function reset() {
    state.isProcessing = false
    state.error = null
  }

  return {
    state: readonly(state) as FileStoreState,
    loadPdf,
    saveCurrentPdf,
    mergeMultiplePdfs,
    splitCurrentPdf,
    setDocPassword,
    clearError,
    reset,
  }
}
