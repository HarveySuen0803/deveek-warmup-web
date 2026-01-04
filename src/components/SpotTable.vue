<template>
  <div v-bind="$attrs">
    <div class="overflow-x-auto">
      <div class="mb-4">
        <div class="mb-4 flex flex-wrap items-end gap-2 justify-between">
          <div class="flex gap-2">
            <Button
              label="Delete"
              icon="pi pi-trash"
              @click="onDeleteSpots"
              :disabled="!selectedSpots.length"
              class="h-9 w-28 text-sm"
              size="small"
            />
          </div>
          
          <div class="flex flex-wrap items-end gap-2">
            <div class="p-field">
              <InputText
                id="idFilter"
                v-model="idFilter"
                placeholder="ID"
                class="w-full md:w-32 h-9"
                size="small"
                @blur="onFiltersChange"
              />
            </div>
            <div class="p-field">
              <InputText
                id="appKeyFilter"
                v-model="appKeyFilter"
                placeholder="App Key"
                class="w-full md:w-32 h-9"
                size="small"
                @blur="onFiltersChange"
              />
            </div>
            <div class="p-field">
              <InputText
                id="nameFilter"
                v-model="nameFilter"
                placeholder="Name"
                class="w-full md:w-32 h-9"
                size="small"
                @blur="onFiltersChange"
              />
            </div>
            <div class="p-field">
              <InputText
                id="classNameFilter"
                v-model="classNameFilter"
                placeholder="Class Name"
                class="w-full md:w-32 h-9"
                size="small"
                @blur="onFiltersChange"
              />
            </div>
            <div class="p-field">
              <InputText
                id="methodNameFilter"
                v-model="methodNameFilter"
                placeholder="Method Name"
                class="w-full md:w-32 h-9"
                size="small"
                @blur="onFiltersChange"
              />
            </div>
          </div>
        </div>
      </div>
      
      <DataTable
        :value="props.spots"
        :paginator="true"
        :rows="10"
        class="min-w-[1000px]"
        dataKey="id"
        v-model:selection="selectedSpots"
      >
        <Column selectionMode="multiple" headerStyle="width: 3rem"></Column>
        <Column field="id" header="Id" sortable></Column>
        <Column
          field="appKey"
          header="App Key"
          sortable
          class="w-[300px]"
        >
          <template #body="{ data }">
            <div class="flex items-center">
              <div
                class="max-w-[260px] truncate"
                @click="showAppKey(data.appKey)"
              >
                {{ data.appKey }}
              </div>
            </div>
          </template>
        </Column>
        <Column field="name" header="Name" sortable class="w-[300px]">
          <template #body="{ data }">
            <div class="flex items-center">
              <div class="max-w-[260px] truncate" @click="showName(data.name)">
                {{ data.name }}
              </div>
            </div>
          </template>
        </Column>
        <Column
          field="className"
          header="Class Name"
          sortable
          class="w-[300px]"
        >
          <template #body="{ data }">
            <div class="flex items-center">
              <div
                class="max-w-[260px] truncate"
                @click="showClassName(data.className)"
              >
                {{ data.className }}
              </div>
            </div>
          </template>
        </Column>
        <Column
          field="methodName"
          header="Method Name"
          sortable
          class="min-w-[12rem] whitespace-nowrap"
        ></Column>
        <Column field="diff" header="Diff"></Column>
        <Column field="performance.average" header="Avg" sortable>
          <template #body="{ data }">
            <div>{{ data.performance?.average ? Math.floor(data.performance.average) : '-' }}</div>
          </template>
        </Column>
        <Column field="performance.tp50" header="TP50" sortable>
          <template #body="{ data }">
            <div>{{ data.performance?.tp50 ? Math.floor(data.performance.tp50) : '-' }}</div>
          </template>
        </Column>
        <Column field="performance.tp90" header="TP90" sortable>
          <template #body="{ data }">
            <div>{{ data.performance?.tp90 ? Math.floor(data.performance.tp90) : '-' }}</div>
          </template>
        </Column>
        <Column field="performance.tp95" header="TP95" sortable>
          <template #body="{ data }">
            <div>{{ data.performance?.tp95 ? Math.floor(data.performance.tp95) : '-' }}</div>
          </template>
        </Column>
        <Column field="performance.tp99" header="TP99" sortable>
          <template #body="{ data }">
            <div>{{ data.performance?.tp99 ? Math.floor(data.performance.tp99) : '-' }}</div>
          </template>
        </Column>
        <Column field="isCache" header="Cache" sortable>
          <template #body="{ data, field }">
            <div class="flex justify-center">
              <Checkbox v-model="data[field]" :binary="true" />
            </div>
          </template>
        </Column>
        <Column field="isWarmup" header="Warmup" sortable>
          <template #body="{ data, field }">
            <div class="flex justify-center">
              <Checkbox v-model="data[field]" :binary="true" />
            </div>
          </template>
        </Column>
        <Column
          field="isHitExpand"
          header="Hit Expand"
          sortable
          class="whitespace-nowrap"
        >
          <template #body="{ data, field }">
            <div class="flex justify-center">
              <Checkbox v-model="data[field]" :binary="true" />
            </div>
          </template>
        </Column>
        <Column field="isCompress" header="Compress" sortable>
          <template #body="{ data, field }">
            <div class="flex justify-center">
              <Checkbox v-model="data[field]" :binary="true" />
            </div>
          </template>
        </Column>
        <Column
          field="cacheSource"
          header="Cache Source"
          sortable
          class="whitespace-nowrap"
        >
          <template #body="{ data, field }">
            <InputText
              v-model="data[field]"
              class="w-full"
              :style="{ padding: '0.25rem' }"
            />
          </template>
        </Column>
        <Column
          field="expireTime"
          header="Expire Time"
          sortable
          class="whitespace-nowrap"
        >
          <template #body="{ data, field }">
            <InputNumber
              v-model="data[field]"
              class="w-full"
              :useGrouping="false"
              :inputStyle="{ width: '100%', padding: '0.25rem' }"
            />
          </template>
        </Column>
        <Column
          field="expireFrame"
          header="Expire Frame"
          sortable
          class="whitespace-nowrap"
        >
          <template #body="{ data, field }">
            <InputText
              v-model="data[field]"
              class="w-full"
              :style="{ padding: '0.25rem' }"
            />
          </template>
        </Column>
        <Column
          field="timeout"
          header="Timeout"
          sortable
          class="whitespace-nowrap"
        >
          <template #body="{ data, field }">
            <InputNumber
              v-model="data[field]"
              class="w-full"
              :useGrouping="false"
              :inputStyle="{ width: '100%', padding: '0.25rem' }"
            />
          </template>
        </Column>
        <Column
          field="maxAttempt"
          header="Max Attempt"
          sortable
          class="whitespace-nowrap"
        >
          <template #body="{ data, field }">
            <InputNumber
              v-model="data[field]"
              class="w-full"
              :useGrouping="false"
              :inputStyle="{ width: '100%', padding: '0.25rem' }"
            />
          </template>
        </Column>
        <Column
          field="attemptInterval"
          header="Attempt Interval"
          sortable
          class="whitespace-nowrap"
        >
          <template #body="{ data, field }">
            <InputNumber
              v-model="data[field]"
              class="w-full"
              :useGrouping="false"
              :inputStyle="{ width: '100%', padding: '0.25rem' }"
            />
          </template>
        </Column>
        <Column field="status" header="Status" sortable class="w-[100px]">
          <template #body="{ data, field }">
            <InputNumber
              v-model="data[field]"
              class="w-full"
              :useGrouping="false"
              :inputStyle="{ width: '100%', padding: '0.25rem' }"
            />
          </template>
        </Column>
        <Column header="Operations" :exportable="false">
          <template #body="{ data }">
            <div class="flex gap-6">
              <i class="pi pi-sync cursor-pointer" @click="onSetSpot(data)"></i>
              <i
                class="pi pi-angle-right cursor-pointer"
                @click="onNavigateToDetail(data)"
              ></i>
            </div>
          </template>
        </Column>
      </DataTable>
    </div>

    <Dialog
      v-model:visible="showNameDialog"
      header="Name"
      :modal="true"
      :style="{ width: '50vw' }"
      :maximizable="true"
    >
      <p class="whitespace-pre-wrap break-words">{{ selectedName }}</p>
    </Dialog>
    <Dialog
      v-model:visible="showClassNameDialog"
      header="Class Name"
      :modal="true"
      :style="{ width: '50vw' }"
      :maximizable="true"
    >
      <p class="whitespace-pre-wrap break-words">{{ selectedClassName }}</p>
    </Dialog>
    <Dialog
      v-model:visible="showAppKeyDialog"
      header="App Key"
      :modal="true"
      :style="{ width: '50vw' }"
      :maximizable="true"
    >
      <p class="whitespace-pre-wrap break-words">{{ selectedAppKey }}</p>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import { onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { WarmupSpot } from '../types/warmup'

defineOptions({
  inheritAttrs: false
})

const props = defineProps<{
  spots: WarmupSpot[]
}>()

const emit = defineEmits<{
  'set-spot': [spot: WarmupSpot]
  'delete-spot': [spot: WarmupSpot]
  'delete-spots': [spots: WarmupSpot[]]
  'navigate-to-detail': [spot: WarmupSpot]
  'show-name': [name: string]
  'show-class-name': [className: string]
  'navigate-to-rule-config-editor': [spot: WarmupSpot, field: string]
  'change-filters': [filters: { id?: string; appKey?: string; name?: string; className?: string; methodName?: string }]
}>()

const router = useRouter()
const route = useRoute()

const showNameDialog = ref<boolean>(false)
const selectedName = ref<string>('')
const showClassNameDialog = ref<boolean>(false)
const selectedClassName = ref<string>('')
const showAppKeyDialog = ref<boolean>(false)
const selectedAppKey = ref<string>('')
const selectedSpots = ref<WarmupSpot[]>([])

// Filter states
const idFilter = ref<string>('')
const appKeyFilter = ref<string>('')
const nameFilter = ref<string>('')
const classNameFilter = ref<string>('')
const methodNameFilter = ref<string>('')

const showName = (name: string) => {
  selectedName.value = name
  showNameDialog.value = true
}

const showClassName = (className: string) => {
  selectedClassName.value = className
  showClassNameDialog.value = true
}

const showAppKey = (appKey: string) => {
  selectedAppKey.value = appKey
  showAppKeyDialog.value = true
}

const onDeleteSpots = () => {
  if (selectedSpots.value.length > 0) {
    emit('delete-spots', selectedSpots.value)
  }
}

const onFiltersChange = () => {
  // Create filter object with only non-empty values
  const filters: { id?: string; appKey?: string; name?: string; className?: string; methodName?: string } = {}
  
  if (idFilter.value.trim() !== '') {
    filters.id = idFilter.value.trim()
  }
  
  if (appKeyFilter.value.trim() !== '') {
    filters.appKey = appKeyFilter.value.trim()
  }
  
  if (nameFilter.value.trim() !== '') {
    filters.name = nameFilter.value.trim()
  }
  
  if (classNameFilter.value.trim() !== '') {
    filters.className = classNameFilter.value.trim()
  }
  
  if (methodNameFilter.value.trim() !== '') {
    filters.methodName = methodNameFilter.value.trim()
  }
  
  emit('change-filters', filters)
}

const onSetSpot = (spot: WarmupSpot) => {
  emit('set-spot', spot)
}

const onNavigateToDetail = (spot: WarmupSpot) => {
  if (spot.id) {
    emit('navigate-to-detail', spot)
  }
}

// 监听路由参数，处理从编辑页面返回的更新
onMounted(() => {
  checkRouteForUpdates()
})

watch(() => route.query, () => {
  checkRouteForUpdates()
}, { deep: true })

const checkRouteForUpdates = () => {
  if (route.query.updatedConfig && route.params.updatedSpotId) {
    const spotId = route.params.updatedSpotId
    const newConfig = route.query.updatedConfig as string
    
    const index = props.spots.findIndex(spot => spot.id === spotId)
    if (index !== -1) {
      const updatedSpot = { ...props.spots[index], ruleConfig: newConfig }
      emit('set-spot', updatedSpot)
      
      // 清除URL参数，避免刷新页面时重复应用更新
      router.replace({
        query: {}
      })
    }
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
</style>