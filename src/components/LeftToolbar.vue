<script setup lang="ts">
import { useEditorStore } from '@/composables/useEditorStore'
import { usePdfStore } from '@/composables/usePdfStore'
import { rotatePage, removePage, saveDoc } from '@/engines/pdfEditor'
import { loadDocument } from '@/engines/pdfRenderer'
import type { EditorTool, PageRotation } from '@/types'

const editorStore = useEditorStore()
const pdfStore = usePdfStore()

const tools: { id: EditorTool; icon: string; label: string }[] = [
  { id: 'cursor', icon: '🖱', label: '选择' },
  { id: 'text', icon: 'T', label: '文字' },
  { id: 'image', icon: '🖼', label: '图片' },
  { id: 'watermark', icon: '㊟', label: '水印' },
]

function selectTool(tool: EditorTool) {
  editorStore.setActiveTool(tool)
}

async function handleRotate() {
  const doc = pdfStore.state.pdfDoc
  if (!doc) return
  rotatePage(doc, pdfStore.state.currentPage - 1, 90 as PageRotation)
  await refreshRender()
}

async function handleDeletePage() {
  const doc = pdfStore.state.pdfDoc
  if (!doc || pdfStore.state.pageCount <= 1) return
  removePage(doc, pdfStore.state.currentPage - 1)
  await refreshRender()
}

async function refreshRender() {
  const doc = pdfStore.state.pdfDoc
  if (!doc) return
  const bytes = await saveDoc(doc)
  const buffer = bytes.buffer.slice(0) as ArrayBuffer
  pdfStore.setPdfBuffer(buffer)
  pdfStore.markDirty()
  const jsDoc = await loadDocument(buffer)
  pdfStore.setPdfJsDoc(jsDoc)
  pdfStore.setCurrentPage(Math.min(pdfStore.state.currentPage, doc.getPageCount()))
}
</script>

<template>
  <aside class="w-14 bg-slate-100 border-r border-slate-200 flex flex-col items-center gap-0.5 py-2">
    <button
      v-for="tool in tools"
      :key="tool.id"
      :title="tool.label"
      @click="selectTool(tool.id)"
      :class="[
        'w-10 h-10 flex items-center justify-center rounded-lg text-lg transition-colors border',
        editorStore.state.activeTool === tool.id
          ? 'bg-blue-500 text-white border-blue-500'
          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
      ]"
    >
      {{ tool.icon }}
    </button>

    <div class="w-8 h-px bg-slate-300 my-1"></div>

    <button
      title="旋转页面"
      @click="handleRotate"
      :disabled="!pdfStore.state.isLoaded"
      class="w-10 h-10 flex items-center justify-center rounded-lg text-lg bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
    >
      ↻
    </button>
    <button
      title="删除页面"
      @click="handleDeletePage"
      :disabled="!pdfStore.state.isLoaded || pdfStore.state.pageCount <= 1"
      class="w-10 h-10 flex items-center justify-center rounded-lg text-lg bg-white text-red-500 border border-slate-200 hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed"
    >
      🗑
    </button>
  </aside>
</template>
