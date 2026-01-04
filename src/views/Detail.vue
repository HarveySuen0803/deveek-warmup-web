<template>
  <div class="p-4" v-if="spot">
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
      <div @click="navigateTo('trend-view')" class="bg-white p-6 rounded-lg shadow-md hover:shadow-lg cursor-pointer transition-all border border-gray-200">
        <h2 class="text-xl font-semibold mb-2 text-blue-600">Trend View</h2>
        <p class="text-gray-600">View performance metrics and cache hit rate trends over time.</p>
      </div>
      
      <div @click="navigateTo('log-view')" class="bg-white p-6 rounded-lg shadow-md hover:shadow-lg cursor-pointer transition-all border border-gray-200">
        <h2 class="text-xl font-semibold mb-2 text-green-600">Log View</h2>
        <p class="text-gray-600">View and manage log entries, generate warmup jobs from logs.</p>
      </div>
      
      <div @click="navigateTo('job-view')" class="bg-white p-6 rounded-lg shadow-md hover:shadow-lg cursor-pointer transition-all border border-gray-200">
        <h2 class="text-xl font-semibold mb-2 text-orange-600">Job View</h2>
        <p class="text-gray-600">Manage warmup jobs and visualize system architecture.</p>
      </div>
      
      <div @click="navigateTo('data-view')" class="bg-white p-6 rounded-lg shadow-md hover:shadow-lg cursor-pointer transition-all border border-gray-200">
        <h2 class="text-xl font-semibold mb-2 text-purple-600">Data View</h2>
        <p class="text-gray-600">View and manage cached items for this application.</p>
      </div>
    </div>
  </div>
  <div v-else class="p-4 flex justify-center items-center h-screen">
    <p class="text-lg">Loading spot details...</p>
  </div>
</template>

<script setup lang="ts">
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { spotService } from '../api/services'
import { useSharedStore } from '../stores/sharedStore'
import type { WarmupSpot } from '../types/warmup'

const route = useRoute()
const router = useRouter()
const sharedStore = useSharedStore()
const spotId = computed(() => route.params.id as string)
const spot = ref<WarmupSpot | null>(null)
const toast = useToast()
const navigateTo = (page: string) => {
  router.push(`/${page}/${spotId.value}`)
}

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
    sharedStore.setSpot(data)
  } catch (error) {
    console.error('Failed to fetch spot data:', error)
    toast.add({ severity: 'error', summary: 'Failed to fetch spot data', life: 3000 })
  }
}

onMounted(async () => {
  await fetchSpotData()
})
</script>

<style scoped>
.grid > div {
  transition: transform 0.2s;
}

.grid > div:hover {
  transform: translateY(-5px);
}
</style>
