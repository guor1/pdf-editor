<script setup lang="ts">
import { watch, onMounted, onUnmounted, nextTick, ref } from 'vue'
import { usePdfStore } from '@/composables/usePdfStore'
import { useCanvasStore } from '@/composables/useCanvasStore'
import { renderPage, cancelRender, getCurrentDoc, getPageDimensions } from '@/engines/pdfRenderer'

const pdfStore = usePdfStore()
const canvasStore = useCanvasStore()
const canvasEl = ref<HTMLCanvasElement | null>(null)

// ---- Fit-to-screen scale calculation ----

const FIT_MARGIN = 32       // px margin around the PDF
const PAGINATOR_EST = 52    // estimated paginator height + gap
const currentScale = ref(1.2)
let pageDims: { width: number; height: number } | null = null
let resizeObserver: ResizeObserver | null = null
let resizeTimer: ReturnType<typeof setTimeout> | null = null
let rendering = false       // guard against concurrent renders

/** Walk up from the canvas to find the scrollable CanvasArea container. */
function findContainer(): HTMLElement | null {
  let el: HTMLElement | null = canvasEl.value
  while (el) {
    if (el.classList.contains('overflow-auto')) return el
    el = el.parentElement
  }
  return null
}

/** Compute the scale that fits the PDF page within the given container size. */
function calcFitScale(containerW: number, containerH: number): number {
  if (!pageDims) return currentScale.value
  const availW = Math.max(200, containerW - FIT_MARGIN * 2)
  const availH = Math.max(200, containerH - FIT_MARGIN * 2 - PAGINATOR_EST)
  const sx = availW / pageDims.width
  const sy = availH / pageDims.height
  return Math.max(0.3, Math.min(sx, sy, 3.0))
}

function updateScale() {
  const container = findContainer()
  if (!container) return
  const newScale = calcFitScale(container.clientWidth, container.clientHeight)
  if (Math.abs(newScale - currentScale.value) > 0.01) {
    currentScale.value = newScale
  }
}

function getRenderScale(): number {
  if (canvasStore.state.displayMode === 'original') {
    // "Actual size": 1 PDF point displayed as 1/72 physical inch on screen.
    // Standard CSS pixels are 96 per inch, so we need 96/72 px per point.
    return 96 / 72
  }
  // In fit mode, use the dynamically calculated scale
  return currentScale.value
}

async function doRender() {
  const doc = getCurrentDoc()
  const canvas = canvasEl.value
  if (!doc || !canvas) return

  // Guard against concurrent renders
  if (rendering) {
    cancelRender()
    console.log('[PdfCanvas] Cancelled previous render, restarting')
  }
  rendering = true
  canvasStore.setRendering(true)
  canvasStore.setRenderError(null)

  try {
    // Fetch unscaled page dimensions on first render or page change
    if (!pageDims) {
      pageDims = await getPageDimensions(doc, pdfStore.state.currentPage)
      updateScale()
    }

    const scale = getRenderScale()
    console.log('[PdfCanvas] Rendering page', pdfStore.state.currentPage, 'at scale', scale.toFixed(2), 'mode:', canvasStore.state.displayMode)
    await renderPage(doc, pdfStore.state.currentPage, canvas, scale)
    canvasStore.setCanvasSize(canvas.width, canvas.height)
    canvasStore.setScale(scale)
    console.log('[PdfCanvas] renderPage done, canvas size:', canvas.width, 'x', canvas.height)
  } catch (e) {
    // Ignore cancelled render errors
    if (e instanceof Error && e.name === 'RenderingCancelledException') {
      console.log('[PdfCanvas] Render cancelled (expected)')
    } else {
      console.error('[PdfCanvas] renderPage error:', e)
      canvasStore.setRenderError(e instanceof Error ? e.message : '渲染失败')
    }
  } finally {
    rendering = false
    canvasStore.setRendering(false)
  }
}

// Debounced re-render to avoid thrashing on rapid resize events
function scheduleRender() {
  if (resizeTimer) clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    updateScale()
    doRender()
  }, 100)
}

onMounted(() => {
  const container = findContainer()
  if (container) {
    resizeObserver = new ResizeObserver(() => scheduleRender())
    resizeObserver.observe(container)
  }
  window.addEventListener('resize', scheduleRender)
  nextTick(() => doRender())
})

onUnmounted(() => {
  resizeObserver?.disconnect()
  window.removeEventListener('resize', scheduleRender)
  if (resizeTimer) clearTimeout(resizeTimer)
})

watch(
  () => [pdfStore.state.currentPage, pdfStore.state.pdfBuffer, pdfStore.state.pdfJsVersion] as const,
  () => {
    pageDims = null // refetch page dimensions on page/document change
    nextTick(() => doRender())
  }
)

// Re-render when display mode toggles
watch(
  () => canvasStore.state.displayMode,
  () => {
    nextTick(() => doRender())
  }
)
</script>

<template>
  <div
    class="relative inline-block shadow-xl rounded-sm overflow-hidden bg-white"
    :class="{ 'min-w-[400px] min-h-[300px]': canvasStore.state.canvasWidth === 0 }"
  >
    <div
      v-if="canvasStore.state.isRendering"
      class="absolute inset-0 flex items-center justify-center bg-white z-10"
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
      v-show="canvasStore.state.canvasWidth > 0"
    ></canvas>
  </div>
</template>
