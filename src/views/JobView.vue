<template>
  <div class="p-4" v-if="spot">
    <JobTable
      :jobs="jobs"
      :initialDateRange="jobDateRange"
      :selectedHub="sharedStore.selectedHub"
      :selectedPod="sharedStore.selectedPod"
      @execute="executeJobs"
      @delete="deleteJobs"
      @changeFilters="updateJobFilters"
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
import { useRoute } from 'vue-router'
import { hubService, jobService, spotService } from '../api/services'
import ArchitectureVisualization from '../components/ArchitectureVisualization.vue'
import JobTable from '../components/JobTable.vue'
import { useSharedStore } from '../stores'
import type { WarmupHub, WarmupJob, WarmupPod, WarmupSpot } from '../types/warmup'

const route = useRoute()
const sharedStore = useSharedStore()
const spot = ref<WarmupSpot | null>(null)
const spotId = computed(() => route.params.id as string)

// Computed property to get appKey from spot
const appKey = computed(() => spot.value?.appKey as string)

const toast = useToast()

const jobs = ref<WarmupJob[]>([])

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

// Job filters
const jobDateRange = ref(getInitialDateFromRoute())
const jobLogHash = ref<string | undefined>(undefined)
const jobHash = ref<string | undefined>(undefined)
const jobStatus = ref<number | undefined>(undefined)

// Handle Hub and Pod selection events
const handleHubSelected = (hub: WarmupHub | null) => {
  sharedStore.setSelectedHub(hub)
}

const handlePodSelected = (pod: WarmupPod | null) => {
  sharedStore.setSelectedPod(pod)
}

const updateJobFilters = (newParams: {
  beginDate: string
  endDate: string
  logHash?: string
  jobHash?: string
  status?: number
}) => {
  jobDateRange.value = {
    beginDate: newParams.beginDate,
    endDate: newParams.endDate
  }
  jobLogHash.value = newParams.logHash
  jobHash.value = newParams.jobHash
  jobStatus.value = newParams.status
  getJobs()
}

const getJobs = async () => {
  try {
    const beginDate = jobDateRange.value.beginDate
    const endDate = jobDateRange.value.endDate

    // Create parameters object for the API call
    const params: {
      spotId: string
      beginDate: string
      endDate: string
      logHash?: string
      jobHash?: string
      status?: number
    } = { spotId: spotId.value, beginDate, endDate }

    // Add hash filters if available
    if (jobLogHash.value) {
      params.logHash = jobLogHash.value
    }

    if (jobHash.value) {
      params.jobHash = jobHash.value
    }
    
    // Add status filter if available
    if (jobStatus.value !== undefined) {
      params.status = jobStatus.value
    }

    const response = await jobService.getJobs(params)
    jobs.value = response.data
  } catch (error) {
    toast.add({ severity: 'error', summary: 'failed to get jobs', life: 500 })
  }
}

const executeJobs = async (selectedJobs: WarmupJob[]) => {
  try {
    // Create options object with Hub and Pod information if available
    const option: {
      hubHost?: string
      hubRpcPort?: number
      podHost?: string
      podRpcPort?: number
    } = {}
    
    // Add Hub info if selected
    if (sharedStore.selectedHub) {
      option.hubHost = sharedStore.selectedHub.host
      option.hubRpcPort = sharedStore.selectedHub.rpcPort
    }
    
    // Add Pod info if selected
    if (sharedStore.selectedPod) {
      option.podHost = sharedStore.selectedPod.host
      option.podRpcPort = sharedStore.selectedPod.rpcPort
    }
    
    await hubService.executeJobs({ 
      jobIds: selectedJobs.map((job) => job.id),
      option: Object.keys(option).length > 0 ? option : undefined
    })
    
    toast.add({ severity: 'success', summary: 'success', life: 500 })
    await getJobs()
  } catch (error) {
    toast.add({
      severity: 'error',
      summary: 'failed to execute jobs',
      life: 500
    })
  }
}

const deleteJobs = async (selectedJobs: WarmupJob[]) => {
  try {
    await jobService.deleteJobs({ jobIds: selectedJobs.map((job) => job.id) })
    toast.add({ severity: 'success', summary: 'success', life: 500 })
    await getJobs()
  } catch (error) {
    toast.add({
      severity: 'error',
      summary: 'failed to delete jobs',
      life: 500
    })
  }
}

// Watch for changes in the store's selected date
watch(() => sharedStore.selectedDate, (newDate) => {
  if (newDate) {
    jobDateRange.value = {
      beginDate: newDate,
      endDate: newDate
    }
    getJobs()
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
  await getJobs()
})
</script> 