<script setup lang="ts">
import LeftToolbar from './LeftToolbar.vue'
import CanvasArea from './CanvasArea.vue'
import PropertyPanel from './PropertyPanel.vue'
</script>

<template>
  <div class="flex-1 flex overflow-hidden">
    <LeftToolbar />
    <CanvasArea />
    <PropertyPanel />
  </div>
</template>
