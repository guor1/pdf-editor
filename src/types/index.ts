import type { PDFDocument } from 'pdf-lib'

// ---- Tool types ----

export type EditorTool = 'cursor' | 'text' | 'image' | 'watermark'

// ---- Element types ----

export interface TextElement {
  id: string
  type: 'text'
  page: number
  x: number
  y: number
  text: string
  fontSize: number
  color: string
  backgroundColor: string
  bold: boolean
  rotation: number
  width: number
  height: number
}

export interface ImageElement {
  id: string
  type: 'image'
  page: number
  x: number
  y: number
  dataUrl: string
  width: number
  height: number
  rotation: number
}

export interface WatermarkElement {
  id: string
  type: 'watermark'
  text?: string
  dataUrl?: string
  opacity: number
  rotation: number
  isGlobal: boolean
}

export type PlacedElement = TextElement | ImageElement | WatermarkElement

// ---- PDF Store ----

export interface PdfStoreState {
  pdfDoc: PDFDocument | null
  /** Incremented each time a new pdfjs-dist document is loaded.
   *  The actual PDFDocumentProxy is stored outside Vue reactivity (WeakMap compat). */
  pdfJsVersion: number
  pdfBuffer: ArrayBuffer | null
  pageCount: number
  currentPage: number
  fileName: string
  isLoaded: boolean
  isDirty: boolean
}

// ---- Editor Store ----

export interface EditorStoreState {
  activeTool: EditorTool
  elements: PlacedElement[]
  selectedElementId: string | null
  editingTextId: string | null
  zoom: number
}

// ---- Canvas Store ----

export type DisplayMode = 'fit' | 'original'

export interface CanvasStoreState {
  canvasWidth: number
  canvasHeight: number
  isRendering: boolean
  renderError: string | null
  scale: number
  displayMode: DisplayMode
}

// ---- File Store ----

export interface FileStoreState {
  isProcessing: boolean
  error: string | null
}

// ---- Page rotation ----

export type PageRotation = 0 | 90 | 180 | 270

// ---- Merge item ----

export interface MergeItem {
  id: string
  file: File
  pageCount: number
}
