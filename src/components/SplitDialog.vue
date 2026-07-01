<script setup lang="ts">
import { ref } from 'vue'
import { useFileStore } from '@/composables/useFileStore'
import { usePdfStore } from '@/composables/usePdfStore'

const emit = defineEmits<{
  (e: 'close'): void
}>()

const fileStore = useFileStore()
const pdfStore = usePdfStore()
const startPage = ref(1)
const endPage = ref(1)
const error = ref('')

function handleSplit() {
  error.value = ''
  const start = startPage.value
  const end = endPage.value

  if (start < 1 || end > pdfStore.state.pageCount || start > end) {
    error.value = `页码范围无效。请输入 1-${pdfStore.state.pageCount} 之间的范围。`
    return
  }

  fileStore.splitCurrentPdf(start, end)
  emit('close')
}
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40" @click.self="emit('close')">
    <div class="bg-white rounded-xl shadow-2xl w-[380px]">
      <div class="flex items-center justify-between px-5 py-4 border-b border-slate-200">
        <h2 class="text-base font-semibold text-slate-800">拆分 PDF</h2>
        <button @click="emit('close')" class="text-slate-400 hover:text-slate-600 text-lg leading-none">✕</button>
      </div>

      <div class="p-5 flex flex-col gap-4">
        <p class="text-sm text-slate-500">
          从 <strong>{{ pdfStore.state.fileName }}</strong>（共 {{ pdfStore.state.pageCount }} 页）中提取页面
        </p>

        <div class="flex items-center gap-3">
          <div class="flex-1">
            <label class="text-xs text-slate-400 block mb-1">起始页</label>
            <input
              v-model.number="startPage"
              type="number"
              :min="1"
              :max="pdfStore.state.pageCount"
              class="w-full p-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-400"
            />
          </div>
          <span class="text-slate-300 mt-5">—</span>
          <div class="flex-1">
            <label class="text-xs text-slate-400 block mb-1">结束页</label>
            <input
              v-model.number="endPage"
              type="number"
              :min="1"
              :max="pdfStore.state.pageCount"
              class="w-full p-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-400"
            />
          </div>
        </div>

        <p v-if="error" class="text-xs text-red-500">{{ error }}</p>
      </div>

      <div class="flex justify-end gap-2 px-5 py-4 border-t border-slate-200">
        <button @click="emit('close')" class="px-4 py-2 border border-slate-200 rounded-lg text-sm hover:bg-slate-50 transition-colors">
          取消
        </button>
        <button
          @click="handleSplit"
          :disabled="fileStore.state.isProcessing"
          class="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          {{ fileStore.state.isProcessing ? '处理中...' : '拆分' }}
        </button>
      </div>
    </div>
  </div>
</template>
