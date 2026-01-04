<template>
  <div class="p-4" v-if="spot">
    <TrendChart 
      title="Performance Trend"
      :trendData="performanceData"
      :loading="performanceLoading"
      :error="performanceError"
      :initialDateRange="performanceDateRange"
      :chartConfig="performanceChartConfig"
      :summaryConfig="performanceSummaryConfig"
      yAxisLabel="Response Time (ms)"
      :isDataEmpty="(data) => !data?.details?.length"
      :tooltipFormat="(context) => `${context.dataset.label}: ${context.raw}ms`"
      @changeFilters="updatePerformanceFilters"
      @selectDate="handleDateSelection"
      class="mb-16"
      v-if="isMounted"
    />

    <TrendChart 
      title="Cache Hit Rate Trend"
      :trendData="trendData"
      :loading="trendLoading"
      :error="trendError"
      :initialDateRange="trendDateRange"
      :chartConfig="cacheHitRateChartConfig"
      :summaryConfig="cacheHitRateSummaryConfig"
      yAxisLabel="Hit Rate (%)"
      :isDataEmpty="(data) => !data?.details?.length"
      :tooltipFormat="(context) => formatCacheHitRateTooltip(context)"
      @changeFilters="updateTrendFilters"
      @selectDate="handleDateSelection"
      class="mb-16"
      v-if="isMounted"
    />

    <TrendChart 
      title="Log Status Trend"
      :trendData="logStatusData"
      :loading="logStatusLoading"
      :error="logStatusError"
      :initialDateRange="logStatusDateRange"
      :chartConfig="logStatusChartConfig"
      :summaryConfig="logStatusSummaryConfig"
      yAxisLabel="Count"
      :isDataEmpty="(data) => !data?.details?.length"
      :tooltipFormat="(context) => formatLogStatusTooltip(context)"
      @changeFilters="updateLogStatusFilters"
      @selectDate="handleDateSelection"
      class="mb-16"
      v-if="isMounted"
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
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { logService, performanceService, spotService } from '../api/services'
import TrendChart from '../components/TrendChart.vue'
import { useSharedStore } from '../stores'
import type { CacheHitRateTrend, PerformanceTrend, WarmupLogStatusRateTrend, WarmupSpot } from '../types/warmup'

const route = useRoute()
const router = useRouter()
const sharedStore = useSharedStore()
const spot = ref<WarmupSpot | null>(null)
const spotId = computed(() => route.params.id as string)

const toast = useToast()
const isMounted = ref(false)

// 定义获取最近7天日期范围的辅助函数
const getLast7DaysRange = () => {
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

// 新增：缓存命中率趋势数据状态
const trendData = ref<CacheHitRateTrend>({
  details: [],
  summary: { rate: 0, hits: 0, total: 0 }
})
const trendLoading = ref(true) // Start with loading state
const trendError = ref<string | null>(null)
const trendDateRange = ref(getLast7DaysRange())

// New state for performance trend chart
const performanceData = ref<PerformanceTrend>({
  details: [],
  summary: { date: '', average: '0', tp50: '0', tp90: '0', tp95: '0', tp99: '0' }
})
const performanceLoading = ref(true)
const performanceError = ref<string | null>(null)
const performanceDateRange = ref(getLast7DaysRange())

// New state for log status rate trend chart
const logStatusData = ref<WarmupLogStatusRateTrend>({
  details: [],
  summary: { success: 0, failure: 0, skipped: 0, unknown: 0 }
})
const logStatusLoading = ref(true)
const logStatusError = ref<string | null>(null)
const logStatusDateRange = ref(getLast7DaysRange())

const handleDateSelection = (selectedDate: string) => {
  // Update shared store with selected date
  sharedStore.setSelectedDate(selectedDate)
  
  // If we want to navigate to the logs page with the selected date:
  router.push(`/log-view/${spotId.value}?date=${selectedDate}`)
}

const updateTrendFilters = (newParams: {
  beginDate: string
  endDate: string
}) => {
  trendDateRange.value = {
    beginDate: newParams.beginDate,
    endDate: newParams.endDate
  }
  getCacheHitRateTrend()
}

const getCacheHitRateTrend = async () => {
  trendLoading.value = true
  trendError.value = null
  
  try {
    if (!spotId) {
      throw new Error('Spot ID is required')
    }
    
    const { data } = await logService.getCacheHitRateTrend({
      spotId: spotId.value,
      granularity: 'day',
      beginDate: trendDateRange.value.beginDate,
      endDate: trendDateRange.value.endDate
    })
    
    // After data is loaded and before updating the ref
    trendData.value = data
    
    // Ensure the data has the proper structure before updating
    if (!data.details || !Array.isArray(data.details)) {
      trendData.value = {
        details: [],
        summary: data.summary || { rate: 0, hits: 0, total: 0 }
      }
    }
    
    // Allow the DOM to update
    await nextTick()
  } catch (err) {
    console.error('Failed to get trend data:', err)
    trendError.value = 'Failed to get cache hit rate trend data'
    toast.add({ severity: 'error', summary: trendError.value, life: 3000 })
  } finally {
    trendLoading.value = false
  }
}

// Update performance chart filters
const updatePerformanceFilters = (newParams: {
  beginDate: string
  endDate: string
}) => {
  performanceDateRange.value = {
    beginDate: newParams.beginDate,
    endDate: newParams.endDate
  }
  // 调用API获取新数据
  getPerformanceTrend()
}

// Update log status chart filters
const updateLogStatusFilters = (newParams: {
  beginDate: string
  endDate: string
}) => {
  logStatusDateRange.value = {
    beginDate: newParams.beginDate,
    endDate: newParams.endDate
  }
  // Call API to get new data
  getLogStatusRateTrend()
}

// 添加获取性能趋势数据的方法
const getPerformanceTrend = async () => {
  performanceLoading.value = true
  performanceError.value = null
  
  try {
    const { data } = await performanceService.getPerformanceTrend({
      spotId: spotId.value,
      granularity: 'day',
      beginDate: performanceDateRange.value.beginDate,
      endDate: performanceDateRange.value.endDate
    })
    
    // 更新性能趋势数据
    performanceData.value = data
    
    // 确保数据有正确的结构
    if (!data.details || !Array.isArray(data.details)) {
      performanceData.value = {
        details: [],
        summary: data.summary || { date: '', average: '0', tp50: '0', tp90: '0', tp95: '0', tp99: '0' }
      }
    }
    
    // 允许DOM更新
    await nextTick()
  } catch (err) {
    console.error('Failed to get performance trend data:', err)
    performanceError.value = 'Failed to get performance trend data'
    toast.add({ severity: 'error', summary: performanceError.value, life: 3000 })
  } finally {
    performanceLoading.value = false
  }
}

// Get log status rate trend data
const getLogStatusRateTrend = async () => {
  logStatusLoading.value = true
  logStatusError.value = null
  
  try {
    const { data } = await logService.getLogStatusRateTrend({
      spotId: spotId.value,
      granularity: 'day',
      beginDate: logStatusDateRange.value.beginDate,
      endDate: logStatusDateRange.value.endDate
    })
    
    // Update log status trend data
    logStatusData.value = data
    
    // Ensure the data has the proper structure
    if (!data.details || !Array.isArray(data.details)) {
      logStatusData.value = {
        details: [],
        summary: data.summary || { success: 0, failure: 0, skipped: 0, unknown: 0 }
      }
    }
    
    // Allow DOM updates
    await nextTick()
  } catch (err) {
    console.error('Failed to get log status trend data:', err)
    logStatusError.value = 'Failed to get log status trend data'
    toast.add({ severity: 'error', summary: logStatusError.value, life: 3000 })
  } finally {
    logStatusLoading.value = false
  }
}

// 添加缓存命中率图表配置
const cacheHitRateChartConfig = computed(() => {
  if (!trendData.value?.details?.length) {
    return {
      labels: [],
      datasets: []
    }
  }
  
  const labels = trendData.value.details.map(item => item.date)
  const rates = trendData.value.details.map(item => item.rate)
  
  return {
    labels,
    datasets: [
      {
        label: 'Cache Hit Rate (%)',
        data: rates,
        fill: false,
        borderColor: '#2196F3',
        tension: 0.4,
        backgroundColor: 'rgba(33, 150, 243, 0.2)',
        pointRadius: 5,
        pointHoverRadius: 8,
        pointBackgroundColor: '#2196F3',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointHoverBackgroundColor: '#1565C0',
        pointHoverBorderColor: '#fff',
        pointHoverBorderWidth: 2,
        pointStyle: 'circle',
        pointHitRadius: 10
      }
    ]
  }
})

// Add log status chart configuration
const logStatusChartConfig = computed(() => {
  if (!logStatusData.value?.details?.length) {
    return {
      labels: [],
      datasets: []
    }
  }
  
  const details = logStatusData.value.details
  const labels = details.map(item => item.date)
  
  return {
    labels,
    datasets: [
      {
        label: 'Success',
        data: details.map(item => item.success),
        borderColor: '#4CAF50',
        backgroundColor: 'rgba(76, 175, 80, 0.2)',
        tension: 0.4,
        pointRadius: 4
      },
      {
        label: 'Failure',
        data: details.map(item => item.failure),
        borderColor: '#F44336',
        backgroundColor: 'rgba(244, 67, 54, 0.2)',
        tension: 0.4,
        pointRadius: 4
      },
      {
        label: 'Skipped',
        data: details.map(item => item.skipped),
        borderColor: '#FF9800',
        backgroundColor: 'rgba(255, 152, 0, 0.2)',
        tension: 0.4,
        pointRadius: 4
      },
      {
        label: 'Unknown',
        data: details.map(item => item.unknown),
        borderColor: '#9E9E9E',
        backgroundColor: 'rgba(158, 158, 158, 0.2)',
        tension: 0.4,
        pointRadius: 4
      }
    ]
  }
})

// 添加缓存命中率图表摘要配置
const cacheHitRateSummaryConfig = computed(() => {
  if (!trendData.value?.summary) {
    return []
  }
  
  return [
    {
      label: 'Overall Hit Rate',
      value: trendData.value.summary.rate,
      unit: '%'
    },
    {
      label: 'Cache Hits',
      value: trendData.value.summary.hits,
      unit: ''
    },
    {
      label: 'Total Requests',
      value: trendData.value.summary.total,
      unit: ''
    }
  ]
})

// Add log status summary configuration
const logStatusSummaryConfig = computed(() => {
  if (!logStatusData.value?.summary) {
    return []
  }
  
  return [
    {
      label: 'Success',
      value: logStatusData.value.summary.success,
      unit: ''
    },
    {
      label: 'Failure',
      value: logStatusData.value.summary.failure,
      unit: ''
    },
    {
      label: 'Skipped',
      value: logStatusData.value.summary.skipped,
      unit: ''
    },
    {
      label: 'Unknown',
      value: logStatusData.value.summary.unknown,
      unit: ''
    }
  ]
})

// 性能趋势图表配置
const performanceChartConfig = computed(() => {
  if (!performanceData.value?.details?.length) {
    return {
      labels: [],
      datasets: []
    }
  }
  
  const details = performanceData.value.details
  const labels = details.map(item => item.date)
  
  return {
    labels,
    datasets: [
      {
        label: 'Average (ms)',
        data: details.map(item => Number(item.average)),
        borderColor: '#2196F3',
        backgroundColor: 'rgba(33, 150, 243, 0.2)',
        tension: 0.4,
        pointRadius: 4
      },
      {
        label: 'TP50 (ms)',
        data: details.map(item => Number(item.tp50)),
        borderColor: '#4CAF50',
        backgroundColor: 'rgba(76, 175, 80, 0.2)',
        tension: 0.4,
        pointRadius: 4
      },
      {
        label: 'TP90 (ms)',
        data: details.map(item => Number(item.tp90)),
        borderColor: '#FF9800',
        backgroundColor: 'rgba(255, 152, 0, 0.2)',
        tension: 0.4,
        pointRadius: 4
      },
      {
        label: 'TP99 (ms)',
        data: details.map(item => Number(item.tp99)),
        borderColor: '#F44336',
        backgroundColor: 'rgba(244, 67, 54, 0.2)',
        tension: 0.4,
        pointRadius: 4
      }
    ]
  }
})

// 性能趋势图表摘要配置
const performanceSummaryConfig = computed(() => {
  if (!performanceData.value?.summary) {
    return []
  }
  
  return [
    {
      label: 'Average Response Time',
      value: performanceData.value.summary.average,
      unit: 'ms'
    },
    {
      label: 'TP50',
      value: performanceData.value.summary.tp50,
      unit: 'ms'
    },
    {
      label: 'TP90',
      value: performanceData.value.summary.tp90,
      unit: 'ms'
    },
    {
      label: 'TP99',
      value: performanceData.value.summary.tp99,
      unit: 'ms'
    }
  ]
})

// Format log status tooltip
const formatLogStatusTooltip = (context: any) => {
  const detail = logStatusData.value.details[context.dataIndex]
  if (!detail) return ''
  return `${context.dataset.label}: ${context.raw}`
}

// 格式化缓存命中率工具提示
const formatCacheHitRateTooltip = (context: any) => {
  const detail = trendData.value.details[context.dataIndex]
  if (!detail) return ''
  return `Hit Rate: ${detail.rate}%`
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
    spot.value = data;
    sharedStore.setSpot(data)
  } catch (error) {
    console.error('Failed to fetch spot data:', error)
    toast.add({ severity: 'error', summary: 'Failed to fetch spot data', life: 3000 })
  }
}

onMounted(async () => {
  // Set date ranges
  trendDateRange.value = getLast7DaysRange()
  performanceDateRange.value = getLast7DaysRange()
  logStatusDateRange.value = getLast7DaysRange()

  try {
    // Fetch spot data first
    await fetchSpotData()
    
    // Call data loading functions 
    await getCacheHitRateTrend()
    await getPerformanceTrend()
    await getLogStatusRateTrend()
    
    // Allow for DOM updates
    await nextTick()
    
    // Set mounted flag to true only after everything is loaded
    setTimeout(() => {
      isMounted.value = true
    }, 200)
  } catch (error) {
    console.error('Error initializing page:', error)
    toast.add({ 
      severity: 'error', 
      summary: 'Failed to initialize page', 
      detail: 'Please try refreshing the page', 
      life: 3000 
    })
  }
})
</script> 