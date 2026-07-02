<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useEditorStore } from '@/composables/useEditorStore'
import { usePdfStore } from '@/composables/usePdfStore'

const editorStore = useEditorStore()
const pdfStore = usePdfStore()
const overlayRef = ref<HTMLElement | null>(null)

// ---- Interaction state ----
const DRAG_THRESHOLD = 3
const CORNER_HIT = 12 // px radius for corner hit detection
const MIN_SIZE = 20

let dragState: {
  elementId: string
  startMouseX: number
  startMouseY: number
  startElemX: number
  startElemY: number
  isDragging: boolean
} | null = null

type Corner = 'nw' | 'ne' | 'sw' | 'se'
let resizeState: {
  elementId: string
  corner: Corner
  startMouseX: number
  startMouseY: number
  startX: number
  startY: number
  startW: number
  startH: number
} | null = null

const currentCursor = ref('default')

// ---- Coordinate helper ----
function getCanvasCoords(e: MouseEvent): { x: number; y: number } {
  if (!overlayRef.value) return { x: 0, y: 0 }
  const rect = overlayRef.value.getBoundingClientRect()
  return { x: e.clientX - rect.left, y: e.clientY - rect.top }
}

// ---- Hit testing ----
function findElementAt(x: number, y: number) {
  const elements = editorStore.state.elements
  // First pass: hit-test non-watermark elements (topmost wins)
  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i]
    if (el.type === 'watermark') continue
    const w = (el as any).width || 0
    const h = (el as any).height || 0
    if (x >= el.x && x <= el.x + w && y >= el.y && y <= el.y + h) {
      return el
    }
  }
  // Second pass: if nothing else was hit, return the last watermark (lowest priority)
  for (let i = elements.length - 1; i >= 0; i--) {
    if (elements[i].type === 'watermark') return elements[i]
  }
  return null
}

/** Detect which corner of the selected element is near (x, y), if any. */
function detectCorner(x: number, y: number): Corner | null {
  const sel = editorStore.getSelectedElement()
  if (!sel || sel.type === 'watermark') return null
  const w = (sel as any).width || 0
  const h = (sel as any).height || 0
  if (w === 0 || h === 0) return null

  const cx = (sel as any).x
  const cy = (sel as any).y
  const dist = (px: number, py: number) => Math.hypot(x - px, y - py)

  const corners: { corner: Corner; px: number; py: number }[] = [
    { corner: 'nw', px: cx, py: cy },
    { corner: 'ne', px: cx + w, py: cy },
    { corner: 'sw', px: cx, py: cy + h },
    { corner: 'se', px: cx + w, py: cy + h },
  ]

  let best: Corner | null = null
  let bestDist = CORNER_HIT
  for (const c of corners) {
    const d = dist(c.px, c.py)
    if (d < bestDist) { bestDist = d; best = c.corner }
  }
  return best
}

// ---- Cursor update ----
function updateCursor(e: MouseEvent) {
  if (!pdfStore.state.isLoaded) return
  if (editorStore.state.activeTool !== 'cursor') {
    currentCursor.value = 'crosshair'
    return
  }
  // Use overlayRef for coords even during document-level mousemove
  const coords = getCanvasCoords(e)
  const corner = detectCorner(coords.x, coords.y)
  if (corner) {
    currentCursor.value = (corner === 'nw' || corner === 'se') ? 'nwse-resize' : 'nesw-resize'
    return
  }
  const hit = findElementAt(coords.x, coords.y)
  currentCursor.value = (hit && hit.type !== 'watermark') ? 'move' : 'default'
}

// ---- Mouse handlers ----

function handleMouseDown(e: MouseEvent) {
  if (!pdfStore.state.isLoaded) return

  const coords = getCanvasCoords(e)
  const tool = editorStore.state.activeTool

  // Placement mode
  if (tool === 'text') { handlePlaceText(coords.x, coords.y); return }
  if (tool === 'image') { handlePlaceImage(coords.x, coords.y); return }
  if (tool === 'watermark') { handlePlaceWatermark(); return }

  // Cursor mode: check for corner resize first, then element move, then deselect
  const corner = detectCorner(coords.x, coords.y)
  if (corner) {
    const sel = editorStore.getSelectedElement()
    if (sel) {
      resizeState = {
        elementId: sel.id,
        corner,
        startMouseX: e.clientX,
        startMouseY: e.clientY,
        startX: (sel as any).x,
        startY: (sel as any).y,
        startW: (sel as any).width || MIN_SIZE,
        startH: (sel as any).height || MIN_SIZE,
      }
      return
    }
  }

  const el = findElementAt(coords.x, coords.y)
  if (el) {
    editorStore.selectElement(el.id)
    // Watermarks cover the full page — select only, no drag
    if (el.type !== 'watermark') {
      dragState = {
        elementId: el.id,
        startMouseX: e.clientX,
        startMouseY: e.clientY,
        startElemX: el.x,
        startElemY: el.y,
        isDragging: false,
      }
    }
  } else {
    editorStore.selectElement(null)
  }
}

function handleMouseMove(e: MouseEvent) {
  // Update cursor for hover effect
  updateCursor(e)

  // Resize
  if (resizeState) {
    const dx = e.clientX - resizeState.startMouseX
    const dy = e.clientY - resizeState.startMouseY
    const { corner, startX, startY, startW, startH } = resizeState

    let nx = startX, ny = startY, nw = startW, nh = startH

    switch (corner) {
      case 'se':
        nw = Math.max(MIN_SIZE, startW + dx)
        nh = Math.max(MIN_SIZE, startH + dy)
        break
      case 'sw':
        nw = Math.max(MIN_SIZE, startW - dx)
        nh = Math.max(MIN_SIZE, startH + dy)
        nx = startX + startW - nw
        break
      case 'ne':
        nw = Math.max(MIN_SIZE, startW + dx)
        nh = Math.max(MIN_SIZE, startH - dy)
        ny = startY + startH - nh
        break
      case 'nw':
        nw = Math.max(MIN_SIZE, startW - dx)
        nh = Math.max(MIN_SIZE, startH - dy)
        nx = startX + startW - nw
        ny = startY + startH - nh
        break
    }

    editorStore.updateElement(resizeState.elementId, { x: nx, y: ny, width: nw, height: nh } as any)
    return
  }

  // Move
  if (!dragState) return
  const dx = e.clientX - dragState.startMouseX
  const dy = e.clientY - dragState.startMouseY

  if (!dragState.isDragging) {
    if (Math.abs(dx) < DRAG_THRESHOLD && Math.abs(dy) < DRAG_THRESHOLD) return
    dragState.isDragging = true
  }

  editorStore.updateElement(dragState.elementId, {
    x: dragState.startElemX + dx,
    y: dragState.startElemY + dy,
  } as any)
}

function handleMouseUp(_e: MouseEvent) {
  dragState = null
  resizeState = null
}

function handleDoubleClick(e: MouseEvent) {
  if (!pdfStore.state.isLoaded) return
  if (editorStore.state.activeTool !== 'cursor') return

  const coords = getCanvasCoords(e)
  const el = findElementAt(coords.x, coords.y)
  if (el && el.type === 'text') {
    editorStore.selectElement(el.id)
    editorStore.setEditingTextId(el.id)
  }
}

// ---- Element placement ----

function handlePlaceText(x: number, y: number) {
  const el = editorStore.addElement({
    type: 'text',
    page: pdfStore.state.currentPage,
    x, y,
    text: '双击编辑文字',
    fontSize: 16,
    color: '#1E293B',
    backgroundColor: 'transparent',
    bold: false,
    rotation: 0,
    width: 160,
    height: 24,
  })
  editorStore.selectElement(el.id)
  editorStore.setActiveTool('cursor')
}

// ---- Image placement ----
let _imageInput: HTMLInputElement | null = null
let _imageClickX = 0
let _imageClickY = 0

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
          const scale = img.width > maxW ? maxW / img.width : 1
          const w = Math.round(img.width * scale)
          const h = Math.round(img.height * scale)
          editorStore.addElement({
            type: 'image',
            page: pdfStore.state.currentPage,
            x: _imageClickX, y: _imageClickY,
            dataUrl, width: w, height: h, rotation: 0,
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

function handlePlaceWatermark() {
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

// ---- Lifecycle ----
onMounted(() => {
  document.addEventListener('mousemove', handleMouseMove)
  document.addEventListener('mouseup', handleMouseUp)
})

onUnmounted(() => {
  document.removeEventListener('mousemove', handleMouseMove)
  document.removeEventListener('mouseup', handleMouseUp)
})
</script>

<template>
  <div
    v-if="pdfStore.state.isLoaded"
    ref="overlayRef"
    class="absolute inset-0 z-20"
    :style="{ cursor: currentCursor }"
    @mousedown="handleMouseDown"
    @dblclick="handleDoubleClick"
  ></div>
</template>
