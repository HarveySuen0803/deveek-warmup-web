import type {
  CacheHitRateTrend,
  Item,
  Page,
  PerformanceTrend,
  Pie,
  WarmupApp,
  WarmupDataSource,
  WarmupHub,
  WarmupHubLoadMetric,
  WarmupJob,
  WarmupLog,
  WarmupLogStatusRateTrend,
  WarmupPod,
  WarmupPodLoadMetric,
  WarmupSpot,
  WarmupSpotWithPerformance
} from '../types/warmup'
import api from './index'

export const spotService = {
  getSpot(params: {
    id: string
  }) {
    return api.post<WarmupSpot>('/warmup/spot/getSpot', params)
  },
  getSpotsWithPerformance(params: {
    id?: string
    appKey?: string
    name?: string
    className?: string
    methodName?: string
    beginDate?: string
    endDate?: string
    pageNo?: number
    pageSize?: number
  }) {
    return api.post<WarmupSpotWithPerformance[]>('/warmup/spot/getSpotsWithPerformance', params)
  },
  setSpot(spot: WarmupSpot) {
    return api.post(`/warmup/spot/setSpot`, spot)
  },
  setRuleConfig(params: {
    id: string
    ruleConfig: string
  }) {
    return api.post('/warmup/spot/setRuleConfig', params)
  },
  deleteSpots(params: {
    ids: string[]
  }) {
    return api.post('/warmup/spot/deleteSpots', params)
  }
}

export const logService = {
  getLogs(params: {
    spotId: string
    logHash?: string
    beginDate: string
    endDate: string
    status?: number
  }) {
    return api.post<WarmupLog[]>('/warmup/log/getLogs', params)
  },
  deleteLogs(params: { logIds: string[] }) {
    return api.post('/warmup/log/deleteLogs', params)
  },
  exportLogs(params: { logIds: string[] }) {
    return api.post('/warmup/log/exportLogs', params, { 
      responseType: 'blob',
      headers: {
        'Accept': '*/*'
      }
    })
  },
  getCacheHitRateTrend(params: {
    spotId: string
    granularity: string
    beginDate: string
    endDate: string
  }) {
    return api.post<CacheHitRateTrend>('/warmup/log/getCacheHitRateTrend', params)
  },
  getLogStatusRateTrend(params: {
    spotId: string
    granularity: string
    beginDate: string
    endDate: string
  }) {
    return api.post<WarmupLogStatusRateTrend>('/warmup/log/getLogStatusRateTrend', params)
  }
}

export const jobService = {
  getJobs(params: {
    spotId: string
    logHash?: string
    jobHash?: string
    beginDate: string
    endDate: string
    status?: number
  }) {
    return api.post<WarmupJob[]>('/warmup/job/getJobs', params)
  },
  deleteJobs(params: { jobIds?: string[] }) {
    return api.post('/warmup/job/deleteJobs', params)
  }
}

export const hubService = {
  genRuleConfig(params: { 
    spotId: string
    logIds: string[]
    option?: {
      hubHost?: string
      hubRpcPort?: number
      podHost?: string
      podRpcPort?: number
    }
  }) {
    return api.post<string>('/warmup/hub/genRuleConfig', params)
  },
  genJobs(params: { 
    spotId: string
    logIds: string[]
    option?: {
      hubHost?: string
      hubRpcPort?: number
      podHost?: string
      podRpcPort?: number
    }
  }) {
    return api.post('/warmup/hub/genJobs', params)
  },
  executeJobs(params: {
    jobIds?: string[]
    option?: {
      hubHost?: string
      hubRpcPort?: number
      podHost?: string
      podRpcPort?: number
    }
  }) {
    return api.post('/warmup/hub/executeJobs', params)
  },
  getLoadMetrics(params: {
    appKey: string,
    host: string,
    port: number,
    pageNo: number,
    pageSize: number
  }) {
    return api.post<WarmupHubLoadMetric[]>('/warmup/hub/getLoadMetrics', params);
  }
}

export const podService = {
  getLoadMetrics(params: {
    appKey: string,
    host: string,
    port: number,
    pageNo: number,
    pageSize: number
  }) {
    return api.post<WarmupPodLoadMetric[]>('/warmup/pod/getLoadMetrics', params);
  }
}

export const distributedService = {
  getHubs() {
    return api.post<WarmupHub[]>('/warmup/distributed/getHubs')
  },
  getPods(params: { appKeys?: string[] }) {
    return api.post<Record<string, WarmupPod[]>>('/warmup/distributed/getPods', params)
  },
  getPodsMap() {
    return api.post<Record<string, WarmupPod[]>>('/warmup/distributed/getPodsMap')
  }
}

export const performanceService = {
  getPerformanceTrend(params: {
    spotId: string
    granularity: string
    beginDate: string
    endDate: string
  }) {
    return api.post<PerformanceTrend>('/warmup/performance/getPerformanceTrend', params)
  }
}

export const chartService = {
  getPie(params: {
    type: string
  }) {
    return api.post<Pie>('/warmup/chart/getPie', params)
  }
}

export const cacheService = {
  addItem(params: {
    appKey: string
    key: string
    value: string
    dataSource: string
  }) {
    return api.post('/warmup/cache/addItem', params)
  },
  getItem(params: {
    appKey: string
    key: string
    dataSource: string
  }) {
    return api.post<Item>('/warmup/cache/getItem', params)
  },
  pageItemKeys(params: {
    appKey: string
    pattern: string
    pageNo: number
    pageSize: number
    dataSource: string
  }) {
    return api.post<Page<string>>('/warmup/cache/pageItemKeys', params)
  },
  deleteItems(params: {
    appKey: string
    keys: string[]
    dataSource: string
  }) {
    return api.post('/warmup/cache/deleteItems', params)
  }
}

export const warmupAppService = {
  getApps(params: {
  }) {
    return api.post<WarmupApp[]>('/warmup/app/getApps', params)
  }
}

export const warmupDataSourceService = {
  getDataSources(params: {
    appKey: string
  }) {
    return api.post<WarmupDataSource[]>('/warmup/dataSource/getDataSources', params)
  },
  setDataSource(params: {
    id?: string
    appKey: string
    type: string
    properties: string
  }) {
    return api.post('/warmup/dataSource/setDataSource', params)
  }
}