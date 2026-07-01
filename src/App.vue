<script setup lang="ts">
import { ref } from 'vue'
import TopMenu from './components/TopMenu.vue'
import MainLayout from './components/MainLayout.vue'
import MergeDialog from './components/MergeDialog.vue'
import SplitDialog from './components/SplitDialog.vue'
import PasswordDialog from './components/PasswordDialog.vue'
import { useFileStore } from './composables/useFileStore'

const fileStore = useFileStore()

interface DialogState {
  merge: boolean
  split: boolean
  password: boolean
}

const dialogs = ref<DialogState>({
  merge: false,
  split: false,
  password: false,
})

function openDialog(name: keyof DialogState) {
  dialogs.value[name] = true
}

function closeDialog(name: keyof DialogState) {
  dialogs.value[name] = false
}
</script>

<template>
  <div class="h-screen w-screen flex flex-col bg-white overflow-hidden">
    <TopMenu
      @open-merge="openDialog('merge')"
      @open-split="openDialog('split')"
      @open-password="openDialog('password')"
    />

    <MainLayout />

    <!-- Global error toast -->
    <div
      v-if="fileStore.state.error"
      class="fixed bottom-6 left-1/2 -translate-x-1/2 bg-red-600 text-white px-4 py-2 rounded-lg shadow-lg text-sm z-50 flex items-center gap-2"
    >
      <span>{{ fileStore.state.error }}</span>
      <button @click="fileStore.clearError()" class="text-white/80 hover:text-white font-bold">✕</button>
    </div>

    <MergeDialog v-if="dialogs.merge" @close="closeDialog('merge')" />
    <SplitDialog v-if="dialogs.split" @close="closeDialog('split')" />
    <PasswordDialog v-if="dialogs.password" @close="closeDialog('password')" />
  </div>
</template>
