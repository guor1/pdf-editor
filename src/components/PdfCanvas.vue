<script setup lang="ts">
import { watch, onMounted, nextTick, ref } from 'vue'
import { usePdfStore } from '@/composables/usePdfStore'
import { useCanvasStore } from '@/composables/useCanvasStore'
import { renderPage } from '@/engines/pdfRenderer'

const pdfStore = usePdfStore()
const canvasStore = useCanvasStore()
const canvasEl = ref<HTMLCanvasElement | null>(null)

async function doRender() {
  const doc = pdfStore.state.pdfJsDoc
  const canvas = canvasEl.value
  console.log('[PdfCanvas] doRender called, doc:', !!doc, 'canvas:', !!canvas)
  if (!doc || !canvas) return

  canvasStore.setRendering(true)
  canvasStore.setRenderError(null)

  try {
    await renderPage(doc, pdfStore.state.currentPage, canvas, 1.5)
    canvasStore.setCanvasSize(canvas.width, canvas.height)
    console.log('[PdfCanvas] renderPage done, canvas size:', canvas.width, 'x', canvas.height)
  } catch (e) {
    console.error('[PdfCanvas] renderPage error:', e)
    canvasStore.setRenderError(e instanceof Error ? e.message : '渲染失败')
  } finally {
    canvasStore.setRendering(false)
  }
}

onMounted(() => {
  console.log('[PdfCanvas] onMounted, canvasEl:', !!canvasEl.value)
  nextTick(() => doRender())
})

watch(
  () => [pdfStore.state.currentPage, pdfStore.state.pdfBuffer, pdfStore.state.pdfJsDoc] as const,
  () => {
    nextTick(() => doRender())
  }
)
</script>

<template>
  <div class="relative inline-block shadow-xl rounded-sm overflow-hidden bg-white">
    <div
      v-if="canvasStore.state.isRendering"
      class="absolute inset-0 flex items-center justify-center bg-white/80 z-10"
    >
      <span class="text-sm text-slate-500">渲染中...</span>
    </div>

    <div
      v-if="canvasStore.state.renderError"
      class="absolute inset-0 flex items-center justify-center bg-red-50 z-10"
    >
      <span class="text-sm text-red-600">{{ canvasStore.state.renderError }}</span>
    </div>

    <canvas
      ref="canvasEl"
      class="block"
    ></canvas>
  </div>
</template>
