import { createRouter, createWebHistory } from 'vue-router'
import OverviewView from '../features/overview/OverviewView.vue'
import PredictView from '../features/predict/PredictView.vue'
import ModelScoreView from '../features/modelScore/ModelScoreView.vue'
import TrainingView from '../features/training/TrainingView.vue'
import HistoryView from '../features/history/HistoryView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      redirect: '/overview'
    },
    {
      path: '/overview',
      name: 'overview',
      component: OverviewView,
      meta: {
        title: '系统总览'
      }
    },
    {
      path: '/predict',
      name: 'predict',
      component: PredictView,
      meta: {
        title: '漏洞文本预测'
      }
    },
    {
      path: '/model-score',
      name: 'model-score',
      component: ModelScoreView,
      meta: {
        title: '模型评分与轮次'
      }
    },
    {
      path: '/training',
      name: 'training',
      component: TrainingView,
      meta: {
        title: '训练编排与监控'
      }
    },
    {
      path: '/history',
      name: 'history',
      component: HistoryView,
      meta: {
        title: '历史记录与统计'
      }
    }
  ]
})

export default router