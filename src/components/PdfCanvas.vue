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
      ref="(el) => { canvasStore.canvasRef.value = el as HTMLCanvasElement | null }"
      class="block"
    ></canvas>
  </div>
</template>
