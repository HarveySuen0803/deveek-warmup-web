<template>
  <div class="p-4" v-if="pattern && appKey">
    <DataViewer :initial-pattern="pattern" :initial-app-key="appKey" />
  </div>
  <div v-else class="p-4 flex justify-center items-center h-screen">
    <p class="text-lg">Loading spot details...</p>
  </div>
  <Toast />
</template>

<script setup lang="ts">
import Toast from 'primevue/toast'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { spotService } from '../api/services'
import DataViewer from '../components/DataViewer.vue'
import { useSharedStore } from '../stores'
import type { WarmupSpot } from '../types/warmup'

const route = useRoute()
const sharedStore = useSharedStore()
const spot = ref<WarmupSpot | null>(null)
const spotId = computed(() => route.params.id as string)
const pattern = ref<string>()
const appKey = ref<string>()
const toast = useToast()

const fetchSpotData = async () => {
  try {
    if (sharedStore.spot) {
      spot.value = sharedStore.spot
      return
    }
    if (!spotId.value) {
      throw new Error('Spot ID is missing from route parameters')
    }
    const { data } = await spotService.getSpot({ id: spotId.value })
    spot.value = data;
    sharedStore.setSpot(data)
  } catch (error) {
    console.error('Failed to fetch spot data:', error)
    toast.add({ severity: 'error', summary: 'Failed to fetch spot data', life: 3000 })
  }
}

const setPattern = async () => {
  if (!spot.value) {
    return
  }
  pattern.value = spot.value.appKey + ":" + spot.value.id
  appKey.value = spot.value.appKey
}

onMounted(async () => {
  await fetchSpotData()
  await setPattern()
})
</script> 