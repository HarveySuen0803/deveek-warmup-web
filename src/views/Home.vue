<template>
  <div class="p-4">
    <div class="flex flex-row gap-4 mb-16">
      <div class="flex-1">
        <PieChart title="Cache Choice" chartType="cache_choice" />
      </div>
      <div class="flex-1">
        <PieChart title="Warmup Choice" chartType="warmup_choice" />
      </div>
      <div class="flex-1">
        <PieChart title="Hit Expand Choice" chartType="hit_expand_choice" />
      </div>
    </div>

    <SpotTable 
      :spots="spots" 
      @set-spot="onSetSpot" 
      @navigate-to-detail="navigateToDetail"
      @delete-spots="deleteSpots"
      @change-filters="updateFilters"
      class="mb-16"
    />
    
    <Toast />
  </div>
</template>

<script setup lang="ts">
import Toast from 'primevue/toast'
import { useToast } from 'primevue/usetoast'
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { spotService } from '../api/services'
import PieChart from '../components/PieChart.vue'
import SpotTable from '../components/SpotTable.vue'
import { useSharedStore } from '../stores'
import type { WarmupSpotWithPerformance } from '../types/warmup'

const toast = useToast()
const router = useRouter()
const spots = ref<WarmupSpotWithPerformance[]>([])
const sharedStore = useSharedStore()

// Filter values
const filters = ref<{
  id?: string;
  appKey?: string;
  name?: string;
  className?: string;
  methodName?: string;
}>({})

const getSpotsWithPerformance = async () => {
  try {
    // Calculate dates
    const today = new Date()
    const beginDate = new Date(today)
    beginDate.setDate(today.getDate() - 7)
    
    // Format dates to yyyy-MM-dd format
    const formatDate = (date: Date) => {
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      return `${year}-${month}-${day}`
    }
    
    const formattedBeginDate = formatDate(beginDate)
    const formattedEndDate = formatDate(today)
    
    // Create parameters object with date range
    const params: {
      id?: string;
      appKey?: string;
      name?: string;
      className?: string;
      methodName?: string;
      pageNo: number;
      pageSize: number;
      beginDate: string;
      endDate: string;
    } = {
      pageNo: 1,
      pageSize: 10,
      beginDate: formattedBeginDate,
      endDate: formattedEndDate
    }
    
    // Add filter parameters if they exist
    if (filters.value.id) {
      params.id = filters.value.id
    }
    
    if (filters.value.appKey) {
      params.appKey = filters.value.appKey
    }
    
    if (filters.value.name) {
      params.name = filters.value.name
    }
    
    if (filters.value.className) {
      params.className = filters.value.className
    }
    
    if (filters.value.methodName) {
      params.methodName = filters.value.methodName
    }
    
    // Call API with parameters
    const { data } = await spotService.getSpotsWithPerformance(params)
    spots.value = data
  } catch (error) {
    toast.add({ severity: 'error', summary: 'failed to get spots', life: 500 })
  }
}

const updateFilters = (newFilters: {
  id?: string;
  appKey?: string;
  name?: string;
  className?: string;
  methodName?: string;
}) => {
  filters.value = newFilters
  getSpotsWithPerformance()
}

const onSetSpot = async (spot: WarmupSpotWithPerformance) => {
  try {
    await spotService.setSpot(spot)
    toast.add({ severity: 'success', summary: 'success', life: 500 })
  } catch (error) {
    console.error('Failed to save spot:', error)
    toast.add({ severity: 'error', summary: 'failure', life: 500 })
  }
}

const deleteSpots = async (selectedSpots: WarmupSpotWithPerformance[]) => {
  try {
    await spotService.deleteSpots({
      ids: selectedSpots.map(spot => spot.id)
    })
    toast.add({ severity: 'success', summary: 'success', life: 500 })
    // Refresh spots list after deletion
    await getSpotsWithPerformance()
  } catch (error) {
    console.error('Failed to delete spots:', error)
    toast.add({ severity: 'error', summary: 'failed to delete spots', life: 500 })
  }
}

const navigateToDetail = (spot: WarmupSpotWithPerformance) => {
  sharedStore.setSpot(spot)
  router.push({
    name: 'analysis-view',
    params: {
      id: spot.id
    }
  })
}

onMounted(async () => {
  await getSpotsWithPerformance()
})
</script>

<style scoped>
:deep(.p-dialog-content) {
  max-height: 70vh;
  overflow-y: auto;
}
</style>
