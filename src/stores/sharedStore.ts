import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { WarmupHub, WarmupPod, WarmupSpot } from '../types/warmup'

export const useSharedStore = defineStore('shared', () => {
  // Shared state
  const spot = ref<WarmupSpot | null>(null)
  const selectedDate = ref<string | null>(null)
  const selectedHub = ref<WarmupHub | null>(null)
  const selectedPod = ref<WarmupPod | null>(null)

  // Methods to update state
  function setSpot(newSpot: WarmupSpot) {
    spot.value = newSpot
  }

  function setSelectedDate(date: string) {
    selectedDate.value = date
  }

  function setSelectedHub(hub: WarmupHub | null) {
    selectedHub.value = hub
  }

  function setSelectedPod(pod: WarmupPod | null) {
    selectedPod.value = pod
  }

  // Helper for getting today's date range
  function getTodayDateRange() {
    const today = new Date()
    const year = today.getFullYear()
    const month = String(today.getMonth() + 1).padStart(2, '0')
    const day = String(today.getDate()).padStart(2, '0')
    const formattedDate = `${year}-${month}-${day}`
    return { beginDate: formattedDate, endDate: formattedDate }
  }

  // Helper for getting last 7 days date range
  function getLast7DaysRange() {
    const today = new Date()
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(today.getDate() - 6) // 减6天，加上今天正好是7天
    
    const formatDate = (date: Date) => {
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      return `${year}-${month}-${day}`
    }
    
    return { 
      beginDate: formatDate(sevenDaysAgo), 
      endDate: formatDate(today) 
    }
  }

  return {
    selectedDate,
    spot,
    selectedHub,
    selectedPod,
    setSelectedDate,
    setSpot,
    setSelectedHub,
    setSelectedPod,
    getTodayDateRange,
    getLast7DaysRange
  }
}) 