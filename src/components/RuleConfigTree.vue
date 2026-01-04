<template>
  <div class="rule-config-tree">
    <div class="tree-scroll-container">
      <div class="tree-node">
        <NodeItem 
          :node="localRuleConfig" 
          :level="0" 
          @update:node="updateRootNode"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import NodeItem from './NodeItem.vue'

interface RuleConfigNode {
  type: string
  nexts?: RuleConfigNode[]
  actions?: any[]
  conditions?: any[]
  args?: string
}

const props = defineProps<{
  ruleConfig: RuleConfigNode
}>()

const emit = defineEmits<{
  'update:ruleConfig': [ruleConfig: RuleConfigNode]
}>()

// Create a local copy of ruleConfig to work with
const localRuleConfig = ref<RuleConfigNode>(JSON.parse(JSON.stringify(props.ruleConfig)))

// Watch for external changes to ruleConfig
watch(() => props.ruleConfig, (newValue) => {
  localRuleConfig.value = JSON.parse(JSON.stringify(newValue))
}, { deep: true })

const updateRootNode = (updatedNode: RuleConfigNode) => {
  localRuleConfig.value = updatedNode
  emit('update:ruleConfig', updatedNode)
}
</script>

<style scoped>
.rule-config-tree {
  display: flex;
  flex-direction: column;
  height: 100%;
  border: 1px solid #e5e7eb;
  border-radius: 0.5rem;
  padding: 1rem;
  background-color: #f9fafb;
  overflow: hidden;
}

.tree-scroll-container {
  flex: 1;
  overflow-y: auto;
  padding-right: 0.5rem;
}
</style> 