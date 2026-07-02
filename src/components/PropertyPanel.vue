<script setup lang="ts">
import { computed } from 'vue'
import { useEditorStore } from '@/composables/useEditorStore'
import type { TextElement, ImageElement, WatermarkElement } from '@/types'

const editorStore = useEditorStore()

const selected = computed(() => editorStore.getSelectedElement())

const isText = computed(() => selected.value?.type === 'text')
const isImage = computed(() => selected.value?.type === 'image')
const isWatermark = computed(() => selected.value?.type === 'watermark')

const textElement = computed(() => selected.value as TextElement | undefined)
const imageElement = computed(() => selected.value as ImageElement | undefined)
const watermarkElement = computed(() => selected.value as WatermarkElement | undefined)

function updateSelected(updates: Record<string, any>) {
  if (!selected.value) return
  editorStore.updateElement(selected.value.id, updates)
}

function handleDelete() {
  if (!selected.value) return
  editorStore.removeElement(selected.value.id)
}

function handleImageReplace() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/png,image/jpeg'
  input.onchange = () => {
    const file = input.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      updateSelected({ dataUrl: reader.result as string })
    }
    reader.readAsDataURL(file)
  }
  input.click()
}
</script>

<template>
  <aside
    v-if="selected"
    class="w-60 bg-white border-l border-slate-200 p-3 text-xs flex flex-col gap-3 overflow-y-auto"
  >
    <!-- Text properties -->
    <template v-if="isText && textElement">
      <h3 class="text-sm font-semibold text-slate-800 pb-2 border-b border-slate-100">📝 文字属性</h3>

      <div>
        <label class="text-slate-400 text-[10px] uppercase tracking-wide">文字内容</label>
        <input
          :value="textElement.text"
          @input="updateSelected({ text: ($event.target as HTMLInputElement).value })"
          class="w-full p-1.5 border border-slate-200 rounded mt-0.5 text-xs focus:outline-none focus:border-blue-400"
        />
      </div>
      <div>
        <label class="text-slate-400 text-[10px] uppercase tracking-wide">字体大小</label>
        <input
          type="number"
          :value="textElement.fontSize"
          @input="updateSelected({ fontSize: Number(($event.target as HTMLInputElement).value) })"
          min="8"
          max="72"
          class="w-full p-1.5 border border-slate-200 rounded mt-0.5 text-xs focus:outline-none focus:border-blue-400"
        />
      </div>
      <div>
        <label class="text-slate-400 text-[10px] uppercase tracking-wide">文字颜色</label>
        <div class="flex gap-2 items-center mt-0.5">
          <input
            type="color"
            :value="textElement.color"
            @input="updateSelected({ color: ($event.target as HTMLInputElement).value })"
            class="w-7 h-7 rounded border-0 cursor-pointer"
          />
          <span class="text-[11px] text-slate-500">{{ textElement.color.toUpperCase() }}</span>
        </div>
      </div>
      <div>
        <label class="text-slate-400 text-[10px] uppercase tracking-wide">背景色</label>
        <div class="flex gap-2 items-center mt-0.5">
          <input
            type="color"
            :value="textElement.backgroundColor === 'transparent' ? '#ffffff' : textElement.backgroundColor"
            @input="updateSelected({ backgroundColor: ($event.target as HTMLInputElement).value })"
            class="w-7 h-7 rounded border-0 cursor-pointer"
          />
          <button
            @click="updateSelected({ backgroundColor: 'transparent' })"
            :class="textElement.backgroundColor === 'transparent' ? 'text-blue-500' : 'text-slate-400'"
            class="text-[11px] hover:text-blue-500 transition-colors"
          >
            透明
          </button>
        </div>
      </div>
      <div>
        <label class="text-slate-400 text-[10px] uppercase tracking-wide">旋转</label>
        <input
          type="range"
          :value="textElement.rotation"
          @input="updateSelected({ rotation: Number(($event.target as HTMLInputElement).value) })"
          min="0"
          max="360"
          class="w-full mt-0.5"
        />
      </div>
      <label class="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          :checked="textElement.bold"
          @change="updateSelected({ bold: ($event.target as HTMLInputElement).checked })"
          class="accent-blue-500"
        />
        <span class="text-xs text-slate-600">粗体</span>
      </label>

      <button @click="handleDelete" class="w-full py-1.5 border border-red-200 bg-red-50 text-red-600 rounded text-xs hover:bg-red-100 transition-colors mt-2">
        删除此元素
      </button>
    </template>

    <!-- Image properties -->
    <template v-if="isImage && imageElement">
      <h3 class="text-sm font-semibold text-slate-800 pb-2 border-b border-slate-100">🖼 图片属性</h3>

      <div>
        <label class="text-slate-400 text-[10px] uppercase tracking-wide">宽度</label>
        <input
          type="number"
          :value="imageElement.width"
          @input="updateSelected({ width: Number(($event.target as HTMLInputElement).value) })"
          min="10"
          class="w-full p-1.5 border border-slate-200 rounded mt-0.5 text-xs focus:outline-none focus:border-blue-400"
        />
      </div>
      <div>
        <label class="text-slate-400 text-[10px] uppercase tracking-wide">高度</label>
        <input
          type="number"
          :value="imageElement.height"
          @input="updateSelected({ height: Number(($event.target as HTMLInputElement).value) })"
          min="10"
          class="w-full p-1.5 border border-slate-200 rounded mt-0.5 text-xs focus:outline-none focus:border-blue-400"
        />
      </div>
      <div>
        <label class="text-slate-400 text-[10px] uppercase tracking-wide">旋转</label>
        <input
          type="range"
          :value="imageElement.rotation"
          @input="updateSelected({ rotation: Number(($event.target as HTMLInputElement).value) })"
          min="0"
          max="360"
          class="w-full mt-0.5"
        />
      </div>
      <button @click="handleImageReplace" class="w-full py-1.5 border border-slate-200 rounded text-xs hover:bg-slate-50 transition-colors mt-1">
        替换图片
      </button>

      <button @click="handleDelete" class="w-full py-1.5 border border-red-200 bg-red-50 text-red-600 rounded text-xs hover:bg-red-100 transition-colors mt-2">
        删除此元素
      </button>
    </template>

    <!-- Watermark properties -->
    <template v-if="isWatermark && watermarkElement">
      <h3 class="text-sm font-semibold text-slate-800 pb-2 border-b border-slate-100">㊟ 水印属性</h3>

      <div v-if="watermarkElement.text !== undefined">
        <label class="text-slate-400 text-[10px] uppercase tracking-wide">水印文字</label>
        <input
          :value="watermarkElement.text"
          @input="updateSelected({ text: ($event.target as HTMLInputElement).value })"
          class="w-full p-1.5 border border-slate-200 rounded mt-0.5 text-xs focus:outline-none focus:border-blue-400"
        />
      </div>
      <div>
        <label class="text-slate-400 text-[10px] uppercase tracking-wide">透明度</label>
        <input
          type="range"
          :value="watermarkElement.opacity"
          @input="updateSelected({ opacity: Number(($event.target as HTMLInputElement).value) })"
          min="0.05"
          max="1"
          step="0.05"
          class="w-full mt-0.5"
        />
        <span class="text-[10px] text-slate-400">{{ Math.round(watermarkElement.opacity * 100) }}%</span>
      </div>
      <div>
        <label class="text-slate-400 text-[10px] uppercase tracking-wide">旋转</label>
        <input
          type="range"
          :value="watermarkElement.rotation"
          @input="updateSelected({ rotation: Number(($event.target as HTMLInputElement).value) })"
          min="-90"
          max="90"
          class="w-full mt-0.5"
        />
      </div>

      <button @click="handleDelete" class="w-full py-1.5 border border-red-200 bg-red-50 text-red-600 rounded text-xs hover:bg-red-100 transition-colors mt-2">
        删除水印
      </button>
    </template>
  </aside>

  <!-- Empty state -->
  <aside v-else class="w-60 bg-white border-l border-slate-200 p-3 flex items-center justify-center">
    <p class="text-xs text-slate-400 text-center leading-relaxed">
      选择画布上的元素<br>以编辑属性
    </p>
  </aside>
</template>
