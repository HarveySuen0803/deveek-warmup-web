<template>
  <div class="cache-page">
    <DataViewer initialAppKey="" />
  </div>
</template>

<script setup lang="ts">
import DataViewer from '../components/DataViewer.vue'
</script>

<style scoped>
.cache-page {
  padding: 1rem;
}

.page-header {
  margin-bottom: 1rem;
}

.page-header h1 {
  margin: 0;
  font-size: 1.5rem;
  color: var(--text-color);
}

.page-header p {
  margin: 0.5rem 0 0 0;
  color: var(--text-color-secondary);
}
</style> 