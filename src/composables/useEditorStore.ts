import { reactive, readonly } from 'vue'
import type { EditorStoreState, EditorTool, PlacedElement, TextElement, ImageElement, WatermarkElement } from '@/types'

const state = reactive<EditorStoreState>({
  activeTool: 'cursor',
  elements: [],
  selectedElementId: null,
  editingTextId: null,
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

  function addElement(el: Omit<TextElement, 'id'>): PlacedElement
  function addElement(el: Omit<ImageElement, 'id'>): PlacedElement
  function addElement(el: Omit<WatermarkElement, 'id'>): PlacedElement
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

  function setEditingTextId(id: string | null) {
    state.editingTextId = id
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
      if (e.type === 'watermark') return true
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
    state.editingTextId = null
    state.zoom = 100
  }

  return {
    state: readonly(state) as EditorStoreState,
    setActiveTool,
    addElement,
    updateElement,
    removeElement,
    selectElement,
    setEditingTextId,
    getElementById,
    getSelectedElement,
    getElementsForPage,
    clearPageElements,
    setZoom,
    reset,
  }
}
