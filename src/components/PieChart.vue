<template>
  <div class="card">
    <!-- <div class="text-xl font-bold mb-2">{{ title }}</div> -->
    <div v-if="loading" class="flex justify-content-center align-items-center" style="height: 250px">
      <ProgressSpinner />
    </div>
    <div v-else-if="error" class="flex justify-content-center align-items-center" style="height: 250px">
      <div class="text-red-500">{{ error }}</div>
    </div>
    <div v-else class="chart-container">
      <Chart type="pie" :data="chartData" :options="chartOptions" style="height: 250px" />
    </div>
  </div>
</template>

<script setup lang="ts">
import Chart from 'primevue/chart'
import ProgressSpinner from 'primevue/progressspinner'
import { onMounted, ref, computed } from 'vue'
import { chartService } from '../api/services'
import type { Pie } from '../types/warmup'

const props = defineProps<{
  title: string
  chartType: string
}>()

const loading = ref(true)
const error = ref<string | null>(null)
const pieData = ref<Pie | null>(null)

const fetchData = async () => {
  loading.value = true
  error.value = null
  
  try {
    const { data } = await chartService.getPie({ type: props.chartType })
    pieData.value = data
  } catch (err) {
    console.error('Failed to fetch pie chart data:', err)
    error.value = 'Failed to load chart data'
  } finally {
    loading.value = false
  }
}

const chartData = computed(() => {
  if (!pieData.value) {
    return {
      labels: [],
      datasets: []
    }
  }

  const labels = pieData.value.items.map(item => item.name)
  const values = pieData.value.items.map(item => parseFloat(item.value))

  return {
    labels,
    datasets: [
      {
        data: values,
        backgroundColor: [
          '#B6EBB6',
          '#A8D8FF',
          '#FFD8B6',
          '#B6EDED',
          '#D4C1F0',
          '#F8C0D8',
          '#E1C0F0',
          '#D7C5BC',
          '#C5CAF0',
          '#F8C4C4'
        ]
      }
    ]
  }
})

const chartOptions = computed(() => {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right',
        labels: {
          usePointStyle: true
        }
      },
      tooltip: {
        callbacks: {
          label: (context: any) => {
            const item = pieData.value?.items[context.dataIndex]
            if (item) {
              return `${item.name}: ${item.value} (${item.rate})`
            }
            return context.label
          }
        }
      }
    }
  }
})

onMounted(() => {
  fetchData()
})
</script>

<style scoped>
.chart-container {
  position: relative;
}
</style> 