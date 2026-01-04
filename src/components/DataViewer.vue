<template>
  <div class="mb-4 flex flex-wrap items-end gap-2 justify-between">
    <div class="flex gap-2">
      <Button 
        label="Delete" 
        icon="pi pi-trash" 
        :disabled="selectedKeys.length === 0"
        class="h-9 w-28 text-sm"
        size="small"
        @click="deleteSelected"
      />
      <Button 
        label="Insert" 
        icon="pi pi-plus" 
        class="h-9 w-28 text-sm"
        size="small"
        @click="openInsertDialog"
      />
      <Button 
        label="Config" 
        icon="pi pi-cog" 
        class="h-9 w-28 text-sm"
        size="small"
        @click="openConfigDialog"
        :disabled="!selectedApp"
      />
    </div>
    <div class="flex flex-wrap items-end gap-2">
      <div class="p-field">
        <SelectButton v-model="datasource" :options="datasourceOptions" optionLabel="label" optionValue="value" class="h-9" size="small" aria-label="Select datasource" />
      </div>
      <div class="p-field">
        <InputText 
          v-model="pattern" 
          placeholder="Pattern" 
          @input="onPatternChange"
          class="w-full md:w-96 h-9"
          size="small"
          :disabled="!selectedApp"
        />
      </div>
      <div class="p-field">
        <Dropdown 
          v-model="selectedApp" 
          :options="apps" 
          optionLabel="key" 
          optionValue="key" 
          placeholder="Select App"
          class="h-9 w-48"
          size="small"
          :disabled="!apps.length"
          @change="onAppChange"
        />
      </div>
    </div>
  </div>
  <Accordion>
    <AccordionPanel v-for="key in itemKeys" :key="key" :value="key" @click="onPanelClick(key)">
        <AccordionHeader>
          <div class="flex align-items-center">
            <Checkbox 
              :modelValue="selectedKeys.includes(key)" 
              @update:modelValue="updateSelected(key, $event)"
              :binary="true"
              class="mr-8"
              @click.stop
            />
            {{ key }}
          </div>
        </AccordionHeader>
        <AccordionContent>
          <div v-if="itemValues[key]">{{ itemValues[key] }}</div>
          <div v-else>Loading...</div>
        </AccordionContent>
    </AccordionPanel>
  </Accordion>

  <Paginator 
    v-if="totalPages > 0"
    :rows="pageSize" 
    :totalRecords="totalRecords" 
    v-model:first="first" 
    @page="onPageChange($event)" 
    class="mt-3"
  />

  <Dialog v-model:visible="insertDialogVisible" header="Insert Cache Item" :style="{ width: '450px' }" :modal="true">
    <div class="p-fluid">
      <div class="field mb-3">
        <div class="grid">
          <div class="col-12 md:col-3">
            <label for="app" class="font-bold block mt-2">App</label>
          </div>
          <div class="col-12 md:col-9">
            <Dropdown id="app" v-model="dialogAppKey" :options="apps" optionLabel="key" optionValue="key" placeholder="Select App" />
          </div>
        </div>
      </div>
      <div class="field mb-3">
        <div class="grid">
          <div class="col-12 md:col-3">
            <label for="key" class="font-bold block mt-2">Key</label>
          </div>
          <div class="col-12 md:col-9">
            <InputText id="key" v-model="newItem.key" required />
          </div>
        </div>
      </div>
      <div class="field mb-3">
        <div class="grid">
          <div class="col-12 md:col-3">
            <label for="value" class="font-bold block mt-2">Value</label>
          </div>
          <div class="col-12 md:col-9">
            <Textarea id="value" v-model="newItem.value" rows="5" />
          </div>
        </div>
      </div>
      <div class="field mb-3">
        <div class="grid">
          <div class="col-12 md:col-3">
            <label for="datasource" class="font-bold block mt-2">Data Source</label>
          </div>
          <div class="col-12 md:col-9">
            <SelectButton id="datasource" v-model="dialogDatasource" :options="datasourceOptions" optionLabel="label" optionValue="value" />
          </div>
        </div>
      </div>
    </div>
    <template #footer>
      <Button label="Cancel" icon="pi pi-times" @click="insertDialogVisible = false" class="p-button-text" />
      <Button label="Save" icon="pi pi-check" @click="insertItem" :disabled="!newItem.key || !dialogAppKey" />
    </template>
  </Dialog>

  <Dialog v-model:visible="configDialogVisible" header="Data Source Configuration" :style="{ width: '600px' }" :modal="true">
    <TabView v-model="activeConfigTab">
      <TabPanel header="Redis" value="redis">
        <div class="p-fluid">
          <div class="field mb-3">
            <div class="grid">
              <div class="col-12 md:col-3">
                <label for="redisHost" class="font-bold block mt-2">Host</label>
              </div>
              <div class="col-12 md:col-9">
                <InputText id="redisHost" v-model="redisConfig.host" />
              </div>
            </div>
          </div>
          <div class="field mb-3">
            <div class="grid">
              <div class="col-12 md:col-3">
                <label for="redisPort" class="font-bold block mt-2">Port</label>
              </div>
              <div class="col-12 md:col-9">
                <InputNumber id="redisPort" v-model="redisConfig.port" inputId="redisPort" :useGrouping="false" />
              </div>
            </div>
          </div>
          <div class="field mb-3">
            <div class="grid">
              <div class="col-12 md:col-3">
                <label for="redisPassword" class="font-bold block mt-2">Password</label>
              </div>
              <div class="col-12 md:col-9">
                <Password id="redisPassword" v-model="redisConfig.password" toggleMask inputId="redisPassword" />
              </div>
            </div>
          </div>
          <div class="field mb-3">
            <div class="grid">
              <div class="col-12 md:col-3">
                <label for="redisDb" class="font-bold block mt-2">Database</label>
              </div>
              <div class="col-12 md:col-9">
                <InputNumber id="redisDb" v-model="redisConfig.db" inputId="redisDb" :useGrouping="false" />
              </div>
            </div>
          </div>
        </div>
      </TabPanel>
      
      <TabPanel header="Minio" value="minio">
        <div class="p-fluid">
          <div class="field mb-3">
            <div class="grid">
              <div class="col-12 md:col-3">
                <label for="minioEndpoint" class="font-bold block mt-2">Endpoint</label>
              </div>
              <div class="col-12 md:col-9">
                <InputText id="minioEndpoint" v-model="minioConfig.endpoint" />
              </div>
            </div>
          </div>
          <div class="field mb-3">
            <div class="grid">
              <div class="col-12 md:col-3">
                <label for="minioAccessKey" class="font-bold block mt-2">Access Key</label>
              </div>
              <div class="col-12 md:col-9">
                <InputText id="minioAccessKey" v-model="minioConfig.accessKey" />
              </div>
            </div>
          </div>
          <div class="field mb-3">
            <div class="grid">
              <div class="col-12 md:col-3">
                <label for="minioSecretKey" class="font-bold block mt-2">Secret Key</label>
              </div>
              <div class="col-12 md:col-9">
                <Password id="minioSecretKey" v-model="minioConfig.secretKey" toggleMask inputId="minioSecretKey" />
              </div>
            </div>
          </div>
        </div>
      </TabPanel>
    </TabView>
    <template #footer>
      <Button label="Cancel" icon="pi pi-times" @click="configDialogVisible = false" class="p-button-text" />
      <Button label="Save" icon="pi pi-check" @click="saveDataSourceConfig" />
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import Accordion from 'primevue/accordion'
import AccordionContent from 'primevue/accordioncontent'
import AccordionHeader from 'primevue/accordionheader'
import AccordionPanel from 'primevue/accordionpanel'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import Dialog from 'primevue/dialog'
import Dropdown from 'primevue/dropdown'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Paginator from 'primevue/paginator'
import Password from 'primevue/password'
import SelectButton from 'primevue/selectbutton'
import TabPanel from 'primevue/tabpanel'
import TabView from 'primevue/tabview'
import Textarea from 'primevue/textarea'
import { onMounted, ref, watch } from 'vue'
import { cacheService, warmupAppService, warmupDataSourceService } from '../api/services'
import type { WarmupApp, WarmupDataSource } from '../types/warmup'

const props = defineProps({
  initialPattern: {
    type: String,
    default: ''
  },
  initialAppKey: {
    type: String,
    default: ''
  }
})

const itemKeys = ref<string[]>([])
const itemValues = ref<Record<string, string>>({})
const pattern = ref<string>(props.initialPattern)
const pageNo = ref<number>(1)
const pageSize = ref<number>(10)
const totalPages = ref<number>(0)
const totalRecords = ref<number>(0)
const first = ref<number>(0)
const selectedKeys = ref<string[]>([])
const insertDialogVisible = ref<boolean>(false)
const configDialogVisible = ref<boolean>(false)
const activeConfigTab = ref<string>('redis')
const newItem = ref<{ key: string; value: string }>({ key: '', value: '' })
const datasource = ref<string>('redis')
const dialogDatasource = ref<string>('redis')
const dialogAppKey = ref<string>('')
const apps = ref<WarmupApp[]>([])
const selectedApp = ref<string>(props.initialAppKey)
const datasourceOptions = [
  { label: 'Redis', value: 'redis' },
  { label: 'Minio', value: 'minio' }
]

// 数据源配置
const redisConfig = ref<{
  type: string;
  id?: string;
  host: string;
  port: number;
  password: string;
  db: number;
}>({
  type: 'redis',
  host: 'localhost',
  port: 6379,
  password: '',
  db: 0
})

const minioConfig = ref<{
  type: string;
  id?: string;
  endpoint: string;
  accessKey: string;
  secretKey: string;
}>({
  type: 'minio',
  endpoint: '',
  accessKey: '',
  secretKey: '',
})

const fetchApps = async () => {
  try {
    const { data } = await warmupAppService.getApps({})
    apps.value = data
    
    if (props.initialAppKey && !selectedApp.value) {
      selectedApp.value = props.initialAppKey
    }
  } catch (error) {
    console.error('Failed to fetch apps:', error)
  }
}

const getItemKeys = async () => {
  if (!selectedApp.value) {
    // 清空数据
    itemKeys.value = []
    totalPages.value = 0
    totalRecords.value = 0
    selectedKeys.value = []
    return
  }
  
  const { data } = await cacheService.pageItemKeys({
    appKey: selectedApp.value,
    pattern: pattern.value,
    pageNo: pageNo.value,
    pageSize: pageSize.value,
    dataSource: datasource.value
  })
  itemKeys.value = data.records
  totalPages.value = data.totalPages
  totalRecords.value = data.totalPages * pageSize.value
  
  // Clear selections when loading new page
  selectedKeys.value = []
}

const getItem = async (key: string) => {
  if (itemValues.value[key] || !selectedApp.value) {
    return
  }
  const { data } = await cacheService.getItem({ 
    appKey: selectedApp.value,
    key,
    dataSource: datasource.value 
  })
  itemValues.value[key] = data.value
}

const onPanelClick = (key: string) => {
  getItem(key)
}

const onPageChange = (event: any) => {
  first.value = event.first
  pageSize.value = event.rows
  pageNo.value = Math.floor(event.first / event.rows) + 1
  getItemKeys()
}

const updateSelected = (key: string, checked: boolean) => {
  if (checked) {
    selectedKeys.value.push(key)
  } else {
    selectedKeys.value = selectedKeys.value.filter(k => k !== key)
  }
}

const deleteSelected = async () => {
  if (selectedKeys.value.length === 0 || !selectedApp.value) return
  
  try {
    await cacheService.deleteItems({
      appKey: selectedApp.value,
      keys: selectedKeys.value,
      dataSource: datasource.value
    })
    // Refresh data after deletion
    getItemKeys()
  } catch (error) {
    console.error('Failed to delete cache items:', error)
  }
}

const openInsertDialog = () => {
  newItem.value = { key: '', value: '' }
  dialogDatasource.value = datasource.value
  dialogAppKey.value = selectedApp.value || ''
  insertDialogVisible.value = true
}

const insertItem = async () => {
  if (!dialogAppKey.value) return
  
  try {
    await cacheService.addItem({
      appKey: dialogAppKey.value,
      key: newItem.value.key,
      value: newItem.value.value,
      dataSource: dialogDatasource.value
    })
    insertDialogVisible.value = false
    
    // Refresh if inserting to current datasource and app
    if (dialogDatasource.value === datasource.value && dialogAppKey.value === selectedApp.value) {
      getItemKeys()
    }
  } catch (error) {
    console.error('Failed to insert cache item:', error)
  }
}

const openConfigDialog = async () => {
  if (!selectedApp.value) return
  
  try {
    // 重置配置
    redisConfig.value = {
      type: 'redis',
      host: 'localhost',
      port: 6379,
      password: '',
      db: 0
    }
    
    minioConfig.value = {
      type: 'minio',
      endpoint: '',
      accessKey: '',
      secretKey: '',
    }
    
    // 设置活动标签页为当前数据源类型
    activeConfigTab.value = datasource.value
    
    // 获取数据源配置
    const { data } = await warmupDataSourceService.getDataSources({
      appKey: selectedApp.value
    })
    
    // 填充配置
    data.forEach((dataSource: WarmupDataSource) => {
      if (dataSource.type === 'redis') {
        redisConfig.value.id = dataSource.id
        try {
          const props = JSON.parse(dataSource.properties)
          redisConfig.value.host = props.host || 'localhost'
          redisConfig.value.port = parseInt(props.port) || 6379
          redisConfig.value.password = props.password || ''
          redisConfig.value.db = parseInt(props.db) || 0
        } catch (e) {
          console.error('Failed to parse Redis properties:', e)
        }
      } else if (dataSource.type === 'minio') {
        minioConfig.value.id = dataSource.id
        try {
          const props = JSON.parse(dataSource.properties)
          minioConfig.value.endpoint = props.endpoint || ''
          minioConfig.value.accessKey = props.accessKey || ''
          minioConfig.value.secretKey = props.secretKey || ''
        } catch (e) {
          console.error('Failed to parse Minio properties:', e)
        }
      }
    })
    
    configDialogVisible.value = true
  } catch (error) {
    console.error('Failed to fetch data source configurations:', error)
  }
}

const saveDataSourceConfig = async () => {
  if (!selectedApp.value) return
  
  try {
    if (activeConfigTab.value === 'redis') {
      await warmupDataSourceService.setDataSource({
        id: redisConfig.value.id,
        appKey: selectedApp.value,
        type: 'redis',
        properties: JSON.stringify({
          type: redisConfig.value.type,
          host: redisConfig.value.host,
          port: redisConfig.value.port,
          password: redisConfig.value.password,
          db: redisConfig.value.db
        })
      })
    } else if (activeConfigTab.value === 'minio') {
      await warmupDataSourceService.setDataSource({
        id: minioConfig.value.id,
        appKey: selectedApp.value,
        type: 'minio',
        properties: JSON.stringify({
          type: minioConfig.value.type,
          endpoint: minioConfig.value.endpoint,
          accessKey: minioConfig.value.accessKey,
          secretKey: minioConfig.value.secretKey,
        })
      })
    }
    
    configDialogVisible.value = false
  } catch (error) {
    console.error('Failed to save data source configurations:', error)
  }
}

const onPatternChange = () => {
  pageNo.value = 1
  first.value = 0
  getItemKeys()
}

const onAppChange = () => {
  // Reset pattern only if no initial pattern is provided or the app changes
  if (!props.initialPattern || pattern.value !== props.initialPattern) {
    pattern.value = ''
  }
  
  // Reset UI state
  itemValues.value = {}
  selectedKeys.value = []
  pageNo.value = 1
  first.value = 0
  getItemKeys()
}

// Watch for datasource changes
watch(datasource, () => {
  // Reset values when changing datasource
  itemValues.value = {}
  selectedKeys.value = []
  pageNo.value = 1
  first.value = 0
  getItemKeys()
})

// Watch for app changes
watch(selectedApp, () => {
  // Reset values when changing app
  itemValues.value = {}
  itemKeys.value = []
  selectedKeys.value = []
  pageNo.value = 1
  first.value = 0
  getItemKeys()
})

onMounted(async () => {
  await fetchApps()
  
  if (selectedApp.value) {
    getItemKeys()
  }
})
</script>