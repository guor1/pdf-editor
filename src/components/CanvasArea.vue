<script setup lang="ts">
import { usePdfStore } from '@/composables/usePdfStore'
import { useEditorStore } from '@/composables/useEditorStore'
import { useCanvasStore } from '@/composables/useCanvasStore'
import DropZone from './DropZone.vue'
import PdfCanvas from './PdfCanvas.vue'
import OverlayLayer from './OverlayLayer.vue'
import ElementBox from './ElementBox.vue'
import Paginator from './Paginator.vue'

const pdfStore = usePdfStore()
const editorStore = useEditorStore()
const canvasStore = useCanvasStore()
</script>

<template>
  <div class="flex-1 flex flex-col items-center justify-center bg-[#e2e8f0] overflow-auto p-4 gap-3">
    <DropZone />

    <div
      v-if="pdfStore.state.isLoaded"
      class="relative inline-block flex-shrink-0"
    >
      <PdfCanvas />
      <div
        v-if="canvasStore.state.canvasWidth"
        class="absolute top-0 left-0"
        :style="{ width: canvasStore.state.canvasWidth + 'px', height: canvasStore.state.canvasHeight + 'px' }"
      >
        <ElementBox
          v-for="el in editorStore.state.elements"
          :key="el.id"
          :element="el"
        />
      </div>
      <OverlayLayer />
    </div>

    <Paginator />
  </div>
</template>
