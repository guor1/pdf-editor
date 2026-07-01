<script setup lang="ts">
import { useFileStore } from '@/composables/useFileStore'
import { usePdfStore } from '@/composables/usePdfStore'

const fileStore = useFileStore()
const pdfStore = usePdfStore()

function handleDrop(e: DragEvent) {
  e.preventDefault()
  const file = e.dataTransfer?.files?.[0]
  if (file && file.type === 'application/pdf') {
    fileStore.loadPdf(file)
  }
}

function handleDragOver(e: DragEvent) {
  e.preventDefault()
}
</script>

<template>
  <div
    v-if="!pdfStore.state.isLoaded"
    class="flex-1 flex items-center justify-center bg-slate-200"
    @drop="handleDrop"
    @dragover="handleDragOver"
  >
    <div class="text-center text-slate-400 select-none">
      <div class="text-5xl mb-3">📄</div>
      <p class="text-base mb-1">拖拽 PDF 文件到此处</p>
      <p class="text-xs">或点击上方「打开」按钮</p>

      <div
        v-if="fileStore.state.error"
        class="mt-4 text-sm text-red-500 bg-red-50 px-3 py-1.5 rounded"
      >
        {{ fileStore.state.error }}
      </div>
    </div>
  </div>
</template>
