import { reactive, readonly } from 'vue'
import type { FileStoreState } from '@/types'
import { usePdfStore } from './usePdfStore'
import { useEditorStore } from './useEditorStore'
import { useCanvasStore } from './useCanvasStore'
import { loadDoc, saveDoc, mergePdfs, splitPdf, setPassword, getPageCount } from '@/engines/pdfEditor'
import { loadDocument, destroyDocument } from '@/engines/pdfRenderer'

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
      console.log('[useFileStore] pdfjs-dist loaded, setting pdfJsDoc')
      pdfStore.setPdfJsDoc(pdfJsDoc)
      console.log('[useFileStore] pdfJsDoc set, load complete')

      editorStore.reset()
    } catch (e) {
      console.error('[useFileStore] Load error:', e)
      state.error = e instanceof Error ? e.message : '无法加载 PDF 文件'
      canvasStore.setRenderError(state.error)
    } finally {
      state.isProcessing = false
    }
  }

  async function saveCurrentPdf(): Promise<void> {
    const doc = pdfStore.state.pdfDoc
    if (!doc) {
      state.error = '没有已加载的文档'
      return
    }

    state.isProcessing = true
    state.error = null

    try {
      const bytes = await saveDoc(doc)
      const blob = new Blob([bytes], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = pdfStore.state.fileName || 'edited.pdf'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (e) {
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
