export interface WarmupApp {
  id: string
  key: string
  createTime: string
  updateTime: string
  status: number
}

export interface WarmupDataSource {
  id: string
  appKey: string
  type: string
  properties: string
  createTime: string
  updateTime: string
  status: number
}

export interface WarmupSpot {
  id: string
  hash: string
  appKey: string
  name: string
  diff: string
  className: string
  methodName: string
  parameterTypes: string
  returnType: string
  ruleConfig: string
  cacheSource: string
  isCache: boolean
  isWarmup: boolean
  isHitExpand: boolean
  isCompress: boolean
  expireTime: number
  expireFrame: string
  timeout: number
  maxAttempt: number
  attemptInterval: number
  createTime: string
  updateTime: string
  status: number
}

export interface WarmupSpotWithPerformance extends WarmupSpot {
  performance: Performance
}

export interface Performance {
  date: string
  average: string,
  tp50: string,
  tp90: string,
  tp95: string
  tp99: string
}

export interface PerformanceTrend {
  details: Performance[]
  summary: Performance
}

export interface WarmupLog {
  id: string
  spotId: string
  hash: string
  appKey: string
  host: string
  port: number
  rpcPort: number
  className: string
  methodName: string
  parameterTypes: string
  parameterValues: string
  returnValue: string
  isHitCache: boolean
  isSystemMock: boolean
  startTime: string
  endTime: string
  costTime: number
  msg: string
  createTime: string
  updateTime: string
  status: number
}

export interface WarmupJob {
  id: string
  hash: string
  logHash: string
  appKey: string
  spotId: string
  className: string
  methodName: string
  parameterValues: string
  oldParameterValues: string
  parameterTypes: string
  oldPrameterTypes: string
  returnValue: string
  startTime: string
  endTime: string
  costTime: number
  timeout: string
  msg: string
  curAttempt: number
  maxAttempt: number
  attempts: AttemptInfo[]
  createTime: string
  updateTime: string
  status: number
}

export interface AttemptInfo {
  id: number
  startTime: string
  endTime: string
  costTime: number
  msg: string
  status: number
}

export interface CacheHitRateDetail {
  date: string
  hits: number
  total: number
  rate: number
}

export interface CacheHitRateSummary {
  rate: number
  hits: number
  total: number
}

export interface CacheHitRateTrend {
  details: CacheHitRateDetail[]
  summary: CacheHitRateSummary
}

export interface WarmupLogStatusRateTrend {
  details: WarmupLogStatusRateDetail[]
  summary: WarmupLogStatusRateSummary
}

export interface WarmupLogStatusRateDetail {
  date: string
  success: number
  failure: number
  skipped: number
  unknown: number
}

export interface WarmupLogStatusRateSummary {
  success: number
  failure: number
  skipped: number
  unknown: number
}

export interface WarmupHub {
  id: string,
  name: string,
  host: string,
  port: number,
  rpcPort: number,
  role: string,
  leaderId: string,
  systemLoadMetric: SystemLoadMetric,
  loadScore: string,
  loadStatus: number,
  metadata: Record<string, string>
}

export interface WarmupPod {
  id: string,
  name: string,
  host: string,
  port: number,
  rpcPort: number,
  systemLoadMetric: SystemLoadMetric,
  threadPoolLoadMetric: ThreadPoolLoadMetric,
  loadScore: string,
  loadStatus: number,
  metadata: Record<string, string>
}

export interface SystemLoadMetric {
  totalMemory: string,
  freeMemory: string,
  maxMemory: string,
  memoryUsage: string,
  heapUsage: string,
  cpuUsage: string,
  systemLoadAverage: string,
  gcCount: string,
  gcTime: string,
  gcTimeRate: string,
  score: string,
  status: number,
}

export interface ThreadPoolLoadMetric {
  activeCount: number,
  poolSize: number,
  corePoolSize: number,
  maximumPoolSize: number,
  taskCount: string,
  completedTaskCount: string,
  pendingTaskCount: string,
  queueSize: number,
  queueCapacity: number,
  queueUtilization: string,
  threadUtilization: string,
  throughput: string,
  score: string,
  status: number,
}

export interface Pie {
  items: PieItem[]
  summary: PieSummary
}

export interface PieItem {
  name: string
  desc: string
  value: string
  rate: string
}

export interface PieSummary {
  total: number
  desc: string
}

export interface WarmupHubLoadMetric {
  id: string
  appKey: string
  host: string
  port: number
  systemLoadMetric: SystemLoadMetric
  score: string
  createTime: string
  updateTime: string
  status: number
}

export interface WarmupPodLoadMetric {
  id: string
  appKey: string
  host: string
  port: number
  systemLoadMetric: SystemLoadMetric
  threadPoolLoadMetric: ThreadPoolLoadMetric
  score: string
  createTime: string
  updateTime: string
  status: number
}

export interface Page<T> {
  records: T[]
  totalSize: number
  pageSize: number
  pageNo: number
  totalPages: number
}

export interface Item {
  key: string
  value: string
}