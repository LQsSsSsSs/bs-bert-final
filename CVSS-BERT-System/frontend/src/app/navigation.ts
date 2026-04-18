export type AppNavKey = 'overview' | 'predict' | 'model-score' | 'training' | 'history'

export type AppNavItem = {
  key: AppNavKey
  path: string
  label: string
  description: string
}

export const appNavItems: AppNavItem[] = [
  {
    key: 'overview',
    path: '/overview',
    label: '总览',
    description: '系统健康与链路状态'
  },
  {
    key: 'predict',
    path: '/predict',
    label: '预测',
    description: '漏洞文本即时推理'
  },
  {
    key: 'model-score',
    path: '/model-score',
    label: '评分',
    description: '模型评估与轮次表现'
  },
  {
    key: 'training',
    path: '/training',
    label: '训练',
    description: '配置、数据、任务控制'
  },
  {
    key: 'history',
    path: '/history',
    label: '历史',
    description: '严重性分布与明细'
  }
]

export function getNavByKey(key: string | null | undefined) {
  if (!key) {
    return appNavItems[0]
  }
  return appNavItems.find((item) => item.key === key) || appNavItems[0]
}
