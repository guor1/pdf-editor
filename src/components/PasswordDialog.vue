<script setup lang="ts">
import { ref } from 'vue'
import { useFileStore } from '@/composables/useFileStore'

const emit = defineEmits<{
  (e: 'close'): void
}>()

const fileStore = useFileStore()
const userPassword = ref('')
const ownerPassword = ref('')
const saved = ref(false)

async function handleSetPassword() {
  if (!userPassword.value && !ownerPassword.value) return
  await fileStore.setDocPassword(
    userPassword.value || undefined,
    ownerPassword.value || undefined
  )
  saved.value = true
  setTimeout(() => emit('close'), 1500)
}
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40" @click.self="emit('close')">
    <div class="bg-white rounded-xl shadow-2xl w-[380px]">
      <div class="flex items-center justify-between px-5 py-4 border-b border-slate-200">
        <h2 class="text-base font-semibold text-slate-800">🔒 设置密码保护</h2>
        <button @click="emit('close')" class="text-slate-400 hover:text-slate-600 text-lg leading-none">✕</button>
      </div>

      <div class="p-5 flex flex-col gap-4">
        <div v-if="saved" class="text-center py-4">
          <span class="text-green-600 font-medium">✅ 密码已设置，保存文件时生效</span>
        </div>

        <template v-else>
          <div>
            <label class="text-xs text-slate-500 block mb-1">用户密码（打开文档时需要）</label>
            <input
              v-model="userPassword"
              type="password"
              placeholder="留空则不设置"
              class="w-full p-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-400"
            />
          </div>
          <div>
            <label class="text-xs text-slate-500 block mb-1">所有者密码（用于完全控制）</label>
            <input
              v-model="ownerPassword"
              type="password"
              placeholder="留空则不设置"
              class="w-full p-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-400"
            />
          </div>
          <p class="text-xs text-slate-400">
            设置密码后，保存文件时会应用加密。请务必记住密码，丢失后无法恢复。
          </p>
        </template>
      </div>

      <div class="flex justify-end gap-2 px-5 py-4 border-t border-slate-200">
        <button @click="emit('close')" class="px-4 py-2 border border-slate-200 rounded-lg text-sm hover:bg-slate-50 transition-colors">
          {{ saved ? '关闭' : '取消' }}
        </button>
        <button
          v-if="!saved"
          @click="handleSetPassword"
          :disabled="!userPassword && !ownerPassword"
          class="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          设置密码
        </button>
      </div>
    </div>
  </div>
</template>
