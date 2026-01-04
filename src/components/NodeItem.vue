<template>
  <div class="node-item" :style="{ marginLeft: `${level * 24}px` }">
    <div 
      class="node-header" 
      :class="{ 
        'result-node': node.type === 'result',
        'error-node': hasNodeError
      }"
      @click="toggleExpanded"
    >
      <div class="flex items-center justify-between w-full">
        <div class="flex items-center">
          <i 
            v-if="hasChildren" 
            class="pi" 
            :class="{ 'pi-chevron-right': !expanded, 'pi-chevron-down': expanded }"
          ></i>
          <span class="node-type">{{ node.type }}</span>
          <span v-if="node.args" class="node-args ml-2">({{ node.args }})</span>
        </div>
        <div class="flex items-center">
          <i v-if="hasNodeError" class="pi pi-exclamation-triangle text-red-500 mr-2" title="Configuration error"></i>
          <Button icon="pi pi-pencil" text size="small" @click.stop="openEditDialog" />
        </div>
      </div>
    </div>

    <div v-if="expanded" class="node-content">
      <!-- Actions -->
      <div v-if="node.actions && node.actions.length > 0" class="node-section">
        <div class="section-title">
          Actions ({{ node.actions.length }})
          <Button icon="pi pi-plus" text size="small" @click="addAction" />
        </div>
        <div 
          v-for="(action, index) in node.actions" 
          :key="index" 
          class="action-item"
          :class="{ 'error-item': hasActionError(action) }"
        >
          <div class="flex flex-col pl-4 py-1 border-l-2 border-blue-300">
            <div class="flex justify-between">
              <div><span class="font-medium">Type:</span> {{ action.type }}</div>
              <div>
                <Button icon="pi pi-pencil" text size="small" @click="openEditActionDialog(index)" />
                <Button icon="pi pi-trash" text size="small" @click="removeAction(index)" />
              </div>
            </div>
            <div v-if="action.args"><span class="font-medium">Args:</span> {{ action.args }}</div>
            <div v-if="action.path"><span class="font-medium">Path:</span> {{ action.path }}</div>
            <div v-if="action.command"><span class="font-medium">Command:</span> {{ action.command }}</div>
          </div>
        </div>
      </div>

      <!-- Conditions -->
      <div v-if="node.conditions && node.conditions.length > 0" class="node-section">
        <div class="section-title">
          Conditions ({{ node.conditions.length }})
          <Button icon="pi pi-plus" text size="small" @click="addCondition" />
        </div>
        <div 
          v-for="(condition, index) in node.conditions" 
          :key="index" 
          class="condition-item"
          :class="{ 'error-item': hasConditionError(condition) }"
        >
          <div class="flex flex-col pl-4 py-1 border-l-2 border-orange-300">
            <div class="flex justify-between">
              <div><span class="font-medium">Type:</span> {{ condition.type }}</div>
              <div>
                <Button icon="pi pi-pencil" text size="small" @click="openEditConditionDialog(index)" />
                <Button icon="pi pi-trash" text size="small" @click="removeCondition(index)" />
              </div>
            </div>
            <div v-if="condition.args"><span class="font-medium">Args:</span> {{ condition.args }}</div>
            <div v-if="condition.path"><span class="font-medium">Path:</span> {{ condition.path }}</div>
            <div v-if="condition.command"><span class="font-medium">Command:</span> {{ condition.command }}</div>
          </div>
        </div>
      </div>

      <!-- Child Nodes -->
      <div v-if="node.nexts && node.nexts.length > 0" class="node-section">
        <div class="section-title">
          Nexts ({{ node.nexts.length }})
          <Button icon="pi pi-plus" text size="small" @click="addNextNode" />
        </div>
        <div v-for="(childNode, index) in node.nexts" :key="index">
          <div class="flex justify-end mb-1">
            <Button icon="pi pi-trash" text size="small" @click="removeNextNode(index)" />
          </div>
          <NodeItem 
            :node="childNode" 
            :level="level + 1"
            @update:node="updateChildNode(index, $event)"
          />
        </div>
      </div>
    </div>

    <!-- Edit Node Dialog -->
    <Dialog v-model:visible="showNodeEditDialog" header="Edit Node" :modal="true" :style="{ width: '500px' }">
      <div class="grid grid-cols-1 gap-4">
        <div class="col-span-1">
          <label class="block text-sm font-medium mb-1">Type</label>
          <Dropdown 
            v-model="editingNode.type" 
            :options="['default', 'result']" 
            class="w-full" 
            placeholder="Select Type"
          />
        </div>
        <div class="col-span-1">
          <label class="block text-sm font-medium mb-1">Args</label>
          <InputText v-model="editingNode.args" class="w-full" />
        </div>
      </div>
      <template #footer>
        <Button label="Cancel" icon="pi pi-times" @click="cancelNodeEdit" text />
        <Button label="Save" icon="pi pi-check" @click="saveNodeEdit" autofocus />
      </template>
    </Dialog>

    <!-- Edit Action Dialog -->
    <Dialog v-model:visible="showActionEditDialog" header="Edit Action" :modal="true" :style="{ width: '500px' }">
      <div class="grid grid-cols-1 gap-4">
        <div class="col-span-1">
          <label class="block text-sm font-medium mb-1">Type</label>
          <InputText v-model="editingAction.type" class="w-full" />
        </div>
        <div class="col-span-1">
          <label class="block text-sm font-medium mb-1">Args</label>
          <InputText v-model="editingAction.args" class="w-full" />
        </div>
        <div class="col-span-1">
          <label class="block text-sm font-medium mb-1">Path</label>
          <InputText v-model="editingAction.path" class="w-full" />
        </div>
        <div class="col-span-1">
          <label class="block text-sm font-medium mb-1">Command</label>
          <InputText v-model="editingAction.command" class="w-full" />
        </div>
      </div>
      <template #footer>
        <Button label="Cancel" icon="pi pi-times" @click="cancelActionEdit" text />
        <Button label="Save" icon="pi pi-check" @click="saveActionEdit" autofocus />
      </template>
    </Dialog>

    <!-- Edit Condition Dialog -->
    <Dialog v-model:visible="showConditionEditDialog" header="Edit Condition" :modal="true" :style="{ width: '500px' }">
      <div class="grid grid-cols-1 gap-4">
        <div class="col-span-1">
          <label class="block text-sm font-medium mb-1">Type</label>
          <InputText v-model="editingCondition.type" class="w-full" />
        </div>
        <div class="col-span-1">
          <label class="block text-sm font-medium mb-1">Args</label>
          <InputText v-model="editingCondition.args" class="w-full" />
        </div>
        <div class="col-span-1">
          <label class="block text-sm font-medium mb-1">Path</label>
          <InputText v-model="editingCondition.path" class="w-full" />
        </div>
        <div class="col-span-1">
          <label class="block text-sm font-medium mb-1">Command</label>
          <InputText v-model="editingCondition.command" class="w-full" />
        </div>
      </div>
      <template #footer>
        <Button label="Cancel" icon="pi pi-times" @click="cancelConditionEdit" text />
        <Button label="Save" icon="pi pi-check" @click="saveConditionEdit" autofocus />
      </template>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Dropdown from 'primevue/dropdown'
import InputText from 'primevue/inputtext'
import { computed, defineEmits, ref } from 'vue'

interface ActionItem {
  type: string
  args?: string
  path?: string
  command?: string
}

interface ConditionItem {
  type: string
  args?: string
  path?: string
  command?: string
}

interface RuleConfigNode {
  type: string
  nexts?: RuleConfigNode[]
  actions?: ActionItem[]
  conditions?: ConditionItem[]
  args?: string
}

const props = defineProps<{
  node: RuleConfigNode
  level: number
}>()

const emit = defineEmits<{
  'update:node': [node: RuleConfigNode]
}>()

const expanded = ref(true)
const showNodeEditDialog = ref(false)
const showActionEditDialog = ref(false)
const showConditionEditDialog = ref(false)
const editingActionIndex = ref(-1)
const editingConditionIndex = ref(-1)
const editingNode = ref<RuleConfigNode>({ type: '' })
const editingAction = ref<ActionItem>({ type: '' })
const editingCondition = ref<ConditionItem>({ type: '' })

const hasChildren = computed(() => {
  return (
    (props.node.nexts && props.node.nexts.length > 0) ||
    (props.node.actions && props.node.actions.length > 0) ||
    (props.node.conditions && props.node.conditions.length > 0)
  )
})

// Validation computeds
const hasNodeError = computed(() => {
  if (!props.node.type) return true
  
  if (props.node.type === 'result' && !props.node.args) return true
  
  return false
})

const hasActionError = (action: ActionItem) => {
  if (!action.type) return true
  
  if (action.type === 'json_path' && (!action.args || !action.path)) return true
  
  return false
}

const hasConditionError = (condition: ConditionItem) => {
  if (!condition.type) return true
  
  if (condition.type === 'json_path' && (!condition.args || !condition.path)) return true
  
  return false
}

// Node edit functions
const openEditDialog = () => {
  editingNode.value = JSON.parse(JSON.stringify(props.node))
  showNodeEditDialog.value = true
}

const cancelNodeEdit = () => {
  showNodeEditDialog.value = false
}

const saveNodeEdit = () => {
  const updatedNode = { ...props.node, ...editingNode.value }
  emit('update:node', updatedNode)
  showNodeEditDialog.value = false
}

// Action functions
const openEditActionDialog = (index: number) => {
  editingActionIndex.value = index
  editingAction.value = JSON.parse(JSON.stringify(props.node.actions?.[index] || { type: '' }))
  showActionEditDialog.value = true
}

const cancelActionEdit = () => {
  showActionEditDialog.value = false
  editingActionIndex.value = -1
}

const saveActionEdit = () => {
  if (editingActionIndex.value >= 0 && props.node.actions) {
    const updatedActions = [...props.node.actions]
    updatedActions[editingActionIndex.value] = editingAction.value
    
    const updatedNode = { ...props.node, actions: updatedActions }
    emit('update:node', updatedNode)
  }
  
  showActionEditDialog.value = false
  editingActionIndex.value = -1
}

const addAction = () => {
  const newAction = { type: 'json_path', args: '', path: '', command: '' }
  const updatedActions = [...(props.node.actions || []), newAction]
  
  const updatedNode = { ...props.node, actions: updatedActions }
  emit('update:node', updatedNode)
}

const removeAction = (index: number) => {
  if (props.node.actions) {
    const updatedActions = [...props.node.actions]
    updatedActions.splice(index, 1)
    
    const updatedNode = { ...props.node, actions: updatedActions }
    emit('update:node', updatedNode)
  }
}

// Condition functions
const openEditConditionDialog = (index: number) => {
  editingConditionIndex.value = index
  editingCondition.value = JSON.parse(JSON.stringify(props.node.conditions?.[index] || { type: '' }))
  showConditionEditDialog.value = true
}

const cancelConditionEdit = () => {
  showConditionEditDialog.value = false
  editingConditionIndex.value = -1
}

const saveConditionEdit = () => {
  if (editingConditionIndex.value >= 0 && props.node.conditions) {
    const updatedConditions = [...props.node.conditions]
    updatedConditions[editingConditionIndex.value] = editingCondition.value
    
    const updatedNode = { ...props.node, conditions: updatedConditions }
    emit('update:node', updatedNode)
  }
  
  showConditionEditDialog.value = false
  editingConditionIndex.value = -1
}

const addCondition = () => {
  const newCondition = { type: 'json_path', args: '', path: '', command: '' }
  const updatedConditions = [...(props.node.conditions || []), newCondition]
  
  const updatedNode = { ...props.node, conditions: updatedConditions }
  emit('update:node', updatedNode)
}

const removeCondition = (index: number) => {
  if (props.node.conditions) {
    const updatedConditions = [...props.node.conditions]
    updatedConditions.splice(index, 1)
    
    const updatedNode = { ...props.node, conditions: updatedConditions }
    emit('update:node', updatedNode)
  }
}

// Next Node functions
const addNextNode = () => {
  const newNode = { type: 'default' }
  const updatedNexts = [...(props.node.nexts || []), newNode]
  
  const updatedNode = { ...props.node, nexts: updatedNexts }
  emit('update:node', updatedNode)
}

const removeNextNode = (index: number) => {
  if (props.node.nexts) {
    const updatedNexts = [...props.node.nexts]
    updatedNexts.splice(index, 1)
    
    const updatedNode = { ...props.node, nexts: updatedNexts }
    emit('update:node', updatedNode)
  }
}

const updateChildNode = (index: number, updatedChildNode: RuleConfigNode) => {
  if (props.node.nexts) {
    const updatedNexts = [...props.node.nexts]
    updatedNexts[index] = updatedChildNode
    
    const updatedNode = { ...props.node, nexts: updatedNexts }
    emit('update:node', updatedNode)
  }
}

const toggleExpanded = () => {
  expanded.value = !expanded.value
}
</script>

<style scoped>
.node-item {
  margin-bottom: 0.5rem;
}

.node-header {
  display: flex;
  align-items: center;
  padding: 0.5rem;
  border-radius: 0.25rem;
  background-color: #e5e7eb;
  cursor: pointer;
  font-weight: 500;
}

.result-node {
  background-color: #10b981;
  color: white;
}

.error-node {
  border: 2px solid #ef4444;
}

.node-content {
  margin-top: 0.5rem;
  margin-left: 1rem;
  overflow-y: auto;
}

.node-section {
  margin-bottom: 1rem;
}

.section-title {
  font-weight: 600;
  margin-bottom: 0.5rem;
  color: #4b5563;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.action-item, .condition-item {
  margin-bottom: 0.5rem;
  background-color: #f3f4f6;
  border-radius: 0.25rem;
  padding: 0.25rem;
  word-break: break-word;
}

.error-item {
  border: 2px solid #ef4444;
}

.node-type {
  font-weight: 600;
}

.node-args {
  font-style: italic;
  color: #6b7280;
}
</style> 