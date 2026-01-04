<template>
  <div class="p-4" v-if="spot">
    <LogTable
      :logs="logs"
      :spotId="spot.id as string"
      :initialDateRange="logDateRange"
      @generate="generateJobs"
      @delete="deleteLogs"
      @export="exportLogs"
      @changeFilters="updateLogFilters"
      class="mb-16"
    />

    <ArchitectureVisualization 
      :appKey="appKey" 
      class="mb-16"
      @hubSelected="handleHubSelected"
      @podSelected="handlePodSelected"
    />

    <Toast />
  </div>
  <div v-else class="p-4 flex justify-center items-center h-screen">
    <p class="text-lg">Loading spot details...</p>
  </div>
</template>

<script setup lang="ts">
import Toast from 'primevue/toast'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { hubService, logService, spotService } from '../api/services'
import ArchitectureVisualization from '../components/ArchitectureVisualization.vue'
import LogTable from '../components/LogTable.vue'
import { useSharedStore } from '../stores'
import type { WarmupHub, WarmupLog, WarmupPod, WarmupSpot } from '../types/warmup'

const route = useRoute()
const router = useRouter()
const sharedStore = useSharedStore()
const spot = ref<WarmupSpot | null>(null)
const spotId = computed(() => route.params.id as string)

// Computed property to get appKey from spot
const appKey = computed(() => spot.value?.appKey as string)

const toast = useToast()

const logs = ref<WarmupLog[]>([])

// Get date from query params or use today's date
const getInitialDateFromRoute = () => {
  const dateParam = route.query.date as string
  if (dateParam) {
    return { 
      beginDate: dateParam, 
      endDate: dateParam 
    }
  }
  
  // If not in query params, check the store
  if (sharedStore.selectedDate) {
    return {
      beginDate: sharedStore.selectedDate,
      endDate: sharedStore.selectedDate
    }
  }
  
  // If not in store, use today
  return sharedStore.getTodayDateRange()
}

// Log filters
const logDateRange = ref(getInitialDateFromRoute())
const logHash = ref<string | undefined>(undefined)
const logStatus = ref<number | undefined>(undefined)

// Handle Hub and Pod selection events
const handleHubSelected = (hub: WarmupHub | null) => {
  sharedStore.setSelectedHub(hub)
}

const handlePodSelected = (pod: WarmupPod | null) => {
  sharedStore.setSelectedPod(pod)
}

const updateLogFilters = (newParams: {
  beginDate: string
  endDate: string
  logHash?: string
  status?: number
}) => {
  logDateRange.value = {
    beginDate: newParams.beginDate,
    endDate: newParams.endDate
  }
  logHash.value = newParams.logHash
  logStatus.value = newParams.status
  getLogs()
}

const getLogs = async () => {
  try {
    const spotId = spot.value?.id as string

    // Create parameters object for the API call
    const params: {
      spotId: string
      beginDate: string
      endDate: string
      logHash?: string
      status?: number
    } = {
      spotId,
      beginDate: logDateRange.value.beginDate,
      endDate: logDateRange.value.endDate
    }

    // Add logHash if available
    if (logHash.value) {
      params.logHash = logHash.value
    }
    
    // Add status filter if available
    if (logStatus.value !== undefined) {
      params.status = logStatus.value
    }

    const response = await logService.getLogs(params)
    logs.value = response.data
  } catch (error) {
    toast.add({ severity: 'error', summary: 'failed to get logs', life: 500 })
  }
}

const deleteLogs = async (selectedLogs: WarmupLog[]) => {
  try {
    await logService.deleteLogs({ logIds: selectedLogs.map((log) => log.id) })
    toast.add({ severity: 'success', summary: 'success', life: 500 })
    await getLogs()
  } catch (error) {
    toast.add({
      severity: 'error',
      summary: 'failed to delete logs',
      life: 500
    })
  }
}

const generateJobs = async (selectedLogs: WarmupLog[]) => {
  try {
    // Create options object with Hub and Pod information if available
    const option: {
      hubHost?: string
      hubRpcPort?: number
      podHost?: string
      podRpcPort?: number
    } = {}
    
    // Add Hub info if selected in shared store
    if (sharedStore.selectedHub) {
      option.hubHost = sharedStore.selectedHub.host
      option.hubRpcPort = sharedStore.selectedHub.rpcPort
    }
    
    // Add Pod info if selected in shared store
    if (sharedStore.selectedPod) {
      option.podHost = sharedStore.selectedPod.host
      option.podRpcPort = sharedStore.selectedPod.rpcPort
    }
    
    await hubService.genJobs({
      spotId: spotId.value,
      logIds: selectedLogs.map((log) => log.id),
      option: Object.keys(option).length > 0 ? option : undefined
    })
    
    toast.add({ severity: 'success', summary: 'success', life: 500 })
    
    // Navigate to jobs page after generating jobs
    router.push(`/job-view/${spotId.value}?date=${logDateRange.value.beginDate}`)
  } catch (error) {
    toast.add({
      severity: 'error',
      summary: 'failed to generate jobs',
      life: 500
    })
  }
}

const exportLogs = async (selectedLogs: WarmupLog[]) => {
  try {
    // Use responseType: 'blob' directly in the API call to get the binary data
    const response = await logService.exportLogs({ 
      logIds: selectedLogs.map((log) => log.id) 
    })
    
    // The response is already a blob when using responseType: 'blob'
    const blob = response.data
    
    // Extract filename from Content-Disposition header if available
    const contentDisposition = response.headers?.['content-disposition']
    let filename = 'logs.txt'
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename=([^;]+)/)
      if (filenameMatch && filenameMatch[1]) {
        filename = filenameMatch[1].replace(/"/g, '')
      }
    }
    
    // Create download link
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    window.URL.revokeObjectURL(url)
    document.body.removeChild(link)
    
    toast.add({ severity: 'success', summary: 'Logs exported successfully', life: 500 })
  } catch (error) {
    console.error('Export error:', error)
    toast.add({
      severity: 'error',
      summary: 'Failed to export logs',
      life: 500
    })
  }
}

// Watch for changes in the store's selected date
watch(() => sharedStore.selectedDate, (newDate) => {
  if (newDate) {
    logDateRange.value = {
      beginDate: newDate,
      endDate: newDate
    }
    getLogs()
  }
})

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

onMounted(async () => {
  await fetchSpotData()
  await getLogs()
})
</script> 