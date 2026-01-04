<template>
  <div class="overflow-x-auto">
    <div class="mb-4">
      <div class="mb-4 flex flex-wrap items-end gap-2 justify-between">
        <!-- Action buttons on the left -->
        <div class="flex gap-2">
          <Button
            label="Execute"
            icon="pi pi-play"
            @click="onExecuteJobs"
            :disabled="!selectedJobs.length"
            class="h-9 w-28 text-sm"
            size="small"
          />
          <Button
            label="Delete"
            icon="pi pi-trash"
            @click="onDeleteJobs"
            :disabled="!selectedJobs.length"
            class="h-9 w-28 text-sm"
            size="small"
          />
        </div>
        
        <!-- Filter controls on the right -->
        <div class="flex flex-wrap items-end gap-2">
          <div class="p-field">
            <InputText
              id="logHashFilter"
              v-model="logHashFilter"
              placeholder="Log Hash"
              class="w-full md:w-48 h-9"
              size="small"
              @blur="onHashFilterChange"
            />
          </div>
          <div class="p-field">
            <InputText
              id="jobHashFilter"
              v-model="jobHashFilter"
              placeholder="Job Hash"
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
      :value="props.jobs"
      :paginator="true"
      :rows="10"
      class="min-w-[1000px]"
      v-model:selection="selectedJobs"
      dataKey="id"
    >
      <Column selectionMode="multiple" headerStyle="width: 3rem"></Column>
      <Column field="logHash" header="Log Hash" sortable></Column>
      <Column field="hash" header="Job Hash" sortable></Column>
      <Column
        field="parameterValues"
        header="Parameters"
        sortable
        class="w-[300px]"
      >
        <template #body="{ data }">
          <div class="flex items-center">
            <div
              class="max-w-[260px] truncate cursor-pointer hover:text-primary"
              @click="showParameterValues(data.parameterValues, data.oldParameterValues)"
            >
              {{ data.parameterValues }}
            </div>
          </div>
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
      ></Column>
      <Column
        field="timeout"
        header="Timeout"
        sortable
        class="whitespace-nowrap"
      ></Column>
      <Column
        field="curAttempt"
        header="Cur Attempt"
        sortable
        class="whitespace-nowrap"
      >
        <template #body="{ data }">
          <div class="cursor-pointer hover:text-primary" @click="showAttemptInfo(data)">
            {{ data.curAttempt }}
          </div>
        </template>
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
      :style="{ width: '70vw' }"
      :maximizable="true"
    >
      <div class="grid grid-cols-2 gap-4">
        <div>
          <h3 class="text-lg font-semibold mb-2">Old Parameter Values</h3>
          <pre class="whitespace-pre-wrap break-words bg-gray-50 p-3 rounded">{{
            JSON.stringify(selectedOldParams, null, 2)
          }}</pre>
        </div>
        <div>
          <h3 class="text-lg font-semibold mb-2">New Parameter Values</h3>
          <pre class="whitespace-pre-wrap break-words bg-gray-50 p-3 rounded">{{
            JSON.stringify(selectedParams, null, 2)
          }}</pre>
        </div>
      </div>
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
      v-model:visible="showAttemptDialog"
      header="Attempt Information"
      :modal="true"
      :style="{ width: '50vw' }"
      :maximizable="true"
    >
      <div class="mb-4">
        <div class="flex gap-4">
          <div>
            <span class="font-semibold">Cur Attempt:</span>
            <span class="ml-2">{{ selectedAttemptInfo?.curAttempt }}</span>
          </div>
          <div>
            <span class="font-semibold">Max Attempt:</span>
            <span class="ml-2">{{ selectedAttemptInfo?.maxAttempt }}</span>
          </div>
        </div>
      </div>
      <DataTable
        :value="selectedAttemptInfo?.attempts"
        :paginator="true"
        :rows="5"
        class="min-w-[600px]"
      >
        <Column field="id" header="ID" sortable></Column>
        <Column field="startTime" header="Start Time" sortable></Column>
        <Column field="endTime" header="End Time" sortable></Column>
        <Column field="costTime" header="Cost Time" sortable></Column>
        <Column field="msg" header="Message" class="w-[200px]">
          <template #body="{ data }">
            <div class="max-w-[180px] truncate" @click="showMessage(data.msg)">
              {{ data.msg }}
            </div>
          </template>
        </Column>
        <Column field="status" header="Status" sortable>
          <template #body="{ data }">
            <Tag :value="statusMap[data.status]" />
          </template>
        </Column>
      </DataTable>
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
import { onMounted, ref, watch } from 'vue'
import type { WarmupHub, WarmupJob, WarmupPod, AttemptInfo } from '../types/warmup'

const props = defineProps<{
  jobs: WarmupJob[]
  initialDateRange?: { beginDate: string; endDate: string }
  selectedHub?: WarmupHub | null
  selectedPod?: WarmupPod | null
}>()

const emit = defineEmits<{
  execute: [jobs: WarmupJob[]]
  delete: [jobs: WarmupJob[]]
  changeFilters: [params: { beginDate: string; endDate: string; logHash?: string; jobHash?: string; status?: number }]
}>()

const showParamDialog = ref<boolean>(false)
const showMsgDialog = ref<boolean>(false)
const showAttemptDialog = ref<boolean>(false)
const selectedParams = ref<string>('')
const selectedOldParams = ref<string>('')
const selectedMsg = ref<string>('')
const selectedJobs = ref<WarmupJob[]>([])
const statusMap = ref<Record<number, string>>({
  '0': 'Stopped',
  '1': 'Waiting',
  '2': 'Running',
  '3': 'Success',
  '4': 'Failure',
  '5': 'Skipped',
  '6': 'Unknown'
})

// Filter states
const dateFilter = ref<Date[] | null>([new Date(), new Date()])
const logHashFilter = ref<string>('')
const jobHashFilter = ref<string>('')
const statusFilter = ref<number | null>(null)

// Create options for status dropdown
const statusOptions = ref([
  { label: 'All', value: null },
  { label: 'Stopped', value: 0 },
  { label: 'Waiting', value: 1 },
  { label: 'Running', value: 2 },
  { label: 'Success', value: 3 },
  { label: 'Failure', value: 4 },
  { label: 'Skipped', value: 5 },
  { label: 'Unknown', value: 6 }
])

const selectedAttemptInfo = ref<{
  curAttempt: number
  maxAttempt: number
  attempts: AttemptInfo[]
} | null>(null)

// Initialize filters to show today's logs by default
onMounted(() => {
  const today = new Date()
  
  // Use initialDateRange if provided, otherwise default to today
  if (props.initialDateRange) {
    const beginDate = new Date(props.initialDateRange.beginDate)
    const endDate = new Date(props.initialDateRange.endDate)
    dateFilter.value = [beginDate, endDate]
  } else {
    dateFilter.value = [today, today]
  }
})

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
  const logHash = logHashFilter.value && logHashFilter.value.trim() !== '' ? logHashFilter.value.trim() : undefined
  const jobHash = jobHashFilter.value && jobHashFilter.value.trim() !== '' ? jobHashFilter.value.trim() : undefined
  
  emit('changeFilters', { 
    beginDate: formattedToday, 
    endDate: formattedToday,
    logHash,
    jobHash,
    status: statusFilter.value !== null ? statusFilter.value : undefined
  })
}

// Watch for date filter changes
watch(dateFilter, watchDateFilter)

// Watch for initialDateRange changes from parent component
watch(() => props.initialDateRange, (newRange) => {
  if (newRange) {
    const beginDate = new Date(newRange.beginDate)
    const endDate = new Date(newRange.endDate)
    dateFilter.value = [beginDate, endDate]
  }
}, { immediate: true })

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
        const logHash = logHashFilter.value && logHashFilter.value.trim() !== '' ? logHashFilter.value.trim() : undefined
        const jobHash = jobHashFilter.value && jobHashFilter.value.trim() !== '' ? jobHashFilter.value.trim() : undefined
        
        emit('changeFilters', { 
          beginDate: beginDateFormatted, 
          endDate: endDateFormatted,
          logHash,
          jobHash,
          status: statusFilter.value !== null ? statusFilter.value : undefined
        })
      }
    }
  }
}

const onHashFilterChange = () => {
  // Only call API if we have valid dates
  if (dateFilter.value && dateFilter.value.length === 2) {
    const startDate = dateFilter.value[0]
    const endDate = dateFilter.value[1]
    
    if (startDate && endDate) {
      // Format dates to YYYY-MM-DD for API
      const beginDateFormatted = formatDateToYYYYMMDD(startDate)
      const endDateFormatted = formatDateToYYYYMMDD(endDate)
      
      // Include hash in the API call
      const logHash = logHashFilter.value && logHashFilter.value.trim() !== '' ? logHashFilter.value.trim() : undefined
      const jobHash = jobHashFilter.value && jobHashFilter.value.trim() !== '' ? jobHashFilter.value.trim() : undefined
      
      emit('changeFilters', { 
        beginDate: beginDateFormatted, 
        endDate: endDateFormatted,
        logHash,
        jobHash,
        status: statusFilter.value !== null ? statusFilter.value : undefined
      })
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
      const logHash = logHashFilter.value && logHashFilter.value.trim() !== '' ? logHashFilter.value.trim() : undefined
      const jobHash = jobHashFilter.value && jobHashFilter.value.trim() !== '' ? jobHashFilter.value.trim() : undefined
      
      emit('changeFilters', { 
        beginDate: beginDateFormatted, 
        endDate: endDateFormatted,
        logHash,
        jobHash,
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

const showParameterValues = (params: string, oldParams: string) => {
  try {
    selectedParams.value = JSON.parse(params)
  } catch {
    selectedParams.value = params
  }
  
  try {
    selectedOldParams.value = oldParams ? JSON.parse(oldParams) : ''
  } catch {
    selectedOldParams.value = oldParams || ''
  }
  
  showParamDialog.value = true
}

const showMessage = (msg: string) => {
  selectedMsg.value = msg
  showMsgDialog.value = true
}

const showAttemptInfo = (job: WarmupJob) => {
  selectedAttemptInfo.value = {
    curAttempt: job.curAttempt,
    maxAttempt: job.maxAttempt,
    attempts: job.attempts
  }
  showAttemptDialog.value = true
}

const onExecuteJobs = async () => {
  emit('execute', selectedJobs.value)
}

const onDeleteJobs = async () => {
  emit('delete', selectedJobs.value)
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

/* Resource selection styles */
.resource-selection-info {
  display: flex;
  gap: 12px;
  padding: 4px 10px;
  background-color: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
}

.resource-item {
  display: flex;
  align-items: center;
  font-size: 0.875rem;
  color: #334155;
}
</style>
