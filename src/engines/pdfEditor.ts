import { PDFDocument, rgb, StandardFonts, degrees } from 'pdf-lib'
import type { PDFFont } from 'pdf-lib'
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

/** Check if every character in the string fits in WinAnsiEncoding (codepoint < 256). */
function _canEncodeWinAnsi(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) > 255) return false
  }
  return true
}

/** Render text onto an offscreen canvas and return a PNG data URL.
 *  Used as a fallback when the text contains characters that WinAnsi cannot encode.
 *  Canvas dimensions and text baseline match the WinAnsi drawRectangle + drawText path. */
function _renderTextToImage(
  text: string,
  fontSize: number,
  colorHex: string,
  backgroundColor?: string,
  elemWidth?: number
): string {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  const font = `${fontSize}px "Microsoft YaHei", "Noto Sans SC", "PingFang SC", sans-serif`
  ctx.font = font
  const metrics = ctx.measureText(text)
  const padX = fontSize * 0.3
  // Same height as the WinAnsi background rectangle (drawRectangle path)
  const rectH = fontSize * 1.45
  const baselineFromTop = fontSize * 1.1  // leaves fontSize*0.35 below baseline for descenders
  canvas.width = Math.ceil(Math.max(elemWidth || 0, metrics.width + padX * 2))
  canvas.height = Math.ceil(rectH)
  // Fill background
  ctx.fillStyle = (backgroundColor && backgroundColor !== 'transparent') ? backgroundColor : '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.font = font
  ctx.fillStyle = colorHex
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  // Position baseline at baselineFromTop so it aligns with the PDF's pdfY
  ctx.fillText(text, padX, baselineFromTop)
  return canvas.toDataURL('image/png')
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
  pageHeight: number,
  backgroundColor?: string,
  elemWidth?: number
): Promise<void> {
  const pages = doc.getPages()
  if (pageIndex < 0 || pageIndex >= pages.length) return

  const page = pages[pageIndex]
  const pdfY = pageHeight - y - fontSize

  if (_canEncodeWinAnsi(text)) {
    // Draw background rectangle when bgColor is set
    if (backgroundColor && backgroundColor !== 'transparent') {
      const { r: br, g: bg, b: bb } = _hexToRgb(backgroundColor)
      const rectW = elemWidth || (text.length * fontSize * 0.6)
      // Rectangle below baseline to cover descenders (g, p, y…)
      const rectBottom = pdfY - fontSize * 0.35
      const rectH = fontSize * 1.45
      page.drawRectangle({
        x,
        y: rectBottom,
        width: rectW,
        height: rectH,
        color: rgb(br, bg, bb),
      })
    }
    const font = await _getOrEmbedFont(doc, bold)
    const { r, g, b } = _hexToRgb(colorHex)
    page.drawText(text, {
      x,
      y: pdfY,
      size: fontSize,
      font,
      color: rgb(r, g, b),
      rotate: degrees(rotation),
    })
  } else {
    // Non-Latin characters (e.g. Chinese) — render as image
    const dataUrl = _renderTextToImage(text, fontSize, colorHex, backgroundColor, elemWidth)
    const img = await doc.embedPng(dataUrl)
    const rectH = fontSize * 1.45
    const rectBottom = pdfY - fontSize * 0.35
    const imgW = (img.width / img.height) * rectH
    page.drawImage(img, {
      x,
      y: rectBottom,
      width: imgW,
      height: rectH,
      rotate: degrees(rotation),
    })
  }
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

  if (_canEncodeWinAnsi(text)) {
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
  } else {
    // Non-Latin characters — render as image watermark
    const dataUrl = _renderTextToImage(text, 48, '#000000')
    const img = await doc.embedPng(dataUrl)
    for (const page of pages) {
      const { width, height } = page.getSize()
      const imgW = (img.width / img.height) * 48
      page.drawImage(img, {
        x: width / 2 - imgW / 2,
        y: height / 2 - 24,
        width: imgW,
        height: 48,
        opacity,
        rotate: degrees(rotation),
      })
    }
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
  _embeddedFonts.clear()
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
  _embeddedFonts.clear()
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

export function setPassword(
  _doc: PDFDocument,
  userPassword?: string,
  ownerPassword?: string
): { userPassword?: string; ownerPassword?: string } | null {
  if (!userPassword && !ownerPassword) return null
  return { userPassword, ownerPassword }
}

// ---- Save ----

export async function saveDoc(
  doc: PDFDocument,
  userPassword?: string,
  ownerPassword?: string
): Promise<Uint8Array> {
  if (userPassword || ownerPassword) {
    // pdf-lib types don't include encryption options, but the runtime supports them
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (doc as any).save({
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
