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

    <img
      v-if="element.type === 'image'"
      :src="(element as any).dataUrl"
      :style="{ width: '100%', height: '100%', objectFit: 'contain' }"
      class="select-none"
    />

    <div v-if="isSelected" class="absolute -top-1 -left-1 w-2.5 h-2.5 bg-white border-2 border-blue-500 rounded-full"></div>
    <div v-if="isSelected" class="absolute -top-1 -right-1 w-2.5 h-2.5 bg-white border-2 border-blue-500 rounded-full"></div>
    <div v-if="isSelected" class="absolute -bottom-1 -left-1 w-2.5 h-2.5 bg-white border-2 border-blue-500 rounded-full"></div>
    <div v-if="isSelected" class="absolute -bottom-1 -right-1 w-2.5 h-2.5 bg-white border-2 border-blue-500 rounded-full"></div>
  </div>
</template>
