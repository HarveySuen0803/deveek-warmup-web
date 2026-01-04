<template>
  <div class="architecture-container">
    <div class="flow-container" ref="flowWrapper">
      <VueFlow
        v-if="isContainerReady && !loading"
        v-model="elements"
        :default-zoom="1"
        :min-zoom="0.2"
        :max-zoom="4"
        :auto-connect="false"
        class="vue-flow-wrapper"
        fit-view-on-init
        :style="{ height: flowContainerHeight + 'px', width: '100%' }"
      >

        <template #node-hubs-container="containerProps">
          <div class="hubs-container-node">
            <div class="node-header hubs-container-header">Hubs Cluster</div>
            <div class="hubs-content">
              <div 
                v-for="hub in containerProps.data.hubs" 
                :key="hub.id" 
                class="hub-item"
                :class="{ 
                  'selected-hub': hub.id === selectedHubId,
                  'hub-leader': hub.role === 'LEADER',
                  'hub-follower': hub.role === 'FOLLOWER',
                  'non-selectable': hub.role === 'LEADER'
                }"
                @click.stop="hub.role === 'FOLLOWER' ? selectHub(hub) : null"
              >
                <div class="hub-item-header">
                  <span @click.stop="showNodeDetails(hub, 'hub')" class="clickable-name">{{ hub.name }}</span>
                </div>
                <div class="hub-item-details">
                  <div><strong>Host:</strong> {{ hub.host }}:{{ hub.port }}</div>
                  <div><strong>Load Score:</strong> {{ formatLoadScore(hub.loadScore) }}</div>
                </div>
              </div>
            </div>
          </div>
        </template>

        <template #node-pods-container="containerProps">
          <div class="pods-container-node">
            <div class="node-header pods-container-header">{{ containerProps.data.label }}</div>
            <div class="pods-content">
              <div 
                v-for="pod in containerProps.data.pods" 
                :key="pod.id" 
                class="pod-item"
                :class="{ 'selected-pod': selectedPod && selectedPod.id === pod.id }"
                @click.stop="selectPod(pod)"
              >
                <div class="pod-item-header">
                  <span @click.stop="showNodeDetails(pod, 'pod')" class="clickable-name">{{ pod.name }}</span>
                </div>
                <div class="pod-item-details">
                  <div><strong>Host:</strong> {{ pod.host }}:{{ pod.port }}</div>
                  <div><strong>Load Score:</strong> {{ formatLoadScore(pod.loadScore) }}</div>
                </div>
              </div>
            </div>
          </div>
        </template>

        <Background :pattern-color="'#aaa'" :gap="8" :size="1" />
        <MiniMap />
        <Controls />
      </VueFlow>
      <div v-else-if="loading" class="loading-indicator">
        <p>Loading architecture data...</p>
      </div>
    </div>
    
    <!-- Node Details Modal -->
    <div v-if="isModalVisible" class="node-details-modal">
      <div class="modal-overlay" @click="closeModal"></div>
      <div class="modal-content">
        <div class="modal-header">
          <h3>{{ nodeDetailsTitle }}</h3>
          <button class="close-button" @click="closeModal">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        <div class="modal-tabs">
          <button 
            class="tab-button" 
            :class="{ active: activeTab === 'basic' }"
            @click="activeTab = 'basic'"
          >
            Basic Information
          </button>
          <button 
            class="tab-button" 
            :class="{ active: activeTab === 'metadata' }"
            @click="activeTab = 'metadata'"
            v-if="selectedNodeDetails && selectedNodeDetails.metadata && Object.keys(selectedNodeDetails.metadata).length > 0"
          >
            Metadata
          </button>
          <button 
            class="tab-button" 
            :class="{ active: activeTab === 'metrics' }"
            @click="activeTab = 'metrics'"
            v-if="(selectedNodeDetails && selectedNodeDetails.systemLoadMetric) || 
                  (selectedNodeDetails && selectedNodeType === 'pod' && selectedNodeDetails.threadPoolLoadMetric)"
          >
            Load Metrics
          </button>
        </div>
        <div class="modal-body">
          <div v-if="selectedNodeDetails && selectedNodeType === 'hub'" class="node-details-content">
            <!-- Basic Information Tab -->
            <div v-if="activeTab === 'basic'" class="detail-section">
              <h4>Basic Information</h4>
              <div class="detail-item"><strong>ID:</strong> {{ selectedNodeDetails.id }}</div>
              <div class="detail-item"><strong>Name:</strong> {{ selectedNodeDetails.name }}</div>
              <div class="detail-item"><strong>Host:</strong> {{ selectedNodeDetails.host }}</div>
              <div class="detail-item"><strong>Port:</strong> {{ selectedNodeDetails.port }}</div>
              <div class="detail-item"><strong>RPC Port:</strong> {{ selectedNodeDetails.rpcPort }}</div>
              <div class="detail-item"><strong>Role:</strong> {{ selectedNodeDetails.role }}</div>
              <div class="detail-item"><strong>Leader ID:</strong> {{ selectedNodeDetails.leaderId }}</div>
              <div class="detail-item"><strong>Load Score:</strong> {{ selectedNodeDetails.loadScore }}</div>
              <div class="detail-item"><strong>Load Status:</strong> {{ selectedNodeDetails.loadStatus }}</div>
            </div>
            
            <!-- Metadata Tab -->
            <div v-if="activeTab === 'metadata' && selectedNodeDetails.metadata && Object.keys(selectedNodeDetails.metadata).length > 0" class="detail-section">
              <h4>Metadata</h4>
              <div 
                v-for="(value, key) in selectedNodeDetails.metadata" 
                :key="key" 
                class="detail-item"
              >
                <strong>{{ key }}:</strong> 
                <span>{{ truncateText(String(value)) }}</span>
                <button 
                  v-if="needsTruncation(String(value))" 
                  class="view-more-btn"
                  @click="showFullText(String(key), String(value))"
                >
                  View More
                </button>
              </div>
            </div>
            
            <!-- Load Metrics Tab -->
            <div v-if="activeTab === 'metrics' && selectedNodeDetails.systemLoadMetric" class="detail-section">
              <h4>System Load Metrics</h4>
              <div class="detail-item"><strong>Total Memory:</strong> {{ formatMemory(selectedNodeDetails.systemLoadMetric.totalMemory) }}</div>
              <div class="detail-item"><strong>Free Memory:</strong> {{ formatMemory(selectedNodeDetails.systemLoadMetric.freeMemory) }}</div>
              <div class="detail-item"><strong>Max Memory:</strong> {{ formatMemory(selectedNodeDetails.systemLoadMetric.maxMemory) }}</div>
              <div class="detail-item"><strong>Memory Usage:</strong> {{ formatMemory(selectedNodeDetails.systemLoadMetric.memoryUsage) }}</div>
              <div class="detail-item"><strong>Heap Usage:</strong> {{ formatMemory(selectedNodeDetails.systemLoadMetric.heapUsage) }}</div>
              <div class="detail-item"><strong>CPU Usage:</strong> {{ formatPercentage(selectedNodeDetails.systemLoadMetric.cpuUsage) }}</div>
              <div class="detail-item"><strong>System Load Average:</strong> {{ selectedNodeDetails.systemLoadMetric.systemLoadAverage }}</div>
              <div class="detail-item"><strong>GC Count:</strong> {{ selectedNodeDetails.systemLoadMetric.gcCount }}</div>
              <div class="detail-item"><strong>GC Time:</strong> {{ formatTimeMs(selectedNodeDetails.systemLoadMetric.gcTime) }}</div>
              <div class="detail-item"><strong>GC Time Rate:</strong> {{ selectedNodeDetails.systemLoadMetric.gcTimeRate }}</div>
              <div class="detail-item"><strong>Score:</strong> {{ formatLoadScore(selectedNodeDetails.systemLoadMetric.score) }}</div>
              <div class="detail-item"><strong>Status:</strong> {{ selectedNodeDetails.systemLoadMetric.status }}</div>
              
              <!-- Recent Load Metrics Records -->
              <div v-if="selectedNodeType === 'hub' && recentLoadMetrics.length > 0" class="recent-metrics-container">
                <div class="metrics-table-container">
                  <table class="metrics-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>System Load</th>
                        <th>CPU Usage</th>
                        <th>Memory Usage</th>
                        <th>Heap Usage</th>
                        <th>GC Time</th>
                        <th>Score</th>
                        <th>Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="(metric, index) in recentLoadMetrics" :key="metric.id">
                        <td>{{ index + 1 }}</td>
                        <td>{{ metric.systemLoadMetric.systemLoadAverage }}</td>
                        <td>{{ formatPercentage(metric.systemLoadMetric.cpuUsage) }}</td>
                        <td>{{ formatPercentage(metric.systemLoadMetric.memoryUsage) }}</td>
                        <td>{{ formatPercentage(metric.systemLoadMetric.heapUsage) }}</td>
                        <td>{{ formatTimeMs(metric.systemLoadMetric.gcTime) }}</td>
                        <td>{{ formatLoadScore(metric.score) }}</td>
                        <td>{{ formatDateTime(metric.createTime) }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <!-- Replace pagination controls -->
                <Paginator 
                  :rows="metricsPageSize"
                  :totalRecords="metricsTotalRecords"
                  v-model:first="metricsFirst"
                  @page="onHubMetricsPageChange($event)"
                  :template="{ layout: 'PrevPageLink PageLinks NextPageLink' }"
                  class="p-0 mt-3"
                />
              </div>
            </div>
          </div>
          
          <div v-if="selectedNodeDetails && selectedNodeType === 'pod'" class="node-details-content">
            <!-- Basic Information Tab -->
            <div v-if="activeTab === 'basic'" class="detail-section">
              <h4>Basic Information</h4>
              <div class="detail-item"><strong>ID:</strong> {{ selectedNodeDetails.id }}</div>
              <div class="detail-item"><strong>Name:</strong> {{ selectedNodeDetails.name }}</div>
              <div class="detail-item"><strong>Host:</strong> {{ selectedNodeDetails.host }}</div>
              <div class="detail-item"><strong>Port:</strong> {{ selectedNodeDetails.port }}</div>
              <div class="detail-item"><strong>RPC Port:</strong> {{ selectedNodeDetails.rpcPort }}</div>
              <div class="detail-item"><strong>Load Score:</strong> {{ selectedNodeDetails.loadScore }}</div>
              <div class="detail-item"><strong>Load Status:</strong> {{ selectedNodeDetails.loadStatus }}</div>
            </div>
            
            <!-- Metadata Tab -->
            <div v-if="activeTab === 'metadata' && selectedNodeDetails.metadata && Object.keys(selectedNodeDetails.metadata).length > 0" class="detail-section">
              <h4>Metadata</h4>
              <div 
                v-for="(value, key) in selectedNodeDetails.metadata" 
                :key="key" 
                class="detail-item"
              >
                <strong>{{ key }}:</strong> 
                <span>{{ truncateText(String(value)) }}</span>
                <button 
                  v-if="needsTruncation(String(value))" 
                  class="view-more-btn"
                  @click="showFullText(String(key), String(value))"
                >
                  View More
                </button>
              </div>
            </div>
            
            <!-- Load Metrics Tab -->
            <div v-if="activeTab === 'metrics'" class="node-details-content">
              <div v-if="selectedNodeDetails.systemLoadMetric" class="detail-section">
                <h4>System Load Metrics</h4>
                <div class="detail-item"><strong>Total Memory:</strong> {{ formatMemory(selectedNodeDetails.systemLoadMetric.totalMemory) }}</div>
                <div class="detail-item"><strong>Free Memory:</strong> {{ formatMemory(selectedNodeDetails.systemLoadMetric.freeMemory) }}</div>
                <div class="detail-item"><strong>Max Memory:</strong> {{ formatMemory(selectedNodeDetails.systemLoadMetric.maxMemory) }}</div>
                <div class="detail-item"><strong>Memory Usage:</strong> {{ formatMemory(selectedNodeDetails.systemLoadMetric.memoryUsage) }}</div>
                <div class="detail-item"><strong>Heap Usage:</strong> {{ formatMemory(selectedNodeDetails.systemLoadMetric.heapUsage) }}</div>
                <div class="detail-item"><strong>CPU Usage:</strong> {{ formatPercentage(selectedNodeDetails.systemLoadMetric.cpuUsage) }}</div>
                <div class="detail-item"><strong>System Load Average:</strong> {{ selectedNodeDetails.systemLoadMetric.systemLoadAverage }}</div>
                <div class="detail-item"><strong>GC Count:</strong> {{ selectedNodeDetails.systemLoadMetric.gcCount }}</div>
                <div class="detail-item"><strong>GC Time:</strong> {{ formatTimeMs(selectedNodeDetails.systemLoadMetric.gcTime) }}</div>
                <div class="detail-item"><strong>GC Time Rate:</strong> {{ selectedNodeDetails.systemLoadMetric.gcTimeRate }}</div>
                <div class="detail-item"><strong>Load Score:</strong> {{ formatLoadScore(selectedNodeDetails.systemLoadMetric.score) }}</div>
                <div class="detail-item"><strong>Load Status:</strong> {{ selectedNodeDetails.systemLoadMetric.status }}</div>
                
                <!-- Recent Load Metrics Records for Pod -->
                <div v-if="selectedNodeType === 'pod' && recentPodLoadMetrics.length > 0" class="recent-metrics-container">
                  <div class="metrics-table-container">
                    <table class="metrics-table">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>System Load</th>
                          <th>CPU Usage</th>
                          <th>Memory Usage</th>
                          <th>Heap Usage</th>
                          <th>GC Time</th>
                          <th>Score</th>
                          <th>Time</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr v-for="(metric, index) in recentPodLoadMetrics" :key="metric.id">
                          <td>{{ index + 1 }}</td>
                          <td>{{ metric.systemLoadMetric.systemLoadAverage }}</td>
                          <td>{{ formatPercentage(metric.systemLoadMetric.cpuUsage) }}</td>
                          <td>{{ formatPercentage(metric.systemLoadMetric.memoryUsage) }}</td>
                          <td>{{ formatPercentage(metric.systemLoadMetric.heapUsage) }}</td>
                          <td>{{ formatTimeMs(metric.systemLoadMetric.gcTime) }}</td>
                          <td>{{ formatLoadScore(metric.score) }}</td>
                          <td>{{ formatDateTime(metric.createTime) }}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <!-- Replace pagination controls -->
                  <Paginator 
                    :rows="podMetricsPageSize"
                    :totalRecords="podMetricsTotalRecords"
                    v-model:first="podMetricsFirst"
                    @page="onPodMetricsPageChange($event)"
                    :template="{ layout: 'PrevPageLink PageLinks NextPageLink' }"
                    class="p-0 mt-3"
                  />
                </div>
              </div>
              
              <div v-if="selectedNodeDetails.threadPoolLoadMetric" class="detail-section">
                <h4>Thread Pool Load Metrics</h4>
                <div class="detail-item"><strong>Active Count:</strong> {{ selectedNodeDetails.threadPoolLoadMetric.activeCount }}</div>
                <div class="detail-item"><strong>Pool Size:</strong> {{ selectedNodeDetails.threadPoolLoadMetric.poolSize }}</div>
                <div class="detail-item"><strong>Core Pool Size:</strong> {{ selectedNodeDetails.threadPoolLoadMetric.corePoolSize }}</div>
                <div class="detail-item"><strong>Maximum Pool Size:</strong> {{ selectedNodeDetails.threadPoolLoadMetric.maximumPoolSize }}</div>
                <div class="detail-item"><strong>Task Count:</strong> {{ selectedNodeDetails.threadPoolLoadMetric.taskCount }}</div>
                <div class="detail-item"><strong>Completed Task Count:</strong> {{ selectedNodeDetails.threadPoolLoadMetric.completedTaskCount }}</div>
                <div class="detail-item"><strong>Pending Task Count:</strong> {{ selectedNodeDetails.threadPoolLoadMetric.pendingTaskCount }}</div>
                <div class="detail-item"><strong>Queue Size:</strong> {{ selectedNodeDetails.threadPoolLoadMetric.queueSize }}</div>
                <div class="detail-item"><strong>Queue Capacity:</strong> {{ selectedNodeDetails.threadPoolLoadMetric.queueCapacity }}</div>
                <div class="detail-item"><strong>Queue Utilization:</strong> {{ formatPercentage(selectedNodeDetails.threadPoolLoadMetric.queueUtilization) }}</div>
                <div class="detail-item"><strong>Thread Utilization:</strong> {{ formatPercentage(selectedNodeDetails.threadPoolLoadMetric.threadUtilization) }}</div>
                <div class="detail-item"><strong>Throughput:</strong> {{ selectedNodeDetails.threadPoolLoadMetric.throughput }}</div>
                <div class="detail-item"><strong>Load Score:</strong> {{ formatLoadScore(selectedNodeDetails.threadPoolLoadMetric.score) }}</div>
                <div class="detail-item"><strong>Load Status:</strong> {{ selectedNodeDetails.threadPoolLoadMetric.status }}</div>
                
                <!-- Recent Thread Pool Load Metrics Records -->
                <div v-if="selectedNodeType === 'pod' && recentPodLoadMetrics.length > 0 && recentPodLoadMetrics.some(metric => metric.threadPoolLoadMetric)" class="recent-metrics-container">
                  <div class="metrics-table-container">
                    <table class="metrics-table">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Active Count</th>
                          <th>Pool Size</th>
                          <th>Pending Tasks</th>
                          <th>Queue Size</th>
                          <th>Queue Util.</th>
                          <th>Thread Util.</th>
                          <th>Score</th>
                          <th>Time</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr v-for="(metric, index) in recentPodLoadMetrics" :key="`thread-${metric.id}`">
                          <td>{{ index + 1 }}</td>
                          <td>{{ metric.threadPoolLoadMetric?.activeCount ?? 'N/A' }}</td>
                          <td>{{ metric.threadPoolLoadMetric ? `${metric.threadPoolLoadMetric.poolSize} / ${metric.threadPoolLoadMetric.maximumPoolSize}` : 'N/A' }}</td>
                          <td>{{ metric.threadPoolLoadMetric?.pendingTaskCount ?? 'N/A' }}</td>
                          <td>{{ metric.threadPoolLoadMetric ? `${metric.threadPoolLoadMetric.queueSize} / ${metric.threadPoolLoadMetric.queueCapacity}` : 'N/A' }}</td>
                          <td>{{ metric.threadPoolLoadMetric ? formatPercentage(metric.threadPoolLoadMetric.queueUtilization) : 'N/A' }}</td>
                          <td>{{ metric.threadPoolLoadMetric ? formatPercentage(metric.threadPoolLoadMetric.threadUtilization) : 'N/A' }}</td>
                          <td>{{ metric.threadPoolLoadMetric ? formatLoadScore(metric.threadPoolLoadMetric.score) : 'N/A' }}</td>
                          <td>{{ formatDateTime(metric.createTime) }}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <!-- Replace pagination controls (shares the same page state with system metrics) -->
                  <Paginator 
                    :rows="podMetricsPageSize"
                    :totalRecords="podMetricsTotalRecords"
                    v-model:first="podMetricsFirst"
                    @page="onPodMetricsPageChange($event)"
                    :template="{ layout: 'PrevPageLink PageLinks NextPageLink' }"
                    class="p-0 mt-3"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- Full Text Modal -->
    <div v-if="fullTextModalVisible" class="full-text-modal">
      <div class="modal-overlay" @click="closeFullTextModal"></div>
      <div class="full-text-content">
        <div class="full-text-header">
          <h3>{{ fullTextTitle }}</h3>
          <button class="close-button" @click="closeFullTextModal">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        <div class="full-text-body">
          <pre class="full-text-pre">{{ fullTextContent }}</pre>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Background } from '@vue-flow/background'
import { Controls } from '@vue-flow/controls'
import '@vue-flow/controls/dist/style.css'
import type { Edge, Node } from '@vue-flow/core'
import { Position, VueFlow, useVueFlow } from '@vue-flow/core'
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'
import { MiniMap } from '@vue-flow/minimap'
import '@vue-flow/minimap/dist/style.css'
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { distributedService, hubService, podService } from '../api/services'
import type { WarmupHub, WarmupPod, WarmupHubLoadMetric, WarmupPodLoadMetric } from '../types/warmup'
import Paginator from 'primevue/paginator'

// Define props for the component
const props = defineProps({
  appKey: {
    type: String,
    default: null
  }
})

// Define emits for the component
const emit = defineEmits(['hubSelected', 'podSelected'])

const flowWrapper = ref<HTMLElement | null>(null)
const loading = ref(true)
const hubs = ref<WarmupHub[]>([])
const podsMap = ref<Record<string, WarmupPod[]>>({})
const isContainerReady = ref(false)
const flowContainerHeight = ref(600)

// Add state for selected hub and pod
const selectedHub = ref<WarmupHub | null>(null)
const selectedPod = ref<WarmupPod | null>(null)
const selectedHubId = ref<string | null>(null)

// Modal state and node details 
const isModalVisible = ref(false)
const selectedNodeDetails = ref<any>(null)
const selectedNodeType = ref<'hub' | 'pod' | null>(null)
const nodeDetailsTitle = ref('')
const activeTab = ref('basic')
const recentLoadMetrics = ref<WarmupHubLoadMetric[]>([])
const recentPodLoadMetrics = ref<WarmupPodLoadMetric[]>([])

// Long text metadata handling
const fullTextModalVisible = ref(false)
const fullTextTitle = ref('')
const fullTextContent = ref('')
const maxTextLength = 50 // Maximum length before truncating

// Add pagination state
const metricsCurrentPage = ref(1)
const metricsTotalPages = ref(1)
const metricsPageSize = ref(10)
const metricsTotalRecords = ref(0)
const metricsFirst = ref(0)
const podMetricsCurrentPage = ref(1)
const podMetricsTotalPages = ref(1)
const podMetricsPageSize = ref(10)
const podMetricsTotalRecords = ref(0)
const podMetricsFirst = ref(0)

const elements = ref<(Node | Edge)[]>([])

const { project } = useVueFlow()

// Format load score to display two decimal places
const formatLoadScore = (score: string | number | null | undefined): string => {
  if (score === null || score === undefined || score === '') {
    return 'N/A'
  }
  
  // Convert the score to a number if it's a string
  const numericScore = typeof score === 'string' ? parseFloat(score) : score
  
  // Check if it's a valid number
  if (isNaN(numericScore)) {
    return 'N/A'
  }
  
  // Return the score formatted to 2 decimal places
  return numericScore.toFixed(2)
}

// Format percentage values to show as XX.XX%
const formatPercentage = (value: string | number | null | undefined): string => {
  if (value === null || value === undefined || value === '') {
    return 'N/A'
  }
  
  // Convert the value to a number if it's a string
  const numericValue = typeof value === 'string' ? parseFloat(value) : value
  
  // Check if it's a valid number
  if (isNaN(numericValue)) {
    return 'N/A'
  }
  
  // Return the value formatted as percentage with 2 decimal places
  return numericValue.toFixed(2) + '%'
}

// Format memory values to show as MB or GB
const formatMemory = (value: string | number | null | undefined): string => {
  if (value === null || value === undefined || value === '') {
    return 'N/A'
  }
  
  // Convert the value to a number if it's a string
  const bytes = typeof value === 'string' ? parseFloat(value) : value
  
  // Check if it's a valid number
  if (isNaN(bytes)) {
    return 'N/A'
  }
  
  // Convert to MB or GB depending on size
  if (bytes < 1024 * 1024 * 1024) {
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB'
  } else {
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB'
  }
}

// Format time values to milliseconds
const formatTimeMs = (value: string | number | null | undefined): string => {
  if (value === null || value === undefined || value === '') {
    return 'N/A'
  }
  
  // Convert the value to a number if it's a string
  const ms = typeof value === 'string' ? parseFloat(value) : value
  
  // Check if it's a valid number
  if (isNaN(ms)) {
    return 'N/A'
  }
  
  // Return the value formatted as milliseconds with 2 decimal places
  return ms.toFixed(2) + ' ms'
}

// Format date to yyyy-MM-dd HH:mm:ss
const formatDateTime = (dateStr: string): string => {
  if (!dateStr) return 'N/A'
  
  try {
    const date = new Date(dateStr)
    
    // Format date as yyyy-MM-dd HH:mm:ss
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    const seconds = String(date.getSeconds()).padStart(2, '0')
    
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
  } catch (error) {
    console.error('Error formatting date:', error)
    return 'Invalid Date'
  }
}

// Show node details modal
const showNodeDetails = async (node: WarmupHub | WarmupPod, type: 'hub' | 'pod') => {
  selectedNodeDetails.value = node
  selectedNodeType.value = type
  nodeDetailsTitle.value = type === 'hub' ? `Hub Details: ${node.name}` : `Pod Details: ${node.name}`
  isModalVisible.value = true
  
  // Reset pagination state
  metricsCurrentPage.value = 1
  podMetricsCurrentPage.value = 1
  metricsFirst.value = 0
  podMetricsFirst.value = 0
  
  // Fetch recent load metrics based on node type
  if (type === 'hub') {
    await fetchHubLoadMetrics(node as WarmupHub)
  } else if (type === 'pod') {
    await fetchPodLoadMetrics(node as WarmupPod)
  }
}

// Fetch recent load metrics for a hub
const fetchHubLoadMetrics = async (hub: WarmupHub) => {
  try {
    const response = await hubService.getLoadMetrics({
      appKey: hub.name,
      host: hub.host,
      port: hub.port,
      pageNo: metricsCurrentPage.value,
      pageSize: metricsPageSize.value
    })
    
    if (response.data && Array.isArray(response.data)) {
      recentLoadMetrics.value = response.data
      
      // Update total records estimate
      if (response.data?.length >= metricsPageSize.value) {
        // If we have a full page, assume there are more
        metricsTotalPages.value = metricsCurrentPage.value + 1
        metricsTotalRecords.value = (metricsCurrentPage.value + 1) * metricsPageSize.value
      } else {
        // If we have less than a full page, we're on the last page
        metricsTotalPages.value = metricsCurrentPage.value
        metricsTotalRecords.value = (metricsCurrentPage.value - 1) * metricsPageSize.value + response.data.length
      }
    } else {
      recentLoadMetrics.value = []
      metricsTotalPages.value = 1
      metricsTotalRecords.value = 0
    }
  } catch (error) {
    recentLoadMetrics.value = []
    metricsTotalPages.value = 1
    metricsTotalRecords.value = 0
  }
}

// Fetch recent load metrics for a pod
const fetchPodLoadMetrics = async (pod: WarmupPod) => {
  try {
    const response = await podService.getLoadMetrics({
      appKey: pod.name,
      host: pod.host,
      port: pod.port,
      pageNo: podMetricsCurrentPage.value,
      pageSize: podMetricsPageSize.value
    })
    
    if (response.data && Array.isArray(response.data)) {
      // Filter out any entries that don't have valid data
      recentPodLoadMetrics.value = response.data.filter(metric => 
        metric && metric.systemLoadMetric
      )
      
      // Update total records estimate
      if (response.data?.length >= podMetricsPageSize.value) {
        // If we have a full page, assume there are more
        podMetricsTotalPages.value = podMetricsCurrentPage.value + 1
        podMetricsTotalRecords.value = (podMetricsCurrentPage.value + 1) * podMetricsPageSize.value
      } else {
        // If we have less than a full page, we're on the last page
        podMetricsTotalPages.value = podMetricsCurrentPage.value
        podMetricsTotalRecords.value = (podMetricsCurrentPage.value - 1) * podMetricsPageSize.value + response.data.length
      }
    } else {
      recentPodLoadMetrics.value = []
      podMetricsTotalPages.value = 1
      podMetricsTotalRecords.value = 0
    }
  } catch (error) {
    recentPodLoadMetrics.value = []
    podMetricsTotalPages.value = 1
    podMetricsTotalRecords.value = 0
  }
}

// Handle page change for hub metrics with PrimeVue paginator
const onHubMetricsPageChange = (event: any) => {
  metricsFirst.value = event.first
  metricsCurrentPage.value = event.page + 1
  
  if (selectedNodeDetails.value && selectedNodeType.value === 'hub') {
    fetchHubLoadMetrics(selectedNodeDetails.value as WarmupHub)
  }
}

// Handle page change for pod metrics with PrimeVue paginator
const onPodMetricsPageChange = (event: any) => {
  podMetricsFirst.value = event.first
  podMetricsCurrentPage.value = event.page + 1
  
  if (selectedNodeDetails.value && selectedNodeType.value === 'pod') {
    fetchPodLoadMetrics(selectedNodeDetails.value as WarmupPod)
  }
}

// Show full text in modal
const showFullText = (key: string, value: string) => {
  fullTextTitle.value = key
  fullTextContent.value = String(value)
  fullTextModalVisible.value = true
}

// Close modal
const closeModal = () => {
  isModalVisible.value = false
  selectedNodeDetails.value = null
  selectedNodeType.value = null
  activeTab.value = 'basic'
  recentLoadMetrics.value = []
  recentPodLoadMetrics.value = []
  metricsCurrentPage.value = 1
  podMetricsCurrentPage.value = 1
  closeFullTextModal() // Also close the full text modal if open
}

// Close full text modal
const closeFullTextModal = () => {
  fullTextModalVisible.value = false
  fullTextTitle.value = ''
  fullTextContent.value = ''
}

// Function to truncate text and add ellipsis if needed
const truncateText = (text: string): string => {
  if (text && text.length > maxTextLength) {
    return text.substring(0, maxTextLength) + '...'
  }
  return text
}

// Check if text needs truncation
const needsTruncation = (text: string): boolean => {
  return Boolean(text && text.length > maxTextLength)
}

// Selection methods
const selectHub = (hub: WarmupHub) => {
  // Only allow Follower hubs to be selected
  if (hub.role !== 'FOLLOWER') {
    return
  }
  
  // Toggle selection when clicking the same hub
  if (selectedHubId.value && selectedHubId.value === hub.id) {
    // Deselect if clicked on already selected hub
    selectedHub.value = null
    selectedHubId.value = null
    emit('hubSelected', null)
  } else {
    // Select new hub
    selectedHub.value = hub
    selectedHubId.value = hub.id
    emit('hubSelected', hub)
  }
}

const selectPod = (pod: WarmupPod) => {
  // Toggle selection when clicking the same pod
  if (selectedPod.value && selectedPod.value.id === pod.id) {
    // Deselect if clicked on already selected pod
    selectedPod.value = null
    emit('podSelected', null)
  } else {
    // Select new pod
    selectedPod.value = pod
    emit('podSelected', pod)
  }
}

// Calculate positions to place nodes in a visually appealing layout
const calculateLayout = () => {
  // Reset selections when recalculating layout
  selectedHub.value = null
  selectedPod.value = null
  selectedHubId.value = null
  emit('hubSelected', null)
  emit('podSelected', null)
  
  // 设置基本间距和定位
  const hubsStartY = 100
  const podsStartY = 350
  const containerSpacing = 500
  
  const newElements: (Node | Edge)[]= []
  
  // 获取应用ID
  const appKeys = Object.keys(podsMap.value)
  const appCount = appKeys.length
  
  // 计算画布宽度
  const totalWidth = Math.max(800, appCount * containerSpacing)
  
  // 添加hubs集合节点 - 将所有hub放在一个节点内
  if (hubs.value.length > 0) {
    const hubsContainerId = 'hubs-container'
    
    // 添加hub集合节点
    newElements.push({
      id: hubsContainerId,
      type: 'hubs-container',
      position: { x: totalWidth / 2 - 250, y: hubsStartY },
      data: {
        hubs: hubs.value,
        hubCount: hubs.value.length
      },
      connectable: true,
      sourcePosition: Position.Bottom,
      targetPosition: Position.Top,
    })
    
    // 添加每个应用的pods集合节点
    appKeys.forEach((appKey, appIndex) => {
      const podsContainerId = `pods-container-${appKey}`
      const pods = podsMap.value[appKey] || []
      
      if (pods.length === 0) return
      
      // 计算pods容器的水平位置
      const podX = (totalWidth / (appCount + 1)) * (appIndex + 1) - 250
      
      // 创建pods集合节点
      newElements.push({
        id: podsContainerId,
        type: 'pods-container',
        position: { x: podX, y: podsStartY },
        data: {
          label: `${appKey}`,
          pods: pods,
          podCount: pods.length,
          appKey: appKey
        },
        connectable: false,
        sourcePosition: Position.Bottom,
        targetPosition: Position.Top,
      })
      
      // 连接hubs集合到pods集合
      newElements.push({
        id: `edge-${hubsContainerId}-to-${podsContainerId}`,
        source: hubsContainerId,
        target: podsContainerId,
        animated: true,
        style: { stroke: '#6366f1' }
      })
    })
  }
  
  elements.value = newElements
}

const initializeContainer = () => {
  if (flowWrapper.value) {
    const parentElement = flowWrapper.value.parentElement
    if (parentElement) {
      const parentHeight = parentElement.clientHeight
      flowContainerHeight.value = parentHeight > 100 ? parentHeight : 600
      isContainerReady.value = true
    }
  }
}

const resizeHandler = () => {
  initializeContainer()
  // Refit view after resize
  setTimeout(() => {
    fitView()
  }, 100)
}

const fetchData = async () => {
  loading.value = true
  try {
    // Fetch hub data
    const hubResponse = await distributedService.getHubs()
    
    if (hubResponse.data && Array.isArray(hubResponse.data)) {
      hubs.value = hubResponse.data
    } else {
      hubs.value = []
    }
    
    // Fetch pods data with appKey if provided
    const podsResponse = await distributedService.getPods({ 
      appKeys: props.appKey ? [props.appKey] : [] 
    })
    
    if (podsResponse.data) {
      podsMap.value = podsResponse.data
    } else {
      podsMap.value = {}
    }

    // Calculate and apply layout
    calculateLayout()

    // Ensure the flow fits the view after loading data
    setTimeout(() => {
      try {
        fitView()
      } catch (error) {
        console.error('Error fitting view:', error)
      }
    }, 300)
  } catch (error) {
    console.error('Error fetching architecture data:', error)
  } finally {
    loading.value = false
  }
}

// Add a method to manually fit the view
const fitView = () => {
  try {
    // @ts-ignore
    project.fitView?.({
      padding: 0.5,
      includeHiddenNodes: false,
      minZoom: 0.2,
      maxZoom: 1 
    })
  } catch (error) {
    console.error('Error fitting view:', error)
  }
}

// Watch for changes in appKey and reload data if it changes
watch(() => props.appKey, () => {
  fetchData()
})

watch(selectedHubId, () => {
  // Force reactivity update when the selected hub id changes
  nextTick(() => {
    elements.value = [...elements.value]
  })
})

onMounted(async () => {
  // Wait for next tick to ensure DOM is updated
  await nextTick()
  initializeContainer()
  // Add window resize event listener
  window.addEventListener('resize', resizeHandler)
  // 确保在组件初始化完成后获取数据
  setTimeout(() => {
    fetchData()
  }, 100)
  
  // Add an additional timeout to fit view after everything is rendered
  setTimeout(() => {
    fitView()
  }, 1500)
})

onUnmounted(() => {
  // Clean up event listener
  window.removeEventListener('resize', resizeHandler)
})
</script>

<style scoped>
.architecture-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
}

.controls {
  display: flex;
  justify-content: flex-end;
  padding: 8px;
}

.refresh-button {
  display: flex;
  align-items: center;
  gap: 6px;
  background-color: #4f46e5;
  color: white;
  border: none;
  border-radius: 4px;
  padding: 6px 12px;
  cursor: pointer;
  font-weight: 500;
}

.refresh-button:hover {
  background-color: #4338ca;
}

.flow-container {
  flex: 1;
  background-color: #f9fafb;
  border-radius: 8px;
  overflow: hidden;
  min-height: 600px;
  display: flex;
  position: relative;
}

.vue-flow-wrapper {
  height: 100%;
  width: 100%;
}

.loading-indicator {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  width: 100%;
  color: #6b7280;
}

/* Node styles */
.hub-node, .pod-node, .app-node {
  width: 200px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
  overflow: hidden;
}

/* Hubs container styles */
.hubs-container-node {
  width: 600px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.12);
  overflow: hidden;
  border: 2px solid #6366f1;
}

.hubs-container-header {
  background-color: #6366f1;
  color: white;
  padding: 10px 15px;
  font-size: 16px;
  font-weight: bold;
  text-align: center;
}

.hubs-content {
  padding: 15px;
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
  justify-content: center;
}

.hubs-content .hub-item {
  width: 240px;
  padding: 10px;
  background-color: #f3f4f6;
  border-radius: 6px;
  border-left: 4px solid #6366f1;
  cursor: pointer;
  transition: all 0.2s ease;
}

.hubs-content .hub-item:hover {
  background-color: #e5e7eb;
}

.hubs-content .hub-item.selected-hub {
  background-color: #dbeafe;
  border-left: 4px solid #2563eb;
  box-shadow: 0 0 0 2px #60a5fa;
  position: relative;
  z-index: 10;
  transform: scale(1.02);
}

/* Leader and Follower hub styling */
.hubs-content .hub-item.hub-leader {
  border-left: 4px solid #dc2626;
  background-color: #fef2f2;
}

.hubs-content .hub-item.hub-follower {
  border-left: 4px solid #2563eb;
  background-color: #f0f7ff;
}

.hubs-content .hub-item.non-selectable {
  cursor: default;
}

.hubs-content .hub-item.hub-leader:hover {
  background-color: #fee2e2;
}

.hubs-content .hub-item.hub-follower:hover {
  background-color: #dbeafe;
}

.hub-role-badge {
  display: inline-block;
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 9999px;
  margin-left: 6px;
  font-weight: 600;
}

.leader-badge {
  background-color: #dc2626;
  color: white;
}

.follower-badge {
  background-color: #2563eb;
  color: white;
}

.hubs-content .hub-item-header {
  font-weight: bold;
  font-size: 14px;
  margin-bottom: 6px;
  color: #4f46e5;
  display: flex;
  align-items: center;
  width: 100%;
  overflow: hidden;
}

.hubs-content .hub-item.selected-hub .hub-item-header {
  color: #1e40af;
}

.hub-item-details {
  font-size: 12px;
  color: #4b5563;
}

.hub-item-details div {
  margin-bottom: 3px;
}

.hub-node {
  width: 220px;
  border: 2px solid #6366f1;
}

.node-header {
  padding: 8px 12px;
  font-size: 14px;
  font-weight: bold;
  color: white;
  text-align: center;
}

.hub-header {
  background-color: #6366f1;
}

.app-header {
  background-color: #f59e0b;
}

.pod-header {
  background-color: #10b981;
}

.node-content {
  padding: 12px;
}

.node-title {
  font-weight: bold;
  font-size: 16px;
  margin-bottom: 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.node-details {
  font-size: 13px;
  color: #4b5563;
}

.node-details div {
  margin-bottom: 4px;
}

/* Pods container styles */
.pods-container-node {
  width: 600px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.12);
  overflow: hidden;
  border: 2px solid #10b981;
  max-height: 500px;
  overflow-y: auto;
}

.pods-container-header {
  background-color: #10b981;
  color: white;
  padding: 10px 15px;
  font-size: 16px;
  font-weight: bold;
  text-align: center;
  position: sticky;
  top: 0;
  z-index: 10;
}

.pods-content {
  padding: 15px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: center;
}

.pod-item {
  width: 240px;
  padding: 10px;
  background-color: #f3f4f6;
  border-radius: 6px;
  border-left: 4px solid #10b981;
  cursor: pointer;
  transition: all 0.2s ease;
}

.pod-item:hover {
  background-color: #e5e7eb;
}

.pod-item.selected-pod {
  background-color: #d1fae5;
  border-left: 4px solid #059669;
  box-shadow: 0 0 0 2px #34d399;
  position: relative;
  z-index: 10;
  transform: scale(1.02);
}

.pod-item-header {
  font-weight: bold;
  font-size: 14px;
  margin-bottom: 6px;
  color: #0d9488;
  width: 100%;
  overflow: hidden;
}

.selected-pod .pod-item-header {
  color: #047857;
}

.pod-item-details {
  font-size: 12px;
  color: #4b5563;
}

.pod-item-details div {
  margin-bottom: 3px;
}

/* Selection info panel */
.selection-info {
  margin-top: 16px;
  padding: 12px 16px;
  background-color: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}

.selection-title {
  font-weight: 600;
  margin-bottom: 8px;
  color: #374151;
}

.selection-item {
  display: flex;
  align-items: center;
  margin-bottom: 4px;
  font-size: 14px;
}

.selection-label {
  font-weight: 500;
  color: #4b5563;
  margin-right: 8px;
}

/* Info icon styles */
.info-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-left: 6px;
  color: #6b7280;
  cursor: pointer;
  transition: color 0.2s ease;
}

.info-icon:hover {
  color: #3b82f6;
}

/* Clickable name styles */
.clickable-name {
  cursor: pointer;
  transition: color 0.2s ease;
  position: relative;
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: inline-block;
}

.clickable-name:hover {
  color: #3b82f6;
}

.clickable-name:after {
  content: '';
  position: absolute;
  width: 100%;
  height: 1px;
  bottom: -2px;
  left: 0;
  background-color: #3b82f6;
  transform: scaleX(0);
  transform-origin: bottom right;
  transition: transform 0.2s ease-out;
}

.clickable-name:hover:after {
  transform: scaleX(1);
  transform-origin: bottom left;
}

/* Modal styles */
.node-details-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(2px);
}

.modal-content {
  position: relative;
  width: 90%;
  max-width: 1000px;
  max-height: 80vh;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  z-index: 1001;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  background-color: #f9fafb;
  border-bottom: 1px solid #e5e7eb;
}

.modal-header h3 {
  margin: 0;
  color: #111827;
  font-size: 18px;
  font-weight: 600;
}

.close-button {
  background: none;
  border: none;
  cursor: pointer;
  color: #6b7280;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 4px;
  border-radius: 9999px;
  transition: background-color 0.2s ease;
}

.close-button:hover {
  background-color: #e5e7eb;
  color: #111827;
}

.modal-tabs {
  display: flex;
  border-bottom: 1px solid #e5e7eb;
  background-color: #f9fafb;
  padding: 0 20px;
}

.tab-button {
  padding: 12px 16px;
  font-size: 14px;
  font-weight: 500;
  color: #6b7280;
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  cursor: pointer;
  transition: all 0.2s ease;
}

.tab-button:hover {
  color: #3b82f6;
}

.tab-button.active {
  color: #3b82f6;
  border-bottom-color: #3b82f6;
  font-weight: 600;
}

.modal-body {
  padding: 20px;
  overflow-y: auto;
  max-height: calc(80vh - 110px);
}

.node-details-content {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.detail-section {
  background-color: #f9fafb;
  border-radius: 6px;
  padding: 16px;
  border: 1px solid #e5e7eb;
}

.detail-section h4 {
  margin-top: 0;
  margin-bottom: 12px;
  color: #4b5563;
  font-size: 16px;
  font-weight: 600;
  border-bottom: 1px solid #e5e7eb;
  padding-bottom: 8px;
}

.detail-item {
  margin-bottom: 8px;
  font-size: 14px;
  line-height: 1.4;
  color: #374151;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
}

.detail-item strong {
  color: #111827;
  font-weight: 500;
  margin-right: 4px;
  flex-shrink: 0;
}

.view-more-btn {
  background: none;
  border: none;
  color: #3b82f6;
  font-size: 12px;
  padding: 2px 4px;
  margin-left: 6px;
  cursor: pointer;
  text-decoration: underline;
}

.view-more-btn:hover {
  color: #2563eb;
}

/* Full text modal styles */
.full-text-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 1100; /* Higher than the main modal */
  display: flex;
  align-items: center;
  justify-content: center;
}

.full-text-content {
  position: relative;
  width: 90%;
  max-width: 800px;
  max-height: 80vh;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  z-index: 1101;
}

.full-text-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  background-color: #f9fafb;
  border-bottom: 1px solid #e5e7eb;
}

.full-text-header h3 {
  margin: 0;
  color: #111827;
  font-size: 18px;
  font-weight: 600;
}

.full-text-body {
  padding: 20px;
  overflow-y: auto;
  max-height: calc(80vh - 60px);
}

.full-text-pre {
  white-space: pre-wrap;
  word-wrap: break-word;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 14px;
  line-height: 1.5;
  color: #1f2937;
  background-color: #f9fafb;
  padding: 12px;
  border-radius: 6px;
  border: 1px solid #e5e7eb;
  margin: 0;
  overflow-x: auto;
}

/* Recent Load Metrics styles */
.recent-metrics-container {
  margin-top: 16px;
  border-top: 1px dashed #e5e7eb;
  padding-top: 12px;
}

.recent-metrics-container h5 {
  font-size: 15px;
  font-weight: 600;
  margin-bottom: 10px;
  color: #4b5563;
}

.metrics-table-container {
  overflow-x: auto;
  max-height: 400px;
  overflow-y: auto;
}

.metrics-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
  border: 1px solid #e5e7eb;
  table-layout: fixed;
}

.metrics-table th {
  background-color: #f9fafb;
  padding: 8px 12px;
  text-align: left;
  font-weight: 600;
  color: #374151;
  border-bottom: 2px solid #e5e7eb;
  position: sticky;
  top: 0;
  z-index: 10;
  white-space: nowrap;
}

.metrics-table td {
  padding: 6px 12px;
  border-bottom: 1px solid #e5e7eb;
  color: #4b5563;
  white-space: nowrap;
}

.metrics-table tbody tr:nth-child(even) {
  background-color: #f9fafb;
}

.metrics-table tbody tr:hover {
  background-color: #f3f4f6;
}

/* Add specific column width settings */
.metrics-table th:first-child,
.metrics-table td:first-child {
  width: 40px;
  min-width: 40px;
  max-width: 40px;
}

.metrics-table th:last-child,
.metrics-table td:last-child {
  width: 150px;
  min-width: 150px;
}

/* Add pagination styles at the end of the <style> section */
.pagination-controls {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-top: 12px;
  gap: 10px;
}

.pagination-button {
  padding: 6px 12px;
  border: 1px solid #e5e7eb;
  background-color: #f9fafb;
  border-radius: 4px;
  font-size: 14px;
  color: #4b5563;
  cursor: pointer;
  transition: all 0.2s ease;
}

.pagination-button:hover:not(:disabled) {
  background-color: #e5e7eb;
  color: #111827;
}

.pagination-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pagination-info {
  font-size: 14px;
  color: #6b7280;
}

/* PrimeVue Paginator custom styling */
:deep(.p-paginator) {
  background-color: transparent;
  border: none;
}

:deep(.p-paginator .p-paginator-pages .p-paginator-page) {
  min-width: 2.5rem;
  height: 2.5rem;
}

:deep(.p-paginator .p-paginator-pages .p-paginator-page.p-highlight) {
  background-color: #4f46e5;
  color: white;
}

:deep(.p-paginator .p-paginator-prev),
:deep(.p-paginator .p-paginator-next) {
  min-width: 2.5rem;
  height: 2.5rem;
}
</style> 