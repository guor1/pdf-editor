import type { PDFDocument } from 'pdf-lib'
import type { PDFDocumentProxy } from 'pdfjs-dist'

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
  pdfJsDoc: PDFDocumentProxy | null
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
  zoom: number
}

// ---- Canvas Store ----

export interface CanvasStoreState {
  canvasWidth: number
  canvasHeight: number
  isRendering: boolean
  renderError: string | null
  scale: number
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
