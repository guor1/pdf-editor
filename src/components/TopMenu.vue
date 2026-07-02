<script setup lang="ts">
import { ref } from 'vue'
import { usePdfStore } from '@/composables/usePdfStore'
import { useFileStore } from '@/composables/useFileStore'
import { useCanvasStore } from '@/composables/useCanvasStore'

const emit = defineEmits<{
  (e: 'open-merge'): void
  (e: 'open-split'): void
  (e: 'open-password'): void
}>()

const pdfStore = usePdfStore()
const fileStore = useFileStore()
const canvasStore = useCanvasStore()
const fileInput = ref<HTMLInputElement | null>(null)

function handleOpen() {
  fileInput.value?.click()
}

async function handleFileSelected(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  await fileStore.loadPdf(file)
  input.value = ''
}

async function handleSave() {
  await fileStore.saveCurrentPdf()
}

function handleDropOnMenu(e: DragEvent) {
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
  <header
    class="flex items-center gap-2 px-4 py-2.5 bg-[#1e293b] text-white text-sm select-none"
    @drop="handleDropOnMenu"
    @dragover="handleDragOver"
  >
    <span class="font-bold text-base mr-4 tracking-tight">📄 PDF Editor</span>

    <button @click="handleOpen" class="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 transition-colors">
      打开
    </button>
    <button
      @click="handleSave"
      :disabled="!pdfStore.state.isLoaded"
      class="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
    >
      保存
    </button>

    <div class="w-px h-5 bg-white/20 mx-1"></div>

    <button
      @click="emit('open-merge')"
      class="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 transition-colors"
    >
      合并
    </button>
    <button
      @click="emit('open-split')"
      :disabled="!pdfStore.state.isLoaded"
      class="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
    >
      拆分
    </button>

    <div class="w-px h-5 bg-white/20 mx-1"></div>

    <button
      @click="emit('open-password')"
      :disabled="!pdfStore.state.isLoaded"
      class="px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/20 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
    >
      🔒 密码
    </button>

    <!-- Display mode toggle -->
    <div
      v-if="pdfStore.state.isLoaded"
      class="flex items-center gap-0.5 ml-auto mr-3 bg-white/10 rounded-md p-0.5 text-xs"
    >
      <button
        @click="canvasStore.setDisplayMode('fit')"
        :class="[
          'px-2 py-1 rounded transition-colors',
          canvasStore.state.displayMode === 'fit'
            ? 'bg-white text-slate-800'
            : 'text-white/70 hover:text-white'
        ]"
      >
        📐 自适应
      </button>
      <button
        @click="canvasStore.setDisplayMode('original')"
        :class="[
          'px-2 py-1 rounded transition-colors',
          canvasStore.state.displayMode === 'original'
            ? 'bg-white text-slate-800'
            : 'text-white/70 hover:text-white'
        ]"
      >
        📄 原尺寸
      </button>
    </div>

    <span class="text-xs opacity-70">
      {{ pdfStore.state.isLoaded ? `${pdfStore.state.fileName} — ${pdfStore.state.pageCount} 页` : '未打开文件' }}
    </span>

    <input
      ref="fileInput"
      type="file"
      accept=".pdf,application/pdf"
      class="hidden"
      @change="handleFileSelected"
    />

    <div
      v-if="fileStore.state.isProcessing"
      class="absolute top-0 left-0 right-0 h-0.5 bg-blue-400 animate-pulse z-50"
    ></div>
  </header>
</template>
