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
