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
    handlePlaceWatermark()
  }
}

function handleSelectAtClick(e: MouseEvent) {
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top

  const elements = editorStore.state.elements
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
