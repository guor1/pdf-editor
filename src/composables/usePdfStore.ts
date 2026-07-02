import { reactive, readonly } from 'vue'
import type { PdfStoreState } from '@/types'
import type { PDFDocument } from 'pdf-lib'

const state = reactive<PdfStoreState>({
  pdfDoc: null,
  pdfJsVersion: 0,
  pdfBuffer: null,
  pageCount: 0,
  currentPage: 1,
  fileName: '',
  isLoaded: false,
  isDirty: false,
})

export function usePdfStore() {
  function setPdfDoc(doc: PDFDocument) {
    state.pdfDoc = doc
    state.pageCount = doc.getPageCount()
    state.isLoaded = true
    state.currentPage = 1
  }

  function setPdfJsDoc(_doc: unknown) {
    // The actual PDFDocumentProxy must stay OUTSIDE Vue reactivity because
    // pdfjs-dist v4 uses WeakMap-based private fields that break when `this`
    // points to a Vue Proxy instead of the original object.
    state.pdfJsVersion++
  }

  function setPdfBuffer(buffer: ArrayBuffer) {
    state.pdfBuffer = buffer
  }

  function setFileName(name: string) {
    state.fileName = name
  }

  function setCurrentPage(page: number) {
    if (page >= 1 && page <= state.pageCount) {
      state.currentPage = page
    }
  }

  function nextPage() {
    if (state.currentPage < state.pageCount) {
      state.currentPage++
    }
  }

  function prevPage() {
    if (state.currentPage > 1) {
      state.currentPage--
    }
  }

  function markDirty() {
    state.isDirty = true
  }

  function reset() {
    state.pdfDoc = null
    state.pdfJsVersion = 0
    state.pdfBuffer = null
    state.pageCount = 0
    state.currentPage = 1
    state.fileName = ''
    state.isLoaded = false
    state.isDirty = false
  }

  return {
    state: readonly(state) as PdfStoreState,
    setPdfDoc,
    setPdfJsDoc,
    setPdfBuffer,
    setFileName,
    setCurrentPage,
    nextPage,
    prevPage,
    markDirty,
    reset,
  }
}
