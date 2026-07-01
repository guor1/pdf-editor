<script setup lang="ts">
import { ref } from 'vue'
import { useFileStore } from '@/composables/useFileStore'

const emit = defineEmits<{
  (e: 'close'): void
}>()

const fileStore = useFileStore()
const files = ref<{ id: string; file: File; pageCount: number }[]>([])
let _idCounter = 0

function handleAddFiles(e: Event) {
  const input = e.target as HTMLInputElement
  const newFiles = Array.from(input.files || [])
  for (const f of newFiles) {
    files.value.push({ id: `f_${++_idCounter}`, file: f, pageCount: 0 })
  }
  input.value = ''
}

function handleRemove(id: string) {
  files.value = files.value.filter((f) => f.id !== id)
}

function handleDragStart(e: DragEvent, index: number) {
  e.dataTransfer?.setData('text/plain', String(index))
}

function handleDrop(e: DragEvent, targetIndex: number) {
  e.preventDefault()
  const fromIndex = Number(e.dataTransfer?.getData('text/plain'))
  if (isNaN(fromIndex)) return
  const items = [...files.value]
  const [moved] = items.splice(fromIndex, 1)
  items.splice(targetIndex, 0, moved)
  files.value = items
}

function handleDragOver(e: DragEvent) {
  e.preventDefault()
}

async function handleMerge() {
  if (files.value.length < 2) return
  await fileStore.mergeMultiplePdfs(files.value.map((f) => f.file))
  emit('close')
}
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40" @click.self="emit('close')">
    <div class="bg-white rounded-xl shadow-2xl w-[420px] max-h-[80vh] flex flex-col">
      <div class="flex items-center justify-between px-5 py-4 border-b border-slate-200">
        <h2 class="text-base font-semibold text-slate-800">合并 PDF 文件</h2>
        <button @click="emit('close')" class="text-slate-400 hover:text-slate-600 text-lg leading-none">✕</button>
      </div>

      <div class="p-5 flex flex-col gap-3 overflow-y-auto flex-1">
        <label class="block border-2 border-dashed border-slate-300 rounded-lg p-4 text-center text-slate-400 hover:border-blue-400 hover:text-blue-500 cursor-pointer transition-colors">
          <span class="text-sm">点击添加文件</span>
          <input type="file" accept=".pdf" multiple class="hidden" @change="handleAddFiles" />
        </label>

        <div v-if="files.length > 0" class="flex flex-col gap-1.5">
          <div
            v-for="(item, idx) in files"
            :key="item.id"
            class="flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-lg border border-slate-200 text-xs"
            draggable="true"
            @dragstart="handleDragStart($event, idx)"
            @drop="handleDrop($event, idx)"
            @dragover="handleDragOver"
          >
            <span class="text-slate-300 cursor-grab">⠿</span>
            <span class="text-slate-600 flex-1 truncate">{{ item.file.name }}</span>
            <button @click="handleRemove(item.id)" class="text-red-400 hover:text-red-600">✕</button>
          </div>
        </div>

        <p v-if="files.length < 2" class="text-xs text-slate-400 text-center">
          请至少添加 2 个 PDF 文件
        </p>
      </div>

      <div class="flex justify-end gap-2 px-5 py-4 border-t border-slate-200">
        <button @click="emit('close')" class="px-4 py-2 border border-slate-200 rounded-lg text-sm hover:bg-slate-50 transition-colors">
          取消
        </button>
        <button
          @click="handleMerge"
          :disabled="files.length < 2 || fileStore.state.isProcessing"
          class="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          {{ fileStore.state.isProcessing ? '处理中...' : '合并' }}
        </button>
      </div>
    </div>
  </div>
</template>
