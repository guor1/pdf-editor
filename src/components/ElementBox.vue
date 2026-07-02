<script setup lang="ts">
import { computed, ref, nextTick, watch } from 'vue'
import { useEditorStore } from '@/composables/useEditorStore'
import { usePdfStore } from '@/composables/usePdfStore'
import type { PlacedElement } from '@/types'

const props = defineProps<{
  element: PlacedElement
}>()

const editorStore = useEditorStore()
const pdfStore = usePdfStore()
const textareaRef = ref<HTMLTextAreaElement | null>(null)

const isSelected = computed(() => editorStore.state.selectedElementId === props.element.id)
const isEditing = computed(() => editorStore.state.editingTextId === props.element.id)

const isVisible = computed(() => {
  if (props.element.type === 'watermark') return true
  return 'page' in props.element && (props.element as any).page === pdfStore.state.currentPage
})

const style = computed(() => {
  const el = props.element
  if (el.type === 'watermark') {
    return {
      position: 'absolute',
      inset: '0',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      pointerEvents: 'none',
      overflow: 'hidden',
    } as Record<string, string>
  }

  const base: Record<string, string> = {
    position: 'absolute',
    left: `${el.x}px`,
    top: `${el.y}px`,
  }

  if ('width' in el) {
    base.width = `${(el as any).width}px`
    // Text elements auto-grow in height based on content
    if (el.type !== 'text') {
      base.height = `${(el as any).height}px`
    }
  }
  if ('rotation' in el && (el as any).rotation) {
    base.transform = `rotate(${(el as any).rotation}deg)`
  }

  // Text background covers the full block width, not just the text
  if (el.type === 'text') {
    base.backgroundColor = (el as any).backgroundColor || 'transparent'
  }

  if (isSelected.value && !isEditing.value) {
    base.outline = '2px solid #3b82f6'
    base.outlineOffset = '0px'
  }

  return base
})

// Auto-focus textarea when entering edit mode, initialise local edit buffer
const editText = ref('')
watch(isEditing, (editing) => {
  if (editing) {
    editText.value = (props.element as any).text || ''
    nextTick(() => {
      const ta = textareaRef.value
      if (ta) {
        ta.focus()
        ta.select()
        autoResizeTextarea(ta)
      }
    })
  }
})

function autoResizeTextarea(ta: HTMLTextAreaElement) {
  ta.style.height = 'auto'
  ta.style.height = ta.scrollHeight + 'px'
}

function handleTextareaInput(e: Event) {
  autoResizeTextarea(e.target as HTMLTextAreaElement)
}

function commitEdit() {
  editorStore.updateElement(props.element.id, { text: editText.value } as any)

  // Sync rendered size back to the store so hit-testing / outline match the content
  const ta = textareaRef.value
  if (ta) {
    const newW = Math.max((props.element as any).width || 120, ta.scrollWidth + 4)
    const newH = ta.scrollHeight + 4
    editorStore.updateElement(props.element.id, { width: newW, height: newH } as any)
  }

  editorStore.setEditingTextId(null)
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    commitEdit()
  }
  if (e.key === 'Escape') {
    editorStore.setEditingTextId(null)
  }
}
</script>

<template>
  <div
    v-if="isVisible"
    :style="style"
    class="group cursor-pointer"
  >
    <!-- Text display mode -->
    <div
      v-if="element.type === 'text' && !isEditing"
      :style="{
        fontSize: (element as any).fontSize + 'px',
        color: (element as any).color,
        fontWeight: (element as any).bold ? 'bold' : 'normal',
      }"
      class="select-none whitespace-pre-wrap break-words px-0.5"
    >
      {{ (element as any).text }}
    </div>

    <!-- Text edit mode (dblclick to activate) -->
    <textarea
      v-if="element.type === 'text' && isEditing"
      ref="textareaRef"
      v-model="editText"
      @input="handleTextareaInput"
      @blur="commitEdit"
      @keydown="handleKeydown"
      :style="{
        fontSize: (element as any).fontSize + 'px',
        color: (element as any).color,
        backgroundColor: (element as any).backgroundColor || 'transparent',
        fontWeight: (element as any).bold ? 'bold' : 'normal',
        minWidth: '120px',
      }"
      class="border border-blue-400 rounded px-1 py-0.5 outline-none resize"
    />

    <img
      v-if="element.type === 'image'"
      :src="(element as any).dataUrl"
      :style="{ width: '100%', height: '100%', objectFit: 'contain' }"
      class="select-none"
    />

    <!-- Watermark (full-page overlay) -->
    <div
      v-if="element.type === 'watermark' && (element as any).text"
      :style="{
        opacity: (element as any).opacity,
        transform: `rotate(${(element as any).rotation}deg)`,
        fontSize: '60px',
        color: '#d1d5db',
        fontWeight: '700',
        whiteSpace: 'pre-wrap',
        textAlign: 'center',
        userSelect: 'none',
      }"
    >
      {{ (element as any).text }}
    </div>
    <img
      v-if="element.type === 'watermark' && (element as any).dataUrl"
      :src="(element as any).dataUrl"
      :style="{
        opacity: (element as any).opacity,
        transform: `rotate(${(element as any).rotation}deg)`,
        maxWidth: '60%',
        maxHeight: '60%',
        objectFit: 'contain',
        userSelect: 'none',
      }"
    />

    <!-- Resize handles (visual only — interaction handled by OverlayLayer) -->
    <div v-if="isSelected && element.type !== 'watermark'" class="absolute -top-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-blue-500 rounded-full shadow-sm"></div>
    <div v-if="isSelected && element.type !== 'watermark'" class="absolute -top-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-blue-500 rounded-full shadow-sm"></div>
    <div v-if="isSelected && element.type !== 'watermark'" class="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-blue-500 rounded-full shadow-sm"></div>
    <div v-if="isSelected && element.type !== 'watermark'" class="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-blue-500 rounded-full shadow-sm"></div>
  </div>
</template>
