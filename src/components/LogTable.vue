<template>
  <div class="overflow-x-auto">
    <div class="mb-4">
      <div class="mb-4 flex flex-wrap items-end gap-2 justify-between">
        <!-- Action buttons on the left -->
        <div class="flex gap-2">
          <Button
            label="Generate"
            icon="pi pi-bolt"
            @click="onGenerateJobs"
            :disabled="!selectedLogs.length"
            class="h-9 w-28 text-sm"
            size="small"
          />
          <Button
            label="Analysis"
            icon="pi pi-chart-bar"
            @click="onAnalysisLogs"
            :disabled="!selectedLogs.length"
            class="h-9 w-28 text-sm"
            size="small"
          />
          <Button
            label="Delete"
            icon="pi pi-trash"
            @click="onDeleteLogs"
            :disabled="!selectedLogs.length"
            class="h-9 w-28 text-sm"
            size="small"
          />
          <Button
            label="Export"
            icon="pi pi-download"
            @click="onExportLogs"
            :disabled="!selectedLogs.length"
            class="h-9 w-28 text-sm"
            size="small"
          />
        </div>
        
        <!-- Filter controls on the right -->
        <div class="flex flex-wrap items-end gap-2">
          <div class="p-field">
            <InputText
              id="hashFilter"
              v-model="hashFilter"
              placeholder="Log Hash"
              class="w-full md:w-48 h-9"
              size="small"
              @blur="onHashFilterChange"
            />
          </div>
          <div class="p-field">
            <Select
              id="statusFilter"
              v-model="statusFilter"
              :options="statusOptions"
              optionLabel="label"
              optionValue="value"
              placeholder="Status"
              class="w-full md:w-36 h-9"
              size="small"
              @change="onStatusFilterChange"
            />
          </div>
          <div class="p-field">
            <DatePicker
              id="dateFilter"
              v-model="dateFilter"
              selectionMode="range"
              dateFormat="yy-mm-dd"
              placeholder="Select date range"
              class="w-full md:w-36"
              size="small"
              panelClass="smaller-calendar"
              iconClass="text-xs"
              @hide="onDateFilterChange"
            />
          </div>
        </div>
      </div>
    </div>

    <DataTable
      :value="filteredLogs"
      :paginator="true"
      :rows="10"
      class="min-w-[1000px]"
      v-model:selection="selectedLogs"
      dataKey="id"
    >
      <Column selectionMode="multiple" headerStyle="width: 3rem"></Column>
      <Column field="hash" header="Log Hash" sortable></Column>
      <Column
        field="parameterValues"
        header="Parameters"
        sortable
        class="w-[300px]"
      >
        <template #body="{ data }">
          <div class="flex items-center">
            <div
              class="max-w-[260px] truncate"
              @click="showParameterValues(data.parameterValues)"
            >
              {{ data.parameterValues }}
            </div>
          </div>
        </template>
      </Column>
      <Column
        field="host"
        header="Host"
        sortable
        class="whitespace-nowrap"
      >
        <template #body="{ data }"> {{ data.host }}:{{ data.port }} </template>
      </Column>
      <Column
        field="isHitCache"
        header="Hit Cache"
        sortable
        class="whitespace-nowrap"
      >
        <template #body="{ data }">
          <i :class="data.isHitCache ? 'pi pi-check' : 'pi pi-times'"></i>
        </template>
      </Column>
      <Column
        field="isSystemMock"
        header="System Mock"
        sortable
        class="whitespace-nowrap"
      >
        <template #body="{ data }">
          <i :class="data.isSystemMock ? 'pi pi-check' : 'pi pi-times'"></i>
        </template>
      </Column>
      <Column
        field="startTime"
        header="Start Time"
        sortable
        class="whitespace-nowrap"
      >
        <template #body="{ data }">
          {{ data.startTime }}
        </template>
      </Column>
      <Column
        field="endTime"
        header="End Time"
        sortable
        class="whitespace-nowrap"
      >
        <template #body="{ data }">
          {{ data.endTime }}
        </template>
      </Column>
      <Column
        field="costTime"
        header="Cost Time"
        sortable
        class="whitespace-nowrap"
      >
        <template #body="{ data }"> {{ data.costTime }}ms </template>
      </Column>
      <Column field="msg" header="Message" class="w-[300px]">
        <template #body="{ data }">
          <div class="flex items-center">
            <div class="max-w-[260px] truncate" @click="showMessage(data.msg)">
              {{ data.msg }}
            </div>
          </div>
        </template>
      </Column>
      <Column
        field="createTime"
        header="Create Time"
        sortable
        class="whitespace-nowrap"
      >
        <template #body="{ data }">
          {{ data.createTime }}
        </template>
      </Column>
      <Column field="status" header="Status" sortable class="whitespace-nowrap">
        <template #body="{ data }">
          <Tag :value="statusMap[data.status]" />
        </template>
      </Column>
    </DataTable>

    <Dialog
      v-model:visible="showParamDialog"
      header="Parameter Values"
      :modal="true"
      :style="{ width: '50vw' }"
      :maximizable="true"
    >
      <pre class="whitespace-pre-wrap break-words">{{
        JSON.stringify(selectedParams, null, 2)
      }}</pre>
    </Dialog>
    <Dialog
      v-model:visible="showMsgDialog"
      header="Message"
      :modal="true"
      :style="{ width: '50vw' }"
      :maximizable="true"
    >
      <p class="whitespace-pre-wrap break-words">{{ selectedMsg }}</p>
    </Dialog>
    <Dialog
      v-model:visible="showAnalysisDialog"
      header="Analysis Result"
      :modal="true"
      :style="{ width: '70vw' }"
      :maximizable="true"
    >
      <pre class="whitespace-pre-wrap break-words">{{ analysisResult }}</pre>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import DatePicker from 'primevue/datepicker'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Tag from 'primevue/tag'
import { computed, onMounted, ref, watch } from 'vue'
import type { WarmupLog } from '../types/warmup'
import { hubService } from '../api/services'

const props = defineProps<{
  logs: WarmupLog[]
  spotId: string
  initialDateRange?: { beginDate: string; endDate: string }
}>()

const emit = defineEmits<{
  generate: [logs: WarmupLog[]]
  delete: [logs: WarmupLog[]]
  export: [logs: WarmupLog[]]
  changeFilters: [params: { beginDate: string; endDate: string; logHash?: string; status?: number }]
}>()

const showParamDialog = ref<boolean>(false)
const showMsgDialog = ref<boolean>(false)
const showAnalysisDialog = ref<boolean>(false)
const selectedParams = ref<string>('')
const selectedMsg = ref<string>('')
const analysisResult = ref<string>('')
const selectedLogs = ref<WarmupLog[]>([])
const statusMap = ref<Record<number, string>>({
  '3': 'Success',
  '4': 'Failure',
  '5': 'Skipped',
  '6': 'Unknown'
})

// Filter states
const dateFilter = ref<Date[] | null>([new Date(), new Date()])
const hashFilter = ref<string>('')
const statusFilter = ref<number | null>(null)

// Create options for status dropdown
const statusOptions = ref([
  { label: 'All', value: null },
  { label: 'Success', value: 3 },
  { label: 'Failure', value: 4 },
  { label: 'Skipped', value: 5 },
  { label: 'Unknown', value: 6 }
])

// Filter logs based on selected criteria
const filteredLogs = computed(() => {
  // If the hash filter is used, we're already filtering on the backend
  // Just return the filtered logs as they are
  return props.logs
})

// Initialize filters to show today's logs by default
onMounted(() => {
  const today = new Date()
  
  // Use initialDateRange if provided, otherwise default to today
  if (props.initialDateRange) {
    const beginDate = new Date(props.initialDateRange.beginDate)
    const endDate = new Date(props.initialDateRange.endDate)
    dateFilter.value = [beginDate, endDate]
  } else {
    // Default to last 7 days for performance chart
    const weekAgo = new Date()
    weekAgo.setDate(today.getDate() - 6)
    dateFilter.value = [weekAgo, today]
  }
})

// Watch for initialDateRange changes from parent component
watch(() => props.initialDateRange, (newRange) => {
  if (newRange) {
    const beginDate = new Date(newRange.beginDate)
    const endDate = new Date(newRange.endDate)
    dateFilter.value = [beginDate, endDate]
  }
}, { immediate: true })

// Watch for empty date values to reset to today
const watchDateFilter = (newValue: Date[] | null) => {
  if (!newValue || newValue.length === 0) {
    resetToToday()
  }
}

// Reset to today's date
const resetToToday = () => {
  const today = new Date()
  dateFilter.value = [today, today]
  
  // Emit date change for today only
  const formattedToday = formatDateToYYYYMMDD(today)
  // Include hash in the API call
  const hash = hashFilter.value && hashFilter.value.trim() !== '' ? hashFilter.value.trim() : undefined
  
  emit('changeFilters', { 
    beginDate: formattedToday, 
    endDate: formattedToday,
    logHash: hash,
    status: statusFilter.value !== null ? statusFilter.value : undefined
  })
}

// Watch for date filter changes
watch(dateFilter, watchDateFilter)

const showParameterValues = (params: string) => {
  try {
    selectedParams.value = JSON.parse(params)
  } catch {
    selectedParams.value = params
  }
  showParamDialog.value = true
}

const showMessage = (msg: string) => {
  selectedMsg.value = msg
  showMsgDialog.value = true
}

const onGenerateJobs = async () => {
  emit('generate', selectedLogs.value)
}

const onDeleteLogs = async () => {
  emit('delete', selectedLogs.value)
}

const onExportLogs = () => {
  emit('export', selectedLogs.value)
}

const onDateFilterChange = () => {
  if (dateFilter.value && dateFilter.value.length === 2) {
    const startDate = dateFilter.value[0]
    const endDate = dateFilter.value[1]
    
    if (startDate && endDate) {
      // Format dates to YYYY-MM-DD for API
      const beginDateFormatted = formatDateToYYYYMMDD(startDate)
      const endDateFormatted = formatDateToYYYYMMDD(endDate)
      
      // Only trigger API call if dates have changed
      if (
        !props.initialDateRange ||
        beginDateFormatted !== props.initialDateRange.beginDate ||
        endDateFormatted !== props.initialDateRange.endDate
      ) {
        // Include hash if available
        const hash = hashFilter.value && hashFilter.value.trim() !== '' ? hashFilter.value.trim() : undefined
        
        emit('changeFilters', { 
          beginDate: beginDateFormatted, 
          endDate: endDateFormatted,
          logHash: hash,
          status: statusFilter.value !== null ? statusFilter.value : undefined
        })
      }
    }
  }
}

const onHashFilterChange = () => {
  // Only call API if we have valid dates
  if (dateFilter.value && dateFilter.value.length === 2) {
    // Emit date change event for API call
    if (dateFilter.value && dateFilter.value.length === 2) {
      const startDate = dateFilter.value[0]
      const endDate = dateFilter.value[1]
      
      if (startDate && endDate) {
        // Format dates to YYYY-MM-DD for API
        const beginDateFormatted = formatDateToYYYYMMDD(startDate)
        const endDateFormatted = formatDateToYYYYMMDD(endDate)
        
        // Include hash in the API call
        const hash = hashFilter.value && hashFilter.value.trim() !== '' ? hashFilter.value.trim() : undefined
        
        emit('changeFilters', { 
          beginDate: beginDateFormatted, 
          endDate: endDateFormatted,
          logHash: hash,
          status: statusFilter.value !== null ? statusFilter.value : undefined
        })
      }
    }
  }
}

const onStatusFilterChange = () => {
  // Only call API if we have valid dates
  if (dateFilter.value && dateFilter.value.length === 2) {
    const startDate = dateFilter.value[0]
    const endDate = dateFilter.value[1]
    
    if (startDate && endDate) {
      // Format dates to YYYY-MM-DD for API
      const beginDateFormatted = formatDateToYYYYMMDD(startDate)
      const endDateFormatted = formatDateToYYYYMMDD(endDate)
      
      // Include all filters in the API call
      const hash = hashFilter.value && hashFilter.value.trim() !== '' ? hashFilter.value.trim() : undefined
      
      emit('changeFilters', { 
        beginDate: beginDateFormatted, 
        endDate: endDateFormatted,
        logHash: hash,
        status: statusFilter.value !== null ? statusFilter.value : undefined
      })
    }
  }
}

// Helper function to format Date to YYYY-MM-DD string
const formatDateToYYYYMMDD = (date: Date): string => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const onAnalysisLogs = async () => {
  if (selectedLogs.value.length === 0) return

  try {
    // Set dialog content to loading message
    analysisResult.value = 'Analyzing logs, please wait...'
    showAnalysisDialog.value = true

    // Extract log IDs from selected logs
    const logIds = selectedLogs.value.map(log => log.id)

    // Call the API to generate rule config
    const response = await hubService.genRuleConfig({
      spotId: props.spotId,
      logIds: logIds
    })

    // Format the JSON string for better readability
    try {
      const parsedJson = JSON.parse(response.data)
      analysisResult.value = JSON.stringify(parsedJson, null, 2)
    } catch {
      // If not valid JSON, just display as is
      analysisResult.value = response.data
    }
  } catch (error) {
    analysisResult.value = `Error during analysis: ${error instanceof Error ? error.message : String(error)}`
  }
}

</script>

<style scoped>
:deep(.p-dialog-content) {
  max-height: 70vh;
  overflow-y: auto;
}

.p-field {
  display: flex;
  flex-direction: column;
  margin-bottom: 0;
}

.p-field label {
  margin-bottom: 0.25rem;
  font-weight: 500;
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

/* Chart styles */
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
</style>
