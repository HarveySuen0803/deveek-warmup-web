<template>
  <div class="editors-container">
    <div class="editor-card json-editor">
      <Textarea
        v-model="ruleConfigJson"
        class="json-textarea"
        :class="{ 'p-invalid': !isValidJson }"
        @input="updateJsonFromText"
        @blur="handleJsonBlur"
      />
      <small v-if="!isValidJson" class="p-error">Invalid JSON structure</small>
      
      <div v-if="hasConfigErrors" class="bg-red-50 border border-red-200 text-red-800 p-3 rounded mt-3">
        <div class="flex items-center">
          <i class="pi pi-exclamation-triangle mr-2"></i>
          <span>Configuration contains errors. Please fix them before saving.</span>
        </div>
      </div>
    </div>

    <div class="editor-card visual-editor">
      <RuleConfigTree
        v-if="parsedRuleConfig"
        :rule-config="parsedRuleConfig"
        @update:rule-config="updateFromVisualEditor"
        class="rule-config-tree-instance"
      />
      <div v-else class="text-red-500 p-4">
        Invalid JSON structure for Rule Config
      </div>
    </div>
  </div>

  <Toast />
</template>

<script setup lang="ts">
import RuleConfigTree from '@/components/RuleConfigTree.vue'
import Textarea from 'primevue/textarea'
import Toast from 'primevue/toast'
import { useToast } from 'primevue/usetoast'
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { spotService } from '../api/services'
import { useSharedStore } from '../stores'
import type { WarmupSpot } from '../types/warmup'

const route = useRoute()
const sharedStore = useSharedStore()
const spot = ref<WarmupSpot | null>(null)
const spotId = computed(() => route.params.id as string)

const toast = useToast()

const originalRuleConfig = ref<string>('')
const ruleConfigJson = ref<string>('')
const saveStatus = ref<string>('')
const saveStatusClass = ref<string>('')
const originalConfigHash = ref<string>('')

// Generate a simple hash for a string
const generateHash = (str: string): string => {
  let hash = 0
  if (str.length === 0) return hash.toString()
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash // Convert to 32bit integer
  }
  return hash.toString()
}

const parsedRuleConfig = computed(() => {
  try {
    return JSON.parse(ruleConfigJson.value)
  } catch (e) {
    return null
  }
})

const isValidJson = computed(() => {
  return parsedRuleConfig.value !== null
})

const hasConfigErrors = computed(() => {
  if (!parsedRuleConfig.value) return true
  return checkConfigForErrors(parsedRuleConfig.value)
})

function checkConfigForErrors(config: any): boolean {
  // Check node itself
  if (!config.type) return true
  if (config.type === 'result' && !config.args) return true
  
  // Check actions
  if (config.actions) {
    for (const action of config.actions) {
      if (!action.type) return true
      if (action.type === 'json_path' && (!action.args || !action.path)) return true
    }
  }
  
  // Check conditions
  if (config.conditions) {
    for (const condition of config.conditions) {
      if (!condition.type) return true
      if (condition.type === 'json_path' && (!condition.args || !condition.path)) return true
    }
  }
  
  // Check child nodes recursively
  if (config.nexts) {
    for (const nextNode of config.nexts) {
      if (checkConfigForErrors(nextNode)) return true
    }
  }
  
  return false
}

// 从文本编辑器更新 JSON
const updateJsonFromText = () => {
  // 只需要触发计算属性的重新计算，不需要做其他事情
}

// 处理JSON编辑器失去焦点事件
const handleJsonBlur = () => {
  if (isValidJson.value && !hasConfigErrors.value) {
    saveRuleConfig()
  } else {
    showSaveStatus('Invalid configuration', 'error')
  }
}

// 从可视化编辑器更新 JSON
const updateFromVisualEditor = (updatedConfig: any) => {
  ruleConfigJson.value = JSON.stringify(updatedConfig, null, 2)
  
  // 当通过可视化编辑器更新后自动保存
  if (!hasConfigErrors.value) {
    saveRuleConfig()
  }
}

// 显示保存状态
const showSaveStatus = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
  toast.add({
    severity: type,
    summary: type === 'success' ? 'Success' : type === 'error' ? 'Error' : 'Information',
    detail: message,
    life: 3000
  })
  
  saveStatus.value = message
  saveStatusClass.value = `status-${type}`
}

// 保存 Rule Config
const saveRuleConfig = () => {
  if (!isValidJson.value || hasConfigErrors.value || !spot.value) return
  
  // 计算当前配置的 hash，与原始配置比较
  const currentConfigHash = generateHash(ruleConfigJson.value)
  
  // 如果 hash 相同，表示没有实际变更，无需调用 API
  if (currentConfigHash === originalConfigHash.value) {
    showSaveStatus('No changes detected', 'info')
    return
  }
  
  // 显示保存中状态
  showSaveStatus('Saving...', 'info')
  
  try {
    const id = spot.value.id as string
    
    // 调用 API 保存配置
    spotService.setRuleConfig({
      id,
      ruleConfig: ruleConfigJson.value
    }).then(() => {
      showSaveStatus('Saved successfully', 'success')
      // 更新原始配置和 hash，以便检测下次变更
      originalRuleConfig.value = ruleConfigJson.value
      originalConfigHash.value = currentConfigHash
    }).catch((error: unknown) => {
      console.error('Failed to save config:', error)
      showSaveStatus('Failed to save', 'error')
    })
  } catch (error: unknown) {
    console.error('Failed to save config', error)
    showSaveStatus('Failed to save', 'error')
  }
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
    spot.value = data
    sharedStore.setSpot(data)
  } catch (error) {
    console.error('Failed to fetch spot data:', error)
    toast.add({ severity: 'error', summary: 'Failed to fetch spot data', life: 3000 })
  }
}

const fetchRuleConfig = async () => {
  if (spot.value) {
    ruleConfigJson.value = spot.value.ruleConfig
  }
}

onMounted(async () => {
  await fetchSpotData()
  await fetchRuleConfig()
})
</script>

<style scoped>
.rule-config-editor {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: #f8f9fa;
  overflow: hidden;
}

.header-container {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.5rem;
  background-color: white;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  z-index: 10;
}

.save-status {
  padding: 0.25rem 0.5rem;
  border-radius: 0.25rem;
  font-size: 0.875rem;
}

.status-success {
  background-color: #d1fae5;
  color: #065f46;
}

.status-error {
  background-color: #fee2e2;
  color: #b91c1c;
}

.status-info {
  background-color: #e0f2fe;
  color: #0369a1;
}

.editors-container {
  display: flex;
  flex-direction: row;
  height: calc(100vh - 70px);
  padding: 1rem;
  gap: 1rem;
  overflow: hidden;
}

@media (max-width: 768px) {
  .editors-container {
    flex-direction: column;
  }
}

.editor-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 1rem;
  border-radius: 0.5rem;
}

.json-editor {
  width: 33.333%;
}

.visual-editor {
  width: 66.666%;
}

@media (max-width: 768px) {
  .json-editor,
  .visual-editor {
    width: 100%;
    height: 50%;
  }
}

.json-textarea {
  flex-grow: 1;
  width: 100%;
  resize: none;
  font-family: monospace;
}

.rule-config-tree-instance {
  height: 100%;
  flex-grow: 1;
}

:deep(.p-component) {
  font-family: inherit;
}
</style> 