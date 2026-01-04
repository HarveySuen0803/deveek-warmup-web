<template>
  <div class="card mb-4">
    <div class="mb-4 flex flex-wrap items-end justify-between gap-2">
      <!-- Left side - title -->
      <!-- <div class="text-lg font-semibold">{{ title }}</div> -->
      <div></div>
      <!-- Filter controls on the right side -->
      <div class="flex flex-wrap items-end gap-2">
        <div class="p-field">
          <DatePicker
            v-model="dateRange"
            selectionMode="range"
            dateFormat="yy-mm-dd"
            placeholder="Select date range"
            @hide="handleDateRangeChange"
            class="w-full md:w-36"
            size="small"
            panelClass="smaller-calendar"
            iconClass="text-xs"
          />
        </div>
      </div>
    </div>

    <div
      v-if="loading"
      class="justify-content-center align-items-center flex"
      style="height: 300px"
    >
      <ProgressSpinner />
    </div>
    <div
      v-else-if="error"
      class="justify-content-center align-items-center flex"
      style="height: 300px"
    >
      <div class="text-red-500">{{ error }}</div>
    </div>
    <div v-else-if="isDataReady" class="chart-container">
      <!-- Summary Stats Cards -->
      <div class="summary-stats mb-3 flex gap-4">
        <div
          v-for="(stat, index) in summaryStats"
          :key="index"
          class="stat-card border-round bg-surface-card dark:bg-surface-card shadow-1 p-3"
        >
          <div class="text-primary text-lg font-bold">
            {{ stat.value }}{{ stat.unit }}
          </div>
          <div class="text-color text-sm">{{ stat.label }}</div>
        </div>
      </div>

      <Chart
        ref="chartRef"
        type="line"
        :data="chartData"
        :options="chartOptions"
        style="height: 300px"
      />
    </div>
    <div
      v-else
      class="justify-content-center align-items-center flex"
      style="height: 300px"
    >
      <div class="text-gray-500">No data available</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import Chart from 'primevue/chart'
import DatePicker from 'primevue/datepicker'
import ProgressSpinner from 'primevue/progressspinner'
import { computed, nextTick, onMounted, ref, watch } from 'vue'

// Define the types for our props
interface SummaryItem {
  label: string
  value: string | number
  unit?: string
}

interface Dataset {
  label: string
  data: number[]
  borderColor: string
  backgroundColor: string
  tension?: number
  pointRadius?: number
}

// Props definition
const props = defineProps<{
  title: string
  trendData: any
  loading?: boolean
  error?: string | null
  initialDateRange?: { beginDate: string; endDate: string }
  // Chart configuration
  chartConfig: {
    labels: string[]
    datasets: Dataset[]
  }
  // Summary cards configuration
  summaryConfig: SummaryItem[]
  // Y axis label
  yAxisLabel?: string
  // Data empty check function
  isDataEmpty?: (data: any) => boolean
  // Tooltip format function
  tooltipFormat?: (context: any) => string
}>()

// Define event emitters
const emit = defineEmits<{
  changeFilters: [params: { beginDate: string; endDate: string }]
  selectDate: [date: string]
}>()

// Component state
const dateRange = ref<Date[] | null>(null)
const chartRef = ref(null)
const isDataReady = ref(false)

// Initialize component
onMounted(async () => {
  // Initialize date range
  if (props.initialDateRange) {
    const beginDate = new Date(props.initialDateRange.beginDate)
    const endDate = new Date(props.initialDateRange.endDate)
    dateRange.value = [beginDate, endDate]
  } else {
    // Default to last 7 days
    const today = new Date()
    const weekAgo = new Date()
    weekAgo.setDate(today.getDate() - 6)
    dateRange.value = [weekAgo, today]
  }

  // Give the DOM time to fully render
  await nextTick()

  // Check if data is available
  if (!props.isDataEmpty?.(props.trendData)) {
    setTimeout(() => {
      isDataReady.value = true
    }, 100)
  }
})

// Watch for changes in trendData props
watch(
  () => props.trendData,
  (newData) => {
    if (!props.isDataEmpty?.(newData)) {
      // Set isDataReady to true after a short delay to ensure DOM is ready
      setTimeout(() => {
        isDataReady.value = true
      }, 100)
    } else {
      isDataReady.value = false
    }
  },
  { deep: true, immediate: true }
)

// Watch for loading state changes
watch(
  () => props.loading,
  (isLoading) => {
    if (isLoading) {
      isDataReady.value = false
    }
  }
)

// Format date to YYYY-MM-DD
const formatDate = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// Handle date range changes
const handleDateRangeChange = () => {
  if (dateRange.value && dateRange.value.length === 2) {
    const beginDate = formatDate(dateRange.value[0])
    const endDate = formatDate(dateRange.value[1])

    // Emit change event to parent
    emit('changeFilters', { beginDate, endDate })
  }
}

// Chart data
const chartData = computed(() => {
  if (props.isDataEmpty?.(props.trendData)) {
    return {
      labels: [],
      datasets: []
    }
  }

  return props.chartConfig
})

// Chart options
const chartOptions = computed(() => {
  return {
    responsive: true,
    maintainAspectRatio: false,
    onClick: (_event: any, elements: any[]) => {
      if (elements && elements.length > 0) {
        const dataIndex = elements[0].index
        const labels = chartData.value.labels
        if (labels && labels[dataIndex]) {
          const selectedDate = labels[dataIndex]
          console.log('Chart point clicked:', selectedDate)
          emit('selectDate', selectedDate)
        }
      }
    },
    plugins: {
      legend: {
        position: 'top'
      },
      tooltip: {
        mode: 'index',
        callbacks: {
          footer: () => 'Click to filter tables by this date',
          label: (context: any) => {
            if (props.tooltipFormat) {
              return props.tooltipFormat(context)
            }
            return `${context.dataset.label}: ${context.raw}`
          }
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: props.yAxisLabel || 'Value'
        }
      },
      x: {
        title: {
          display: true,
          text: 'Date'
        }
      }
    }
  }
})

// Summary data for display
const summaryStats = computed<SummaryItem[]>(() => {
  return props.summaryConfig
})
</script>

<style scoped>
.summary-stats {
  display: flex;
  gap: 1rem;
}

.stat-card {
  flex: 1;
  text-align: center;
}

.chart-container {
  position: relative;
  width: 100%;
}

:deep(.p-calendar) {
  width: auto;
}

:deep(.p-calendar .p-inputtext) {
  font-size: 0.875rem;
  padding: 0.375rem 0.5rem;
}

:deep(.p-datepicker) {
  min-width: 240px;
  font-size: 0.875rem;
}

:deep(.p-datepicker table) {
  font-size: 0.75rem;
}

:deep(.p-datepicker table td) {
  padding: 0.1rem;
}

:deep(.smaller-calendar .p-datepicker table td > span) {
  width: 1.75rem;
  height: 1.75rem;
}
</style>
