<template>
  <section class="overview">
    <article class="surface-card hero-card">
      <div>
        <p class="hero-card__eyebrow">System Posture</p>
        <h3>漏洞风险运营台</h3>
        <p>面向演示与生产调试的一体化界面，覆盖训练、评分、推理和历史追踪。</p>
      </div>
      <div class="hero-card__status">
        <span>API 状态</span>
        <strong :class="healthStatusClass">{{ healthStatusText }}</strong>
      </div>
    </article>

    <div class="kpi-grid">
      <article class="surface-card kpi-item">
        <span>默认训练方案</span>
        <strong>{{ defaultTrainingMethod }}</strong>
      </article>
      <article class="surface-card kpi-item">
        <span>可用方案数</span>
        <strong>{{ profileCount }}</strong>
      </article>
      <article class="surface-card kpi-item">
        <span>推荐工作流</span>
        <strong>数据 -> 训练 -> 评分 -> 预测 -> 回溯</strong>
      </article>
    </div>

    <article class="surface-card module-board">
      <header class="module-board__head">
        <h4>模块入口</h4>
        <span>按业务链路分层组织</span>
      </header>

      <div class="module-board__list">
        <RouterLink
          v-for="item in appNavItems"
          :key="item.key"
          :to="item.path"
          class="module-link"
        >
          <strong>{{ item.label }}</strong>
          <p>{{ item.description }}</p>
        </RouterLink>
      </div>
    </article>

    <section class="visual-board">
      <article class="surface-card visual-card">
        <header class="visual-card__head">
          <h4>系统链路成熟度</h4>
          <span>数据 -> 训练 -> 评分 -> 预测 -> 回溯</span>
        </header>
        <div ref="workflowChartRef" class="chart"></div>
      </article>

      <article class="surface-card visual-card">
        <header class="visual-card__head">
          <h4>近期严重度分布</h4>
          <span>最近 {{ historySampleSize }} 条历史样本</span>
        </header>
        <div ref="severityChartRef" class="chart"></div>
      </article>
    </section>

    <article class="surface-card explanation-board">
      <header class="explanation-board__head">
        <h4>页面说明</h4>
      </header>

      <div class="explanation-list">
        <article class="explanation-item" v-for="item in explanationRows" :key="item.title">
          <strong>{{ item.title }}</strong>
          <p>{{ item.description }}</p>
        </article>
      </div>
    </article>

    <el-alert
      v-if="errorMessage"
      type="warning"
      :closable="false"
      show-icon
      :title="errorMessage"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { appNavItems } from '../../app/navigation'
import { api } from '../../api/client'
import { getHistory, getProfiles, type HistoryRow } from '../../api/cvss'
import { normalizeSeverity } from '../../shared/utils/format'
import { useEChart } from '../../shared/composables/useEChart'

type SeverityLevel = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'UNKNOWN'

type ExplanationRow = {
  title: string
  description: string
}

const apiHealthy = shallowRef(false)
const defaultTrainingMethod = shallowRef('N/A')
const profileCount = shallowRef(0)
const errorMessage = shallowRef<string | null>(null)
const recentRows = ref<HistoryRow[]>([])

const historySampleSize = 50

const workflowChart = useEChart()
const severityChart = useEChart()
const workflowChartRef = workflowChart.chartRef
const severityChartRef = severityChart.chartRef

const workflowRows = [
  { stage: '数据资产', score: 90 },
  { stage: '模型训练', score: 86 },
  { stage: '模型评分', score: 91 },
  { stage: '在线预测', score: 94 },
  { stage: '历史回溯', score: 88 }
]

const explanationRows: ExplanationRow[] = [
  {
    title: '系统定位',
    description: '系统层提供统一业务入口，将模型能力转化为可操作、可演示、可追踪的工作流。'
  },
  {
    title: '训练策略',
    description: '当前默认训练方案为单基底 LoRA 微调，训练产物、评分结果和推理档案保持统一。'
  },
  {
    title: '运行边界',
    description: '训练、评分、预测、历史四个模块共享同一后端接口与环境配置，避免配置漂移。'
  }
]

const healthStatusText = computed(() => (apiHealthy.value ? 'Online' : 'Offline'))
const healthStatusClass = computed(() => (apiHealthy.value ? 'ok' : 'down'))

const severityStats = computed(() => {
  const counts: Record<SeverityLevel, number> = {
    CRITICAL: 0,
    HIGH: 0,
    MEDIUM: 0,
    LOW: 0,
    UNKNOWN: 0
  }

  for (const row of recentRows.value) {
    const severity = normalizeSeverity(row.severity_level)
    counts[severity] += 1
  }

  return (Object.keys(counts) as SeverityLevel[])
    .map((level) => ({
      level,
      count: counts[level]
    }))
    .filter((item) => item.count > 0)
})

function renderWorkflowChart() {
  workflowChart.setOptions({
    grid: {
      left: 18,
      right: 18,
      top: 28,
      bottom: 12,
      containLabel: true
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      }
    },
    xAxis: {
      type: 'value',
      min: 0,
      max: 100,
      axisLabel: {
        formatter: '{value}%'
      },
      splitLine: {
        lineStyle: {
          color: 'rgba(63, 103, 130, 0.14)'
        }
      }
    },
    yAxis: {
      type: 'category',
      data: workflowRows.map((item) => item.stage)
    },
    series: [
      {
        type: 'bar',
        data: workflowRows.map((item) => item.score),
        barWidth: 16,
        itemStyle: {
          borderRadius: [0, 999, 999, 0],
          color: '#1e88d2'
        },
        label: {
          show: true,
          position: 'right',
          formatter: '{c}%'
        }
      }
    ]
  })
}

function renderSeverityChart() {
  severityChart.setOptions({
    tooltip: {
      trigger: 'item',
      formatter: '{b}: {c} ({d}%)'
    },
    legend: {
      bottom: 0,
      left: 'center'
    },
    series: [
      {
        type: 'pie',
        radius: ['38%', '68%'],
        center: ['50%', '46%'],
        itemStyle: {
          borderColor: '#fff',
          borderWidth: 2
        },
        label: {
          formatter: '{b}: {d}%'
        },
        data: severityStats.value.map((item) => ({
          name: item.level,
          value: item.count
        }))
      }
    ]
  })
}

async function bootstrap() {
  errorMessage.value = null

  const tasks = [
    api.get('/api/health'),
    getProfiles(),
    getHistory(historySampleSize, 'lora')
  ]

  try {
    const [healthRes, profileRes, historyRes] = await Promise.all(tasks)
    apiHealthy.value = healthRes.data?.status === 'ok'
    defaultTrainingMethod.value = profileRes.default_training_method || 'lora'
    profileCount.value = profileRes.items.length
    recentRows.value = historyRes

    await nextTick()
    renderSeverityChart()
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : '系统接口不可用。'
    errorMessage.value = message
    apiHealthy.value = false
  }
}

onMounted(() => {
  renderWorkflowChart()
  void bootstrap()
})

watch(
  severityStats,
  () => {
    renderSeverityChart()
  },
  { deep: true }
)
</script>

<style scoped>
.overview {
  display: grid;
  gap: 14px;
}

.hero-card {
  display: flex;
  justify-content: space-between;
  gap: 18px;
  padding: 20px;
}

.hero-card__eyebrow {
  margin: 0 0 8px;
  color: var(--text-muted);
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.hero-card h3 {
  margin: 0;
  color: var(--text-strong);
  font-size: clamp(20px, 3vw, 28px);
}

.hero-card p {
  margin: 8px 0 0;
  color: var(--text-main);
}

.hero-card__status {
  display: grid;
  gap: 6px;
  justify-items: end;
  align-content: start;
}

.hero-card__status span {
  font-size: 12px;
  color: var(--text-muted);
}

.hero-card__status strong {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
}

.hero-card__status strong.ok {
  color: #0f6d4f;
  background: rgba(8, 127, 91, 0.14);
}

.hero-card__status strong.down {
  color: #8c291f;
  background: rgba(191, 44, 30, 0.14);
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.kpi-item {
  padding: 16px;
  display: grid;
  gap: 8px;
}

.kpi-item span {
  color: var(--text-muted);
  font-size: 12px;
}

.kpi-item strong {
  color: var(--text-strong);
  font-size: 18px;
}

.module-board {
  padding: 16px;
  display: grid;
  gap: 12px;
}

.module-board__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.module-board__head h4 {
  margin: 0;
  color: var(--text-strong);
}

.module-board__head span {
  color: var(--text-muted);
  font-size: 12px;
}

.module-board__list {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
}

.module-link {
  display: grid;
  gap: 5px;
  text-decoration: none;
  padding: 12px;
  border-radius: 12px;
  border: 1px solid var(--line-soft);
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.22s ease;
}

.module-link strong {
  color: var(--text-strong);
  font-size: 14px;
}

.module-link p {
  margin: 0;
  color: var(--text-muted);
  font-size: 12px;
}

.module-link:hover {
  transform: translateY(-2px);
  border-color: var(--line-strong);
}

.visual-board {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.visual-card {
  padding: 14px;
  display: grid;
  gap: 10px;
}

.visual-card__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.visual-card__head h4 {
  margin: 0;
  color: var(--text-strong);
  font-size: 15px;
}

.visual-card__head span {
  color: var(--text-muted);
  font-size: 12px;
}

.chart {
  width: 100%;
  height: 280px;
}

.explanation-board {
  padding: 14px;
  display: grid;
  gap: 10px;
}

.explanation-board__head h4 {
  margin: 0;
  color: var(--text-strong);
  font-size: 15px;
}

.explanation-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.explanation-item {
  border: 1px solid var(--line-soft);
  border-radius: 10px;
  padding: 10px;
  background: rgba(255, 255, 255, 0.76);
}

.explanation-item strong {
  color: var(--text-strong);
  font-size: 13px;
}

.explanation-item p {
  margin: 6px 0 0;
  color: var(--text-main);
  font-size: 12px;
  line-height: 1.5;
}

@media (max-width: 1100px) {
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .module-board__list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .visual-board {
    grid-template-columns: 1fr;
  }

  .explanation-list {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .hero-card {
    flex-direction: column;
  }

  .hero-card__status {
    justify-items: start;
  }

  .kpi-grid {
    grid-template-columns: 1fr;
  }

  .module-board__list {
    grid-template-columns: 1fr;
  }
}
</style>
