# PDF Editor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a pure frontend PDF editor with Vue 3 + TypeScript + Tailwind CSS + pdf-lib + pdfjs-dist that runs entirely in the browser.

**Architecture:** Dual-engine design — pdf-lib handles all PDF mutations in memory, pdfjs-dist renders pages to Canvas. Four composables manage state. Three-panel layout (left toolbar + central canvas + right property panel).

**Tech Stack:** Vue 3.5+ (Composition API), TypeScript 5.6+, Tailwind CSS 3.x, Vite 6.x, pdfjs-dist 4.x, pdf-lib 1.17, Vitest for tests.

---

### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`, `tsconfig.json`, `tsconfig.node.json`, `vite.config.ts`, `tailwind.config.js`, `postcss.config.js`, `index.html`, `src/main.ts`, `src/App.vue`, `src/styles/main.css`, `src/vite-env.d.ts`

- [ ] **Step 1: Initialize package.json**

```bash
mkdir -p src/components src/composables src/engines src/types src/styles src/dialogs
```

Write `package.json`:

```json
{
  "name": "pdf-editor",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vue-tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "pdf-lib": "^1.17.1",
    "pdfjs-dist": "^4.9.155",
    "vue": "^3.5.13"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^5.2.1",
    "@vue/tsconfig": "^0.7.0",
    "autoprefixer": "^10.4.20",
    "postcss": "^8.4.49",
    "tailwindcss": "^3.4.17",
    "typescript": "~5.6.3",
    "vite": "^6.0.5",
    "vitest": "^2.1.8",
    "vue-tsc": "^2.2.0"
  }
}
```

- [ ] **Step 2: Install dependencies**

```bash
npm install
```

- [ ] **Step 3: Write config files**

Write `tsconfig.json`:

```json
{
  "files": [],
  "references": [
    { "path": "./tsconfig.node.json" }
  ],
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "module": "ESNext",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "preserve",
    "strict": true,
    "noUnusedLocals": false,
    "noUnusedParameters": false,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    }
  }
}
```

Write `tsconfig.node.json`:

```json
{
  "extends": "@vue/tsconfig/tsconfig.dom.json",
  "include": ["vite.config.*", "src/**/*", "src/**/*.vue"],
  "compilerOptions": {
    "composite": true,
    "types": ["node"]
  }
}
```

Write `vite.config.ts`:

```ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  optimizeDeps: {
    exclude: ['pdfjs-dist'],
  },
})
```

Write `tailwind.config.js`:

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        border: '#e2e8f0',
        'panel-bg': '#f8f9fa',
        'canvas-bg': '#e2e8f0',
        'toolbar-bg': '#1e293b',
      },
    },
  },
  plugins: [],
}
```

Write `postcss.config.js`:

```js
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

- [ ] **Step 4: Write entry files**

Write `index.html`:

```html
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>PDF Editor</title>
  </head>
  <body class="m-0 p-0 overflow-hidden">
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

Write `src/main.ts`:

```ts
import { createApp } from 'vue'
import App from './App.vue'
import './styles/main.css'

createApp(App).mount('#app')
```

Write `src/App.vue`:

```vue
<script setup lang="ts">
</script>

<template>
  <div class="h-screen w-screen flex flex-col bg-white text-slate-700">
    <h1 class="p-4 text-lg font-bold">PDF Editor</h1>
  </div>
</template>
```

Write `src/styles/main.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body, #app {
  height: 100%;
  width: 100%;
  overflow: hidden;
}
```

Write `src/vite-env.d.ts`:

```ts
/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}
```

- [ ] **Step 5: Verify dev server starts**

```bash
npm run dev
```

Expected: Vite dev server starts on localhost:5173, page shows "PDF Editor" heading.

- [ ] **Step 6: Commit**

```bash
git init
git add -A
git commit -m "feat: scaffold Vite + Vue 3 + TypeScript + Tailwind project"
```

---

### Task 2: Type Definitions

**Files:**
- Create: `src/types/index.ts`

- [ ] **Step 1: Write all type definitions**

Write `src/types/index.ts`:

```ts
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
```

- [ ] **Step 2: Verify types compile**

```bash
npx vue-tsc --noEmit
```

Expected: No TypeScript errors (only "no outputs" for empty project is expected).

- [ ] **Step 3: Commit**

```bash
git add src/types/index.ts
git commit -m "feat: add TypeScript type definitions"
```

---

### Task 3: PDF Render Engine (pdfjs-dist wrapper)

**Files:**
- Create: `src/engines/pdfRenderer.ts`
- Create: `src/engines/__tests__/pdfRenderer.test.ts`

- [ ] **Step 1: Write pdfRenderer engine**

Write `src/engines/pdfRenderer.ts`:

```ts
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
  currentDoc = await pdfjsLib.getDocument({ data: buffer.slice() }).promise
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
```

- [ ] **Step 2: Write unit test for render engine**

Write `src/engines/__tests__/pdfRenderer.test.ts`:

```ts
import { describe, it, expect, beforeEach } from 'vitest'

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
```

- [ ] **Step 3: Run tests**

```bash
npx vitest run
```

Expected: 3 tests pass.

- [ ] **Step 4: Commit**

```bash
git add src/engines/pdfRenderer.ts src/engines/__tests__/
git commit -m "feat: add PDF render engine with pdfjs-dist"
```

---

### Task 4: PDF Edit Engine (pdf-lib wrapper)

**Files:**
- Create: `src/engines/pdfEditor.ts`
- Create: `src/engines/__tests__/pdfEditor.test.ts`

- [ ] **Step 1: Write pdfEditor engine**

Write `src/engines/pdfEditor.ts`:

```ts
import { PDFDocument, rgb, StandardFonts, degrees } from 'pdf-lib'
import type { PDFPage, PDFFont } from 'pdf-lib'
import type { PageRotation } from '@/types'

const _embeddedFonts = new Map<string, PDFFont>()

async function _getOrEmbedFont(doc: PDFDocument, bold: boolean): Promise<PDFFont> {
  const key = bold ? 'Helvetica-Bold' : 'Helvetica'
  if (_embeddedFonts.has(key)) return _embeddedFonts.get(key)!
  const font = await doc.embedFont(bold ? StandardFonts.HelveticaBold : StandardFonts.Helvetica)
  _embeddedFonts.set(key, font)
  return font
}

function _hexToRgb(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16) / 255
  const g = parseInt(hex.slice(3, 5), 16) / 255
  const b = parseInt(hex.slice(5, 7), 16) / 255
  return { r, g, b }
}

export async function loadDoc(buffer: ArrayBuffer): Promise<PDFDocument> {
  _embeddedFonts.clear()
  return PDFDocument.load(buffer, { ignoreEncryption: true })
}

// ---- Text operations ----

export async function addTextToPage(
  doc: PDFDocument,
  pageIndex: number,
  text: string,
  x: number,
  y: number,
  fontSize: number,
  colorHex: string,
  bold: boolean,
  rotation: number,
  pageHeight: number
): Promise<void> {
  const pages = doc.getPages()
  if (pageIndex < 0 || pageIndex >= pages.length) return

  const page = pages[pageIndex]
  const font = await _getOrEmbedFont(doc, bold)
  const { r, g, b } = _hexToRgb(colorHex)

  // Adjust y: pdf-lib origin is bottom-left, our UI origin is top-left
  const pdfY = pageHeight - y - fontSize

  page.drawText(text, {
    x,
    y: pdfY,
    size: fontSize,
    font,
    color: rgb(r, g, b),
    rotate: degrees(rotation),
  })
}

// ---- Image operations ----

export async function addImageToPage(
  doc: PDFDocument,
  pageIndex: number,
  dataUrl: string,
  x: number,
  y: number,
  width: number,
  height: number,
  rotation: number,
  pageHeight: number
): Promise<void> {
  const pages = doc.getPages()
  if (pageIndex < 0 || pageIndex >= pages.length) return

  const page = pages[pageIndex]
  const pdfY = pageHeight - y - height

  let image
  if (dataUrl.startsWith('data:image/png')) {
    image = await doc.embedPng(dataUrl)
  } else if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) {
    image = await doc.embedJpg(dataUrl)
  } else {
    // Attempt PNG by default
    image = await doc.embedPng(dataUrl)
  }

  page.drawImage(image, {
    x,
    y: pdfY,
    width,
    height,
    rotate: degrees(rotation),
  })
}

// ---- Watermark operations ----

export async function addTextWatermark(
  doc: PDFDocument,
  text: string,
  opacity: number,
  rotation: number
): Promise<void> {
  const pages = doc.getPages()
  const font = await _getOrEmbedFont(doc, false)
  const color = rgb(0, 0, 0)

  for (const page of pages) {
    const { width, height } = page.getSize()
    page.drawText(text, {
      x: width / 2 - text.length * 4,
      y: height / 2,
      size: 48,
      font,
      color,
      opacity,
      rotate: degrees(rotation),
    })
  }
}

export async function addImageWatermark(
  doc: PDFDocument,
  dataUrl: string,
  opacity: number,
  rotation: number
): Promise<void> {
  const pages = doc.getPages()
  const image = dataUrl.startsWith('data:image/png')
    ? await doc.embedPng(dataUrl)
    : await doc.embedJpg(dataUrl)

  for (const page of pages) {
    const { width, height } = page.getSize()
    page.drawImage(image, {
      x: width / 2 - 100,
      y: height / 2 - 100,
      width: 200,
      height: 200,
      opacity,
      rotate: degrees(rotation),
    })
  }
}

// ---- Page operations ----

export function rotatePage(doc: PDFDocument, pageIndex: number, rotation: PageRotation): void {
  const pages = doc.getPages()
  if (pageIndex < 0 || pageIndex >= pages.length) return
  const page = pages[pageIndex]
  const current = page.getRotation().angle
  page.setRotation(degrees(current + rotation))
}

export function removePage(doc: PDFDocument, pageIndex: number): void {
  doc.removePage(pageIndex)
}

export function reorderPages(doc: PDFDocument, fromIndex: number, toIndex: number): void {
  const pages = doc.getPages()
  if (fromIndex < 0 || fromIndex >= pages.length) return
  if (toIndex < 0 || toIndex >= pages.length) return
  const page = pages[fromIndex]
  doc.removePage(fromIndex)
  doc.insertPage(toIndex, page)
}

// ---- Merge / Split ----

export async function mergePdfs(files: File[]): Promise<PDFDocument> {
  const mergedDoc = await PDFDocument.create()

  for (const file of files) {
    const buffer = await file.arrayBuffer()
    const doc = await PDFDocument.load(buffer)
    const copiedPages = await mergedDoc.copyPages(doc, doc.getPageIndices())
    copiedPages.forEach((page) => mergedDoc.addPage(page))
  }

  return mergedDoc
}

export async function splitPdf(
  sourceDoc: PDFDocument,
  startPage: number,
  endPage: number
): Promise<PDFDocument> {
  const newDoc = await PDFDocument.create()
  const pageCount = sourceDoc.getPageCount()

  if (startPage < 1 || endPage > pageCount || startPage > endPage) {
    throw new Error(`Invalid page range: ${startPage}-${endPage}. Document has ${pageCount} pages.`)
  }

  const indices = Array.from({ length: endPage - startPage + 1 }, (_, i) => startPage - 1 + i)
  const copiedPages = await newDoc.copyPages(sourceDoc, indices)
  copiedPages.forEach((page) => newDoc.addPage(page))

  return newDoc
}

// ---- Password ----

export async function setPassword(
  doc: PDFDocument,
  userPassword?: string,
  ownerPassword?: string
): Promise<void> {
  doc.setTitle(doc.getTitle() ?? '')
  // pdf-lib encryption: we save with passwords
  // The actual encryption happens on save
  // Store passwords for later use in save
  ;(doc as any)._userPassword = userPassword
  ;(doc as any)._ownerPassword = ownerPassword
}

// ---- Save ----

export async function saveDoc(doc: PDFDocument): Promise<Uint8Array> {
  const userPassword = (doc as any)._userPassword as string | undefined
  const ownerPassword = (doc as any)._ownerPassword as string | undefined

  if (userPassword || ownerPassword) {
    return doc.save({
      userPassword: userPassword || undefined,
      ownerPassword: ownerPassword || undefined,
    })
  }

  return doc.save()
}

export function getPageCount(doc: PDFDocument): number {
  return doc.getPageCount()
}

export function getPageSize(doc: PDFDocument, pageIndex: number): { width: number; height: number } {
  const pages = doc.getPages()
  if (pageIndex < 0 || pageIndex >= pages.length) return { width: 612, height: 792 }
  return pages[pageIndex].getSize()
}
```

- [ ] **Step 2: Write unit test for edit engine**

Write `src/engines/__tests__/pdfEditor.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { PDFDocument } from 'pdf-lib'

describe('pdfEditor', () => {
  it('loadDoc should load a PDF from buffer', async () => {
    const { loadDoc } = await import('../pdfEditor')
    // Create a minimal PDF in memory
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
```

- [ ] **Step 3: Run tests**

```bash
npx vitest run
```

Expected: 4 tests pass.

- [ ] **Step 4: Commit**

```bash
git add src/engines/pdfEditor.ts src/engines/__tests__/pdfEditor.test.ts
git commit -m "feat: add PDF edit engine with pdf-lib"
```

---

### Task 5: usePdfStore Composable

**Files:**
- Create: `src/composables/usePdfStore.ts`

- [ ] **Step 1: Write usePdfStore**

Write `src/composables/usePdfStore.ts`:

```ts
import { reactive, readonly } from 'vue'
import type { PdfStoreState } from '@/types'
import type { PDFDocument } from 'pdf-lib'
import type { PDFDocumentProxy } from 'pdfjs-dist'

const state = reactive<PdfStoreState>({
  pdfDoc: null,
  pdfJsDoc: null,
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

  function setPdfJsDoc(doc: PDFDocumentProxy) {
    state.pdfJsDoc = doc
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
    state.pdfJsDoc = null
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
```

- [ ] **Step 2: Verify no type errors**

```bash
npx vue-tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/composables/usePdfStore.ts
git commit -m "feat: add usePdfStore composable"
```

---

### Task 6: useEditorStore Composable

**Files:**
- Create: `src/composables/useEditorStore.ts`

- [ ] **Step 1: Write useEditorStore**

Write `src/composables/useEditorStore.ts`:

```ts
import { reactive, readonly } from 'vue'
import type { EditorStoreState, EditorTool, PlacedElement } from '@/types'

const state = reactive<EditorStoreState>({
  activeTool: 'cursor',
  elements: [],
  selectedElementId: null,
  zoom: 100,
})

let _idCounter = 0
function _genId(): string {
  return `el_${Date.now()}_${++_idCounter}`
}

export function useEditorStore() {
  function setActiveTool(tool: EditorTool) {
    state.activeTool = tool
    state.selectedElementId = null
  }

  function addElement(el: Omit<PlacedElement, 'id'>): PlacedElement {
    const newEl = { ...el, id: _genId() } as PlacedElement
    state.elements.push(newEl)
    return newEl
  }

  function updateElement(id: string, updates: Partial<PlacedElement>) {
    const idx = state.elements.findIndex((e) => e.id === id)
    if (idx !== -1) {
      Object.assign(state.elements[idx], updates)
    }
  }

  function removeElement(id: string) {
    state.elements = state.elements.filter((e) => e.id !== id)
    if (state.selectedElementId === id) {
      state.selectedElementId = null
    }
  }

  function selectElement(id: string | null) {
    state.selectedElementId = id
  }

  function getElementById(id: string): PlacedElement | undefined {
    return state.elements.find((e) => e.id === id)
  }

  function getSelectedElement(): PlacedElement | undefined {
    if (!state.selectedElementId) return undefined
    return getElementById(state.selectedElementId)
  }

  function getElementsForPage(page: number): PlacedElement[] {
    return state.elements.filter((e) => {
      if (e.type === 'watermark') return true // watermarks appear on all pages
      return 'page' in e && (e as any).page === page
    })
  }

  function clearPageElements(page: number) {
    state.elements = state.elements.filter((e) => {
      if (e.type === 'watermark') return true
      return 'page' in e && (e as any).page !== page
    })
    state.selectedElementId = null
  }

  function setZoom(zoom: number) {
    state.zoom = Math.max(25, Math.min(200, zoom))
  }

  function reset() {
    state.activeTool = 'cursor'
    state.elements = []
    state.selectedElementId = null
    state.zoom = 100
  }

  return {
    state: readonly(state) as EditorStoreState,
    setActiveTool,
    addElement,
    updateElement,
    removeElement,
    selectElement,
    getElementById,
    getSelectedElement,
    getElementsForPage,
    clearPageElements,
    setZoom,
    reset,
  }
}
```

- [ ] **Step 2: Verify no type errors**

```bash
npx vue-tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/composables/useEditorStore.ts
git commit -m "feat: add useEditorStore composable"
```

---

### Task 7: useCanvasStore Composable

**Files:**
- Create: `src/composables/useCanvasStore.ts`

- [ ] **Step 1: Write useCanvasStore**

Write `src/composables/useCanvasStore.ts`:

```ts
import { reactive, readonly, ref, type Ref } from 'vue'
import type { CanvasStoreState } from '@/types'

const state = reactive<CanvasStoreState>({
  canvasWidth: 0,
  canvasHeight: 0,
  isRendering: false,
  renderError: null,
  scale: 1.5,
})

export function useCanvasStore() {
  const canvasRef: Ref<HTMLCanvasElement | null> = ref(null)

  function setCanvasSize(width: number, height: number) {
    state.canvasWidth = width
    state.canvasHeight = height
  }

  function setRendering(rendering: boolean) {
    state.isRendering = rendering
  }

  function setRenderError(error: string | null) {
    state.renderError = error
    if (error) state.isRendering = false
  }

  function setScale(scale: number) {
    state.scale = scale
  }

  function reset() {
    state.canvasWidth = 0
    state.canvasHeight = 0
    state.isRendering = false
    state.renderError = null
    state.scale = 1.5
  }

  return {
    state: readonly(state) as CanvasStoreState,
    canvasRef,
    setCanvasSize,
    setRendering,
    setRenderError,
    setScale,
    reset,
  }
}
```

- [ ] **Step 2: Verify no type errors**

```bash
npx vue-tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/composables/useCanvasStore.ts
git commit -m "feat: add useCanvasStore composable"
```

---

### Task 8: useFileStore Composable

**Files:**
- Create: `src/composables/useFileStore.ts`

- [ ] **Step 1: Write useFileStore**

Write `src/composables/useFileStore.ts`:

```ts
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
      const buffer = await file.arrayBuffer()

      // Load into pdf-lib for editing
      const pdfDoc = await loadDoc(buffer)
      pdfStore.setPdfDoc(pdfDoc)
      pdfStore.setPdfBuffer(buffer)
      pdfStore.setFileName(file.name)

      // Load into pdfjs-dist for rendering
      const pdfJsDoc = await loadDocument(buffer)
      pdfStore.setPdfJsDoc(pdfJsDoc)

      editorStore.reset()
    } catch (e) {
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

    await setPassword(doc, userPwd, ownerPwd)
    pdfStore.markDirty()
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
```

- [ ] **Step 2: Verify no type errors**

```bash
npx vue-tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/composables/useFileStore.ts
git commit -m "feat: add useFileStore composable"
```

---

### Task 9: TopMenu Component

**Files:**
- Create: `src/components/TopMenu.vue`

- [ ] **Step 1: Write TopMenu component**

Write `src/components/TopMenu.vue`:

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { usePdfStore } from '@/composables/usePdfStore'
import { useFileStore } from '@/composables/useFileStore'

const emit = defineEmits<{
  (e: 'open-merge'): void
  (e: 'open-split'): void
  (e: 'open-password'): void
}>()

const pdfStore = usePdfStore()
const fileStore = useFileStore()
const fileInput = ref<HTMLInputElement | null>(null)

function handleOpen() {
  fileInput.value?.click()
}

async function handleFileSelected(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  await fileStore.loadPdf(file)
  input.value = ''
}

async function handleSave() {
  await fileStore.saveCurrentPdf()
}

function handleDropOnMenu(e: DragEvent) {
  e.preventDefault()
  const file = e.dataTransfer?.files?.[0]
  if (file && file.type === 'application/pdf') {
    fileStore.loadPdf(file)
  }
}

function handleDragOver(e: DragEvent) {
  e.preventDefault()
}
</script>

<template>
  <header
    class="flex items-center gap-2 px-4 py-2.5 bg-[#1e293b] text-white text-sm select-none"
    @drop="handleDropOnMenu"
    @dragover="handleDragOver"
  >
    <span class="font-bold text-base mr-4 tracking-tight">📄 PDF Editor</span>

    <button @click="handleOpen" class="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 transition-colors">
      打开
    </button>
    <button
      @click="handleSave"
      :disabled="!pdfStore.state.isLoaded"
      class="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
    >
      保存
    </button>

    <div class="w-px h-5 bg-white/20 mx-1"></div>

    <button
      @click="emit('open-merge')"
      class="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 transition-colors"
    >
      合并
    </button>
    <button
      @click="emit('open-split')"
      :disabled="!pdfStore.state.isLoaded"
      class="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
    >
      拆分
    </button>

    <div class="w-px h-5 bg-white/20 mx-1"></div>

    <button
      @click="emit('open-password')"
      :disabled="!pdfStore.state.isLoaded"
      class="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
    >
      🔒 密码
    </button>

    <span class="ml-auto text-xs opacity-70">
      {{ pdfStore.state.isLoaded ? `${pdfStore.state.fileName} — ${pdfStore.state.pageCount} 页` : '未打开文件' }}
    </span>

    <input
      ref="fileInput"
      type="file"
      accept=".pdf,application/pdf"
      class="hidden"
      @change="handleFileSelected"
    />

    <!-- Processing overlay -->
    <div
      v-if="fileStore.state.isProcessing"
      class="absolute top-0 left-0 right-0 h-0.5 bg-blue-400 animate-pulse z-50"
    ></div>
  </header>
</template>
```

- [ ] **Step 2: Verify component compiles**

```bash
npx vue-tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/components/TopMenu.vue
git commit -m "feat: add TopMenu component"
```

---

### Task 10: LeftToolbar Component

**Files:**
- Create: `src/components/LeftToolbar.vue`

- [ ] **Step 1: Write LeftToolbar**

Write `src/components/LeftToolbar.vue`:

```vue
<script setup lang="ts">
import { useEditorStore } from '@/composables/useEditorStore'
import { usePdfStore } from '@/composables/usePdfStore'
import { rotatePage, removePage, saveDoc } from '@/engines/pdfEditor'
import { loadDocument } from '@/engines/pdfRenderer'
import type { EditorTool, PageRotation } from '@/types'

const editorStore = useEditorStore()
const pdfStore = usePdfStore()

const tools: { id: EditorTool; icon: string; label: string }[] = [
  { id: 'cursor', icon: '🖱', label: '选择' },
  { id: 'text', icon: 'T', label: '文字' },
  { id: 'image', icon: '🖼', label: '图片' },
  { id: 'watermark', icon: '㊟', label: '水印' },
]

function selectTool(tool: EditorTool) {
  editorStore.setActiveTool(tool)
}

async function handleRotate() {
  const doc = pdfStore.state.pdfDoc
  if (!doc) return
  rotatePage(doc, pdfStore.state.currentPage - 1, 90 as PageRotation)
  await refreshRender()
}

async function handleDeletePage() {
  const doc = pdfStore.state.pdfDoc
  if (!doc || pdfStore.state.pageCount <= 1) return
  removePage(doc, pdfStore.state.currentPage - 1)
  await refreshRender()
}

async function refreshRender() {
  const doc = pdfStore.state.pdfDoc
  if (!doc) return
  const bytes = await saveDoc(doc)
  const buffer = bytes.buffer.slice(0) as ArrayBuffer
  pdfStore.setPdfBuffer(buffer)
  pdfStore.markDirty()
  const jsDoc = await loadDocument(buffer)
  pdfStore.setPdfJsDoc(jsDoc)
  pdfStore.setCurrentPage(Math.min(pdfStore.state.currentPage, doc.getPageCount()))
}
</script>

<template>
  <aside class="w-14 bg-slate-100 border-r border-slate-200 flex flex-col items-center gap-0.5 py-2">
    <button
      v-for="tool in tools"
      :key="tool.id"
      :title="tool.label"
      @click="selectTool(tool.id)"
      :class="[
        'w-10 h-10 flex items-center justify-center rounded-lg text-lg transition-colors border',
        editorStore.state.activeTool === tool.id
          ? 'bg-blue-500 text-white border-blue-500'
          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
      ]"
    >
      {{ tool.icon }}
    </button>

    <div class="w-8 h-px bg-slate-300 my-1"></div>

    <button
      title="旋转页面"
      @click="handleRotate"
      :disabled="!pdfStore.state.isLoaded"
      class="w-10 h-10 flex items-center justify-center rounded-lg text-lg bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
    >
      ↻
    </button>
    <button
      title="删除页面"
      @click="handleDeletePage"
      :disabled="!pdfStore.state.isLoaded || pdfStore.state.pageCount <= 1"
      class="w-10 h-10 flex items-center justify-center rounded-lg text-lg bg-white text-red-500 border border-slate-200 hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed"
    >
      🗑
    </button>
  </aside>
</template>
```

- [ ] **Step 2: Verify component compiles**

```bash
npx vue-tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/components/LeftToolbar.vue
git commit -m "feat: add LeftToolbar component"
```

---

### Task 11: Paginator Component

**Files:**
- Create: `src/components/Paginator.vue`

- [ ] **Step 1: Write Paginator**

Write `src/components/Paginator.vue`:

```vue
<script setup lang="ts">
import { usePdfStore } from '@/composables/usePdfStore'

const pdfStore = usePdfStore()
</script>

<template>
  <div
    v-if="pdfStore.state.isLoaded"
    class="flex items-center gap-3 bg-white rounded-lg px-4 py-1.5 shadow-sm border border-slate-200 text-sm text-slate-600 select-none"
  >
    <button
      @click="pdfStore.prevPage()"
      :disabled="pdfStore.state.currentPage <= 1"
      class="px-1.5 py-0.5 hover:bg-slate-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
    >
      ◀
    </button>
    <span>
      <span class="font-semibold text-slate-800">{{ pdfStore.state.currentPage }}</span>
      <span class="mx-1">/</span>
      <span>{{ pdfStore.state.pageCount }}</span>
    </span>
    <button
      @click="pdfStore.nextPage()"
      :disabled="pdfStore.state.currentPage >= pdfStore.state.pageCount"
      class="px-1.5 py-0.5 hover:bg-slate-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
    >
      ▶
    </button>
  </div>
</template>
```

- [ ] **Step 2: Verify**

```bash
npx vue-tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/components/Paginator.vue
git commit -m "feat: add Paginator component"
```

---

### Task 12: PdfCanvas Component

**Files:**
- Create: `src/components/PdfCanvas.vue`

- [ ] **Step 1: Write PdfCanvas**

Write `src/components/PdfCanvas.vue`:

```vue
<script setup lang="ts">
import { watch, onMounted, nextTick } from 'vue'
import { usePdfStore } from '@/composables/usePdfStore'
import { useCanvasStore } from '@/composables/useCanvasStore'
import { renderPage } from '@/engines/pdfRenderer'

const pdfStore = usePdfStore()
const canvasStore = useCanvasStore()

async function doRender() {
  const doc = pdfStore.state.pdfJsDoc
  const canvas = canvasStore.canvasRef.value
  if (!doc || !canvas) return

  canvasStore.setRendering(true)
  canvasStore.setRenderError(null)

  try {
    await renderPage(doc, pdfStore.state.currentPage, canvas, 1.5)
    canvasStore.setCanvasSize(canvas.width, canvas.height)
  } catch (e) {
    canvasStore.setRenderError(e instanceof Error ? e.message : '渲染失败')
  } finally {
    canvasStore.setRendering(false)
  }
}

onMounted(() => {
  nextTick(() => doRender())
})

// Re-render when page changes or buffer refreshes
watch(
  () => [pdfStore.state.currentPage, pdfStore.state.pdfBuffer] as const,
  () => {
    nextTick(() => doRender())
  }
)
</script>

<template>
  <div class="relative inline-block shadow-xl rounded-sm overflow-hidden bg-white">
    <!-- Loading overlay -->
    <div
      v-if="canvasStore.state.isRendering"
      class="absolute inset-0 flex items-center justify-center bg-white/80 z-10"
    >
      <span class="text-sm text-slate-500">渲染中...</span>
    </div>

    <!-- Error state -->
    <div
      v-if="canvasStore.state.renderError"
      class="absolute inset-0 flex items-center justify-center bg-red-50 z-10"
    >
      <span class="text-sm text-red-600">{{ canvasStore.state.renderError }}</span>
    </div>

    <canvas
      ref="(el) => { canvasStore.canvasRef.value = el as HTMLCanvasElement | null }"
      class="block"
    ></canvas>
  </div>
</template>
```

- [ ] **Step 2: Verify**

```bash
npx vue-tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/components/PdfCanvas.vue
git commit -m "feat: add PdfCanvas component"
```

---

### Task 13: DropZone Component

**Files:**
- Create: `src/components/DropZone.vue`

- [ ] **Step 1: Write DropZone**

Write `src/components/DropZone.vue`:

```vue
<script setup lang="ts">
import { useFileStore } from '@/composables/useFileStore'
import { usePdfStore } from '@/composables/usePdfStore'

const fileStore = useFileStore()
const pdfStore = usePdfStore()

function handleDrop(e: DragEvent) {
  e.preventDefault()
  const file = e.dataTransfer?.files?.[0]
  if (file && file.type === 'application/pdf') {
    fileStore.loadPdf(file)
  }
}

function handleDragOver(e: DragEvent) {
  e.preventDefault()
}
</script>

<template>
  <div
    v-if="!pdfStore.state.isLoaded"
    class="flex-1 flex items-center justify-center bg-slate-200"
    @drop="handleDrop"
    @dragover="handleDragOver"
  >
    <div class="text-center text-slate-400 select-none">
      <div class="text-5xl mb-3">📄</div>
      <p class="text-base mb-1">拖拽 PDF 文件到此处</p>
      <p class="text-xs">或点击上方「打开」按钮</p>

      <div
        v-if="fileStore.state.error"
        class="mt-4 text-sm text-red-500 bg-red-50 px-3 py-1.5 rounded"
      >
        {{ fileStore.state.error }}
      </div>
    </div>
  </div>
</template>
```

- [ ] **Step 2: Verify**

```bash
npx vue-tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/components/DropZone.vue
git commit -m "feat: add DropZone component"
```

---

### Task 14: OverlayLayer Component

**Files:**
- Create: `src/components/OverlayLayer.vue`

- [ ] **Step 1: Write OverlayLayer**

Write `src/components/OverlayLayer.vue`:

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { useEditorStore } from '@/composables/useEditorStore'
import { usePdfStore } from '@/composables/usePdfStore'
import { useCanvasStore } from '@/composables/useCanvasStore'
import { getPageSize } from '@/engines/pdfEditor'

const editorStore = useEditorStore()
const pdfStore = usePdfStore()
const canvasStore = useCanvasStore()

const showOverlay = computed(() => {
  return pdfStore.state.isLoaded && editorStore.state.activeTool !== 'cursor'
})

const cursorStyle = computed(() => {
  switch (editorStore.state.activeTool) {
    case 'text': return 'crosshair'
    case 'image': return 'crosshair'
    case 'watermark': return 'crosshair'
    default: return 'default'
  }
})

function handleClick(e: MouseEvent) {
  if (editorStore.state.activeTool === 'cursor') {
    // Try to select an element
    handleSelectAtClick(e)
    return
  }

  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top

  if (editorStore.state.activeTool === 'text') {
    handlePlaceText(x, y)
  } else if (editorStore.state.activeTool === 'image') {
    handlePlaceImage(x, y)
  } else if (editorStore.state.activeTool === 'watermark') {
    handlePlaceWatermark(x, y)
  }
}

function handleSelectAtClick(e: MouseEvent) {
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top

  const elements = editorStore.state.elements
  // Check in reverse so top-most is selected first
  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i]
    if (el.type === 'watermark') continue
    if (
      x >= el.x &&
      x <= el.x + (el as any).width &&
      y >= el.y &&
      y <= el.y + (el as any).height
    ) {
      editorStore.selectElement(el.id)
      return
    }
  }
  editorStore.selectElement(null)
}

function handlePlaceText(x: number, y: number) {
  const doc = pdfStore.state.pdfDoc
  if (!doc) return

  const pageSize = getPageSize(doc, pdfStore.state.currentPage - 1)
  const el = editorStore.addElement({
    type: 'text',
    page: pdfStore.state.currentPage,
    x,
    y,
    text: '双击编辑文字',
    fontSize: 16,
    color: '#1E293B',
    bold: false,
    rotation: 0,
    width: 120,
    height: 20,
  })
  editorStore.selectElement(el.id)
  editorStore.setActiveTool('cursor')
}

let _imageInput: HTMLInputElement | null = null

function handlePlaceImage(x: number, y: number) {
  if (!_imageInput) {
    _imageInput = document.createElement('input')
    _imageInput.type = 'file'
    _imageInput.accept = 'image/png,image/jpeg,image/jpg'
    _imageInput.onchange = async () => {
      const file = _imageInput?.files?.[0]
      if (!file) return

      const reader = new FileReader()
      reader.onload = () => {
        const dataUrl = reader.result as string
        const img = new Image()
        img.onload = () => {
          const maxW = 200
          const ratio = maxW / img.width
          const w = Math.min(img.width, maxW)
          const h = img.height * ratio

          editorStore.addElement({
            type: 'image',
            page: pdfStore.state.currentPage,
            x: _imageClickX,
            y: _imageClickY,
            dataUrl,
            width: w,
            height: h,
            rotation: 0,
          })
          editorStore.setActiveTool('cursor')
        }
        img.src = dataUrl
      }
      reader.readAsDataURL(file)
    }
  }
  _imageClickX = x
  _imageClickY = y
  _imageInput.click()
}

let _imageClickX = 0
let _imageClickY = 0

function handlePlaceWatermark(_x: number, _y: number) {
  const el = editorStore.addElement({
    type: 'watermark',
    text: '机密',
    opacity: 0.3,
    rotation: -30,
    isGlobal: true,
  })
  editorStore.selectElement(el.id)
  editorStore.setActiveTool('cursor')
}
</script>

<template>
  <div
    v-if="showOverlay"
    class="absolute inset-0 z-20"
    :style="{ cursor: cursorStyle }"
    @click="handleClick"
  ></div>
  <div
    v-else-if="pdfStore.state.isLoaded"
    class="absolute inset-0 z-20"
    @click="handleClick"
  ></div>
</template>
```

- [ ] **Step 2: Verify**

```bash
npx vue-tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/components/OverlayLayer.vue
git commit -m "feat: add OverlayLayer component"
```

---

### Task 15: ElementBox Component

**Files:**
- Create: `src/components/ElementBox.vue`

- [ ] **Step 1: Write ElementBox**

Write `src/components/ElementBox.vue`:

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { useEditorStore } from '@/composables/useEditorStore'
import { usePdfStore } from '@/composables/usePdfStore'
import type { PlacedElement } from '@/types'

const props = defineProps<{
  element: PlacedElement
}>()

const editorStore = useEditorStore()
const pdfStore = usePdfStore()

const isSelected = computed(() => editorStore.state.selectedElementId === props.element.id)

const isVisible = computed(() => {
  if (props.element.type === 'watermark') return true
  return 'page' in props.element && (props.element as any).page === pdfStore.state.currentPage
})

const style = computed(() => {
  const el = props.element
  if (el.type === 'watermark') return {}

  const base: Record<string, string> = {
    position: 'absolute',
    left: `${el.x}px`,
    top: `${el.y}px`,
  }

  if ('width' in el) {
    base.width = `${(el as any).width}px`
    base.height = `${(el as any).height}px`
  }
  if ('rotation' in el && (el as any).rotation) {
    base.transform = `rotate(${(el as any).rotation}deg)`
  }

  if (isSelected.value) {
    base.outline = '2px solid #3b82f6'
    base.outlineOffset = '0px'
  }

  return base
})
</script>

<template>
  <div
    v-if="isVisible"
    :style="style"
    class="group cursor-pointer"
  >
    <!-- Text element -->
    <div
      v-if="element.type === 'text'"
      :style="{
        fontSize: (element as any).fontSize + 'px',
        color: (element as any).color,
        fontWeight: (element as any).bold ? 'bold' : 'normal',
      }"
      class="select-none whitespace-nowrap"
    >
      {{ (element as any).text }}
    </div>

    <!-- Image element -->
    <img
      v-if="element.type === 'image'"
      :src="(element as any).dataUrl"
      :style="{ width: '100%', height: '100%', objectFit: 'contain' }"
      class="select-none"
    />

    <!-- Selection handles -->
    <div v-if="isSelected" class="absolute -top-1 -left-1 w-2.5 h-2.5 bg-white border-2 border-blue-500 rounded-full"></div>
    <div v-if="isSelected" class="absolute -top-1 -right-1 w-2.5 h-2.5 bg-white border-2 border-blue-500 rounded-full"></div>
    <div v-if="isSelected" class="absolute -bottom-1 -left-1 w-2.5 h-2.5 bg-white border-2 border-blue-500 rounded-full"></div>
    <div v-if="isSelected" class="absolute -bottom-1 -right-1 w-2.5 h-2.5 bg-white border-2 border-blue-500 rounded-full"></div>
  </div>
</template>
```

- [ ] **Step 2: Verify**

```bash
npx vue-tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/components/ElementBox.vue
git commit -m "feat: add ElementBox component"
```

---

### Task 16: PropertyPanel Component

**Files:**
- Create: `src/components/PropertyPanel.vue`

- [ ] **Step 1: Write PropertyPanel**

Write `src/components/PropertyPanel.vue`:

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { useEditorStore } from '@/composables/useEditorStore'
import type { TextElement, ImageElement, WatermarkElement } from '@/types'

const editorStore = useEditorStore()

const selected = computed(() => editorStore.getSelectedElement())

const isText = computed(() => selected.value?.type === 'text')
const isImage = computed(() => selected.value?.type === 'image')
const isWatermark = computed(() => selected.value?.type === 'watermark')

const textElement = computed(() => selected.value as TextElement | undefined)
const imageElement = computed(() => selected.value as ImageElement | undefined)
const watermarkElement = computed(() => selected.value as WatermarkElement | undefined)

function updateSelected(updates: Record<string, any>) {
  if (!selected.value) return
  editorStore.updateElement(selected.value.id, updates)
}

function handleDelete() {
  if (!selected.value) return
  editorStore.removeElement(selected.value.id)
}

function handleImageReplace() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/png,image/jpeg'
  input.onchange = () => {
    const file = input.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      updateSelected({ dataUrl: reader.result as string })
    }
    reader.readAsDataURL(file)
  }
  input.click()
}
</script>

<template>
  <aside
    v-if="selected"
    class="w-60 bg-white border-l border-slate-200 p-3 text-xs flex flex-col gap-3 overflow-y-auto"
  >
    <!-- Text properties -->
    <template v-if="isText && textElement">
      <h3 class="text-sm font-semibold text-slate-800 pb-2 border-b border-slate-100">📝 文字属性</h3>

      <div>
        <label class="text-slate-400 text-[10px] uppercase tracking-wide">文字内容</label>
        <input
          :value="textElement.text"
          @input="updateSelected({ text: ($event.target as HTMLInputElement).value })"
          class="w-full p-1.5 border border-slate-200 rounded mt-0.5 text-xs focus:outline-none focus:border-blue-400"
        />
      </div>
      <div>
        <label class="text-slate-400 text-[10px] uppercase tracking-wide">字体大小</label>
        <input
          type="number"
          :value="textElement.fontSize"
          @input="updateSelected({ fontSize: Number(($event.target as HTMLInputElement).value) })"
          min="8"
          max="72"
          class="w-full p-1.5 border border-slate-200 rounded mt-0.5 text-xs focus:outline-none focus:border-blue-400"
        />
      </div>
      <div>
        <label class="text-slate-400 text-[10px] uppercase tracking-wide">颜色</label>
        <div class="flex gap-2 items-center mt-0.5">
          <input
            type="color"
            :value="textElement.color"
            @input="updateSelected({ color: ($event.target as HTMLInputElement).value })"
            class="w-7 h-7 rounded border-0 cursor-pointer"
          />
          <span class="text-[11px] text-slate-500">{{ textElement.color.toUpperCase() }}</span>
        </div>
      </div>
      <div>
        <label class="text-slate-400 text-[10px] uppercase tracking-wide">旋转</label>
        <input
          type="range"
          :value="textElement.rotation"
          @input="updateSelected({ rotation: Number(($event.target as HTMLInputElement).value) })"
          min="0"
          max="360"
          class="w-full mt-0.5"
        />
      </div>
      <label class="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          :checked="textElement.bold"
          @change="updateSelected({ bold: ($event.target as HTMLInputElement).checked })"
          class="accent-blue-500"
        />
        <span class="text-xs text-slate-600">粗体</span>
      </label>

      <button @click="handleDelete" class="w-full py-1.5 border border-red-200 bg-red-50 text-red-600 rounded text-xs hover:bg-red-100 transition-colors mt-2">
        删除此元素
      </button>
    </template>

    <!-- Image properties -->
    <template v-if="isImage && imageElement">
      <h3 class="text-sm font-semibold text-slate-800 pb-2 border-b border-slate-100">🖼 图片属性</h3>

      <div>
        <label class="text-slate-400 text-[10px] uppercase tracking-wide">宽度</label>
        <input
          type="number"
          :value="imageElement.width"
          @input="updateSelected({ width: Number(($event.target as HTMLInputElement).value) })"
          min="10"
          class="w-full p-1.5 border border-slate-200 rounded mt-0.5 text-xs focus:outline-none focus:border-blue-400"
        />
      </div>
      <div>
        <label class="text-slate-400 text-[10px] uppercase tracking-wide">高度</label>
        <input
          type="number"
          :value="imageElement.height"
          @input="updateSelected({ height: Number(($event.target as HTMLInputElement).value) })"
          min="10"
          class="w-full p-1.5 border border-slate-200 rounded mt-0.5 text-xs focus:outline-none focus:border-blue-400"
        />
      </div>
      <div>
        <label class="text-slate-400 text-[10px] uppercase tracking-wide">旋转</label>
        <input
          type="range"
          :value="imageElement.rotation"
          @input="updateSelected({ rotation: Number(($event.target as HTMLInputElement).value) })"
          min="0"
          max="360"
          class="w-full mt-0.5"
        />
      </div>
      <button @click="handleImageReplace" class="w-full py-1.5 border border-slate-200 rounded text-xs hover:bg-slate-50 transition-colors mt-1">
        替换图片
      </button>

      <button @click="handleDelete" class="w-full py-1.5 border border-red-200 bg-red-50 text-red-600 rounded text-xs hover:bg-red-100 transition-colors mt-2">
        删除此元素
      </button>
    </template>

    <!-- Watermark properties -->
    <template v-if="isWatermark && watermarkElement">
      <h3 class="text-sm font-semibold text-slate-800 pb-2 border-b border-slate-100">㊟ 水印属性</h3>

      <div v-if="watermarkElement.text !== undefined">
        <label class="text-slate-400 text-[10px] uppercase tracking-wide">水印文字</label>
        <input
          :value="watermarkElement.text"
          @input="updateSelected({ text: ($event.target as HTMLInputElement).value })"
          class="w-full p-1.5 border border-slate-200 rounded mt-0.5 text-xs focus:outline-none focus:border-blue-400"
        />
      </div>
      <div>
        <label class="text-slate-400 text-[10px] uppercase tracking-wide">透明度</label>
        <input
          type="range"
          :value="watermarkElement.opacity"
          @input="updateSelected({ opacity: Number(($event.target as HTMLInputElement).value) })"
          min="0.05"
          max="1"
          step="0.05"
          class="w-full mt-0.5"
        />
        <span class="text-[10px] text-slate-400">{{ Math.round(watermarkElement.opacity * 100) }}%</span>
      </div>
      <div>
        <label class="text-slate-400 text-[10px] uppercase tracking-wide">旋转</label>
        <input
          type="range"
          :value="watermarkElement.rotation"
          @input="updateSelected({ rotation: Number(($event.target as HTMLInputElement).value) })"
          min="-90"
          max="90"
          class="w-full mt-0.5"
        />
      </div>

      <button @click="handleDelete" class="w-full py-1.5 border border-red-200 bg-red-50 text-red-600 rounded text-xs hover:bg-red-100 transition-colors mt-2">
        删除水印
      </button>
    </template>
  </aside>

  <!-- Empty state -->
  <aside v-else class="w-60 bg-white border-l border-slate-200 p-3 flex items-center justify-center">
    <p class="text-xs text-slate-400 text-center leading-relaxed">
      选择画布上的元素<br>以编辑属性
    </p>
  </aside>
</template>
```

- [ ] **Step 2: Verify**

```bash
npx vue-tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/components/PropertyPanel.vue
git commit -m "feat: add PropertyPanel component"
```

---

### Task 17: CanvasArea Component

**Files:**
- Create: `src/components/CanvasArea.vue`

- [ ] **Step 1: Write CanvasArea**

Write `src/components/CanvasArea.vue`:

```vue
<script setup lang="ts">
import { usePdfStore } from '@/composables/usePdfStore'
import { useEditorStore } from '@/composables/useEditorStore'
import { useCanvasStore } from '@/composables/useCanvasStore'
import DropZone from './DropZone.vue'
import PdfCanvas from './PdfCanvas.vue'
import OverlayLayer from './OverlayLayer.vue'
import ElementBox from './ElementBox.vue'
import Paginator from './Paginator.vue'

const pdfStore = usePdfStore()
const editorStore = useEditorStore()
const canvasStore = useCanvasStore()
</script>

<template>
  <div class="flex-1 flex flex-col items-center bg-[#e2e8f0] overflow-auto p-4 gap-3">
    <DropZone />

    <div
      v-if="pdfStore.state.isLoaded"
      class="relative inline-block"
    >
      <PdfCanvas />
      <div
        v-if="canvasStore.state.canvasWidth"
        class="absolute top-0 left-0"
        :style="{ width: canvasStore.state.canvasWidth + 'px', height: canvasStore.state.canvasHeight + 'px' }"
      >
        <ElementBox
          v-for="el in editorStore.state.elements"
          :key="el.id"
          :element="el"
        />
      </div>
      <OverlayLayer />
    </div>

    <Paginator />
  </div>
</template>
```

- [ ] **Step 2: Verify**

```bash
npx vue-tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/components/CanvasArea.vue
git commit -m "feat: add CanvasArea component"
```

---

### Task 18: MergeDialog Component

**Files:**
- Create: `src/components/MergeDialog.vue`

- [ ] **Step 1: Write MergeDialog**

Write `src/components/MergeDialog.vue`:

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { useFileStore } from '@/composables/useFileStore'

const emit = defineEmits<{
  (e: 'close'): void
}>()

const fileStore = useFileStore()
const files = ref<{ id: string; file: File; pageCount: number }[]>([])
let _idCounter = 0

function handleAddFiles(e: Event) {
  const input = e.target as HTMLInputElement
  const newFiles = Array.from(input.files || [])
  for (const f of newFiles) {
    files.value.push({ id: `f_${++_idCounter}`, file: f, pageCount: 0 })
  }
  input.value = ''
}

function handleRemove(id: string) {
  files.value = files.value.filter((f) => f.id !== id)
}

function handleDragStart(e: DragEvent, index: number) {
  e.dataTransfer?.setData('text/plain', String(index))
}

function handleDrop(e: DragEvent, targetIndex: number) {
  e.preventDefault()
  const fromIndex = Number(e.dataTransfer?.getData('text/plain'))
  if (isNaN(fromIndex)) return
  const items = [...files.value]
  const [moved] = items.splice(fromIndex, 1)
  items.splice(targetIndex, 0, moved)
  files.value = items
}

function handleDragOver(e: DragEvent) {
  e.preventDefault()
}

async function handleMerge() {
  if (files.value.length < 2) return
  await fileStore.mergeMultiplePdfs(files.value.map((f) => f.file))
  emit('close')
}
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40" @click.self="emit('close')">
    <div class="bg-white rounded-xl shadow-2xl w-[420px] max-h-[80vh] flex flex-col">
      <div class="flex items-center justify-between px-5 py-4 border-b border-slate-200">
        <h2 class="text-base font-semibold text-slate-800">合并 PDF 文件</h2>
        <button @click="emit('close')" class="text-slate-400 hover:text-slate-600 text-lg leading-none">✕</button>
      </div>

      <div class="p-5 flex flex-col gap-3 overflow-y-auto flex-1">
        <label class="block border-2 border-dashed border-slate-300 rounded-lg p-4 text-center text-slate-400 hover:border-blue-400 hover:text-blue-500 cursor-pointer transition-colors">
          <span class="text-sm">点击添加文件</span>
          <input type="file" accept=".pdf" multiple class="hidden" @change="handleAddFiles" />
        </label>

        <div v-if="files.length > 0" class="flex flex-col gap-1.5">
          <div
            v-for="(item, idx) in files"
            :key="item.id"
            class="flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-lg border border-slate-200 text-xs"
            draggable="true"
            @dragstart="handleDragStart($event, idx)"
            @drop="handleDrop($event, idx)"
            @dragover="handleDragOver"
          >
            <span class="text-slate-300 cursor-grab">⠿</span>
            <span class="text-slate-600 flex-1 truncate">{{ item.file.name }}</span>
            <button @click="handleRemove(item.id)" class="text-red-400 hover:text-red-600">✕</button>
          </div>
        </div>

        <p v-if="files.length < 2" class="text-xs text-slate-400 text-center">
          请至少添加 2 个 PDF 文件
        </p>
      </div>

      <div class="flex justify-end gap-2 px-5 py-4 border-t border-slate-200">
        <button @click="emit('close')" class="px-4 py-2 border border-slate-200 rounded-lg text-sm hover:bg-slate-50 transition-colors">
          取消
        </button>
        <button
          @click="handleMerge"
          :disabled="files.length < 2 || fileStore.state.isProcessing"
          class="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          {{ fileStore.state.isProcessing ? '处理中...' : '合并' }}
        </button>
      </div>
    </div>
  </div>
</template>
```

- [ ] **Step 2: Verify**

```bash
npx vue-tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/components/MergeDialog.vue
git commit -m "feat: add MergeDialog component"
```

---

### Task 19: SplitDialog Component

**Files:**
- Create: `src/components/SplitDialog.vue`

- [ ] **Step 1: Write SplitDialog**

Write `src/components/SplitDialog.vue`:

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { useFileStore } from '@/composables/useFileStore'
import { usePdfStore } from '@/composables/usePdfStore'

const emit = defineEmits<{
  (e: 'close'): void
}>()

const fileStore = useFileStore()
const pdfStore = usePdfStore()
const startPage = ref(1)
const endPage = ref(1)
const error = ref('')

function handleSplit() {
  error.value = ''
  const start = startPage.value
  const end = endPage.value

  if (start < 1 || end > pdfStore.state.pageCount || start > end) {
    error.value = `页码范围无效。请输入 1-${pdfStore.state.pageCount} 之间的范围。`
    return
  }

  fileStore.splitCurrentPdf(start, end)
  emit('close')
}
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40" @click.self="emit('close')">
    <div class="bg-white rounded-xl shadow-2xl w-[380px]">
      <div class="flex items-center justify-between px-5 py-4 border-b border-slate-200">
        <h2 class="text-base font-semibold text-slate-800">拆分 PDF</h2>
        <button @click="emit('close')" class="text-slate-400 hover:text-slate-600 text-lg leading-none">✕</button>
      </div>

      <div class="p-5 flex flex-col gap-4">
        <p class="text-sm text-slate-500">
          从 <strong>{{ pdfStore.state.fileName }}</strong>（共 {{ pdfStore.state.pageCount }} 页）中提取页面
        </p>

        <div class="flex items-center gap-3">
          <div class="flex-1">
            <label class="text-xs text-slate-400 block mb-1">起始页</label>
            <input
              v-model.number="startPage"
              type="number"
              :min="1"
              :max="pdfStore.state.pageCount"
              class="w-full p-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-400"
            />
          </div>
          <span class="text-slate-300 mt-5">—</span>
          <div class="flex-1">
            <label class="text-xs text-slate-400 block mb-1">结束页</label>
            <input
              v-model.number="endPage"
              type="number"
              :min="1"
              :max="pdfStore.state.pageCount"
              class="w-full p-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-400"
            />
          </div>
        </div>

        <p v-if="error" class="text-xs text-red-500">{{ error }}</p>
      </div>

      <div class="flex justify-end gap-2 px-5 py-4 border-t border-slate-200">
        <button @click="emit('close')" class="px-4 py-2 border border-slate-200 rounded-lg text-sm hover:bg-slate-50 transition-colors">
          取消
        </button>
        <button
          @click="handleSplit"
          :disabled="fileStore.state.isProcessing"
          class="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          {{ fileStore.state.isProcessing ? '处理中...' : '拆分' }}
        </button>
      </div>
    </div>
  </div>
</template>
```

- [ ] **Step 2: Verify**

```bash
npx vue-tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/components/SplitDialog.vue
git commit -m "feat: add SplitDialog component"
```

---

### Task 20: PasswordDialog Component

**Files:**
- Create: `src/components/PasswordDialog.vue`

- [ ] **Step 1: Write PasswordDialog**

Write `src/components/PasswordDialog.vue`:

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { useFileStore } from '@/composables/useFileStore'

const emit = defineEmits<{
  (e: 'close'): void
}>()

const fileStore = useFileStore()
const userPassword = ref('')
const ownerPassword = ref('')
const saved = ref(false)

async function handleSetPassword() {
  if (!userPassword.value && !ownerPassword.value) return
  await fileStore.setDocPassword(
    userPassword.value || undefined,
    ownerPassword.value || undefined
  )
  saved.value = true
  setTimeout(() => emit('close'), 1500)
}
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40" @click.self="emit('close')">
    <div class="bg-white rounded-xl shadow-2xl w-[380px]">
      <div class="flex items-center justify-between px-5 py-4 border-b border-slate-200">
        <h2 class="text-base font-semibold text-slate-800">🔒 设置密码保护</h2>
        <button @click="emit('close')" class="text-slate-400 hover:text-slate-600 text-lg leading-none">✕</button>
      </div>

      <div class="p-5 flex flex-col gap-4">
        <div v-if="saved" class="text-center py-4">
          <span class="text-green-600 font-medium">✅ 密码已设置，保存文件时生效</span>
        </div>

        <template v-else>
          <div>
            <label class="text-xs text-slate-500 block mb-1">用户密码（打开文档时需要）</label>
            <input
              v-model="userPassword"
              type="password"
              placeholder="留空则不设置"
              class="w-full p-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-400"
            />
          </div>
          <div>
            <label class="text-xs text-slate-500 block mb-1">所有者密码（用于完全控制）</label>
            <input
              v-model="ownerPassword"
              type="password"
              placeholder="留空则不设置"
              class="w-full p-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-400"
            />
          </div>
          <p class="text-xs text-slate-400">
            设置密码后，保存文件时会应用加密。请务必记住密码，丢失后无法恢复。
          </p>
        </template>
      </div>

      <div class="flex justify-end gap-2 px-5 py-4 border-t border-slate-200">
        <button @click="emit('close')" class="px-4 py-2 border border-slate-200 rounded-lg text-sm hover:bg-slate-50 transition-colors">
          {{ saved ? '关闭' : '取消' }}
        </button>
        <button
          v-if="!saved"
          @click="handleSetPassword"
          :disabled="!userPassword && !ownerPassword"
          class="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          设置密码
        </button>
      </div>
    </div>
  </div>
</template>
```

- [ ] **Step 2: Verify**

```bash
npx vue-tsc --noEmit
```

- [ ] **Step 3: Commit**

```bash
git add src/components/PasswordDialog.vue
git commit -m "feat: add PasswordDialog component"
```

---

### Task 21: MainLayout & App Integration

**Files:**
- Create: `src/components/MainLayout.vue`
- Modify: `src/App.vue`

- [ ] **Step 1: Write MainLayout**

Write `src/components/MainLayout.vue`:

```vue
<script setup lang="ts">
import { ref } from 'vue'
import LeftToolbar from './LeftToolbar.vue'
import CanvasArea from './CanvasArea.vue'
import PropertyPanel from './PropertyPanel.vue'
</script>

<template>
  <div class="flex-1 flex overflow-hidden">
    <LeftToolbar />
    <CanvasArea />
    <PropertyPanel />
  </div>
</template>
```

- [ ] **Step 2: Update App.vue**

Read the existing `src/App.vue` (from Task 1), then replace with:

```vue
<script setup lang="ts">
import { ref } from 'vue'
import TopMenu from './components/TopMenu.vue'
import MainLayout from './components/MainLayout.vue'
import MergeDialog from './components/MergeDialog.vue'
import SplitDialog from './components/SplitDialog.vue'
import PasswordDialog from './components/PasswordDialog.vue'
import { useFileStore } from './composables/useFileStore'

const fileStore = useFileStore()

interface DialogState {
  merge: boolean
  split: boolean
  password: boolean
}

const dialogs = ref<DialogState>({
  merge: false,
  split: false,
  password: false,
})

function openDialog(name: keyof DialogState) {
  dialogs.value[name] = true
}

function closeDialog(name: keyof DialogState) {
  dialogs.value[name] = false
}
</script>

<template>
  <div class="h-screen w-screen flex flex-col bg-white overflow-hidden">
    <TopMenu
      @open-merge="openDialog('merge')"
      @open-split="openDialog('split')"
      @open-password="openDialog('password')"
    />

    <MainLayout />

    <!-- Global error toast -->
    <div
      v-if="fileStore.state.error"
      class="fixed bottom-6 left-1/2 -translate-x-1/2 bg-red-600 text-white px-4 py-2 rounded-lg shadow-lg text-sm z-50 flex items-center gap-2"
    >
      <span>{{ fileStore.state.error }}</span>
      <button @click="fileStore.clearError()" class="text-white/80 hover:text-white font-bold">✕</button>
    </div>

    <MergeDialog v-if="dialogs.merge" @close="closeDialog('merge')" />
    <SplitDialog v-if="dialogs.split" @close="closeDialog('split')" />
    <PasswordDialog v-if="dialogs.password" @close="closeDialog('password')" />
  </div>
</template>
```

- [ ] **Step 3: Verify**

```bash
npx vue-tsc --noEmit
```

- [ ] **Step 4: Commit**

```bash
git add src/components/MainLayout.vue src/App.vue
git commit -m "feat: integrate all components into App shell"
```

---

### Task 22: Final Build Verification & Smoke Test

**Files:**
- None (verification only)

- [ ] **Step 1: Clean type check**

```bash
npx vue-tsc --noEmit
```

Expected: Zero type errors.

- [ ] **Step 2: Run all tests**

```bash
npx vitest run
```

Expected: All tests pass.

- [ ] **Step 3: Production build**

```bash
npm run build
```

Expected: Build succeeds. Note the output sizes in `dist/`.

- [ ] **Step 4: Verify dev server**

```bash
npm run dev
```

Open http://localhost:5173 in browser.

Smoke test checklist:
- [ ] Page loads without errors
- [ ] Top menu bar visible with all buttons
- [ ] Left toolbar shows tools (cursor, text, image, watermark)
- [ ] Drop zone message visible when no file loaded
- [ ] Can open a PDF via the "打开" button
- [ ] PDF renders on canvas
- [ ] Paginator shows correct page count
- [ ] Can navigate between pages
- [ ] Save button triggers download

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: final integration and build verification"
```
