import { createRouter, createWebHistory } from 'vue-router'
import AnalysisView from '../views/AnalysisView.vue'
import Architecture from '../views/Architecture.vue'
import Data from '../views/Data.vue'
import DataView from '../views/DataView.vue'
import Detail from '../views/Detail.vue'
import Home from '../views/Home.vue'
import JobView from '../views/JobView.vue'
import LogView from '../views/LogView.vue'
import RuleConfigEditor from '../views/RuleConfigEditor.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: Home,
    },
    {
      path: '/architecture',
      name: 'architecture',
      component: Architecture
    },
    {
      path: '/data',
      name: 'data',
      component: Data
    },
    {
      path: '/detail/:id',
      name: 'detail',
      component: Detail
    },
    {
      path: '/analysis-view/:id',
      name: 'analysis-view',
      component: AnalysisView
    },
    {
      path: '/log-view/:id',
      name: 'log-view',
      component: LogView
    },
    {
      path: '/job-view/:id',
      name: 'job-view',
      component: JobView
    },
    {
      path: '/data-view/:id',
      name: 'data-view',
      component: DataView,
    },
    {
      path: '/rule-config-editor/:id',
      name: 'rule-config-editor',
      component: RuleConfigEditor
    }
  ],
  linkActiveClass: "active-link"
})

export default router