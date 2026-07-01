<script setup lang="ts">
import { usePdfStore } from '@/composables/usePdfStore'

const pdfStore = usePdfStore()
</script>

<template>
  <div
    v-if="pdfStore.state.isLoaded"
    class="flex items-center gap-3 bg-white rounded-lg px-4 py-1.5 shadow-sm border border-slate-200 text-sm text-slate-600 select-none"
  >
    <button
      @click="pdfStore.prevPage()"
      :disabled="pdfStore.state.currentPage <= 1"
      class="px-1.5 py-0.5 hover:bg-slate-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
    >
      ◀
    </button>
    <span>
      <span class="font-semibold text-slate-800">{{ pdfStore.state.currentPage }}</span>
      <span class="mx-1">/</span>
      <span>{{ pdfStore.state.pageCount }}</span>
    </span>
    <button
      @click="pdfStore.nextPage()"
      :disabled="pdfStore.state.currentPage >= pdfStore.state.pageCount"
      class="px-1.5 py-0.5 hover:bg-slate-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
    >
      ▶
    </button>
  </div>
</template>
